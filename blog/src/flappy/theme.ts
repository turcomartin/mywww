// The look that the game and the drawing of the brain share.
export const sharedCss = `
:host { --sky: var(--panel, #0b0f18); --bird: var(--orange, #ff914d); --pipe: var(--blue, #4e70ff); --ink-1: var(--ink, #f1f3f5); --ink-2: var(--text, #cdd4de); --ink-3: var(--muted, #a0aab8); --rule: var(--line, rgba(155,175,210,.23)); --focus: var(--bird);
  display: block; margin-block: 2rem; color: var(--ink-2); font-size: 1rem; line-height: 1.5; }
:host([hidden]) { display: none; }
* { box-sizing: border-box; }
.box { border: 1px solid var(--rule); background: var(--sky); }
button { min-height: 44px; padding: .5rem .9rem; border: 1px solid var(--rule); border-radius: 0; background: none; color: var(--ink-1); font: inherit; font-size: .92rem; font-weight: 600; line-height: 1.2; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
button:active:not(:disabled) { opacity: .75; }
button:hover:not(:disabled) { border-color: var(--bird); }
button:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
button:disabled { opacity: .5; cursor: default; }
.main { border-color: var(--bird); background: var(--bird); color: #08090c; }
canvas { display: block; width: 100%; height: auto; }
.controls { display: flex; flex-wrap: wrap; gap: .6rem; padding: .7rem 1rem 1rem; }
.note { margin: .7rem 0 0; color: var(--ink-3); font-size: .88rem; }
.note a { color: var(--blue-text, var(--pipe)); text-underline-offset: .25em; }
[hidden] { display: none !important; }
`;

export type Colors = Record<string, string>;

/** The colors of the page, ready for a canvas. */
export function readColors(host: HTMLElement, root: ShadowRoot): Colors {
  const colors: Colors = {};
  // Custom properties can point to each other, so let the browser resolve them.
  const probe = document.createElement('i');
  root.append(probe);
  for (const name of ['--sky', '--bird', '--pipe', '--ink-1', '--ink-3', '--rule']) {
    probe.style.color = `var(${name})`;
    colors[name] = getComputedStyle(probe).color;
  }
  probe.remove();
  colors['--good'] = getComputedStyle(host).getPropertyValue('--good').trim() || '#3ecf8e';
  return colors;
}

/** Calls back when the page changes between light and dark. Returns how to stop. */
export function onTheme(recolor: () => void): { disconnect(): void } {
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  scheme.addEventListener('change', recolor);
  const theme = new MutationObserver(recolor);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  return { disconnect() { scheme.removeEventListener('change', recolor); theme.disconnect(); } };
}

/** Clears a canvas and makes it sharp. After this, draw in a space of width x height. */
export function prepare(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const scale = Math.min(devicePixelRatio || 1, 2) * (canvas.clientWidth || width) / width;
  const w = Math.round(width * scale);
  const h = Math.round(height * scale);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const context = canvas.getContext('2d')!;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);
  return context;
}
