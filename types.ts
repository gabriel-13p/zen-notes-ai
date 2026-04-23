export type NoteId = string;
export type CategoryId = string;

export interface Note {
  id: NoteId;
  title: string;
  content: string; // Markdown content
  category_id: CategoryId;
  tags: string[];
  is_pinned: boolean;
  created_at: string; // ISO string
  updated_at: string; // ISO string
  image?: string; // Base64 data URL
}

export interface Category {
  id: CategoryId;
  name: string;
}