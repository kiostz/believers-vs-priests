# Simplified Chinese: design

Status: approved and built, 2 January 2027. The owner has reviewed the Chinese texts ([list](../chinese-review.html)). Not tried on a real iPhone or Android phone yet.

Extends the [game's design](2026-12-26-believers-vs-priests-online-game-design.md), which has English only. Build [the roles stay as set](2027-01-02-keep-my-roles-design.md) first: it changes sentences that are translated here.

## 1. What it is for

Every player chooses English or Simplified Chinese on their own phone. Friends with different languages play in the same room.

Not included: Traditional Chinese, other languages, translating what people type.

## 2. Decisions

| Question | Decision | Why |
|---|---|---|
| Where the switch is | Entry screen, room and "My card" ([mockup](../mockups/language-switch.html)) | Owner's pick. It can be reached at any time, also after a reload in a game, and takes no space from the game screens |
| Where text is translated | On each phone. The server sends a code and its values | Owner's pick, and how [Firebase](https://firebase.google.com/docs/cloud-messaging/customize-messages/localize-messages) and [Apple](https://developer.apple.com/library/prerelease/content/documentation/NetworkingInternet/Conceptual/RemoteNotificationsPG/PayloadKeyReference.html) translate notifications. Old notes change language too |
| Chinese letters | The phone's own plain font everywhere ([mockup](../mockups/chinese-lettering.html)) | Owner's pick. No download, easiest to read |
| Chinese wording | Written new by Claude, with the Protestant names of the Chinese Union Version (和合本) | Owner's pick. The owner reviews it before it goes online |
| First visit | A phone set to any Chinese starts in Chinese, all others in English | Default, confirmed by the owner |

## 3. The switch

- The button shows the other language: "中文" while the page is English, "EN" while it is Chinese.
- **Entry screen:** next to "Aa". **Room:** in the top bar, next to "?". **My card:** in the row with "Seat code". **Spectator:** in the top bar, because a spectator has no card.
- One tap changes everything on the page at once: also open windows, old notes, the news and the chat. What somebody is typing stays.
- The phone remembers the choice. The server and the other players never learn it.
- The page also sets its language (`lang`), so that screen readers and the browser treat it correctly.
- "Aa" still changes between pixel, plain and large. In Chinese, pixel and plain look the same for Chinese characters; digits and Latin names still change.

## 4. What is translated

| Text | Translated |
|---|---|
| Screens, buttons, windows, labels for screen readers, the page title | Yes |
| Role cards, Bible passages and their references, the questions of the night | Yes |
| Notes, news, votes, the end screen, the spectator's lines, reasons why a game cannot start | Yes |
| What bots say | Yes: it is the game's own text |
| Names of players and bots, what people type | No |

### Role names

灵媒 is the owner's pick: short, and it fits a player of any sex. The Union Version says 交鬼的妇人.

| English | Chinese | English | Chinese |
|---|---|---|---|
| Jesus | 耶稣 | Priest | 祭司 |
| Samuel | 撒母耳 | Judas | 犹大 |
| Peter | 彼得 | Caiaphas | 该亚法 |
| Samson | 参孙 | The Medium | 灵媒 |
| Stephen | 司提反 | Nicodemus | 尼哥底母 |
| Nathanael | 拿但业 | King Saul | 扫罗王 |
| Believer | 信徒 | | |

Blue is 蓝方, Red is 红方, Neutral is 中立. Asleep is 沉睡, never "dead": the game avoids that word in English as well.

Players cannot take these names, nor 你, 无人 and 扫罗, in the same way as the English ones today. Otherwise "撒母耳沉睡了" could mean a role or a player.

## 5. How it is built

**One file of texts**, `assets/words.js`, used by the page and by the tests. Each code has an English and a Chinese version:

```
'note.guard': ['Night {round}: you guarded {name}.', '第{round}夜：你守护了{name}。']
```

- `{name}` is filled in on the phone. Values are always treated as text, never as HTML.
- A sentence that needs more than filling in, such as "1 person is" and "3 people are", has a small function for each language. Whole sentences are translated, never glued from parts, because Chinese has another word order.
- Lists of names use "Ben, Cleo and Dan" and "Ben、Cleo和Dan".
- `roles.js` keeps cards, passages and questions, now in both languages.
- No library: the page has no build step, and two languages with few plurals do not need one.

**The server** (`rules.js`, `views.js`, `room.js`, `bots.js`) no longer writes sentences. It sends `{ k: 'note.guard', round: 2, name: 'Ben' }`. This covers the notes on a card, the chat lines of the game, the texts in the views, why a game ended, why it cannot start, and the bots' lines.

- The server sends only the code that the player would have read as a sentence, and never a value the sentence does not show. The secrets of section 7.8 stay as they are.
- **The bot that plays Samuel** finds a Red player by looking for "looked Red." in its notes. It must read the code and the side instead, or it stops working.
- Names used by the server to sort or to compare stay as they are.

**If a text is missing** in Chinese, the phone shows the English one. If the code is unknown, it shows nothing and writes an error to the console.

**Going online.** Page and server change together. The protocol number (`VERSION` in `game.js`, `OLDEST` in `room.js`) goes to 2, so that old pages load themselves again, and the numbers `?v=` in `index.html` go up. A game that is running at that moment still has English sentences in its notes and chat. The page shows such plain text as it is, and it is gone with the next game. Best done while nobody plays.

**Order of work:** first move all English text into codes, with no visible change. Then add Chinese and the switch. So a mistake in the first step is not mixed up with a mistake in the translation.

## 6. The owner's review

Before it goes online, the owner gets one page with every text, English and Chinese side by side, in the order of the game. It is made from `words.js` and `roles.js` by a small tool, so that it cannot differ from the game. Passages keep the meaning of the English retelling. They are not quotations of the Union Version.

## 7. What breaks first when there is more of it

1. **Missing or old translations.** Every new English text needs a Chinese one. A test finds missing ones. It cannot find a Chinese text whose meaning is out of date.
2. **A third language.** The button becomes a list, and `words.js` should be split into one file for each language, so that a phone loads only one.

Messages from the server get a little shorter or stay about the same. The number of messages and saves does not change.

## 8. Tests

- **Complete:** every code has both languages and the same values in both. Every code the server can send exists. No English sentence is left in the server's files.
- **Same English as before:** whole games with the same random numbers show the same English text before and after the first step of the work.
- **Secrets:** the tests in `server/test/secrets.js` look for role names in sentences today. They must look at codes and values too, and still find a planted leak.
- **Bots:** Samuel's bot still votes for somebody who looked Red.
- **Switch:** in each of the three places, in every step of a game, with a window open and with text half typed. After a reload the language is the same.
- **Mixed room:** one phone in English and one in Chinese play a whole game.
- **Names:** the Chinese role names are refused. A name with HTML signs is shown as text in both languages.
- **On a real screen:** every screen in Chinese on a small phone and with large letters, in pixel and plain: nothing cut off, no empty boxes. At least one iPhone and one Android phone.

## 9. What changes in the game's design

- Section 2: Chinese is no longer on the list of what is missing.
- Sections 3 and 4: `roles.js` has both languages, `words.js` is new, and the game's own words are English and Chinese.
- Section 8: names that are not allowed.
- Section 9.2: codes instead of sentences, and protocol number 2.
