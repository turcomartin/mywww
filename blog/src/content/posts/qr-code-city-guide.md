---
title: Can a QR code turn your AI into a city guide?
description: I wondered if I could do it without building yet another chat. It took one page and one long message.
date: 2026-12-23
---

I was chatting with Claude to plan a trip, and I thought something like this could come in handy for accommodations too.

Their guests arrive in a new city and have to make their way around it. What if the place where they stay could share a curated prompt with them? A prompt is the message you write to an AI. Here, somebody already wrote it for you.

So I put one in a QR code. You scan it, and your own ChatGPT, Claude or Gemini tells you how to get to your place, what to see and when the shops close. You don’t install anything new.

The result is a page called [Let’s plan your trip](https://martinturco.com/arrive/), and it takes any city.

## Why not build another chat?

The obvious way was to build my own chat. It would be expensive to run and hard to maintain, and you probably have an AI app on your phone already.

So my page has no chat, and no backend either. You type a city and pick your AI. The page writes a message, and your AI answers it.

Guests scan the code, tap send, and have a plan for their stay, tailored to their preferences. No new app, and what they share goes straight to their own AI. I never see it.

## What does the message tell your AI?

My first version already knew a few things about me. I liked that, but I thought it belonged in the message. So now the page knows nothing about you, and your AI uses what it already knows.

These are some of the lines it reads:

> Answer right away with a short version, and mark what is not checked.

> Use your memory of me and my connected apps.

> Ask what is missing at the end: 3 questions at most.

> If you cannot check something, say so. Do not guess.

If you’ve connected your calendar or your email, your AI can look for your dates there. If it can’t find them, it asks you.

The last line is there because an AI can sound very sure about opening hours that changed. It helps, but it doesn’t make every answer right. If you depend on something, like the last train, check it yourself.

## Did it work on a real phone?

Then I tried it on my Android phone. ChatGPT and Claude opened with the message in the box, but in the browser and not in their apps. Gemini opened with an empty box.

Now the page asks Android for the app first. For Gemini, it copies the message and you paste it. I can’t promise that it works the same on every phone.

I also took the word “prompt” out of the page. Most people don’t know what a prompt is, and they don’t need to. The page says “Here’s your message”. You can scroll through it if you’re curious, or just send it.

I made all of this with Claude: I said what I wanted, tried it and asked for changes.

## How do you make one for your city?

The city travels inside the link, so you can make your own code. Change Lisbon for your city:

```
https://martinturco.com/arrive/#city=Lisbon
```

If the name has two words, join them with a plus sign, like `New+York`. Then paste the link into any QR code generator, print the code and leave it by the door for the next friend who visits you.

No printer? [Open the page](https://martinturco.com/arrive/) and try it with your next trip.
