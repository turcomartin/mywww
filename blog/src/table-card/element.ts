// <table-card>: a table card in 3D for a post. Inside the tag goes a still picture of it,
// for readers without JavaScript or 3D. It draws only when you touch it, never by itself.
import { Scene, ease } from './scene.ts';
import type { View } from './scene.ts';
import anyFront from './any-front.webp?url';
import anyBack from './any-back.webp?url';
import lisbonFront from './lisbon-front.webp?url';
import lisbonBack from './lisbon-back.webp?url';

/** The first thing you see is the still picture, so `start` is the moment that the picture shows. */
export const CARDS = {
  any: { sides: [anyFront, anyBack], paper: '#6a1a33', start: { yaw: -.42, pitch: .2, fold: 1 }, folds: false },
  lisbon: { sides: [lisbonFront, lisbonBack], paper: '#16060f', start: { yaw: -.5, pitch: .2, fold: .6 }, folds: true },
} as const;

const SPOTS: Record<string, [number, number]> = { front: [-.42, .2], side: [-1.25, .24], back: [Math.PI - .42, .2] };

const css = `
:host { display: block; color: var(--text, #cdd4de); }
:host([hidden]), [hidden] { display: none !important; }
* { box-sizing: border-box; }
/* A shadow and not a border, so the picture keeps its size when the script starts. */
.box { box-shadow: 0 0 0 1px var(--line, rgba(155,175,210,.23)); background: var(--panel, #0b0f18); }
.stage { position: relative; aspect-ratio: 5 / 4; overflow: hidden; }
::slotted(*) { margin: 0 !important; }
canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; opacity: 0; touch-action: pan-y; cursor: grab; -webkit-user-select: none; user-select: none; -webkit-tap-highlight-color: transparent; }
canvas.on { opacity: 1; }
canvas:active { cursor: grabbing; }
.controls { display: flex; align-items: center; gap: .6rem; min-height: 4.4rem; padding: .7rem 1rem; font-size: .92rem; line-height: 1.3; }
.controls p { margin: 0 0 0 auto; color: var(--muted, #a0aab8); }
.controls p:only-child { margin: 0; }
button { min-height: 44px; padding: .5rem .9rem; border: 1px solid var(--line, rgba(155,175,210,.23)); border-radius: 0; background: none; color: var(--ink, #f1f3f5); font: inherit; font-weight: 600; cursor: pointer; touch-action: manipulation; }
button:hover { border-color: var(--orange, #ff914d); }
button:focus-visible, input:focus-visible { outline: 2px solid var(--orange, #ff914d); outline-offset: 3px; }
label { flex: none; color: var(--ink, #f1f3f5); font-weight: 600; }
input { flex: 1; min-width: 0; height: 44px; margin: 0; accent-color: var(--orange, #ff914d); touch-action: pan-y; cursor: pointer; }
`;

const turnControls = `
<button type="button" data-spot="front">Front</button>
<button type="button" data-spot="side">Side</button>
<button type="button" data-spot="back">Back</button>
<p>Drag to turn</p>`;
const foldControls = `
<label for="fold">Slide to fold it</label>
<input id="fold" type="range" min="0" max="100" step="1">`;

