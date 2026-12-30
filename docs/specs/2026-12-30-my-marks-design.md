# My marks: what you know, and what you guess: design

Status: approved and built on 30 December 2026.

Extends the [game's design](2026-12-26-believers-vs-priests-online-game-design.md). A "known mark" is something the game has shown this player. A "guess" is something the player has marked.

## 1. What it is for

- By day, players can see on the windows what they learned at night, instead of reading it on their card.
- Every player can keep track of whom they suspect.
- Jesus learns who is Red and who is Blue, and no longer who Samuel is.

Not included: guessing roles, sharing marks, marks at night, marks for sleepers and for the spectator.

## 2. Decisions

| Question | Decision | Why |
|---|---|---|
| What Jesus sees | Red or Blue for everybody, no roles | Owner's pick |
| Judas and King Saul | Look Blue to Jesus | Owner's pick. The cards make both look Blue to Samuel too |
| Caiaphas's accusation | Fools Samuel's next check, never Jesus | Owner's rule |
| When Jesus gets the marks | On night 3, if awake then | Owner's pick, and the rule on the card |
| Who has the switch | Everybody, because everybody can guess | A button for four roles only would give them away to anyone who glances at the screen |
| Guesses | Red or Blue, with a question mark | Owner's idea |
| Where guesses are kept | On the player's own phone | No other phone can ever receive them, and the server has nothing to save |

## 3. The switch

- A button "My marks" on the talk and the vote, for every player who is awake. It looks the same for all roles.
- It is off when a talk or a vote starts. Pressing it sends nothing to the server.
- While it is off, nothing on the windows shows a mark.

[Mockup](../mockups/my-marks.html)

## 4. Known marks

| Player | Sees |
|---|---|
| Jesus | From night 3 on, everybody else as Red or Blue |
| Samuel | Every player he checked, in the colour he was shown |
| King Saul | The Medium, once called up |
| The Medium | Samuel |

- **Jesus's marks are those of night 3 and never change.** Red are the Priests, Caiaphas, the Medium, and Nicodemus if he has not turned Blue. Everybody else is Blue. If the marks followed the game, he would see the moment Nicodemus turns Blue. If Jesus is asleep on night 3, he never gets them. If he falls asleep later and rises, he has them again.
- **Samuel's marks are what he saw, true or not.** Judas, Nathanael and King Saul are Blue, and an accused player is Red. If he checks somebody twice, the later answer counts. Correcting a false answer would betray Judas or the accusation.
- **How a mark looks:** red or blue light in the window, and a thumb down or up. The Medium has a moon and the word "Medium", Samuel an eye and the word "Samuel". Colour is never the only sign. A window whose lamp is out cannot light up, so there the sign stands alone.
- **Notes on the card** stay as they are, except for Jesus (section 6).

## 5. Guesses

- With the switch on, a tap on a window during the talk goes from no mark to "Red?", to "Blue?", and back to no mark. The window gets a coloured question mark, without the light of a known mark.
- A line says: "Tap a window to guess. Only you see it."
- Nobody can guess about themselves, or over a known mark. If a known mark comes later, it takes the place of the guess.
- During the vote the guesses can be seen but not changed, because a tap is the vote.
- With the switch off, a tap on a window during the talk does nothing, as today.
- Guesses belong to one game. They survive a reload, and are gone in the next game. On another phone, with the seat code, they are not there.

## 6. What changes for Jesus on night 3

- The screen shows every other window in red or blue light with a thumb. Samuel has no eye any more.
- The text names the Red players, as today. The sentence "... is Samuel" is gone. If Judas or King Saul is in the game, it says that he looks Blue.
- The note on his card reads "Night 3: Ann and Ben are Red."
- His card says: "You are shown who is Red and who is Blue. Judas and King Saul look Blue."

This differs from the owner's printed card, which also names Samuel. It is the owner's decision.

## 7. Who may know what

- The marks are part of the view of the talk and the vote, and are sent only to the player they belong to, whether the switch is on or off.
- A phone that has nothing to show gets no marks. Nobody else can see that, or whether a switch is on.
- Marks tell a player nothing that their card did not say already, except for the Blue lights of Jesus, which follow from his list.

## 8. How it is built

- **State** (`server/src/rules.js`): Samuel's answers are kept as seat and colour, next to the note that is written today. Jesus's list stays as it is and is the source of his marks. King Saul and the Medium need nothing new. A game that was running during the update has no answers of Samuel from before; his notes still have them.
- **The view** (`server/src/views.js`): one function `known(g, i)` gives the marks of one seat, by role. The talk, the vote and Jesus's night 3 use it. It never looks at accusations.
- **The page** (`assets/game.js`, `assets/screens.js`, `assets/ui.js`, `assets/ui.css`): the button, the marks, tapping during the talk on phones and on wide screens. Guesses are kept in the browser's storage under the seat code, which is new for every game, so old ones are recognised and deleted.
- **Texts:** Jesus's card in `assets/roles.js`, and the sample screen in the mockup.
- The numbers `?v=` in `index.html` go up.

## 9. What breaks first when there is more of it

1. **Balance.** Jesus can no longer protect or confirm Samuel, so Blue gets a little weaker. The bots play by chance and cannot measure this. If Red wins clearly more often, take one Priest out of the suggested mixes from 9 players on, or show Jesus who Samuel is again.
2. **Marking in big rooms.** With 27 players the windows of the talk slide sideways, so marking takes longer. If this hurts, open all windows on one page while the switch is on.
3. **Traffic.** Guesses cost nothing. Known marks add a few bytes to a view that is sent anyway.

## 10. Changes to the game's design when this is built

- Section 7, Jesus on night 3: no Samuel, everybody Red or Blue.
- Section 7.8: Jesus's row, and the marks.
- Section 9.2: what the page keeps by itself: the switch and the guesses.
- Section 10, the screens: `talk`, `vote` and `sees`.

## 11. Tests

- **Jesus:** the marks are right for every role; an accused player stays Blue; nothing changes when Nicodemus turns Blue or a Priest becomes the Medium later; none if he is asleep on night 3; back after rising. Samuel's name is nowhere in his view or his notes.
- **Samuel:** each kind of answer, true and false; the later answer counts.
- **King Saul and the Medium:** the mark appears with the Medium, and not before.
- **Everybody else:** no marks in any view.
- **Secrets:** the existing test, which changes one hidden fact and compares all other phones, also covers the marks. An accusation never changes a view of Jesus.
- **The page:** off at the start of each talk and vote; the order of taps; no guess on oneself or over a known mark; a tap in the vote is a vote; guesses after a reload and in the next game; the button is the same for every role; nothing is sent.
- On a real screen: talk and vote on a small phone with 27 players, the talk on a wide screen, and windows whose lamp is out.
