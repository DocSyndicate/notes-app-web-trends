import { redirect } from '@sveltejs/kit';
import { noteRowToSummary } from '$lib/server/notes';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	const { user } = await locals.safeGetSession();

	if (!locals.supabase || !user) {
		redirect(303, '/login');
	}

	const { data: rows, error } = await locals.supabase
		.from('notes')
		.select('id, user_id, title, content, tags, created_at, updated_at')
		.eq('user_id', user.id)
		.order('created_at', { ascending: false });

	if (error) {
		return {
			notes: [],
			loadError: 'Notes could not be loaded yet.'
		};
	}

	return {
		notes: (rows ?? []).map(noteRowToSummary),
		loadError: null
	};
};
