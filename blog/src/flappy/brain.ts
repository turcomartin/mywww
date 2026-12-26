// <flappy-brain>: draws the brain of the best bird of the game on the same
// page, and marks the numbers that chance changed. It moves only when a
// generation ends or somebody taps a button.
import { HIDDEN, INPUTS, SIZE, think } from './evolution.ts';
import type { Brain } from './evolution.ts';
import type { FlappyBirds, Generation } from './element.ts';
import { GAP, HEIGHT } from './game.ts';
import { onTheme, prepare, readColors, sharedCss } from './theme.ts';
import type { Colors } from './theme.ts';

const SEES = ['height', 'speed', 'pipe distance', 'gap top', 'gap bottom', 'gap speed'];
const SAYS = ['wait', 'flap'];
const OUT = (INPUTS + 1) * HIDDEN;

const css = `
.controls { gap: .5rem; padding-bottom: 0; }
.controls button { padding-inline: .7rem; }
.top { padding: .7rem 1rem .9rem; }
/* Room for the longest text, so the drawing doesn't jump. */
.top p { margin: 0; min-height: 9em; color: var(--ink-1); font-variant-numeric: tabular-nums; }
.views { display: grid; grid-template-columns: minmax(0, 1fr); border-top: 1px solid var(--rule); }
figure { margin: 0; padding: .9rem 1rem 1rem; }
figure + figure { border-top: 1px solid var(--rule); }
h3 { margin: 0 0 .5rem; color: var(--ink-1); font-size: 1rem; font-weight: 600; line-height: 1.3; }
.net { height: 250px; }
.map { height: 220px; }
figcaption { margin-top: .6rem; color: var(--ink-3); font-size: .88rem; }
@container (min-width: 38rem) {
  .top p { min-height: 3em; }
  .net, .map { height: 280px; }
  .views { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
  figure + figure { border-top: 0; border-left: 1px solid var(--rule); }
}
`;

const html = `
<div class="box" style="container-type: inline-size">
  <div class="controls">
    <button class="main" data-do="next">Next generation</button>
    <button data-do="skip">Skip 10</button>
    <button data-do="back">Back</button>
  </div>
  <div class="top"><p></p></div>
  <div class="views">
    <figure>
      <h3>What is in its brain?</h3>
      <canvas class="net" role="img"></canvas>
      <figcaption>Each line and circle is a number: thick is strong, solid says “more”, dashed says “less”. Chance just changed the orange ones with a diamond.</figcaption>
    </figure>
    <figure>
      <h3>When does it flap?</h3>
      <canvas class="map" role="img"></canvas>
      <figcaption>Triangle: flap. Dot: wait. This is what all the numbers add up to.</figcaption>
    </figure>
  </div>
</div>
`;

/** Says which line or circle a number belongs to. */
function place(i: number): string {
  if (i >= SIZE - 2) return `“${SAYS[i - (SIZE - 2)]}” itself`;
  if (i >= OUT) return `circle ${Math.floor((i - OUT) / 2) + 1} to “${SAYS[(i - OUT) % 2]}”`;
  const circle = Math.floor(i / (INPUTS + 1)) + 1;
  const input = i % (INPUTS + 1);
  return input === INPUTS ? `circle ${circle} itself` : `“${SEES[input]}” to circle ${circle}`;
}

/** Tells in words what is new in this brain. */
export function describe({ number, brain, birth }: Generation): string {
  if (!birth) return `The best bird of generation ${number}. It has no parents, so all its ${SIZE} numbers are random.`;
  const { mother, father, fromMother, changed } = birth;
  let first = 0;
  let second = 0;
  let chance = 0;
  let biggest = -1;
  const before = (i: number) => (fromMother[i] ? mother[i] : father[i]);
  for (let i = 0; i < SIZE; i++) {
    if (changed[i]) {
      chance++;
      if (biggest < 0 || Math.abs(brain[i] - before(i)) > Math.abs(brain[biggest] - before(biggest))) biggest = i;
    } else if (fromMother[i]) first++;
    else second++;
  }
  const parents = mother === father
    ? `${first + second} of its ${SIZE} numbers come from its only parent`
    : `Of its ${SIZE} numbers, ${first} come from one parent, ${second} from the other`;
  const change = chance
    ? ` The biggest change: ${place(biggest)}, from ${before(biggest).toFixed(2)} to ${brain[biggest].toFixed(2)}.`
    : '';
  return `The best bird of generation ${number}. ${parents}, and chance changed ${chance}.${change}`;
}

export class FlappyBrain extends HTMLElement {
  private root = this.attachShadow({ mode: 'open' });
  private game: FlappyBirds | null = null;
  /** Which generation is on the screen. -1 is a bird that has not flown yet. */
  private at = -1;
  private known = 0;
  private colors: Colors = {};
  private observers: { disconnect(): void }[] = [];

  private $ = <T extends HTMLElement>(selector: string) => this.root.querySelector<T>(selector)!;

