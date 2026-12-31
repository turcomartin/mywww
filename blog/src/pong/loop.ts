// <pong-loop>: the reinforcement learning loop of the agent on the same page, one move at a time.
// Every number comes from that agent. It moves only after a tap on "Start".
//
// The layout follows "Reinforcement learning diagram" by Megajuice (CC0):
// https://commons.wikimedia.org/wiki/File:Reinforcement_learning_diagram.svg
import { onTheme, prepare, readColors, sharedCss } from '../flappy/theme.ts';
import type { Colors } from '../flappy/theme.ts';
import { BATCH, EXPLORE_END, EXPLORE_STEPS, HOLD, WARM_UP } from './dqn.ts';
import type { DeepPong } from './element.ts';
import { BALL_R, FRONT, HEIGHT, PADDLE_H, PADDLE_W, WIDTH } from './game.ts';
import { FRAMES_PER_MINUTE } from './training.ts';
import type { Outcome, Training } from './training.ts';

const MOVES = ['up', 'stay', 'down'];
/** The parts of one move, and how long each one shows, in milliseconds. */
const PHASES = ['action', 'watch', 'signal', 'learn'] as const;
type Phase = (typeof PHASES)[number];
const SLOW: Record<Phase, number> = { action: 1100, watch: 700, signal: 1100, learn: 1300 };
/** At the faster speed, one move of the agent takes this long. */
const QUICK = 130;
/** Minutes of play until the random tries stop falling, if no ball ends early. */
const FALL = (EXPLORE_STEPS * HOLD) / FRAMES_PER_MINUTE;

const css = `
.stage { height: 430px; }
.words { margin: 0; padding: 0 1rem; min-height: 6.2em; color: var(--ink-1); font-variant-numeric: tabular-nums; }
.words b { font-weight: 600; }
.controls .main { min-width: 6.5rem; }
.agents { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin: 0; padding: .8rem 1rem 0; border: 0; }
.agents legend { float: left; padding: 0; margin-right: .2rem; font-size: .92rem; }
.agents button[aria-pressed=true] { border-color: var(--bird); box-shadow: inset 0 0 0 1px var(--bird); }
.mark { width: .72em; height: .72em; margin-right: .4em; }
.fall { padding: .8rem 1rem 1rem; border-top: 1px solid var(--rule); }
.fall p { margin: 0 0 .5rem; font-size: .92rem; font-variant-numeric: tabular-nums; }
.fall canvas { height: 130px; }
@container (min-width: 34rem) { .words { min-height: 3.2em; } }
`;

const html = `
<div class="box" style="container-type: inline-size">
  <fieldset class="agents" hidden></fieldset>
  <canvas class="stage" role="img"></canvas>
  <p class="words"></p>
  <div class="controls">
    <button class="main" data-do="start">Start</button>
    <button data-do="quick" aria-pressed="false">Faster</button>
    <button data-do="end">Go to the end of the episode</button>
  </div>
  <div class="fall">
    <p></p>
    <canvas role="img"></canvas>
  </div>
</div>
<p class="note">Based on <a href="https://commons.wikimedia.org/wiki/File:Reinforcement_learning_diagram.svg" target="_blank" rel="noreferrer">the diagram on Wikipedia</a>, by Megajuice (CC0).</p>
`;

interface Picture { x: number; y: number; left: number; right: number }

/** Everything that happened in one move of the agent. */
interface Turn {
  move: number;
  random: boolean;
  /** How the game looked before the move, and after each of its frames. */
  pictures: Picture[];
  outcome: Outcome;
  episode: number;
  memories: number;
  updates: number;
  learned: boolean;
  tries: number;
}

type Point = [number, number];

