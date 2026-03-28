import { dev } from '$app/environment';
import { env as publicEnv } from '$env/dynamic/public';
import { error, fail, redirect } from '@sveltejs/kit';
import { sanitizeAuthRedirectTarget } from '$lib/server/auth';
import { assertRateLimit, RateLimitError } from '$lib/server/rate-limit';
import type { Actions, PageServerLoad } from './$types';

const AUTH_RATE_LIMIT_WINDOW_MS = 60_000;
const AUTH_RATE_LIMIT_MAX_REQUESTS = 5;

function normalizeField(value: FormDataEntryValue | null): string {
	return typeof value === 'string' ? value.trim() : '';
}

function getFormValues(formData: FormData, fallbackRedirectTarget: string) {
	const email = normalizeField(formData.get('email')).toLowerCase();
	const password = normalizeField(formData.get('password'));
	const redirectTo = sanitizeAuthRedirectTarget(
		normalizeField(formData.get('redirectTo')) || fallbackRedirectTarget
	);

	return {
		email,
		password,
		redirectTo
	};
}

function mapAuthError(message: string): string {
	if (message.includes('Invalid login credentials')) {
		return 'Email or password is incorrect.';
	}

	if (message.includes('Email not confirmed')) {
		return 'Confirm your email address before signing in.';
	}

	if (message.includes('User already registered')) {
		return 'An account with this email already exists.';
	}

	return message;
}

function validateCredentials(email: string, password: string) {
	if (!email || !password) {
		return 'Email and password are required.';
	}

	if (password.length < 6) {
		return 'Password must contain at least 6 characters.';
	}

	return null;
}

function createUnavailableResponse(email: string, redirectTo: string) {
	return fail(503, {
		success: false,
		email,
		redirectTo,
		message:
			'Supabase auth is not configured yet. Fill in PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY in your .env file.'
	});
}

function getAuthRedirectUrl(origin: string): string {
	const configuredAppUrl = publicEnv.PUBLIC_APP_URL?.trim().replace(/\/+$/, '');

	if (configuredAppUrl) {
		return new URL('/login', configuredAppUrl).toString();
	}

	if (dev) {
		return new URL('/login', origin).toString();
	}

	throw error(
		500,
		'PUBLIC_APP_URL must be configured for authentication email redirects in non-development environments.'
	);
}

function createAuthRateLimitResponse(email: string, redirectTo: string, retryAfterSeconds: number) {
	return fail(429, {
		success: false,
		email,
		redirectTo,
		message: `Too many authentication attempts. Please wait about ${retryAfterSeconds} seconds and try again.`
	});
}

function safeClientAddress(getClientAddress: () => string): string {
	try {
		return getClientAddress();
	} catch {
		return 'unknown';
	}
}

export const load: PageServerLoad = async ({ locals, url }) => {
	return {
		redirectTo: sanitizeAuthRedirectTarget(url.searchParams.get('redirectTo')),
		supabaseConfigured: locals.supabaseConfigured
	};
};

export const actions: Actions = {
	login: async ({ request, locals, url, getClientAddress }) => {
		const fallbackRedirectTo = sanitizeAuthRedirectTarget(url.searchParams.get('redirectTo'));
		const formData = await request.formData();
		const { email, password, redirectTo } = getFormValues(formData, fallbackRedirectTo);
		const clientAddress = safeClientAddress(getClientAddress);

		try {
			assertRateLimit({
				key: `auth:login:${clientAddress}:${email || 'unknown'}`,
				limit: AUTH_RATE_LIMIT_MAX_REQUESTS,
				windowMs: AUTH_RATE_LIMIT_WINDOW_MS
			});
		} catch (rateLimitError) {
			if (rateLimitError instanceof RateLimitError) {
				return createAuthRateLimitResponse(email, redirectTo, rateLimitError.retryAfterSeconds);
			}

			throw rateLimitError;
		}

		if (!locals.supabase) {
			return createUnavailableResponse(email, redirectTo);
		}

		const validationError = validateCredentials(email, password);

		if (validationError) {
			return fail(400, {
				success: false,
				email,
				redirectTo,
				message: validationError
			});
		}

		const { error } = await locals.supabase.auth.signInWithPassword({
			email,
			password
		});

		if (error) {
			return fail(400, {
				success: false,
				email,
				redirectTo,
				message: mapAuthError(error.message)
			});
		}

		redirect(303, redirectTo);
	},
	register: async ({ request, locals, url, getClientAddress }) => {
		const fallbackRedirectTo = sanitizeAuthRedirectTarget(url.searchParams.get('redirectTo'));
		const formData = await request.formData();
		const { email, password, redirectTo } = getFormValues(formData, fallbackRedirectTo);
		const clientAddress = safeClientAddress(getClientAddress);

		try {
			assertRateLimit({
				key: `auth:register:${clientAddress}:${email || 'unknown'}`,
				limit: AUTH_RATE_LIMIT_MAX_REQUESTS,
				windowMs: AUTH_RATE_LIMIT_WINDOW_MS
			});
		} catch (rateLimitError) {
			if (rateLimitError instanceof RateLimitError) {
				return createAuthRateLimitResponse(email, redirectTo, rateLimitError.retryAfterSeconds);
			}

			throw rateLimitError;
		}

		if (!locals.supabase) {
			return createUnavailableResponse(email, redirectTo);
		}

		const validationError = validateCredentials(email, password);

		if (validationError) {
			return fail(400, {
				success: false,
				email,
				redirectTo,
				message: validationError
			});
		}

		const { data, error } = await locals.supabase.auth.signUp({
			email,
			password,
			options: {
				emailRedirectTo: getAuthRedirectUrl(url.origin)
			}
		});

		if (error) {
			return fail(400, {
				success: false,
				email,
				redirectTo,
				message: mapAuthError(error.message)
			});
		}

		if (data.session) {
			redirect(303, redirectTo);
		}

		return {
			success: true,
			email,
			redirectTo,
			message:
				'Account created. If email confirmation is enabled in Supabase, confirm your email first and then sign in.'
		};
	}
};