  connectedCallback() {
    this.game = document.querySelector<FlappyBirds>('flappy-birds');
    // Without the game there is no brain to show.
    this.hidden = !this.game;
    if (!this.game) return;
    this.root.innerHTML = `<style>${sharedCss}${css}</style>${html}`;

    const act: Record<string, () => void> = {
      next: () => { if (this.at < this.known - 1) this.go(this.at + 1); else this.learn(1); },
      skip: () => this.learn(10),
      back: () => this.go(this.at - 1),
    };
    this.root.querySelectorAll<HTMLButtonElement>('[data-do]').forEach((button) => {
      button.onclick = () => { this.$('.top p').setAttribute('aria-live', 'polite'); act[button.dataset.do!](); };
    });

    // In a part of the post that starts closed, a link to it opens it.
    const details = this.closest('details');
    const openLinked = () => {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (details && target && details.contains(target)) details.open = true;
    };
    openLinked();
    addEventListener('hashchange', openLinked);

    const game = this.game;
    const news = () => this.follow();
    game.addEventListener('generation', news);
    const size = new ResizeObserver(() => this.draw());
    size.observe(this.$('.net'));
    const recolor = () => { this.colors = readColors(this, this.root); this.draw(); };
    this.observers = [size, onTheme(recolor), { disconnect() { game.removeEventListener('generation', news); removeEventListener('hashchange', openLinked); } }];
    this.colors = readColors(this, this.root);
    this.follow();
  }

  disconnectedCallback() { this.observers.forEach((observer) => observer.disconnect()); }

  private learn(count: number) {
    this.at = this.known - 1;
    this.root.querySelectorAll('button').forEach((button) => { button.disabled = true; });
    this.game!.skip(count);
  }

  /** Shows the newest bird, but not to a reader who went back to an older one. */
  private follow() {
    const { length } = this.game!.generations;
    const newest = this.at >= this.known - 1;
    this.known = length;
    this.go(newest || this.at >= length ? length - 1 : this.at);
  }

  private go(at: number) {
    this.at = at;
    const shown = this.shown();
    const text = shown
      ? describe(shown)
      : `Generation 1 has not flown yet. This is one of its 200 birds, and all its ${SIZE} numbers are random.`;
    if (this.$('.top p').textContent !== text) this.$('.top p').textContent = text;
    const button = (name: string) => this.$<HTMLButtonElement>(`[data-do=${name}]`);
    button('next').disabled = false;
    button('skip').disabled = false;
    button('back').disabled = at < 1;
    this.draw();
  }

  private shown(): Generation | undefined { return this.game!.generations[this.at]; }

  private draw() {
    if (!this.game || !this.colors['--sky']) return;
    const shown = this.shown();
    const brain = shown?.brain ?? this.game.newborn;
    this.drawNet(brain, shown?.birth?.changed);
    this.drawMap(brain);
  }

