// <deep-pong>: an agent that learns Pong in the reader's browser, and then plays against the reader.
// It sends nothing anywhere, and it only moves after a tap on "Start".
import { onTheme, prepare, readColors, sharedCss } from '../flappy/theme.ts';
import type { Colors } from '../flappy/theme.ts';
import { Network } from './dqn.ts';
import { BALL_R, FRONT, Game, HEIGHT, PADDLE_H, PADDLE_SPEED, PADDLE_W, WIDTH, random } from './game.ts';
import { trained } from './trained.ts';
import { Agent, Exam, FRAMES_PER_MINUTE, Training } from './training.ts';

const FRAME = 1000 / 60;
/** Minutes of practice in one skip, and between two exams. */
const SKIP = 5;
const EXAM_BALLS = 50;
/** An agent plays well when it wins this many balls of an exam. */
const GOOD = 40;
/** The long skip stops here, also if the agent never plays well. */
const LONGEST = 100;
/** The first one with this many points wins. */
const GOAL = 5;

const css = `
.tabs { display: flex; border-bottom: 1px solid var(--rule); }
.tabs button { flex: 1; border: 0; border-bottom: 3px solid transparent; color: var(--ink-3); }
.tabs button[aria-selected=true] { color: var(--ink-1); border-bottom-color: var(--bird); }
.tabs button:focus-visible { outline-offset: -4px; }
.game { aspect-ratio: ${WIDTH} / ${HEIGHT}; }
.game:focus-visible { outline: 2px solid var(--focus); outline-offset: -4px; }
.game.playing { touch-action: none; cursor: none; }
.status { margin: 0; padding: .7rem 1rem 0; min-height: 3.7rem; color: var(--ink-1); font-variant-numeric: tabular-nums; }
.controls .main { min-width: 6.5rem; }
.rivals { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin: 0; padding: .8rem 1rem 1rem; border: 0; border-top: 1px solid var(--rule); }
.rivals legend { float: left; padding: 0; margin-right: .2rem; font-size: .92rem; }
.rivals button[aria-pressed=true] { border-color: var(--bird); box-shadow: inset 0 0 0 1px var(--bird); }
.chart { padding: .8rem 1rem 1rem; border-top: 1px solid var(--rule); }
.chart p { margin: 0 0 .5rem; font-size: .92rem; }
.chart canvas { height: 96px; }
`;

const html = `
<div class="box">
  <div class="tabs" role="tablist" aria-label="What to do">
    <button role="tab" id="t-learn" aria-controls="stage" aria-selected="true">Watch it learn</button>
    <button role="tab" id="t-play" aria-controls="stage" aria-selected="false" tabindex="-1">Play against it</button>
  </div>
  <div id="stage" role="tabpanel" aria-labelledby="t-learn">
    <canvas class="game" role="img"></canvas>
    <p class="status"></p>
    <div class="controls">
      <button class="main" data-do="start">Start</button>
      <button data-do="good">Skip until it plays well</button>
      <button data-do="skip">Skip ${SKIP} minutes</button>
      <button data-do="speed" aria-pressed="false">4x speed</button>
      <button data-do="again">Start again</button>
    </div>
    <fieldset class="rivals" hidden>
      <legend>Practice of the agent:</legend>
      ${trained.map(({ minutes }, i) => `<button data-rival="${i}">${minutes} minutes</button>`).join('')}
      <button data-rival="yours"></button>
    </fieldset>
    <div class="chart" hidden>
      <p></p>
      <canvas role="img"></canvas>
    </div>
  </div>
</div>
<p class="note">Everything runs on your device, and the learning is real: nothing here is a recording.</p>
`;

interface Champion { weights: Float32Array<ArrayBuffer>; won: number; minute: number }

export class DeepPong extends HTMLElement {
  private root = this.attachShadow({ mode: 'open' });
  private mode: 'learn' | 'play' = 'learn';

  training!: Training;
  /** Balls won in each exam. The first exam is before any practice. */
  private history: number[] = [];
  private champion: Champion | null = null;
  /** The exam that runs now. */
  private paper: { exam: Exam; weights: Float32Array<ArrayBuffer> } | null = null;
  /** The frame where a skip ends, or 0. */
  private skipTo = 0;
  /** True if the skip ends as soon as the agent plays well. */
  private untilGood = false;
  /** What to say about the skip that just ended. */
  private news = '';

