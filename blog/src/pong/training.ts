// The agent on the right learns against the computer on the left.
import { HOLD, INPUTS, Learner, look } from './dqn.ts';
import type { Network } from './dqn.ts';
import { Computer, Game, HEIGHT, PADDLE_SPEED, random } from './game.ts';

export const FRAMES_PER_MINUTE = 3600;

/** What the agent gets: this is all that anybody tells it about Pong. */
export interface Reward {
  /** For each ball that it sends back, each point that it wins and each ball that it misses. */
  hit: number; win: number; miss: number;
  /** After each move: all of it when the paddle is at the height of the ball, and none when it is as far as it can be. */
  close: number;
}
export const REWARDS = {
  points: { hit: 0.2, win: 1, miss: -1, close: 0 },
  close: { hit: 0, win: 0, miss: 0, close: 0.1 },
  goals: { hit: 0, win: 0, miss: -1, close: 0 },
  both: { hit: 0, win: 0, miss: -1, close: 0.1 },
} satisfies Record<string, Reward>;
export type RewardName = keyof typeof REWARDS;

/** What came back after one move of the agent. */
export interface Outcome { reward: number; hit: boolean; end: 'won' | 'lost' | 'time' | null }

export class Training {
  readonly game: Game;
  readonly learner: Learner;
  frames = 0;
  /** The last balls that came to the agent: true if it sent the ball back. */
  readonly last: boolean[] = [];
  private computer: Computer;
  /** An episode is one ball: it ends with a point, or after a minute without one. */
  episodes = 0;
  /** What the last finished move brought. */
  outcome: Outcome = { reward: 0, hit: false, end: null };
  /** What the agent sees now, and the move that it picked for it: 0 up, 1 stay, 2 down. */
  readonly before = new Float32Array(INPUTS);
  private after = new Float32Array(INPUTS);
  move = 1;
  private held = 0;
  private reward = 0;
  private hit = false;
  readonly rule: Reward;

  constructor(seed: number, reward: RewardName = 'points') {
    const numbers = random(seed);
    this.rule = REWARDS[reward];
    this.game = new Game(numbers);
    this.computer = new Computer(numbers);
    this.learner = new Learner(numbers);
    this.pick();
  }

  get minutes() { return this.frames / FRAMES_PER_MINUTE; }

  private pick() {
    look(this.game, this.before);
    this.move = this.learner.choose(this.before);
    this.held = 0;
    this.reward = 0;
    this.hit = false;
  }

  /** One frame of the game. The agent learns while it plays. */
  step() {
    const { rule } = this;
    const event = this.game.step(this.computer.move(this.game), (this.move - 1) * PADDLE_SPEED);
    this.frames++;
    this.held++;
    if (event.hit === 'right') { this.reward += rule.hit; this.hit = true; }
    if (event.point) this.reward += event.point === 'right' ? rule.win : rule.miss;
    if (event.hit === 'right' || event.point === 'left') {
      this.last.push(event.hit === 'right');
      if (this.last.length > 50) this.last.shift();
    }
    const end = event.point !== null || event.draw;
    if (end || this.held === HOLD) {
      // After a point the next ball is already in the middle, so an ended move has no distance to measure.
      if (rule.close && !end) this.reward += rule.close * (1 - Math.abs(this.game.ball.y - this.game.right) / HEIGHT);
      look(this.game, this.after);
      this.outcome = { reward: this.reward, hit: this.hit, end: event.point === 'right' ? 'won' : event.point ? 'lost' : event.draw ? 'time' : null };
      if (end) this.episodes++;
      this.learner.remember(this.before, this.move, this.reward, this.after, end);
      this.pick();
    }
  }
}

/** A player for the right paddle that only uses what the network knows now. No random moves. */
export class Agent {
  private input = new Float32Array(INPUTS);
  private held = 0;
  private move = 1;
  private network: Network;
  constructor(network: Network) { this.network = network; }

  next(game: Game): number {
    if (this.held === 0) {
      look(game, this.input);
      this.move = this.network.best(this.input);
    }
    this.held = (this.held + 1) % HOLD;
    return (this.move - 1) * PADDLE_SPEED;
  }
}

export interface Result { won: number; lost: number; draws: number; back: number; came: number }

/** New balls against the computer, without random moves and without learning. It can run in pieces. */
export class Exam {
  readonly result: Result = { won: 0, lost: 0, draws: 0, back: 0, came: 0 };
  private balls: number;
  private game: Game;
  private left: (game: Game) => number;
  private agent: Agent;

  constructor(network: Network, balls: number, seed: number, left?: (game: Game) => number) {
    const numbers = random(seed);
    this.balls = balls;
    this.game = new Game(numbers);
    const computer = new Computer(numbers);
    this.left = left ?? ((game) => computer.move(game));
    this.agent = new Agent(network);
  }

  /** Plays this many frames, or less if the exam ends. Returns true at the end. */
  play(frames: number): boolean {
    const { result, game } = this;
    for (let i = 0; i < frames; i++) {
      if (result.won + result.lost + result.draws >= this.balls) return true;
      const event = game.step(this.left(game), this.agent.next(game));
      if (event.hit === 'right') { result.back++; result.came++; }
      if (event.point === 'left') { result.lost++; result.came++; }
      if (event.point === 'right') result.won++;
      if (event.draw) result.draws++;
    }
    return result.won + result.lost + result.draws >= this.balls;
  }
}

export function exam(network: Network, balls: number, seed: number, left?: (game: Game) => number): Result {
  const all = new Exam(network, balls, seed, left);
  while (!all.play(10_000));
  return all.result;
}
