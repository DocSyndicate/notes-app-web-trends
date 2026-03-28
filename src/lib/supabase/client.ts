import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { requireSupabasePublicConfig } from './config';
import type { Database } from '$lib/types/database';

export type BrowserSupabaseClient = SupabaseClient<Database>;

let browserClient: BrowserSupabaseClient | null = null;

export function createBrowserSupabaseClient(fetch: typeof globalThis.fetch): BrowserSupabaseClient {
	const { url, key } = requireSupabasePublicConfig();

	if (!browserClient) {
		browserClient = createBrowserClient<Database>(url, key, {
			global: {
				fetch
			}
		});
	}

	return browserClient;
}
