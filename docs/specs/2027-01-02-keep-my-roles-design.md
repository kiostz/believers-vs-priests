# The roles stay as the key holder set them: design

Status: approved and built, 2 January 2027.

Changes section 7.3 and the start in section 8 of the [game's design](2026-12-26-believers-vs-priests-online-game-design.md). "Mix" means how many of each role are in the next game. "Special roles" here means every role except Believer, so Priests too.

## 1. What is wrong today

When somebody joins or leaves, and the key holder's mix does not fit the new number of players, the game throws the mix away and uses its own suggestion. Reproduced on 2 January 2027: 7 in the room, a mix for 10 (3 Priests, Samuel, Peter, Samson, Caiaphas, 3 Believers), and a bot joins. The mix becomes the suggestion for 8, with 1 Priest.

Three places do this:

| Place | What it does |
|---|---|
| `tidy()` in `server/src/room.js` | Sets the mix to nothing if it does not fit after the number has changed |
| `adapt()` in `server/src/rules.js` | Returns the suggestion if the mix with new Believers does not fit |
| `deal()` in `server/src/room.js` | Uses `adapt()` for those who answered, so "Start without them" can deal roles nobody chose |

## 2. Decisions

| Question | Decision | Why |
|---|---|---|
| What changes when somebody joins or leaves | Only the number of Believers ([mockup](../mockups/roles-when-somebody-joins.html)) | Owner's pick. Freezing everything would mean a correction after every join; asking each time would interrupt |
| The mix does not fit | The game says why, and does not start | Owner's pick |
| How Start behaves then | It can be tapped, and opens a window with the reason | Default, confirmed by the owner |
| When the game's suggestion is used | Until the first edit, and after "Use the suggested roles" | Default, confirmed by the owner |

## 3. The rule

1. **Before the first edit** the mix is the game's suggestion and follows the number of players, as today.
2. **From the first edit on** the mix belongs to the key holder. Only an edit changes the special roles. Only "Use the suggested roles" brings the suggestion back.
3. **When the number of players changes**, Believers = players minus special roles, but never below 0 or above 12. Joining, leaving, being sent out, bots, and the key holder becoming a spectator all count. With fewer than 6 players the mix is for 6, as today.
4. **An edit by hand** does not move the Believers. The Roles screen says "2 too many" or "1 missing", as today.
5. The mix stays for the next game, and when the key moves, as today.

The example of section 1 under this rule:

| Players | Believers | Result |
|---|---|---|
| 7, as set by hand | 3 | "3 too many" |
| 8 | 1 | "There are too many Red players for so few Blue." |
| 9 | 2 | The same: 5 Blue and 4 Red, and Samson needs 3 more Blue |
| 10 | 3 | The same: 6 Blue and 4 Red |
| 11 | 4 | Fits: 7 Blue and 4 Red |

So a mix is only ever refused, never replaced, also if it does not fit at the number the key holder had in mind.

## 4. What people see

- **In the room**, if the mix does not fit, the reason stands above the buttons, on the key holder's phone and on everybody else's.
- **Start** stays gold and can be tapped. If the mix does not fit, "Are you there?" does not begin. A window opens: "The roles do not fit yet", the reason, "Change the roles" (opens the Roles screen) and "Close".
- With fewer than 6 players the button says how many are missing and is off, as today.
- **The reasons** are those of today, with these changes:

| Case | Text |
|---|---|
| Too many roles | "2 roles too many for 8 players." |
| Too few roles | "1 role is missing for 9 players." |
| Too few roles, and already 12 Believers | "2 roles are missing for 20 players. There can be 12 Believers at most." |
| No Priest, or more than 8 | "The game needs 1 to 8 priests." Only in this case; today it also appears for too many Believers |

## 5. "Start without them"

The Believers follow the number of those who answered. If the mix then fits, the cards are dealt. If not, nothing is dealt, everybody is back in the room, and the key holder reads: "Without Ben the roles do not fit." followed by the reason. The mix in the room is for everybody inside again. This is how set cards that do not fit [already behave](2026-12-30-set-cards-design.md).

The same check runs when a player leaves during "Are you there?".

Set cards keep their own rule: if fewer Believers are left than were set, the cards set last go back to "By chance", and the key holder is told.

## 6. How it is built

- `adapt(mix, n)` returns the suggestion only if there is no mix. Otherwise it returns the mix with the Believers of rule 3, whether it fits or not. It never replaces.
- `tidy()` uses `adapt()` when the number has changed, and never clears the mix. `S.fits` is no longer needed: `wrong(mix, n)` is asked each time.
- `deal()` checks `wrong()` before it deals.
- The server checks again at `start`. A page that is out of date cannot start a game that does not fit.
- Rooms saved by an older version need no change.

## 7. What breaks first when there is more of it

1. **Many special roles and few players.** The key holder sees a reason instead of a working mix. One tap on "Use the suggested roles" helps.
2. **Big rooms.** From 12 Believers on, each further player needs one more special role. The reason says so.

Traffic and storage do not change.

## 8. Tests

- The example of section 1 fails on today's code and passes afterwards: after each join all special roles are the same.
- For random mixes, and random joining, leaving and watching: no special role ever changes without an edit, and the Believers follow rule 3.
- Before the first edit, and after "Use the suggested roles", the mix is the suggestion for every number from 6 to 27.
- Start with a mix that does not fit: no "Are you there?", no game.
- "Start without them" with a mix that fits the rest, and one that does not.
- Each reason of section 4. 12 Believers, and one player more.
- `server/test/rules.js` expects "back to the suggestion" today. That line changes with this decision.
- On a real screen: the window and the reason in the room, on a small phone.

## 9. What changes in the game's design

Section 7.3, the sentence on people who come or go; section 8, "Start" and "The deal".
