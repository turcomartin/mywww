import { getCollection } from 'astro:content';

// Drafts show while you write (npm run dev:blog) and in a preview build
// (SHOW_DRAFTS=true npm run build:blog). The real site leaves them out.
export const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === 'true';

export async function getPosts() {
  const posts = await getCollection('posts', ({ data }) => showDrafts || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}