  private match!: Game;
  private rival!: Agent;
  /** A number is the place in the list of trained agents. */
  private chosen: 'yours' | number = 1;
  private pointer: number | null = null;
  private keys = new Set<string>();

  private playing = false;
  private visible = true;
  private fast = false;
  private request = 0;
  private timer = 0;
  private last = 0;
  private owed = 0;
  private observers: { disconnect(): void }[] = [];
  private colors: Colors = {};

  private $ = <T extends HTMLElement>(selector: string) => this.root.querySelector<T>(selector)!;

  connectedCallback() {
    this.root.innerHTML = `<style>${sharedCss}${css}</style>${html}`;
    this.reset();
    this.newMatch();

    const act: Record<string, () => void> = {
      start: () => this.toggle(),
      skip: () => this.skip(SKIP),
      good: () => this.skip(LONGEST, true),
      speed: () => { this.fast = !this.fast; this.show(); },
      again: () => this.again(),
    };
    this.root.querySelectorAll<HTMLButtonElement>('[data-do]').forEach((button) => {
      button.onclick = act[button.dataset.do!];
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-rival]').forEach((button) => {
      button.onclick = () => {
        this.chosen = button.dataset.rival === 'yours' ? 'yours' : Number(button.dataset.rival);
        this.playing = false;
        this.newMatch();
        this.show();
      };
    });
    const tabs = [this.$('#t-learn'), this.$('#t-play')];
    tabs[0].onclick = () => this.open('learn');
    tabs[1].onclick = () => this.open('play');
    this.$('.tabs').onkeydown = (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      this.open(this.mode === 'learn' ? 'play' : 'learn');
      tabs[this.mode === 'learn' ? 0 : 1].focus();
    };

