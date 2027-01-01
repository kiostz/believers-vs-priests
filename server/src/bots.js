/* Believers vs Priests: the easy bots. They see only the view that a person in their seat would get, and choose by chance.
 * No clock and no network here: need() says what a view asks for, choose() answers it. room.js decides when, and passes the answer on like a message from a phone.
 * The design is in docs/specs/2026-12-30-easy-bots-design.md. */
import { NOBODY } from './rules.js';

export const NAMES = ['Grace', 'Ben', 'Mei', 'Tom', 'Priya', 'Aaron', 'Marco', 'Leo', 'Amara', 'Jun', 'Sofia', 'Omar', 'Hana', 'Theo', 'Ada', 'Lin', 'Ravi', 'Ida', 'Kofi', 'Noor', 'Hugo', 'Samir', 'Victor', 'Daniel', 'Kelly', 'Max', 'Nina', 'Elif', 'Bruno', 'Yara', 'Felix', 'Greta', 'Ivan', 'Lucia', 'Emil', 'Zara', 'Otto', 'Mila', 'Rosa', 'Finn', 'Alma', 'Karim', 'Vera', 'Pablo', 'Ines', 'Hugh', 'Tara', 'Nils', 'Edith', 'Raul', 'Maja', 'Jonas', 'Leila', 'Oscar']; // twice as many as the room holds: some may be taken
/* What a bot says by day: a code in assets/words.js. n: somebody who is awake. No line may hint at a role or a side. */
export const SAY = [...['quiet', 'think', 'unsure', 'where', 'listen'].map(k => name => ({ k: 'bot.' + k, name })), ...['who', 'hurry', 'idea', 'truth', 'slept', 'vote', 'strange'].map(k => () => ({ k: 'bot.' + k }))];

/* What this view asks its player to do, in one word, or '' if there is nothing to do. */
export const need = ([s, d]) => {
  switch (s) {
    case 'role': return d.ready ? '' : 'ready';
    case 'priests': return d.waiting || d.done ? '' : 'attack';
    case 'pick': return d.result ? 'close' : 'choose';
    case 'sees': return 'close';
    case 'save': return 'save';
    case 'late': return d.skill ? 'skill' : '';
    case 'talk': return d.last ? '' : 'say';
    case 'vote': return d.asleep || d.result || d.waiting ? '' : 'vote';
    default: return '';
  }
};

/* The answer: a list of messages as a phone would send them. pals: the seats this one attacked together with last night. rnd(n): a whole number below n. */
export const choose = ([s, d], pals, rnd) => {
  const any = a => a[rnd(a.length)], act = (what, seat) => ({ t: 'do', do: what, seat }), pick = seat => ({ t: 'pick', seat }), seats = (d.players || []).map((p, k) => k), free = seats.filter(k => !d.players[k].locked);
  switch (need([s, d])) {
    case 'ready': return [act('ready')];
    case 'attack': return free.length ? [pick(any(free)), act('attack')] : [];
    case 'choose': return free.length ? [act('act', any(free))] : [];
    case 'close': return [act('sleep')];
    case 'save': return [act(any(['save', 'sleep']))];
    case 'skill': return [act(any(['use', 'keep']))];
    case 'say': { const others = seats.filter(k => k !== d.me && !d.players[k].out); return others.length ? [{ t: 'say', line: any(SAY)(d.players[any(others)].name) }] : []; }
    case 'vote': {
      if (d.cross) return [act('done')];
      const others = seats.filter(k => k !== d.me && !d.players[k].out && !pals.includes(k)), red = d.role === 'samuel' ? others.filter(k => d.notes.some(x => x.k === 'note.look' && x.side === 'red' && x.name === d.players[k].name)) : [];
      return [pick(red.length ? any(red) : !others.length || rnd(7) === 0 ? NOBODY : any(others)), act('done')];
    }
    default: return [];
  }
};
