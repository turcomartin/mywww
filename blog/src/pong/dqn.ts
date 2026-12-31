// A Deep Q-Network, small enough to learn in a browser tab. No libraries.
// The network looks at the game and gives one number for each move: how good it expects it to be.
import { HEIGHT, PADDLE_H, WIDTH } from './game.ts';
import type { Game, Random } from './game.ts';

export const INPUTS = 6;
export const HIDDEN = 32;
/** Up, stay, down. */
export const MOVES = 3;
/** The agent picks a move, and keeps it for this many frames. */
export const HOLD = 3;

export const GAMMA = 0.98;
const RATE = 0.0005;
export const BATCH = 32;
export const MEMORY = 40_000;
/** It only collects moves until it has this many, and then it learns after every move. */
export const WARM_UP = 1_000;
const COPY_EVERY = 1_000;
export const EXPLORE_STEPS = 24_000;
export const EXPLORE_END = 0.05;

/** The six numbers that the agent sees. It never sees the picture. */
export function look(game: Game, into: Float32Array, at = 0) {
  const { ball } = game;
  into[at] = (ball.x / WIDTH) * 2 - 1;
  into[at + 1] = (ball.y / HEIGHT) * 2 - 1;
  into[at + 2] = ball.vx / 9;
  into[at + 3] = ball.vy / 9;
  into[at + 4] = ((game.right - HEIGHT / 2) / (HEIGHT - PADDLE_H)) * 2;
  into[at + 5] = ((game.left - HEIGHT / 2) / (HEIGHT - PADDLE_H)) * 2;
}

const SIZES = [INPUTS, HIDDEN, HIDDEN, MOVES];
export const WEIGHTS = SIZES.slice(1).reduce((sum, size, i) => sum + size * (SIZES[i] + 1), 0);

export class Network {
  weights: Float32Array;
  /** What each layer says, for the last thing it looked at. */
  readonly layers = SIZES.map((size) => new Float32Array(size));
  /** Which neurons of each layer said something. The others are 0, so nobody has to multiply with them. */
  readonly awake = SIZES.map((size) => new Uint8Array(size));
  readonly awakeCount = SIZES.map(() => 0);

  constructor(weights = new Float32Array(WEIGHTS)) { this.weights = weights; }

  static fresh(random: Random): Network {
    const network = new Network();
    let w = 0;
    for (let l = 1; l < SIZES.length; l++) {
      const limit = Math.sqrt(6 / SIZES[l - 1]) * (l === SIZES.length - 1 ? 0.1 : 1);
      for (let to = 0; to < SIZES[l]; to++) {
        for (let from = 0; from < SIZES[l - 1]; from++) network.weights[w++] = (random() * 2 - 1) * limit;
        w++; // the bias starts at 0
      }
    }
    return network;
  }

  forward(input: Float32Array, at = 0): Float32Array {
    const { layers, weights, awake, awakeCount } = this;
    for (let i = 0; i < INPUTS; i++) {
      layers[0][i] = input[at + i];
      awake[0][i] = i;
    }
    awakeCount[0] = INPUTS;
    let w = 0;
    for (let l = 1; l < layers.length; l++) {
      const from = layers[l - 1];
      const to = layers[l];
      const last = l === layers.length - 1;
      const width = from.length;
      const heard = awake[l - 1];
      const hears = awakeCount[l - 1];
      const speaks = awake[l];
      let count = 0;
      for (let j = 0; j < to.length; j++) {
        let sum = 0;
        for (let k = 0; k < hears; k++) sum += weights[w + heard[k]] * from[heard[k]];
        w += width;
        sum += weights[w++];
        if (last || sum > 0) {
          to[j] = sum;
          speaks[count++] = j;
        } else {
          to[j] = 0;
        }
      }
      awakeCount[l] = count;
    }
    return layers[layers.length - 1];
  }

  /** The move that it expects to be the best one: 0 up, 1 stay, 2 down. */
  best(input: Float32Array): number {
    const q = this.forward(input);
    return q[0] > q[1] ? (q[0] > q[2] ? 0 : 2) : q[1] >= q[2] ? 1 : 2;
  }
}

