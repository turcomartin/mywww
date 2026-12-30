import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  // Files that start with "_" are not posts, like _template.md.
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

// The sticky notes: one small file per note. The text of the file is the text of the note.
const notes = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/notes' }),
  schema: z.object({
    date: z.coerce.date(),
    draft: z.boolean().default(false),
    // Without a color, the note gets one from its name.
    color: z.enum(['orange', 'paper', 'blue', 'mint']).optional(),
    // The name of a post to read more, like cli-vs-mcp.
    post: z.string().optional(),
    // Or a link to another page.
    link: z.object({ text: z.string(), url: z.url() }).optional(),
  }),
});

export const collections = { posts, notes };
