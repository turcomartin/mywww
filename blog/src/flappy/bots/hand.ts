import type { State } from '../game.ts';

/** The simple rule: flap when the bird falls and gets close to the bottom of the gap. */
export function flap({ birdY, birdV, gapBottom }: State): boolean {
  return birdV > 1 && birdY > gapBottom - 35;
}
