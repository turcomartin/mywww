// The game, with no drawing. The page, the score script and every player use
// this same file, so a score means the same thing everywhere.
//
// The numbers come from Daniel Shiffman's Neuroevolution Flappy Bird
// (The Coding Train, MIT, see LICENSE-coding-train.txt). The moving gaps are new.

export const WIDTH = 600;
export const HEIGHT = 400;
export const BIRD_X = 64;
export const BIRD_R = 12;
export const PIPE_W = 80;
export const GAP = 125;
/** A game stops here. A bird that gets this far has learned it. */
export const MAX_PIPES = 100;

const GRAVITY = 0.8;
const LIFT = -12;
const PIPE_SPEED = 6;
const PIPE_EVERY = 75;
/** How fast a gap can move up or down, in pixels per frame. */
export const GAP_SPEED = 4;

/** Everything a player can see. The same six numbers for all of them. */
export interface State {
  /** Height of the bird. 0 is the top. */
  birdY: number;
  /** Speed of the bird. Positive is down. */
  birdV: number;
  /** Distance from the bird to the pipe. Negative while it is inside. */
  pipeX: number;
  gapTop: number;
  gapBottom: number;
  /** Speed of the gap. Positive is down. */
  gapV: number;
}

/** A player says flap or don't flap. It keeps no memory between frames. */
export type Player = (state: State) => boolean;

export interface Pipe {
  x: number;
  /** Middle of the gap. */
  y: number;
  v: number;
  passed: boolean;
}

export interface Bird {
  y: number;
  v: number;
  alive: boolean;
  frames: number;
  pipes: number;
}

/** Random numbers that repeat for the same seed (mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The pipes of one game. Birds don't touch each other, so a flock can share it. */
export class Course {
  pipes: Pipe[] = [];
  frame = 0;
  private next: () => number;

  constructor(seed: number) {
    this.next = random(seed);
    this.addPipe();
  }

  private addPipe() {
    const y = GAP + this.next() * (HEIGHT - 2 * GAP);
    const v = (this.next() * 2 - 1) * GAP_SPEED;
    this.pipes.push({ x: WIDTH, y, v, passed: false });
  }

  step() {
    this.frame++;
    for (const pipe of this.pipes) {
      pipe.x -= PIPE_SPEED;
      pipe.y += pipe.v;
      // A gap turns around before it touches the edge.
      if (pipe.y < GAP * 0.75) { pipe.y = GAP * 0.75; pipe.v = Math.abs(pipe.v); }
      if (pipe.y > HEIGHT - GAP * 0.75) { pipe.y = HEIGHT - GAP * 0.75; pipe.v = -Math.abs(pipe.v); }
    }
    if (this.pipes[0].x < -PIPE_W) this.pipes.shift();
    if (this.frame % PIPE_EVERY === 0) this.addPipe();
  }

  /** The pipe that matters now: the first one that is not behind the bird yet. */
  nextPipe(): Pipe {
    return this.pipes.find((pipe) => pipe.x + PIPE_W > BIRD_X - BIRD_R) ?? this.pipes[this.pipes.length - 1];
  }
}

export function newBird(): Bird {
  return { y: HEIGHT / 2, v: 0, alive: true, frames: 0, pipes: 0 };
}

export function look(bird: Bird, pipe: Pipe): State {
  return {
    birdY: bird.y,
    birdV: bird.v,
    pipeX: pipe.x - BIRD_X,
    gapTop: pipe.y - GAP / 2,
    gapBottom: pipe.y + GAP / 2,
    gapV: pipe.v,
  };
}

/** Moves a bird one frame. Call it after `course.step()`, with the pipe from `nextPipe()`. */
export function moveBird(bird: Bird, flap: boolean, pipe: Pipe) {
  if (flap) bird.v += LIFT;
  bird.v += GRAVITY;
  bird.y += bird.v;
  bird.frames++;
  const inside = BIRD_X + BIRD_R > pipe.x && BIRD_X - BIRD_R < pipe.x + PIPE_W;
  const hit = inside && (bird.y - BIRD_R < pipe.y - GAP / 2 || bird.y + BIRD_R > pipe.y + GAP / 2);
  if (hit || bird.y < 0 || bird.y > HEIGHT) bird.alive = false;
}

/** Plays one full game and gives back how far the player got. */
export function play(player: Player, seed: number): { pipes: number; frames: number } {
  const course = new Course(seed);
  const bird = newBird();
  let pipe = course.nextPipe();
  while (bird.alive && bird.pipes < MAX_PIPES) {
    course.step();
    const now = course.nextPipe();
    if (now !== pipe) { bird.pipes++; pipe = now; }
    moveBird(bird, player(look(bird, pipe)), pipe);
  }
  return { pipes: bird.pipes, frames: bird.frames };
}

/** The score: pipes passed, on average, over many games. */
export function score(player: Player, seeds: number[]): { average: number; scores: number[] } {
  const scores = seeds.map((seed) => play(player, seed).pipes);
  return { average: scores.reduce((sum, n) => sum + n, 0) / scores.length, scores };
}

/** A list of seeds. A different `from` gives different games. */
export function games(count: number, from: number): number[] {
  const next = random(from);
  return Array.from({ length: count }, () => Math.floor(next() * 4294967296));
}
