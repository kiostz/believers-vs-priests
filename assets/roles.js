/* Every role in English and, further down, in Simplified Chinese. The English is translated from the printed cards (Game_CN.pdf) and the host script (Word file).
 * Omniscience is on night 3, as decided on 26 Dec 2026.                                                  */
(function (root) {
'use strict';
const ROLES = {
  jesus: {
    name: 'Jesus', title: 'Saviour', skill: 'skill used at will', camp: 'blue',
    text: [
      ['Omniscience (night 3, if you are awake)', 'You are shown who is Red and who is Blue. Judas and King Saul look Blue.'],
      ['Sacrifice (from night 3)', 'Each night you may take the priests’ attack yourself and fall asleep in the target’s place. Before that, “my time has not yet come”.'],
      ['Three-day promise', 'If you fall asleep by sacrifice, by Judas’s kiss (the cross) or by the vote, you rise 3 days later and wake one sleeping Blue player with you. Everyone sees who is back, but is not told which one is Jesus. Rising does not win the game by itself.'],
    ],
    wins: 'You bring Nicodemus over to Blue, and Blue wins.',
  },
  samuel: {
    name: 'Samuel', title: 'Prophet', skill: 'active skill', camp: 'blue',
    text: [
      ['Inspect', 'Each night, check one player’s true camp. Thumbs up is Blue, thumbs down is Red.'],
      ['Weakness', 'Judas always looks Blue to you. King Saul looks Blue as well.'],
    ],
    wins: 'Every Red player is asleep.',
  },
  peter: {
    name: 'Peter', title: 'Guardian', skill: 'active skill', camp: 'blue',
    text: [
      ['Guard', 'Each night, guard one player. If the priests attack them, the attack is blocked.'],
      ['Limits', 'Never yourself, and never the same player two nights in a row.'],
    ],
    wins: 'Every Red player is asleep.',
  },
  samson: {
    name: 'Samson', title: 'Hunter', skill: 'passive skill', camp: 'blue',
    text: [['Topple the pillars', 'If you are voted out, or an attack at night puts you to sleep, point at one player at once. They fall asleep with you.']],
    wins: 'Every Red player is asleep.',
  },
  stephen: {
    name: 'Stephen', title: 'Martyr', skill: 'passive skill', camp: 'blue',
    text: [['Martyrdom', 'You long to be voted out by day. If you are, the priests’ attack fails completely the next night.']],
    wins: 'Every Red player is asleep.',
  },
  nathanael: {
    name: 'Nathanael', title: 'One without deceit', skill: 'passive skill', camp: 'blue',
    text: [
      ['No deceit in his heart', 'You look Blue every time Samuel checks you, for the whole game.'],
      ['No different', 'You have no night action. To everyone else you are an ordinary believer.'],
    ],
    wins: 'Every Red player is asleep.',
  },
  believer: {
    name: 'Believer', title: 'Ordinary villager', skill: 'no night skill', camp: 'blue',
    text: [['By day', 'You have no night action. Listen, reason and talk to find the Red players, then vote them out.']],
    wins: 'Every Red player is asleep.',
  },
  priest: {
    name: 'Priest', title: 'Night attacker', skill: 'active skill', camp: 'red',
    text: [['Night raid', 'Each night all priests open their eyes together, see each other, and choose one player to put to sleep.']],
    wins: 'Every Blue player is asleep, or Red equals or outnumbers Blue.',
  },
  judas: {
    name: 'Judas', title: 'Spy', skill: 'special skill', camp: 'red',
    text: [
      ['Walks alone', 'You are Red, but you do not open your eyes with the priests, and they do not know you.'],
      ['Kiss of betrayal (from night 3, once)', 'Point at one player to find Jesus. If you are right, he goes to the cross: he can talk but not vote that day, and is asleep when it ends. He will still rise 3 rounds later.'],
      ['Disguise', 'Samuel always sees you as Blue.'],
      ['Alone at last', 'If no priest is awake any more, the attack at night is yours.'],
    ],
    wins: 'Every Blue player is asleep, or Red equals or outnumbers Blue.',
  },
  caiaphas: {
    name: 'Caiaphas', title: 'High priest', skill: 'special skill', camp: 'red',
    text: [['Verdict (once)', 'At night, name one player “the accused”. The next time Samuel checks them, they look Red. Judas and Nathanael always look Blue.'], ['Night raid', 'You attack together with the priests.']],
    wins: 'Every Blue player is asleep, or Red equals or outnumbers Blue.',
  },
  medium: {
    name: 'The Medium', title: 'Upgrade role', skill: 'never dealt at the start', camp: 'red',
    text: [
      ['Summoned', 'If King Saul points at a priest at night, that priest becomes the Medium at once.'],
      ['Glimpse the prophet', 'As you change, you are shown who Samuel is. Now the priests know the prophet.'],
      ['Night raid', 'You still attack with the priests.'],
    ],
    wins: 'Every Blue player is asleep, or Red equals or outnumbers Blue.',
  },
  nicodemus: {
    name: 'Nicodemus', title: 'Neutral', skill: 'special skill', camp: 'split',
    text: [
      ['Walks alone', 'You start Red but act alone. You and the priests do not know each other.'],
      ['Visit (once)', 'On any night, point at one player to find Jesus. Right: you turn Blue for good. Wrong: the skill is spent and you stay Red.'],
      ['Order', 'If Judas finds Jesus on the same night, you turn Blue first.'],
    ],
    wins: 'You turned Blue and Blue wins, or you stayed Red and Red wins.',
  },
  saul: {
    name: 'King Saul', title: 'Neutral', skill: 'special skill', camp: 'grey',
    text: [
      ['Seance', 'Each night, point at one player for guidance. If they are a priest, you call up the Medium without meaning to. Anyone else, also Caiaphas: nothing happens.'],
      ['Shelter', 'Once she has come, secretly keep her from being voted out, and stay awake yourself. Go on asking every night, only for show: if your passage stops, everybody can guess that she is here.'],
      ['Samuel', 'You look Blue to him.'],
    ],
    wins: 'The Medium was called up, Red wins while she is awake, and you are awake at the end.',
  },
};
const CAMP = { blue: 'Blue camp', red: 'Red camp', grey: 'Neutral', split: 'Can turn Blue' };

/* What the game says at night. Two references in the Word file did not match their quotes and are corrected here:
 * night 3 quotes John 18:4 (was labelled Matthew 3:16-17); Judas quotes Matthew 26:47-48 (was labelled Luke 22). */
/* The order of a night, as in the Word file: priests, Peter, Samuel, then Jesus. At the end of the night everyone with a special skill
 * (King Saul, Nicodemus, Judas, Caiaphas) says whether to use it, and each used skill is a special event with its own passage. */
const SCRIPT = {
  night: 'Night falls. Everyone, close your eyes.',
  late: 'The night is almost over. If you have a special skill, say now whether you want to use it.',
  first: { ref: 'Matthew 26:3-4', say: 'Tonight the chief priests and the elders of the people gather in the high priest’s courtyard, plotting to seize Jesus by trickery.', ask: 'Priests, open your eyes and find each other.' },
  third: { ref: 'John 18:4', say: 'Tonight Jesus, knowing all that is about to come upon him, goes out and asks them, “Who are you looking for?”', ask: 'Jesus, open your eyes. Tonight you receive Omniscience.' },
  priest: { ask: 'Priests, open your eyes together. Who will you attack?' },
  peter: { ask: 'Peter, open your eyes. Who will you guard? Not yourself, and not the player you guarded last night.' },
  samuel: { ask: 'Samuel, open your eyes. Who will you check?' },
  jesus: { ask: 'Jesus, open your eyes. This is the one who will fall asleep tonight. Will you save them?' },
  wake: { ask: 'Jesus, open your eyes. Tomorrow you rise. Which sleeping Blue player will you wake?' },
  saul: { ref: '1 Samuel 28:5-8', say: 'Tonight the Philistine army is coming for Saul, and he is terrified. He asks the Lord, but no answer comes, not by dreams and not by prophets. With nowhere left to turn, he looks for help from a medium. “Use your art,” he begs her, “and call up the one I name.”', ask: 'King Saul, open your eyes. Choose one player, to see if they are the medium you are looking for.' },
  medium: { ref: '1 Samuel 28:9-11', say: 'At first the woman is afraid, because Saul himself has forbidden this. He swears that no blame will fall on her. “Who should I call up for you?” she asks. “Call Samuel for me,” he says.', ask: 'Medium, open your eyes. This is the Samuel you see in your vision.' },
  nicodemus: { ref: 'John 3:1-2', say: 'A Pharisee named Nicodemus comes to Jesus by night. “Rabbi, we know that God sent you to teach us, or you could not do these signs.” In his heart he half believes, but as a Pharisee he dares not be seen by day. So tonight he slips out alone once more, to find the teacher he longs for.', ask: 'Nicodemus, open your eyes. Choose the player you want to visit.' },
  caiaphas: { ref: 'Matthew 26:65-66', say: 'The high priest tears his robes. “Why do we still need witnesses?” he says. “You have heard it yourselves. What is your verdict?” They answer, “He deserves to die.”', ask: 'Caiaphas, open your eyes. Choose the player you accuse.' }, // new: the Word file has nothing for Caiaphas
  rise: { ref: 'Matthew 28:5-6', say: '“Do not be afraid,” the angel tells the women. “I know you are looking for Jesus, who was crucified. He is not here. He has risen, just as he said.”', ask: '' }, // new: the morning on which Jesus rises
  samson: { ref: 'Judges 16:28-30', say: 'Samson feels for the two pillars that hold up the temple. “Lord, give me strength just once more,” he prays, and he pushes with all his might.', ask: 'Samson, the pillars are falling. Who will you take with you?' }, // new as well
  judas: { ref: 'Matthew 26:47-48', say: 'While Jesus is still speaking, Judas arrives with a crowd carrying swords and clubs, sent by the chief priests and the elders. “Whoever I kiss, that is him,” he says. “You can take him.”', ask: 'Judas, open your eyes. Choose the player you want to kiss.' },
};
/* ---------- Simplified Chinese: names as in the Chinese Union Version (和合本); the Medium is 灵媒, as the owner decided ---------- */
const BLUE_WINS = '所有红方玩家都已沉睡。', RED_WINS = '所有蓝方玩家都已沉睡，或红方人数等于或多于蓝方。';
const ZH = {
  jesus: {
    name: '耶稣', title: '救主', skill: '可随时使用的技能',
    text: [
      ['全知（第3夜，你醒着时）', '你会看到谁是红方，谁是蓝方。犹大和扫罗王显示为蓝方。'],
      ['牺牲（从第3夜起）', '每夜你可以亲自承受祭司的袭击，代替被袭击的人沉睡。在此之前，“我的时候还没有到”。'],
      ['三日之约', '如果你因牺牲、犹大的亲吻（十字架）或投票而沉睡，3天后你会复活，并唤醒一名沉睡的蓝方玩家。大家会看到谁回来了，但不会知道哪一位是耶稣。复活本身并不等于获胜。'],
    ],
    wins: '你使尼哥底母归向蓝方，并且蓝方获胜。',
  },
  samuel: {
    name: '撒母耳', title: '先知', skill: '主动技能',
    text: [['查验', '每夜查验一名玩家的真实阵营。拇指向上是蓝方，向下是红方。'], ['弱点', '犹大在你眼中总是蓝方。扫罗王也显示为蓝方。']],
    wins: BLUE_WINS,
  },
  peter: {
    name: '彼得', title: '守护者', skill: '主动技能',
    text: [['守护', '每夜守护一名玩家。如果祭司袭击这名玩家，袭击会被挡下。'], ['限制', '不能守护自己，也不能连续两夜守护同一名玩家。']],
    wins: BLUE_WINS,
  },
  samson: {
    name: '参孙', title: '猎人', skill: '被动技能',
    text: [['推倒柱子', '如果你被投票出局，或在夜里因袭击而沉睡，请立刻指定一名玩家。这名玩家与你一同沉睡。']],
    wins: BLUE_WINS,
  },
  stephen: {
    name: '司提反', title: '殉道者', skill: '被动技能',
    text: [['殉道', '你渴望在白天被投票出局。如果如愿，下一夜祭司的袭击完全无效。']],
    wins: BLUE_WINS,
  },
  nathanael: {
    name: '拿但业', title: '心里没有诡诈的人', skill: '被动技能',
    text: [['心里没有诡诈', '整局游戏中，撒母耳每次查验你，你都显示为蓝方。'], ['与常人无异', '你在夜里没有行动。在别人看来，你就是一名普通信徒。']],
    wins: BLUE_WINS,
  },
  believer: {
    name: '信徒', title: '普通村民', skill: '夜里没有技能',
    text: [['白天', '你在夜里没有行动。请倾听、推理、讨论，找出红方玩家，再投票让他们出局。']],
    wins: BLUE_WINS,
  },
  priest: {
    name: '祭司', title: '夜间袭击者', skill: '主动技能',
    text: [['夜袭', '每夜所有祭司一同睁眼，彼此相认，并选择一名玩家，使其沉睡。']],
    wins: RED_WINS,
  },
  judas: {
    name: '犹大', title: '奸细', skill: '特殊技能',
    text: [
      ['独行', '你是红方，但不与祭司一同睁眼，他们也不认识你。'],
      ['背叛之吻（从第3夜起，一次）', '指定一名玩家，寻找耶稣。如果找对了，他就上十字架：当天他可以发言，但不能投票，当天结束时沉睡。3轮之后他仍会复活。'],
      ['伪装', '撒母耳看你总是蓝方。'],
      ['最后一人', '如果没有醒着的祭司，夜里就由你袭击。'],
    ],
    wins: RED_WINS,
  },
  caiaphas: {
    name: '该亚法', title: '大祭司', skill: '特殊技能',
    text: [['定罪（一次）', '在夜里指定一名玩家为“被控告的人”。撒母耳下次查验这名玩家时，会显示为红方。犹大和拿但业总是显示为蓝方。'], ['夜袭', '你与祭司一同袭击。']],
    wins: RED_WINS,
  },
  medium: {
    name: '灵媒', title: '升级身份', skill: '开局时不会发到',
    text: [['被召出', '如果扫罗王在夜里指定了一名祭司，这名祭司立刻成为灵媒。'], ['窥见先知', '转变时，你会看到谁是撒母耳。从此祭司知道了先知是谁。'], ['夜袭', '你仍与祭司一同袭击。']],
    wins: RED_WINS,
  },
  nicodemus: {
    name: '尼哥底母', title: '中立', skill: '特殊技能',
    text: [
      ['独行', '你一开始是红方，但独自行动。你和祭司彼此不认识。'],
      ['夜访（一次）', '在任何一夜，指定一名玩家，寻找耶稣。找对了：你永远归向蓝方。找错了：技能用尽，你仍是红方。'],
      ['顺序', '如果犹大在同一夜找到耶稣，你会先归向蓝方。'],
    ],
    wins: '你归向了蓝方且蓝方获胜，或你仍是红方且红方获胜。',
  },
  saul: {
    name: '扫罗王', title: '中立', skill: '特殊技能',
    text: [
      ['求问', '每夜指定一名玩家，寻求指引。如果对方是祭司，你就在无意中召出了灵媒。如果是其他人，包括该亚法，则什么也不会发生。'],
      ['庇护', '灵媒出现后，请暗中保护灵媒不被投票出局，你自己也要保持清醒。请每晚继续求问，做做样子：如果你的经文不再出现，大家就会猜到灵媒已经出现。'],
      ['撒母耳', '你在他眼中是蓝方。'],
    ],
    wins: '灵媒已被召出，红方获胜时灵媒醒着，并且你也醒着。',
  },
};
for (const k in ZH) ROLES[k].zh = ZH[k];
const CAMP_ZH = { blue: '蓝方阵营', red: '红方阵营', grey: '中立', split: '可以归向蓝方' };
const SCRIPT_ZH = {
  night: '黑夜降临。所有人，请闭眼。',
  late: '黑夜将尽。如果你有特殊技能，请现在决定是否使用。',
  first: { ref: '马太福音 26:3-4', say: '今夜，祭司长和民间的长老聚集在大祭司的院里，商议要用诡计捉拿耶稣。', ask: '祭司，请睁眼，彼此相认。' },
  third: { ref: '约翰福音 18:4', say: '今夜，耶稣知道将要临到自己的一切事，就出来问他们：“你们找谁？”', ask: '耶稣，请睁眼。今晚你得到全知。' },
  priest: { ask: '祭司，请一同睁眼。你们要袭击谁？' },
  peter: { ask: '彼得，请睁眼。你要守护谁？不能是自己，也不能是昨夜守护过的玩家。' },
  samuel: { ask: '撒母耳，请睁眼。你要查验谁？' },
  jesus: { ask: '耶稣，请睁眼。今晚将要沉睡的是这个人。你要救吗？' },
  wake: { ask: '耶稣，请睁眼。明天你将复活。你要唤醒哪一名沉睡的蓝方玩家？' },
  saul: { ref: '撒母耳记上 28:5-8', say: '今夜，非利士的军队来攻打扫罗，他十分惧怕。他求问耶和华，却得不到回答，梦里没有，先知那里也没有。他走投无路，就去找一个灵媒帮助。“请用你的法术，”他恳求说，“为我招上我所说的那个人。”', ask: '扫罗王，请睁眼。选择一名玩家，看看是不是你要找的灵媒。' },
  medium: { ref: '撒母耳记上 28:9-11', say: '妇人起初很害怕，因为扫罗自己禁止了这事。他起誓说，她必不会因此受罚。她问：“我为你招谁上来呢？”他说：“为我招撒母耳上来。”', ask: '灵媒，请睁眼。这就是你在异象中看见的撒母耳。' },
  nicodemus: { ref: '约翰福音 3:1-2', say: '有一个法利赛人，名叫尼哥底母，夜里来见耶稣。“拉比，我们知道你是从神那里来作师傅的，否则你不能行这些神迹。”他心里半信半疑，但身为法利赛人，不敢在白天被人看见。所以今夜他又独自悄悄出门，去寻找他渴慕的老师。', ask: '尼哥底母，请睁眼。选择你要拜访的玩家。' },
  caiaphas: { ref: '马太福音 26:65-66', say: '大祭司撕开衣服，说：“我们何必再要见证人呢？你们都亲耳听见了。你们的意见如何？”他们回答说：“他是该死的。”', ask: '该亚法，请睁眼。选择你要控告的玩家。' },
  rise: { ref: '马太福音 28:5-6', say: '天使对妇女说：“不要害怕！我知道你们在找那钉十字架的耶稣。他不在这里。他已经复活了，正如他所说的。”', ask: '' },
  samson: { ref: '士师记 16:28-30', say: '参孙摸到托住神庙的两根柱子，祷告说：“主啊，求你再给我一次力量。”然后他用尽全力推去。', ask: '参孙，柱子正在倒下。你要带走谁？' },
  judas: { ref: '马太福音 26:47-48', say: '耶稣还在说话的时候，犹大来了，还有一群人带着刀棒，是祭司长和长老派来的。他说：“我与谁亲嘴，谁就是他。你们可以拿住他。”', ask: '犹大，请睁眼。选择你要亲吻的玩家。' },
};

Object.assign(root, { ROLES, CAMP, SCRIPT, CAMP_ZH, SCRIPT_ZH });
if (typeof module !== 'undefined' && module.exports) module.exports = { ROLES, CAMP, SCRIPT, CAMP_ZH, SCRIPT_ZH };
})(typeof window !== 'undefined' ? window : globalThis);
