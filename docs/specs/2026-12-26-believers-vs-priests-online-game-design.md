# Believers vs Priests online: the design

26 December 2026. **The owner said yes: "Build the game now." The first version is built and runs on one computer. It is not online yet.** Where the program differs from a sentence below, section 15 says so.

## For the owner: this page is enough

**What you get.** One link. 6 to 27 friends open it on a phone or a computer, type a name and walk into the one room. The game deals the cards, leads the night, runs the votes and counts. So everybody plays, you too. It is free, and it looks like the mockup.

**What is not there yet:** the microphone. In the first version people type. Whoever wants to talk opens a group call next to the game. Voice messages come second, the live microphone third.

**Your answers to my three questions**

1. **Nobody plays from mainland China, or on an office or school network.** The free address is blocked in China, and some offices and schools block it too. If that changes, tell me.
2. **As many Red as Blue players are awake, but Jesus is about to rise: Red wins at once,** as on your cards. The price: with 9 to 12 players Jesus comes back in only 2 to 19 of 100 games, with 16 or more in about half. If you want the game to wait for Jesus one day, the suggested roles have to change too.
3. **All the priests are asleep and only Judas is left: Judas attacks alone.**

**What you have to do**

- At the start, about 30 minutes: make a free Cloudflare account (no card needed), connect it to this repository, and change two settings on GitHub. I send you the steps with the names of the buttons.
- Then open a first, almost empty test page on one iPhone and one Android phone, and let every friend open it once.
- Before the first real evening: one test game with at least 9 people.

The next page lists what I decided for you. The rest of this document is for building; you do not have to read it.

## My decisions

The cards, the script and our conversation left these open. You do not have to check them all. **Write the number if you want another answer.** In the text below, ★ and a number point back to this list.

**You will notice these in the first game**

4. Typing first, then voice messages, then the live microphone.
5. The first night already has an attack, as in your script, and the first day has a vote. With 12 players, the first friend to fall asleep then watches for about half an hour.
6. A tie, or most votes for "Nobody", sends nobody to sleep. There is no second vote.
7. After a vote everybody sees who voted for whom. You may vote for yourself.
8. When somebody falls asleep, the role stays secret until the end. Only Samson's is told, because Samson takes somebody along.
9. Sleepers can read everything that is public, but not write. There are no last words.
10. Caiaphas attacks together with the priests.
11. The Medium counts as Red, although the printed card says Neutral, and goes on attacking. From the next night on all attackers know who Samuel is.
12. King Saul looks Blue to Samuel. King Saul may ask every night, also after the Medium has come. Then it is only for show, so that nobody notices.
13. Jesus rises after every sacrifice, kiss and vote. Not after an attack on Jesus, and not when Samson takes Jesus along, unless the kiss has hit in the same round.
14. After the kiss Jesus can talk but not vote that day, and is asleep when the day ends. Everybody can then guess who Jesus is.
15. The third day gets its own Bible passage, Matthew 28:5-6. Everybody sees who is back, but the game does not say which of the two is Jesus. Whoever counts the days can tell.
16. If Jesus is asleep on night 3, Jesus never sees the list.
17. The suggested roles for each group size (section 7.3). Jesus is in from 9 players, because smaller games are mostly over before night 3. Big games have up to 8 Priests, more than your 5 printed cards.
18. The times: 30 seconds for every choice (the night, the questions at the end of the night, each special skill, Samson, the vote) and 5 minutes to talk. A part of the night ends 3 seconds after the last choice, and the vote starts 10 seconds after everybody is ready. The key holder can set all of these.
19. The talk ends early when more than half of those awake press "Ready to vote".
20. Whoever comes in first has the key, chooses the roles and starts. The key can be given away, and anybody can ask for it.
21. After Start everybody taps "I am here". Whoever does not gets no card.
22. No password. Whoever has the link can walk in.
23. Whoever comes after the start waits outside until the game ends.
24. Somebody whose phone is gone stays in the game and does nothing. The others can vote them to sleep. There is no button to leave a game.
25. More than half of the players who are there can stop a game.
26. If nothing changes for three rounds, or if nobody has won by day 40, the game ends without a winner.
27. Whoever owns the Cloudflare account could look up the cards.
28. When no phone has been there for 30 minutes, the game deletes everything.

**Small print, for those who like rules**

29. At night all choose at the same time, not one after the other as in the script. Whoever is attacked tonight can still use a skill tonight.
30. If two players have the same number of stones, the priests attack the one who has had at least that many for longer. Attackers see who belongs to them, but not who is Caiaphas or the Medium.
31. The attackers are not told when they attack Judas, Nicodemus or King Saul.
32. An accusation waits until Samuel checks that player. It does not work on Judas and Nathanael, and is used up all the same.
33. For King Saul, everybody whose card is not Priest is "not the one", also Caiaphas. The Medium is not told who King Saul is.
34. A visit or a kiss that misses is used up, also when Jesus is asleep.
35. Jesus is not told why nobody can be saved tonight, nor that Nicodemus turned Blue. A saved player is not told either.
36. If Jesus says yes to saving somebody, it counts even if the kiss hits later in the same night.
37. If Jesus wakes somebody who is not Blue, or nobody, the Blue player who has slept longest wakes.
38. Whoever wakes keeps the role. Used skills stay used, but Samson's and Stephen's work again.
39. Nothing stops Samson, neither Peter nor Jesus.
40. The game counts last, after Samson and after Jesus has risen. Sleeping players win with their side.
41. No answer means: nothing happens, and the skill is kept.
42. A game starts only if the roles fit together (section 7.3): for example Jesus only with Nicodemus, Judas only with Jesus, Caiaphas and King Saul only with Samuel.
43. The passage of the third night comes only if Jesus is in the game.
44. A name has at most 12 characters and cannot be just the name of a role. A real Peter writes "Peter W.".
45. Phones: iPhone 8 or newer with updates installed, and Android phones with an up-to-date browser.

**Decided by you:** a web game with GitHub's hosting; one room; pixel art; English; online with text chat or microphone; the game is the host and everybody plays; Jesus's list on night 3; special skills at the end of the night as a special event; this repository; Cloudflare as referee.

---

# For building

The owner does not have to read this part. "Cards" means the owner's printed role cards, "script" the owner's night script for a human host. Both stay on the owner's computer, because this repository is public. Technical calls without a star are mine as well.

## 1. What this is, and why

The owner has a printed werewolf game with Bible characters: 28 cards, and a script that one person reads aloud to lead the night. This project puts it online. Friends open one link, walk into one room and play. The game itself is the host, so the person who would otherwise read the script can play too.

My reading of the reason: play together without being in one place, and without anybody giving up their evening to be the host.

What makes it more than another werewolf app is the owner's own material: these characters, their skills, the Bible passages, and the special events at the end of the night. It is drawn as a pixel-art town at night, where every player is a lit window and a lamp goes out when somebody falls asleep.

**It has worked when** a group of friends finishes a game without anybody explaining or repairing anything, and wants to play a second one.

## 2. Goals, limits and failures

Goals:

