import type { APIRoute } from 'astro';
import { getPosts } from '../posts';
import { site } from '../../site.mjs';

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

// The list of posts for RSS readers. Each item links to the post on the blog.
export const GET: APIRoute = async () => {
  const items = (await getPosts()).map(({ id, data }) => {
    const url = new URL(`/${id}/`, site.url).href;
    return `<item><title>${escape(data.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${data.date.toUTCString()}</pubDate><description>${escape(data.description)}</description></item>`;
  });
  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${escape(`${site.author}, blog`)}</title><link>${site.url}/</link><description>${escape(site.intro)}</description><language>en</language>
<atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml" />
${items.join('\n')}
</channel></rss>
`;
  return new Response(feed, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
