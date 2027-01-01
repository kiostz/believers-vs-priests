# Believers vs Priests

A werewolf game with Bible characters, in pixel art, for 6 to 27 friends. One link, one room. The game deals the cards, leads the night, runs the votes and counts, so everybody plays.

Fewer than 6 people? Whoever has the key taps "Add a bot". Easy bots choose by chance, and they also play the seat of somebody who has left a game for 2 minutes.

Whoever has the key can also decide who gets which card: tap a player's window and choose one. Tap your own window to take a card yourself, or to watch the game as spectator with all cards open.

Every player chooses English or Simplified Chinese on their own phone.

It is not online yet. You can already try it on your own computer.

## Try it on your own computer

You need [Node.js](https://nodejs.org). Nothing else is installed.

```
node server/local.js bots=8
```

Then open <http://localhost:8787>, type a name, walk in and press "Start the game". Eight simple computer players join you. They choose by chance.

- Several players on one computer: open `http://localhost:8787/?seat=1`, `?seat=2` and so on in different tabs.
- On real phones in the same Wi-Fi: `node server/local.js wifi bots=8`. It prints an address: open that one on the phones and on the computer. Windows asks whether to allow it; private networks are enough.
- `node server/local.js bots=8 fast` lets the clock run ten times as fast.

## Put it online

About 30 minutes, free, no bank card needed. Only the owner of this repository can do it.

1. On GitHub, make `main` the default branch, and let GitHub Pages show `main`, folder `/ (root)`.
2. Create a free Cloudflare account and confirm the e-mail. First of all, change the account's part of the web address to a neutral name, because everybody will see it.
3. In Cloudflare, connect this repository. On GitHub choose "Only select repositories" and only this one. Name `believers-vs-priests`, production branch `main`, root directory `server`, build watch paths `server/*` and `assets/roles.js`, preview builds off.
4. Write the address that Cloudflare shows into `assets/settings.js`, and raise the numbers `?v=` in `index.html`, so that no phone keeps the old file.
5. After up to 10 minutes, open the game on a phone, at home and without a VPN: `https://kiostz.github.io/believers-vs-priests/`

## What is where

| | |
|---|---|
| `index.html`, `assets/` | the page: pictures, screens, texts, and `game.js`, which connects it to the referee |
| `server/src/` | the referee: `rules.js` (the rules), `views.js` (what each phone may see), `room.js` (the room, the clock, the chat), `worker.js` (the entrance on Cloudflare) |
| `server/local.js`, `server/bots.js` | the same referee on your own computer, and the computer players |
| `server/test/` | the tests: `npm test` in the folder `server` |
| `mockup.html` | all cards and screens on one page |
| `docs/` | the design, with every decision, and `chinese-review.html`, all texts in both languages side by side (made by `node tools/build-review.js`) |
