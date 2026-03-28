export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
	public: {
		Tables: {
			notes: {
				Row: {
					id: string;
					user_id: string;
					title: string;
					content: string;
					tags: string[];
					created_at: string;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id?: string;
					title?: string;
					content?: string;
					tags?: string[];
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					id?: string;
					user_id?: string;
					title?: string;
					content?: string;
					tags?: string[];
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: 'notes_user_id_fkey';
						columns: ['user_id'];
						referencedRelation: 'users';
						referencedColumns: ['id'];
					}
				];
			};
		};
		Views: Record<string, never>;
		Functions: Record<string, never>;
		Enums: Record<string, never>;
		CompositeTypes: Record<string, never>;
	};
}