1. 6 to 27 people play a whole game from one link, on phones or computers, without installing anything and without accounts.
2. The rules are those of the cards and the script. Where the two differ, the newer cards win: Jesus can save and Judas can kiss only from night 3, and Judas is not on Jesus's list. The one exception is the owner's own decision: the list comes on night 3, as in the script.
3. No player can find out a secret from the page, from the messages it receives, or from how long something takes. Section 7.8 says what everybody can work out by thinking, and that this is accepted. Two exceptions, by the owner's decision: a key holder who [sets cards](2026-12-30-set-cards-design.md) knows these cards, also when playing, and the spectator knows everything.
4. A locked phone, a reload or a lost connection never costs anybody their seat and never stops the game.
5. It is free: no paid service, no credit card.
6. It looks like the mockup, because it uses the same files.

Not in the first version: voice (section 11), more than one room, a password, accounts, scores, languages other than English and Simplified Chinese for the game's own words, sounds and music, computer players, a button to leave a game. The game is made for people who are not sitting next to each other. Side by side it works too, but a neighbour can see your screen.

It would be a failure, even if everything runs, if:

- anybody can learn a role they should not know, including the person who starts the game (except for the cards this person has set, and for the spectator);
- the evening depends on one phone, or on the owner's computer being on;
- new players need somebody to explain what to do;
- it treats the characters without respect. Players "fall asleep" and "wake"; nobody dies.

## 3. What exists already

The look is the mockup. The owner has seen it, and the one change asked for (special skills at the end of the night) is in it. The OK for this document counts for the look too. The real game loads the same files, with the additions of section 10:

| File | What it does |
|---|---|
| `assets/art.js` | draws every picture in code: people, windows, town, cards, icons |
| `assets/roles.js` | the 13 roles, and all passages and questions of the night, in English and Simplified Chinese |
| `assets/words.js` | every other text of the game in both languages, each with a code. `tools/build-review.js` prints all texts side by side |
| `assets/ui.js` | turns drawings into page parts; `UI.render` changes only what is different, so typed text and scroll positions survive an update |
| `assets/screens.js` | every screen as a function: plain data in, HTML out. It holds no rules. `SCREENS.show(element, name, data)` puts one on the page |
| `assets/ui.css`, `assets/fonts.css` | the look, and our own pixel letters |
| `mockup.html`, `tools/` | the mockup with sample data, and the script that packs it |

Every button says what it wants in `data-do` (for example `attack`, `use`, `done`), and every window in a wall has its seat number in `data-i`.

The screens were tested with 12 and 27 players at many phone and computer sizes in desktop Edge. The scripts for that are not in the repository yet. The screens were **not** tested on real phones, in Safari or in Firefox.

## 4. Fixed conditions

- The page is hosted on GitHub Pages, from this repository. GitHub Pages only hands out files; it cannot run a referee.
- The referee runs on Cloudflare's free plan.
- The repository is public. It holds no secrets, no private details, and not the owner's cards or script.
- The game's own words are English or Simplified Chinese; each player chooses on their own phone ([Simplified Chinese](2027-01-02-simplified-chinese-design.md)). Names and chat may be in any language and script.
- Phones ★45: iPhone with iOS 16.4 or newer, and Chrome, Edge, Samsung Internet or Firefox from the last two years.
- Plain JavaScript without a build step for the page, like the files that exist.

## 5. Ways to build it

A secret-role game needs a referee that knows every card and tells each phone only what that player may know. GitHub Pages cannot do that, so the question was where the referee lives.

| | Good | Bad |
|---|---|---|
| **A. A small free program on Cloudflare** (picked by the owner). It holds the room, deals the cards and keeps the clock | No player can see roles, not even the one who starts. No phone has to stay awake. Free, no card | A second free account. Its owner could look up the roles ★27 |
| B. A free Firebase database, and a spare tablet or laptop as referee | Only a database to set up | The spare device must stay on. Whoever controls it can see all roles |
| C. Phones only; the starter's phone is the referee | No account at all | That phone knows all roles, and the game ends when it locks. With many phones somebody will not get a connection |

Cloudflare could hand out the page as well, which would make one address instead of two. The page stays on GitHub Pages, as the owner asked; moving it later would be a small change.

## 6. An evening, from the link to the end

1. **The door.** Everybody opens the same link, types a name, picks a look and enters.
2. **The room.** Everybody sees who is there. One person has the key and can change the roles and the time to talk. With at least 6 people inside, the key holder presses Start, and everybody taps "I am here".
3. **The cards.** Everybody turns over their own card and presses Ready.
4. **The night.** The priests choose together, Peter guards, Samuel checks. From night 3, Jesus may save the chosen player. At the end of the night whoever has a special skill is asked whether to use it, and each one that is used becomes a special event, with its passage on every phone.
5. **The morning.** Everybody learns at the same moment who fell asleep and who is awake again.
6. **The day.** Everybody talks by typing, then votes. Whoever gets the most votes falls asleep.
7. Nights and days go on until one side has won. Then every window shows who was who, and "Play again" leads back into the room.

The steps, with their lengths ★18 and the screens of `assets/screens.js`. All lengths are starting values, kept together in one place so they are easy to change.

| Step | Length | Those who act see | Everybody else sees |
|---|---|---|---|
| Are you there? | until all have tapped, 20 s at most | | a small window with "I am here", on top of `room` or of the last `end` |
| Cards | until all are ready, 60 s at most | `role` | |
| Night, main part | 30 s; 45 s on night 1, and on night 3 if Jesus is in the game, because these open with a passage, and then never under 15 s | `priests`, `pick` (Peter, Samuel, whom Jesus wakes), `sees` (Jesus on night 3) | `idle` |
| The end of the night | 30 s | `save` (Jesus), `late` with the question (special skills) | `late`, waiting |
| Special event, one for each "Use it tonight" | two steps: 30 s to read and choose, then 3 s for the answer | `pick` with the passage on top; in the second step also `sees` for a new Medium | `late` with the passage |
| News | 8 s each; 15 s when Jesus rises | | `morning`, `rise` |
| Samson chooses | 30 s | `pick` | `late`, Samson's version |
| Talk | 5 minutes, or 1 to 10 as set in the room | `talk`, on a wide window `desk` | sleepers: `asleep` |
| Vote | until all have pressed Done, 30 s at most | `vote` | sleepers: `vote` without a choice |
| Votes are shown | 10 s | | `vote` with the result |
| End | until you press "Play again" | | `end` |

Every step at night has a **fixed length**, whether or not somebody acts, is asleep or has lost the connection. Otherwise the length would tell who is still in the game. Only the roll call, the cards, the talk and the vote can end early, because there everybody sees why.

**Whoever has finished** sees what everybody else sees in this step, with one line about their own choice, until the step ends. The same is shown to somebody who comes back in the middle of a step after acting.

**Ready to vote** ★19. During the talk every awake player can press "Ready to vote". When more than half of the awake players have done so, the clock drops to 20 seconds, enough for a last word. It does not wait for all of them, because one lost phone would hold everybody up. The others can still press it, and when everybody has, the vote starts 10 seconds later. It cannot be taken back.

