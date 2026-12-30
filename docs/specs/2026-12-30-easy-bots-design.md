# Easy bots: design

Status: approved and built, 30 December 2026.

Extends the [game's design](2026-12-26-believers-vs-priests-online-game-design.md). "Bot" means a computer player. "Person" means somebody with a phone or computer.

## 1. What it is for

- Fewer than 6 friends can play, because bots take the empty seats.
- When somebody leaves a running game, their seat goes on playing.

Not included: clever bots, AI that writes its own chat, difficulty levels, choosing a bot's name, games without people.

## 2. Decisions

| Question | Decision | Why |
|---|---|---|
| Where bots run | In the server | Roles stay secret and the game survives the host leaving. A local test game with 27 bots made 982 counted saves in 67 minutes, about 1% of Cloudflare's free 100,000 a day |
| How they come in | "Add a bot", one per tap ([mockup](../mockups/add-a-bot.html)) | The key holder chooses the exact number |
| Skills | A random person, whenever a skill needs one | The bots are meant to be easy |
| Talk | Short ready-made lines by day | The day is not empty |
| Can people tell | Yes, a "bot" tag | Nobody questions a player who cannot answer |
| Somebody leaves a game | A bot plays the seat after 2 minutes | The sides stay balanced and no role is shown |

## 3. In the room

- Only the key holder sees "Add a bot". Each tap adds one bot with a free name from a fixed list and a random look. The button is off at 27 players and while "Are you there?" is running.
- Bots count as players: for the 6 needed to start, for the 27 at most, and for the mix of roles.
- Tapping a bot's window offers "Choose a card" ([setting cards](2026-12-30-set-cards-design.md)), "Send out of the room" and "Cancel". A bot never gets the key.
- If the room is full and a person walks in, the bot that was added last leaves. If there is no bot, the room is full as today.
- Bots answer "Are you there?" at once. They stay for the next game.
- If the last person is off the list, the bots leave too.

## 4. What a bot does in a game

A bot is given only the view that a person in its seat would get, and what that seat was shown earlier in the same game. It never reads the game itself. Its actions go through the same checks as a person's.

**The main rule: when a step needs a person to be chosen, the bot picks one at random from those the rules allow.** Every allowed person is equally likely.

| Moment | What the bot does |
|---|---|
| Cards | Presses "Ready" |
| Attack at night (Priest, Medium, Caiaphas, or Judas when he attacks alone) | Random person who is not a fellow attacker |
| Samuel checks | Random person. He remembers the answer |
| Peter guards | Random person, never the one he guarded the night before (the rules forbid it) |
| Jesus chooses whom to wake | Random person from those who can be chosen |
| Samson falls | Takes a random person along |
| Jesus may save somebody | Yes or no at random |
| "Use it tonight?" (King Saul, Nicodemus, Judas, Caiaphas) | Yes or no at random. If yes, a random person |
| Only something to read | Closes it |
| Vote by day | See below |

**Voting.** This is the only choice that is not fully random:

1. Samuel votes for somebody he saw as Red who is still awake, if there is one.
2. An attacker never votes for somebody they attacked together with.
3. Otherwise a random awake person other than the bot itself, or "Nobody" about once in seven times.

**Speed.** A bot waits a random 4 to 15 seconds before it acts, and less if the step would end first. Its lines by day come 5 to 60 seconds apart.

**Talk.** Each bot says at most 2 lines a day, chosen from a fixed list, such as "Ben is very quiet today." The choice never depends on its role or on what it knows. Bots do not whisper at night and do not answer questions.

**Never in the way.**

- When more than half of the awake people are ready to vote, all awake bots are ready too, so the vote starts 10 seconds after the last person is ready. If no person is awake, the bots are ready once they have said their lines.
- Bots do not count in "Stop this game", neither as votes nor in the total.
- While no person is connected, the clock stands still and the bots do nothing.

## 5. When somebody leaves a running game

- After 2 minutes without a connection a bot plays the seat, by the rules of section 4. This only happens while another person is connected.
- When the person comes back, the seat is theirs at once. A choice the bot has already sent stays. What it learned stands on the card as a note, as for any player.
- By day the window has the "bot" tag. **At night nothing shows it, and no phone gets a message because of it.** Otherwise the attackers would learn who is away.
- By day the two minutes are counted again from the start of the talk: after one minute the window shows the sign of a lost connection, after two the tag. Until the tag shows, the bot does not talk or vote, and the seat counts as a person who is not ready. Otherwise the morning would tell who left at night, and when.
- Such a seat still belongs to the person. After the game the normal rule applies: away for 2 minutes means off the list.

## 6. How it is built

- `server/src/bots.js` (new) decides: it takes a view, what the seat remembers and a random number, and returns one action. It has no clock and no network, so it is easy to test.
- `server/src/room.js` keeps the bots in the list of players, keeps the time of each bot's next action in the saved state, and passes actions through the existing `handle`. Bots whose time has come act in one go, so that they cost one save.
- There is still only one alarm. The bots' times join the list from which the earliest is taken.
- "Is connected" splits into two questions: can this seat act (people and bots), and is a person there (people only). The standing clock, the empty room, the key and "Stop this game" use the second.
- `server/bots.js` stays as the test tool with real connections.

## 7. What breaks first when there is more of it

1. The chat: 26 bots with 2 lines each are 52 lines a day. If that is too much in a real game, lower the lines per bot as the number of bots grows.
2. Cloudflare's free limit of 100,000 saved rows a day, after very roughly 70 full games in one day. When it is reached, the game stops until 00:00 UTC.

## 8. Tests

- Every row of the table in section 4: the chosen person is always allowed, and over many tries every allowed person is chosen.
- A bot's decision stays the same when secrets it may not know are changed.
- Whole games with 1 person and 5 bots, and with 1 person and 26 bots, reach an end.
- Leaving and coming back in every kind of step. At night, no other phone receives anything because of a takeover.
- Adding and sending out bots, a person taking a bot's place, the key never going to a bot, the last person leaving.
- Counted saves of a game with 27 players stay below 2,000.
- On a real screen: the button, the tag, and the window of a bot.
