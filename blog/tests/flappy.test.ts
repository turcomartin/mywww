import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { racers } from '../src/flappy/bots/index.ts';
import { FLOCK, Flock, SIZE, asPlayer } from '../src/flappy/evolution.ts';
import { BIRD_R, Course, GAP, HEIGHT, MAX_PIPES, games, look, moveBird, newBird, play, score } from '../src/flappy/game.ts';

const hand = racers.find((racer) => racer.id === 'hand')!.flap!;

test('the same seed gives the same game, and another seed gives another one', () => {
  assert.deepEqual(play(hand, 7), play(hand, 7));
  const results = games(30, 1).map((seed) => play(hand, seed).frames);
  assert.ok(new Set(results).size > 10);
});

test('a bird that never flaps falls, and a bird that always flaps flies away', () => {
  assert.equal(score(() => false, games(20, 1)).average, 0);
  assert.equal(score(() => true, games(20, 1)).average, 0);
});

test('a gap moves, and always stays inside the picture', () => {
  for (const seed of games(50, 3)) {
    const course = new Course(seed);
    const start = course.pipes[0].y;
    for (let i = 0; i < 600; i++) {
      course.step();
      for (const pipe of course.pipes) {
        assert.ok(pipe.y - GAP / 2 > 0 && pipe.y + GAP / 2 < HEIGHT);
      }
      if (i === 30) assert.notEqual(course.pipes[0].y, start);
    }
  }
});

test('a pipe stops the bird outside the gap and lets it pass inside', () => {
  const pipe = { x: 40, y: 200, v: 0, passed: false };
  const at = (y: number) => {
    const bird = { ...newBird(), y, v: -0.8 };
    moveBird(bird, false, pipe);
    return bird.alive;
  };
  assert.equal(at(200), true);
  assert.equal(at(200 - GAP / 2 + BIRD_R + 1), true);
  assert.equal(at(200 - GAP / 2 + BIRD_R - 1), false);
  assert.equal(at(200 + GAP / 2 - BIRD_R + 1), false);
});

test('a bird inside a pipe still sees that pipe, not the next one', () => {
  const course = new Course(1);
  while (course.pipes[0].x > 20) course.step();
  assert.equal(course.nextPipe(), course.pipes[0]);
  assert.ok(look(newBird(), course.nextPipe()).pipeX < 0);
});

test('a flock and a single game give the same bird the same score', () => {
  const flock = new Flock(5);
  for (let i = 0; i < 8; i++) { flock.finish(); flock.breed(); }
  const seed = 99;
  flock.course = new Course(seed);
  flock.pipe = flock.course.nextPipe();
  flock.finish();
  flock.birds.slice(0, 40).forEach((bird, i) => {
    const alone = play(asPlayer(flock.brains[i]), seed);
    if (bird.alive) assert.equal(alone.pipes, MAX_PIPES);
    else assert.deepEqual({ pipes: bird.pipes, frames: bird.frames }, alone);
  });
});

test('evolution keeps the size of the flock and of each brain', () => {
  const flock = new Flock(1);
  flock.finish();
  flock.breed();
  assert.equal(flock.generation, 2);
  assert.equal(flock.brains.length, FLOCK);
  assert.ok(flock.brains.every((brain) => brain.length === SIZE && brain.every(Number.isFinite)));
});

test('the birds learn: after 60 generations the best one beats the simple rule', () => {
  const judge = games(20, 11);
  const fresh = games(50, 12);
  const rule = score(hand, fresh).average;
  for (const seed of [1, 2, 3]) {
    const flock = new Flock(seed);
    let best = { average: -1, brain: flock.brains[0] };
    const first = score(asPlayer(best.brain), fresh).average;
    for (let i = 0; i < 60; i++) {
      flock.finish();
      const brain = flock.best();
      const { average } = score(asPlayer(brain), judge);
      if (average > best.average) best = { average, brain };
      flock.breed();
    }
    const learned = score(asPlayer(best.brain), fresh).average;
    assert.ok(learned > rule && learned > first, `seed ${seed}: ${learned} against ${rule}`);
  }
});

test('the players that did not run yet are empty, not invented', () => {
  assert.deepEqual(racers.filter((racer) => !racer.flap).map((racer) => racer.id), ['swarm', 'solo']);
});

test('the score script scores a bot and refuses one that keeps memory', () => {
  const script = new URL('../scripts/flappy-score.ts', import.meta.url).pathname;
  const run = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  const ok = run('--games', '20', '--from', '1');
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(JSON.parse(ok.stdout).average, Number(score(hand, games(20, 1)).average.toFixed(2)));

  const bot = join(mkdtempSync(join(tmpdir(), 'flappy-')), 'bot.mjs');
  writeFileSync(bot, 'let n = 0; export const flap = () => n++ % 2 === 0;');
  const bad = run(bot, '--games', '5');
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /two answers/);
});
