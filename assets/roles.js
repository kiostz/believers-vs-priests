/* Every role in English, translated from the printed cards (Game_CN.pdf) and the host script (Word file).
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
root.ROLES = ROLES; root.CAMP = CAMP; root.SCRIPT = SCRIPT;
if (typeof module !== 'undefined' && module.exports) module.exports = { ROLES, CAMP, SCRIPT };
})(typeof window !== 'undefined' ? window : globalThis);
