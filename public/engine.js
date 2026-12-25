'use strict';
/* The case engine. No DOM: give it a seed, get a complete, provably solvable evening. */
const Engine = (() => {

/* ---------- randomness ---------- */
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function makeRng(seed) {
  let a = hash(seed);
  const next = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = { next, int: n => Math.floor(next() * n), range: (a, b) => a + Math.floor(next() * (b - a + 1)), chance: p => next() < p, pick: a => a[Math.floor(next() * a.length)] };
  r.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return r;
}

/* ---------- the house ---------- */
const ROOMS = {
  hall:   { name: 'Great Hall', act: ['warming my hands at the hall fire', 'pacing about the hall', 'looking at the portraits in the hall'] },
  dining: { name: 'Dining Room', act: ['still at the dining table', 'finishing the port', 'picking at the cheese'] },
  library:{ name: 'Library', act: ['reading by the library lamp', 'hunting for a book I never found', 'dozing over an atlas'] },
  study:  { name: 'Study', act: ['writing a letter at the desk', 'using the study telephone, which was dead', 'looking over some papers'] },
  conserv:{ name: 'Conservatory', act: ['among the orchids', 'listening to the rain on the glass', 'taking the air, such as it was'] },
  billiard:{ name: 'Billiard Room', act: ['knocking the balls about', 'practising a cannon', 'chalking a cue and thinking'] },
  drawing:{ name: 'Drawing Room', act: ['on the long sofa', 'playing patience', 'making conversation'] },
  music:  { name: 'Music Room', act: ['at the piano, badly', 'winding the gramophone', 'turning over the sheet music'] },
  kitchen:{ name: 'Kitchen', act: ['looking for something to eat', 'making cocoa', 'sitting by the range'] },
  gun:    { name: 'Gun Room', act: ['admiring the cabinets', 'looking for a dry coat', 'cleaning my boots'] },
  chapel: { name: 'Chapel', act: ['sitting quietly in a pew', 'lighting a candle', 'reading the memorial tablets'] },
  maps:   { name: 'Map Room', act: ['studying the tide charts', 'spinning the big globe', 'measuring distances with dividers'] },
  tower:  { name: 'Observatory', act: ['at the telescope, looking at cloud', 'watching the lightning', 'fiddling with the brass instruments'] }
};
/* x, y, w, h on a 12 x 9 grid */
const PLAN = [[3,3,6,2],[0,0,4,3],[4,0,3,3],[7,0,5,3],[0,3,3,3],[9,3,3,3],[0,6,3,3],[3,5,3,4],[6,5,3,4],[9,6,3,3]];

const HOUSES = ['Gannet Rock','Sallow Point','Morrow Hall','Ravenser','Thirl House','Cold Skerry','Penhallick','Withernsea Lodge','Marrack','Dunlin Hold','Foulness Court','Saint Osyth'];
const ISOLATION = [
  'The causeway went under at seven. Nobody arrives or leaves before the six o’clock tide.',
  'The storm has taken the bridge. The county police will be here by boat at six.',
  'Snow has closed the only road. The plough, and the police behind it, are promised for six.',
  'The ferry is tied up on the far shore until the wind drops, which it will not do before six.'];

/* ---------- things that kill ---------- */
const WEAPONS = [
  { id: 'poker', name: 'brass poker', rooms: ['drawing','hall','library'], wound: 'blunt', spot: 'the hearth stand' },
  { id: 'cue', name: 'weighted cue', rooms: ['billiard'], wound: 'blunt', spot: 'the cue rack' },
  { id: 'candlestick', name: 'altar candlestick', rooms: ['chapel','dining'], wound: 'blunt', spot: 'the matching pair, now one' },
  { id: 'astrolabe', name: 'bronze astrolabe', rooms: ['tower','maps'], wound: 'blunt', spot: 'its velvet stand' },
  { id: 'metronome', name: 'marble metronome', rooms: ['music'], wound: 'blunt', spot: 'the piano lid' },
  { id: 'paperknife', name: 'ivory paperknife', rooms: ['study','library'], wound: 'blade', spot: 'the pen tray' },
  { id: 'carver', name: 'carving knife', rooms: ['kitchen','dining'], wound: 'blade', spot: 'the knife block' },
  { id: 'dividers', name: 'steel dividers', rooms: ['maps','tower'], wound: 'blade', spot: 'the chart case' },
  { id: 'secateurs', name: 'pruning knife', rooms: ['conserv'], wound: 'blade', spot: 'the potting bench' },
  { id: 'bayonet', name: 'old bayonet', rooms: ['gun','hall'], wound: 'blade', spot: 'the display board' },
  { id: 'wire', name: 'piano wire', rooms: ['music'], wound: 'cord', spot: 'the tuner’s box' },
  { id: 'bellrope', name: 'chapel bell rope', rooms: ['chapel'], wound: 'cord', spot: 'the bell hook' },
  { id: 'curtain', name: 'silk curtain cord', rooms: ['drawing','library','study'], wound: 'cord', spot: 'the window drapes' },
  { id: 'twine', name: 'waxed garden twine', rooms: ['conserv','gun'], wound: 'cord', spot: 'the string drawer' }
];
const WOUNDS = {
  blunt: 'One heavy blow to the skull. Something dense, swung hard.',
  blade: 'A single stab wound, narrow and deep. Something with a point.',
  cord: 'Strangled. A thin, even mark runs right round the throat.' };

/* ---------- people ---------- */
const ROLES = [
  { id:'doctor', job:'physician', title:{f:'Dr',m:'Dr',n:'Dr'}, hat:null, extra:'steth' },
  { id:'colonel', job:'retired colonel', title:{f:'Colonel',m:'Colonel',n:'Colonel'}, hat:null, extra:'medals' },
  { id:'actor', job:'film star', title:{f:'Miss',m:'Mr',n:'Mx'}, hat:'turban', extra:'fur' },
  { id:'botanist', job:'botanist', title:{f:'Professor',m:'Professor',n:'Professor'}, hat:'straw', extra:'leaf' },
  { id:'heir', job:'idle heir', title:{f:'Lady',m:'Lord',n:'The Hon.'}, hat:null, extra:'pearls' },
  { id:'curate', job:'curate', title:{f:'Reverend',m:'Reverend',n:'Reverend'}, hat:null, extra:'collar' },
  { id:'driver', job:'chauffeur', title:{f:'Miss',m:'Mr',n:'Mx'}, hat:'cap', extra:'buttons' },
  { id:'novelist', job:'novelist', title:{f:'Mrs',m:'Mr',n:'Mx'}, hat:null, extra:'scarf' },
  { id:'medium', job:'spirit medium', title:{f:'Madame',m:'Monsieur',n:'Mx'}, hat:'turban', extra:'beads' },
  { id:'digger', job:'archaeologist', title:{f:'Dr',m:'Dr',n:'Dr'}, hat:'pith', extra:'scarf' },
  { id:'cook', job:'cook', title:{f:'Mrs',m:'Mr',n:'Mx'}, hat:'toque', extra:'apron' },
  { id:'secretary', job:'private secretary', title:{f:'Miss',m:'Mr',n:'Mx'}, hat:null, extra:'tie' },
  { id:'singer', job:'opera singer', title:{f:'Signora',m:'Signor',n:'Mx'}, hat:null, extra:'bow' },
  { id:'pilot', job:'aviator', title:{f:'Captain',m:'Captain',n:'Captain'}, hat:'goggles', extra:'scarf' },
  { id:'banker', job:'banker', title:{f:'Mrs',m:'Mr',n:'Mx'}, hat:'bowler', extra:'tie' },
  { id:'jockey', job:'jockey', title:{f:'Miss',m:'Mr',n:'Mx'}, hat:'cap', extra:'silks' }
];
const FIRST = {
  f:['Ottoline','Beatrix','Cordelia','Imogen','Marguerite','Hester','Winifred','Leonora','Sunniva','Parveen','Mei-Lin','Adaeze','Rosalind','Tamsin'],
  m:['Ambrose','Lucian','Percival','Rafferty','Auberon','Desmond','Ignatius','Tobias','Kwame','Vikram','Cosmo','Evander','Matteo','Barnaby'],
  n:['Robin','Sidney','Vesper','Merle','Hollis','Jocelyn','Kit','Lindsay'] };
const LAST = ['Ashgrove','Blackwood-Hythe','Carrow','Delacroix','Esterhazy','Finch','Gault','Harrowgate','Iyer','Jessop','Kestrel','Lovelace-Pym','Marchetti','Nightingale','Okonkwo','Pettibone','Quill','Rookwood','Sorrell','Thackray','Umber','Vane','Wrexley','Yarrow','Zeller','Chandrasekar','Lindqvist','Moncrieff'];
const HAIR = ['black','red','fair','silver'];
const VOICES = ['curt','florid','nervous','grand','dry','gossip'];

const MOTIVES = [
  { id:'will', label:'the altered will', doc:'A draft will, dated yesterday', text:(p,v)=>`The new will strikes out ${p.full} entirely. A note in the margin: “Tell ${p.obj} on Sunday.”`, gossip:(p,v)=>`${p.name} was to inherit. Was. I heard ${v.name} had sent for the solicitor.` },
  { id:'debt', label:'the gambling debt', doc:'A bundle of IOUs', text:(p,v)=>`Eleven notes of hand from ${p.full} to ${v.name}, all overdue. The last is stamped “Called in”.`, gossip:(p,v)=>`${p.name} owed ${v.name} money. A frightening amount of it.` },
  { id:'letters', label:'the blackmail', doc:'A blackmail ledger', text:(p,v)=>`In ${v.name}’s own hand: monthly payments from ${p.full}, going back three years. The sums keep rising.`, gossip:(p,v)=>`${v.name} had some hold over ${p.name}. You could see it whenever they were in a room together.` },
  { id:'patent', label:'the stolen work', doc:'Two versions of one manuscript', text:(p,v)=>`The original is in ${p.full}’s handwriting. The published copy carries only ${v.name}’s name.`, gossip:(p,v)=>`The work that made ${v.name} famous? Ask ${p.name} who really did it.` },
  { id:'love', label:'the broken engagement', doc:'A returned engagement ring', text:(p,v)=>`Wrapped in a curt note from ${v.name} to ${p.full}: “This was never serious. Kindly do not make a scene.”`, gossip:(p,v)=>`${p.name} and ${v.name} were engaged, very quietly. It ended last week, less quietly.` },
  { id:'accident', label:'the old accident', doc:'A yellowed newspaper cutting', text:(p,v)=>`“Motorist cleared in fatal collision.” The motorist was ${v.name}. The dead child’s surname was ${p.last}.`, gossip:(p,v)=>`${p.name} lost a relation in a motor accident years ago. I believe ${v.name} was driving.` },
  { id:'dismiss', label:'the ruined career', doc:'A letter to an employer', text:(p,v)=>`${v.name} writes that ${p.full} is “unfit for any position of trust”. It is sealed, stamped and ready to post.`, gossip:(p,v)=>`${v.name} meant to finish ${p.name}’s career. One letter would have done it.` },
  { id:'fraud', label:'the embezzlement', doc:'An auditor’s report', text:(p,v)=>`Four thousand pounds missing from ${v.name}’s trust. The auditor has underlined one name twice: ${p.full}.`, gossip:(p,v)=>`There was money missing from ${v.name}’s accounts, and ${p.name} went pale when it came up at dinner.` }
];

const SECRETS = [
  { id:'theft', doc:'A pawn ticket', clue:p=>`A pawn ticket made out to ${p.full} for a silver snuffbox. The snuffbox belongs to the house.`, own:'I was putting back a snuffbox I had stolen. I have been ashamed of it all evening.' },
  { id:'drink', doc:'A hidden flask', clue:p=>`An empty flask engraved ${p.initials}. It smells strongly of gin.`, own:'I was drinking. Alone. I promised everybody I had given it up.' },
  { id:'wed', doc:'A marriage certificate', clue:p=>`${p.full} was married in Gretna Green in March. Nobody here has mentioned it.`, own:'I was writing to my wife. No one here knows I am married, and I should like it to stay so.' },
  { id:'spy', doc:'A reporter’s notebook', clue:p=>`Pages of shorthand gossip about every guest. The cover is signed ${p.initials}.`, own:'I was writing up tonight for a newspaper. They pay me for it. I am not proud.' },
  { id:'ill', doc:'A chemist’s bottle', clue:p=>`Heart drops prescribed to ${p.full}. “To be taken at once in the event of an attack.”`, own:'I had one of my attacks and hid until it passed. If my employers learn of my heart I am finished.' },
  { id:'fake', doc:'A forged reference', clue:p=>`A practice sheet of signatures, and a glowing reference for ${p.full}, not yet dry.`, own:'I was burning my references. They are forged. All of them.' }
];
const FALSE_SHAME = ['I went off alone to be sick. I was too embarrassed to say so.','I was crying, if you must know. I did not want to be asked why.','I had quarrelled with somebody by letter and wanted to be alone with it.','I fell asleep. In a house with a murder in it, that sounded worse than a lie.','I was hiding from the others. I cannot bear parties, and I could not say so to their faces.'];

/* ---------- time ---------- */
const slotTime = t => { const m = 20 * 60 + t * 15, h = Math.floor(m / 60); return `${h > 12 ? h - 12 : h}:${String(m % 60).padStart(2, '0')}`; };

/* ---------- generation ---------- */
function makePerson(rng, role, last, idx) {
  const g = rng.pick(['f','f','f','m','m','m','n']);
  const first = rng.pick(FIRST[g]);
  const pro = { f:['she','her','her'], m:['he','him','his'], n:['they','them','their'] }[g];
  const t = role.title[g];
  const useFirst = t === 'Lady' || t === 'Lord';
  return { id: idx, first, last, g, role: role.id, job: role.job, hat: role.hat, extra: role.extra,
    name: `${t} ${useFirst ? first : last}`, full: `${first} ${last}`, initials: `${first[0]}.${last[0]}.`,
    sub: pro[0], obj: pro[1], pos: pro[2], voice: rng.pick(VOICES),
    hair: rng.pick(HAIR), hand: rng.chance(.4) ? 'left' : 'right', tall: rng.chance(.5) ? 'tall' : 'short', smoke: rng.chance(.45),
    skin: rng.int(5), glasses: rng.chance(.3), style: rng.int(4), tint: rng.int(6) };
}

function attempt(seed, size) {
  const rng = makeRng(seed);
  /* cast: size suspects, plus the victim at index size */
  const lasts = rng.shuffle(LAST), roles = rng.shuffle(ROLES);
  const people = []; const usedFirst = new Set();
  for (let i = 0; i <= size; i++) { let p; do p = makePerson(rng, roles[i], lasts[i], i); while (usedFirst.has(p.first)); usedFirst.add(p.first); people.push(p); }
  const V = size, victim = people[V];
  /* house */
  const others = rng.shuffle(Object.keys(ROOMS).filter(k => k !== 'hall' && k !== 'dining')).slice(0, 8);
  const kinds = ['hall', ...rng.shuffle(['dining', ...others])];
  const mx = rng.chance(.5), my = rng.chance(.5);
  const rooms = kinds.map((k, i) => { let [x, y, w, h] = PLAN[i]; if (mx) x = 12 - x - w; if (my) y = 9 - y - h; return { id: i, kind: k, name: ROOMS[k].name, x, y, w, h }; });
  const N = rooms.length, dining = kinds.indexOf('dining');
  /* weapons lying about: one per room at most */
  const weapons = []; const taken = new Set();
  for (const w of rng.shuffle(WEAPONS)) {
    if (weapons.length >= 6) break;
    const at = rng.shuffle(w.rooms).map(k => kinds.indexOf(k)).find(i => i >= 0 && !taken.has(i));
    if (at === undefined) continue;
    taken.add(at); weapons.push({ ...w, room: at });
  }
  if (weapons.length < 5) return null;

  /* the crime */
  const killer = rng.int(size), weapon = rng.pick(weapons), W = weapon.room;
  const tm = rng.range(5, 7), tf = tm + rng.range(3, 4);
  const pickRoom = (...no) => { let r; do r = rng.int(N); while (no.includes(r)); return r; };
  const M = pickRoom(0, W, dining), H = pickRoom(0, W, M);
  const tw = rng.range(2, tm - 1), th = tm + 1;

  /* schedules: loc[p][t], with reservations nobody else may enter */
  const loc = people.map(() => Array(tf).fill(-1));
  const reserved = Array.from({ length: tf }, () => new Map());
  for (let t = tm; t < tf; t++) { reserved[t].set(M, t === tm ? [killer, V] : [V]); loc[V][t] = M; }
  loc[killer][tm] = M; loc[killer][tw] = W; loc[killer][th] = H;
  const liars = [];
  const innocents = rng.shuffle([...Array(size).keys()].filter(i => i !== killer));
  const secretPool = rng.shuffle(SECRETS);
  for (let j = 0; j < (size >= 7 ? 3 : 2); j++) {
    const p = innocents[j], t = j === 0 ? tm : rng.range(tm - 1, tm + 1);
    let room, g = 0; do room = pickRoom(0, M); while (reserved[t].has(room) && ++g < 20);
    if (reserved[t].has(room) || (t === th && room === H)) return null;
    reserved[t].set(room, [p]); loc[p][t] = room;
    liars.push({ p, t, secret: secretPool[j].id });
  }
  for (let i = 0; i <= size; i++) for (let t = 0; t < tf; t++) {
    if (loc[i][t] >= 0) continue;
    if (t === 0) { loc[i][t] = dining; continue; }
    const ok = r => !reserved[t].has(r) || reserved[t].get(r).includes(i);
    const prev = loc[i][t - 1];
    if (rng.chance(.3) && ok(prev)) { loc[i][t] = prev; continue; }
    let r; do r = rng.int(N); while (!ok(r)); loc[i][t] = r;
  }
  const together = (i, t) => people.map(p => p.id).filter(q => q !== i && loc[q][t] === loc[i][t] && !(q === V && t > tm));
  /* the murder must be unseen, and the weapon's absence bracketed by witnesses */
  if (together(killer, tm).some(q => q !== V)) return null;
  const inW = []; for (let t = 1; t < tf; t++) for (let i = 0; i < size; i++) if (i !== killer && loc[i][t] === W) inW.push({ i, t });
  const before = inW.filter(s => s.t <= tw).pop(), after = inW.find(s => s.t > tw && s.t > (before ? before.t : 99));
  if (!before || !after) return null;
  if (H === W) return null;
  for (let i = 0; i < size; i++) if (loc[i][tm - 1] === M && i !== killer && loc[V][tm - 1] !== M && rng.chance(.5)) return null;

  /* statements: stmt[p][t] = {room, seen}, true unless lying */
  const stmt = people.slice(0, size).map(p => loc[p.id].map((room, t) => ({ room, seen: together(p.id, t) })));
  const lies = [{ p: killer, t: tm, secret: null }, ...liars];
  const lying = (p, t) => lies.some(l => l.p === p && l.t === t);
  for (const l of lies) {
    const opts = rng.shuffle(rooms.map(r => r.id)).filter(r => r !== M && r !== loc[l.p][l.t] && people.some(q => q.id < size && q.id !== l.p && loc[q.id][l.t] === r && !lying(q.id, l.t)));
    if (!opts.length) return null;
    l.truth = loc[l.p][l.t]; l.claim = opts[0];
    if (l.p === killer) {
      const empty = rooms.map(r => r.id).filter(r => r !== M && r !== 0 && !people.some(q => loc[q.id][l.t] === r));
      if (!empty.length) return null;
      l.fallback = rng.pick(empty); l.excuse = rng.pick(FALSE_SHAME);
    } else { l.fallback = l.truth; l.excuse = SECRETS.find(s => s.id === l.secret).own; if (l.secret === 'wed') l.excuse = l.excuse.replace('wife', rng.pick(['wife','husband'])); }
    stmt[l.p][l.t] = { room: l.claim, seen: [], lie: true };
  }
  /* a friend may back up a false story: the liar and the friend agree, and only a third guest disagrees */
  if (size >= 7 || rng.chance(.35)) {
    let made = false;
    for (const l of rng.shuffle(lies)) {
      const inRoom = people.map(q => q.id).filter(q => q < size && q !== l.p && loc[q][l.t] === l.claim && !lying(q, l.t));
      const friends = inRoom.filter(q => q !== killer);
      if (inRoom.length < 2 || !friends.length) continue;
      const q = rng.pick(friends), honest = stmt[q][l.t];
      lies.push({ p: q, t: l.t, cover: l.p, truth: honest.room, claim: honest.room, fallback: honest.room, seen: honest.seen });
      stmt[q][l.t] = { room: honest.room, seen: [...honest.seen, l.p], lie: true };
      stmt[l.p][l.t].seen = [q]; made = true; break;
    }
    if (!made && size >= 7) return null;
  }
  const finder = innocents[innocents.length - 1];

  /* physical traces on the body */
  const K = people[killer];
  const traceAll = [
    { key: 'hand', val: K.hand, text: { blunt: `The blow came from the ${K.hand}. Your eye is good enough to say the attacker was ${K.hand}-handed.`, blade: `The angle of the wound says the attacker was ${K.hand}-handed.`, cord: `The knot is tied by a ${K.hand}-handed person.` }[weapon.wound] },
    { key: 'hair', val: K.hair, text: `A single ${K.hair} hair is caught in ${victim.name}’s fist. It is not ${victim.pos} own.` },
    { key: 'tall', val: K.tall, text: K.tall === 'tall' ? 'The force came from above. The attacker was tall.' : 'The force came from below. The attacker was short.' }];
  if (victim.hair === K.hair) victim.hair = HAIR.find(h => h !== K.hair);
  if (K.smoke) traceAll.push({ key: 'smoke', val: true, text: `Fresh tobacco ash on ${victim.name}’s lapel. ${victim.sub === 'they' ? 'They never smoked' : victim.sub[0].toUpperCase() + victim.sub.slice(1) + ' never smoked'}; whoever leaned over ${victim.obj} does.` });
  const traces = rng.shuffle(traceAll).slice(0, size >= 7 ? 2 : 1);

  /* motives */
  const mot = rng.shuffle(MOTIVES), holders = rng.shuffle(innocents).slice(0, size >= 7 ? 3 : 2);
  const motives = [{ p: killer, id: mot[0].id }, ...holders.map((p, i) => ({ p, id: mot[i + 1].id }))];
  for (const m of motives) { m.room = pickRoom(0); m.knows = rng.shuffle([...Array(size).keys()].filter(i => i !== m.p)).slice(0, 2); }

  const c = { seed, size, people, victim: V, rooms, weapons, killer, weapon: weapon.id, scene: M, hide: H, origin: W, tm, tw, tf, loc, stmt, lies, finder, traces, motives,
    seenWeapon: { who: before.i, t: before.t }, missWeapon: { who: after.i, t: after.t } };
  /* secret evidence */
  c.secrets = liars.map(l => ({ ...l, room: pickRoom(0, M) }));
  /* time of death: a smashed watch fixes it, a pulse-taker only narrows it */
  if (rng.chance(.45)) { c.est = [tm, tm]; c.estText = `${victim.name}’s wristwatch is smashed. It stopped at ${slotTime(tm)}.`; }
  else { const a = rng.chance(.5) ? tm - 1 : tm; c.est = [a, a + 1]; c.estText = `From the warmth of the body, death came at ${slotTime(a)} or ${slotTime(a + 1)}. No earlier, no later.`; }
  c.house = rng.pick(HOUSES); c.isolation = rng.pick(ISOLATION);
  c.opinions = people.slice(0, size).map(p => people.map(() => rng.int(1000)));
  return c;
}

/* ---------- the solver: what do the clues alone prove? ---------- */
function solve(c, skip = {}) {
  const S = [...Array(c.size).keys()];
  /* after confrontation, every statement is replaced by its fallback */
  const final = c.stmt.map((row, p) => row.map((s, t) => { const l = c.lies.find(l => l.p === p && l.t === t); return l ? { room: l.fallback, seen: l.seen || [] } : s; }));
  const report = [];
  for (const k of S) {
    const wit = S.filter(p => p !== k);
    const possible = (who, room, t) => wit.every(p => { if (p === who) return final[p][t].room === room; const s = final[p][t]; return s.seen.includes(who) ? s.room === room : s.room !== room; });
    const why = [];
    if (!skip.trace) for (const tr of c.traces) if (c.people[k][tr.key] !== tr.val) why.push({ type: 'trace', key: tr.key });
    const deaths = [], thefts = [], hides = [];
    for (let t = 1; t < c.tf; t++) {
      if (t >= c.est[0] && t <= c.est[1] && possible(k, c.scene, t) && possible(c.victim, c.scene, t) && !Array.from({ length: c.tf - t - 1 }, (_, i) => t + 1 + i).some(u => wit.some(p => final[p][u].seen.includes(c.victim) || final[p][u].room === c.scene))) deaths.push(t);
      if (t >= c.seenWeapon.t && t < c.missWeapon.t && possible(k, c.origin, t)) thefts.push(t);
      if (possible(k, c.hide, t)) hides.push(t);
    }
    if (!deaths.length) why.push({ type: 'alibi' });
    if (!skip.weapon && !thefts.length) why.push({ type: 'theft' });
    if (!skip.hide && deaths.length && !deaths.some(d => hides.some(h => h > d))) why.push({ type: 'hide' });
    if (!why.length && !skip.weapon && !deaths.some(d => thefts.some(x => x < d) && (skip.hide || hides.some(h => h > d)))) why.push({ type: 'order' });
    report.push({ k, ok: !why.length, why, deaths });
  }
  return { left: report.filter(r => r.ok).map(r => r.k), report };
}

function makeCase(seed, size = 6) {
  for (let n = 0; n < 6000; n++) {
    const c = attempt(`${seed}/${size}/${n}`, size);
    if (!c) continue;
    const full = solve(c);
    if (full.left.length !== 1 || full.left[0] !== c.killer) continue;
    /* never solvable from one kind of clue: at least two suspects survive the alibis, and the traces */
    const byAlibi = full.report.filter(r => !r.why.some(w => w.type === 'alibi')).length;
    const byTrace = full.report.filter(r => !r.why.some(w => w.type === 'trace')).length;
    if (byAlibi < 2 || byAlibi > size - 2 || byTrace < 2) continue;
    c.code = seed; c.tries = n + 1; c.proof = full.report; c.window = full.report[c.killer].deaths;
    return c;
  }
  throw new Error('No solvable case for ' + seed);
}

return { makeCase, solve, makeRng, hash, slotTime, ROOMS, WEAPONS, WOUNDS, MOTIVES, SECRETS, HAIR };
})();
if (typeof self !== 'undefined') self.Engine = Engine;