const load = async (url: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

export class TableCard extends HTMLElement {
  private root = this.attachShadow({ mode: 'open' });
  private canvas!: HTMLCanvasElement;
  private controls!: HTMLElement;
  private slider: HTMLInputElement | null = null;
  private card = CARDS.any as (typeof CARDS)[keyof typeof CARDS];
  private view!: View;
  private scene: Scene | null = null;
  private pictures: HTMLImageElement[] | null = null;
  private near: IntersectionObserver | null = null;
  private size: ResizeObserver | null = null;
  private frame = 0;
  private motion = 0;
  private later = 0;
  /** Slow phones get a rougher picture while the card moves. It gets sharp again when the card stops. */
  private slow = 0;

  connectedCallback(): void {
    if (!this.canvas) this.build();
    // The pictures and the 3D code of the phone start only when the card is close to the screen.
    this.near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      this.near?.disconnect();
      void this.start();
    }, { rootMargin: '300px' });
    this.near.observe(this);
  }

  disconnectedCallback(): void {
    this.near?.disconnect();
    this.size?.disconnect();
    cancelAnimationFrame(this.frame);
    cancelAnimationFrame(this.motion);
    clearTimeout(this.later);
  }

  private build(): void {
    const name = this.getAttribute('card') ?? 'any';
    this.card = Object.hasOwn(CARDS, name) ? CARDS[name as keyof typeof CARDS] : CARDS.any;
    this.view = { ...this.card.start };
    this.root.innerHTML = `<style>${css}</style><div class="box"><div class="stage"><slot></slot><canvas aria-hidden="true"></canvas></div><div class="controls">${this.card.folds ? foldControls : turnControls}</div></div>`;
    this.canvas = this.root.querySelector('canvas')!;
    this.controls = this.root.querySelector('.controls')!;
    this.slider = this.root.querySelector('input');
    if (this.slider) {
      this.showFold();
      this.slider.oninput = () => { this.view.fold = Number(this.slider!.value) / 100; this.showFold(); this.look(); };
    }
    for (const button of this.root.querySelectorAll('button')) button.onclick = () => this.turn(...SPOTS[button.dataset.spot!]);
    this.canvas.onpointerdown = (event) => this.drag(event);
    this.canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); this.scene = null; this.canvas.classList.remove('on'); });
    this.canvas.addEventListener('webglcontextrestored', () => void this.start());
  }

  private async start(): Promise<void> {
    try {
      this.pictures ??= await Promise.all(this.card.sides.map(load));
      if (!this.isConnected) return;
      this.scene = new Scene(this.canvas, this.pictures, this.card.paper, 'wood');
      this.draw(36);
      this.canvas.classList.add('on');
      this.size ??= new ResizeObserver(() => { if (this.canvas.width !== this.pixels(1)[0]) this.look(36); });
      this.size.observe(this.canvas);
    } catch {
      // No 3D here: the still picture stays, and the controls would do nothing.
      this.scene = null;
      this.controls.innerHTML = '<p>Your browser can’t show it in 3D, so this is a picture.</p>';
    }
  }

  private pixels(part: number): [number, number] {
    const scale = Math.min(devicePixelRatio || 1, 2) * part;
    return [Math.max(1, Math.round(this.canvas.clientWidth * scale)), Math.max(1, Math.round(this.canvas.clientHeight * scale))];
  }

  private draw(count: number): void {
    if (!this.scene) return;
    const moving = count < 20;
    const [width, height] = this.pixels(moving ? (this.slow > 3 ? .5 : .75) : 1);
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
    this.scene.render(width, height, this.view, moving && this.slow > 3 ? 6 : count);
  }

  /** Draws the next frame: quick while the card moves, and finer when it stops. */
  private look(count = 12): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame((now) => {
      this.draw(count);
      if (count > 20) return;
      requestAnimationFrame((next) => { if (next - now > 45 && next - now < 1000) this.slow++; });
      clearTimeout(this.later);
      this.later = window.setTimeout(() => this.look(36), 160);
    });
  }

  private drag(event: PointerEvent): void {
    if (!this.scene || event.button) return;
    cancelAnimationFrame(this.motion);
    this.canvas.setPointerCapture(event.pointerId);
    // A finger turns the card only from side to side. Up and down is for the page.
    const tilts = event.pointerType === 'mouse';
    let { clientX: x, clientY: y } = event;
    this.canvas.onpointermove = (move) => {
      if (move.pointerId !== event.pointerId) return;
      this.view.yaw -= (move.clientX - x) * .009;
      if (tilts) this.view.pitch = Math.min(1.2, Math.max(.03, this.view.pitch + (move.clientY - y) * .006));
      x = move.clientX;
      y = move.clientY;
      this.look();
    };
    this.canvas.onpointerup = this.canvas.onpointercancel = () => { this.canvas.onpointermove = null; };
  }

  /** Turns the card to one side, the short way around. */
  private turn(yaw: number, pitch: number): void {
    if (!this.scene) return;
    cancelAnimationFrame(this.motion);
    const from = { ...this.view };
    const around = Math.atan2(Math.sin(yaw - from.yaw), Math.cos(yaw - from.yaw));
    const time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700;
    const begin = performance.now();
    const step = (now: number) => {
      const k = time ? ease(0, 1, (now - begin) / time) : 1;
      this.view.yaw = from.yaw + around * k;
      this.view.pitch = from.pitch + (pitch - from.pitch) * k;
      this.look();
      if (k < 1) this.motion = requestAnimationFrame(step);
    };
    step(begin);
  }

  private showFold(): void {
    const percent = Math.round(this.view.fold * 100);
    this.slider!.value = String(percent);
    this.slider!.setAttribute('aria-valuetext', percent === 0 ? 'Flat' : percent === 100 ? 'Folded, on the table' : `${percent}% folded`);
  }
}

if (!customElements.get('table-card')) customElements.define('table-card', TableCard);
