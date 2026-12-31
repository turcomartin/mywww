// The button after the intro glides down to the game, in place of the browser's instant jump.
// Without this script, with reduced motion or in a new tab, it stays a plain link.
const link = document.querySelector<HTMLAnchorElement>('a[data-glide]');

link?.addEventListener('click', (event) => {
  const target = document.getElementById(link.hash.slice(1));
  if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: 'smooth' });

  // The page can shift on the way, for example when the font loads. So put it in place at the end,
  // but not when the reader has taken over.
  const over = new AbortController();
  const options = { signal: over.signal, passive: true };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate']) addEventListener(type, () => over.abort(), options);
  addEventListener('scrollend', () => { over.abort(); target.scrollIntoView(); }, options);
});
