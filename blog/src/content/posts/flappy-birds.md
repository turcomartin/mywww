---
title: Can birds that know nothing learn to play Flappy Bird?
description: Watch 200 birds learn the game on your own screen, one generation at a time.
date: 2026-12-26
draft: true
---

You start with 200 birds. None of them knows how to play, and nobody tells them. Tap **Start** and watch what happens.

<flappy-birds>
<p>This game needs JavaScript. Without it, you can still read the rest.</p>
</flappy-birds>

In a hurry? Tap **Skip 10 generations** a few times, then open **Race** to see your best bird against a rule with one line of code.

## How do they learn?

Each bird has a tiny neural network that looks at six numbers: its height, its speed, the distance to the next pipe, the top and the bottom of the gap, and how fast the gap moves. The network answers one question: flap or not?

1. **Score:** a bird that stays alive longer gets more points.
2. **Selection:** birds with more points get more chances to be parents.
3. **Crossover:** each child takes every number of its network from one parent or the other.
4. **Mutation:** one number in ten changes a little, at random.
5. **Next generation:** 200 children replace the 200 old birds, and they start again.

Nobody explains the game to them. The score only says who lasted longer. This is a genetic algorithm.

## Why do they sometimes get worse?

Because the changes are blind. Most of them don't help, and a good bird is not copied as it is. Look at the line under the game: it goes up, but it also falls. The game keeps the best bird so far for the race.

## Would a swarm of AI agents do better?

An agent can read the code, see why a bird crashed and change something on purpose. That should need far fewer tries, but each try costs much more.

This race has not been run yet, so two places in **Race** are empty. When there are results, their birds will fly here on the same pipes as yours.

## Where does the idea come from?

From [Daniel Shiffman of The Coding Train](https://thecodingtrain.com/challenges/100-neuroevolution-flappy-bird), who taught a flock of birds to play this way. The size of the game and the learning recipe follow his example. The gaps that move are new here.
