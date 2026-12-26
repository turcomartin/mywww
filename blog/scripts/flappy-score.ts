// Scores a bot: pipes passed, on average, over many games.
//
//   node blog/scripts/flappy-score.ts                       the simple rule, 200 new games
//   node blog/scripts/flappy-score.ts path/to/bot.ts        your bot (it exports `flap`)
//   node blog/scripts/flappy-score.ts bot.ts --games 1000 --from 42
//
// Without --from the games are new every time. Use the same --from to give
// two bots the same games.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { MAX_PIPES, games, score } from '../src/flappy/game.ts';
import type { Player } from '../src/flappy/game.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { games: { type: 'string', default: '200' }, from: { type: 'string' } },
});
const file = positionals[0] ?? new URL('../src/flappy/bots/hand.ts', import.meta.url).pathname;
const count = Number(values.games);
const from = values.from === undefined ? Math.floor(Math.random() * 1e9) : Number(values.from);
if (!Number.isInteger(count) || count < 1 || !Number.isInteger(from)) {
  console.error('--games and --from must be whole numbers.');
  process.exit(1);
}

const { flap } = (await import(pathToFileURL(resolve(file)).href)) as { flap?: Player };
if (typeof flap !== 'function') {
  console.error(`${file} has to export a function called flap.`);
  process.exit(1);
}

// The rule of the race: no memory and no dice. The same state gives the same answer.
const fair: Player = (state) => {
  const answer = flap(Object.freeze({ ...state }));
  if (flap(Object.freeze({ ...state })) !== answer) {
    console.error('This bot gave two answers for the same state. It keeps memory or rolls dice, so it has no score.');
    process.exit(1);
  }
  return answer;
};

const { average, scores } = score(fair, games(count, from));
const sorted = [...scores].sort((a, b) => a - b);
console.log(JSON.stringify({
  bot: file,
  games: count,
  from,
  average: Number(average.toFixed(2)),
  middle: sorted[Math.floor(count / 2)],
  worst: sorted[0],
  best: sorted[count - 1],
  passedAll: scores.filter((n) => n === MAX_PIPES).length,
}, null, 2));
