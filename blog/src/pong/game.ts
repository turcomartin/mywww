// Pong, made simple: one ball, two paddles, the same speed on every device.
// The page, the training script and the tests all use this file.
export const WIDTH = 480;
export const HEIGHT = 320;
export const PADDLE_W = 10;
export const PADDLE_H = 60;
/** From the edge of the picture to the front of a paddle. */
export const FRONT = 26;
export const BALL_R = 7;
/** Pixels in one frame. There are 60 frames in a second. */
export const PADDLE_SPEED = 5;
export const COMPUTER_SPEED = 3.4;
const START_SPEED = 4.5;
const TOP_SPEED = 9;
const MAX_ANGLE = 0.9;
/** A ball that nobody misses for this long doesn't count: one minute. */
export const MAX_FRAMES = 3600;

/** Up, stay or down. */
export type Move = -1 | 0 | 1;
export type Side = 'left' | 'right';
export type Random = () => number;

/** Random numbers that are the same every time for the same seed (mulberry32). */
export function random(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const inside = (y: number) => Math.max(PADDLE_H / 2, Math.min(HEIGHT - PADDLE_H / 2, y));

/** What happened in one frame. */
export interface Event { hit: Side | null; point: Side | null; draw: boolean }

export class Game {
  ball = { x: 0, y: 0, vx: 0, vy: 0 };
  /** The middle of each paddle. */
  left = HEIGHT / 2;
  right = HEIGHT / 2;
  score = { left: 0, right: 0 };
  /** Frames since the ball started. */
  frames = 0;
  private speed = START_SPEED;
  private random: Random;

  constructor(random: Random) { this.random = random; this.serve(); }

  /** The ball starts in the middle and goes to one of the two sides. */
  serve() {
    const angle = (this.random() * 2 - 1) * 0.7;
    const to = this.random() < 0.5 ? -1 : 1;
    this.speed = START_SPEED;
    this.frames = 0;
    this.ball = {
      x: WIDTH / 2, y: HEIGHT * (0.25 + this.random() * 0.5),
      vx: to * Math.cos(angle) * this.speed, vy: Math.sin(angle) * this.speed,
    };
  }

  /** Moves everything by one frame. `left` and `right` are how many pixels each paddle moves. */
  step(left: number, right: number): Event {
    this.left = inside(this.left + left);
    this.right = inside(this.right + right);
    const { ball } = this;
    const before = ball.x;
    ball.x += ball.vx;
    ball.y += ball.vy;
    if (ball.y < BALL_R) { ball.y = 2 * BALL_R - ball.y; ball.vy = Math.abs(ball.vy); }
    if (ball.y > HEIGHT - BALL_R) { ball.y = 2 * (HEIGHT - BALL_R) - ball.y; ball.vy = -Math.abs(ball.vy); }

    let hit: Side | null = null;
    const l = FRONT + BALL_R;
    const r = WIDTH - FRONT - BALL_R;
    if (ball.vx < 0 && before >= l && ball.x < l) hit = this.bounce(this.left, l, 1) ? 'left' : null;
    else if (ball.vx > 0 && before <= r && ball.x > r) hit = this.bounce(this.right, r, -1) ? 'right' : null;

    let point: Side | null = null;
    if (ball.x < -BALL_R) point = 'right';
    else if (ball.x > WIDTH + BALL_R) point = 'left';
    if (point) this.score[point]++;
    const draw = !point && ++this.frames >= MAX_FRAMES;
    if (point || draw) this.serve();
    return { hit, point, draw };
  }

  /** The middle of the paddle sends the ball straight back, and the ends send it away at an angle. */
  private bounce(paddle: number, x: number, direction: 1 | -1): boolean {
    const reach = PADDLE_H / 2 + BALL_R;
    const offset = (this.ball.y - paddle) / reach;
    if (Math.abs(offset) > 1) return false;
    this.speed = Math.min(TOP_SPEED, this.speed * 1.06);
    const angle = offset * MAX_ANGLE;
    this.ball.x = x;
    this.ball.vx = direction * Math.cos(angle) * this.speed;
    this.ball.vy = Math.sin(angle) * this.speed;
    return true;
  }
}

/**
 * The computer: a rule that a person wrote, and it never learns. It follows the ball,
 * a bit slower than the other paddle, and it hits with a new part of its paddle each time.
 */
export class Computer {
  private aim = 0;
  private coming = false;
  private random: Random;
  constructor(random: Random) { this.random = random; }

  move(game: Game): number {
    const coming = game.ball.vx < 0;
    if (coming && !this.coming) this.aim = (this.random() * 2 - 1) * PADDLE_H * 0.45;
    this.coming = coming;
    const target = coming ? game.ball.y + this.aim : HEIGHT / 2;
    return Math.max(-COMPUTER_SPEED, Math.min(COMPUTER_SPEED, target - game.left));
  }
}
