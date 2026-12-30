import { getCollection, type CollectionEntry } from 'astro:content';
import { showDrafts } from './posts';

export type Note = CollectionEntry<'notes'>;

const colors = ['orange', 'paper', 'blue', 'mint'] as const;

export async function getNotes() {
  const notes = await getCollection('notes', ({ data }) => showDrafts || !data.draft);
  return notes.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf() || a.id.localeCompare(b.id));
}

// The text as it is in the file. Notes are plain text, not Markdown.
export const noteText = (note: Note) => (note.body ?? '').trim();

// The same name always gets the same color, so a new note doesn't repaint the others.
export const noteColor = (note: Note) =>
  note.data.color ?? colors[[...note.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % colors.length];

export function noteTitle(note: Note, max = 60) {
  const text = noteText(note).replace(/\s+/g, ' ');
  if (text.length <= max) return text;
  return `${text.slice(0, text.lastIndexOf(' ', max)).replace(/[,.:;]$/, '')}…`;
}
