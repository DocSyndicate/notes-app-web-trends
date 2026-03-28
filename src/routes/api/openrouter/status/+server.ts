import { json } from '@sveltejs/kit';
import {
	AiGenerationError,
	canAccessOpenRouterStatus,
	getOpenRouterAccountStatus,
	isOpenRouterConfigured
} from '$lib/server/ai';
import { assertRateLimit, RateLimitError } from '$lib/server/rate-limit';
import type { RequestHandler } from './$types';

const STATUS_RATE_LIMIT_WINDOW_MS = 60_000;
const STATUS_RATE_LIMIT_MAX_REQUESTS = 10;

export const GET: RequestHandler = async ({ locals }) => {
	const { user } = await locals.safeGetSession();

	if (!user) {
		return json({ message: 'Authentication is required.' }, { status: 401 });
	}

	if (!canAccessOpenRouterStatus(user.email)) {
		return json({ message: 'OpenRouter status is restricted in this environment.' }, { status: 403 });
	}

	if (!isOpenRouterConfigured()) {
		return json({ message: 'OpenRouter is not configured yet.' }, { status: 503 });
	}

	try {
		assertRateLimit({
			key: `openrouter-status:${user.id}`,
			limit: STATUS_RATE_LIMIT_MAX_REQUESTS,
			windowMs: STATUS_RATE_LIMIT_WINDOW_MS
		});
	} catch (rateLimitError) {
		if (rateLimitError instanceof RateLimitError) {
			return json(
				{
					message: `Too many AI status checks. Please wait about ${rateLimitError.retryAfterSeconds} seconds and try again.`
				},
				{ status: 429 }
			);
		}

		throw rateLimitError;
	}

	try {
		const status = await getOpenRouterAccountStatus();

		return json(status);
	} catch (error) {
		if (error instanceof AiGenerationError) {
			console.error('OpenRouter status lookup failed:', error);
			return json({ message: 'The OpenRouter status could not be loaded.' }, { status: error.status ?? 503 });
		}

		return json({ message: 'The OpenRouter status could not be loaded.' }, { status: 500 });
	}
};
