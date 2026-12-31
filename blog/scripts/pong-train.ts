// Trains the agents that readers can play against at once, with the same code that runs on the page.
//
//   node blog/scripts/pong-train.ts --seeds 3 --minutes 30 --out blog/src/pong/trained.ts
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { Network } from '../src/pong/dqn.ts';
import { FRAMES_PER_MINUTE, Training, exam } from '../src/pong/training.ts';

const { values } = parseArgs({
  options: {
    seeds: { type: 'string', default: '3' },
    minutes: { type: 'string', default: '30' },
    /** The younger agents to keep from the same practice. */
    young: { type: 'string', default: '10,15' },
    out: { type: 'string' },
  },
});
const seeds = Number(values.seeds);

let best = { won: -1, seed: 0, minute: 0, weights: new Map<number, Float32Array<ArrayBuffer>>() };
for (let seed = 1; seed <= seeds; seed++) {
  const training = new Training(seed);
  const weights = new Map<number, Float32Array<ArrayBuffer>>();
  for (let minute = 5; minute <= Number(values.minutes); minute += 5) {
    while (training.frames < minute * FRAMES_PER_MINUTE) training.step();
    weights.set(minute, training.learner.network.weights.slice());
    // These balls choose the agent to keep.
    const { won } = exam(training.learner.network, 200, 2027);
    if (won > best.won) best = { won, seed, minute, weights };
  }
}

// And these other balls give the numbers to publish.
const kept = [...values.young.split(',').map(Number), best.minute].map((minutes) => {
  const weights = best.weights.get(minutes)!;
  const { won, back, came } = exam(new Network(weights), 1000, 31_337);
  console.log(`Seed ${best.seed}, minute ${minutes}. Of 1000 other balls it won ${won}. It sent back ${back} of ${came}.`);
  return `  // It won ${won} of 1000 new balls against the computer.
  { minutes: ${minutes}, weights: numbers('${Buffer.from(weights.buffer).toString('base64')}') },`;
});
if (values.out) {
  writeFileSync(values.out, `// Made by scripts/pong-train.ts: the best of ${seeds} practices, and the same agent when it was younger.
const numbers = (code: string) => new Float32Array(Uint8Array.from(atob(code), (letter) => letter.charCodeAt(0)).buffer);

export const trained = [
${kept.join('\n')}
];
`);
}
