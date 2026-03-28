import { redirect, type Handle } from '@sveltejs/kit';
import { buildLoginRedirect, isProtectedPath } from '$lib/server/auth';
import { getSupabasePublicConfig } from '$lib/supabase/config';
import { createRequestSupabaseClient } from '$lib/supabase/server';

export const handle: Handle = async ({ event, resolve }) => {
	const supabaseConfig = getSupabasePublicConfig();

	event.locals.supabaseConfigured = supabaseConfig.isConfigured;
	event.locals.supabase = supabaseConfig.isConfigured ? createRequestSupabaseClient(event) : null;

	let sessionCache:
		| Promise<{
				session: Awaited<ReturnType<App.Locals['safeGetSession']>>['session'];
				user: Awaited<ReturnType<App.Locals['safeGetSession']>>['user'];
		  }>
		| null = null;

	event.locals.safeGetSession = async () => {
		if (sessionCache) {
			return sessionCache;
		}

		sessionCache = (async () => {
			if (!event.locals.supabase) {
				return {
					session: null,
					user: null
				};
			}

			const {
				data: { session }
			} = await event.locals.supabase.auth.getSession();

			if (!session) {
				return {
					session: null,
					user: null
				};
			}

			const {
				data: { user },
				error
			} = await event.locals.supabase.auth.getUser();

			if (error) {
				return {
					session: null,
					user: null
				};
			}

			return {
				session,
				user
			};
		})();

		return sessionCache;
	};

	const pathname = event.url.pathname;
	const authSensitiveRoute = pathname === '/login' || isProtectedPath(pathname);

	if (authSensitiveRoute) {
		const { user } = await event.locals.safeGetSession();

		if (!user && isProtectedPath(pathname)) {
			redirect(303, buildLoginRedirect(pathname, event.url.search));
		}

		if (user && pathname === '/login') {
			redirect(303, '/dashboard');
		}
	}

	return resolve(event, {
		filterSerializedResponseHeaders(name) {
			return name === 'content-range' || name === 'x-supabase-api-version';
		}
	});
};
