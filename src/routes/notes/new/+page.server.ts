import { fail, redirect } from '@sveltejs/kit';
import {
	AiGenerationError,
	buildFallbackTitleAndTags,
	canAccessOpenRouterStatus,
	generateTitleAndTags,
	isOpenRouterConfigured
} from '$lib/server/ai';
import { assertRateLimit, RateLimitError } from '$lib/server/rate-limit';
import {
	emptyNoteFormValues,
	extractNoteFormValues,
	mergeTags,
	validateNoteForm
} from '$lib/server/notes';
import type { Actions, PageServerLoad } from './$types';

const NOTE_CREATE_RATE_LIMIT_WINDOW_MS = 60_000;
const NOTE_CREATE_RATE_LIMIT_MAX_REQUESTS = 8;

type AiFailureDetails = {
	code: string;
	explanation: string;
};

function getAiFailureDetails(error: unknown): AiFailureDetails {
	if (error instanceof AiGenerationError) {
		if (error.status === 429) {
			return {
				code: '429',
				explanation: 'OpenRouter or the selected free-model provider rate-limited the request.'
			};
		}

		if (
			error.status === 404 &&
			error.message.includes('No endpoints found that can handle the requested parameters')
		) {
			return {
				code: '404',
				explanation: 'The selected OpenRouter route had no compatible free endpoint for this request.'
			};
		}

		if (
			error.status === 400 &&
			error.message.includes('Reasoning is mandatory for this endpoint and cannot be disabled.')
		) {
			return {
				code: '400',
				explanation: 'The selected free endpoint required reasoning and rejected the stricter request.'
			};
		}

		if (error.code === 'not_configured') {
			return {
				code: 'NOT_CONFIGURED',
				explanation: 'OpenRouter was not configured, so local fallback values were used.'
			};
		}

		return {
			code: error.status ? String(error.status) : error.code.toUpperCase(),
			explanation: error.message
		};
	}

	return {
		code: 'UNKNOWN',
		explanation: 'The AI request failed for an unknown reason, so local fallback values were used.'
	};
}

export const load: PageServerLoad = async ({ locals }) => {
	const { user } = await locals.safeGetSession();

	return {
		values: emptyNoteFormValues,
		aiConfigured: isOpenRouterConfigured(),
		canViewAiStatus: canAccessOpenRouterStatus(user?.email)
	};
};

export const actions: Actions = {
	create: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();

		if (!locals.supabase || !user) {
			redirect(303, '/login');
		}

		const formData = await request.formData();
		const rawValues = extractNoteFormValues(formData);

		try {
			assertRateLimit({
				key: `notes:create:${user.id}`,
				limit: NOTE_CREATE_RATE_LIMIT_MAX_REQUESTS,
				windowMs: NOTE_CREATE_RATE_LIMIT_WINDOW_MS
			});
		} catch (rateLimitError) {
			if (rateLimitError instanceof RateLimitError) {
				return fail(429, {
					success: false,
					values: rawValues,
					fieldErrors: {},
					message: `Too many note create attempts. Please wait about ${rateLimitError.retryAfterSeconds} seconds and try again.`
				});
			}

			throw rateLimitError;
		}
		const { values, fieldErrors, tags } = validateNoteForm(rawValues, {
			requireTitle: false
		});

		if (fieldErrors.content || fieldErrors.title) {
			return fail(400, {
				success: false,
				values,
				fieldErrors,
				message: 'Please fix the highlighted fields.'
			});
		}

		const fallbackMetadata = buildFallbackTitleAndTags(values.content);
		let generatedMetadata = fallbackMetadata;
		let aiMode = isOpenRouterConfigured() ? 'fallback' : 'unavailable';
		let aiFailure: AiFailureDetails | null = isOpenRouterConfigured()
			? null
			: {
					code: 'NOT_CONFIGURED',
					explanation: 'OpenRouter was not configured, so local fallback values were used.'
				};

		try {
			generatedMetadata = await generateTitleAndTags(values.content);
			aiMode = 'generated';
		} catch (generationError) {
			console.error('AI title and tag generation failed:', generationError);
			aiFailure = getAiFailureDetails(generationError);
			// Saving the note must still work even if the AI request is unavailable.
		}

		if (
			aiMode === 'generated' &&
			generatedMetadata.title === fallbackMetadata.title &&
			JSON.stringify(generatedMetadata.tags) === JSON.stringify(fallbackMetadata.tags)
		) {
			console.error('AI title and tag generation matched the local fallback result exactly.');
			aiMode = 'fallback';
			aiFailure = {
				code: 'FALLBACK_MATCH',
				explanation: 'The AI response did not improve on the local fallback, so fallback values were kept.'
			};
		}

		const finalTitle = values.title || generatedMetadata.title;
		const finalTags = mergeTags(tags, generatedMetadata.tags);

		const { data: createdNote, error } = await locals.supabase
			.from('notes')
			.insert({
				user_id: user.id,
				title: finalTitle,
				content: values.content,
				tags: finalTags
			})
			.select('id')
			.single();

		if (error) {
			return fail(500, {
				success: false,
				values,
				fieldErrors: {},
				message: 'The note could not be saved. Please try again.'
			});
		}

		const query = new URLSearchParams({
			created: '1',
			ai: aiMode
		});

		if (aiFailure) {
			query.set('aiCode', aiFailure.code);
			query.set('aiHint', aiFailure.explanation);
		}

		redirect(303, `/notes/${createdNote.id}?${query.toString()}`);
	}
};
