export interface NoteSummary {
	id: string;
	title: string;
	excerpt: string;
	createdAt: string;
	updatedAt: string;
	tags: string[];
}

export interface NoteRecord {
	id: string;
	title: string;
	content: string;
	tags: string[];
	createdAt: string;
	updatedAt: string;
}

export interface NoteFormValues {
	title: string;
	content: string;
	tagsInput: string;
}

export type NoteFieldErrors = Partial<Record<'title' | 'content', string>>;
