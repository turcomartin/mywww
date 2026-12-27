// npm run card:test. No browser here: small stand-ins take the place of the page and of WebGL.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

registerHooks({
  resolve: (name, context, next) => (name.endsWith('?url') ? { url: `data:text/javascript,export default ${JSON.stringify(name)}`, shortCircuit: true } : next(name, context)),
});

type Call = [string, ...unknown[]];

/** Writes down each call, and answers like a WebGL that works. */
function fakeGL(calls: Call[], works = true): any {
  const answers: Record<string, (...a: any[]) => unknown> = {
    getProgramParameter: () => works,
    getShaderParameter: () => works,
    getAttribLocation: (_, name) => name,
    getUniformLocation: (_, name) => name,
    getExtension: () => null,
    getParameter: () => 4096,
  };
  return new Proxy({}, {
    get: (_, name: string) => (/^[A-Z0-9_]+$/.test(name) ? name : (...a: unknown[]) => {
      calls.push([name, ...a.map((v) => (v instanceof Float32Array || Array.isArray(v) ? Array.from(v as number[]) : v))]);
      return answers[name]?.(...a) ?? {};
    }),
  });
}

const designer = (() => {
  const html = readFileSync(new URL('../../public/arrive/card/index.html', import.meta.url), 'utf8');
  const from = (a: string, b: string) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
  return { html, from };
})();

/** Runs the 3D part of the designer as it is, and gives back the calls of one picture. */
function designerCalls(view: object, table: string, paper: string): Call[] {
  const calls: Call[] = [];
  const code = `const S={size:'m',table},theme=()=>({stone:paper}),$=()=>({getContext:()=>gl0});
    ${designer.from('const SIZES=', '\n')}
    ${designer.from('const rgb=', '\n')}
    ${designer.from('const view=', '// The two sides as pictures')}
    startGL();Object.assign(view,start);render(500,400,12);`;
  new Function('gl0', 'table', 'paper', 'start', code)(fakeGL(calls), table, paper, view);
  return calls;
}

const drawing = (calls: Call[]) => calls.filter(([name]) => /^(uniform(Matrix4fv|1f|2f|3fv)|bufferData|drawArrays|viewport|clear|clearColor)$/.test(name))
  .sort((a, b) => (String(a.slice(0, 2)) < String(b.slice(0, 2)) ? -1 : 1));
const shaders = (calls: Call[]) => calls.filter(([name]) => name === 'shaderSource').map((call) => String(call[2]).trim());

// The page around the element
let frames = new Map<number, (now: number) => void>();
let clock = 0;
let ids = 0;
const timers: (() => void)[] = [];
const intersections: ((entries: { isIntersecting: boolean }[]) => void)[] = [];
let reduced = false;
let glWorks: 'yes' | 'no' = 'yes';

class FakeElement {
  attributes: Record<string, string> = {};
  listeners: Record<string, (event: any) => void> = {};
  classes = new Set<string>();
  classList = { add: (c: string) => this.classes.add(c), remove: (c: string) => this.classes.delete(c) };
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  innerHTML = '';
  value = '';
  clientWidth = 400;
  clientHeight = 320;
  width = 0;
  height = 0;
  calls: Call[] = [];
  gl: any = null;
  isConnected = true;
  children: Record<string, any> = {};
  getAttribute(name: string) { return this.attributes[name] ?? null; }
  setAttribute(name: string, value: string) { this.attributes[name] = value; }
  addEventListener(name: string, run: (event: any) => void) { this.listeners[name] = run; }
  setPointerCapture() {}
  getContext(kind: string) {
    if (kind === '2d') return { drawImage() {} };
    return glWorks === 'yes' ? (this.gl ??= fakeGL(this.calls)) : null;
  }
  attachShadow() {
    const root: any = new FakeElement();
    const one = (selector: string) => {
      if (selector === 'input' && !root.innerHTML.includes('<input')) return null;
      return (root.children[selector] ??= new FakeElement());
    };
    root.querySelector = one;
    root.querySelectorAll = () => [...root.innerHTML.matchAll(/data-spot="(\w+)"/g)].map(([, spot]) => { const b = one(spot); b.dataset.spot = spot; return b; });
    (this as any).shadow = root;
    return root;
  }
}
const registry: Record<string, any> = {};
Object.assign(globalThis, {
  HTMLElement: FakeElement,
  document: { createElement: () => new FakeElement() },
  Image: class { src = ''; async decode() {} },
  IntersectionObserver: class { constructor(run: any) { intersections.push(run); } observe() {} disconnect() {} },
  ResizeObserver: class { observe() {} disconnect() {} },
  customElements: { get: (n: string) => registry[n], define: (n: string, c: any) => { registry[n] = c; } },
  requestAnimationFrame: (run: any) => { frames.set(++ids, run); return ids; },
  cancelAnimationFrame: (id: number) => { frames.delete(id); },
  matchMedia: () => ({ matches: reduced }),
  devicePixelRatio: 2,
  window: { setTimeout: (run: any) => timers.push(run) },
});
performance.now = () => clock;

const { Scene } = await import('../src/table-card/scene.ts');
await import('../src/table-card/element.ts');

const tick = (ms = 16) => { clock += ms; const now = frames; frames = new Map(); for (const run of now.values()) run(clock); };
const settle = () => { for (let i = 0; i < 100; i++) tick(); };
const last = (calls: Call[], name: string, first?: string) => calls.findLast((c) => c[0] === name && (!first || c[1] === first))!;