**Ending early** (owner's decision, 2026-12-30). As soon as everybody who is asked has chosen, the part of the night ends 3 seconds later. The same goes for Samson's choice. The clock then gets shorter on every phone at once, and that message changes nothing else. A very short part can therefore tell that nobody was asked, for example because the owner of a skill is asleep; the owner knows this and prefers the speed.

**The times of the key holder** (owner's pick, 2026-12-30: [mockup](../mockups/times-of-the-key-holder.html)). On the screen with the roles, next to the minutes to talk: seconds to choose (30; 15 to 90 in steps of 5), wait when all are done (3; 1 to 10), vote starts after (10; 5 to 30 in steps of 5). They apply from the next game on. Everybody can read them. If the vote is set to start after more than 20 seconds, the clock also drops to that number instead of 20 when more than half are ready.

With quick players the main part of a night takes about 16 seconds, the end of the night 12 and each special skill 16. Expected length with the longer times of before of a game with 5 minutes of talk: 15 to 20 minutes with 6 to 8 players, 25 to 40 with 9 to 13, about 50 with 16, 65 with 20 and 80 with 27. One game in ten takes half as long again.

## 7. The rules

### 7.1 Words

- **Round** n is night n followed by day n. The game begins with night 1.
- **Asleep** means out, **awake** means in the game. "Wake" is only used for coming back.
- **Blue** and **Red** are the two sides. King Saul belongs to neither. "Believer" and "Priest" are roles, not sides.
- The **attackers** are the awake Priests, Caiaphas ★10 and the Medium ★11. If a night begins with none of them awake, Judas is the attacker, if awake ★3. Otherwise there is no attack.
- **Level** means: the same number.
- At night a choice can only point at **another player who was awake when that night began**. The one exception is Jesus choosing whom to wake.
- **No answer** ★41 means: nothing happens, and a skill that can be used once is kept. A window that was tapped but not confirmed is no answer. Only stones and votes count as they lie when the time runs out.

### 7.2 The roles

| Role | Side | What it does |
|---|---|---|
| Jesus | Blue | Night 3: sees the list. From night 3: may fall asleep in place of tonight's target. Rises on the third day after sacrifice, kiss or vote, and wakes a Blue player too |
| Samuel | Blue | Every night: checks one player, sees Red or Blue |
| Peter | Blue | Every night: guards one player. Never Peter, and never the same player two nights in a row |
| Samson | Blue | On falling asleep by the vote or by the attack: takes one awake player along |
| Stephen | Blue | If voted out on day n, the attack of night n+1 does nothing |
| Nathanael | Blue | Always looks Blue to Samuel |
| Believer | Blue | No skill |
| Priest | Red | Every night: attacks together with the other attackers |
| Caiaphas | Red | Attacks with the Priests ★10. Once, on any night: accuses a player, who looks Red the next time Samuel checks them (never Judas or Nathanael ★32) |
| Judas | Red | Acts alone; no attacker knows Judas. Once, from night 3: the kiss, to find Jesus. Always looks Blue to Samuel. Attacks only when no other attacker is left ★3 |
| Nicodemus | Red until converted, then Blue | Acts alone. Once, on any night: the visit, to find Jesus. If it is Jesus: Blue for good |
| King Saul | neither | Every night: points at one player. The first Priest found this way becomes the Medium. After that it is only for show ★12 |
| The Medium | Red ★11 | Never dealt. A Priest who was found by King Saul. Sees who Samuel is, and goes on attacking |

**Special skills** are King Saul's, Nicodemus's, Judas's and Caiaphas's. They are asked for and used at the end of the night (owner's decision).

### 7.3 Which roles are in a game

The game suggests a mix for the number of players. The key holder may change it. A game can start when all of this is true ★42; otherwise the Roles screen says in one sentence what is missing:

- 6 to 27 players, and as many cards as players;
- 1 to 8 Priests, up to 12 Believers, at most one of each other role;
- at least two more Blue than Red, and at least three more if Samson is in the game. Nicodemus counts as Red here, King Saul not at all;
- Jesus and Nicodemus only together, Judas only with Jesus, Caiaphas only with Samuel, King Saul only with Samuel.

If people come or go after the key holder changed the mix, only the number of Believers follows. If the result breaks one of these conditions, the game says why and does not start; it never replaces the mix ([design](2027-01-02-keep-my-roles-design.md)). With fewer than 6 people inside, the room and the Roles screen show the mix for 6.

**Suggested mixes** ★17. P = Priests, B = Believers.

| Players | Roles |
|---|---|
| 6 | Samuel, King Saul, 1 P, 3 B |
| 7 | Samuel, Peter, Samson, Caiaphas, 1 P, 2 B |
| 8 | as 7, with 3 B |
| 9 | Jesus, Nicodemus, Samuel, Peter, Samson, 2 P, 2 B |
| 10 | as 9, plus King Saul |
| 11 | as 9, plus Judas and Stephen |
| 12 | as 11, with 3 B |
| 13 | as 12, plus King Saul |
| 14 | as 11, with 3 P, 4 B |
| 15 | as 14, plus King Saul |
| 16 | as 11, with 4 P, 5 B |
| 17 | as 16, plus King Saul |
| 18 | as 11, plus Caiaphas, with 4 P, 6 B |
| 19 | as 18, with 7 B |
| 20 | as 19, plus King Saul |
| 21 | as 18, plus Nathanael, with 5 P, 7 B |
| 22 | as 21, plus King Saul |
| 23 | as 21, with 6 P, 8 B |
| 24 | as 23, plus King Saul |
| 25 | as 21, with 7 P, 9 B |
| 26 | as 25, plus King Saul |
| 27 | as 21, with 8 P, 10 B |

In computer games of these mixes, played with the rules of this document, Blue won 45 to 55 of 100. If everybody is new, Red is stronger and Blue wins about 34 to 45. This rests on a guess about how friends play, so the numbers are a starting point. With 6 to 8 players there is no Jesus, because many of these games are over before night 3. King Saul (6 players) and Caiaphas (7 and 8 players) see to it that also a small game has a special event at the end of the night.

Before night 1 everybody sees which roles are in the game and how many of each, never who has them. These numbers stay as they were dealt, also when a Priest becomes the Medium or Nicodemus turns Blue.

### 7.4 The night

**Main part.** Everybody chooses at the same time ★29. Nobody falls asleep before dawn, so whoever is attacked tonight can still use a skill tonight ★29.

- Night 1 opens on every phone with the first passage, night 3 with the third-night passage if Jesus is in the game ★43. Whoever has something to do reads it first and then "opens their eyes".
- **The attackers** see who belongs to them, not who is Caiaphas or the Medium ★30, and can write to each other, only during this part. Each lays one stone on a window and can move it; the others see it at once. "Attack" locks it. When time runs out, the stones count as they lie, locked or not. The player with the most stones is attacked; if two or more are level, the one of them who was chosen first and has had a stone ever since (owner's decision, 2026-12-30). No stones, no attack. They may choose any awake player who is not an attacker. If that player is Judas, Nicodemus or King Saul, the game says nothing, before or after ★31.
- **Judas as the only attacker** ★3 gets the same screen, reads that all the priests are asleep, and may choose any other awake player.
- **Peter** chooses whom to guard. The choice is final. If Peter guarded nobody last night, everybody else can be chosen.
- **Samuel** chooses whom to check and sees the answer at once. The first line that fits counts:
  1. Judas or Nathanael: Blue, even if accused ★32.
  2. Accused on an earlier night, and not checked since: Red.
  3. Red when this night began (also the Medium, also Nicodemus if not converted): Red.
  4. Everybody else, King Saul too ★12: Blue.
- An accusation waits until Samuel next checks that player, even if Caiaphas is asleep by then. That one check uses it up, whatever it showed ★32.
- **Jesus on night 3**, if awake, sees everybody else as Red or Blue, without roles. Red are at that moment: Priests, Caiaphas, the Medium, and Nicodemus if not converted, awake or asleep. Everybody else looks Blue, also Judas and King Saul; the screen says so if they are in the game. An accusation by Caiaphas does not fool him. He is not told who Samuel is (the owner's decision of 30 December 2026, unlike the printed card). If Jesus is asleep on night 3, the list is not shown later ★16. By day he can light these colours up again: [My marks](2026-12-30-my-marks-design.md).
- **Jesus on the night before rising** chooses which sleeping Blue player to wake (7.5).

**The end of the night.** One step with two kinds of questions, asked at the same time:

- **Jesus is asked**, from night 3. If tonight's attack would put another player to sleep, and Jesus is awake, Jesus sees that player's name and may say yes. The screen adds that the attackers will then know who Jesus is. In every other case (no attack, guarded, Stephen's effect, or the attack is on Jesus) it only says that nobody can be saved tonight, not why ★35. After a yes, Jesus falls asleep at dawn in that player's place. The player is not told ★35.
- **The special skills.** Whoever is awake and still has a special skill is asked: "Use it tonight" or "Not tonight". Judas is asked from night 3. King Saul is asked every night, also after the Medium has come ★12; otherwise the first night without that passage would tell everybody that it has worked.

This step takes place on every night from night 3 on if Jesus is in the game, and on every night on which at least one special skill that was dealt is not used up yet. King Saul's is never used up. Whether the owner of a skill is awake makes no difference to the step itself, only to how soon it ends (see "Ending early").

**Special events.** One for each "Use it tonight", in this order: King Saul, Nicodemus, Judas, Caiaphas. Every phone shows the passage of that skill, so everybody knows which skill is being used, but not by whom and with what result (owner's decision: a special event). Only the player who acts chooses and gets the answer:

- **King Saul** learns whether the player "is the Medium now" or "is not the one". Anybody whose card is not Priest is "not the one", also Judas, Nicodemus and Caiaphas ★33. If it worked, that Priest is the Medium from this moment and sees the vision, with Samuel's name, on their own phone during the 10 seconds of the answer, also if Samuel is asleep. On all other phones this looks like any other event. King Saul learns nothing more, and the Medium is not told who King Saul is ★33. From the next night on, all attackers see Samuel's window marked ★11. Once the Medium has come, King Saul's choice changes nothing, and King Saul's phone says so.
- **Nicodemus** learns whether the player is Jesus. If yes, Nicodemus is Blue from this moment. Jesus is not told ★35. If not, the visit is used up and Nicodemus stays Red.
- **Judas** learns whether the player is Jesus. If yes, Jesus is on the cross. If not, the kiss is used up.
- **Caiaphas** gets the accused confirmed. The accused is not told.

If the time runs out without a choice, the skill is kept, and the question comes again the next night. Everybody can tell from this that no choice was made; that is accepted.

**The cross.** If the kiss hits on night n:

- Jesus is told when the talk of day n opens, can talk but not vote on that day ★14, and falls asleep after the vote, if still awake.
- Jesus may fall asleep earlier in that round: by a "yes" given in the same night, because Jesus was asked before the kiss ★36, by the attack, through Samson, or by the vote.
- However Jesus falls asleep in that round, Jesus rises three rounds later ★13.

### 7.5 Dawn

In this order:

1. **The attack.** It does nothing if Stephen was voted out the day before, or if Peter guards the target. Otherwise the target falls asleep, or Jesus in their place.
2. **Samson**, if Samson fell asleep by the attack. The game says who Samson was. Samson has 30 seconds to take any awake player along. No answer: nobody. Neither Peter nor Jesus can prevent it ★39.
3. **Jesus rises**, if this is the third round after falling asleep: asleep in round n, awake at the dawn of round n+3. The companion wakes too. Everybody reads a passage and sees both names in alphabetical order ★15.
4. **The count** (7.7).

Whenever somebody falls asleep, at dawn or in the evening, everybody sees the name, not the role and not the cause ★8. If nobody falls asleep, that is said too.

More about Jesus rising:

- It happens every time Jesus falls asleep by sacrifice, by the kiss or by the vote ★13. After an attack on Jesus, or when Samson takes Jesus along, it does not happen, and Jesus stays asleep for the rest of the game, unless the kiss has hit in the same round (7.4).
- The companion must be another Blue player who was asleep when that night began. Jesus can choose any sleeper except those on the list Jesus saw on night 3, also if Nicodemus has turned Blue since then, because Jesus is not told. If Jesus slept on night 3 and never saw the list, every sleeper can be chosen: closed windows would tell who is Red. If nobody can be chosen, the screen only says so.
- If the chosen player is not Blue, or nobody was chosen, the Blue player who has slept longest wakes ★37. What counts is the last time a player fell asleep. All who fell asleep at the same dawn, or on the same evening, are level; of them the one with the lowest seat number wakes. Nicodemus, if converted, is a Blue player here.
- If no other Blue player was asleep when that night began, Jesus returns alone.
- Both keep their roles, talk and vote that day, and act from the next night. Skills that were used stay used. Samson's and Stephen's can happen again ★38.

### 7.6 The day

- **Talk.** Awake players write. Sleepers read ★9. It opens with the news as notes in the chat. The chat keeps all days of the game. At night and during the vote nobody can write to everybody.
- **Vote.** One vote every day ★5. Every awake player except Jesus on the cross chooses one awake player, also themselves ★7, or "Nobody". The choice can be changed until Done is pressed; Done works only after a choice. When the time runs out, the choice counts as it stands, and whoever has chosen nothing is not counted. Until the end everybody only sees how many of all awake players are done. Jesus on the cross presses Done without a choice and is counted there like everybody else, so that the number gives nothing away.
- **The result.** The player with the most votes falls asleep. If two are level at the top, or if "Nobody" has the most or is level with the most, nobody falls asleep ★6. All votes are then shown with names ★7: the result screen names those who voted for the player who falls asleep, and a note in the chat lists every vote. Jesus on the cross stands with those who chose nothing. From then on everybody can guess who Jesus is; that is accepted ★14.
- **After the result.** Samson, if voted out, takes somebody along, as at dawn. Then Jesus falls asleep if on the cross and still awake. Then the count.
- If Stephen is voted out on day n, the attack of night n+1 does nothing, whomever the attackers choose. Nobody is told why. It has no effect if Stephen falls asleep in any other way.

### 7.7 The end

**The count** happens twice in a round, at dawn and after the vote, each time after everything else ★40. Only awake players count.

1. No Red player awake: Blue wins.
2. Otherwise, at least as many Red as Blue players awake: Red wins, even if Jesus would rise at a later dawn ★2. Whoever wakes at this very dawn is counted.
3. Otherwise the game goes on.

King Saul counts for neither side.

**Who has won:**

- Blue wins: all Blue players, awake or asleep ★40, and Nicodemus if converted. Jesus only if Nicodemus is converted.
- Red wins: all Red players, awake or asleep, and Nicodemus if not converted. King Saul only if the Medium has come and both the Medium and King Saul are awake.

**Without a winner** ★26. If nobody falls asleep and nobody wakes in three rounds in a row, or if nobody has won after the vote of day 40, the game ends without a winner. Both are checked in the evening after the count. On a day when this can happen, the vote screen says so.

At the end every role is shown, and one line each for Jesus, King Saul and Nicodemus if they were in the game: whether their own condition was met, and on which night.

### 7.8 Who may know what

| Who | May know |
|---|---|
| Everybody in the game | names, looks, who is awake, which roles are in the game and how many of each, the step and its time, passages, the news, the votes after they are shown, how many are ready or want to stop, and by day who has lost the connection |
| Each player | their own card, their own answers and notes, their own seat code |
| Attackers | each other without roles, their stones, their messages, and Samuel once the Medium has come |
| Judas as the only attacker | also that no other attacker is awake |
| Jesus | who is Red and who is Blue, as on night 3; the name of the one who can be saved; the cross; when Jesus rises |
| Sleepers | what everybody knows, and what they knew before. Jesus also gets the choice of the companion |
| A key holder who has set cards | in the room, which cards they set for whom. In the game nothing reminds them, and nobody else is told |
| The spectator | everything: all cards, all choices, the whispers. They cannot act, vote or write |
| Somebody at the door | whether a game is going on, which day it is, how many of how many are awake; otherwise how many are inside; whether a name is free |

Nobody is told that they were checked, guarded, saved, accused or visited.

What players can work out, and that is accepted: everybody can tell who Jesus is after the cross, and nearly always when Jesus rises, by counting three days back. The attackers can tell when somebody else falls asleep than the one they attacked. Jesus can tell from who wakes whether the chosen companion was Blue, and from the length of the list whether Nicodemus is already converted.

Whatever a player learns in secret is also written on their own card as a note ("Night 2: Ben looked Red"), so nobody has to remember it, and a reload loses nothing. In the talk and the vote a switch lights it up on the windows: [My marks](2026-12-30-my-marks-design.md).

## 8. The room, and coming back

- **One room, one address, no password** ★22.
- **Names** have 1 to 12 characters. Two people inside cannot have the same name; capital letters, spaces, dots and accents make no difference. "You", "Nobody" and the names of the 13 roles, in English and in Chinese, need an addition, as in "Peter W." ★44, or "Samuel fell asleep" would sound like the role.
- **Name and look** can be changed until the cards are dealt. The place in the list and the key stay.
- **Being away.** Whoever locks the phone or looks at another app stays on the list for 2 minutes, with a dark window and the word "away". After that they are off the list, and walk in again by themselves when the phone comes back, if the page is still open.
- **Sending somebody out.** In the room, the key holder taps a window, also a dark one, and chooses "Send out of the room" ([mockup](../mockups/send-out-of-the-room.html)). The other phone goes back to the door and says why. It can walk in again, but not by itself. During a game nobody can be sent out.
- **The key** ★20 belongs to whoever came in first. The holder can give it to somebody else by tapping their window. Everybody else has a button "Ask for the key": the holder then has 20 seconds to answer "Keep it"; without an answer the key moves to the one who asked. This can happen once a minute. If the holder is off the list, the key goes to whoever has been inside longest. The key only matters in the room; during a game nobody has special rights, except that a key holder who chose to be the spectator watches. When the key moves, set cards and "Spectator" are forgotten.
- **Start** ★21 first asks every phone in the room "Are you there?". When all have tapped "I am here", the cards are dealt. If somebody has not after 20 seconds, the key holder sees who it is and chooses "Start without Ben", or "Wait", which asks for another 20 seconds. If the key holder does not choose within 20 seconds, or if fewer than 6 have tapped, everybody is back in the room and nothing has started. Whoever has not tapped gets no card and keeps their place for the next game. The number of cards adapts as in 7.3; if the roles then do not fit, nobody gets a card and the key holder reads why.
- **The deal.** Seats are given out in the order of the list, cards by chance, except for [cards that the key holder has set](2026-12-30-set-cards-design.md). A key holder who watches gets no seat. Then the door is closed. Whoever comes later reads that a game is going on, which day it is and how many are awake ★23. When the game ends, the door opens by itself.
- **A lost connection during a game** changes nothing: the player counts as awake, and simply does not act ★24. A small sign on their window shows it, only during the talk and the vote, and only for somebody who has been without a connection for a whole minute of this day. At night nothing shows it and no phone gets a message because of it. Otherwise the attackers could see who does not need the phone at night, and that Samuel and Peter do.
- **Coming back** on the same phone and browser happens by itself. On another phone or browser it takes the seat code, 6 letters and digits. A small button on the panel with your card shows it alone, never together with the role, so that a picture of the card does not give the seat away. If a seat is open in two places, the newest one plays. The older one closes the card, says so, and offers "Play here"; it does not connect again by itself.
- **Stopping a game** ★25. On the panel with your card there is a small "Stop this game", which can be taken back. As soon as one player agrees, every phone shows a line under the top bar: "1 of 9 want to stop this game", without a name. The second number is the number of all players, never how many phones are there. The game ends without a winner, and with all cards shown, when more than half of the players agree who had a connection during the last 2 minutes. This is only counted when somebody taps, never when a connection comes or goes, and it starts from zero every night.
- **After a game** everybody who played is in the room again at once, with the same key holder, the same roles and the same time to talk. "Play again" only closes the end screen. "Are you there?" also appears on top of the end screen, so nobody misses the next game by reading. The end screen is made once from the finished game and is never built again from later cards. When the next cards are dealt, it goes away.
- **Nobody there.** While no player of a running game is connected, the clock stands still; it goes on with the time that was left as soon as one is back. After 30 minutes without any phone the room is emptied and everything in it is deleted ★28. Cloudflare can restore the storage of the last 30 days, which only the owner of the account could do, with a changed program.
- The first time a phone enters the room, "How to play" opens by itself.

## 9. How it is built

### 9.1 The parts

```
  phones and computers                         GitHub Pages
  the page: pictures, letters, screens  <----  files from this repository
        |
        |  one connection that stays open (WebSocket)
        v
  Cloudflare Worker  ---->  the room (one Durable Object)
                            cards, choices, clock, chat;
                            sends every phone its own view
```

- **The page**: `index.html` at the top of the repository, the files in `assets/`, and one new script that connects, shows what the server sends, and sends what the player does. The server's address is in one small settings file. An empty file `.nojekyll` makes GitHub hand out all files as they are.
- **The server**: a folder `server/` in the same repository. It has four separate parts, so each can be understood and tested alone:
  1. **the rules**: a plain function that takes the state of a game and one action (or "time is up") and gives the next state. It knows nothing about Cloudflare, connections or clocks, and gets its random numbers from outside;
  2. **the views**: a function that takes the state and one player and gives what that player's phone may show;
  3. **the room**: the Durable Object. Connections, seats, the clock, saving;
  4. **the entrance**: the Worker. It checks where a connection comes from and passes it on to the one room.
- Role names and sides have one source for page and server: `assets/roles.js`. Its Medium must become Red first (section 10). The one side that changes during a game is Nicodemus's.
- The version of Cloudflare's tool is fixed in `server/package.json`.

### 9.2 The server decides which screen a phone shows

The server sends each phone the name of a screen and its data, in the shape `assets/screens.js` already takes. So there is one place that decides what a player may know, and it is not on the phone.

The page itself keeps only: what is chosen but not yet sent; whether the card is open, and in the Cards step turned over; which passage or small window has been closed; name and look at the door; the Roles page; the letters; the ticking clock; the switch and the guesses of [My marks](2026-12-30-my-marks-design.md). A new view of the same step changes none of this. A new step closes the card, the passage and the small windows, and forgets what was chosen but not sent.

Phone to server, as JSON, at most 2 KB each:

| Message | Meaning |
|---|---|
| `hello` with the page's version (now 2) and, if there is one, the seat's secret token | always the first message |
| `enter` with name and look | at the door, or from inside to change them; the place in the list stays |
| `back` with a seat code | at the door |
| `mix`, `minutes`, `pace`, `start`, `give` with a place in the list | key holder only. `mix` is the whole mix, sent at every tap; `pace` names one time and its new number of seconds |
| `set` with a place in the list, the name in it and a role, `watch` with yes or no | key holder in the room only: set a card, or no role for "by chance"; be the spectator |
| `ask`, `here` | ask for the key; "I am here" |
| `pick` with a seat, or nobody | a choice that others may see or that counts when time runs out: stones of the attackers, votes |
| `do` with the name of the button and, where needed, a seat | everything final: ready, attack, act, save, use, keep, sleep, done, vote (ready to vote), stop, replay |
| `say` with a text of at most 240 characters | talk or whisper, whichever is open |
| `alive` | a sign of life: every 25 seconds, and at once when the page becomes visible or the phone has a network again. It is answered at once |

These buttons stay on the phone: how to play, look, letters, invite, reading a card, opening the own card, turning it, "Open your eyes", opening Roles, and Done or Back on the Roles screen.

Every view carries a **step number** that goes up with each step of the game, and every message about the game repeats it, `say` too. Whatever belongs to an earlier step is dropped. A tap that arrives too late therefore cannot count for the next step, and a late whisper is never shown in the talk. The talk stays the same step when its clock drops to 20 seconds.

Server to phone:

| Message | Meaning |
|---|---|
| `view`: screen, data, step number, the server's time, when the step ends, how long it is in all | always the whole view, never a list of changes, so a phone that missed something is right again at once |
| `chat`: new lines, each marked as talk or whisper | whispers go only to the attackers and have their own numbers. After connecting: all notes of the game, the newest 300 typed lines of the talk, and in the main part of the night this night's whispers |
| texts | never a sentence, but a code of `words.js` and its values, for example `{ k: 'note.look', round: 2, name: 'Ben', side: 'red' }`. The phone makes the sentence. A code and its values tell no more than the sentence |
| `no` with a reason | name taken, name not allowed, room full, wrong code, too fast |
| `moved`, `old` | this seat is now open elsewhere; this page is out of date |

### 9.3 Clock, saving and restarts

- Each step has one end time, kept by the server. The page draws the lamp and the time left from that end time and the server's clock, never from a countdown of its own.
- A Durable Object has only **one** alarm, and setting a second one replaces the first. All due times (end of the step, somebody away for 2 minutes, the key, the empty room) are therefore kept in a list, and the alarm is always set to the earliest. No other timers are used. Errors inside the alarm are caught and a new alarm is set.
- An alarm can come late, so any message that arrives after the end time also moves the game on, and a phone that has heard nothing for 2 seconds after the end asks the server. Moving on is safe to try twice.
- Every accepted action is saved before anybody is told about it. The server can then be restarted at any moment without losing the game. All connections drop in that case and the phones come back by themselves.
- Connections use Cloudflare's hibernation, so a quiet room costs nothing. Nothing may live only in memory. `alive` is answered by Cloudflare itself without waking the program, which can ask later when it last came. A phone without a sign of life for 60 seconds counts as lost.
- The saved game carries the number of its format. A new program that finds a game it cannot continue ends it without a winner and says so.

### 9.4 The page and difficult phones

- A phone that locks loses its connection. The page connects again as soon as it is visible, and after a short wait that grows and varies if that fails.
- The page does not trust the browser to report a loss; older iPhones never do. If `alive` gets no answer within 5 seconds, it counts the connection as lost, closes it and opens a new one.
- Without a network it goes on trying and does not reload. Only if an ordinary request to the server succeeds and a new connection still hangs 5 seconds later does it reload itself, at most once a minute. Newer iPhones have an open bug where this may be needed (WebKit 308073, so far only reported for local addresses). First the request, then the connection, never both at once (WebKit 302823).
- What was typed or chosen but not sent survives a reload. A typed line stays in the field until the server has taken it.
- While there is no connection, the screen says "Connection lost" and shows the last picture behind it.
- It asks the phone to keep the screen on, first at a tap (Enter, "I am here", Ready). It asks again when the page becomes visible and at every tap as long as the screen is not being kept on, because iPhones before iOS 17, and every iPhone after a reload, only accept a tap. A refusal changes nothing else.
- Name, look, choice of letters and the seat's token are kept in the browser, under names that begin with the game's name. If the browser refuses to keep them, the game still works, and the seat code is the way back. Safari forgets them after 7 days without a visit.
- Many chat apps open links in a small browser of their own, which does not share its storage with Safari or Chrome. The door then says: "Open this page in Safari or Chrome, so that you do not lose your seat."
- On windows at least 1000 pixels wide the talk uses `desk`. All other screens stand in the middle, 480 pixels wide at most.
- Files carry a version in their address, because GitHub Pages lets browsers keep them for 10 minutes. The server knows the oldest page version it still understands. A page that is too old reloads once; if it is still too old, it says that a new version is on its way and tries again every minute.
- For testing, `?seat=2` gives each browser tab its own seat. This, like every other switch for testing, works only when the page runs on the builder's own computer (localhost).

### 9.5 Keeping secrets

1. A view is built from nothing by naming each thing the player may know. It is never the whole state with parts removed.
2. What arrives on a phone is already clean; hiding or sorting on the page protects nothing. Names of those who fall asleep or wake come in alphabetical order, Jesus's list in seat order with the same mark for all.
3. **A phone gets a message only when its own view has changed.** If Samuel acts, no other phone receives anything. Otherwise somebody watching the messages could count who acts at night.
4. The server checks every action: right seat, awake, right step, right role, allowed target, not done yet. Anything else is ignored.
5. The seat's token is long and random, travels in the first message and never in an address, and is never sent to anybody else.
6. A seat code has 6 characters without look-alikes (no 0, O, 1, I, L), new for every game. At most 5 wrong codes a minute from one network address.
7. Cards are dealt with the server's cryptographic random numbers.
8. The server writes no roles, tokens, codes, names or messages to its log. Cloudflare's own request log is switched off, because it records visitors' addresses. GitHub records the address of everybody who opens the page; that cannot be switched off.
9. Everything players type is treated as text, on the server and on the page. The server limits lengths and removes invisible control characters, but keeps the joining characters that emoji and some languages need.
10. Connections are only accepted if the browser names the game's page as sender. This keeps other websites out, not somebody with a program of their own. At most 40 connections without a seat at a time; a valid token always gets in and replaces the seat's old connection.
11. A player can send at most 5 chat lines in 5 seconds and 20 in a minute. A line over that is not taken and stays in the field with "One moment". Whoever sends more than 60 messages of any kind in 10 seconds is disconnected.

What this cannot prevent: friends who tell each other outside the game; one person who enters twice, under two names (before the start there must be as many windows as people); somebody who uses up the day's free limit with a program; and the owner of the Cloudflare account, who could look up the stored cards ★27.

### 9.6 Costs

Everything fits Cloudflare's free plan, which needs no card. When a daily limit is reached, it stops until 00:00 UTC instead of charging.

| Limit per day | A 90-minute game with 27 players |
|---|---|
| 100,000 requests | about 1 %, because 20 incoming messages count as 1. If Cloudflare should not apply this to the free limit, about 13 % |
| 13,000 GB-seconds of running time | at most about 5 % |
| 100,000 rows written | about 15 %, as long as one action writes at most two rows |
| 5 million rows read | about 2 %, as long as the chat is not read again at every wake-up |

Signs of life and the views last sent are never saved; the server compares the views before and after an action instead. One message or alarm should need no more than about 5 ms of computing with 27 players, because the free plan promises only 10. This is measured.

## 10. What changes in the screens

The mockup stays as it is, apart from these additions. They follow its look and its short, plain sentences. The quoted sentences are suggestions.

**After your own part is done** you see what everybody else sees, with your own line:

| Who | Screen | Line |
|---|---|---|
| Peter | `idle` | "You guard Kelly tonight." |
| Jesus, whom to wake | `idle` | "Tomorrow you rise. You want to wake Grace." |
| Jesus, saving | `late` | "You fall asleep in place of Amara." |
| special skill, asked | `late` | "Your moment comes in a few seconds." or "You keep your skill." |
| special skill, used | `late` with the passage | "Your part is done.", instead of "You cannot see who it is" |
| special skill, no choice made | `late` with the passage | "You keep your skill." |
| Samson | `late`, Samson's version | "You take Ben with you." |

**Screen by screen:**

| Screen | Addition |
|---|---|
| `enter`, `join` | Before the server has answered: "Knocking at the door" and no number of people; after 20 seconds: "This network does not let the game through. Try another one, for example mobile data." Messages: "Please type a name", "Please add something to this name, for example Peter W.", "That code does not fit any seat", "Too many tries. Wait a minute." While a game is going on: the day, and how many of how many are awake. In the browser of a chat app: the hint of 9.4 |
| `room` | "away" on a dark window. For the key holder: tapping a window offers the key and "Send out of the room"; for somebody away only the second. For the others: "Ask for the key". "The roles do not fit yet" instead of Start. A way back to the door to change name or look. With fewer than 6 people: "Roles for 6 players" |
| `roles` | Up to 8 Priests (now 5). One sentence that says what is missing. A row for the time to talk. Done always leads back to the room; a mix that does not fit only holds back Start. If Jesus is chosen with 8 or fewer players: "Many games of this size end before night 3" |
| `role` | When the night begins at the latest. The button that turns the card stays after Ready. After a reload the card is face down |
| walls | A second small sign for "no connection", in its own corner next to hood, key, eye or thumb, with words for screen readers |
| `idle`, `late` | For sleepers: "You are asleep. You can follow, but not act.", for Jesus due to rise with the day. `late` when all special skills are used up: "The night is almost over." |
| `priests` | The hood means "attacks with you", also for Caiaphas and the Medium. The whisper starts empty every night with a note that names all awake attackers. "When time runs out, your stone counts." After all have locked: "The attack is on Kelly." One attacker alone: "Priest, open your eyes. Who will you attack?" Judas alone: "Judas, all the priests are asleep. The attack is yours now." The mark on Samuel once the Medium has come |
| `pick` | Whom Jesus wakes: "If they are not Blue, or if time runs out, the Blue player who has slept longest comes back with you. If no Blue player is asleep, you come back alone."; if nobody can be chosen, `idle` with "Tomorrow you rise." Samson: the bar of the day, dawn colours in the morning and dusk colours in the evening. King Saul after the Medium has come: "The Medium is already here. This is only for show." Samuel, King Saul: their earlier answers as a note |
| `sees` | Jesus's list already has the passage at its top, so nothing lies on top of it. Every other window is lit red or blue, with a thumb |
| `save` | "The attackers will then know who you are." |
| `late`, Samson's version | The bar shows the day, the heading is "Samson falls", the line "Marco is Samson and may take one player along"; dawn or dusk colours; not "The end of the night" and not "You cannot see who it is" |
| `morning` | An evening version. The last sentence says what really comes next, and is missing when Samson chooses, somebody wakes or the game ends. "Samson takes nobody along." "1 lamp is burning." After two quiet rounds: "If nobody falls asleep or wakes by this evening, the game ends without a winner." |
| `rise` | The new passage of the third day ★15 |
| `talk`, `desk` | Without voice: no speaker, no hand. In that place "4 of 10 are ready to vote" and the button "Ready to vote", then "You are ready". When the clock has dropped, also on `asleep`: "Last words. The vote is about to start." |
| `talk`, `desk`, `vote` | The button "My marks" for everybody who is awake: [My marks](2026-12-30-my-marks-design.md) |
| `vote` | Nothing chosen: "You have not chosen yet. Without a choice your vote does not count.", and Done is off. "Nobody" looks pressed when chosen. Sleepers: no buttons, and why. Jesus on the cross: "You are on the cross. Your vote does not count today.", and only Done. Waiting: "Votes drop when everyone is done or time runs out." Most votes for nobody. The warning of 7.7 |
| `asleep` | The last sentence depends only on the own card and the roles in the game. Jesus due to rise: "You rise on day 6." Jesus otherwise: "This time you stay asleep." Another Blue player in a game with Jesus: "Stay close: someone may wake you." Everybody else: "Stay and see how it ends." |
| `end` | Who was asleep when the game ended has no lamp; the role names stay bright for everybody. The reason in one sentence and the lines of 7.7. If your side won but your own condition was not met: "Blue wins. Your own mission was not reached: Nicodemus stayed Red." instead of "You lose". No winner; game stopped |
| card panel | How many of each role are in the game. "Seat code" and "Stop this game" as two small buttons. The code no longer stands above the card |
| small windows | They always lie on top, also of an open card. New: are you there; who is missing at the start; somebody asks for the key; seat code; open elsewhere, with "Play here"; page out of date; stop this game. On the cross: it opens with the talk, not over the news; if Jesus is already asleep by then: "You were kissed. You are already asleep and rise on day 7." "Connection lost" in the room: "Trying again. If it takes long, you walk in again by yourself." |
| all screens of the game | The line about stopping, under the top bar |
| chat | Notes (news and votes) stay on the page when older typed lines disappear. "One moment" next to a line that came too fast |
| "How to play" and `asleep` | "You can read everything, but not write or vote." instead of "listen" and "speak". "Some of the others act too" instead of naming Peter and Samuel. "In a call? Mute yourself at night, and when you are asleep." |
| notes after a skill | Judas after a hit: "They are on the cross. They cannot vote today, and will be asleep when the day ends." Caiaphas: "The next time Samuel checks them, they look Red. Judas and Nathanael always look Blue." |

**`roles.js`.** New paragraphs always come last on a card, because the skill question refers to its paragraph by number.

- The Medium: side Red (`camp: 'red'`, now `grey`). "You still attack with the priests." "Now the priests know the prophet", instead of "Red".
- Caiaphas: attacks with the Priests; Judas and Nathanael always look Blue.
- Judas: Jesus on the cross "can talk but not vote that day" (now "cannot act that round"). Wins whenever Red wins (now "or Red equals Blue"). "If no priest is awake any more, the attack is yours."
- Samuel and King Saul: King Saul looks Blue. King Saul: "After she has come, go on asking every night, only for show: if your passage stops, everybody can guess that she is here."
- Jesus: "Everyone sees who is back, but is not told which one is Jesus", instead of "Nobody else is told".
- A new passage for the third day, in our own words like the others, from Matthew 28:5-6.

## 11. Later: voice

The owner wants chat or microphone. It comes in three stages ★4, each finished and playable before the next begins. Stages 2 and 3 get their own short design.

1. **Typing** (this document). Whoever wants to hear each other can keep a group call open next to it. Nobody speaks at night, and whoever is asleep mutes themselves.
2. **Voice messages.** Up to 30 seconds, sent into the chat like a text, through the same server. No new account. Every browser that can records MP4 with AAC, which all phones can play. Firefox cannot, and its messages play on iPhones only from iOS 17.4. To be tried on real phones first.
3. **Live microphone**, one speaker at a time, as in the mockup: up to 12 players speak in turn, more raise a hand. Stream (getstream.io) looked best so far: free, no card, about 200 one-hour games with 27 players a month, but a second account, and only for browsers from spring 2025 on (iOS 18.4). Before deciding, compare it with Cloudflare's own sound service, which would need no second account.

What stage 1 must leave open for this: the parts `speak`, `floor` and the hand stay in the files, unused; and the server sends the page a setting that says which kinds of talking are on.

## 12. How we will know that it works

- **Rules.** Every rule of section 7 has a test. In addition, at least 100,000 random games are played through: each must end, never reach a state without a rule, and always satisfy the count in 7.7.
- **Secrets.** A test changes one hidden fact in a random game (a card, the cross, a conversion, the Medium, an accusation, a guard, a skill used or kept, a connection lost at night, a whisper), plays both games on with the same taps, and compares everything the other phones receive, and when, until the first moment at which 7.8 allows a difference. Every hidden fact and every kind of step is covered.
- **Whole evenings.** 27 simulated phones play complete games against the real server program on this computer, sped up. Some lose the connection, some come back on another "phone", some never act, some never press "Play again", and the server is restarted in the middle.
- **Screens.** The checks used for the mockup move into `tools/` and are repeated with the game's real data, for 1, 3, 6, 12 and 27 players: every button, many phone sizes, small windows, wide windows. They run in the Edge browser that is already on the computer.
- **Real phones.** At least one iPhone and one Android phone, in the first step of the work: open the link from inside the chat app the friends use, connect, lock, unlock, switch apps, come back, and write a line in Chinese with the phone's own keyboard.
- **A rehearsal** with at least 9 people, so that Jesus and a special skill are in the game.

## 13. The order of the work, and going live

1. **A test page at the final address.** It enters, connects, locks and comes back, and does nothing else. The owner tries it on an iPhone and an Android phone, and every friend opens it once. If somebody cannot reach it, we stop and decide: another network, or a paid address of our own.
2. The rules and their tests, without any network.
3. The whole game with the real screens and simulated phones.
4. The rehearsal, then the first evening.

**What only the owner can do**, in step 1, about 30 minutes. A step-by-step guide with the names of the buttons will be written for it. The almost empty server is in the repository before, because the connection fails without it.

1. On GitHub: make `main` the default branch, and let GitHub Pages show `main`, folder `/ (root)`. At the moment both point to an empty branch.
2. Create a free Cloudflare account, confirm the e-mail, and first of all change the account's part of the web address to a neutral name. Everybody will see it.
3. In Cloudflare, connect this repository. On GitHub choose "Only select repositories" and this one. The name must be exactly the one in the server's settings file. Production branch `main`, root directory `server`, build watch paths `server/*` and `assets/roles.js`, preview builds switched off.
4. Tell me the address. I write it into the page's settings file.
5. After up to 10 minutes, open the link on a phone, at home and without a VPN: the referee is created near the first visitor and stays there.

If GitHub says that `main` is not allowed to deploy, it is added under Settings, Environments, github-pages.

The game will be at `https://kiostz.github.io/believers-vs-priests/`.

**Later changes.** A change to one of the watched files goes online by itself. Nothing should go online from about 10 minutes before a game until it is over: Cloudflare lets the running program go on for up to 5 minutes and then changes it, in a quiet moment without anybody noticing, otherwise with a short break of all connections.

**Installing.** Before anything is installed on the owner's computer, the owner is asked. Needed for testing: Cloudflare's tool with its test plugin, and probably a maintained Node.js (24 or 26) instead of the present 25.

## 14. Left to the builder

- how the code is divided inside the four parts, and how the state is stored;
- the exact wording of small status lines, in the tone of the mockup;
- how long to wait between attempts to connect;
- how to recognise the browser of a chat app;
- which of Cloudflare's two ways to declare the Durable Object, as long as it is the SQLite kind (the free plan allows no other);
- the tools for testing;
- the order of the work after its first step.

## 15. The first version, 26 December 2026

**Built:** everything in sections 6 to 10. `index.html` and `assets/game.js` are the page, `server/src` is the referee. `server/local.js` runs the same referee on one computer without installing anything, for trying and testing, and `server/bots.js` adds simple computer players.

**Different from the text above**

- An attacker who has pressed "Attack" stays on `priests` until the part ends, and can go on writing and see where the attack goes.
- What an attacker has typed but not sent is thrown away when the night's main part ends. It never stands in the field of the open talk.
- Whoever acts in a special event gets the answer at once. It stays until "Close your eyes" or the end of the second step.
- Jesus learns of the kiss when the talk opens, also on the card.
- "How to play" says that cameras should be off in a group call, because they show who is busy at night.
- The scripts that checked the mockup's screens are still not in the repository.

**Added on 30 December 2026:** easy bots, see [their design](2026-12-30-easy-bots-design.md).

**Also added on 30 December 2026:** the key holder can set the cards of players, and can watch a game as spectator, see [the design](2026-12-30-set-cards-design.md).

**Tested:** `npm test` in `server` plays 20,000 random games next to a second, independent writing of section 7, looks for every secret of 7.8 in the messages, and lets 6, 12 and 27 simulated phones play whole evenings.

**Not tested yet:** the part for Cloudflare on the real Cloudflare (only with a stand-in for it), real phones, Safari, Firefox, and an evening with real people.
