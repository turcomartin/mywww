// Runs the blind evolution without pictures and saves the best bird.
//
//   node blog/scripts/flappy-evolve.ts --generations 300 --seed 1 --out bird.json
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { Flock, asPlayer } from '../src/flappy/evolution.ts';
import { games, score } from '../src/flappy/game.ts';

const { values } = parseArgs({
  options: {
    generations: { type: 'string', default: '100' },
    seed: { type: 'string', default: '1' },
    out: { type: 'string' },
  },
});
const generations = Number(values.generations);
const seed = Number(values.seed);

// These games choose the bird to keep. Score it on other games before you publish a number.
const judge = games(20, 2027);
const flock = new Flock(seed);
const started = performance.now();
let best = { generation: 0, average: -1, brain: flock.brains[0] };

for (let i = 1; i <= generations; i++) {
  flock.finish();
  const brain = flock.best();
  const { average } = score(asPlayer(brain), judge);
  if (average > best.average) best = { generation: i, average, brain };
  if (i <= 5 || i % 10 === 0) console.log(`generation ${i}: ${average.toFixed(1)} pipes, best so far ${best.average.toFixed(1)}`);
  flock.breed();
}

const fresh = score(asPlayer(best.brain), games(200, seed + 1_000_000)).average;
const seconds = (performance.now() - started) / 1000;
console.log(`Best bird: generation ${best.generation}, ${fresh.toFixed(1)} pipes on 200 other games. It took ${seconds.toFixed(1)} s.`);
if (values.out) {
  writeFileSync(values.out, JSON.stringify({ seed, generation: best.generation, average: fresh, brain: [...best.brain] }));
}
