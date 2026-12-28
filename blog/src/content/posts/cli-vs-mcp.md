---
title: 'CLI or MCP: how should your AI reach your apps?'
description: With one, somebody has to open a terminal. With the other, you press Connect. Here is what you gain and what you lose with each.
date: 2026-12-28
---

You ask your AI to check your calendar or to find a file. To do that, it has to get into your apps, and there are two ways in:

1. **MCP** is the one you may already use without knowing its name. You press Connect, you sign in, and you go back to your chat.
2. **A CLI** is the one many developers love. It lives in the [terminal](https://en.wikipedia.org/wiki/Terminal_emulator), and your AI types the commands for you.

Which one is better? People who build with AI argued about it all year, mostly for other developers. This one is also for you if you never open a terminal.

My take is that you trade one thing for another. MCP bloats the context, but it keeps the tools at hand. A CLI isn’t as practical if there isn’t a skill directing its use, and not everybody is comfortable with one.

Two words you need from there. The **context** is everything that your AI has to read and keep in mind while it works. A **skill** is a page of instructions that tells it how to do something.

A bigger context isn’t always better. The more you put into it, the more likely your AI is to drift from what you asked. Some people call that the “dumb zone”, and it’s what my next post is about.

## What is the difference?

MCP is like USB. The people who make MCP call it [“a USB-C port for AI applications”](https://modelcontextprotocol.io/introduction): one standard way to connect your AI to your apps. Once an app is connected, your AI gets a list of the tools it can use there, and what each one does.

A CLI works in another way. Each app has its own program, with its own commands. Somebody has to install it, open the terminal and sign in. Then your AI types the commands, and it has to know them.

Both can get you the same answer.

## Who is each one for?

David Jayatillake builds data tools with MCP, for people who aren’t technical. He says that the CLI is the developer’s interface, and that MCP is [“the everyone-else interface”](https://davidsj.substack.com/p/mcp-is-the-everyone-else-interface-cba).

In Claude, for example, you [pick an app from a list](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-capabilities), press Connect and sign in. After that, it works on your phone too.

<div class="shots">
<figure>

![Part of a list in Claude. Slack, Small Business and Microsoft 365 are one under the other, each with a button.](../../cli-vs-mcp/claude-connect.webp)

</figure>
</div>

ChatGPT has almost the same steps. You [open Plugins](https://learn.chatgpt.com/docs/plugins), pick one, press the plus button, and connect your account if it asks.

## Then why do developers love the CLI?

Because it’s light. Your AI probably knows how to use the program already, if it was included in its training. So it doesn’t have to read a list of tools first.

What an AI reads is counted in [tokens](https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them). In [a test from March](https://www.scalekit.com/blog/mcp-vs-cli-use) by Scalekit, which sells tools for MCP, an AI got the same questions about a software project in both ways. The simplest one took 1,365 tokens with the CLI and 44,026 with MCP. That’s 32 times more. MCP also failed 7 times out of 25, because the connection didn’t open.

It’s also good at boring work. In [another test](https://hackernoon.com/mcp-vs-cli-for-ai-agents-what-70-claude-code-runs-actually-showed), with only four runs each way, the AI had to close every repeated item in a list. In the terminal it told the computer to do them all in one go, and it needed 5.5 steps on average. With MCP it needed 9.

That’s why some developers wrote things like [MCP is dead](https://ejholmes.github.io/2026/02/28/mcp-is-dead-long-live-the-cli.html). Even Anthropic, where MCP was born, says in its guide for developers that when a CLI exists, it’s [“usually the easiest way in”](https://code.claude.com/docs/en/best-practices).

## Is MCP still that heavy?

Less than before. Some AI apps don’t read the whole list of tools now. They [look for the one they need](https://code.claude.com/docs/en/agent-sdk/tool-search). In the test with the repeated items, from this December, 49 tools went from 7,185 tokens to 596. Each search is one more step, so the tools are a bit less at hand.

It also depends on how you use it. In October, OpenRouter asked [the same question](https://openrouter.ai/blog/insights/mcp-vs-cli-vs-skills/) about a project on [GitHub](https://en.wikipedia.org/wiki/GitHub) in several ways. These are five of them:

<figure class="bars" style="--max: 59417">
<figcaption>How much the AI read to answer one question, in tokens</figcaption>
<ul>
<li style="--n: 1421"><span>CLI</span> <b>1,421</b></li>
<li style="--n: 5357" class="key"><span>MCP, 2 tools, short answers <small>only the ones it needs, and the answers cut short</small></span> <b>5,357</b></li>
<li style="--n: 23228"><span>MCP, 2 tools <small>only the ones it needs</small></span> <b>23,228</b></li>
<li style="--n: 30334"><span>MCP, 46 tools on demand <small>looked up when it needs them</small></span> <b>30,334</b></li>
<li style="--n: 59417"><span>MCP, 46 tools <small>all read at the start</small></span> <b>59,417</b></li>
</ul>
<p>Claude Sonnet 5.5, the middle one of three runs. Numbers from OpenRouter.</p>
</figure>

The CLI still wins there. But look at the bar in color: with only two tools and short answers, the same MCP connection got much lighter. Two tools alone took it to 23,228. Short answers did the rest, and those are up to whoever builds the app. Your part is to turn off the connections you don’t use.

But it’s way easier to leave many MCP connections on without noticing. A CLI doesn’t have that issue, because a program that you installed [adds no list of tools](https://code.claude.com/docs/en/costs) to the context. In the apps that look for the tool they need, a forgotten connection weighs less, but the names of its tools are still there.

And a CLI isn’t always the lighter one. In July, Scale AI gave two new models [50 long tasks](https://labs.scale.com/blog/mcp-vs-cli). They did about as well both ways. One model used fewer tokens and cost less with MCP, and the other did with a CLI.

## When does a CLI need a skill?

When your AI doesn’t know the program well. Then [OpenRouter suggests](https://openrouter.ai/blog/insights/mcp-vs-cli-vs-skills/) adding a skill, because that’s how it learns the commands.

With a famous program, the tests show two sides. In the OpenRouter test, the skill was more to read: 3,315 tokens in place of 1,421. In the March test it also meant more reading in four of the five questions, but it cut the steps and the waiting by a third.

One skill can also direct both. Take Microsoft’s [skills for Azure](https://github.com/microsoft/azure-skills). [The one for storage](https://github.com/microsoft/azure-skills/blob/main/.github/plugins/azure-skills/skills/azure-storage/SKILL.md) prefers MCP and keeps the CLI as a fallback. But it lists MCP tools for only one of its five kinds of storage. For the other four, it only has the CLI.

## Which one is safer?

Neither is safe by itself.

In a terminal, your AI can do almost anything on that computer. Simon Willison, a developer who writes a lot about AI, says that giving it a terminal with internet is [“fraught with risk”](https://simonwillison.net/2026/Jul/31/stateless-mcp/), and that MCP tools are “easier to audit and control”.

MCP can also keep your keys away from the AI. For [Sean Lynch](https://simonwillison.net/2026/Jun/19/sean-lynch/), that’s its real value: you sign in outside of what the AI reads.

But MCP has risks too. A connection may let your AI change or delete things, not only read them. Claude’s own guide says to [connect only to servers you trust](https://claude.com/docs/connectors/custom/remote-mcp), and to turn off the ones you aren’t using.

And let’s be honest: limiting permissions might be safer, but it also imposes a bunch of restrictions. GitHub’s own MCP has a [read-only mode](https://github.com/github/github-mcp-server/blob/main/docs/server-configuration.md#read-only-mode). With it on, your AI can read the bugs that people reported, but it can’t report a new one.

## How do you choose?

It depends on whether you’re the end user or the dev.

**If you’re the end user**, you may have both. For GitHub, for example, you can use [the connector](https://claude.com/docs/connectors/github) or [the CLI](https://cli.github.com/). With a connector, you’re in with one click and nothing gets installed on your machine, so that’s the one for most people. Turn off the ones you don’t use, because they [can take up room](https://support.claude.com/en/articles/13730515-manage-claude-s-tool-access) in the context before you ask anything.

If you use Claude Code, you can definitely leverage the CLI plus skills. And if an app has no CLI, MCP is the way in.

**If you’re the dev**, you can develop an MCP or a CLI tool, and it depends on the audience you’re building for. Eric Holmes, who wrote that MCP is dead, tells companies to [ship a good CLI](https://ejholmes.github.io/2026/02/28/mcp-is-dead-long-live-the-cli.html). David Jayatillake says that a CLI of his data tool would have [“roughly zero of our actual users”](https://davidsj.substack.com/p/mcp-is-the-everyone-else-interface-cba).

You can also use both. One of the people who created MCP gave a talk this year, and [its summary](https://ai.engineer/talks/v3Fr2JR47KA-future-of-mcp) says that no single method is the answer to everything.
