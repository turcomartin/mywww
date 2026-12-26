// Blind evolution: a flock of small neural networks, a score, and chance.
//
// It follows Daniel Shiffman's Neuroevolution Flappy Bird (The Coding Train,
// MIT, see LICENSE-coding-train.txt): how a parent is picked and how a weight
// mutates. Mixing two parents comes from the idea in his book, The Nature of
// Code. The code here is new.
import { Course, HEIGHT, MAX_PIPES, WIDTH, look, moveBird, newBird, random } from './game.ts';
import type { Bird, Pipe, Player, State } from './game.ts';

export const INPUTS = 6;
export const HIDDEN = 8;
export const FLOCK = 200;
const MUTATION = 0.1;
/** Weights of one brain: 6 inputs to 8 hidden to 2 answers, with a bias for each. */
export const SIZE = (INPUTS + 1) * HIDDEN + (HIDDEN + 1) * 2;

export type Brain = Float32Array;

/** Where the numbers of a new bird come from. */
export interface Birth {
  mother: Brain;
  father: Brain;
  /** For each number: 1 if it is the mother's, 0 if it is the father's. */
  fromMother: Uint8Array;
  /** For each number: 1 if chance changed it after that. */
  changed: Uint8Array;
}

/** Asks a brain what to do. */
export function think(brain: Brain, s: State): boolean {
  // All six numbers go to roughly 0..1, so no input shouts louder than the rest.
  const a = s.birdY / HEIGHT;
  const b = s.birdV / 20 + 0.5;
  const c = s.pipeX / WIDTH;
  const d = s.gapTop / HEIGHT;
  const e = s.gapBottom / HEIGHT;
  const f = s.gapV / 8 + 0.5;
  let yes = brain[SIZE - 1];
  let no = brain[SIZE - 2];
  let i = 0;
  let o = (INPUTS + 1) * HIDDEN;
  for (let h = 0; h < HIDDEN; h++) {
    const sum = brain[i] * a + brain[i + 1] * b + brain[i + 2] * c + brain[i + 3] * d
      + brain[i + 4] * e + brain[i + 5] * f + brain[i + 6];
    i += INPUTS + 1;
    const hidden = 1 / (1 + Math.exp(-sum));
    no += hidden * brain[o];
    yes += hidden * brain[o + 1];
    o += 2;
  }
  return yes > no;
}

export const asPlayer = (brain: Brain): Player => (state) => think(brain, state);

/** 200 birds that play the same pipes together, and then have children. */
export class Flock {
  generation = 1;
  brains: Brain[];
  /** One for each brain. Empty in generation 1, because those birds have no parents. */
  births: Birth[] = [];
  birds: Bird[] = [];
  course!: Course;
  pipe!: Pipe;
  alive = FLOCK;
  pipes = 0;
  private next: () => number;

  constructor(seed: number) {
    this.next = random(seed);
    this.brains = Array.from({ length: FLOCK }, () => Float32Array.from({ length: SIZE }, () => this.next() * 2 - 1));
    this.start();
  }

  private start() {
    this.course = new Course(Math.floor(this.next() * 4294967296));
    this.pipe = this.course.nextPipe();
    this.birds = this.brains.map(newBird);
    this.alive = FLOCK;
    this.pipes = 0;
  }

  get done() { return this.alive === 0 || this.pipes >= MAX_PIPES; }

  /** One frame of the game for every bird that is still alive. */
  step() {
    this.course.step();
    const now = this.course.nextPipe();
    const passed = now !== this.pipe;
    if (passed) { this.pipe = now; this.pipes++; }
    this.alive = 0;
    this.birds.forEach((bird, i) => {
      if (!bird.alive) return;
      if (passed) bird.pipes++;
      moveBird(bird, think(this.brains[i], look(bird, this.pipe)), this.pipe);
      if (bird.alive) this.alive++;
    });
  }

  /** The place in the flock of the bird that stayed alive the longest. */
  bestIndex(): number {
    let best = 0;
    this.birds.forEach((bird, i) => { if (bird.frames > this.birds[best].frames) best = i; });
    return best;
  }

  /** The brain that stayed alive the longest in this generation. */
  best(): Brain { return this.brains[this.bestIndex()]; }

  /** The birds that lived longer get more children. Nobody tells them why. */
  breed() {
    // The square makes a good bird count for a lot more than an average one.
    const chances = this.birds.map((bird) => bird.frames ** 2);
    const total = chances.reduce((sum, n) => sum + n, 0);
    const pick = () => {
      let r = this.next() * total;
      let i = 0;
      while (i < FLOCK - 1 && (r -= chances[i]) > 0) i++;
      return this.brains[i];
    };
    const births: Birth[] = [];
    this.brains = Array.from({ length: FLOCK }, () => {
      const mother = pick();
      const father = pick();
      const birth = { mother, father, fromMother: new Uint8Array(SIZE), changed: new Uint8Array(SIZE) };
      births.push(birth);
      return mother.map((weight, i) => {
        if (this.next() < 0.5) birth.fromMother[i] = 1;
        const gene = birth.fromMother[i] ? weight : father[i];
        if (this.next() >= MUTATION) return gene;
        birth.changed[i] = 1;
        return gene + this.gauss() * 0.5;
      });
    });
    this.births = births;
    this.generation++;
    this.start();
  }

  /** Plays a whole generation at once, with no pictures. */
  finish() { while (!this.done) this.step(); }

  private gauss() {
    return Math.sqrt(-2 * Math.log(1 - this.next())) * Math.cos(2 * Math.PI * this.next());
  }
}
