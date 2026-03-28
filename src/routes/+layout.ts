import { browser } from '$app/environment';
import { createBrowserSupabaseClient } from '$lib/supabase/client';
import type { LayoutLoad } from './$types';

export const load: LayoutLoad = async ({ data, depends, fetch }) => {
	depends('supabase:auth');

	const supabase =
		browser && data.supabaseConfigured ? createBrowserSupabaseClient(fetch) : null;

	return {
		...data,
		supabase
	};
};
