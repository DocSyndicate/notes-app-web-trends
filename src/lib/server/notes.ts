import type { Database } from '$lib/types/database';
import type { NoteFieldErrors, NoteFormValues, NoteRecord, NoteSummary } from '$lib/types/note';

type NoteRow = Database['public']['Tables']['notes']['Row'];

export const emptyNoteFormValues: NoteFormValues = {
	title: '',
	content: '',
	tagsInput: ''
};

function normalizeFormValue(value: FormDataEntryValue | null): string {
	return typeof value === 'string' ? value : '';
}

export function serializeTags(tags: string[]): string {
	return tags.join(', ');
}

export function mergeTags(...tagCollections: string[][]): string[] {
	const seen = new Set<string>();
	const merged: string[] = [];

	for (const tags of tagCollections) {
		for (const tag of tags) {
			const normalizedTag = tag.trim();

			if (!normalizedTag) {
				continue;
			}

			const key = normalizedTag.toLowerCase();

			if (seen.has(key)) {
				continue;
			}

			seen.add(key);
			merged.push(normalizedTag);
		}
	}

	return merged;
}

export function parseTagsInput(value: string): string[] {
	const seen = new Set<string>();

	return value
		.split(',')
		.map((tag) => tag.trim())
		.filter((tag) => {
			if (!tag) {
				return false;
			}

			const key = tag.toLowerCase();

			if (seen.has(key)) {
				return false;
			}

			seen.add(key);
			return true;
		});
}

export function extractNoteFormValues(formData: FormData): NoteFormValues {
	return {
		title: normalizeFormValue(formData.get('title')),
		content: normalizeFormValue(formData.get('content')),
		tagsInput: normalizeFormValue(formData.get('tags'))
	};
}

export function validateNoteForm(
	values: NoteFormValues,
	options: {
		requireTitle?: boolean;
	} = {}
): {
	values: NoteFormValues;
	fieldErrors: NoteFieldErrors;
	tags: string[];
} {
	const title = values.title.trim();
	const content = values.content;
	const tags = parseTagsInput(values.tagsInput);
	const fieldErrors: NoteFieldErrors = {};
	const requireTitle = options.requireTitle ?? true;

	if (!title && requireTitle) {
		fieldErrors.title = 'Title is required.';
	} else if (title.length > 160) {
		fieldErrors.title = 'Title must be 160 characters or fewer.';
	}

	if (!content.trim()) {
		fieldErrors.content = 'Content is required.';
	}

	return {
		values: {
			title,
			content,
			tagsInput: serializeTags(tags)
		},
		fieldErrors,
		tags
	};
}

export function noteRowToRecord(row: NoteRow): NoteRecord {
	return {
		id: row.id,
		title: row.title,
		content: row.content,
		tags: row.tags,
		createdAt: row.created_at,
		updatedAt: row.updated_at
	};
}

export function noteRowToSummary(row: NoteRow): NoteSummary {
	const normalizedContent = row.content.trim().replace(/\s+/g, ' ');

	return {
		id: row.id,
		title: row.title,
		excerpt: normalizedContent ? normalizedContent.slice(0, 140) : 'No content yet.',
		createdAt: row.created_at,
		updatedAt: row.updated_at,
		tags: row.tags
	};
}

export function noteRecordToFormValues(note: NoteRecord): NoteFormValues {
	return {
		title: note.title,
		content: note.content,
		tagsInput: serializeTags(note.tags)
	};
}
