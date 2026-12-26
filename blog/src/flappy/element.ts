// <flappy-birds>: the live game for a post. It runs in the reader's browser,
// sends nothing anywhere, and only moves after a tap on "Start".
import { racers } from './bots/index.ts';
import { FLOCK, Flock, asPlayer } from './evolution.ts';
import type { Birth, Brain } from './evolution.ts';
import { BIRD_R, BIRD_X, Course, GAP, HEIGHT, MAX_PIPES, PIPE_W, WIDTH, games, look, moveBird, newBird, score } from './game.ts';
import type { Bird, Pipe, Player } from './game.ts';
import { onTheme, prepare, readColors, sharedCss } from './theme.ts';
import type { Colors } from './theme.ts';

const FRAME = 1000 / 60;
const SKIP = 10;
const NEW_GAMES = 10;

const css = `
.tabs { display: flex; border-bottom: 1px solid var(--rule); }
.tabs button { flex: 1; border: 0; border-bottom: 3px solid transparent; color: var(--ink-3); }
.tabs button[aria-selected=true] { color: var(--ink-1); border-bottom-color: var(--bird); }
.tabs button:focus-visible { outline-offset: -4px; }
.game { aspect-ratio: ${WIDTH} / ${HEIGHT}; }
.status { margin: 0; padding: .7rem 1rem 0; min-height: 2.2rem; color: var(--ink-1); font-variant-numeric: tabular-nums; }
.controls .main { min-width: 6.5rem; }
.chart { padding: .8rem 1rem 1rem; border-top: 1px solid var(--rule); }
.chart p { margin: 0 0 .5rem; font-size: .92rem; }
.chart canvas { height: 96px; }
ul { margin: 0; padding: .3rem 1rem .8rem; list-style: none; border-top: 1px solid var(--rule); }
li { display: flex; align-items: center; gap: .7rem; min-height: 2.4rem; border-bottom: 1px solid var(--rule); }
li:last-child { border-bottom: 0; }
li i { flex: none; width: .8rem; height: .8rem; border-radius: 50%; }
li span { flex: 1; }
li b { color: var(--ink-1); font-weight: 600; font-variant-numeric: tabular-nums; text-align: right; }
li.empty { color: var(--ink-3); } li.empty b { color: var(--ink-3); font-weight: 400; }
`;

const html = `
<div class="box">
  <div class="tabs" role="tablist" aria-label="What to watch">
    <button role="tab" id="t-learn" aria-controls="stage" aria-selected="true">Learn</button>
    <button role="tab" id="t-race" aria-controls="stage" aria-selected="false" tabindex="-1">Race</button>
  </div>
  <div id="stage" role="tabpanel" aria-labelledby="t-learn">
    <canvas class="game" role="img"></canvas>
    <p class="status"></p>
    <div class="controls">
      <button class="main" data-do="start">Start</button>
      <button data-do="skip">Skip ${SKIP} generations</button>
      <button data-do="speed" aria-pressed="false">4x speed</button>
      <button data-do="again">Start again</button>
    </div>
    <div class="chart" hidden>
      <p></p>
      <canvas role="img"></canvas>
    </div>
    <ul hidden></ul>
  </div>
</div>
<p class="note">Everything runs on your device. Based on <a href="https://thecodingtrain.com/challenges/100-neuroevolution-flappy-bird" target="_blank" rel="noreferrer">Neuroevolution Flappy Bird</a> by Daniel Shiffman, The Coding Train.</p>
`;

/** The best bird of a generation that has flown. */
export interface Generation { number: number; brain: Brain; birth: Birth | null }

interface Runner { id: string; name: string; color: string; flap: Player | null; bird: Bird; missing: string }

export class FlappyBirds extends HTMLElement {
  private root = this.attachShadow({ mode: 'open' });
  private mode: 'learn' | 'race' = 'learn';
  private flock!: Flock;
  /** One number for each generation: how its best bird did on new games. */
  private history: number[] = [];
  /** The best bird of each generation, for the drawing of its brain. */
  generations: Generation[] = [];
  private champion: { brain: Brain; average: number; generation: number } | null = null;
  private runners: Runner[] = [];
  private course!: Course;
  private pipe!: Pipe;
  private raceSeed = 0;
  private playing = false;
  private visible = true;
  private skipping = 0;
  private fast = false;
  private request = 0;
  private last = 0;
  private owed = 0;
  private shown = '';
  private observers: { disconnect(): void }[] = [];
  private colors: Colors = {};

  private $ = <T extends HTMLElement>(selector: string) => this.root.querySelector<T>(selector)!;

