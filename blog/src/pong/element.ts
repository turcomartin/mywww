// <deep-pong>: agents that learn Pong in the reader's browser, and then play against the reader.
// It sends nothing anywhere, and it only moves after a tap on "Start".
import { onTheme, prepare, readColors, sharedCss } from '../flappy/theme.ts';
import type { Colors } from '../flappy/theme.ts';
import { Network } from './dqn.ts';
import { BALL_R, FRONT, Game, HEIGHT, PADDLE_H, PADDLE_SPEED, PADDLE_W, WIDTH, random } from './game.ts';
import { trained } from './trained.ts';
import { Agent, Exam, FRAMES_PER_MINUTE, Training } from './training.ts';
import type { RewardName } from './training.ts';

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

type Shape = 'circle' | 'square' | 'triangle' | 'diamond';
/**
 * What each reward counts, in the words that the reader sees, and how to tell its agent from the others.
 * The colors stay apart for color-blind readers on the dark panel, and each one also has its own shape.
 */
const RULES: Record<RewardName, { name: string; words: string; color: string; shape: Shape }> = {
  points: { name: 'Points', words: '+1 for a point, −1 for a miss, and +0.2 for each ball that it sends back.', color: '#e8772e', shape: 'circle' },
  close: { name: 'Closeness to the ball', words: 'up to +0.1 after each move. The closer its paddle is to the ball, the more it gets.', color: '#4e7dff', shape: 'square' },
  goals: { name: 'Fewest goals', words: '−1 for each goal that it lets in, and nothing else.', color: '#1a9e76', shape: 'triangle' },
  both: { name: 'Closeness and goals', words: 'up to +0.1 after each move for the closeness, and −1 for each goal that it lets in.', color: '#c95fc4', shape: 'diamond' },
};
const NAMES = Object.keys(RULES) as RewardName[];
const PATHS: Record<Shape, string> = {
  circle: 'M6 1a5 5 0 1 0 0 10a5 5 0 1 0 0-10z', square: 'M1.5 1.5h9v9h-9z', triangle: 'M6 .8L11.6 11H.4z', diamond: 'M6 0l6 6l-6 6l-6-6z',
};
const mark = (name: RewardName) => `<svg class="mark" viewBox="0 0 12 12" aria-hidden="true"><path d="${PATHS[RULES[name].shape]}" fill="${RULES[name].color}"/></svg>`;

const css = `
.tabs { display: flex; border-bottom: 1px solid var(--rule); }
.tabs button { flex: 1; border: 0; border-bottom: 3px solid transparent; color: var(--ink-3); }
.tabs button[aria-selected=true] { color: var(--ink-1); border-bottom-color: var(--bird); }
.tabs button:focus-visible { outline-offset: -4px; }
canvas[hidden], figure[hidden] { display: none; }
.game, .court { aspect-ratio: ${WIDTH} / ${HEIGHT}; }
.game:focus-visible { outline: 2px solid var(--focus); outline-offset: -4px; }
.game.playing { touch-action: none; cursor: none; }
.status { margin: 0; padding: .7rem 1rem 0; min-height: 3.7rem; color: var(--ink-1); font-variant-numeric: tabular-nums; }
.controls .main { min-width: 6.5rem; }
.courts { display: grid; }
.courts.many { grid-template-columns: 1fr 1fr; gap: 1px; background: var(--rule); border-bottom: 1px solid var(--rule); }
.courts figure { margin: 0; background: var(--sky); }
.courts figcaption { display: none; padding: .1rem .6rem .6rem; font-size: .85rem; line-height: 1.35; font-variant-numeric: tabular-nums; }
.courts.many figcaption { display: block; }
.courts figcaption b { color: var(--ink-1); font-weight: 600; }
.courts figcaption span { display: block; }
.mark { width: .72em; height: .72em; margin-right: .4em; }
.picks { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin: 0; padding: .8rem 1rem 1rem; border: 0; border-top: 1px solid var(--rule); }
.picks legend { float: left; padding: 0; margin-right: .2rem; font-size: .92rem; }
.picks button[aria-pressed=true] { border-color: var(--bird); box-shadow: inset 0 0 0 1px var(--bird); }
.picks button[aria-pressed=false] .mark { opacity: .55; }
.rewards { border-top: 0; border-bottom: 1px solid var(--rule); }
.rewards legend { flex-basis: 100%; }
.rules { padding: .8rem 1rem 1rem; border-top: 1px solid var(--rule); }
ul { list-style: none; margin: 0; padding: 0; font-size: .92rem; font-variant-numeric: tabular-nums; }
li + li { margin-top: .3rem; }
li b { color: var(--ink-1); font-weight: 600; }
.chart { padding: .8rem 1rem 1rem; border-top: 1px solid var(--rule); }
.chart p { margin: 0 0 .5rem; font-size: .92rem; }
.chart canvas { height: 128px; }
.chart ul { margin-top: .6rem; }
`;