export class PongLoop extends HTMLElement {
  private root = this.attachShadow({ mode: 'open' });
  private turn: Turn | null = null;
  /** The practice that this turn belongs to. After "Forget everything" there is a new one. */
  private from: Training | null = null;
  private phase = 0;
  /** How much of this phase is done, from 0 to 1. */
  private done = 0;
  private playing = false;
  private quick = false;
  /** True while it runs to the end of the episode. */
  private rushing = false;
  private visible = false;
  private request = 0;
  private last = 0;
  private colors: Colors = {};
  private observers: { disconnect(): void }[] = [];
  private calm = matchMedia('(prefers-reduced-motion: reduce)');

  private $ = <T extends HTMLElement>(selector: string) => this.root.querySelector<T>(selector)!;
  /** The game that this loop belongs to. */
  private get pong(): DeepPong | null {
    const pong = document.querySelector<DeepPong>('deep-pong');
    return pong?.training ? pong : null;
  }

  connectedCallback() {
    this.root.innerHTML = `<style>${sharedCss}${css}</style>${html}`;
    this.$('[data-do=start]').onclick = () => this.start();
    this.$('[data-do=quick]').onclick = () => { this.quick = !this.quick; this.show(); };
    this.$('[data-do=end]').onclick = () => this.toEnd();
    const seen = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible) this.show();
      this.wake();
    });
    seen.observe(this.$('.stage'));
    const size = new ResizeObserver(() => this.draw());
    size.observe(this.$('.stage'));
    const recolor = () => { this.colors = readColors(this, this.root); this.draw(); };
    const hidden = () => this.wake();
    document.addEventListener('visibilitychange', hidden);
    // One agent can't practice in two places, so the game above stops this one.
    const other = () => { if (this.playing) this.pause(); };
    document.addEventListener('pong-start', other);
    // The reader turned an agent on or off, or picked another one for this loop.
    const agents = () => { this.pause(); this.showAgents(); };
    document.addEventListener('pong-agents', agents);
    this.observers = [seen, size, onTheme(recolor), { disconnect() {
      document.removeEventListener('visibilitychange', hidden);
      document.removeEventListener('pong-start', other);
      document.removeEventListener('pong-agents', agents);
    } }];
    recolor();
    this.show();
  }

  disconnectedCallback() {
    this.playing = false;
    cancelAnimationFrame(this.request);
    this.observers.forEach((observer) => observer.disconnect());
  }

  // What the buttons do

  private start() {
    if (this.calm.matches && !this.quick) { this.stepOnce(); return; }
    if (this.playing) { this.pause(); return; }
    this.pong?.stop();
    if (!this.turn || this.from !== this.pong?.training) this.take();
    if (!this.turn) return;
    this.playing = true;
    this.show();
    this.wake();
  }

  private pause() {
    cancelAnimationFrame(this.request);
    this.playing = false;
    this.rushing = false;
    this.show();
  }

  /** For people who don't want motion: each tap shows the next part. */
  private stepOnce() {
    this.pong?.stop();
    if (!this.turn || this.from !== this.pong?.training) this.take();
    else this.next();
    this.done = 1;
    this.show();
  }

  private toEnd() {
    this.pong?.stop();
    if (this.calm.matches) {
      do this.take(); while (!this.turn!.outcome.end);
      this.phase = PHASES.indexOf('signal');
      this.done = 1;
      this.show();
      return;
    }
    if (!this.turn || this.turn.outcome.end || this.from !== this.pong?.training) this.take();
    if (!this.turn) return;
    this.rushing = true;
    this.playing = true;
    this.show();
    this.wake();
  }

  // The moves

  /** Lets the agent on the page make one move, and writes down what happened. */
  private take() {
    const { pong } = this;
    if (!pong) return;
    const { training } = pong;
    const { learner, game } = training;
    this.from = training;
    const look = (): Picture => ({ x: game.ball.x, y: game.ball.y, left: game.left, right: game.right });
    const { move } = training;
    const random = learner.tried;
    const episode = training.episodes + 1;
    const { steps, updates } = learner;
    const pictures = [look()];
    while (learner.steps === steps) {
      const { vx, vy } = game.ball;
      const before = pictures[pictures.length - 1];
      pong.practice();
      // After a point the next ball is already in the middle, so show where the old one went.
      const over = learner.steps !== steps && training.outcome.end;
      pictures.push(over ? { ...look(), x: before.x + vx, y: before.y + vy } : look());
    }
    this.turn = {
      move, random, pictures, episode, outcome: training.outcome,
      memories: learner.memories, updates: learner.updates, learned: learner.updates > updates, tries: learner.curiosity,
    };
    this.phase = 0;
    this.done = 0;
  }

  private next() {
    if (++this.phase === PHASES.length) this.take();
    this.done = 0;
  }

  private wake() {
    cancelAnimationFrame(this.request);
    if (!this.playing || !this.visible || document.hidden) return;
    this.last = performance.now();
    this.request = requestAnimationFrame(this.tick);
  }

  private tick = (time: number) => {
    const passed = Math.max(0, Math.min(100, time - this.last));
    this.last = time;
    // Everybody can follow the end of an episode, so it is always slow.
    const fast = (this.rushing || this.quick) && !this.turn!.outcome.end;
    if (fast) {
      this.phase = PHASES.length - 1;
      this.done += passed / (this.rushing ? QUICK / 3 : QUICK);
      if (this.done >= 1) this.take();
    } else {
      this.done += passed / SLOW[PHASES[this.phase]];
      if (this.done >= 1) {
        const last = this.phase === PHASES.length - 1;
        if (last && this.rushing) {
          this.done = 1;
          this.pause();
          return;
        }
        this.next();
      }
    }
    // After the fast part, the last move starts from its first phase.
    if (fast && this.turn!.outcome.end) { this.phase = 0; this.done = 0; }
    this.show();
    this.request = requestAnimationFrame(this.tick);
  };

  // What the reader sees

  private show() {
    if (this.turn && this.from !== this.pong?.training) this.turn = null;
    const text = (element: HTMLElement, words: string) => { if (element.innerHTML !== words) element.innerHTML = words; };
    const start = this.$<HTMLButtonElement>('[data-do=start]');
    text(start, this.calm.matches && !this.quick ? 'Next step' : this.playing ? 'Pause' : 'Start');
    const quick = this.$('[data-do=quick]');
    quick.hidden = this.calm.matches;
    quick.setAttribute('aria-pressed', String(this.quick));
    text(quick, this.quick ? 'Slower' : 'Faster');
    text(this.$('.words'), this.words());
    this.draw();
  }

  /** With more than one agent, the reader picks the one to look at. */
  private showAgents() {
    const { pong } = this;
    const box = this.$('.agents');
    const agents = pong?.agents ?? [];
    box.hidden = agents.length < 2;
    box.innerHTML = `<legend>Agent:</legend>${agents.map(({ name, label }) => `<button data-agent="${name}" aria-pressed="${name === pong!.followed}">${label}</button>`).join('')}`;
    box.querySelectorAll<HTMLButtonElement>('button').forEach((button, i) => {
      button.onclick = () => {
        pong!.follow(agents[i].name);
        this.$(`[data-agent=${agents[i].name}]`).focus();
      };
    });
  }

  private get fast() { return this.playing && (this.quick || this.rushing) && !this.turn?.outcome.end; }

  private words(): string {
    const { turn, pong } = this;
    if (!pong) return 'This part needs the game above.';
    if (!turn) return 'This is the agent from the game above. Tap <b>Start</b> to see one move at a time.';
    if (this.fast) return `<b>Episode ${turn.episode}.</b> The agent goes around the loop once for each move. The weights changed ${turn.updates.toLocaleString('en')} times.`;
    const { reward, end } = turn.outcome;
    switch (PHASES[this.phase]) {
      case 'action': return turn.random
        ? `<b>Action: ${MOVES[turn.move]}.</b> It explores: this move is a random try.`
        : `<b>Action: ${MOVES[turn.move]}.</b> It exploits: this is the best move that it knows.`;
      case 'watch': return `<b>Environment.</b> The paddle and the ball move for ${HOLD} frames.`;
      case 'signal':
        if (!end) return `<b>Reward: ${signed(reward)}.</b> ${this.reason(turn.outcome)} The next state goes to the agent too.`;
        return `<b>Episode ${turn.episode} ends: ${{ won: 'the agent wins the point', lost: 'the agent misses the ball', time: 'one minute without a point' }[end]}.</b> Reward: ${signed(reward)}. ${this.reason(turn.outcome)} There is no next state, so no future reward counts.`;
      case 'learn': return turn.learned
        ? `<b>Feedback.</b> The weights change now, after this one move. It learns from ${BATCH} random memories.`
        : `<b>Feedback.</b> The move goes to the memory. It starts to learn at ${WARM_UP.toLocaleString('en')} moves, and it has ${turn.memories.toLocaleString('en')}. Skip some minutes in the game above.`;
    }
  }

  /** Why the agent got this reward. It depends on the reward that the reader picked. */
  private reason({ hit, end }: Outcome): string {
    const { rule } = this.pong!.training;
    if (end === 'won' && !rule.win) return 'This reward doesn’t count the points that it wins.';
    if (end === 'lost' && !rule.miss) return 'This reward doesn’t count goals.';
    if (end) return '';
    if (hit && rule.hit) return 'It sent the ball back.';
    if (rule.close) return 'The closer its paddle is to the ball, the more it gets.';
    return hit ? 'It sent the ball back, but this reward counts only goals.' : 'Nothing special happened.';
  }

  private draw() {
    const width = this.$('.stage').clientWidth || 480;
    const height = 430;
    const { canvas, context: c } = this.canvas('.stage', width, height);
    const color = (name: string) => this.colors[name];
    const { turn } = this;
    const phase = turn ? PHASES[this.phase] : null;
    const { fast } = this;
    const on = (...phases: Phase[]) => fast || (phase !== null && phases.includes(phase));
    const middle = width / 2;
    const side = Math.min(width * 0.36, 230);
    c.textAlign = 'center';
    c.lineJoin = 'round';

    // The environment is the game itself.
    const w = Math.min(174, width * 0.46);
    const h = (w * HEIGHT) / WIDTH;
    const top = 12;
    this.miniature(c, middle - w / 2, top, w, on('watch'));
    this.name(c, 'Environment', middle, top + h + 20, on('watch'));

    // The interpreter is the eye, and here it is only code: the six numbers and the reward.
    const eye: Point = [middle - side, 200];
    this.eye(c, eye[0], eye[1], on('watch', 'signal'));
    this.name(c, 'Interpreter', eye[0], eye[1] + 40, on('watch', 'signal'));

    const robot: Point = [middle, 296];
    this.robot(c, robot[0], robot[1], on('action', 'learn'));
    this.name(c, 'Agent', robot[0], robot[1] + 50, on('action', 'learn'));

    const lines: { path: Point[]; when: Phase }[] = [
      { when: 'action', path: [[middle + 34, 300], [middle + side * 1.12, 296], [middle + side * 1.12, top + h / 2 + 4], [middle + w / 2 + 8, top + h / 2]] },
      { when: 'watch', path: [[middle - w / 2 - 8, top + h / 2], [eye[0] + 4, top + h / 2], [eye[0], top + h / 2 + 24], [eye[0], eye[1] - 28]] },
      { when: 'signal', path: [[eye[0] + 30, eye[1]], [middle - 4, eye[1] - 2], [middle, eye[1] + 18], [middle, robot[1] - 40]] },
      { when: 'signal', path: [[eye[0], eye[1] + 48], [eye[0], robot[1] + 2], [eye[0] + 20, robot[1] + 8], [middle - 36, robot[1] + 8]] },
    ];
    const moving = this.playing && !fast && !this.calm.matches;
    for (const { path, when } of lines) {
      this.arrow(c, path, on(when));
      if (moving && phase === when) {
        const [x, y] = curve(path, smooth(this.done));
        c.fillStyle = color('--bird');
        c.beginPath();
        c.arc(x, y, 6, 0, Math.PI * 2);
        c.fill();
      }
    }

    // The words on the arrows.
    const outcome = turn?.outcome;
    const signal = fast || phase === 'signal' || phase === 'learn';
    this.label(c, 'Action', turn ? MOVES[turn.move] : '', middle + side * 0.84 - 12, 190, on('action'), 'right');
    this.label(c, 'Reward', turn && signal ? signed(outcome!.reward) : '', (eye[0] + middle) / 2 + 14, eye[1] - 12, on('signal'), 'center', true);
    this.label(c, 'State', turn && signal && outcome!.end ? 'none' : '6 numbers', (eye[0] + middle) / 2 - 12, robot[1] + 28, on('signal'), 'center');

    // The feedback: from the memory into the weights.
    const y = 376;
    const gap = Math.min(18, width * 0.04);
    const box = (width - 32 - gap * 2) / 3;
    const count = (n: number) => n.toLocaleString('en');
    const learner = this.pong?.training.learner;
    const memories = turn?.memories ?? learner?.memories ?? 0;
    const updates = turn?.updates ?? learner?.updates ?? 0;
    const cells: [string, string, boolean][] = [
      ['Memory', `${count(memories)} ${memories === 1 ? 'move' : 'moves'}`, on('learn')],
      ['It picks', `${BATCH} at random`, on('learn') && (turn?.learned ?? false)],
      ['Weight updates', count(updates), on('learn') && (turn?.learned ?? false)],
    ];
    cells.forEach(([name, value, lit], i) => {
      const x = 16 + i * (box + gap);
      c.strokeStyle = color(lit ? '--bird' : '--rule');
      c.lineWidth = lit ? 2 : 1;
      c.strokeRect(x, y, box, 44);
      c.fillStyle = color('--ink-3');
      c.font = '500 12px "Work Sans", sans-serif';
      c.fillText(name, x + box / 2, y + 17, box - 6);
      c.fillStyle = color('--ink-1');
      c.font = '600 14px "Work Sans", sans-serif';
      c.fillText(value, x + box / 2, y + 35, box - 6);
      if (i) {
        c.fillStyle = color(lit ? '--bird' : '--ink-3');
        const tip = x - gap / 2 + 4;
        c.beginPath();
        c.moveTo(tip, y + 22);
        c.lineTo(tip - 8, y + 17);
        c.lineTo(tip - 8, y + 27);
        c.fill();
      }
    });

    canvas.setAttribute('aria-label', 'A loop in four steps. The agent sends an action to the environment, which is the game of Pong. The interpreter turns what happens into a reward and a state for the agent. The move goes to the memory, and 32 random memories change the weights.');
    this.drawFall();
  }

  /** How the random tries fall, and where the agent is now. */
  private drawFall() {
    const learner = this.pong?.training.learner;
    const steps = learner?.steps ?? 0;
    const tries = learner?.curiosity ?? 1;
    this.$('.fall p').textContent = `Now ${Math.round(tries * 100)}% of its moves are random tries, after ${steps.toLocaleString('en')} moves.`;
    const width = this.$('.fall canvas').clientWidth || 448;
    const height = 130;
    const { canvas, context: c } = this.canvas('.fall canvas', width, height);
    const left = 40;
    const right = width - 8;
    const bottom = height - 22;
    const most = EXPLORE_STEPS * 1.4;
    const x = (n: number) => left + (Math.min(n, most) / most) * (right - left);
    const y = (rate: number) => 8 + (1 - rate) * (bottom - 8);
    const line = () => { c.lineTo(x(0), y(1)); c.lineTo(x(EXPLORE_STEPS), y(EXPLORE_END)); c.lineTo(right, y(EXPLORE_END)); };
    c.globalAlpha = 0.16;
    c.fillStyle = this.colors['--bird'];
    c.beginPath(); c.moveTo(left, bottom); line(); c.lineTo(right, bottom); c.fill();
    c.fillStyle = this.colors['--pipe'];
    c.beginPath(); line(); c.lineTo(right, y(1)); c.fill();
    c.globalAlpha = 1;
    c.strokeStyle = this.colors['--bird'];
    c.lineWidth = 2;
    c.beginPath(); line(); c.stroke();

    c.font = '600 13px "Work Sans", sans-serif';
    c.fillStyle = this.colors['--ink-1'];
    c.textAlign = 'center';
    c.fillText('Explore', x(EXPLORE_STEPS * 0.2), y(0.3));
    c.fillText('Exploit', x(EXPLORE_STEPS * 0.98), y(0.62));
    c.font = '12px "Work Sans", sans-serif';
    c.fillStyle = this.colors['--ink-3'];
    c.textAlign = 'right';
    c.fillText('100%', left - 6, y(1) + 5);
    c.fillText('5%', left - 6, y(EXPLORE_END) + 2);
    c.textAlign = 'center';
    c.fillText('0', x(0), height - 5);
    c.fillText(`${EXPLORE_STEPS.toLocaleString('en')} moves`, x(EXPLORE_STEPS), height - 5);

    c.fillStyle = this.colors['--sky'];
    c.strokeStyle = this.colors['--ink-1'];
    c.beginPath();
    c.arc(x(steps), y(tries), 5.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    canvas.setAttribute('aria-label', `Line chart. Random tries fall in a straight line from 100% to 5% in ${EXPLORE_STEPS.toLocaleString('en')} moves, about ${FALL} minutes of play, and then they stay there. The agent is at ${Math.round(tries * 100)}%.`);
  }

  private name(c: CanvasRenderingContext2D, words: string, x: number, y: number, lit: boolean) {
    c.textAlign = 'center';
    c.fillStyle = this.colors[lit ? '--bird' : '--ink-1'];
    c.font = '600 14px "Work Sans", sans-serif';
    c.fillText(words, x, y);
  }

  private label(c: CanvasRenderingContext2D, words: string, value: string, x: number, y: number, lit: boolean, align: CanvasTextAlign, line = false) {
    c.textAlign = align;
    c.fillStyle = this.colors[lit ? '--bird' : '--ink-3'];
    c.font = '500 13px "Work Sans", sans-serif';
    if (line) {
      c.fillText(value ? `${words}: ${value}` : words, x, y);
      return;
    }
    c.fillText(words, x, y);
    c.fillStyle = this.colors['--ink-1'];
    c.font = '600 14px "Work Sans", sans-serif';
    c.fillText(value, x, y + 18);
  }

  private arrow(c: CanvasRenderingContext2D, path: Point[], lit: boolean) {
    c.strokeStyle = this.colors[lit ? '--bird' : '--ink-3'];
    c.fillStyle = c.strokeStyle;
    c.lineWidth = lit ? 2.5 : 1.5;
    const [a, b, d, e] = path;
    c.beginPath();
    c.moveTo(...a);
    c.bezierCurveTo(...b, ...d, ...e);
    c.stroke();
    const angle = Math.atan2(e[1] - d[1], e[0] - d[0]);
    c.beginPath();
    c.moveTo(e[0] + 4 * Math.cos(angle), e[1] + 4 * Math.sin(angle));
    for (const turn of [2.6, -2.6]) c.lineTo(e[0] + 9 * Math.cos(angle + turn), e[1] + 9 * Math.sin(angle + turn));
    c.fill();
  }

  /** The live game, small. */
  private miniature(c: CanvasRenderingContext2D, x: number, y: number, w: number, lit: boolean) {
    const scale = w / WIDTH;
    const { turn } = this;
    const game = this.pong?.training.game;
    let picture: Picture = game ? { x: game.ball.x, y: game.ball.y, left: game.left, right: game.right } : { x: WIDTH / 2, y: HEIGHT / 2, left: HEIGHT / 2, right: HEIGHT / 2 };
    if (turn) {
      const { pictures } = turn;
      const last = pictures.length - 1;
      const at = PHASES[this.phase] === 'action' ? 0 : PHASES[this.phase] === 'watch' ? this.done * last : last;
      const from = pictures[Math.floor(at)];
      const to = pictures[Math.min(last, Math.floor(at) + 1)];
      const part = at % 1;
      const mix = (a: number, b: number) => a + (b - a) * part;
      picture = { x: mix(from.x, to.x), y: mix(from.y, to.y), left: mix(from.left, to.left), right: mix(from.right, to.right) };
    }
    c.save();
    c.translate(x, y);
    c.strokeStyle = this.colors[lit ? '--bird' : '--ink-3'];
    c.lineWidth = lit ? 2 : 1;
    c.strokeRect(0, 0, w, HEIGHT * scale);
    c.beginPath();
    c.rect(0, 0, w, HEIGHT * scale);
    c.clip();
    c.scale(scale, scale);
    c.fillStyle = this.colors['--ink-3'];
    c.fillRect(FRONT - PADDLE_W, picture.left - PADDLE_H / 2, PADDLE_W + 4, PADDLE_H);
    c.fillStyle = this.pong?.color ?? this.colors['--bird'];
    c.fillRect(WIDTH - FRONT - 4, picture.right - PADDLE_H / 2, PADDLE_W + 4, PADDLE_H);
    c.fillStyle = this.colors['--ink-1'];
    c.beginPath();
    c.arc(picture.x, picture.y, BALL_R + 4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  private eye(c: CanvasRenderingContext2D, x: number, y: number, lit: boolean) {
    c.strokeStyle = this.colors[lit ? '--bird' : '--ink-1'];
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x + 16, y - 20);
    c.quadraticCurveTo(x + 2, y - 4, x - 24, y);
    c.quadraticCurveTo(x + 2, y + 4, x + 16, y + 20);
    c.stroke();
    c.fillStyle = this.colors['--pipe'];
    c.beginPath();
    c.ellipse(x + 13, y, 4, 12, 0, 0, Math.PI * 2);
    c.fill();
  }

  private robot(c: CanvasRenderingContext2D, x: number, y: number, lit: boolean) {
    c.strokeStyle = this.colors[lit ? '--bird' : '--ink-1'];
    c.fillStyle = c.strokeStyle;
    c.lineWidth = 2;
    c.strokeRect(x - 17, y - 28, 34, 22);
    c.strokeRect(x - 12, y - 1, 24, 22);
    c.beginPath();
    c.moveTo(x, y - 6); c.lineTo(x, y - 1);
    c.moveTo(x - 12, y + 4); c.lineTo(x - 24, y - 5);
    c.moveTo(x + 12, y + 4); c.lineTo(x + 24, y - 5);
    c.moveTo(x - 6, y + 21); c.lineTo(x - 6, y + 30);
    c.moveTo(x + 6, y + 21); c.lineTo(x + 6, y + 30);
    c.stroke();
    for (const side of [-1, 1]) { c.beginPath(); c.arc(x + side * 7, y - 17, 3.4, 0, Math.PI * 2); c.fill(); }
  }

  private canvas(selector: string, width: number, height: number) {
    const canvas = this.$<HTMLCanvasElement>(selector);
    return { canvas, context: prepare(canvas, width, height) };
  }
}

const signed = (reward: number) => (reward >= 0.005 ? '+' : reward <= -0.005 ? '−' : '') + String(Math.abs(Math.round(reward * 100) / 100));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** A point on a curve with two handles. */
function curve([a, b, d, e]: Point[], t: number): Point {
  const s = 1 - t;
  const at = (i: 0 | 1) => s ** 3 * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * d[i] + t ** 3 * e[i];
  return [at(0), at(1)];
}

if (!customElements.get('pong-loop')) customElements.define('pong-loop', PongLoop);