    const game = this.$('.game');
    const point = (event: PointerEvent) => {
      if (this.mode !== 'play' || !this.playing) return;
      const box = game.getBoundingClientRect();
      this.pointer = ((event.clientY - box.top) / box.height) * HEIGHT;
    };
    game.onpointerdown = (event) => {
      if (this.mode === 'play' && this.playing) game.setPointerCapture(event.pointerId);
      point(event);
    };
    game.onpointermove = point;
    const key = (event: KeyboardEvent, down: boolean) => {
      const name = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' }[event.key];
      if (!name) return;
      if (!down) { this.keys.delete(name); return; }
      if (this.mode !== 'play' || !this.playing || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault(); // the page stays where it is while you play
      this.keys.add(name);
      this.pointer = null;
    };
    this.$('#stage').onkeydown = (event) => key(event, true);
    this.$('#stage').onkeyup = (event) => key(event, false);
    this.$('#stage').addEventListener('focusout', () => this.keys.clear());

    // Off the screen or in another tab, nothing runs.
    const seen = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; if (this.visible) this.show(); this.wake(); });
    seen.observe(game);
    const size = new ResizeObserver(() => this.draw());
    size.observe(game);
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
    clearTimeout(this.timer);
    this.observers.forEach((observer) => observer.disconnect());
  }

  // What the buttons do

  private toggle() {
    if (this.skipTo) { this.stop(); return; }
    this.news = '';
    if (!this.playing) document.dispatchEvent(new Event('pong-start'));
    if (this.mode === 'play' && this.over) this.newMatch();
    this.playing = !this.playing;
    this.show();
    // So the arrow keys work at once.
    if (this.mode === 'play' && this.playing) this.$('.game').focus({ preventScroll: true });
    this.wake();
  }

  /** Practice without pictures: the drawing takes more time than the learning. */
  private skip(minutes: number, untilGood = false) {
    if (this.skipTo) return;
    document.dispatchEvent(new Event('pong-start'));
    const part = SKIP * FRAMES_PER_MINUTE;
    this.skipTo = (Math.floor(this.training.frames / part) + minutes / SKIP) * part;
    this.untilGood = untilGood;
    this.news = '';
    this.playing = false;
    this.show();
    this.wake();
  }

  /** Stops the game or the skip. What the agent learned stays. */
  stop() {
    this.skipTo = 0;
    this.playing = false;
    this.show();
  }

  private again() {
    if (this.mode === 'learn') this.reset();
    else this.newMatch();
    this.playing = false;
    this.show();
  }

  private open(mode: 'learn' | 'play') {
    if (mode === this.mode) return;
    this.mode = mode;
    this.playing = false;
    this.skipTo = 0;
    if (mode === 'play') {
      if (!this.champion && this.chosen === 'yours') this.chosen = 1;
      this.newMatch();
    }
    this.show();
  }

  // Learning

  private reset() {
    // `seed` on the element gives the same practice every time. It is for tests.
    const seed = this.getAttribute('seed');
    this.training = new Training(seed === null ? Math.floor(Math.random() * 1e9) : Number(seed));
    this.history = [];
    this.champion = null;
    this.skipTo = 0;
    this.news = '';
    this.examine();
    this.grade(Infinity);
  }

  /** New balls for every exam. It uses a copy, because the agent can go on learning meanwhile. */
  private examine() {
    const weights = this.training.learner.network.weights.slice() as Float32Array<ArrayBuffer>;
    this.paper = { exam: new Exam(new Network(weights), EXAM_BALLS, 1000 + this.history.length), weights };
  }

  private grade(frames: number) {
    if (!this.paper || !this.paper.exam.play(frames)) return;
    const { weights, exam } = this.paper;
    const { won } = exam.result;
    const minute = this.history.length * SKIP;
    this.paper = null;
    this.history.push(won);
    if (minute && (!this.champion || won > this.champion.won)) this.champion = { weights, won, minute };
  }

  /** One frame of practice. */
  practice() {
    this.training.step();
    this.grade(20);
    if (this.training.frames % (SKIP * FRAMES_PER_MINUTE) === 0) this.examine();
  }

  /** A piece of a skip. */
  private hurry(milliseconds: number) {
    const until = performance.now() + milliseconds;
    while (this.skipTo && performance.now() < until) {
      const exams = this.history.length;
      if (this.paper) this.grade(500);
      else for (let i = 0; i < 30 && !this.paper; i++) this.practice();
      if (this.history.length === exams) continue;

      const minute = (this.history.length - 1) * SKIP;
      const won = this.history[this.history.length - 1];
      if (this.untilGood && won >= GOOD) {
        this.skipTo = 0;
        this.news = `Done. After ${minute} minutes of practice, it won ${won} of ${EXAM_BALLS} new balls. Tap Start to watch it, or play against it.`;
      } else if (this.training.frames >= this.skipTo) {
        this.skipTo = 0;
        if (this.untilGood) this.news = `This one is slow to learn: ${minute} minutes, and its best is ${this.champion!.won} of ${EXAM_BALLS} balls. Tap the button again, or forget everything and try a new one.`;
      }
    }
  }

  // Playing

  private newMatch() {
    this.match = new Game(random(Math.floor(Math.random() * 1e9)));
    this.rival = new Agent(new Network(this.chosen === 'yours' ? this.champion!.weights : trained[this.chosen].weights));
    this.pointer = null;
    this.keys.clear();
  }

  private get over() { return this.match.score.left >= GOAL || this.match.score.right >= GOAL; }

  private stepMatch() {
    const { match } = this;
    // The reader's paddle is as fast as the agent's, and not faster.
    const wish = this.pointer !== null ? this.pointer - match.left
      : (Number(this.keys.has('down')) - Number(this.keys.has('up'))) * PADDLE_SPEED;
    match.step(Math.max(-PADDLE_SPEED, Math.min(PADDLE_SPEED, wish)), this.rival.next(match));
    if (this.over) this.playing = false;
  }

  // The clock

  // A skip is short and somebody asked for it, so it also runs off the screen.
  private busy() { return !document.hidden && (this.skipTo > 0 || (this.playing && this.visible)); }

  private wake() {
    cancelAnimationFrame(this.request);
    clearTimeout(this.timer);
    if (!this.busy()) return;
    this.last = performance.now();
    if (this.skipTo) this.timer = window.setTimeout(this.rush);
    else this.request = requestAnimationFrame(this.tick);
  }

  // A skip doesn't wait for the screen. It works in short pieces, so the page never
  // freezes, and it draws its counter only four times in a second.
  private rush = () => {
    this.hurry(30);
    const now = performance.now();
    if (!this.skipTo || now - this.last > 250) {
      this.last = now;
      this.show();
    }
    if (this.skipTo && this.busy()) this.timer = window.setTimeout(this.rush);
  };

  private tick = (time: number) => {
    // The same speed on a 60 Hz and a 120 Hz screen.
    this.owed = Math.min(this.owed + time - this.last, FRAME * 4);
    this.last = time;
    while (this.owed >= FRAME && this.playing) {
      this.owed -= FRAME;
      if (this.mode === 'play') this.stepMatch();
      else for (let i = 0; i < (this.fast ? 4 : 1); i++) this.practice();
    }
    this.show();
    if (this.busy()) this.request = requestAnimationFrame(this.tick);
  };

  // What the reader sees

  private show() {
    const learn = this.mode === 'learn';
    const button = (name: string) => this.$<HTMLButtonElement>(`[data-do=${name}]`);
    const text = (element: HTMLElement, words: string) => { if (element.textContent !== words) element.textContent = words; };
    this.$('#t-learn').setAttribute('aria-selected', String(learn));
    this.$('#t-play').setAttribute('aria-selected', String(!learn));
    this.$('#t-learn').tabIndex = learn ? 0 : -1;
    this.$('#t-play').tabIndex = learn ? -1 : 0;
    this.$('#stage').setAttribute('aria-labelledby', learn ? 't-learn' : 't-play');
    this.$('.game').tabIndex = learn ? -1 : 0;
    this.$('.game').classList.toggle('playing', !learn && this.playing);

    const skipping = this.skipTo > 0;
    text(button('start'), skipping ? 'Stop' : this.playing ? 'Pause' : !learn && this.over ? 'Play again' : 'Start');
    button('good').hidden = !learn;
    button('good').disabled = skipping;
    button('skip').hidden = !learn;
    button('skip').disabled = skipping;
    button('speed').hidden = !learn;
    button('speed').setAttribute('aria-pressed', String(this.fast));
    text(button('speed'), this.fast ? 'Normal speed' : '4x speed');
    text(button('again'), learn ? 'Forget everything' : 'New game');
    button('again').disabled = learn ? !this.training.frames : !this.match.frames && !this.match.score.left && !this.match.score.right;

    text(this.$('.status'), this.status());
    this.$('.chart').hidden = !learn || this.history.length < 2;
    this.$('.rivals').hidden = learn;
    if (!learn) {
      this.root.querySelectorAll<HTMLButtonElement>('[data-rival]').forEach((rival) => {
        rival.setAttribute('aria-pressed', String(rival.dataset.rival === String(this.chosen)));
      });
      const yours = this.$<HTMLButtonElement>('[data-rival=yours]');
      text(yours, this.champion ? `Yours, ${this.champion.minute} minutes` : 'Yours, not trained yet');
      yours.disabled = !this.champion;
    }
    this.draw();
  }

  private status(): string {
    if (this.mode === 'play') {
      const { left, right } = this.match.score;
      if (left >= GOAL) return `You win, ${left} to ${right}.`;
      if (right >= GOAL) return `The agent wins, ${right} to ${left}.`;
      if (this.playing || left || right) return `You ${left}, agent ${right}. The first with ${GOAL} wins.`;
      return `You are on the left. Move your finger or the mouse over the game, or use the arrow keys. The first with ${GOAL} wins.`;
    }
    const { frames, last, learner } = this.training;
    if (!frames) return 'The agent is on the right, and it knows nothing about Pong. Tap Start.';
    const minute = Math.floor(frames / FRAMES_PER_MINUTE);
    if (this.skipTo) {
      const latest = this.history[this.history.length - 1];
      return this.untilGood
        ? `Learning without pictures: minute ${minute}. It won ${latest} of ${EXAM_BALLS} balls in its last exam, and it stops at ${GOOD}.`
        : `Learning without pictures: minute ${minute} of ${this.skipTo / FRAMES_PER_MINUTE}.`;
    }
    if (this.news) return this.news;
    const back = last.filter(Boolean).length;
    return `Minute ${minute} of practice. It sent back ${back} of the last ${last.length} balls. ${Math.round(learner.curiosity * 100)}% of its moves are random tries.`;
  }

  private draw() {
    const { canvas, context: c } = this.canvas('.game', WIDTH, HEIGHT);
    const learn = this.mode === 'learn';
    if (learn) this.drawChart();
    c.textAlign = 'center';

    if (this.skipTo) {
      // No flashing pictures while it learns fast. The counter is enough.
      const part = SKIP * FRAMES_PER_MINUTE;
      const done = this.untilGood
        ? this.history[this.history.length - 1] / GOOD
        : 1 - (this.skipTo - this.training.frames) / part;
      c.fillStyle = this.colors['--ink-1'];
      c.font = '600 28px "Work Sans", sans-serif';
      c.fillText(`Minute ${Math.floor(this.training.frames / FRAMES_PER_MINUTE)}`, WIDTH / 2, HEIGHT / 2 - 8);
      c.fillStyle = this.colors['--rule'];
      c.fillRect(WIDTH / 2 - 90, HEIGHT / 2 + 14, 180, 6);
      c.fillStyle = this.colors['--bird'];
      c.fillRect(WIDTH / 2 - 90, HEIGHT / 2 + 14, 180 * Math.max(0, Math.min(1, done)), 6);
      canvas.setAttribute('aria-label', 'The agent is learning without pictures.');
      return;
    }

    const game = learn ? this.training.game : this.match;
    c.fillStyle = this.colors['--rule'];
    for (let y = 6; y < HEIGHT; y += 20) c.fillRect(WIDTH / 2 - 1, y, 2, 10);
    c.fillStyle = this.colors['--ink-3'];
    c.font = '500 17px "Work Sans", sans-serif';
    c.fillText(learn ? 'Computer' : 'You', WIDTH / 4, 26);
    c.fillText('Agent', (WIDTH * 3) / 4, 26);
    c.font = '600 34px "Work Sans", sans-serif';
    c.fillText(String(game.score.left), WIDTH / 4, 62);
    c.fillText(String(game.score.right), (WIDTH * 3) / 4, 62);

    c.fillStyle = this.colors[learn ? '--pipe' : '--ink-1'];
    c.fillRect(FRONT - PADDLE_W, game.left - PADDLE_H / 2, PADDLE_W, PADDLE_H);
    c.fillStyle = this.colors['--bird'];
    c.fillRect(WIDTH - FRONT, game.right - PADDLE_H / 2, PADDLE_W, PADDLE_H);
    c.fillStyle = this.colors['--ink-1'];
    c.beginPath();
    c.arc(game.ball.x, game.ball.y, BALL_R, 0, Math.PI * 2);
    c.fill();
    canvas.setAttribute('aria-label', learn
      ? 'A game of Pong. The computer has the paddle on the left, and the agent that is learning has the one on the right.'
      : 'A game of Pong. You have the paddle on the left, and the agent has the one on the right.');
  }

  private drawChart() {
    if (this.history.length < 2) return;
    const latest = this.history[this.history.length - 1];
    const minute = (this.history.length - 1) * SKIP;
    const best = this.champion!;
    this.$('.chart p').textContent = `Exam after ${minute} minutes: it won ${latest} of ${EXAM_BALLS} new balls against the computer. Its best is ${best.won}, after ${best.minute} minutes.`;
    const width = this.$('.chart canvas').clientWidth || WIDTH;
    const height = 96;
    const { canvas, context: c } = this.canvas('.chart canvas', width, height);
    const left = 30;
    const y = (value: number) => 8 + (1 - value / EXAM_BALLS) * (height - 16);
    c.font = '12px "Work Sans", sans-serif';
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    for (const value of [0, EXAM_BALLS / 2, EXAM_BALLS]) {
      c.fillStyle = this.colors['--ink-3'];
      c.fillText(String(value), left - 6, y(value));
      c.fillStyle = this.colors['--rule'];
      c.fillRect(left, y(value), width - left, 1);
    }
    const step = (width - left - 6) / Math.max(12, this.history.length - 1);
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
    canvas.setAttribute('aria-label', `Line chart. Balls won in each exam, one every ${SKIP} minutes of practice: ${this.history.join(', ')}.`);
  }

  private canvas(selector: string, width: number, height: number) {
    const canvas = this.$<HTMLCanvasElement>(selector);
    return { canvas, context: prepare(canvas, width, height) };
  }
}

if (!customElements.get('deep-pong')) customElements.define('deep-pong', DeepPong);
