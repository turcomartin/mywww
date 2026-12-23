import { defineConfig } from 'astro/config';
import { site } from './site.mjs';

// The blog is its own small site. It shares the packages, the font and the
// background of the portfolio, which live one folder up.
export default defineConfig({
  site: site.url,
  vite: { server: { fs: { allow: ['..'] } } },
});
