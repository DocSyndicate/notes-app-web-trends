import { redirect } from '@sveltejs/kit';
import { noteRowToSummary } from '$lib/server/notes';
import type { Database } from '$lib/types/database';
import type { PageServerLoad } from './$types';

type SearchFilters = {
	freeText: string;
	tag: string;
	dateFrom: string;
	dateTo: string;
};

type NoteRow = Database['public']['Tables']['notes']['Row'];

function normalizeTextFilter(value: string | null): string {
	return (value ?? '').trim();
}

function normalizeDateFilter(value: string | null): string {
	if (!value) {
		return '';
	}

	return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
}

function buildDateStart(dateValue: string): string {
	return new Date(`${dateValue}T00:00:00.000Z`).toISOString();
}

function buildDateEnd(dateValue: string): string {
	const endDate = new Date(`${dateValue}T00:00:00.000Z`);
	endDate.setUTCDate(endDate.getUTCDate() + 1);
	return endDate.toISOString();
}

function matchesFreeText(note: NoteRow, freeText: string): boolean {
	if (!freeText) {
		return true;
	}

	const query = freeText.toLowerCase();

	return (
		note.title.toLowerCase().includes(query) ||
		note.content.toLowerCase().includes(query) ||
		note.tags.some((tag) => tag.toLowerCase().includes(query))
	);
}

function matchesTag(note: NoteRow, tag: string): boolean {
	if (!tag) {
		return true;
	}

	const normalizedTag = tag.toLowerCase();

	return note.tags.some((noteTag) => noteTag.toLowerCase().includes(normalizedTag));
}

function extractFilters(url: URL): {
	filters: SearchFilters;
	filterError: string | null;
} {
	const filters: SearchFilters = {
		freeText: normalizeTextFilter(url.searchParams.get('q')),
		tag: normalizeTextFilter(url.searchParams.get('tag')),
		dateFrom: normalizeDateFilter(url.searchParams.get('from')),
		dateTo: normalizeDateFilter(url.searchParams.get('to'))
	};

	if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
		return {
			filters,
			filterError: 'The start date must be before or equal to the end date.'
		};
	}

	return {
		filters,
		filterError: null
	};
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();

	if (!locals.supabase || !user) {
		redirect(303, '/login');
	}

	const { filters, filterError } = extractFilters(url);

	if (filterError) {
		return {
			filters,
			notes: [],
			loadError: null,
			filterError
		};
	}

	let query = locals.supabase
		.from('notes')
		.select('id, user_id, title, content, tags, created_at, updated_at')
		.eq('user_id', user.id)
		.order('created_at', { ascending: false });

	if (filters.dateFrom) {
		query = query.gte('created_at', buildDateStart(filters.dateFrom));
	}

	if (filters.dateTo) {
		query = query.lt('created_at', buildDateEnd(filters.dateTo));
	}

	const { data: rows, error } = await query;

	if (error) {
		return {
			filters,
			notes: [],
			loadError: 'Search results could not be loaded right now.',
			filterError: null
		};
	}

	const notes = (rows ?? [])
		.filter((note) => matchesFreeText(note, filters.freeText) && matchesTag(note, filters.tag));

	return {
		filters,
		notes: notes.map(noteRowToSummary),
		loadError: null,
		filterError: null
	};
};
