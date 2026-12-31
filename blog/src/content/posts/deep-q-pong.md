---
title: How did I get to do what I do?
description: It began with an agent that learned to play Pong. Here is a new one, and it learns on your screen.
date: 2026-12-31
---

A teacher called my AI project a stupid thing.

While I was taking classes at ITBA, I noticed that nobody around me was doing anything with AI.

So I took matters into my own hands and started a project, around 2019: an agent that learns to play [Pong](https://en.wikipedia.org/wiki/Pong).

<p><a class="button" data-glide href="#do-you-want-to-train-one">Want to see it in action? Scroll down and train your own agent <span aria-hidden="true">↓</span></a></p>

## What did I have to start with?

A crappy laptop and a lot of tutorials.

At that time I was deep into [Daniel Shiffman’s tutorials](https://thecodingtrain.com) on [p5.js](https://p5js.org/about/). So I used it for the project, together with [TensorFlow.js](https://www.tensorflow.org/js).

I managed to build a simplified version of the game, where the agent could learn.

I went against the CNN approach. The agent got the positions, not the pixels. A bit of a cheat, but still a realistic measure of the environment.

## How does an agent learn to play?

Nobody explains the game to the agent. It moves, it gets a reward or it doesn’t, and it tries again. Many times. That is [reinforcement learning](https://en.wikipedia.org/wiki/Reinforcement_learning).

## Who did it play against?

Against the computer, and also against a human.

The agent became pretty good sometimes.

At first it got stuck in a corner and wouldn’t move. It was a genius in some runs and useless in others. I bet that rings a bell if you are an avid AI user.

So I played around with the reward: how close it was to the ball, how few goals it let in, and both together.

## Who believed in it?

During classes, my work caught the attention of a teacher, the director of the electronics engineering department. He thought it was great.

Then I met Carlos Selmo, who supported me all the way. I got my first job offer thanks to him.

We used to hang out in a room with some other guys, watching Stanford’s reinforcement learning courses.

## Is control theory enough?

Then, at a science fair, a teacher came to me. He thought that reinforcement learning was useless when you have [control theory](https://en.wikipedia.org/wiki/Control_theory).

Control theory is great when you can describe the system with equations. But that view left out the potential of policies that adapt: the agent learns by itself what to do next, and it can deal with things that nobody described.

In 2020, a robot with four legs [walked over mud and snow](https://arxiv.org/abs/2010.11251). It learned with reinforcement learning, in a simulation that had neither.

## What is left of it?

I have no code left.

I only have a name on my old portfolio page, “Deep Q pong”. Under the name it still says “Lorem ipsum”, because I never wrote the description.

So this post is the description, and here is a new version of the game.

## Do you want to train one?

This agent starts from zero, and it learns on your screen. Tap **Start** and watch it miss. Then tap **Skip until it plays well** and look again.

<deep-pong>
<p>This game needs JavaScript. Without it, you can still read the rest.</p>
</deep-pong>

Now open **Play against it**. The agent with 10 minutes of practice misses half of the balls. The one with 30 minutes almost never does.

More practice is not always better. In a test, 12 of these agents practiced for one hour each. Then the best one won 98 of 100 balls against the computer, and the worst one won 34. Pretty good, sometimes.

## What happens if you change the reward?

You can train up to four agents at the same time. Each one plays in its own court, and each one gets a different reward. The one above gets points. The other three are the ones that I played with: closeness to the ball, fewest goals, and both together.

Turn on all four, tap **Skip until it plays well**, and see who gets there first.

In a test, 12 agents practiced with each reward. With closeness and goals together, half of them played well after about 20 minutes. With only the goals, it took almost twice as long. And with only the closeness, one of them never got there, not even in 100 minutes.

The corner is still there too. After 5 minutes, a typical agent that only counts goals spends two thirds of its time stuck at the top or at the bottom. If it also counts the closeness, it is only a third.

## What is inside the new agent?

A small [DQN](https://en.wikipedia.org/wiki/Q-learning). The one I built at university was pretty much like this, but these numbers are from the new version.

- **State:** six numbers, and never the picture. They are the position and the velocity of the ball, in x and y, and the positions of the two paddles.
- **Reward:** +1 when it wins a point, −1 when it misses the ball, and +0.2 each time it sends the ball back. This is the one called **Points**.
- **Network:** two hidden layers of 32 neurons with ReLU, 1,379 weights in total. It gives one Q-value for each move: up, stay or down.
- **Training:** a replay memory of 40,000 moves, a target network, Huber loss and Adam, with γ = 0.98. Random moves go from 100% down to 5%.

The +0.2 is there because a new agent almost never wins a point. With it, the agent gets a reward for the first ball that it sends back.

The classic way is to learn from the pixels, with a CNN. On a phone, that would take a loong time to train. This one gets six numbers instead, so it can learn while you watch.

In 2013, DeepMind trained agents from the pixels on [seven Atari games](https://arxiv.org/abs/1312.5602), and Pong was one of them. In 2015, it was [49 games](https://www.nature.com/articles/nature14236). And long before that, in the 1990s, [TD-Gammon](https://cacm.acm.org/research/temporal-difference-learning-and-td-gammon/) learned backgammon by playing against itself.

## What happens in each move?

This is the classic loop of reinforcement learning, with the agent that you just trained. Tap **Start** to see one move at a time.

<pong-loop>
<p>This animation needs JavaScript. The three points below say the same in words.</p>
</pong-loop>

- **Explore or exploit:** at first, every move is a random try. The random tries fall in a straight line to 5%, in 24,000 moves. That is about 20 minutes of play. In the other moves, the agent does the best that it knows.
- **The end of an episode:** a point ends it, and so does one minute without a point. Then there is no next state, and no future reward to count.
- **Feedback:** the weights change after every move, not at the end of the episode. Each time, the agent learns from 32 random memories. Only the first 1,000 moves are different, because it just collects them.

## Was it a stupid thing?

Look where reinforcement learning took us. It is one part of how chat models learned to follow instructions: people compare answers, and [the model gets a reward for the kind that people prefer](https://arxiv.org/abs/2203.02155).

It moves, it gets a reward or it doesn’t, and it tries again. Like my Pong.
