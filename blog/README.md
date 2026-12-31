# Blog

The blog is a second static site in this repository. It uses the packages, the font and the background of the portfolio, and it builds on its own into `blog/dist`.

## Add a post

1. Copy `src/content/posts/_template.md` and give it a new name in the same folder. The name is the address: `my-first-post.md` becomes `/my-first-post/`.
2. Change the title, the description and the date, and write below in Markdown.
3. Delete the `draft: true` line when you want it online, and merge to `main`.

You can do all of it on github.com, from a phone too.

## Add a sticky note

1. Copy `src/content/notes/_template.md` and give it a new name in the same folder. The name is the address: `my-tip.md` becomes `/notes/my-tip/`.
2. Change the date and write your note below it, like a tweet. It is plain text, and a line break in the file is a line break on the note.
3. Delete the `draft: true` line when you want it online, and merge to `main`.

The newest note is first, and the newest three are on the front page too. You can add these lines under the date if you want:

- `color: mint` picks the paper: `orange`, `paper`, `blue` or `mint`. Without it, the note gets a color from its name.
- `post: cli-vs-mcp` adds a link to that post.
- `link:` adds a link to another page. Copy it from `src/content/notes/apple-keynote.md`.

For two notes on the same day, a time in the date decides which one is first, like `2027-01-15T18:00:00Z`.

## See it on your computer

- `npm run dev:blog` shows the blog with the drafts.
- `npm run build:blog` builds what goes online, without drafts.
- `SHOW_DRAFTS=true npm run build:blog` builds a preview with the drafts.

## Put a table card in 3D in a post

Write this in the Markdown, with the empty lines. The picture is what readers see before the 3D starts, or without it:

```html
<table-card card="any">

![What is on the card](../../table-card/any.webp)

</table-card>
```

There are two cards: `any` turns, and `lisbon` also folds. The drawing code is the same as in the card designer, `public/arrive/card/index.html`. If you change it there, change it in `src/table-card/scene.ts` too. `npm run card:test` tells you if they are different.

## Put the birds in a post

Write this in the Markdown, on its own lines:

```html
<flappy-birds>
<p>This game needs JavaScript.</p>
</flappy-birds>
```

To show what is in the brain of the best bird, add `<flappy-brain></flappy-brain>` below the game, on its own line. It needs the game on the same page.

To let readers skip a part, put it between these lines. It starts closed:

```html
<details>
<summary>
<h2>Your question?</h2>
</summary>

Your text in Markdown, with an empty line before and after.

</details>
```

Only a post with the first tag loads the code. The code is in `src/flappy`, and the page, the scripts and the tests all use the same `game.ts`. You need Node 22.18 or newer for these:

- `npm run flappy:test` checks the game, the score and the learning.
- `npm run flappy:score -- blog/src/flappy/bots/hand.ts` scores a bot on 200 new games. Add `--from 42` to give two bots the same games.
- `npm run flappy:evolve -- --generations 100` lets the birds learn with no pictures.

To add a bot to the race, follow the comment in `src/flappy/bots/index.ts`.

## Put the Pong in a post

Write this in the Markdown, on its own lines:

```html
<deep-pong>
<p>This game needs JavaScript.</p>
</deep-pong>
```

The agent learns in the reader's browser with a Deep Q-Network, with no library. The code is in `src/pong`, and the page, the script and the tests all use the same `game.ts`, `dqn.ts` and `training.ts`.

To show the learning loop of that agent, one move at a time, add this below it:

```html
<pong-loop>
<p>This animation needs JavaScript.</p>
</pong-loop>
```

It has no agent of its own, so it needs a `<deep-pong>` on the same page. Its layout is based on [a diagram by Megajuice](https://commons.wikimedia.org/wiki/File:Reinforcement_learning_diagram.svg) (CC0).

The reader can train up to four agents at the same time, each with its own reward. They are in `REWARDS`, in `training.ts`, and their names are in `RULES`, in `element.ts`.

- `npm run pong:test` checks the game and the learning.
- `npm run pong:train -- --out blog/src/pong/trained.ts` trains again the agents that readers can play against at once. Do this after any change to the game or to the learning.

## Put small pictures side by side

Copy the `<div class="shots">` block from `src/content/posts/cli-vs-mcp.md`, with its empty lines, and repeat the `<figure>` for each picture. A `<figcaption>` after the picture is optional. On a phone the pictures go one under the other.

## Put a bar chart in a post

Copy the `<figure class="bars">` block from `src/content/posts/cli-vs-mcp.md`. Each line has its number in `--n`. Set the longest bar with `--max`, like `<figure class="bars" style="--max: 200">`, and use `class="key"` for the one in orange.

## Let people subscribe

The box under every post and under the list opens your Substack. Its subscribe address is in `newsletter`, in `site.mjs`. While it is empty, the box doesn't show. An email goes out when you publish the post on Substack too: a merge here sends nothing.

## See how many people read

Put the token of [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/) in `statsToken`, in `site.mjs`. The blog's DNS record stays "DNS only", so use the setup with the JS snippet and copy only the token from it. You see the visits in your Cloudflare dashboard, page by page. It sets no cookies. People who block trackers are not counted.

## Change the address or the intro

They are in `site.mjs`.

## Put it on its subdomain

The blog is a second static site in the DigitalOcean app that already serves the portfolio. DigitalOcean [doesn't charge more](https://docs.digitalocean.com/products/app-platform/details/pricing/) for a second static site in the same app.

1. **Merge** the blog to `main`.
2. **DigitalOcean, add the site:** open the app, add a component from this repository, branch `main`, type Static Site. Name: `blog`. Source directory: `/`. Build command: `npm run build:blog`. Output directory: `blog/dist`.
3. **DigitalOcean, add the domain:** Networking, Domains, Add domain, `blog.martinturco.com`, "You manage your domain". Copy the address that ends in `ondigitalocean.app`.
4. **Cloudflare, add the DNS record:** type `CNAME`, name `blog`, target the address you copied, proxy status "DNS only".
5. **DigitalOcean, send the subdomain to the blog:** Networking, Component routing rules, Add routing rule. Domain `blog.martinturco.com`, path `/`, component `blog`. Leave the rule of the portfolio as it is, and delete any other rule that step 2 made for `blog`.

DNS can take a while to update. The blog is ready when `https://blog.martinturco.com` opens with the padlock.

More: [domains and routing in App Platform](https://docs.digitalocean.com/products/app-platform/how-to/manage-domains/).
