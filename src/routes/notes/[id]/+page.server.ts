import { error, fail, redirect } from '@sveltejs/kit';
import {
	extractNoteFormValues,
	noteRecordToFormValues,
	noteRowToRecord,
	validateNoteForm
} from '$lib/server/notes';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const { user } = await locals.safeGetSession();

	if (!locals.supabase || !user) {
		redirect(303, '/login');
	}

	const { data: row, error: loadError } = await locals.supabase
		.from('notes')
		.select('id, user_id, title, content, tags, created_at, updated_at')
		.eq('id', params.id)
		.eq('user_id', user.id)
		.maybeSingle();

	if (loadError) {
		throw error(500, 'Note could not be loaded.');
	}

	if (!row) {
		throw error(404, 'Note not found.');
	}

	const note = noteRowToRecord(row);

	return {
		note,
		values: noteRecordToFormValues(note),
		justCreated: url.searchParams.get('created') === '1',
		aiMode: url.searchParams.get('ai') ?? null,
		aiErrorCode: url.searchParams.get('aiCode') ?? null,
		aiErrorHint: url.searchParams.get('aiHint') ?? null
	};
};

export const actions: Actions = {
	update: async ({ request, locals, params }) => {
		const { user } = await locals.safeGetSession();

		if (!locals.supabase || !user) {
			redirect(303, '/login');
		}

		const formData = await request.formData();
		const rawValues = extractNoteFormValues(formData);
		const { values, fieldErrors, tags } = validateNoteForm(rawValues);

		if (fieldErrors.title || fieldErrors.content) {
			return fail(400, {
				success: false,
				values,
				fieldErrors,
				message: 'Please fix the highlighted fields.'
			});
		}

		const { data: updatedNote, error: updateError } = await locals.supabase
			.from('notes')
			.update({
				title: values.title,
				content: values.content,
				tags
			})
			.eq('id', params.id)
			.eq('user_id', user.id)
			.select('id')
			.maybeSingle();

		if (updateError) {
			return fail(500, {
				success: false,
				values,
				fieldErrors: {},
				message: 'The note could not be updated. Please try again.'
			});
		}

		if (!updatedNote) {
			throw error(404, 'Note not found.');
		}

		redirect(303, '/dashboard');
	},
	delete: async ({ locals, params }) => {
		const { user } = await locals.safeGetSession();

		if (!locals.supabase || !user) {
			redirect(303, '/login');
		}

		const { data: deletedNote, error: deleteError } = await locals.supabase
			.from('notes')
			.delete()
			.eq('id', params.id)
			.eq('user_id', user.id)
			.select('id')
			.maybeSingle();

		if (deleteError) {
			return fail(500, {
				success: false,
				message: 'The note could not be deleted. Please try again.'
			});
		}

		if (!deletedNote) {
			throw error(404, 'Note not found.');
		}

		redirect(303, '/dashboard');
	}
};
