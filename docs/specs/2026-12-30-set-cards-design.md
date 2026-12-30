# Setting players' cards, and the spectator: design

Status: approved and built, 30 December 2026.

Extends the [game's design](2026-12-26-believers-vs-priests-online-game-design.md) and the [easy bots](2026-12-30-easy-bots-design.md). "Setting a card" means that the key holder decides which role a player gets in the next game. "Spectator" means the key holder when they watch a game without a seat.

## 1. What it is for

- The key holder can decide who gets which role, for all players or only for some.
- The key holder can watch a game with all cards open instead of playing.

Not included: spectators other than the key holder, players choosing their own role, saving a setup for later games, changing a card during a game.

## 2. Decisions

| Question | Decision | Why |
|---|---|---|
| Where cards are set | In the room, by tapping a player's window ([mockup](../mockups/set-a-card.html)) | Owner's pick. The window already offers the key and "Send out of the room" |
| Does the key holder play after setting cards | Their choice: spectator, a role, or by chance | Owner's pick |
| Is the room told that cards were set | No | Owner's pick. The price is in section 6 |
| What the spectator sees | Everything: all cards, all actions, the whispers | Owner's pick. Whoever leads a game without playing usually has their own open view, like the Storyteller's Grimoire in [Town Square](https://github.com/bra1n/townsquare) |

## 3. In the room

**Tapping a window** (key holder only; for everybody else nothing changes):

| Window | Offers |
|---|---|
| A person | Choose a card, Give the key, Send out of the room, Cancel |
| A person who is away | Choose a card, Send out of the room, Cancel |
| A bot | Choose a card, Send out of the room, Cancel |
| Their own | Spectator (or "Play along" if they already watch), Choose a card, Change name or look, Cancel |

Today a tap on one's own window opens the door to change name and look. For the key holder this moves behind "Change name or look".

**Choose a card** lists "By chance" and every role in the current mix, with how many are left. A role that is used up says who has it and cannot be tapped. To swap two cards, one of them is first put back to "By chance".

- Everybody starts on "By chance". Whoever is left on it gets a random card from those that are left over.
- The key holder sees the word "set" on each window with a set card. Tapping the window shows which card. No other phone gets either.
- Cards cannot be set while "Are you there?" is running or during a game.

**The spectator** does not count as a player: not for the 6 needed to start, not for the mix, not for "8 play". They do count for the 27 who fit into the room. At least one person must play: a game of nothing but bots does not start, as in the [bots' design](2026-12-30-easy-bots-design.md), because its clock would stand still. Everybody sees "watches" on their window, because the number of players would show it anyway.

**When the mix changes**, by hand or because somebody comes or goes, a set card may no longer be in it. The cards set last go back to "By chance" until the rest fit. The key holder, and nobody else, then reads: "Some set cards no longer fit. They are by chance again." The line goes away with the next card they set, or at the start.

**Set cards and "Spectator" are cleared**

- when a game ends or is stopped;
- whenever the key moves, for any reason. Otherwise somebody could set cards, pass on the key and play with what they know.

If one player leaves the list, only that player's card is cleared.

## 4. The start

- "Are you there?" works as today. The spectator has answered by pressing Start. At least 6 players must answer, without the spectator, and one of them must be a person.
- If the key holder starts without somebody and the set cards of the others no longer fit the smaller mix, no cards are dealt. Everybody is back in the room, the set cards stay, and the key holder reads: "Without Ben the set cards do not fit. Change a card or the roles." They are not changed silently here, because the game would start at once with a setup nobody chose.
- Set cards are dealt first. The rest is shuffled with the server's random numbers as today. With no set card, the deal is exactly today's.
- Every player turns over their card as today. Nothing on it says that it was set. A key holder who plays gets the normal view of their own role, with no reminder of the cards they set.

## 5. The spectator during a game

One new screen, `watch`, for every step. It shows:

| Part | Content |
|---|---|
| Top | Night or day, the step, the clock, how many are awake |
| Wall | Every player with name, role, colour, awake or asleep. By day also the sign of a lost connection and the "bot" tag, by the same rules as for players |
| Night | Who chose whom for the attack, whom Peter guards, whom Samuel checks and the answer, whom Jesus wakes or saves, who uses a skill, on whom, and the answer |
| Whispers | The attackers' messages of this night |
| Day | The talk, the votes as they come in, the result |
| End | The same end screen as everybody, without "You win" or "You lose" |

- The spectator cannot act, vote, write, or ask to stop the game. The server ignores such messages.
- They do not count in "Stop this game" or as somebody who keeps the clock running: if no player is connected, the clock stands still.
- If their phone reloads or loses the connection, they come back as spectator on the same phone and browser. They have no seat code, so another phone gets the door as today.
- During the game the players see nothing of the spectator.

## 6. Who may know what now

The game's design promises that no player can find out a secret. This gets two exceptions:

1. **A key holder who sets cards and plays** knows those cards, and the other players are not told. This is the owner's decision. The more cards are set, the less there is to guess; a key holder on Blue who set the Priests can name them on day 1.
2. **The spectator** knows everything, and can only pass it on outside the game.

The promise stays for everybody else: **no other phone receives anything, sooner or later, that differs because a card was set.** This holds for the content of messages, their number and their time.

What others can work out, and that is accepted: that the key holder watches; and, if a start ends without a game although at least 6 answered, that something did not fit.

## 7. How it is built

- **State** (`server/src/room.js`): `set`, a list of player id and role in the order they were set, and `watch`, true if the key holder watches. The running game keeps the id of its spectator. Rooms saved by an older version have none of these and count as empty.
- **Clearing** happens in one place, `tidy()`: it remembers which key holder the set cards belong to, and clears them if the key has another owner. So no way of moving the key can be forgotten. It also drops cards that no longer fit the mix.
- **Counting:** one function gives the players without the spectator. The mix, the number needed to start and "Are you there?" all use it instead of the length of the list.
- **The deal** (`server/src/rules.js`): `deal()` takes the set roles as one more, optional value, removes them from the deck, shuffles the rest and fills the open seats.
- **The view** (`server/src/views.js`): a new function `watching(g)` builds the spectator's view by naming each thing, like the others. `view()` for players does not change.
- **Chat:** talk and whispers also go to the spectator, live and after a reload.
- **Messages:** two new buttons under `do`, for the key holder in the room only. `set` with a place in the list, the name in it and a role, or no role for "By chance"; the name is there because the list may have moved since the tap, as with `kick`. `watch` with yes or no. The server checks that the role is in the mix and not used up.
- **The page** (`assets/game.js`, `assets/screens.js`): the changed small windows, "Choose a card", the marks, and the `watch` screen. The numbers `?v=` in `index.html` go up.

## 8. What breaks first when there is more of it

1. **Fairness.** Each set card takes something away from the guessing if the key holder plays. This does not depend on the number of players.
2. **The overview.** From about 10 players on (an estimate) it is hard to remember who has what, because a card shows only after a tap. If this hurts, add one list of all players.
3. **Traffic.** The spectator's phone gets a message at every action, also at night. That is one more phone, and no extra saves, so Cloudflare's free limit is not affected.

## 9. What changed in the game's design

- Section 2: goal 3 and the first failure get the two exceptions of section 6. "Watching without a seat" is no longer on the list of what is missing.
- Section 7.8: a row for the spectator and one for the key holder who sets cards.
- Section 8: the key, the start and the deal.
- Section 9.2: the messages `set` and `watch`.
- Easy bots, sections 1 and 3: the key holder can choose a bot's role, and a bot's window also offers "Choose a card".

## 10. Tests

- **The deal:** set players always get their card, the whole mix is dealt exactly, and the open cards are spread evenly over many deals. Without set cards, the same random numbers give the same deal as before.
- **Secrets:** the same room is played twice with the same taps, once with set cards and once with the same cards by chance. Every phone except the key holder's receives exactly the same messages at the same times, in the room and in the game.
- **Clearing:** after the end, after a stop, and after each way the key can move: given away, asked for and answered, asked for without an answer, holder off the list.
- **Not allowed:** setting without the key, during a game, during "Are you there?", a role that is not in the mix or used up, a name that does not match, and "Spectator" for somebody else are all ignored.
- **The mix:** fewer Priests than were set, a role taken out, somebody coming or going; the start without somebody when the set cards do not fit.
- **Counting:** 6 people of whom one watches cannot start; with one bot more they can. A spectator with nothing but bots cannot.
- **The spectator:** every action they send is ignored; a reload in every kind of step brings the same view back; the clock stands still when only they are connected; whole games end.
- On a real screen: the small windows with the longest role list on a small phone, and the `watch` screen with 27 players.
