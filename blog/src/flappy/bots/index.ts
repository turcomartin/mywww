import type { Player } from '../game.ts';
import { flap as hand } from './hand.ts';

export interface Racer {
  id: string;
  name: string;
  /** null = this player did not run yet. The page says so. */
  flap: Player | null;
}

// To add a bot after the race: save it next to hand.ts (swarm.ts, solo.ts),
// import its `flap` here and put it in place of null.
export const racers: Racer[] = [
  { id: 'hand', name: 'Simple rule', flap: hand },
  { id: 'swarm', name: 'Four agents', flap: null },
  { id: 'solo', name: 'One agent', flap: null },
];
