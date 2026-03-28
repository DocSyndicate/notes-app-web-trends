import { createServerClient } from '@supabase/ssr';
import type { RequestEvent } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireSupabasePublicConfig } from './config';
import type { Database } from '$lib/types/database';

export type ServerSupabaseClient = SupabaseClient<Database>;
export type SupabaseCookieSnapshot = Array<{ name: string; value: string }>;

export function createRequestSupabaseClient(event: RequestEvent): ServerSupabaseClient {
	const { url, key } = requireSupabasePublicConfig();

	return createServerClient<Database>(url, key, {
		global: {
			fetch: event.fetch
		},
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll: (cookiesToSet) => {
				cookiesToSet.forEach(({ name, value, options }) => {
					event.cookies.set(name, value, {
						...options,
						path: '/'
					});
				});
			}
		}
	});
}

export function createLoadSupabaseClient(
	fetch: typeof globalThis.fetch,
	cookies: SupabaseCookieSnapshot
): ServerSupabaseClient {
	const { url, key } = requireSupabasePublicConfig();

	return createServerClient<Database>(url, key, {
		global: {
			fetch
		},
		cookies: {
			getAll: () => cookies
		}
	});
}
