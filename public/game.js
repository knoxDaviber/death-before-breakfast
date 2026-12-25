'use strict';
{
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
const T = Engine.slotTime, NIGHT = 360, COST = { account: 10, search: 15, ask: 5, show: 5, confront: 5, hint: 20 };
const NS = self.name || '', store = { get(k) { try { return JSON.parse(localStorage.getItem(k + NS)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k + NS, JSON.stringify(v)); } catch {} } };
const SHORT = { hall:'Hall', dining:'Dining', library:'Library', study:'Study', conserv:'Conserv.', billiard:'Billiards', drawing:'Drawing', music:'Music', kitchen:'Kitchen', gun:'Gun', chapel:'Chapel', maps:'Maps', tower:'Observ.' };
const CODE = { hall:'Hall', dining:'Dine', library:'Libr', study:'Stud', conserv:'Cons', billiard:'Bill', drawing:'Draw', music:'Mus', kitchen:'Kit', gun:'Gun', chapel:'Chap', maps:'Map', tower:'Obs' }, small = matchMedia('(max-width:600px)');
const HUE = { hall:['#c9a26a','#16130c'], dining:['#a8483c','#fff'], library:['#4f6b52','#fff'], study:['#80613f','#fff'], conserv:['#a9c6a0','#16130c'], billiard:['#5c4a72','#fff'], drawing:['#d38f6c','#16130c'], music:['#466a7e','#fff'], kitchen:['#dcd6c4','#16130c'], gun:['#6c6143','#fff'], chapel:['#b5b1c1','#16130c'], maps:['#7fa3a0','#16130c'], tower:['#35415e','#fff'] };

/* S is everything worth saving. The case itself is rebuilt from its code; the log is replayed. */
let S = null, C = null, K = null, view = { kind: 'intro' }, slot = 4, replay = null, playing = 0;
const fresh = (code, size, net) => ({ v: 2, code, size, log: [], marks: {}, notes: {}, assist: store.get('dbb-assist') ?? !store.get('dbb-record')?.played, accuse: null, net: net || null, ep: 1 });
const me = { n: store.get('dbb-name') || '' }, COLOURS = ['#c71a16','#1f6f8f','#4a3b6b','#3f7040','#8a5a1c','#b0357a'];
const coop = () => S?.net?.mode === 'coop', race = () => S?.net?.mode === 'race';
const P = i => C.people[i], R = i => C.rooms[i];
const save = () => { store.set('dbb-game', S); };
const dayCode = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/* ---------- what the detective knows ---------- */
function know() {
  K = { used: 0, accounts: new Set(), searched: new Set(), cracked: new Set(), done: new Set(), tried: {}, talk: {}, ev: [], motives: new Set(), hints: [], feed: [] };
  for (let i = 0; i < C.size; i++) K.talk[i] = [];
  S.marks = {}; S.notes = {}; S.accuse = null; S.log = S.log.filter(e => e && Array.isArray(e.a) && apply(e));
}
/* Every action, mine or a fellow detective's, passes through here. The same list gives the same case on every screen,
   so anything impossible, repeated or too late is dropped the same way everywhere. */
const KEYS = ['alibi','body','took','hid'];
/* a hint is paid for once: the first press says where to look, the next explains it */
const more = () => !!K.nudge && K.nudge === advice().key, price = verb => verb === 'hint' && more() ? 0 : COST[verb] || 0;
function legal([verb, x, y, z]) {
  const person = Number.isInteger(x) && x >= 0 && x < C.size;
  if (S.accuse && verb !== 'say') return false; if (NIGHT - K.used < price(verb)) return false;
  switch (verb) {
    case 'account': return person && !K.accounts.has(x);
    case 'search': return Number.isInteger(x) && !!C.rooms[x] && !K.searched.has(x);
    case 'ask': return person && Number.isInteger(y) && !!C.people[y] && y !== x && !K.done.has(`a${x}-${y}`);
    case 'show': return person && K.ev.includes(y) && !K.done.has(`s${x}-${y}`);
    case 'confront': return person && Number.isInteger(y) && y >= 0 && y < C.tf && K.accounts.has(x) && !stale(x, y);
    case 'mark': return person && ['', 'suspect', 'cleared'].includes(y);
    case 'note': return person && KEYS.includes(y) && ['', 'may', 'out'].includes(z);
    case 'accuse': return !!x && Number.isInteger(x.who) && x.who >= 0 && x.who < C.size && C.weapons.some(w => w.id === x.weapon) && Number.isInteger(x.time) && Engine.MOTIVES.some(m => m.id === x.why);
    case 'say': return typeof x === 'string' && !!x.trim() && x.length <= 140; case 'hint': return true; default: return false;
  }
}
/* challenging again is only worth offering once somebody new has contradicted the story */
const stale = (p, t) => { const n = K.tried[p + ':' + t]; return n !== undefined && clashes(p, t).length <= n; };
const lieAt = (p, t) => C.lies.find(l => l.p === p && l.t === t);
/* the current statement of p at t, or null if not heard */
function cur(p, t) { if (!K.accounts.has(p)) return null; const l = lieAt(p, t); return l && K.cracked.has(p + ':' + t) ? { room: l.fallback, seen: l.seen || [], was: l.cover === undefined ? l.claim : undefined, cover: l.cover } : C.stmt[p][t]; }
function sightings(who, t) { return [...K.accounts].filter(q => q !== who && cur(q, t).seen.includes(who)).map(q => ({ by: q, room: cur(q, t).room })); }
function clashes(p, t) {
  const a = cur(p, t); if (!a) return [];
  return [...K.accounts].filter(q => { if (q === p) return false; const b = cur(q, t); const m = b.seen.includes(p), n = a.seen.includes(q); return a.room === b.room ? !(m && n) : m || n; });
}
function crack(p, t) {
  const l = lieAt(p, t); K.cracked.add(p + ':' + t); if (l.cover !== undefined) return Text.COVER[P(p).voice](P(l.cover)); const r = R(l.fallback).name;
  return `${Text.pick(C.seed + 'k' + p, Text.CRACK[P(p).voice])} ${l.excuse} At ${T(t)} I was in the ${r}, by myself. Nobody can vouch for that. It is still true.`;
}
const EV = {
  wound: () => ({ name: 'The wound', text: Engine.WOUNDS[C.weapons.find(w => w.id === C.weapon).wound] }),
  time: () => ({ name: 'Time of death', text: C.estText }),
  weapon: () => { const w = C.weapons.find(w => w.id === C.weapon); return { name: 'The ' + w.name, text: `Wiped, badly, and pushed out of sight in the ${R(C.hide).name}. This killed ${P(C.victim).name}. The murderer brought it here after the crime and before the body was found.` }; },
  gap: () => { const w = C.weapons.find(w => w.id === C.weapon); return { name: `Something missing: the ${w.name}`, text: `It belongs in the ${R(C.origin).name}, at ${w.spot}. It is not there.` }; }
};
function evidence(id) {
  if (EV[id]) return { id, ...EV[id]() };
  const [k, i] = id.split(':');
  if (k === 'trace') return { id, name: { hand:'The attacker’s hand', hair:'A hair', tall:'The attacker’s height', smoke:'Tobacco ash' }[C.traces[i].key], text: C.traces[i].text };
  if (k === 'motive') { const m = C.motives[i], d = Engine.MOTIVES.find(x => x.id === m.id); return { id, name: d.doc, text: d.text(P(m.p), P(C.victim)), p: m.p, motive: m.id }; }
  if (k === 'secret') { const s = C.secrets[i], d = Engine.SECRETS.find(x => x.id === s.secret); return { id, name: d.doc, text: d.clue(P(s.p)), p: s.p, t: s.t }; }
}
const NOTHING_HERE = ['Dust, rain, and a very good view of nothing.','You look under everything that can be looked under.','A spider. You let it go with a caution.','Somebody tidied here, but only the way people tidy.','Forty years of umbrellas. No clues.'];
function finds(r) {
  const f = [];
  if (r === C.scene) f.push('time', 'wound', ...C.traces.map((_, i) => 'trace:' + i));
  if (r === C.hide) f.push('weapon');
  if (r === C.origin) f.push('gap');
  C.motives.forEach((m, i) => m.room === r && f.push('motive:' + i)); C.secrets.forEach((s, i) => s.room === r && f.push('secret:' + i));
  return f;
}
const SAYS = { account: x => `heard ${P(x).name}’s whole evening`, search: x => `searched the ${R(x).name}`, ask: (x, y) => `asked ${P(x).name} about ${P(y).name}`, show: (x, y) => `showed ${P(x).name} something: ${evidence(y).name.toLowerCase()}`, confront: (x, y) => `challenged ${P(x).name} on ${T(y)}`, mark: (x, y) => y ? `marked ${P(x).name} as ${y === 'cleared' ? 'cleared' : 'a suspect'}` : null, hint: () => 'asked for a hint', accuse: x => `accused ${P(x.who).name}` };
function apply(e) {
  const a = e.a; if (!legal(a)) return false;
  const [verb, x, y, z] = a, by = String(e.by || '').slice(0, 16); K.used += price(verb);
  const line = verb === 'say' ? null : SAYS[verb]?.(x, y); if (line || verb === 'say') K.feed.push({ by, line, say: verb === 'say' ? x : null });
  const say = (p, q, text, extra) => K.talk[p].unshift({ q, text, ...extra });
  if (verb === 'account') { K.accounts.add(x); const s = Text.account(C, x); say(x, 'The whole evening', s.open, { acc: s }); }
  if (verb === 'search') { K.searched.add(x); finds(x).forEach(id => { K.ev.unshift(id); const e = evidence(id); if (e.motive) K.motives.add(e.motive); }); }
  if (verb === 'ask') { K.done.add(`a${x}-${y}`); const s = Text.about(C, x, y); if (s.motive) K.motives.add(s.motive.id); say(x, `About ${P(y).name}`, s.text, { hot: !!s.motive }); }
  if (verb === 'show') {
    K.done.add(`s${x}-${y}`);
    const e = evidence(y); let t, hot = false;
    if (e.p === x && e.motive) { t = Text.OWN_MOTIVE[e.motive]; hot = true; }
    else if (e.p === x) { hot = true; t = K.cracked.has(x + ':' + e.t) ? 'You know about that already. Please keep it to yourself.' : crack(x, e.t); }
    else if (e.p !== undefined && Engine.hash(C.seed + x + y) % 3 === 0) t = `That will be ${P(e.p).name}’s. I should ask ${P(e.p).obj} about it, and stand well back.`;
    else t = Text.pick(C.seed + x + y, Text.UNKNOWN);
    say(x, `Shown: ${e.name}`, t, { hot });
  }
  if (verb === 'confront') {
    K.tried[x + ':' + y] = clashes(x, y).length;
    const l = lieAt(x, y), c = clashes(x, y), v = P(x).voice; let t, hot = false;
    if (l && !K.cracked.has(x + ':' + y) && c.length) { t = crack(x, y); hot = true; }
    else if (c.length) t = Text.pick(C.seed + x + y, Text.FIRM[v]);
    else t = Text.pick(C.seed + x + y, Text.NOTHING[v]);
    say(x, `Challenged on ${T(y)}`, t, { hot });
  }
  if (verb === 'hint') { const h = advice(), full = !h.nudge || K.nudge === h.key; K.nudge = full ? null : h.key; K.hints.unshift(full ? h.text : h.nudge); }
  if (verb === 'mark') S.marks[x] = y;
  if (verb === 'note') { const n = (S.notes[x] ??= {}); n[y] = z; if (z === 'out') S.marks[x] = 'cleared'; else if (!Object.values(n).includes('out') && S.marks[x] === 'cleared') S.marks[x] = ''; }
  if (verb === 'accuse') S.accuse = { who: x.who, weapon: x.weapon, time: x.time, why: x.why };
  return true;
}
const left = () => Math.max(0, NIGHT - K.used);
function act(...a) {
  a = a.filter(v => v !== undefined); if (!C) return;
  if (!S.accuse && left() < price(a[0])) return toast('There is no time left for that. Make your accusation.');
  if (!legal(a)) return;
  if (coop()) { if (!Net.send({ t: 'act', ep: S.ep, a })) toast('Reconnecting. Try that again in a moment.'); } else take({ a, by: '' }, true);
}
/* an action has happened: mine at once when alone, or as the server hands it to everybody in order */
function take(e, mine) {
  const was = S.accuse; if (!apply(e)) return; S.log.push(e); save(); const [verb, x] = e.a;
  if (verb === 'hint') toast(K.hints[0]);
  else if (verb === 'search') { const f = finds(x), t = f.length ? `Found in the ${R(x).name}: ${Text.list(f.map(i => evidence(i).name.toLowerCase()))}.` : `Nothing in the ${R(x).name}.`; if (mine) view = { kind: 'room', id: x }; toast(mine ? t : `${e.by}: ${t}`); }
  else if (!mine) { const f = K.feed.at(-1); if (verb === 'say') { toast(`${e.by}: ${x}`); Sound.tick(); } else if (f?.line && verb !== 'mark') toast(`${e.by} ${f.line}.`); }
  if (S.accuse && !was) closeCase(); share(); render(); if (S.accuse && !was) scrollTo(0, 0);
}
function closeCase() { const r = store.get('dbb-record') || { played: 0, solved: 0 }; r.played++; if (S.accuse.who === C.killer) r.solved++; store.set('dbb-record', r); daily(S.accuse.who === C.killer); replay = true; slot = 0; view = { kind: 'person', id: C.killer, rest: true }; Sound.sting(); }
/* one result a day; a case begun before midnight still counts for the day it belongs to */
function daily(won) {
  const today = dayCode(), d = store.get('dbb-daily'), back = [0, -1].find(n => dayCode(n) === S.code);
  if (S.net || S.size !== 6 || back === undefined || d?.day === today || d?.day === S.code) return;
  store.set('dbb-daily', { day: S.code, won, run: won ? (d?.won && d.day === dayCode(back - 1) ? d.run : 0) + 1 : 0, S });
}
/* what the others may know about me: where I am looking, and in a race how far I have got */
function share() { if (!S?.net) return; const look = view.kind === 'person' ? ['p', view.id] : view.kind === 'cell' ? ['p', view.p] : view.kind === 'room' ? ['r', view.id] : null;
  Net.send({ t: 'me', s: race() ? { ep: S.ep, used: K.used, ev: K.ev.length, lies: K.cracked.size, done: !!S.accuse, ok: !!S.accuse && S.accuse.who === C.killer } : { look } }); }
function advice() {
  if (!K.searched.has(C.scene)) return { text: `Start with the body. It is in the ${R(C.scene).name}.` };
  const un = [...Array(C.size).keys()].find(p => !K.accounts.has(p));
  if (un !== undefined) return { text: `You cannot spot a lie until you have heard everybody. ${P(un).name} has not given an account yet.` };
  const l = C.lies.find(l => !K.cracked.has(l.p + ':' + l.t)), key = l && `lie${l.p}:${l.t}`;
  if (l && l.cover !== undefined) return { key, nudge: `Somebody vouched for a friend at ${T(l.t)}, and the friend has since told a different story.`, text: `${P(l.p).name} vouched for ${P(l.cover).name} at ${T(l.t)}. ${P(l.cover).name} has since told a different story. Ask ${P(l.p).name} why.` };
  if (l) { const h = C.stmt.findIndex((r, q) => q !== l.p && r[l.t].room === l.claim && !lieAt(q, l.t)); return { key, nudge: `Read along ${T(l.t)} in “Who was where”. Two people claim the same room, and one of them never saw the other.`, text: `Two people claim the ${R(l.claim).name} at ${T(l.t)}, and their stories do not fit: ${Text.list([l.p, h].sort().map(i => P(i).name))}. One of them is lying.` }; }
  if (!K.searched.has(C.hide)) return { text: `The weapon is still hidden. Try the ${R(C.hide).name}.` };
  const r = C.proof.find(r => r.why.length && S.marks[r.k] !== 'cleared');
  if (r) return { key: 'out' + r.k, nudge: `${P(r.k).name} can be ruled out. Compare what you know with the four questions under “Rule them out”.`, text: `You can rule somebody out. ${reason(r)}` };
  return { text: 'You have everything you need. Compare the evidence on the body with the faces in front of you.' };
}
/* why the evidence clears someone, in words */
function reason(r) {
  const p = P(r.k), w = r.why;
  const tr = w.find(x => x.type === 'trace');
  if (tr) return { hand: `${p.name} is ${p.hand}-handed; the murderer is not.`, hair: `${p.name} has ${p.hair} hair; the hair in the victim’s fist is ${P(C.killer).hair}.`, tall: `${p.name} is ${p.tall}; the murderer is ${P(C.killer).tall}.`, smoke: `${p.name} does not smoke; the murderer does.` }[tr.key];
  /* what q can truthfully swear to at t; a friend who covered for someone is still right about everybody else */
  const oath = (q, t) => { const l = lieAt(q, t); return !l ? C.stmt[q][t].seen : l.cover !== undefined ? l.seen : null; };
  const witness = (t, f) => C.stmt.findIndex((s, q) => q !== r.k && oath(q, t) && f(oath(q, t), s[t].room));
  const seenAt = ts => ts.map(t => {
    const q = witness(t, seen => seen.includes(r.k)); if (q >= 0) return `${P(q).name} was with ${p.obj} in the ${R(C.loc[r.k][t]).name} at ${T(t)}`;
    /* nobody saw them, but the murder cannot have happened then */
    for (let u = C.tf - 1; u >= t; u--) { const z = witness(u, seen => seen.includes(C.victim)); if (z >= 0) return `${P(z).name} saw ${P(C.victim).name} alive at ${T(u)}`; }
    for (let u = C.tf - 1; u >= t; u--) { const y = witness(u, (_, room) => room === C.scene); if (y >= 0) return `${P(y).name} was in the ${R(C.scene).name} at ${T(u)}, and there was no body`; }
    return null; }).filter(Boolean);
  if (w.find(x => x.type === 'alibi')) { const s = seenAt(C.est[0] === C.est[1] ? [C.est[0]] : C.est); return `${p.name} has an alibi for the murder${s.length ? ': ' + Text.list(s) : ''}.`; }
  const wn = C.weapons.find(x => x.id === C.weapon).name;
  if (w.find(x => x.type === 'theft')) return `${p.name} could not have taken the ${wn}. It vanished between ${T(C.seenWeapon.t)} and ${T(C.missWeapon.t)}, and witnesses rule ${p.obj} out of the ${R(C.origin).name} for all of that time.`;
  if (w.find(x => x.type === 'hide')) return `${p.name} could not have hidden the ${wn} in the ${R(C.hide).name}. Witnesses rule ${p.obj} out of that room from the murder until the body was found.`;
  return `${p.name} could not have taken the ${wn}, used it and hidden it in that order.`;
}

/* ---------- drawing the page ---------- */
const btn = (d, label, extra = '') => `<button type="button" data-do='${esc(JSON.stringify(d))}' ${extra}>${label}</button>`;
const cost = v => `<small>${COST[v]} min</small>`;
const verbs = p => Text.vb(p, 's', '');
function notice(p) {
  const s = Text.cap(p.sub), sm = p.sub === 'they';
  return `${p.tall === 'tall' ? 'Tall' : 'Short'}, with ${p.hair} hair. Wears a watch on the ${p.hand === 'left' ? 'right' : 'left'} wrist, so ${p.hand}-handed. ${p.smoke ? `${s} smoke${sm ? '' : 's'}.` : `${s} do${sm ? '' : 'es'} not smoke.`}`;
}
const canNet = /^https?:$/.test(location.protocol) && !/claude|github\.io$/.test(location.hostname);   /* those only host files, so no link between detectives */
/* the page on github.io sends Together and Race to the copy that has a server */
const far = /github\.io$/.test(location.hostname) && 'https://death-before-breakfast.onrender.com/';
const home = () => location.origin + location.pathname;
const param = k => new URLSearchParams(location.search).get(k); let how = ['coop', 'race'].includes(param('how')) && canNet ? param('how') : 'solo';
function cover() {
  app.className = '';
  const g = store.get('dbb-game'), rec = store.get('dbb-record') || { played: 0, solved: 0 }, inv = canNet && (param('room') || '').toUpperCase().slice(0, 5);
  const d = store.get('dbb-daily'), today = d?.day === dayCode(), W = [['solo','Alone'],['coop','Together'],['race','Race']];
  const about = { solo: 'Every case is new, and every case can be solved by reasoning alone.', coop: 'Up to six detectives on one case. Everything anybody finds, everybody sees.', race: 'Everyone gets the same case and works alone. The first correct accusation wins.' };
  const nm = `<label>Your name<input type="text" id="name" maxlength="16" value="${esc(me.n)}" autocomplete="nickname"></label>`;
  app.innerHTML = `<main class="cover"><div class="wrap"><div>
  <h1>Death before breakfast</h1>
  <p>A cut-off house, a body, and a roomful of people with something to hide. You have until six in the morning.</p>
  ${inv ? `<form id="join"><h2 style="grid-column:1/-1">You are wanted on a case</h2>${nm}<div class="row"><button class="go">Join ${esc(inv)}</button>${btn(['home'], 'Start my own')}</div></form>` : `<form id="start">
  ${canNet || far ? `<div class="pick" role="group" aria-label="How to play">${W.map(w => btn(['how', w[0]], w[1], `aria-pressed="${how === w[0]}"`)).join('')}</div>` : ''}<p class="how">${about[how]}${far && how !== 'solo' ? ' This opens on a second server. It naps when nobody plays, so give it a minute.' : ''}</p>
  ${far && how !== 'solo' ? `<div class="row">${btn(['far'], 'Gather the detectives', 'class="go"')}</div></form>` : `${how === 'solo' ? '' : nm}<label>Suspects<select id="size">${[[5,'5, a gentle start'],[6,'6, standard'],[7,'7, tangled'],[8,'8, fiendish']].map(o => `<option value="${o[0]}" ${o[0] === (rec.played ? 6 : 5) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label>
  <label>Case code<input type="text" id="code" maxlength="24" placeholder="Random" autocomplete="off"></label>
  <div class="row"><button class="go">${how === 'solo' ? 'Open a new case' : 'Gather the detectives'}</button>${how === 'solo' ? btn(['daily'], today ? `Today’s case: ${d.won ? 'solved' : 'closed'}` : 'Today’s case') : ''}${g?.v === 2 && !g.accuse && how === 'solo' ? btn(['resume'], g.net ? 'Rejoin your case' : 'Carry on') : ''}</div></form>
  ${how !== 'solo' ? `<form id="join"><label>Or join a friend<input type="text" id="roomcode" maxlength="5" placeholder="Five characters" autocomplete="off" autocapitalize="characters"></label><div class="row" style="align-self:end;grid-column:auto"><button>Join</button></div></form>` : ''}`}`}
  ${rec.played ? `<p>${rec.solved} of ${rec.played} murderers caught.${d?.run > 1 && (today || d.day === dayCode(-1)) ? ` Today’s case solved ${d.run} days running.` : ''}</p>` : ''}</div>
  <div class="art">${coverArt()}</div></div></main>`;
}
function coverArt() {
  const rain = Array.from({ length: 46 }, (_, i) => `<path d="M${(i * 83) % 520 - 20} ${(i * 137) % 500}l-9 34"/>`).join('');
  const win = [[196,262],[226,262],[256,262],[196,300],[256,300],[316,286],[346,286],[316,318],[150,300]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="15" height="22" fill="${i === 4 ? '#f7c81e' : i % 3 ? '#3b0b0a' : '#f3a13a'}"/>`).join('');
  return `<svg viewBox="0 0 480 500" role="img" aria-label="A house on a rock in a storm, one window lit, inside a red circle"><defs><clipPath id="cc"><circle cx="240" cy="250" r="232"/></clipPath></defs>
  <circle cx="240" cy="250" r="232" fill="#c71a16"/><g clip-path="url(#cc)">
  <circle cx="352" cy="120" r="44" fill="#f7c81e"/><path d="M-10 110q90-46 170-8 60-34 130 6 80-20 210 26v-150H-10z" fill="#8f100d"/><path d="M250 150q70-30 120-6 60-10 120 20-80 24-240-14z" fill="#8f100d"/>
  <path d="M118 128l-26 62 20-4-22 60 50-76-22 4 24-46z" fill="#ffe27a" class="bolt"/><rect width="480" height="500" fill="#ffe27a" class="flash"/>
  <path d="M60 420q30-76 90-88l230-4q50 16 70 100z" fill="#2a0a09"/><path d="M300 330l80-2q50 16 70 100H330z" fill="#16130c"/>
  <path d="M140 336v-60l24-26 24 26v-46h24v-20h14v20h50v24h24v-60l22-34 22 34v76h30v66z" fill="#16130c"/><path d="M180 232l54-44 54 44z" fill="#16130c"/><path d="M288 194l22-34 5 0v176h-27z" fill="#3b0b0a" opacity=".6"/>${win}
  <g class="rain" stroke="#fff" stroke-width="2" opacity=".4">${rain}<g transform="translate(0 -500)">${rain}</g></g>
  <path d="M0 412q40-22 80 0t80 0 80 0 80 0 80 0 80 0v100H0z" fill="#16130c"/><g transform="translate(236 14)"><g class="boat"><path d="M52 424h52l-10 16H62z" fill="#7c1d2b"/><path d="M78 424V384l22 34z" fill="#fffdf5"/><circle cx="60" cy="418" r="4" fill="#f7c81e"/></g></g><path d="M-20 440q40-18 80 0t80 0 80 0 80 0 80 0 80 0 80 0" stroke="#c71a16" stroke-width="4" fill="none"/><path d="M0 466q40-18 80 0t80 0 80 0 80 0 80 0 80 0" stroke="#f7c81e" stroke-width="3" fill="none"/></g></svg>`;
}
function tokens(t) {
  if (replay) return C.people.map(p => ({ p: p.id, room: C.loc[p.id][t], cls: p.id === C.killer ? 'k' : '', dead: p.id === C.victim && t >= C.tm }));
  const out = [];
  for (const p of C.people) { const s = p.id < C.size ? cur(p.id, t) : null, g = sightings(p.id, t);
    if (s) out.push({ p: p.id, room: s.room, cls: g.some(x => x.room === s.room) ? '' : 'lone' }); else if (g.length) out.push({ p: p.id, room: g[0].room, cls: 'seen' }); }
  return out;
}
function caption(t) {
  const k = P(C.killer), v = P(C.victim), w = C.weapons.find(w => w.id === C.weapon).name, a = [];
  if (t === 0) a.push('Everyone sits down to dinner.');
  if (t === C.seenWeapon.t) a.push(`${P(C.seenWeapon.who).name} notices the ${w} in its place.`);
  if (t === C.tw) a.push(`${k.name} takes the ${w} from the ${R(C.origin).name}.`);
  if (t === C.tm) a.push(`${k.name} kills ${v.name} in the ${R(C.scene).name}.`);
  if (t === C.tm + 1) a.push(`${k.name} hides the ${w} in the ${R(C.hide).name}.`);
  if (t === C.missWeapon.t) a.push(`${P(C.missWeapon.who).name} sees that the ${w} is gone.`);
  C.secrets.filter(s => s.t === t).forEach(s => a.push(`${P(s.p).name} is alone in the ${R(s.truth).name}, for private reasons, and will lie about it.`));
  if (t === C.tf - 1) a.push(`At ${T(C.tf)} ${P(C.finder).name} will open the wrong door.`);
  return a.join(' ') || 'Rain. Small talk.';
}
function mapCard() {
  return `<section class="card mapc"><div id="map">${Art.plan(C, { small: small.matches && SHORT, eyes: roomEyes(), tokens: tokens(slot), searched: K.searched, sel: view.kind === 'room' ? view.id : null, body: !replay || slot >= C.tm })}</div>
  <div class="scrub">${replay ? btn(['play'], playing ? 'Pause' : 'Play') : '<label for="slot"><b>The house at</b></label>'}<input type="range" id="slot" min="0" max="${C.tf - 1}" value="${slot}" aria-label="Time of evening"><output id="now">${T(slot)}</output></div>
  <p class="key" id="cap">${replay ? caption(slot) : K.accounts.size ? 'Faces stand where people say they were. <b>White ring:</b> somebody else confirms it. <b>Yellow ring:</b> only their own word. <b>Blue ring:</b> seen by others, not yet questioned.' : 'Choose a room to search it. Question people and their faces will appear here, where they say they were.'}</p></section>`;
}
function talkLog(p) {
  return K.talk[p].map(s => `<div class="say"><h4>${s.q}</h4>${s.acc ? `<p>“${s.acc.open}”</p><dl>${s.acc.lines.map(l => { const n = cur(p, l.t); return `<dt>${T(l.t)}</dt><dd>${n.was !== undefined ? `<s>${R(l.room).name}</s> <b>${R(n.room).name}.</b> Admitted under pressure.` : `<b>${R(l.room).name}.</b> ${l.line}`}</dd>`; }).join('')}</dl><p>“${s.acc.close}”</p>` : `<p class="${s.hot ? 'big' : ''}">“${s.text}”</p>`}</div>`).join('');
}
let pickd = { who: '', weapon: '' };
function panel() {
  const over = !!S.accuse;
  if (view.kind === 'person') {
    const p = P(view.id), dead = p.id === C.victim;
    if (dead) return `<div class="who">${Art.portrait(p, { dead: true, k: 'L' })}<div><h2>${p.name}</h2><p>${p.full}, ${p.job} and host. Found dead in the ${R(C.scene).name} at ${T(C.tf)}.</p></div></div><p style="margin-top:14px">Search the ${R(C.scene).name} to examine the body.</p>`;
    const asked = new Set(S.log.filter(e => e.a[0] === 'ask' && e.a[1] === p.id).map(e => e.a[2])), shown = new Set(S.log.filter(e => e.a[0] === 'show' && e.a[1] === p.id).map(e => e.a[2]));
    const docs = K.ev.filter(id => /motive|secret/.test(id) && !shown.has(id));
    const m = S.marks[p.id];
    return `<div class="who">${Art.portrait(p, { k: 'L' })}<div><h2>${p.name}</h2><p>${p.full}, ${p.job}.</p><p>${notice(p)}</p></div></div>
    ${over ? '' : `<div class="acts">${K.accounts.has(p.id) ? '' : btn(['account', p.id], 'Ask for the whole evening' + cost('account'), 'class="go"')}${btn(['mark', p.id, 'suspect'], m === 'suspect' ? 'Unmark suspect' : 'Mark as suspect')}${btn(['mark', p.id, 'cleared'], m === 'cleared' ? 'Unmark cleared' : 'Mark as cleared')}</div>
    <div class="row"><label style="flex:1 1 200px"><b>Ask about</b><select id="askq" data-p="${p.id}"><option value="">Choose a person (5 min)</option>${C.people.filter(q => q.id !== p.id && !asked.has(q.id)).map(q => `<option value="${q.id}">${q.name}</option>`).join('')}</select></label>
    <label style="flex:1 1 200px"><b>Show</b><select id="showe" data-p="${p.id}" ${docs.length ? '' : 'disabled'}><option value="">${docs.length ? 'Choose an item (5 min)' : 'Nothing to show yet'}</option>${docs.map(id => `<option value="${id}">${evidence(id).name}</option>`).join('')}</select></label></div>`}
    <div style="margin-top:12px">${talkLog(p.id) || '<p class="say">You have not spoken yet.</p>'}</div>`;
  }
  if (view.kind === 'room') {
    const m = R(view.id), done = K.searched.has(m.id), f = finds(m.id), w = C.weapons.find(w => w.room === m.id && w.id !== C.weapon);
    return `<h2>${m.name}</h2>${done ? f.map(evCard).join('') + (w ? `<div class="ev pic">${Art.icon(w.id)}<div><h3>The ${w.name}</h3><p>At ${w.spot}, clean and undisturbed. This was not used tonight.</p></div></div>` : '') + (f.length || w ? '' : `<p style="margin-top:10px">${Text.pick(C.seed + m.id, NOTHING_HERE)}</p>`)
      : `<p style="margin-top:10px">${m.id === C.scene ? `${P(C.victim).name} was found here at ${T(C.tf)} by ${P(C.finder).name}. The body has not been moved.` : 'You have not searched this room.'}</p>${over ? '' : `<div class="acts">${btn(['search', m.id], (m.id === C.scene ? 'Examine the body and the room' : 'Search the room') + cost('search'), 'class="go"')}</div>`}`}`;
  }
  if (view.kind === 'cell') {
    const p = P(view.p), t = view.t, s = p.id < C.size ? cur(p.id, t) : null, g = sightings(p.id, t);
    const there = s ? [...K.accounts].filter(q => q !== p.id && cur(q, t).room === s.room && !cur(q, t).seen.includes(p.id)) : [];
    const tried = K.tried[p.id + ':' + t] !== undefined, spent = stale(p.id, t);
    return `<h2>${p.name} at ${T(t)}</h2><div class="ev">${s ? `<h3>${p.sub === 'they' ? 'Their' : p.pos === 'her' ? 'Her' : 'His'} story</h3><p>In the ${R(s.room).name}, ${s.seen.length ? 'with ' + Text.list(s.seen.map(q => P(q).name)) : 'alone'}.${s.was !== undefined ? ` Until challenged, ${p.sub} claimed the ${R(s.was).name}.` : ''}</p>` : `<p>${p.id === C.victim ? 'The dead give no account.' : 'You have not asked yet.'}</p>`}</div>
    <div class="ev"><h3>Everyone else</h3>${g.map(x => `<p>${P(x.by).name} saw ${p.obj} in the ${R(x.room).name}.</p>`).join('')}${there.map(q => `<p class="big">${P(q).name} was in the ${R(s.room).name} too, and did not see ${p.obj}.</p>`).join('')}${g.length || there.length ? '' : `<p>Nobody you have questioned saw ${p.obj} then.</p>`}</div>
    ${s?.cover !== undefined ? `<div class="ev"><p class="big">${Text.cap(p.sub)} first claimed to have seen ${P(s.cover).name} there. That was a favour, and it was false.</p></div>` : ''}${s && !over && s.was === undefined && s.cover === undefined ? `<div class="acts">${btn(['confront', p.id, t], spent ? 'Already challenged' : `${tried ? 'Challenge again, with new evidence' : 'Challenge this story'}${cost('confront')}`, spent ? 'disabled' : 'class="go"')}</div><p class="key" style="padding:0">Someone caught out will change their story. Someone honest will not.</p>` : ''}${tried ? K.talk[p.id].filter(x => x.q === `Challenged on ${T(t)}`).map(x => `<div class="say"><p class="${x.hot ? 'big' : ''}">“${x.text}”</p></div>`).join('') : ''}`;
  }
  if (view.kind === 'evidence') return `<h2>Evidence</h2>${K.ev.map(evCard).join('') || '<p style="margin-top:10px">Nothing yet. Choose a room on the plan and search it.</p>'}${K.hints.length ? `<div class="ev"><h3>Your sergeant’s advice</h3>${K.hints.map(h => `<p>${h}</p>`).join('')}</div>` : ''}`;
  if (view.kind === 'accuse') return `<h2>Name the murderer</h2><p style="margin:10px 0 14px">You get one accusation. The name decides the case; the rest decides how good you look.${coop() ? ' This ends the case for everybody, so talk it over first.' : ''}</p><form class="acc" id="acc">
    <input type="hidden" id="a-who" value="${pickd.who}"><input type="hidden" id="a-weapon" value="${pickd.weapon}">
    <div><b>Who did it?</b><div class="tiles">${C.people.slice(0, C.size).map(p => btn(['tile', 'who', p.id], `${Art.portrait(p, { k: 'T' })}<span>${p.name}</span>`, `aria-pressed="${pickd.who === p.id}"`)).join('')}</div></div>
    <div><b>With what?</b><div class="tiles">${C.weapons.map(w => btn(['tile', 'weapon', w.id], `${Art.icon(w.id)}<span>${Text.cap(w.name)}</span>`, `aria-pressed="${pickd.weapon === w.id}"`)).join('')}</div></div>
    <label>When?<select id="a-time" required><option value="">Choose</option>${Array.from({ length: C.tf - 1 }, (_, i) => `<option value="${i + 1}">${T(i + 1)}</option>`).join('')}</select></label>
    <label>Why?<select id="a-why" required><option value="">Choose</option>${Engine.MOTIVES.map(m => `<option value="${m.id}">Because of ${m.label}</option>`).join('')}</select></label><button class="go">Make the accusation</button></form>`;
  return intro('L');
}
function intro(k) {
  const v = P(C.victim);
  return `<div class="who">${Art.portrait(v, { dead: true, k })}<div><h2>${v.name} is dead</h2><p>${C.isolation}</p></div></div>
  <p style="margin-top:14px">Everyone sat down to dinner at ${T(0)}. At ${T(C.tf)}, ${P(C.finder).name} opened the door of the ${R(C.scene).name} and found the body. It is now midnight, and ${C.size} people are waiting to be told they can go to bed.</p>
  ${rules()}<div class="acts">${btn(['view', { kind: 'room', id: C.scene }], `Go to the ${R(C.scene).name}`, 'class="go"')}</div>`;
}
const rules = () => `<h3 style="margin:16px 0 6px">What you can rely on</h3><ul style="margin:0;padding-inline-start:20px"><li>One person did it, alone and unseen.</li><li>Innocent people tell the truth, except to hide a private embarrassment, or to cover for a friend who asked. Challenge them with a contradiction and they come clean.</li><li>The murderer lies about the time of the murder. Caught out, the murderer simply tells a second lie.</li><li>The murderer took the weapon from its place, used it, then hid it before the body was found.</li></ul>`;
const evIcon = id => { const [k, i] = id.split(':'); return k === 'trace' ? Art.icon(C.traces[i].key, C.traces[i].key === 'hair' ? C.traces[i].val : null) : k === 'weapon' ? Art.icon(C.weapon) : Art.icon(k); };
const evCard = id => { const e = evidence(id); return `<div class="ev pic">${evIcon(id)}<div><h3>${e.name}</h3><p>${e.text}</p></div></div>`; };
const last = p => p.name.replace(/^(\S+ )/, '');
function gridCard() {
  const times = Array.from({ length: C.tf }, (_, t) => t), est = K.searched.has(C.scene), few = small.matches, label = few ? CODE : SHORT;
  const cell = (p, t) => {
    const s = p.id < C.size ? cur(p.id, t) : null, g = sightings(p.id, t), on = view.kind === 'cell' && view.p === p.id && view.t === t ? 'on' : '';
    if (!s && !g.length) return `<td><button type="button" class="un ${on}" data-do='["cell",${p.id},${t}]' aria-label="${p.name}, ${T(t)}, unknown">${p.id === C.victim && est && t > C.est[1] ? 'dead' : '·'}</button></td>`;
    const room = s ? s.room : g[0].room, k = R(room).kind, n = g.filter(x => x.room === room).length, bad = S.assist && clashes(p.id, t).length;
    return `<td><button type="button" class="${s ? '' : 'seen'} ${on} ${bad ? 'clash' : ''}" style="--c:${HUE[k][0]};--t:${HUE[k][1]}" data-do='["cell",${p.id},${t}]' aria-label="${p.name}, ${T(t)}, ${R(room).name}, ${n} witnesses${bad ? ', contradicted' : ''}">${s?.was !== undefined ? `<s>${label[R(s.was).kind]}</s>` : ''}${label[k]}<i>${n ? `${n} saw` : few || C.size > 7 ? 'own' : 'own word'}</i></button></td>`; };
  return `<section class="card grid who-where"><div class="top"><h2>Who was where</h2><label class="chk"><input type="checkbox" id="assist" ${S.assist ? 'checked' : ''}>Flag contradictions for me</label></div>
  <div class="scroll" id="gs"><table><thead><tr><td class="tm"></td>${C.people.map(p => `<th scope="col">${Art.portrait(p, { dead: p.id === C.victim, k: 'G' })}<span>${last(p)}</span></th>`).join('')}</tr></thead><tbody>${times.map(t => `<tr><th scope="row" class="tm ${est && t >= C.est[0] && t <= C.est[1] ? 'est' : ''}">${T(t)}</th>${C.people.map(p => cell(p, t)).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="key" style="padding:8px 0 0">Read along a row: people in the same room should have seen each other. Choose a square to check a story and challenge it.${S.assist ? ' A <b>red corner</b> marks stories that do not fit together.' : ''}${est ? ' <b>Red time:</b> the murder.' : ''}</p></section>`;
}
/* the player's own working: four ways to be ruled out */
const TESTS = [['alibi','At the murder'],['body','Marks on the body'],['took','Took the weapon'],['hid','Hid the weapon']];
function ruleCard() {
  const sc = K.searched.has(C.scene), w = C.weapons.find(w => w.id === C.weapon).name, a = C.seenWeapon, b = C.missWeapon;
  const facts = [sc ? (C.est[0] === C.est[1] ? `Alone at ${T(C.est[0])}?` : `Alone at ${T(C.est[0])} or ${T(C.est[1])}?`) : 'Examine the body first',
    sc ? Text.cap(C.traces.map(t => ({ hand: `${t.val}-handed`, hair: `${t.val} hair`, tall: t.val, smoke: 'a smoker' })[t.key]).join(', ')) : 'Examine the body first',
    !K.searched.has(C.origin) && !K.searched.has(C.hide) ? 'Find the weapon, or its empty place' : K.accounts.has(a.who) && K.accounts.has(b.who) ? `In the ${(small.matches ? SHORT[R(C.origin).kind] : R(C.origin).name)}, ${T(a.t)} to ${T(b.t)}?` : `Who last saw the ${w}?`,
    K.searched.has(C.hide) ? `In the ${(small.matches ? SHORT[R(C.hide).kind] : R(C.hide).name)} afterwards?` : 'Find the weapon first'];
  return `<section class="card grid rule"><div class="top"><h2>Rule them out</h2><p class="key" style="padding:0">Your own notes. Press a square to change it. One “no” is enough to clear somebody.</p></div><div class="scroll"><table><thead><tr><th></th>${TESTS.map((x, i) => `<th scope="col">${x[1]}<small>${facts[i]}</small></th>`).join('')}</tr></thead><tbody>${C.people.slice(0, C.size).map(p => { const n = S.notes?.[p.id] || {}; return `<tr class="${S.marks[p.id] === 'cleared' ? 'gone' : ''}"><th scope="row">${last(p)}</th>${TESTS.map(x => `<td><button type="button" class="${n[x[0]] || ''}" data-do='["note",${p.id},"${x[0]}"]' aria-label="${p.name}, ${x[1]}: ${{ out: 'no', may: 'possible' }[n[x[0]]] || 'not decided'}">${{ out: 'No', may: 'Possible' }[n[x[0]]] || '·'}</button></td>`).join('')}</tr>`; }).join('')}</tbody></table></div></section>`;
}
function verdict() {
  const a = S.accuse, ok = a.who === C.killer, k = P(C.killer), w = C.weapons.find(w => w.id === C.weapon), m = Engine.MOTIVES.find(x => x.id === C.motives[0].id);
  const parts = [[ok, 'The murderer'], [a.weapon === C.weapon, 'The weapon'], [a.time === C.tm, 'The time'], [a.why === m.id, 'The motive']], n = parts.filter(x => x[0]).length;
  const rank = !ok ? 'The wrong person is in handcuffs' : n === 4 ? (K.used <= 200 && !K.hints.length ? 'A flawless case' : 'A complete case') : n === 3 ? 'Good, solid work' : 'The right name, at least';
  const v = P(C.victim), rivals = race() ? Net.who.map((p, i) => ({ ...p, i })).sort((a, b) => (b.s.ok ? 1 : 0) - (a.s.ok ? 1 : 0) || (a.fin || 99) - (b.fin || 99)) : [];
  return `<section class="paper"><header class="mast"><span>Late storm edition</span><b>The Morning Tide</b><span>Price twopence</span></header>
  <h2>${ok ? `${k.name} arrested for ${C.house} murder` : `Killer escapes from ${C.house}`}</h2>
  <div class="cols"><figure>${Art.portrait(k, { k: 'N' })}<figcaption>${k.full}, ${k.job}${ok ? ', in custody this morning.' : ', last seen boarding the early boat.'}</figcaption></figure>
  <div><p class="lead">${rank}. ${ok ? '' : `${P(a.who).full}, whom the detective${coop() ? 's' : ''} accused, is innocent. ${reason(C.proof.find(x => x.k === a.who))} `}</p><p>${Text.cap(k.sub)} took the ${w.name} from the ${R(C.origin).name} at ${T(C.tw)}, killed ${v.name} in the ${R(C.scene).name} at ${T(C.tm)}, and did it because of ${m.label}.</p><blockquote>“${ok ? Text.pick(C.seed + 'end', Text.CONFESS[k.voice]) : Text.pick(C.seed + 'esc', Text.ESCAPE)}”</blockquote></div>
  <div class="box"><h3>The detective work</h3>${parts.map(x => `<p class="${x[0] ? 'ok' : 'no'}">${x[1]} <b>${x[0] ? 'Right' : 'Wrong'}</b></p>`).join('')}<p>Minutes used <b>${K.used}</b></p><p>Lies caught <b>${K.cracked.size} of ${C.lies.length}</b></p></div></div>
  ${rivals.length > 1 ? `<div class="box race"><h3>The race</h3>${rivals.map((p, i) => `<p><span>${esc(p.n)}${p.i === Net.me ? ' (you)' : ''}</span><b>${!p.s.done ? 'Still investigating' : p.s.ok ? (rivals.findIndex(q => q.s.ok) === i ? 'Won' : 'Solved it') : 'Accused the wrong person'}</b></p>`).join('')}</div>` : ''}</section>
  <section class="card" style="margin-top:16px"><h2>How it could be proved</h2><ul class="proof">${C.proof.filter(r => r.k !== C.killer).map(r => `<li>${Art.portrait(P(r.k), { k: 'v' })}<span>${reason(r)}</span></li>`).join('')}<li>${Art.portrait(k, { k: 'v' })}<span><b>That leaves ${k.name}.</b> ${Text.cap(k.sub)} claimed the ${R(C.lies[0].claim).name} at ${T(C.tm)}, where there was a witness who never saw ${k.obj}.</span></li></ul>
  <div class="acts">${btn([S.net ? 'again' : 'new'], S.net ? 'Another case, same detectives' : 'Another case', 'class="go"')}${btn(['copy'], 'Challenge a friend')}</div></section>`;
}
/* fellow detectives */
const mates = () => Net.who.map((p, i) => ({ ...p, c: COLOURS[i % 6], i: esc((p.n || 'D')[0].toUpperCase()), x: i })).filter(p => p.on);
const eyes = (k, id) => coop() ? mates().filter(p => p.x !== Net.me && Array.isArray(p.s?.look) && p.s.look[0] === k && p.s.look[1] === id) : [];
const roomEyes = () => coop() ? Object.fromEntries(C.rooms.map(m => [m.id, eyes('r', m.id)])) : null;
function teamBar() {
  if (!S.net) return ''; const L = Net.who.map((p, i) => ({ ...p, c: COLOURS[i % 6], x: i }));
  return `<div class="team">${Net.on ? '' : '<b>Reconnecting…</b>'}${L.map(p => `<span class="${p.on ? '' : 'away'}"><i style="background:${p.c}"></i>${esc(p.n)}${p.x === Net.me ? ' (you)' : ''}${race() ? `: ${p.s?.done ? (p.s.ok ? 'solved it' : 'accused wrongly') : `${+p.s?.ev || 0} clues, ${+p.s?.lies || 0} lies, ${+p.s?.used || 0} min`}` : p.on ? '' : ', away'}</span>`).join('')}${L.length < 2 ? `<span>Nobody has joined yet. Send them the invite.</span>` : ''}</div>`;
}
function feedCard() { return `<section class="card feed"><h2>Case room</h2><ul id="feed">${K.feed.slice(-40).map(f => `<li class="${f.say ? 'talk' : ''}"><b>${esc(f.by)}</b> ${f.say ? esc(f.say) : f.line}</li>`).join('') || '<li>Whatever anybody does will be listed here.</li>'}</ul><form id="chat"><input type="text" id="say" maxlength="140" placeholder="Talk it over" aria-label="Message" autocomplete="off"><button>Send</button></form></section>`; }
function steps() {
  const heard = K.accounts.size, unsearched = C.rooms.length - K.searched.size;
  const list = [[K.searched.has(C.scene), 'Examine the body', `In the ${R(C.scene).name}`], [heard === C.size, 'Hear everybody', `${heard} of ${C.size} heard`],
    [K.cracked.size > 0, 'Catch a lie', K.cracked.size ? `${K.cracked.size} caught so far` : 'Same room, same time, no mention'], [K.searched.has(C.hide), 'Find the weapon', K.searched.has(C.hide) ? 'Found' : `${unsearched} rooms unsearched`],
    [Object.values(S.marks).filter(m => m === 'cleared').length >= C.size - 1, 'Rule them out', `${Object.values(S.marks).filter(m => m === 'cleared').length} of ${C.size - 1} cleared`]];
  const next = list.findIndex(x => !x[0]);
  return `<ol class="steps">${list.map((x, i) => `<li class="${x[0] ? 'done' : i === next ? 'next' : ''}"><b>${x[1]}</b><span>${x[2]}</span></li>`).join('')}</ol>`;
}
function render() {
  if (!C) return cover();
  const f = document.activeElement, key = f?.id ? '#' + CSS.escape(f.id) : f?.dataset?.do ? `[data-do='${f.dataset.do}']` : f?.dataset?.room ? `[data-room="${f.dataset.room}"]` : null, sx = $('#gs')?.scrollLeft || 0, typed = $('#say')?.value || '', kept = ['a-time', 'a-why'].map(i => [i, $('#' + i)?.value]), py = $('#panel')?.scrollTop || 0, pk = $('#panel')?.dataset.k, vk = JSON.stringify(view);
  const h = Math.floor(K.used / 60), mm = String(K.used % 60).padStart(2, '0');
  const over = !!S.accuse, sheet = view.kind !== 'intro' && !view.rest; app.className = over ? '' : 'live';
  app.innerHTML = `<header><div class="wrap"><h1>Death at ${C.house}</h1><div class="bar"><div class="clock"><span>${left() ? `${h === 0 ? 12 : h}:${mm} am. ${Math.floor(left() / 60)} h ${left() % 60} min to dawn` : 'Dawn. Time to choose.'}</span><i><b style="width:${K.used / NIGHT * 100}%"></b></i></div>
  ${over ? '' : `<div class="row">${btn(['view', { kind: 'evidence' }], `Evidence (${K.ev.length})`)}${btn(['hint'], more() ? 'Explain the hint' : `Hint${cost('hint')}`)}${btn(['view', { kind: 'accuse' }], 'Accuse', 'class="go"')}</div>`}</div>
  <div class="row misc">${S.net ? btn(['invite'], `Invite (${esc(S.net.room)})`) : ''}${btn(['rules'], 'How to play')}${btn(['sound'], Sound.on ? 'Rain on' : 'Rain off', `aria-pressed="${Sound.on}"`)}${btn(['new'], 'Cases')}</div></div></header>
  <main class="wrap ${sheet ? 'up' : ''}">${teamBar()}${S.accuse ? `<div style="height:16px"></div>${verdict()}` : steps()}
  <nav class="cast" aria-label="Suspects">${C.people.map(p => { const m = S.marks[p.id], d = p.id === C.victim; return `<button type="button" class="${view.kind === 'person' && view.id === p.id ? 'on' : ''} ${m || ''}" data-do='["view",{"kind":"person","id":${p.id}}]'>${Art.portrait(p, { dead: d })}${d ? '<em>Victim</em>' : m ? `<em>${m === 'suspect' ? 'Suspect' : 'Cleared'}</em>` : K.accounts.has(p.id) ? '' : '<em style="background:#16130c">New</em>'}${eyes('p', p.id).map(e => `<u style="background:${e.c}">${e.i}</u>`).join('')}<span>${p.name}</span></button>`; }).join('')}</nav>
  <div class="board"><div class="col">${mapCard()}${gridCard()}${over ? '' : ruleCard()}</div><div class="col side">${over ? '' : `<section class="card intro">${intro('I')}</section>`}<section class="card panel ${sheet ? 'sheet' : ''}" id="panel">${sheet ? btn(['view', { kind: 'intro' }], '×', 'class="shut" aria-label="Close"') : ''}${panel()}</section>${coop() ? feedCard() : ''}</div></div><p class="key" style="padding-bottom:24px">Case code <b>${esc(S.code)}</b>, ${C.size} suspects. The same code always gives the same case.</p></main>`;
  $('#panel').dataset.k = vk; if (pk === vk) $('#panel').scrollTop = py; if ($('#say')) $('#say').value = typed; kept.forEach(([i, v]) => { if (v && $('#' + i)) $('#' + i).value = v; }); if ($('#feed')) $('#feed').scrollTop = 1e6;
  if (key) try { document.querySelector(key)?.focus({ preventScroll: true }); } catch {}
  const gs = $('#gs'); if (gs) gs.scrollLeft = sx;
}
function moveMap(t) {
  slot = t; $('#now').textContent = T(t); $('#slot').value = t; if (replay) $('#cap').textContent = caption(t);
  const old = new Map([...document.querySelectorAll('#map .tok')].map(e => [e.dataset.p, e.style.transform]));
  $('#map').innerHTML = Art.plan(C, { small: small.matches && SHORT, eyes: roomEyes(), tokens: tokens(t), searched: K.searched, sel: view.kind === 'room' ? view.id : null, body: !replay || t >= C.tm });
  const now = [...document.querySelectorAll('#map .tok')].map(e => [e, e.style.transform]);
  now.forEach(([e]) => { if (old.has(e.dataset.p)) { e.style.transition = 'none'; e.style.transform = old.get(e.dataset.p); } });
  $('#map').getBoundingClientRect(); now.forEach(([e, f]) => { e.style.transition = ''; e.style.transform = f; });
}
function play(on) {
  clearInterval(playing); playing = 0;
  if (on) { if (slot >= C.tf - 1) moveMap(0); playing = setInterval(() => { if (slot >= C.tf - 1) return play(false); moveMap(slot + 1); }, 2200); }
  const b = document.querySelector(`[data-do='["play"]']`); if (b) b.textContent = playing ? 'Pause' : 'Play';
}
let tt; function toast(m) { document.querySelector('.toast')?.remove(); const d = document.createElement('div'); d.className = 'toast'; const p = document.createElement('p'); p.textContent = m; d.append(p); document.body.append(d); $('#live').textContent = m; clearTimeout(tt); tt = setTimeout(() => d.remove(), Math.max(3500, m.length * 60)); }
/* on a small screen the details slide over the bottom: keep whatever was chosen visible above them */
function showPanel() {
  const p = $('.sheet'), b = $('.who-where .on, .cast .on, .room.sel'); if (!p || !b || getComputedStyle(p).position !== 'fixed') return;
  const under = b.getBoundingClientRect().bottom + 10 - p.offsetTop;   /* not its rect: it is still sliding in */
  if (under > 0) scrollBy({ top: under, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}
function open(state) {
  play(false); pickd = { who: '', weapon: '' }; S = state; C = Engine.makeCase(S.code, S.size); know(); replay = !!S.accuse; view = { kind: 'intro' }; slot = replay ? 0 : Math.min(4, C.tf - 1); save(); render(); scrollTo(0, 0);
}
function copyText(t, ok) {
  /* the clipboard API only exists on https and localhost, so plain Wi-Fi addresses need the old way */
  const old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let k = false; try { k = document.execCommand('copy'); } catch {} a.remove(); toast(k ? ok : t); };
  navigator.clipboard ? navigator.clipboard.writeText(t).then(() => toast(ok), old) : old();
}
/* a phone has its own share menu; everything else gets the clipboard */
const sendText = (t, ok) => navigator.share && matchMedia('(pointer:coarse)').matches ? navigator.share({ text: t }).catch(e => e.name === 'AbortError' || copyText(t, ok)) : copyText(t, ok);
const WORDS = ['fog','ivy','raven','tide','cellar','candle','moth','thorn','lantern','anchor','velvet','ash','needle','clock','marsh','silver'], newCode = () => { const w = () => WORDS[Math.floor(Math.random() * WORDS.length)]; return `${w()}-${w()}-${Math.floor(Math.random() * 900 + 100)}`; };
/* join a room, bringing a case with me if I am the one opening it */
function joinRoom(room, cfg, keepState) {
  if (keepState) open(keepState); else { C = null; S = null; }
  try { history.replaceState(null, '', '?room=' + room); } catch {}
  Net.join(room, {
    hello: () => ({ n: me.n || 'Detective', cfg: S ? { code: S.code, size: S.size, mode: S.net.mode } : cfg, ep: S?.ep || 1, log: S && coop() ? S.log : [] }),
    refused: why => { DO.home(); toast({ none: 'No case is open under that code. Check it with your friend.', full: 'That case already has six detectives.', busy: 'The server is full. Try again later.' }[why]); },
    all: m => {
      const same = S && C && S.ep === m.ep && S.code === m.cfg.code && S.size === m.cfg.size;
      if (same && m.cfg.mode === 'race') { share(); return render(); }
      const old = same ? { view, slot, assist: S.assist, done: !!S.accuse } : null, st = fresh(m.cfg.code, m.cfg.size, { room, mode: m.cfg.mode }); st.ep = m.ep; if (m.cfg.mode === 'coop') st.log = m.log;
      if (same) { play(false); S = st; S.assist = old.assist; know(); replay = !!S.accuse; if (S.accuse && !old.done) closeCase(); save(); render(); } else open(st);
      share();
    },
    act: m => { if (S && C && m.ep === S.ep) take(m.e, m.seat === Net.me); },
    who: () => { if (C) render(); }
  });
}
const DO = {
  far: () => { location.href = far + '?how=' + how; }, how: h => { const n = $('#name')?.value; if (n !== undefined) me.n = n.trim(); how = h; render(); }, home: () => { play(false); Net.leave(); C = null; try { history.replaceState(null, '', location.pathname); } catch {} render(); scrollTo(0, 0); },
  tile: (k, v) => { pickd[k] = v; render(); }, invite: () => sendText(home() + '?room=' + S.net.room, 'Invite link copied. Send it to your friends.'),
  again: () => Net.send({ t: 'new', ep: S.ep, cfg: { code: newCode(), size: S.size, mode: S.net.mode } }) || toast('Reconnecting. Try again in a moment.'),
  resume: () => { const g = store.get('dbb-game'); g.net ? joinRoom(g.net.room, null, g) : open(g); }, daily: () => { const day = dayCode(), d = store.get('dbb-daily'), g = store.get('dbb-game'); open(d?.day === day ? d.S : g?.v === 2 && !g.net && g.code === day && g.size === 6 ? g : fresh(day, 6)); }, new: () => DO.home(),
  view: v => { view = v; share(); render(); showPanel(); }, cell: (p, t) => { view = { kind: 'cell', p, t }; slot = t; share(); render(); showPanel(); },
  account: p => act('account', p), search: r => act('search', r), confront: (p, t) => act('confront', p, t), hint: () => act('hint'),
  sound: () => { Sound.toggle(); render(); }, mark: (p, m) => act('mark', p, S.marks[p] === m ? '' : m), play: () => play(!playing),
  note: (p, k) => act('note', p, k, { '': 'may', may: 'out', out: '' }[S.notes[p]?.[k] || '']),
  rules: () => { const d = document.createElement('dialog'); d.innerHTML = `<h2>How to play</h2><p style="margin-top:12px">Everything you do takes minutes off the night. Search rooms for evidence. Ask each guest for the whole evening, then read across the grid. When two people claim the same room at the same time and do not mention each other, one of them is lying.</p>${rules()}<p style="margin-top:12px">Rule people out by alibi, by the marks on the body, and by who could have taken and hidden the weapon. One name will be left.</p><form method="dialog"><button class="go">Back to the case</button></form>`; document.body.append(d); d.onclose = () => d.remove(); d.showModal(); },
  copy: () => sendText(`Death at ${C.house}: ${S.accuse.who === C.killer ? 'I caught the murderer' : 'the murderer got away from me'} in ${K.used} minutes. Try it: ${/^http/.test(location.protocol) && !/claude/.test(location.hostname) ? `${home()}?case=${encodeURIComponent(S.code)}&size=${C.size}` : `case code ${S.code}, ${C.size} suspects`}`, 'Copied. It gives nothing away.')
};
app.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) { const [v, ...a] = JSON.parse(b.dataset.do); return DO[v](...a); } const r = e.target.closest('[data-room]'); if (r) DO.view({ kind: 'room', id: +r.dataset.room }); });
app.addEventListener('keydown', e => { if (e.key === 'Escape' && C && $('.sheet')) return DO.view({ kind: 'intro' }); const r = e.target.closest?.('[data-room]'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); DO.view({ kind: 'room', id: +r.dataset.room }); } });
app.addEventListener('input', e => { if (e.target.id === 'slot') { play(false); moveMap(+e.target.value); } });
app.addEventListener('change', e => { const t = e.target;
  if (t.id === 'askq' && t.value) act('ask', +t.dataset.p, +t.value); if (t.id === 'showe' && t.value) act('show', +t.dataset.p, t.value);
  if (t.id === 'assist') { S.assist = t.checked; store.set('dbb-assist', t.checked); save(); render(); } });
small.addEventListener('change', () => { if (C) render(); });
app.addEventListener('submit', e => { e.preventDefault();
  const f = e.target.id, n = $('#name')?.value; if ((f === 'start' || f === 'join') && n !== undefined) { me.n = n.trim(); store.set('dbb-name', me.n); }
  if (f === 'start') { const code = $('#code').value.trim() || newCode(), size = +$('#size').value; if (how === 'solo') return open(fresh(code, size)); const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; joinRoom(Array.from(crypto.getRandomValues(new Uint8Array(5)), b => L[b % 32]).join(''), { code, size, mode: how }); }
  if (f === 'join') { const c = (param('room') || $('#roomcode')?.value || '').toUpperCase().trim(); if (!/^[A-Z0-9]{5}$/.test(c)) return toast('Codes have five letters or numbers.'); joinRoom(c, null); }
  if (f === 'chat') { const v = $('#say').value.trim(); if (v) { $('#say').value = ''; act('say', v); } }
  if (f === 'acc') { const x = { who: $('#a-who').value === '' ? NaN : +$('#a-who').value, weapon: $('#a-weapon').value, time: +$('#a-time').value, why: $('#a-why').value }; if (!Number.isInteger(x.who) || !x.weapon) return toast('Choose a person and a weapon first.'); act('accuse', x); } });
window.claude?.hot?.snapshot?.(() => ({ S: C ? S : null }));
const boot = d => {
  if (d?.S?.v === 2 && !d.S.net) return open(d.S);
  const g = store.get('dbb-game'), rm = canNet && param('room'), cs = param('case');
  if (rm && g?.v === 2 && g.net?.room === rm.toUpperCase()) return joinRoom(g.net.room, null, g);   /* a reload goes straight back to the case */
  if (cs) { const z = +param('size'); try { history.replaceState(null, '', location.pathname); } catch {} return open(fresh(cs.slice(0, 24), [5, 6, 7, 8].includes(z) ? z : 6)); }
  render(); };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
self.__game = { get S() { return S; }, get C() { return C; }, get K() { return K; }, open, fresh, act, DO, joinRoom, legal, clashes, cur, left, reason };
}