async function card(name: string, near = true) {
  const element: any = new registry['table-card']();
  element.attributes.card = name;
  element.connectedCallback();
  if (near) { intersections.at(-1)!([{ isIntersecting: true }]); await new Promise((r) => setImmediate(r)); }
  const part = (s: string) => element.shadow.children[s];
  return { element, canvas: part('canvas') as FakeElement, part, turned: () => last(part('canvas').calls, 'uniform2f').slice(2) as number[] };
}
const faces = (turned: number[], yaw: number) => { assert.ok(Math.abs(turned[0] - Math.cos(yaw)) < 1e-6 && Math.abs(turned[1] - Math.sin(yaw)) < 1e-6, `${turned} is not ${yaw}`); };

test('the drawing is the same as in the card designer, at every moment of the fold', () => {
  for (const paper of ['#6a1a33', '#16060f']) for (const fold of [0, .2, .35, .6, .85, 1]) for (const [yaw, pitch] of [[-.42, .2], [2.7, 1.1]]) {
    const calls: Call[] = [];
    const scene = new Scene({ getContext: () => fakeGL(calls) } as any, [{}, {}] as any, paper, 'wood');
    scene.render(500, 400, { yaw, pitch, fold }, 12);
    const theirs = designerCalls({ yaw, pitch, fold }, 'wood', paper);
    assert.deepEqual(shaders(calls), shaders(theirs));
    assert.deepEqual(drawing(calls), drawing(theirs));
  }
});

test('nothing starts until the card is close to the screen, and nothing moves by itself', async () => {
  const far = await card('any', false);
  assert.equal(far.canvas.calls.length, 0);
  const { canvas } = await card('any');
  assert.ok(canvas.classes.has('on'));
  settle();
  assert.equal(canvas.calls.filter(([n]) => n === 'drawArrays').length, 1);
});

test('a finger turns the card but does not tilt it, and a mouse does both', async () => {
  for (const [pointerType, tilts] of [['touch', false], ['mouse', true]] as const) {
    const { canvas, turned } = await card('any');
    const before = last(canvas.calls, 'uniformMatrix4fv')[3];
    const pointer: any = canvas;
    pointer.onpointerdown({ pointerId: 1, pointerType, button: 0, clientX: 200, clientY: 100 });
    pointer.onpointermove({ pointerId: 1, clientX: 200, clientY: 160 });
    tick();
    if (tilts) assert.notDeepEqual(last(canvas.calls, 'uniformMatrix4fv')[3], before);
    else faces(turned(), -.42);
    pointer.onpointermove({ pointerId: 1, clientX: 100, clientY: 160 });
    tick();
    faces(turned(), -.42 + .9);
    pointer.onpointercancel(); // the page starts to scroll
    assert.equal(pointer.onpointermove, null);
  }
});

test('the buttons turn the card, at once with reduced motion', async () => {
  const { part, canvas, turned } = await card('any');
  part('back').onclick();
  tick(); tick();
  assert.notDeepEqual(turned(), [Math.cos(Math.PI - .42), Math.sin(Math.PI - .42)]);
  settle();
  faces(turned(), Math.PI - .42);
  reduced = true;
  part('side').onclick();
  tick();
  faces(turned(), -1.25);
  reduced = false;
  timers.at(-1)!(); // it stopped: the fine picture, at the full size
  tick();
  assert.equal(last(canvas.calls, 'uniform1f')[2], 36);
  assert.equal(canvas.width, 800);
});

test('the slider folds the card and says how much', async () => {
  const { part, canvas } = await card('lisbon');
  const slider = part('input');
  assert.equal(slider.value, '60');
  for (const [value, text] of [['0', 'Flat'], ['35', '35% folded'], ['100', 'Folded, on the table']]) {
    slider.value = value;
    slider.oninput();
    tick();
    assert.equal(slider.attributes['aria-valuetext'], text);
    const mine: Call[] = [];
    new Scene({ getContext: () => fakeGL(mine) } as any, [{}, {}] as any, '#16060f', 'wood').render(1, 1, { yaw: -.5, pitch: .2, fold: Number(value) / 100 }, 12);
    assert.deepEqual(last(canvas.calls, 'bufferData'), last(mine, 'bufferData'));
  }
});

test('a slow phone gets a rougher picture while the card moves', async () => {
  const { canvas } = await card('any');
  const pointer: any = canvas;
  pointer.onpointerdown({ pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0 });
  for (let i = 1; i < 8; i++) { pointer.onpointermove({ pointerId: 1, clientX: i * 5, clientY: 0 }); tick(80); tick(80); }
  assert.equal(last(canvas.calls, 'uniform1f')[2], 6);
  assert.equal(canvas.width, 400);
});

test('without WebGL the still picture stays, and the page says so', async () => {
  glWorks = 'no';
  const { part, canvas } = await card('any');
  glWorks = 'yes';
  assert.ok(!canvas.classes.has('on'));
  assert.match(part('.controls').innerHTML, /this is a picture/);
});

test('when the phone takes the 3D away, the still picture comes back, and then the card', async () => {
  const { canvas } = await card('any');
  canvas.listeners.webglcontextlost({ preventDefault() {} });
  assert.ok(!canvas.classes.has('on'));
  canvas.listeners.webglcontextrestored({});
  await new Promise((r) => setImmediate(r));
  assert.ok(canvas.classes.has('on'));
});
