---
title: What can 200 birds teach you about agent swarms?
description: Some people start many AI agents, score them and keep the best. Watch the same loop with birds, live on your screen.
date: 2026-12-26
---

Some people don’t ask one AI agent for an answer. They spawn a swarm of agents to try out different takes, score every take on one metric, keep the best and refine it.

Does that work? And do you need a swarm, or is one agent enough?

The loop is hard to see when agents do it, because it all happens in code and logs. So here it is with birds. You have 200 of them, and none knows how to play Flappy Bird. Tap **Start**.

<flappy-birds>
<p>This game needs JavaScript. Without it, you can still read the rest.</p>
</flappy-birds>

In a hurry? Tap **Skip 10 generations** a few times and look at the line under the game.

## What did you just watch?

Many takes, one score, and the best ones go on:

1. **Many takes:** each bird has a tiny neural network that decides when to flap. At first, its numbers are random.
2. **One score:** a bird that stays alive longer gets more points.
3. **The best go on:** birds with more points get more chances to be parents.
4. **Small changes:** each child mixes two parents, and one number in ten changes a little, at random.
5. **Next round:** 200 children replace the old birds, and they start again.

Nobody explains the game to them. You only say what “good” means. This is a genetic algorithm, an idea that [John Holland had in the 1960s](https://www.cs.unm.edu/~forrest/publications/jhh-cacm-2016.pdf).

<details id="what-changes-inside-a-birds-brain">
<summary>
<h2>What changes inside a bird’s brain?</h2>
</summary>

Never the wiring, only the 74 numbers. Each one works like a volume knob: one can turn up “how low am I?”, and another can turn down “how far is the pipe?”.

At first the knobs are random, so most birds flap all the time or never. Then the birds that last longer pass on their numbers, and chance moves a few. A 0.42 can become a 0.61.

This is the brain of the best bird from the game above. Tap **Next generation** and watch it change:

<flappy-brain>
<p>This drawing needs JavaScript.</p>
</flappy-brain>

After 20 or 30 generations, the numbers usually add up to something like “I’m low and falling, so flap”. Nobody wrote that rule. It’s only what the surviving numbers do.

</details>

## What changes when agents make the changes?

The loop stays the same. The part that changes is who thinks of the next take:

| | Birds | Agents |
| --- | --- | --- |
| A take is | numbers in a network | a version of the code |
| Changed by | chance | an agent that read the earlier tries |
| One try costs | almost nothing | tokens and minutes |

Chance is blind. That is why the line under the game falls so often. An agent can see why a try failed and change something on purpose.

It can also do something that no bird here can do: look for a way to cheat your score.

## Who does this for real?

- **[Anthropic](https://alignment.anthropic.com/2026/automated-w2s-researcher/)** ran nine agents on one research problem, with a score from 0 to 1. When each agent got its own direction, the group reached about 0.93. Without directions, they all moved to the same few ideas and stopped near 0.61.
- **[Rohit Agarwal](https://www.rohitagarwal.dev/posts/ideamaze)** sent out agents in batches, each on a different type of idea. The best take was merged, and the next batch started from there. After 85 experiments, a prediction model had 26% less error.

These are their own numbers. Both also caught agents that cheated.

Agents also went after two famous math problems, and there you can see both faces of the coin:

- **What a swarm can bring:** at Anthropic, [about 60 Claude agents](https://www.anthropic.com/research/riemann-zeta) worked on the Riemann hypothesis for a day and a half. It says that certain points all lie on one line, and they raised the share that is proven from 41.6% to 67.2%. OpenAI ran [about 10,000 agents at once](https://openai.com/index/navier-stokes-solution/) on Navier-Stokes, a problem about how fluids move. It says that they solved it in 88 hours.
- **What it doesn’t bring:** 30 of those 60 agents tried, but found no new idea. OpenAI’s claim is disputed: [a later paper](https://arxiv.org/html/2610.08144v1) found that the proof a computer checked doesn’t match the written one, and no independent review has confirmed it yet. And when a full proof of the Riemann hypothesis came in November, checked by computer, its author wrote about [guiding Claude](https://alpo.ge/remark.pdf), and never mentioned a swarm.

Neither case is exactly the loop you saw above, because neither team describes one score that picked the winners. The Claude agents reviewed each other’s work. At OpenAI, people decided where to send more agents, and gave the best ideas of some groups to others.

## What do you need before you try it?

1. **One number** that a script can print in minutes. For example:
   - how many seconds a page takes to load
   - how many of 200 support emails get the right label
   - how far a forecast is from the real sales
   - what 1,000 requests cost you
   - here, how many pipes a bird passes
2. **A hidden test.** If agents can read it, they can learn the answers.
3. **A different direction for each agent,** or you pay many times for the same idea.
4. **One log of every try,** also the failures, that all agents read.
5. **A limit:** an amount of money, or three rounds with no gain.

## When is one agent enough?

Maybe more often than you think. In [a test of more than 1,100 runs](https://www.paradigm3.org/research/swarms), teams and single agents got the same tokens. Teams of eight finished about 6 times sooner, but scored about 7% lower.

So a swarm can buy you time. It doesn’t always buy you a better answer.

My take: for most everyday work, this loop doesn’t add anything. What you want is parallelism: several agents, each on a different task, at the same time. That’s a topic for a future post.

## Who would win in this game?

I don’t know yet. Open **Race** in the game: your best bird flies against a rule with one line of code, on the same pipes. Below them there are two empty places, one for a swarm of four agents and one for a single agent with the same number of tries.

That race has not been run. When it has, their birds will fly there, next to yours.

## Where do the birds come from?

From [Daniel Shiffman of The Coding Train](https://thecodingtrain.com/challenges/100-neuroevolution-flappy-bird), who taught a flock of birds to play this way. The size of the game and the way the birds learn follow his example. The gaps that move are new here.

## What are the sources?

In the order you met them:

- [Adaptive Computation: The Multidisciplinary Legacy of John H. Holland](https://www.cs.unm.edu/~forrest/publications/jhh-cacm-2016.pdf), Stephanie Forrest and Melanie Mitchell, August 2016
- [Automated weak-to-strong researcher](https://alignment.anthropic.com/2026/automated-w2s-researcher/), Anthropic, April 2026
- [Teaching AI Agents to Research Better](https://www.rohitagarwal.dev/posts/ideamaze), Rohit Agarwal, April 2026
- [Claude’s new bound on the Riemann hypothesis](https://www.anthropic.com/research/riemann-zeta), Anthropic, August 2026
- [On the Navier–Stokes Millennium Prize Problem](https://openai.com/index/navier-stokes-solution/), OpenAI, September 2026
- [Navier–Stokes lost in translation](https://arxiv.org/html/2610.08144v1), Bastounis, Circelli and Hansen, October 2026, not peer reviewed
- [The status of OpenAI’s claim](https://math.observer/breakthroughs/openai-navier-stokes-forced-blow-up-claim/), math.observer, reviewed on December 15, 2026
- [A note on the proof of the Riemann hypothesis](https://alpo.ge/remark.pdf), Levent Alpöge, November 2026
- [Lean verification of the Riemann Hypothesis](https://leanprover-community.github.io/blog/posts/riemann-hypothesis/), Lean FRO and Mathlib Initiative, November 2026
- [Swarms do not yet raise the roof](https://www.paradigm3.org/research/swarms), Niccolò Zanichelli and Gavin Leech, November 2026
- [Neuroevolution Flappy Bird](https://thecodingtrain.com/challenges/100-neuroevolution-flappy-bird), Daniel Shiffman, The Coding Train
- [The Nature of Code, chapter 11: Neuroevolution](https://natureofcode.com/neuroevolution), Daniel Shiffman