const html = `
<div class="box">
  <div class="tabs" role="tablist" aria-label="What to do">
    <button role="tab" id="t-learn" aria-controls="stage" aria-selected="true">Watch it learn</button>
    <button role="tab" id="t-play" aria-controls="stage" aria-selected="false" tabindex="-1">Play against it</button>
  </div>
  <div id="stage" role="tabpanel" aria-labelledby="t-learn">
    <fieldset class="picks rewards">
      <legend>Agents, by their reward:</legend>
      ${NAMES.map((name) => `<button data-reward="${name}">${mark(name)}${RULES[name].name}</button>`).join('')}
    </fieldset>
    <div class="view">
      <div class="courts">
        ${NAMES.map((name) => `<figure data-court="${name}"><canvas class="court" role="img"></canvas><figcaption>${mark(name)}<b>${RULES[name].name}</b><span></span></figcaption></figure>`).join('')}
      </div>
      <canvas class="game" role="img" hidden></canvas>
    </div>
    <p class="status"></p>
    <div class="controls">
      <button class="main" data-do="start">Start</button>
      <button data-do="good">Skip until it plays well</button>
      <button data-do="skip">Skip ${SKIP} minutes</button>
      <button data-do="speed" aria-pressed="false">4x speed</button>
      <button data-do="again">Start again</button>
    </div>
    <fieldset class="picks rivals" hidden>
      <legend>Practice of the agent:</legend>
      ${trained.map(({ minutes }, i) => `<button data-rival="${i}">${minutes} minutes</button>`).join('')}
      ${NAMES.map((name) => `<button data-rival="${name}" hidden></button>`).join('')}
      <button data-rival="none" disabled>Yours, not trained yet</button>
    </fieldset>
    <div class="chart" hidden>
      <p></p>
      <canvas role="img"></canvas>
      <ul></ul>
    </div>
    <ul class="rules"></ul>
  </div>
</div>
<p class="note">Everything runs on your device, and the learning is real: nothing here is a recording.</p>
`;

interface Champion { weights: Float32Array<ArrayBuffer>; won: number; minute: number }

/** An agent that learns with one of the rewards, and its exams. */
interface Pupil {
  name: RewardName;
  training: Training;
  /** Balls won in each exam. The first exam is before any practice. */
  history: number[];
  champion: Champion | null;
  /** The exam that runs now. */
  paper: { exam: Exam; weights: Float32Array<ArrayBuffer> } | null;
  /** The frame where its skip ends, or 0. */
  skipTo: number;
}

export class DeepPong extends HTMLElement {
  private root = this.attachShadow({ mode: 'open' });
  private mode: 'learn' | 'play' = 'learn';

  /** One agent for each reward that the reader tried. The ones that are off wait, and forget nothing. */
  private pupils: Partial<Record<RewardName, Pupil>> = {};
  private on = new Set<RewardName>(['points']);
  /** The agent that the loop further down shows. */
  followed: RewardName = 'points';
  /** True if a skip ends as soon as an agent plays well. */
  private untilGood = false;
  /** What to say about the skip that just ended. */
  private news = '';

  private match!: Game;
  private rival!: Agent;
  /** A number is the place in the list of trained agents. */
  private chosen: RewardName | number = 1;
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
  /** The agents that are on, always in the same order. */
  private get active() { return NAMES.filter((name) => this.on.has(name)).map((name) => this.pupils[name]!); }
  private get skipping() { return this.active.some((pupil) => pupil.skipTo > 0); }
  /** For the loop further down. */
  get training() { return this.pupils[this.followed]!.training; }
  get color() { return RULES[this.followed].color; }
  get agents() { return this.active.map(({ name }) => ({ name, label: mark(name) + RULES[name].name })); }