  connectedCallback() {
    this.root.innerHTML = `<style>${sharedCss}${css}</style>${html}`;
    this.shown = '';
    this.reset();
    this.newRace();

    const act: Record<string, () => void> = {
      start: () => this.toggle(),
      skip: () => this.skip(),
      speed: () => { this.fast = !this.fast; this.show(); },
      again: () => this.again(),
    };
    this.root.querySelectorAll<HTMLButtonElement>('[data-do]').forEach((button) => {
      button.onclick = act[button.dataset.do!];
    });
    const tabs = [this.$('#t-learn'), this.$('#t-race')];
    tabs[0].onclick = () => this.open('learn');
    tabs[1].onclick = () => this.open('race');
    this.$('.tabs').onkeydown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      this.open(this.mode === 'learn' ? 'race' : 'learn');
      tabs[this.mode === 'learn' ? 0 : 1].focus();
    };

    // Off the screen or in another tab, nothing runs.
    const seen = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.wake(); });
    seen.observe(this.$('.game'));
    const size = new ResizeObserver(() => this.draw());
    size.observe(this.$('.game'));
    const recolor = () => { this.colors = readColors(this, this.root); this.draw(); };
    const hidden = () => this.wake();
    document.addEventListener('visibilitychange', hidden);
    this.observers = [seen, size, onTheme(recolor), { disconnect() { document.removeEventListener('visibilitychange', hidden); } }];
    recolor();
    this.show();
  }

  disconnectedCallback() {
    this.playing = false;
    cancelAnimationFrame(this.request);
    this.observers.forEach((observer) => observer.disconnect());
  }

  // What the buttons do

  private toggle() {
    if (this.mode === 'race' && !this.racing()) this.newRace(this.raceSeed);
    this.playing = !this.playing;
    this.show();
    this.wake();
  }

  /** A bird that has not flown yet, with the random numbers it starts with. */
  get newborn(): Brain { return this.flock.brains[0]; }

  /** Learns without pictures. The drawing of the brain uses it too. */
  skip(count = SKIP) {
    if (this.skipping) return;
    if (this.mode === 'race') this.open('learn');
    this.skipping = count;
    this.show();
    this.wake();
  }

  private again() {
    if (this.mode === 'learn') this.reset();
    else this.newRace();
    this.playing = false;
    this.show();
  }

  private open(mode: 'learn' | 'race') {
    if (mode === this.mode) return;
    this.mode = mode;
    this.playing = false;
    this.skipping = 0;
    if (mode === 'race') this.newRace(this.raceSeed);
    this.show();
  }

  // Learning

  private reset() {
    // `seed` on the element gives the same birds every time. It is for tests.
    const seed = this.getAttribute('seed');
    this.flock = new Flock(seed === null ? Math.floor(Math.random() * 1e9) : Number(seed));
    this.history = [];
    this.generations = [];
    this.champion = null;
    this.skipping = 0;
    this.tell();
  }

  private nextGeneration() {
    const index = this.flock.bestIndex();
    const brain = this.flock.brains[index];
    this.generations.push({ number: this.flock.generation, brain, birth: this.flock.births[index] ?? null });
    // New games for every generation, so a lucky bird doesn't look like a good one.
    const { average } = score(asPlayer(brain), games(NEW_GAMES, this.flock.generation));
    this.history.push(average);
    if (!this.champion || average > this.champion.average) {
      this.champion = { brain, average, generation: this.flock.generation };
    }
    this.flock.breed();
    if (this.skipping <= 1) this.tell();
  }

  /** Says that there is a new best bird, or that everything started again. */
  private tell() { this.dispatchEvent(new CustomEvent('generation')); }

  // Racing

  private newRace(seed = Math.floor(Math.random() * 1e9)) {
    this.raceSeed = seed;
    this.course = new Course(seed);
    this.pipe = this.course.nextPipe();
    const best = this.champion;
    this.runners = [
      { id: 'evolved', name: best ? `Best bird, generation ${best.generation}` : 'Best bird that learned', color: '--bird', flap: best ? asPlayer(best.brain) : null, bird: newBird(), missing: 'open Learn first' },
      ...racers.map((racer, i) => ({ ...racer, color: ['--ink-1', '--good', '--pipe'][i], bird: newBird(), missing: 'not run yet' })),
    ];
  }

  private flying() { return this.runners.filter(({ flap, bird }) => flap && bird.alive && bird.pipes < MAX_PIPES); }
  private racing() { return this.flying().length > 0; }

  private stepRace() {
    this.course.step();
    const now = this.course.nextPipe();
    const passed = now !== this.pipe;
    this.pipe = now;
    for (const { flap, bird } of this.flying()) {
      if (passed) bird.pipes++;
      moveBird(bird, flap!(look(bird, now)), now);
    }
    if (!this.racing()) this.playing = false;
  }

  // The clock

  // A skip is short and somebody asked for it, so it also runs off the screen.
  private busy() { return !document.hidden && (this.skipping > 0 || (this.playing && this.visible)); }

  private wake() {
    cancelAnimationFrame(this.request);
    if (!this.busy()) return;
    this.last = performance.now();
    this.request = requestAnimationFrame(this.tick);
  }

  private tick = (time: number) => {
    if (this.skipping) {
      // Work in short pieces, so the page never freezes.
      const until = performance.now() + 12;
      while (this.skipping && performance.now() < until) {
        for (let i = 0; i < 50 && !this.flock.done; i++) this.flock.step();
        if (this.flock.done) { this.nextGeneration(); this.skipping--; }
      }
    } else {
      // The same speed on a 60 Hz and a 120 Hz screen.
      this.owed = Math.min(this.owed + time - this.last, FRAME * 4);
      this.last = time;
      const speed = this.fast ? 4 : 1;
      while (this.owed >= FRAME && this.playing) {
        this.owed -= FRAME;
        for (let i = 0; i < speed && this.playing; i++) {
          if (this.mode === 'race') this.stepRace();
          else if (this.flock.done) this.nextGeneration();
          else this.flock.step();
        }
      }
    }
    this.show();
    if (this.busy()) this.request = requestAnimationFrame(this.tick);
  };

  // What the reader sees

  private show() {
    const learn = this.mode === 'learn';
    const button = (name: string) => this.$<HTMLButtonElement>(`[data-do=${name}]`);
    this.$('#t-learn').setAttribute('aria-selected', String(learn));
    this.$('#t-race').setAttribute('aria-selected', String(!learn));
    this.$('#t-learn').tabIndex = learn ? 0 : -1;
    this.$('#t-race').tabIndex = learn ? -1 : 0;
    this.$('#stage').setAttribute('aria-labelledby', learn ? 't-learn' : 't-race');

    const over = !learn && !this.racing();
    button('start').textContent = this.playing ? 'Pause' : over ? 'Same pipes again' : 'Start';
    button('start').disabled = this.skipping > 0;
    button('skip').hidden = !learn;
    button('skip').disabled = this.skipping > 0;
    button('speed').setAttribute('aria-pressed', String(this.fast));
    button('speed').textContent = this.fast ? 'Normal speed' : '4x speed';
    button('again').textContent = learn ? 'Start again' : 'New pipes';
    button('again').disabled = learn && !this.history.length && this.flock.course.frame === 0;

    const status = this.status();
    if (this.$('.status').textContent !== status) this.$('.status').textContent = status;
    this.$('.chart').hidden = !learn || !this.history.length;
    this.$('ul').hidden = learn;
    if (!learn) this.showRunners();
    this.draw();
  }

  private status(): string {
    if (this.mode === 'race') {
      if (this.racing()) return this.course.frame ? `Pipe ${Math.max(...this.runners.map(({ bird }) => bird.pipes)) + 1}` : 'Same pipes for everybody. Who gets further?';
      return this.runners.some(({ bird }) => bird.pipes >= MAX_PIPES) ? `Done. The game stops at ${MAX_PIPES} pipes.` : 'All of them crashed.';
    }
    const { generation, alive, pipes, course } = this.flock;
    if (this.skipping) return `Skipping: generation ${generation}`;
    if (!course.frame && generation === 1) return `${FLOCK} birds that know nothing. Tap Start.`;
    return `Generation ${generation}. ${alive} of ${FLOCK} birds alive. ${pipes} ${pipes === 1 ? 'pipe' : 'pipes'} passed.`;
  }

  private showRunners() {
    const now = JSON.stringify([this.colors, this.runners.map(({ name, bird }) => [name, bird.pipes, bird.alive])]);
    if (now === this.shown) return;
    this.shown = now;
    const rows = this.runners.map(({ name, color, flap, bird, missing }) => {
      const row = document.createElement('li');
      row.className = flap ? '' : 'empty';
      const dot = document.createElement('i');
      dot.style.background = this.colors[color];
      const label = document.createElement('span');
      label.textContent = name;
      const result = document.createElement('b');
      result.textContent = !flap ? missing : `${bird.pipes} ${bird.pipes === 1 ? 'pipe' : 'pipes'}${bird.alive ? '' : ', crashed'}`;
      row.append(dot, label, result);
      return row;
    });
    this.$('ul').replaceChildren(...rows);
  }

  private canvas(selector: string, width: number, height: number) {
    const canvas = this.$<HTMLCanvasElement>(selector);
    return { canvas, context: prepare(canvas, width, height) };
  }

  private draw() {
    const { canvas, context: c } = this.canvas('.game', WIDTH, HEIGHT);
    const learn = this.mode === 'learn';
    if (learn) this.drawChart();

    if (this.skipping) {
      // No flashing pictures while the birds learn fast. The counter is enough.
      c.fillStyle = this.colors['--ink-1'];
      c.textAlign = 'center';
      c.font = '600 34px "Work Sans", sans-serif';
      c.fillText(`Generation ${this.flock.generation}`, WIDTH / 2, HEIGHT / 2 + 4);
      canvas.setAttribute('aria-label', 'The birds are learning without pictures.');
      return;
    }

    const course = learn ? this.flock.course : this.course;
    for (const pipe of course.pipes) this.drawPipe(c, pipe);
    if (learn) {
      const alive = this.flock.birds.filter((bird) => bird.alive);
      c.globalAlpha = 0.35;
      alive.slice(1).forEach((bird) => this.drawBird(c, bird, this.colors['--bird']));
      c.globalAlpha = 1;
      if (alive[0]) this.drawBird(c, alive[0], this.colors['--bird']);
      canvas.setAttribute('aria-label', 'A flock of small round birds flies through gaps between pipes. The gaps move up and down.');
    } else {
      // The first one goes last, so it is on top when two birds are in the same place.
      [...this.runners].reverse().forEach(({ flap, bird, color }) => {
        if (flap && bird.alive) this.drawBird(c, bird, this.colors[color]);
      });
      canvas.setAttribute('aria-label', 'One bird for each player, on the same pipes.');
    }
  }

  private drawPipe(c: CanvasRenderingContext2D, { x, y }: Pipe) {
    const parts = [[-4, y - GAP / 2 + 4], [y + GAP / 2, HEIGHT - y - GAP / 2 + 4]];
    for (const [top, height] of parts) {
      c.fillStyle = this.colors['--pipe'];
      c.globalAlpha = 0.22;
      c.fillRect(x, top, PIPE_W, height);
      c.globalAlpha = 1;
      c.strokeStyle = this.colors['--pipe'];
      c.lineWidth = 2;
      c.strokeRect(x + 1, top + 1, PIPE_W - 2, height - 2);
    }
  }

  private drawBird(c: CanvasRenderingContext2D, bird: Bird, color: string) {
    c.save();
    c.translate(BIRD_X, bird.y);
    c.rotate(Math.max(-0.5, Math.min(0.7, bird.v / 18)));
    c.fillStyle = color;
    c.beginPath();
    c.arc(0, 0, BIRD_R, 0, Math.PI * 2);
    c.fill();
    // Beak
    c.beginPath();
    c.moveTo(BIRD_R - 2, -4);
    c.lineTo(BIRD_R + 7, 0);
    c.lineTo(BIRD_R - 2, 4);
    c.fill();
    // Wing: up when the bird falls, down when it rises
    c.fillStyle = this.colors['--sky'];
    c.beginPath();
    c.ellipse(-4, bird.v > 0 ? -2 : 3, 6, 3.2, bird.v > 0 ? 0.5 : -0.5, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(5, -4, 2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private drawChart() {
    const best = this.champion;
    if (!best) return;
    const latest = this.history[this.history.length - 1];
    this.$('.chart p').textContent = `Best bird of generation ${this.history.length}: ${latest.toFixed(0)} of ${MAX_PIPES} pipes on ${NEW_GAMES} new games. The record is ${best.average.toFixed(0)}, from generation ${best.generation}.`;
    const width = this.$('.chart canvas').clientWidth || WIDTH;
    const height = 96;
    const { canvas, context: c } = this.canvas('.chart canvas', width, height);
    const left = 30;
    const y = (value: number) => 8 + (1 - value / MAX_PIPES) * (height - 16);
    c.font = '12px "Work Sans", sans-serif';
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    for (const value of [0, 50, 100]) {
      c.fillStyle = this.colors['--ink-3'];
      c.fillText(String(value), left - 6, y(value));
      c.fillStyle = this.colors['--rule'];
      c.fillRect(left, y(value), width - left, 1);
    }
    const step = (width - left - 6) / Math.max(20, this.history.length - 1);
    c.strokeStyle = this.colors['--bird'];
    c.lineWidth = 2;
    c.lineJoin = 'round';
    c.beginPath();
    this.history.forEach((value, i) => c.lineTo(left + i * step, y(value)));
    c.stroke();
    c.fillStyle = this.colors['--bird'];
    c.beginPath();
    c.arc(left + (this.history.length - 1) * step, y(latest), 3.5, 0, Math.PI * 2);
    c.fill();
    canvas.setAttribute('aria-label', `Line chart. Pipes passed by the best bird of each generation: ${this.history.slice(-10).map((n) => n.toFixed(0)).join(', ')}.`);
  }
}

if (!customElements.get('flappy-birds')) customElements.define('flappy-birds', FlappyBirds);