  private drawNet(brain: Brain, changed?: Uint8Array) {
    const canvas = this.$<HTMLCanvasElement>('.net');
    const width = canvas.clientWidth || 320;
    const height = canvas.clientHeight || 280;
    const c = prepare(canvas, width, height);
    const left = 100;
    const right = width - 44;
    const middle = (left + right) / 2;
    const row = (i: number, count: number) => 14 + (i + 0.5) * ((height - 28) / count);
    const sees = SEES.map((_, i) => ({ x: left, y: row(i, INPUTS) }));
    const cells = Array.from({ length: HIDDEN }, (_, i) => ({ x: middle, y: row(i, HIDDEN) }));
    const says = SAYS.map((_, i) => ({ x: right, y: row(i * 2 + 1, 4) }));

    const lines: { i: number; a: { x: number; y: number }; b: { x: number; y: number } }[] = [];
    cells.forEach((cell, h) => {
      sees.forEach((a, n) => lines.push({ i: h * (INPUTS + 1) + n, a, b: cell }));
      says.forEach((b, n) => lines.push({ i: OUT + h * 2 + n, a: cell, b }));
    });
    // The changed ones go last, so they are on top.
    const isNew = (i: number) => (changed?.[i] ? 1 : 0);
    lines.sort((a, b) => isNew(a.i) - isNew(b.i));

    const strength = (i: number) => Math.min(Math.abs(brain[i]) / 2.5, 1);
    const ink = (i: number) => (isNew(i) ? this.colors['--bird'] : brain[i] >= 0 ? this.colors['--pipe'] : this.colors['--ink-3']);
    const diamond = (x: number, y: number) => {
      c.beginPath();
      c.moveTo(x, y - 6); c.lineTo(x + 6, y); c.lineTo(x, y + 6); c.lineTo(x - 6, y);
      c.closePath();
      c.fillStyle = this.colors['--bird'];
      c.fill();
      c.strokeStyle = this.colors['--sky'];
      c.lineWidth = 1.5;
      c.stroke();
    };

    for (const { i, a, b } of lines) {
      c.globalAlpha = isNew(i) ? 1 : 0.2 + 0.8 * strength(i);
      c.strokeStyle = ink(i);
      c.lineWidth = Math.max(0.7 + 4 * strength(i), isNew(i) ? 1.8 : 0);
      c.setLineDash(brain[i] < 0 ? [5, 4] : []);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
    c.setLineDash([]);
    c.globalAlpha = 1;

    // A circle has a number of its own: how easily it reacts.
    const circle = ({ x, y }: { x: number; y: number }, i: number, name = '') => {
      c.beginPath();
      c.arc(x, y, 10, 0, Math.PI * 2);
      c.fillStyle = this.colors['--sky'];
      c.fill();
      c.strokeStyle = ink(i);
      c.lineWidth = 1 + 2.5 * strength(i);
      c.setLineDash(brain[i] < 0 ? [3, 3] : []);
      c.stroke();
      c.setLineDash([]);
      c.fillStyle = this.colors['--ink-1'];
      c.fillText(name, x, y + 0.5);
    };
    c.font = '600 12px "Work Sans", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    cells.forEach((cell, h) => circle(cell, h * (INPUTS + 1) + INPUTS, String(h + 1)));
    says.forEach((cell, n) => circle(cell, SIZE - 2 + n));

    for (const { i, a, b } of lines) {
      if (!isNew(i)) continue;
      // Not all in the middle, where the lines cross.
      const t = 0.3 + 0.4 * ((i * 0.618) % 1);
      diamond(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
    }
    cells.forEach((cell, h) => { if (isNew(h * (INPUTS + 1) + INPUTS)) diamond(cell.x + 9, cell.y - 8); });
    says.forEach((cell, n) => { if (isNew(SIZE - 2 + n)) diamond(cell.x + 9, cell.y - 8); });

    c.font = '13px "Work Sans", sans-serif';
    c.textBaseline = 'middle';
    c.fillStyle = this.colors['--ink-1'];
    c.textAlign = 'right';
    sees.forEach(({ x, y }, i) => {
      c.fillText(SEES[i], x - 10, y);
      c.beginPath();
      c.arc(x, y, 3, 0, Math.PI * 2);
      c.fill();
    });
    c.textAlign = 'left';
    says.forEach(({ x, y }, i) => c.fillText(SAYS[i], x + 14, y));
    canvas.setAttribute('aria-label', `A small network: ${INPUTS} things the bird sees, ${HIDDEN} circles in the middle, and two answers, wait or flap. ${changed?.reduce((sum, n) => sum + n, 0) ?? 0} of its ${SIZE} numbers are marked as changed by chance.`);
  }

  private drawMap(brain: Brain) {
    const canvas = this.$<HTMLCanvasElement>('.map');
    const width = canvas.clientWidth || 320;
    const height = canvas.clientHeight || 280;
    const c = prepare(canvas, width, height);
    const left = 48;
    const bottom = height - 26;
    const speeds = Array.from({ length: 11 }, (_, i) => i * 2.4 - 12);
    const heights = Array.from({ length: 11 }, (_, i) => 40 + i * 32);
    const x = (i: number) => left + (i + 0.5) * ((width - left) / speeds.length);
    const y = (birdY: number) => ((birdY - 24) / 352) * bottom;
    // One pipe a short way ahead, with its gap in the middle and not moving.
    const gapTop = (HEIGHT - GAP) / 2;
    const gapBottom = gapTop + GAP;

    c.fillStyle = this.colors['--pipe'];
    c.globalAlpha = 0.16;
    c.fillRect(left, 0, width - left, y(gapTop));
    c.fillRect(left, y(gapBottom), width - left, bottom - y(gapBottom));
    c.globalAlpha = 1;

    let flaps = 0;
    for (const birdY of heights) {
      speeds.forEach((birdV, i) => {
        const flap = think(brain, { birdY, birdV, pipeX: 120, gapTop, gapBottom, gapV: 0 });
        c.beginPath();
        if (flap) {
          flaps++;
          c.fillStyle = this.colors['--bird'];
          c.moveTo(x(i), y(birdY) - 6);
          c.lineTo(x(i) + 6, y(birdY) + 5);
          c.lineTo(x(i) - 6, y(birdY) + 5);
        } else {
          c.fillStyle = this.colors['--ink-3'];
          c.arc(x(i), y(birdY), 1.8, 0, Math.PI * 2);
        }
        c.fill();
      });
    }

    c.font = '13px "Work Sans", sans-serif';
    c.fillStyle = this.colors['--ink-1'];
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillText('high', 0, y(56));
    c.fillText('gap', 0, y(HEIGHT / 2));
    c.fillText('low', 0, y(344));
    c.fillText('rising', left, height - 9);
    c.textAlign = 'right';
    c.fillText('falling', width, height - 9);
    const all = heights.length * speeds.length;
    canvas.setAttribute('aria-label', `A grid of bird heights and speeds. This bird flaps in ${flaps} of ${all} places${flaps === 0 ? ': never' : flaps === all ? ': always' : ''}.`);
  }
}

if (!customElements.get('flappy-brain')) customElements.define('flappy-brain', FlappyBrain);