  connectedCallback() {
    this.root.innerHTML = `<style>${sharedCss}${css}</style>${html}`;
    this.reset('points');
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
        const rival = button.dataset.rival!;
        this.chosen = rival in RULES ? rival as RewardName : Number(rival);
        this.playing = false;
        this.newMatch();
        this.show();
      };
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-reward]').forEach((button) => {
      button.onclick = () => this.turn(button.dataset.reward as RewardName);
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
    seen.observe(this.$('.view'));
    const size = new ResizeObserver(() => this.draw());
    size.observe(this.$('.view'));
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
    if (this.skipping) { this.stop(); return; }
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
    if (this.skipping) return;
    document.dispatchEvent(new Event('pong-start'));
    this.untilGood = untilGood;
    // Who already plays well waits for the others. If all of them do, all of them go on.
    const last = (pupil: Pupil) => pupil.history[pupil.history.length - 1];
    const slow = this.active.filter((pupil) => last(pupil) < GOOD);
    const part = SKIP * FRAMES_PER_MINUTE;
    const parts = (pupil: Pupil) => Math.floor(pupil.training.frames / part);
    const most = Math.max(...this.active.map(parts));
    for (const pupil of untilGood && slow.length ? slow : this.active) {
      // The short skip ends at the same minute for everybody, so the ones behind catch up.
      pupil.skipTo = ((untilGood ? parts(pupil) : most) + minutes / SKIP) * part;
    }
    this.news = '';
    this.playing = false;
    this.show();
    this.wake();
  }

  /** Stops the game or the skip. What the agents learned stays. */
  stop() {
    for (const name of NAMES) if (this.pupils[name]) this.pupils[name].skipTo = 0;
    this.playing = false;
    this.show();
  }

  /** Turns an agent on or off. At least one is always on. */
  private turn(name: RewardName) {
    if (this.on.has(name) && this.on.size === 1) return;
    if (this.skipping) this.stop();
    this.news = '';
    if (!this.on.delete(name)) {
      this.on.add(name);
      if (!this.pupils[name]) this.reset(name);
    }
    this.follow(this.on.has(name) ? name : this.active[this.active.length - 1].name);
  }

  /** Picks the agent that the loop shows. */
  follow(name: RewardName) {
    this.followed = name;
    document.dispatchEvent(new Event('pong-agents'));
    this.show();
  }

  private again() {
    this.playing = false;
    if (this.mode === 'learn') {
      this.active.forEach(({ name }) => this.reset(name));
      this.news = '';
      document.dispatchEvent(new Event('pong-agents'));
    } else this.newMatch();
    this.show();
  }

  private open(mode: 'learn' | 'play') {
    if (mode === this.mode) return;
    this.stop();
    this.mode = mode;
    if (mode === 'play') {
      if (typeof this.chosen !== 'number' && !this.pupils[this.chosen]?.champion) this.chosen = 1;
      this.newMatch();
    }
    this.show();
  }

  // Learning

  private reset(name: RewardName) {
    // `seed` on the element gives the same practice every time. It is for tests.
    const seed = this.getAttribute('seed');
    const pupil: Pupil = {
      name, history: [], champion: null, paper: null, skipTo: 0,
      training: new Training(seed === null ? Math.floor(Math.random() * 1e9) : Number(seed), name),
    };
    this.pupils[name] = pupil;
    this.examine(pupil);
    this.grade(pupil, Infinity);
  }

  /** New balls for every exam, and the same ones for each agent. It uses a copy, because the agent can go on learning meanwhile. */
  private examine(pupil: Pupil) {
    const weights = pupil.training.learner.network.weights.slice() as Float32Array<ArrayBuffer>;
    pupil.paper = { exam: new Exam(new Network(weights), EXAM_BALLS, 1000 + pupil.history.length), weights };
  }

  private grade(pupil: Pupil, frames: number) {
    if (!pupil.paper || !pupil.paper.exam.play(frames)) return;
    const { weights, exam } = pupil.paper;
    const { won } = exam.result;
    const minute = pupil.history.length * SKIP;
    pupil.paper = null;
    pupil.history.push(won);
    if (minute && (!pupil.champion || won > pupil.champion.won)) pupil.champion = { weights, won, minute };
  }

  /** One frame of practice. */
  practice(pupil = this.pupils[this.followed]!) {
    const { training } = pupil;
    training.step();
    this.grade(pupil, 20);
    if (training.frames % (SKIP * FRAMES_PER_MINUTE) === 0) this.examine(pupil);
  }

  /** A piece of a skip. The agent with the least practice always goes next, so they advance together. */
  private hurry(milliseconds: number) {
    const until = performance.now() + milliseconds;
    while (performance.now() < until) {
      let next: Pupil | null = null;
      for (const pupil of this.active) if (pupil.skipTo && (!next || pupil.training.frames < next.training.frames)) next = pupil;
      if (!next) return;
      const exams = next.history.length;
      if (next.paper) this.grade(next, 500);
      else for (let i = 0; i < 30 && !next.paper; i++) this.practice(next);
      if (next.history.length === exams) continue;
      const good = this.untilGood && next.history[exams] >= GOOD;
      if (good || next.training.frames >= next.skipTo) next.skipTo = 0;
      if (this.untilGood && !this.skipping) this.news = this.results();
    }
  }

  /** What to say at the end of a skip until they play well. */
  private results(): string {
    const { active } = this;
    const latest = active.map((pupil) => ({
      pupil, name: RULES[pupil.name].name, minute: (pupil.history.length - 1) * SKIP, won: pupil.history[pupil.history.length - 1],
    }));
    if (active.length === 1) {
      const [{ pupil, minute, won }] = latest;
      return won >= GOOD
        ? `Done. After ${minute} minutes of practice, it won ${won} of ${EXAM_BALLS} new balls. Tap Start to watch it, or play against it.`
        : `This one is slow to learn: ${minute} minutes, and its best is ${pupil.champion!.won} of ${EXAM_BALLS} balls. Tap the button again, forget everything and try a new one, or pick another reward.`;
    }
    const good = latest.filter(({ won }) => won >= GOOD).sort((a, b) => a.minute - b.minute);
    const slow = latest.filter(({ won }) => won < GOOD);
    return [
      good.length ? `They play well: ${good.map(({ name, minute }) => `${name} after ${minute} minutes`).join(', ')}.` : 'None of them plays well yet.',
      ...slow.map(({ name, minute, pupil }) => `${name} didn’t get there in ${minute} minutes. Its best is ${pupil.champion!.won} of ${EXAM_BALLS} balls.`),
    ].join(' ');
  }

  // Playing

  private newMatch() {
    this.match = new Game(random(Math.floor(Math.random() * 1e9)));
    this.rival = new Agent(new Network(typeof this.chosen === 'number' ? trained[this.chosen].weights : this.pupils[this.chosen]!.champion!.weights));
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
  private busy() { return !document.hidden && (this.skipping || (this.playing && this.visible)); }

  private wake() {
    cancelAnimationFrame(this.request);
    clearTimeout(this.timer);
    if (!this.busy()) return;
    this.last = performance.now();
    if (this.skipping) this.timer = window.setTimeout(this.rush);
    else this.request = requestAnimationFrame(this.tick);
  }

  // A skip doesn't wait for the screen. It works in short pieces, so the page never
  // freezes, and it draws its counter only four times in a second.
  private rush = () => {
    this.hurry(30);
    const now = performance.now();
    if (!this.skipping || now - this.last > 250) {
      this.last = now;
      this.show();
    }
    if (this.skipping && this.busy()) this.timer = window.setTimeout(this.rush);
  };

  private tick = (time: number) => {
    // The same speed on a 60 Hz and a 120 Hz screen.
    this.owed = Math.min(this.owed + time - this.last, FRAME * 4);
    this.last = time;
    while (this.owed >= FRAME && this.playing) {
      this.owed -= FRAME;
      if (this.mode === 'play') this.stepMatch();
      else for (let i = 0; i < (this.fast ? 4 : 1); i++) for (const pupil of this.active) this.practice(pupil);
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

    const { skipping, active } = this;
    this.$('.courts').hidden = !learn;
    this.$('.game').hidden = learn;
    text(button('start'), skipping ? 'Stop' : this.playing ? 'Pause' : !learn && this.over ? 'Play again' : 'Start');
    button('good').hidden = !learn;
    button('good').disabled = skipping;
    button('skip').hidden = !learn;
    button('skip').disabled = skipping;
    button('speed').hidden = !learn;
    button('speed').setAttribute('aria-pressed', String(this.fast));
    text(button('speed'), this.fast ? 'Normal speed' : '4x speed');
    text(button('again'), learn ? 'Forget everything' : 'New game');
    button('again').disabled = learn ? !active.some(({ training }) => training.frames) : !this.match.frames && !this.match.score.left && !this.match.score.right;

    text(this.$('.status'), this.status());
    this.$('.chart').hidden = !learn || !active.some(({ history }) => history.length > 1);
    this.$('.rivals').hidden = learn;
    this.$('.rewards').hidden = !learn;
    this.$('.rules').hidden = !learn;
    this.root.querySelectorAll<HTMLButtonElement>('[data-reward]').forEach((choice) => {
      choice.setAttribute('aria-pressed', String(this.on.has(choice.dataset.reward as RewardName)));
    });
    const list = (element: HTMLElement, lines: string[]) => {
      const words = lines.map((line) => `<li>${line}</li>`).join('');
      if (element.dataset.words !== words) { element.innerHTML = words; element.dataset.words = words; }
    };
    list(this.$('.rules'), active.map(({ name }) => `${active.length > 1 ? mark(name) : ''}<b>${RULES[name].name}:</b> ${RULES[name].words}`));
    this.$('.courts').classList.toggle('many', active.length > 1);
    for (const name of NAMES) {
      const court = this.$(`[data-court=${name}]`);
      court.hidden = !this.on.has(name);
      if (!court.hidden) text(court.querySelector('span')!, this.caption(this.pupils[name]!));
    }
    list(this.$('.chart ul'), active.length < 2 ? [] : active.map(({ name, champion }) => `${mark(name)}<b>${RULES[name].name}:</b> ${champion
      ? `best ${champion.won}, after ${champion.minute} minutes.`
      : 'no exam yet.'}`));
    if (!learn) {
      this.root.querySelectorAll<HTMLButtonElement>('[data-rival]').forEach((rival) => {
        rival.setAttribute('aria-pressed', String(rival.dataset.rival === String(this.chosen)));
      });
      let trainedHere = false;
      for (const name of NAMES) {
        const yours = this.$<HTMLButtonElement>(`[data-rival=${name}]`);
        const champion = this.pupils[name]?.champion;
        yours.hidden = !champion;
        if (!champion) continue;
        trainedHere = true;
        text(yours, `Yours, ${RULES[name].name.toLowerCase()}, ${champion.minute} minutes`);
      }
      this.$('[data-rival=none]').hidden = trainedHere;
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
    const { active, skipping } = this;
    if (this.news) return this.news;
    if (active.length > 1) {
      const minutes = active.map(({ training }) => Math.floor(training.frames / FRAMES_PER_MINUTE));
      const [least, most] = [Math.min(...minutes), Math.max(...minutes)];
      if (skipping) {
        const good = active.filter(({ history }) => history[history.length - 1] >= GOOD).length;
        return this.untilGood
          ? `Learning without pictures. Each agent stops when it wins ${GOOD} of ${EXAM_BALLS} balls in an exam. ${good} of ${active.length} got there.`
          : `Learning without pictures, up to minute ${Math.max(...active.map(({ skipTo }) => skipTo)) / FRAMES_PER_MINUTE}.`;
      }
      if (!most) return 'The agents are on the right, and they know nothing about Pong. Tap Start.';
      return `${least === most ? `Minute ${most} of practice for all of them.` : `They have ${least} to ${most} minutes of practice.`} Each one plays against its own computer.`;
    }
    const [{ training: { frames, last, learner }, history, skipTo }] = active;
    if (!frames) return 'The agent is on the right, and it knows nothing about Pong. Tap Start.';
    const minute = Math.floor(frames / FRAMES_PER_MINUTE);
    if (skipping) {
      return this.untilGood
        ? `Learning without pictures: minute ${minute}. It won ${history[history.length - 1]} of ${EXAM_BALLS} balls in its last exam, and it stops at ${GOOD}.`
        : `Learning without pictures: minute ${minute} of ${skipTo / FRAMES_PER_MINUTE}.`;
    }
    const back = last.filter(Boolean).length;
    return `Minute ${minute} of practice. It sent back ${back} of the last ${last.length} balls. ${Math.round(learner.curiosity * 100)}% of its moves are random tries.`;
  }

  /** The line under a small court. */
  private caption({ training, history }: Pupil): string {
    if (!training.frames) return 'Not trained yet';
    const won = history[history.length - 1];
    const minute = Math.floor(training.frames / FRAMES_PER_MINUTE);
    if (history.length < 2) return `Minute ${minute}`;
    return `Minute ${minute}. ${won >= GOOD ? 'Plays well' : 'Last exam'}: ${won} of ${EXAM_BALLS}`;
  }

  private draw() {
    if (this.mode === 'play') { this.drawGame(this.canvas('.game', WIDTH, HEIGHT), this.match, null); return; }
    this.drawChart();
    for (const pupil of this.active) {
      const court = this.canvas(`[data-court=${pupil.name}] canvas`, WIDTH, HEIGHT);
      if (this.skipping) this.drawCounter(court, pupil);
      else this.drawGame(court, pupil.training.game, pupil);
    }
  }

  /** No flashing pictures while they learn fast. The counter is enough. */
  private drawCounter({ canvas, context: c }: { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D }, pupil: Pupil) {
    const { training, history, skipTo } = pupil;
    const latest = history[history.length - 1];
    const part = SKIP * FRAMES_PER_MINUTE;
    const done = !skipTo ? 1 : this.untilGood ? latest / GOOD : 1 - (skipTo - training.frames) / part;
    const big = this.on.size > 1 ? 1.7 : 1;
    c.textAlign = 'center';
    c.fillStyle = this.colors['--ink-1'];
    c.font = `600 ${28 * big}px "Work Sans", sans-serif`;
    c.fillText(!skipTo && this.untilGood && latest >= GOOD ? 'Plays well' : `Minute ${Math.floor(training.frames / FRAMES_PER_MINUTE)}`, WIDTH / 2, HEIGHT / 2 - 8);
    c.fillStyle = this.colors['--rule'];
    c.fillRect(WIDTH / 2 - 90 * big, HEIGHT / 2 + 14 * big, 180 * big, 6 * big);
    c.fillStyle = RULES[pupil.name].color;
    c.fillRect(WIDTH / 2 - 90 * big, HEIGHT / 2 + 14 * big, 180 * big * Math.max(0, Math.min(1, done)), 6 * big);
    canvas.setAttribute('aria-label', `The agent with the reward ${RULES[pupil.name].name} is learning without pictures.`);
  }

  /** The reader's match, or the practice of an agent. */
  private drawGame({ canvas, context: c }: { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D }, game: Game, pupil: Pupil | null) {
    const small = pupil !== null && this.on.size > 1;
    // In a small court, the ball and the paddles are a bit bigger than they are, so that you can see them.
    const extra = small ? 1.6 : 1;
    c.textAlign = 'center';
    c.fillStyle = this.colors['--rule'];
    for (let y = 6; y < HEIGHT; y += 20) c.fillRect(WIDTH / 2 - 1, y, 2, 10);
    c.fillStyle = this.colors['--ink-3'];
    if (!small) {
      c.font = '500 17px "Work Sans", sans-serif';
      c.fillText(pupil ? 'Computer' : 'You', WIDTH / 4, 26);
      c.fillText('Agent', (WIDTH * 3) / 4, 26);
    }
    c.font = `600 ${small ? 44 : 34}px "Work Sans", sans-serif`;
    c.fillText(String(game.score.left), WIDTH / 4, small ? 52 : 62);
    c.fillText(String(game.score.right), (WIDTH * 3) / 4, small ? 52 : 62);

    c.fillStyle = this.colors[pupil ? '--ink-3' : '--ink-1'];
    c.fillRect(FRONT - PADDLE_W * extra, game.left - PADDLE_H / 2, PADDLE_W * extra, PADDLE_H);
    c.fillStyle = pupil ? RULES[pupil.name].color : this.colors['--bird'];
    c.fillRect(WIDTH - FRONT, game.right - PADDLE_H / 2, PADDLE_W * extra, PADDLE_H);
    c.fillStyle = this.colors['--ink-1'];
    c.beginPath();
    c.arc(game.ball.x, game.ball.y, BALL_R * extra, 0, Math.PI * 2);
    c.fill();
    canvas.setAttribute('aria-label', pupil
      ? `A game of Pong. The computer has the paddle on the left, and the agent that learns with the reward ${RULES[pupil.name].name} has the one on the right.`
      : 'A game of Pong. You have the paddle on the left, and the agent has the one on the right.');
  }

  private drawChart() {
    const { active } = this;
    const longest = Math.max(...active.map(({ history }) => history.length - 1));
    if (longest < 1) return;
    const [{ history, champion }] = active;
    this.$('.chart p').textContent = active.length > 1
      ? `Balls won in each exam, of ${EXAM_BALLS} new ones against the computer. There is an exam every ${SKIP} minutes of practice.`
      : `Exam after ${longest * SKIP} minutes: it won ${history[longest]} of ${EXAM_BALLS} new balls against the computer. Its best is ${champion!.won}, after ${champion!.minute} minutes.`;
    const width = this.$('.chart canvas').clientWidth || WIDTH;
    const height = 128;
    const { canvas, context: c } = this.canvas('.chart canvas', width, height);
    const left = 30;
    const bottom = height - 26;
    const parts = Math.max(12, longest);
    const x = (exam: number) => left + 5 + (exam / parts) * (width - left - 14);
    const y = (value: number) => 8 + (1 - value / EXAM_BALLS) * (bottom - 8);
    c.font = '12px "Work Sans", sans-serif';
    c.textBaseline = 'middle';
    c.textAlign = 'right';
    for (const value of [0, EXAM_BALLS / 2, EXAM_BALLS]) {
      c.fillStyle = this.colors['--ink-3'];
      c.fillText(String(value), left - 6, y(value));
      c.fillStyle = this.colors['--rule'];
      c.fillRect(left, y(value), width - left, 1);
    }
    c.fillStyle = this.colors['--ink-3'];
    c.fillText(`${parts * SKIP} minutes`, width - 1, height - 7);
    c.textAlign = 'left';
    c.fillText('0', x(0) - 3, height - 7);
    for (const pupil of active) {
      c.strokeStyle = RULES[pupil.name].color;
      c.lineWidth = 2;
      c.lineJoin = 'round';
      c.beginPath();
      pupil.history.forEach((value, i) => c.lineTo(x(i), y(value)));
      c.stroke();
    }
    // The shapes go on top of all the lines, with a small gap around them.
    for (const pupil of active) {
      const { color, shape } = RULES[pupil.name];
      pupil.history.forEach((value, i) => {
        const latest = i === pupil.history.length - 1;
        if (active.length === 1 && !latest) return;
        const size = latest ? 4.5 : 3;
        c.fillStyle = this.colors['--sky'];
        draw(c, shape, x(i), y(value), size + 1.5);
        c.fillStyle = color;
        draw(c, shape, x(i), y(value), size);
      });
    }
    canvas.setAttribute('aria-label', `Line chart. Balls won in each exam, one every ${SKIP} minutes of practice. ${active.map((pupil) => `${RULES[pupil.name].name}: ${pupil.history.join(', ')}.`).join(' ')}`);
  }

  private canvas(selector: string, width: number, height: number) {
    const canvas = this.$<HTMLCanvasElement>(selector);
    return { canvas, context: prepare(canvas, width, height) };
  }
}

function draw(c: CanvasRenderingContext2D, shape: Shape, x: number, y: number, size: number) {
  c.beginPath();
  if (shape === 'circle') c.arc(x, y, size, 0, Math.PI * 2);
  else if (shape === 'square') c.rect(x - size * 0.9, y - size * 0.9, size * 1.8, size * 1.8);
  else if (shape === 'triangle') { c.moveTo(x, y - size * 1.1); c.lineTo(x + size * 1.1, y + size * 0.9); c.lineTo(x - size * 1.1, y + size * 0.9); }
  else { c.moveTo(x, y - size * 1.25); c.lineTo(x + size * 1.25, y); c.lineTo(x, y + size * 1.25); c.lineTo(x - size * 1.25, y); }
  c.fill();
}

if (!customElements.get('deep-pong')) customElements.define('deep-pong', DeepPong);
