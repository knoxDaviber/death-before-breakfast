'use strict';
/* Everything anybody says. Deterministic: the same question always gets the same answer. */
const Text = (() => {
const cap = s => s[0].toUpperCase() + s.slice(1);
const list = a => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const pick = (key, a) => a[Engine.hash(key) % a.length];
const vb = (p, one, many) => p.sub === 'they' ? many : one;

const OPEN = {
  curt: ['Fine. The facts, and then I am going to bed.','You want times. Here are times.','I will say this once.'],
  florid: ['Ah, the evening! It began like a waltz and ended like an opera. Attend.','Picture it: rain on the glass, candles, and doom in the soup.','I shall paint it for you, room by room.'],
  nervous: ['Oh dear. Yes. I wrote it down, in case. Is that suspicious? I wrote it down.','I keep thinking I have the order wrong. I am nearly sure I have not.','You are not going to shout, are you? All right.'],
  grand: ['I am not accustomed to being questioned. However.','You may sit. This is where I was.','My people have been lying to policemen for four centuries. I shall make an exception.'],
  dry: ['I had hoped for a dull weekend. One lives in hope. Others, evidently, do not.','Certainly. It is a short story with a poor ending.','Where was I? Mostly wishing I were elsewhere.'],
  gossip: ['Well! Sit down, sit down. I notice everything, you know.','I am not one to talk. Now, where shall I start?','You have come to the right person, dear. I had my eye on all of them.'] };
const CLOSE = {
  curt: ['That is all.','Next question.'], florid: ['And then, the scream. Curtain.','The rest, alas, is lying under a sheet.'],
  nervous: ['Was that all right? I can say it again.','I did not do it. People who did not do it say that, don’t they?'],
  grand: ['You may write that down as I said it.','I trust we need not repeat this.'],
  dry: ['Make of it what you can. You are paid to.','Not much of an evening. Less of one for some.'],
  gossip: ['And if you ask me, which you should, somebody is telling fibs.','I would look very hard at the quiet ones.'] };
const FIRM = {
  curt: ['I was there. Look at the other one.','No. I told you the truth. Somebody else did not.'],
  florid: ['I was in that room as surely as the moon was not! Whoever denies it deceives you.','Doubt the stars, doubt the soup, but do not doubt me on this.'],
  nervous: ['But I was there! I was! Why would they say that? Why would anyone say that?','No, no, I am certain. I counted the clock. It is the other one who is wrong.'],
  grand: ['I have told you where I was. Kindly go and frighten somebody else.','I do not lie about rooms. The other party does, it seems.'],
  dry: ['I was there. I would have remembered company; I should have left.','One of us is lying. I know it is not me, which saves me some time.'],
  gossip: ['Well, I never saw a soul, and I would have. So who is telling stories, hm?','I was there, dear, and I notice everybody. Think about that.'] };
const NOTHING = {
  curt: ['Nobody has contradicted me. You are fishing.','Come back with something.'], florid: ['You wave an empty net, my friend, and call it an ocean.','An accusation without a witness is only bad poetry.'],
  nervous: ['Did someone say something? What did they say? Nobody said anything, did they?','You are only guessing. Please don’t guess at me.'],
  grand: ['On what grounds? I thought not.','When you have evidence, send in a card.'], dry: ['A bluff. How nostalgic.','And what makes you say so? Nothing? I see.'],
  gossip: ['Who told you that? Nobody told you that. I would have heard.','Oh, you are trying it on! Good for you, dear. No.'] };
const CRACK = {
  curt: ['All right. I was not there.','Fine. That was a lie.'], florid: ['Ah. The mask slips. I was not where I said.','You have found the false note in my aria.'],
  nervous: ['I knew you would find out. I knew it. I am sorry.','Oh, God. All right. All right. It was not true.'],
  grand: ['Very well. I misled you. I do not enjoy saying so.','You are more thorough than you look. I was elsewhere.'], dry: ['Bother. I thought that one would hold.','Yes, well. It was a perfectly good lie until you leaned on it.'],
  gossip: ['Oh, you clever thing. No, I was not there.','And I am usually so careful! All right, come closer.'] };
const CONFESS = {
  curt: ['Yes. I did it. I would like my coat.','You have it right. Every minute of it.'],
  florid: ['Bravo! I had hoped for a longer run. The last act is always rushed.','So falls the curtain. I ask only that you spell my name correctly.'],
  nervous: ['Oh, thank God. I could not have kept it up until breakfast. I could not.','I kept thinking you could hear my heart. Could you? You could, couldn’t you?'],
  grand: ['I shall walk to the boat unassisted, thank you.','One does what is necessary. I do not expect you to understand, but I am glad you were thorough.'],
  dry: ['Well. That is my weekend spoiled.','I did think the second lie was rather good. Evidently I was alone in that. As usual.'],
  gossip: ['And to think nobody would have known, if people round here could only keep quiet!','Well, now you have the best story in the house, dear. Do tell it properly.'] };
const ESCAPE = ['So kind of you to clear it up. I shall sleep on the train.','I always said it was one of the others. Goodbye. I do hope we meet again.','What a dreadful business. Would somebody bring my bags down?'];
const COVER = {
  curt: q => `Fine. I never saw ${q.obj} there. ${q.name} asked me to say so.`,
  florid: q => `Alas, loyalty! ${q.name} begged one small kindness, and I gave it. ${cap(q.sub)} ${vb(q,'was','were')} never in that room.`,
  nervous: q => `${cap(q.sub)} only asked me to say it! ${q.name} said it was nothing, that it was only embarrassing. I did not see ${q.obj}. I am so sorry.`,
  grand: q => `I gave ${q.name} my word, and now I must break it. ${cap(q.sub)} ${vb(q,'was','were')} not with us.`,
  dry: q => `${q.name} asked for a favour. I assumed it was a love affair. It usually is. No, ${q.sub} ${vb(q,'was','were')} not there.`,
  gossip: q => `Oh, all right. ${q.name} took me aside and asked me to put ${q.obj} in the room. I did wonder why. I wondered all night.` };
const LIKE = [
  (q) => `${q.name} is sharper than ${vb(q,'he looks','they look').replace('he ', q.sub + ' ')}. Watch the hands, not the face.`,
  (q) => `I have known ${q.name} for years and could not tell you one true thing about ${q.obj}.`,
  (q) => `${cap(q.sub)} ${vb(q,'was','were')} kind to me once. I do not forget that sort of thing.`,
  (q) => `Clever, for a ${q.job}. Tired, too. Did you notice how little ${q.sub} ate?`,
  (q) => `${q.name}? Charming before nine. After nine, less so.`,
  (q) => `${cap(q.sub)} ${vb(q,'laughs','laugh')} a half-second late. As if checking whether it is safe.`,
  (q) => `I should trust ${q.obj} with my life. Not with my spoons.`,
  (q) => `We do not speak. It is nothing sinister. ${cap(q.sub)} once corrected my French.`,
  (q) => `Decent enough. ${cap(q.sub)} ${vb(q,'holds','hold')} a door, ${vb(q,'pays','pay')} a debt, ${vb(q,'tells','tell')} a dull story.`,
  (q) => `${cap(q.pos)} temper is real. I have seen a plate leave ${q.pos} hand at some speed.`,
  (q) => `A lonely sort of person. You can always tell by how long they take to leave a room.`,
  (q) => `${q.name} was asking where everything was kept. Perhaps that is only manners.`,
  (q) => `All I know is what everyone knows: ${q.sub} came alone and ${q.sub} did not want to come.`,
  (q) => `If ${q.sub} did it, it would have been tidier.` ];
const VICTIM = [
  v => `${v.name} collected people. We were all, in a manner of speaking, on the shelf.`,
  v => `A generous host. One paid for it afterwards.`,
  v => `${v.name} was in high spirits at dinner. ${cap(v.sub)} said ${v.sub} ${vb(v,'was','were')} going to “settle everything tonight”.`,
  v => `I did not like ${v.obj}. I came for the food. I tell you this because somebody else will.`,
  v => `${cap(v.sub)} looked over ${v.pos} shoulder a good deal. I put it down to the draught.`,
  v => `I shall miss ${v.obj}. I appear to be the only one.`,
  v => `${v.name} knew something about everyone here. That is not a figure of speech.`,
  v => `Brilliant. Cruel in small ways. The large ways too, I dare say.` ];
const UNKNOWN = ['I have never seen that before.','That means nothing to me.','Not mine. I should put it down if I were you.','You had better ask somebody else about that.','Curious. No, I cannot help you.','I would remember it. I do not.'];
const OWN_MOTIVE = {
  will: 'So you found it. Yes, I knew. I had already decided not to care. I was still deciding, in fact.',
  debt: 'I owed the money. If I killed everybody I owed, you would need a bigger house.',
  letters: 'Three years I paid. I am not sorry it has stopped. I am only sorry you know why.',
  patent: 'It was my work. Every line. Now there is no one left who can admit it.',
  love: 'You have read it, then. I made no scene. I went upstairs and I made no sound at all.',
  accident: 'I came here to look at the face of the person who did it. I looked. That is all I did.',
  dismiss: 'It was not posted. That is something. It would have been the end of me, yes.',
  fraud: 'I was going to put it back. Everyone says that. I actually was.' };

function account(c, p) {
  const P = c.people[p], out = [];
  c.stmt[p].forEach((s, t) => {
    const R = c.rooms[s.room], act = pick(c.seed + p + ':' + t, Engine.ROOMS[R.kind].act);
    let line = t === 0 ? 'At dinner, with everyone.' : `${cap(act)}` + (s.seen.length ? `, with ${list(s.seen.map(q => c.people[q].name))}.` : '. Nobody else there.');
    const w = c.weapons.find(w => w.id === c.weapon);
    if (!s.lie && c.seenWeapon.who === p && c.seenWeapon.t === t) line += ` The ${w.name} was in its place then; I remember it.`;
    if (!s.lie && c.missWeapon.who === p && c.missWeapon.t === t) line += ` The ${w.name} had gone from ${w.spot}. I thought it odd.`;
    out.push({ t, room: s.room, line });
  });
  return { open: pick(c.seed + 'o' + p, OPEN[P.voice]), lines: out, close: (p === c.finder ? `Then at ${Engine.slotTime(c.tf)} I opened the door of the ${c.rooms[c.scene].name}, and found ${c.people[c.victim].obj}. ` : '') + pick(c.seed + 'c' + p, CLOSE[P.voice]) };
}
function about(c, p, q) {
  const Q = c.people[q], V = c.people[c.victim], key = c.seed + p + 'a' + q;
  if (q === c.victim) return { text: pick(key, VICTIM)(V) };
  const m = c.motives.find(m => m.p === q && m.knows.includes(p));
  if (m) return { text: Engine.MOTIVES.find(x => x.id === m.id).gossip(Q, V), motive: m };
  return { text: LIKE[(Engine.hash(c.seed) + p * 5 + q * 3) % LIKE.length](Q) };
}
return { CONFESS, ESCAPE, COVER, cap, list, pick, vb, account, about, FIRM, NOTHING, CRACK, UNKNOWN, OWN_MOTIVE };
})();
