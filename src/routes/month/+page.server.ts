import { fail, redirect } from '@sveltejs/kit';
import {
	buildFallbackMonthSummary,
	describeAiFailure,
	generateMonthSummary,
	isOpenRouterConfigured
} from '$lib/server/ai';
import { assertRateLimit, RateLimitError } from '$lib/server/rate-limit';
import { noteRowToRecord, noteRowToSummary } from '$lib/server/notes';
import type { Database } from '$lib/types/database';
import type { Actions, PageServerLoad } from './$types';

type NoteRow = Database['public']['Tables']['notes']['Row'];
const MONTH_SUMMARY_RATE_LIMIT_WINDOW_MS = 60_000;
const MONTH_SUMMARY_RATE_LIMIT_MAX_REQUESTS = 5;

function normalizeMonth(value: string | null): number {
	const parsed = Number.parseInt(value ?? '', 10);

	if (Number.isNaN(parsed) || parsed < 1 || parsed > 12) {
		return new Date().getMonth() + 1;
	}

	return parsed;
}

function normalizeYear(value: string | null): number {
	const parsed = Number.parseInt(value ?? '', 10);
	const currentYear = new Date().getFullYear();

	if (Number.isNaN(parsed) || parsed < 2000 || parsed > 2100) {
		return currentYear;
	}

	return parsed;
}

async function loadMonthRows(
	supabase: NonNullable<App.Locals['supabase']>,
	userId: string,
	selectedMonth: number,
	selectedYear: number
) {
	const rangeStart = new Date(Date.UTC(selectedYear, selectedMonth - 1, 1));
	const rangeEnd = new Date(Date.UTC(selectedYear, selectedMonth, 1));

	return supabase
		.from('notes')
		.select('id, user_id, title, content, tags, created_at, updated_at')
		.eq('user_id', userId)
		.gte('created_at', rangeStart.toISOString())
		.lt('created_at', rangeEnd.toISOString())
		.order('created_at', { ascending: false });
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();

	if (!locals.supabase || !user) {
		redirect(303, '/login');
	}

	const selectedMonth = normalizeMonth(url.searchParams.get('month'));
	const selectedYear = normalizeYear(url.searchParams.get('year'));
	const { data: rows, error } = await loadMonthRows(
		locals.supabase,
		user.id,
		selectedMonth,
		selectedYear
	);

	if (error) {
		return {
			selectedMonth,
			selectedYear,
			notes: [],
			loadError: 'Notes for the selected month could not be loaded.',
			aiConfigured: isOpenRouterConfigured()
		};
	}

	return {
		selectedMonth,
		selectedYear,
		notes: (rows ?? []).map(noteRowToSummary),
		loadError: null,
		aiConfigured: isOpenRouterConfigured()
	};
};

export const actions: Actions = {
	summarize: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();

		if (!locals.supabase || !user) {
			redirect(303, '/login');
		}

		try {
			assertRateLimit({
				key: `month-summary:${user.id}`,
				limit: MONTH_SUMMARY_RATE_LIMIT_MAX_REQUESTS,
				windowMs: MONTH_SUMMARY_RATE_LIMIT_WINDOW_MS
			});
		} catch (rateLimitError) {
			if (rateLimitError instanceof RateLimitError) {
				return fail(429, {
					summaryError: `Too many month summary requests. Please wait about ${rateLimitError.retryAfterSeconds} seconds and try again.`
				});
			}

			throw rateLimitError;
		}

		const formData = await request.formData();
		const selectedMonth = normalizeMonth(formData.get('month')?.toString() ?? null);
		const selectedYear = normalizeYear(formData.get('year')?.toString() ?? null);
		const { data: rows, error } = await loadMonthRows(
			locals.supabase,
			user.id,
			selectedMonth,
			selectedYear
		);

		if (error) {
			return fail(500, {
				summaryError: 'The notes for this month could not be loaded for summarization.'
			});
		}

		const notes = (rows ?? []).map(noteRowToRecord);

		if (notes.length === 0) {
			return fail(400, {
				summaryError: 'There are no notes in the selected month yet.',
				summaryMode: 'empty'
			});
		}

		const fallbackSummary = buildFallbackMonthSummary(notes, selectedMonth, selectedYear);
		let summary = fallbackSummary;
		let summaryMode = isOpenRouterConfigured() ? 'fallback' : 'unavailable';
		let summaryErrorCode: string | null = isOpenRouterConfigured() ? null : 'NOT_CONFIGURED';
		let summaryErrorHint: string | null = isOpenRouterConfigured()
			? null
			: 'OpenRouter was not configured, so a local month summary was used.';

		try {
			summary = await generateMonthSummary(notes, selectedMonth, selectedYear);
			summaryMode = 'generated';
		} catch (generationError) {
			console.error('AI month summary generation failed:', generationError);
			const details = describeAiFailure(generationError);
			summaryErrorCode = details.code;
			summaryErrorHint = details.explanation;
		}

		if (summaryMode === 'generated' && summary === fallbackSummary) {
			summaryMode = 'fallback';
			summaryErrorCode = 'FALLBACK_MATCH';
			summaryErrorHint =
				'The AI response did not improve on the local fallback, so the fallback summary was kept.';
		}

		return {
			summary,
			summaryMode,
			summaryErrorCode,
			summaryErrorHint,
			summaryNoteCount: notes.length
		};
	}
};
