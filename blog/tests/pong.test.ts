import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXPLORE_END, EXPLORE_STEPS, HOLD, Network, WARM_UP } from '../src/pong/dqn.ts';
import type { RewardName } from '../src/pong/training.ts';
import { Computer, Game, HEIGHT, PADDLE_H, PADDLE_SPEED, random } from '../src/pong/game.ts';
import { trained } from '../src/pong/trained.ts';
import { Agent, Exam, FRAMES_PER_MINUTE, REWARDS, Training, exam } from '../src/pong/training.ts';

test('the same seed gives the same practice, and another seed gives another one', () => {
  const run = (seed: number) => {
    const training = new Training(seed);
    while (training.frames < 2 * FRAMES_PER_MINUTE) training.step();
    return [...training.learner.network.weights, training.game.score.left, training.game.score.right];
  };
  assert.deepEqual(run(1), run(1));
  assert.notDeepEqual(run(1), run(2));
});

test('the paddles and the ball stay inside the picture, and no paddle is faster than it should be', () => {
  const numbers = random(9);
  const game = new Game(numbers);
  const computer = new Computer(numbers);
  const agent = new Agent(new Network(trained[2].weights));
  for (let i = 0; i < 20_000; i++) {
    const before = game.right;
    game.step(computer.move(game), agent.next(game));
    assert.ok(Math.abs(game.right - before) <= PADDLE_SPEED);
    for (const y of [game.left, game.right]) assert.ok(y >= PADDLE_H / 2 && y <= HEIGHT - PADDLE_H / 2);
    assert.ok(game.ball.y >= 0 && game.ball.y <= HEIGHT);
  }
});

test('a paddle that stands still loses, and a point goes to the right side', () => {
  const still = exam(new Network(new Float32Array(trained[2].weights.length)), 200, 4);
  assert.ok(still.won < 20, `won ${still.won}`);
  assert.equal(still.won + still.lost + still.draws, 200);
});

test('practice makes the agent better, for more than one seed', () => {
  for (const seed of [11, 12]) {
    const training = new Training(seed);
    const before = exam(training.learner.network, 200, 77);
    while (training.frames < 25 * FRAMES_PER_MINUTE) training.step();
    const after = exam(training.learner.network, 200, 77);
    assert.ok(before.won <= 10, `seed ${seed} won ${before.won} before`);
    assert.ok(after.won >= 40, `seed ${seed} won ${after.won} after`);
  }
});

test('the trained agents get better with age, as the page says', () => {
  const won = trained.map(({ weights }) => exam(new Network(weights), 300, 555).won / 300);
  assert.ok(won[0] < 0.15 && won[1] > 0.3 && won[1] < 0.7 && won[2] > 0.85, won.join(', '));
  assert.deepEqual(trained.map(({ minutes }) => minutes), [10, 15, 30]);
});

test('an exam in pieces gives the same result as one that runs at once', () => {
  const network = new Network(trained[1].weights);
  const pieces = new Exam(network, 50, 31);
  while (!pieces.play(97));
  const { won, lost, draws } = exam(network, 50, 31);
  assert.deepEqual([pieces.result.won, pieces.result.lost, pieces.result.draws], [won, lost, draws]);
});

test('the loop in the post is true: when the weights change, when an episode ends, how the random tries fall', () => {
  const training = new Training(5);
  const { learner } = training;
  let ends = 0;
  let updates = 0;
  while (learner.steps < 3000) {
    const { steps } = learner;
    const { left, right } = training.game.score;
    training.step();
    if (learner.steps === steps) continue;
    // One more change of the weights after each move, and none before the first 1,000 memories.
    if (learner.memories >= WARM_UP) updates++;
    assert.equal(learner.updates, updates);
    const { end, reward } = training.outcome;
    if (end) ends++;
    if (end === 'won') assert.ok(reward >= 1 && training.game.score.right === right + 1);
    if (end === 'lost') assert.ok(reward <= -0.8 && training.game.score.left === left + 1);
    assert.equal(training.episodes, ends);
  }
  assert.ok(ends > 10);
  assert.ok(Math.abs(learner.curiosity - (1 - (1 - EXPLORE_END) * (3000 / EXPLORE_STEPS))) < 1e-3);
  assert.equal((EXPLORE_STEPS * HOLD) / FRAMES_PER_MINUTE, 20);
});

test('each reward counts what the page says that it counts', () => {
  for (const name of Object.keys(REWARDS) as RewardName[]) {
    const training = new Training(8, name);
    const { learner } = training;
    const ends = { won: 0, lost: 0 };
    while (learner.steps < 4000) {
      const { steps } = learner;
      training.step();
      if (learner.steps === steps) continue;
      const { reward, hit, end } = training.outcome;
      const rule = REWARDS[name];
      const points = (hit ? rule.hit : 0) + (end === 'won' ? rule.win : end === 'lost' ? rule.miss : 0);
      if (end === 'won' || end === 'lost') ends[end]++;
      // What is left comes from the closeness: from nothing to all of it, and nothing after the end.
      const close = reward - points;
      assert.ok(close >= -1e-9 && close <= (end ? 0 : rule.close) + 1e-9, `${name}: ${close}`);
    }
    assert.ok(ends.lost > 0, name);
  }
});

test('an agent learns with each of the rewards', () => {
  for (const name of Object.keys(REWARDS) as RewardName[]) {
    const training = new Training(11, name);
    while (training.frames < 25 * FRAMES_PER_MINUTE) training.step();
    const { won } = exam(training.learner.network, 200, 77);
    assert.ok(won >= 40, `${name} won ${won}`);
  }
});