/** The network that learns, with everything it remembers. */
export class Learner {
  readonly network: Network;
  private target: Network;
  private random: Random;
  /** How many moves it has made. */
  steps = 0;

  private seen = new Float32Array(MEMORY * INPUTS);
  private next = new Float32Array(MEMORY * INPUTS);
  private moves = new Uint8Array(MEMORY);
  private rewards = new Float32Array(MEMORY);
  private ends = new Uint8Array(MEMORY);
  private count = 0;
  /** True if the last move was a random try. */
  tried = false;

  private gradient = new Float32Array(WEIGHTS);
  private mean = new Float32Array(WEIGHTS);
  private spread = new Float32Array(WEIGHTS);
  /** How many times the weights changed. */
  updates = 0;
  private deltas = SIZES.map((size) => new Float32Array(size));

  constructor(random: Random) {
    this.random = random;
    this.network = Network.fresh(random);
    this.target = new Network(this.network.weights.slice());
  }

  /** How often it tries a random move: always at first, then less and less. */
  get curiosity(): number { return Math.max(EXPLORE_END, 1 - (this.steps / EXPLORE_STEPS) * (1 - EXPLORE_END)); }

  /** How many moves it remembers now. */
  get memories(): number { return Math.min(this.count, MEMORY); }

  choose(input: Float32Array): number {
    this.tried = this.random() < this.curiosity;
    return this.tried ? Math.floor(this.random() * MOVES) : this.network.best(input);
  }

  /** Remembers what happened after one move, and learns a little from 32 old memories. */
  remember(before: Float32Array, move: number, reward: number, after: Float32Array, end: boolean) {
    const m = this.count++ % MEMORY;
    this.seen.set(before, m * INPUTS);
    this.next.set(after, m * INPUTS);
    this.moves[m] = move;
    this.rewards[m] = reward;
    this.ends[m] = end ? 1 : 0;
    this.steps++;
    if (this.count >= WARM_UP) this.learn();
  }

  private learn() {
    const { network, target, gradient, deltas } = this;
    const have = Math.min(this.count, MEMORY);
    gradient.fill(0);
    for (let b = 0; b < BATCH; b++) {
      const m = Math.floor(this.random() * have);
      let goal = this.rewards[m];
      if (!this.ends[m]) {
        const q = target.forward(this.next, m * INPUTS);
        goal += GAMMA * Math.max(q[0], q[1], q[2]);
      }
      const move = this.moves[m];
      const error = network.forward(this.seen, m * INPUTS)[move] - goal;
      // Backwards through the layers, only for the move it made.
      const out = deltas[SIZES.length - 1];
      out.fill(0);
      out[move] = Math.max(-1, Math.min(1, error)) / BATCH;
      let end = WEIGHTS;
      for (let l = SIZES.length - 1; l > 0; l--) {
        const width = SIZES[l - 1];
        const start = end - SIZES[l] * (width + 1);
        const from = network.layers[l - 1];
        const back = deltas[l - 1];
        const { weights } = network;
        const heard = network.awake[l - 1];
        const hears = network.awakeCount[l - 1];
        const deeper = l > 1;
        back.fill(0);
        for (let j = 0; j < SIZES[l]; j++) {
          const d = deltas[l][j];
          if (d === 0) continue;
          const row = start + j * (width + 1);
          for (let k = 0; k < hears; k++) {
            const i = heard[k];
            gradient[row + i] += d * from[i];
            if (deeper) back[i] += d * weights[row + i];
          }
          gradient[row + width] += d;
        }
        end = start;
      }
    }
    // Adam
    this.updates++;
    const a = 1 - 0.9 ** this.updates;
    const c = 1 - 0.999 ** this.updates;
    const { mean, spread } = this;
    const { weights } = network;
    for (let i = 0; i < WEIGHTS; i++) {
      const g = gradient[i];
      mean[i] += 0.1 * (g - mean[i]);
      spread[i] += 0.001 * (g * g - spread[i]);
      weights[i] -= (RATE * (mean[i] / a)) / (Math.sqrt(spread[i] / c) + 1e-8);
    }
    if (this.updates % COPY_EVERY === 0) target.weights.set(weights);
  }
}
