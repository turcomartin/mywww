---
title: Can a QR code turn your AI into a city guide?
description: I wondered if I could do it without building a new app. It took one page and one long message.
date: 2026-12-23
---

I was chatting with Claude to plan a trip, and I thought something like this could come in handy for hotels or Airbnbs to have when guests enter the room.

What if they could share a curated prompt with their guests, to help them make their way around the city? A prompt is the message you write to an AI. Here, somebody already wrote it for you.

So I put one in a QR code. You scan it, and your own ChatGPT, Claude or Gemini tells you how to get to your place, what to see and when the shops close. You don’t install anything new.

This is how it looks on a table. The front is in English and the back is in Spanish:

<table-card card="any">

![A folded card on a wooden table, with a QR code and the words: Let’s plan your trip. Scan me, and your own AI writes your city guide.](../../table-card/any.webp)

</table-card>

The result is a page called [Let’s plan your trip](https://martinturco.com/arrive/), and it takes any city.

## What were my two constraints?

I had two main self-imposed constraints:

1. Do not build a new app.
2. Make it customizable.

So my page has no chat, and no backend either. You type a city and pick your AI. The page writes a message, and your AI answers it.

Guests scan the code, tap send, and have a plan for their stay, tailored to their preferences. No new app. They keep their data with them, in the AI they already use.

## What does the message tell your AI?

My first version already knew a few things about me. I liked that, but I thought it belonged in the message. So now the page knows nothing about you, and your AI uses what it already knows.

These are some of the lines it reads:

> Answer right away with a short version, and mark what is not checked.

> Use your memory of me and my connected apps.

> Ask what is missing at the end: 3 questions at most.

> If you cannot check something, say so. Do not guess.

If you’ve connected your calendar or your email, your AI can look for your dates there. If it can’t find them, it asks you.

The last line is there because an AI can sound very sure about opening hours that changed. It helps, but it doesn’t make every answer right. If you depend on something, like the last train, check it yourself.

## Was the advice any good on my own trip?

On my own trip, the transport advice was excellent: what to buy and what to skip. It came from my chat with Claude, not from the QR page.

For Vienna, Friday to Tuesday, it suggested the 7-day pass. We would leave days unused, but it was still the cheapest: 25.20 € each, against 35.10 € with 24-hour and single tickets.

## Did it work on a real phone?

Then I tried the QR code on my Android phone. ChatGPT and Claude opened with the message in the box, but in the browser and not in their apps. Gemini opened with an empty box.

Now the page asks Android for the app first. For Gemini, it copies the message and you paste it. I can’t promise that it works the same on every phone.

I also took the word “prompt” out of the page. Most people don’t know what a prompt is, and they don’t need to. The page says “Here’s your message”, and you can read all of it before you send it.

I made all of this with Claude: I said what I wanted, tried it and asked for changes.

## What is the risk?

There is one risk to know about: prompt injection.

A QR code carries a message that somebody else wrote. A bad one could tell your AI to do things you never asked for, and your AI may be able to read your email.

So read the message before you tap send.

## How do you make one for your city?

The city travels inside the link, so you can make your own code. Change Lisbon for your city:

```
https://martinturco.com/arrive/#city=Lisbon
```

If the name has two words, join them with a plus sign, like `New+York`. Then paste the link into any QR code generator, print the code and leave it by the door for the next friend who visits you.

Do you host guests? [Go here to fully customize it](https://martinturco.com/arrive/card/): a card with your logo, your colors and your own tips.

You print one sheet, fold it and glue it, and it stands on the table:

<table-card card="lisbon">

![A dark red card for Lisbon, half folded. The front stands up, and the base still hangs down.](../../table-card/lisbon.webp)

</table-card>

No printer? [Open the page](https://martinturco.com/arrive/) and try it with your next trip.
