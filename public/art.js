'use strict';
/* Portraits and the floor plan, all drawn in SVG strings. Light comes from the upper left. */
const Art = (() => {
const SKIN = [['#f6d3b3','#dba883'],['#e8b98d','#c48e62'],['#c98f62','#a36c43'],['#9a6440','#774928'],['#6d432a','#4f2e1b']];
const HAIR = { black:['#1d1a1c','#3a3438'], red:['#b3401a','#d9682f'], fair:['#e0b04a','#f3d384'], silver:['#a9adb0','#d8dbdc'] };
const COAT = [['#7c1d2b','#5a121d'],['#1f4e5f','#143743'],['#4a3b6b','#33284d'],['#8a5a1c','#653f10'],['#2d2b2f','#19181b'],['#5d6b2f','#434e20']];
const BACK = ['#e9dfc3','#d9e4e0','#f0cfc0','#cfd8e6','#e2d3e6','#dbe3c2'];

function portrait(p, o = {}) {
  const [sk, sd] = SKIN[p.skin], [ha, hl] = HAIR[p.hair], [co, cd] = COAT[p.tint];
  const y = p.tall === 'tall' ? 0 : 13, long = p.g === 'f' ? p.style !== 3 : p.style === 0 && p.g === 'n', id = 'p' + p.id + (o.k || '');
  const e = p.extra, L = [];
  const wall = (p.id * 5 + p.tint) % 6;   /* striped or diamond wallpaper, with a picture-light glow */
  L.push(`<rect width="100" height="120" fill="${BACK[wall]}"/><path d="${wall % 2 ? 'M0 0L100 100M20 0L100 80M40 0L100 60M60 0L100 40M80 0L100 20M0 20L100 120M0 40L80 120M0 60L60 120M0 80L40 120M100 0L0 100M80 0L0 80M60 0L0 60M40 0L0 40M20 0L0 20M100 20L0 120M100 40L20 120M100 60L40 120M100 80L60 120' : 'M8 0V120M24 0V120M40 0V120M56 0V120M72 0V120M88 0V120'}" stroke="#16130c" stroke-opacity=".08" stroke-width="${wall % 2 ? 1.2 : 7}"/><ellipse cx="38" cy="38" rx="52" ry="50" fill="#fff" opacity=".28"/>`);
  L.push(`<g transform="translate(0 ${y})">`);
  if (long) L.push(p.style === 1 ? `<path d="M27 48c-4 22-2 36 3 42h40c5-6 7-20 3-42z" fill="${ha}"/>` : `<path d="M26 44c-3 14-2 22 3 27h42c5-5 6-13 3-27z" fill="${ha}"/>`);
  /* body */
  L.push(`<path d="M6 128c1-26 14-35 32-39h24c18 4 31 13 32 39z" fill="${co}"/><path d="M62 89c18 4 31 13 32 39H66c4-14 2-28-4-39z" fill="${cd}"/>`);
  if (e === 'fur') L.push(`<path d="M14 104c4-14 18-18 28-17l8 22 8-22c10-1 24 3 28 17 3 10-6 15-14 11-10-3-16-3-22 5-6-8-12-8-22-5-8 4-17-1-14-11z" fill="#f1e8d8"/>`);
  /* neck and head */
  L.push(`<path d="M41 70h18v18c-4 9-14 9-18 0z" fill="${sd}"/>`);
  if (!['collar','fur','scarf','bow','tie','steth','buttons'].includes(e)) L.push(`<path d="M38 88l12 14 12-14-3-2c-4 6-14 6-18 0z" fill="${sk}"/>`);
  else L.push(`<path d="M37 87l13 17 13-17-4-2c-4 6-14 6-18 0z" fill="#fbf7ee"/>`);
  L.push(`<ellipse cx="28.5" cy="53" rx="4" ry="6" fill="${sd}"/><ellipse cx="71.5" cy="53" rx="4" ry="6" fill="${sd}"/>`);
  L.push(`<clipPath id="${id}"><path d="M29 44c0-17 9-25 21-25s21 8 21 25c0 20-8 36-21 36S29 64 29 44z"/></clipPath>`);
  L.push(`<g clip-path="url(#${id})"><rect x="25" y="15" width="50" height="70" fill="${sk}"/><path d="M58 15c6 20 7 45-6 68h25V15z" fill="${sd}" opacity=".55"/></g>`);
  /* features */
  const br = ha === '#a9adb0' ? '#85898c' : ha;
  const lid = p.style === 2 ? 1.5 : 0;
  L.push(`<path d="M35 ${43 - lid}q6-4 11 0M54 ${43 - lid}q6-4 11 0" fill="none" stroke="${br}" stroke-width="2.4" stroke-linecap="round"/>`);
  if (o.dead) L.push(`<path d="M37 47l6 6m0-6l-6 6M57 47l6 6m0-6l-6 6" stroke="#16130c" stroke-width="2" stroke-linecap="round"/>`);
  else L.push(`<ellipse cx="40.5" cy="50" rx="4.3" ry="3" fill="#fff"/><ellipse cx="59.5" cy="50" rx="4.3" ry="3" fill="#fff"/><circle cx="41.5" cy="50" r="2.1" fill="#16130c"/><circle cx="60.5" cy="50" r="2.1" fill="#16130c"/><path d="M36 48.6q4.500-3 9 0M55 48.600q4.500-3 9 0" stroke="#16130c" stroke-width="1.300" fill="none"/>`);
  L.push(`<path d="M50 50q-1 8-3.500 11.500 3 2 6 .5" fill="none" stroke="${sd}" stroke-width="2" stroke-linecap="round"/>`);
  const lip = p.g === 'f' ? '#a8202a' : p.skin > 2 ? '#3f2114' : '#8f4a3a';
  L.push(p.g === 'f' ? `<path d="M43 69q3.500-3 7-1 3.500-2 7 1-7 6-14 0z" fill="${lip}"/>` : `<path d="M43 69q7 ${[3,-2,1,4][p.style]} 14 0" stroke="${lip}" stroke-width="2.200" fill="none" stroke-linecap="round"/>`);
  if (p.g === 'm' && p.style === 1) L.push(`<path d="M39 66q6-6 11-2 5-4 11 2-6 1-11-.5-5 1.500-11 .5z" fill="${ha}"/>`);
  if (p.g === 'm' && p.style === 2) L.push(`<path d="M29.500 52c0 20 8 31 20.500 31s20.500-11 20.500-31c-3 8-7 11-11 11.500-6-2-13-2-19 0-4-.5-8-3.500-11-11.500zM43 69q7 4 14 0-7-3-14 0z" fill="${ha}" fill-rule="evenodd"/>`);
  /* hair */
  const top = {
    f: [`M27 50c-3-24 8-35 23-35s26 11 23 35c-3-9-6-15-12-19-9 5-24 4-30 8-2 3-3 7-4 11z`, `M27 52c-4-26 9-38 23-38s27 12 23 38c-2-12-9-20-23-25-13 5-21 13-23 25z`, `M26 56c-4-28 8-41 24-41s28 13 24 41c-2-4-3-9-4-14H30c-1 5-2 10-4 14z`, `M28 46c-3-20 8-30 22-30s25 10 22 30c-4-8-9-13-22-13s-18 5-22 13z`][p.style],
    m: [`M28 46c-3-19 8-29 22-29s25 10 22 29c-2-6-4-10-7-12-10 1-20-1-28-4-4 4-7 9-9 16z`, `M28 46c-2-20 8-30 23-29 14 0 23 11 21 29-2-6-4-10-6-13-12-2-26-2-32 1-3 3-5 7-6 12z`, `M28 45c-1-18 8-27 22-27s23 9 22 27c-2-5-4-9-8-11-9-3-19-3-28 0-4 2-6 6-8 11z`, `M28 48c0-6 1-11 3-15 2 3 3 5 3 8-2 2-4 4-6 7zM72 48c0-6-1-11-3-15-2 3-3 5-3 8 2 2 4 4 6 7z`][p.style],
    n: [`M27 50c-4-24 8-35 23-35s27 11 23 35c-2-7-4-12-7-15-11 1-22-1-30-3-4 4-7 11-9 18z`, `M28 46c-3-20 9-31 24-30 14 1 22 12 20 30-3-8-6-12-11-15-11 0-24 3-33 15z`, `M27 48c-2-22 9-33 23-33s25 11 23 33c-5-10-4-12-23-15-19 3-18 5-23 15z`, `M28 45c-2-19 9-28 22-28s24 9 22 28c-3-6-8-11-22-11s-19 5-22 11z`][p.style] }[p.g];
  L.push(`<path d="${top}" fill="${ha}"/><path d="M36 24q8-6 17-4" stroke="${hl}" stroke-width="2.500" fill="none" stroke-linecap="round" opacity="${p.g === 'm' && p.style === 3 ? 0 : .9}"/>`);
  if (p.glasses) L.push(`<g fill="#fff" fill-opacity=".25" stroke="#16130c" stroke-width="1.700"><circle cx="40.500" cy="50" r="7"/><circle cx="59.500" cy="50" r="7"/><path d="M47.500 49q2.500-2 5 0M33.500 49l-5-1M66.500 49l5-1" fill="none"/></g>`);
  /* hats sit high so the hair always shows */
  L.push({ turban: `<path d="M26 34c-2-19 12-28 25-28s25 9 23 28c-14-8-34-8-48 0z" fill="${cd}"/><path d="M28 28c14-10 32-10 45 2M34 15c12-4 26 2 38 12" stroke="${co}" stroke-width="3" fill="none"/><circle cx="50" cy="22" r="4" fill="#f7c81e"/>`,
    straw: `<ellipse cx="50" cy="28" rx="37" ry="7" fill="#d9b45b"/><path d="M31 27c0-15 6-20 19-20s19 5 19 20c-10 4-28 4-38 0z" fill="#ecd08a"/><path d="M31 22c10 4 28 4 38 0v5c-10 4-28 4-38 0z" fill="#7c1d2b"/>`,
    cap: `<path d="M27 29c0-14 10-20 23-20s23 6 23 20z" fill="${cd}"/><path d="M26 28h48c2 6-4 7-8 5-10-3-22-3-32 0-4 2-10 1-8-5z" fill="#16130c"/>`,
    pith: `<path d="M22 31c4-18 12-25 28-25s24 7 28 25c-16-6-40-6-56 0z" fill="#efe6cc"/><path d="M26 25c14-6 34-6 48 0v3c-14-5-34-5-48 0z" fill="#b89b62"/>`,
    toque: `<path d="M31 29V16c-8-6-2-16 7-13 5-7 19-7 24 0 9-3 15 7 7 13v13c-12-3-26-3-38 0z" fill="#fff"/><path d="M31 23c12-3 26-3 38 0v6c-12-3-26-3-38 0z" fill="#dcd8ce"/>`,
    goggles: `<path d="M27 32c0-16 9-23 23-23s23 7 23 23c-12-6-34-6-46 0z" fill="#6b4320"/><g fill="#bfe0e4" stroke="#16130c" stroke-width="2"><ellipse cx="41" cy="24" rx="8" ry="5.500"/><ellipse cx="59" cy="24" rx="8" ry="5.500"/></g>`,
    bowler: `<path d="M30 28c-1-16 7-22 20-22s21 6 20 22z" fill="#26231f"/><path d="M21 27c10 4 48 4 58 0 2 6-8 8-29 8s-31-2-29-8z" fill="#16130c"/>` }[p.hat] || '');
  L.push({ steth: `<path d="M34 92c-2 14 4 20 10 20s9-5 8-10M66 92c1 6 0 12-3 16" stroke="#16130c" stroke-width="2.200" fill="none"/><circle cx="63" cy="110" r="4" fill="#c9ced0" stroke="#16130c"/>`,
    medals: `<g><rect x="62" y="100" width="6" height="6" fill="#d0201b"/><rect x="70" y="101" width="6" height="6" fill="#1f4e5f"/><circle cx="65" cy="110" r="3.500" fill="#f7c81e"/><circle cx="73" cy="111" r="3.500" fill="#d8dbdc"/></g>`,
    pearls: `<g fill="#fff" stroke="#c9b9a0" stroke-width=".6">${[[37,88],[40,93],[44,97],[50,99],[56,97],[60,93],[63,88]].map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="2.600"/>`).join('')}</g>`,
    beads: `<g fill="#f7c81e">${[[36,90],[39,97],[44,103],[50,106],[56,103],[61,97],[64,90]].map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="3"/>`).join('')}</g>`,
    collar: `<path d="M38 84h24v9H38z" fill="#16130c"/><rect x="45" y="84" width="10" height="8" fill="#fff"/>`,
    buttons: `<g fill="#f7c81e">${[98,106,114].map(v => `<circle cx="43" cy="${v}" r="2"/><circle cx="57" cy="${v}" r="2"/>`).join('')}</g>`,
    scarf: `<path d="M35 84c10 8 20 8 30 0l3 8c-11 9-25 9-36 0z" fill="#d0201b"/><path d="M56 94l10 22-9 2-6-22z" fill="#a51511"/>`,
    leaf: `<path d="M66 108c-2-9 4-14 11-14 1 8-3 13-11 14z" fill="#4f7d3a"/><path d="M66 109l8-11" stroke="#2f5222"/>`,
    apron: `<path d="M34 94h32l4 34H30z" fill="#fbf7ee"/>`,
    tie: `<path d="M47 97h6l3 20-6 6-6-6z" fill="#d0201b"/><path d="M46 92h8l-2 6h-4z" fill="#a51511"/>`,
    bow: `<path d="M50 96l-11-5v11zM50 96l11-5v11z" fill="#16130c"/><circle cx="50" cy="96" r="2.500" fill="#16130c"/>`,
    silks: `<path d="M20 104l14-12 6 36H26zM80 104l-14-12-6 36h14z" fill="#f7c81e"/>` }[e] || '');
  if (p.smoke && !o.dead) L.push(`<path d="M55 70l15 4" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><circle cx="70.500" cy="74.200" r="1.700" fill="#e8502a"/><path d="M72 70c4-6-3-9 2-16s-2-9 2-14" stroke="#fff" stroke-width="1.500" fill="none" opacity=".8"/>`);
  L.push('</g>');
  return `<svg viewBox="0 0 100 120" preserveAspectRatio="xMidYMin slice" role="img" aria-label="${p.name}">${L.join('')}</svg>`;
}

/* ---- floor plan ---- */
const U = 60;
const FLOOR = { hall:'#c9a26a', dining:'#a8483c', library:'#4f6b52', study:'#80613f', conserv:'#a9c6a0', billiard:'#5c4a72', drawing:'#d38f6c', music:'#5b7f93', kitchen:'#dcd6c4', gun:'#8b7d5a', chapel:'#9a96a8', maps:'#7fa3a0', tower:'#35415e' };
const r = (x,y,w,h,f,q='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${q}/>`;
const o = (x,y,R,f,q='') => `<circle cx="${x}" cy="${y}" r="${R}" fill="${f}" ${q}/>`;
function chairs(x, y, w, h, f) { let s = ''; for (let i = 0; i < 3; i++) s += r(x + 6 + i * (w - 24) / 2, y - 9, 12, 8, f, 'rx="3"') + r(x + 6 + i * (w - 24) / 2, y + h + 1, 12, 8, f, 'rx="3"'); return s; }
const books = (x, y, w) => { let s = r(x, y, w, 13, '#3b2616'); const C = ['#d0201b','#f7c81e','#e9dfc3','#1f4e5f','#7c1d2b']; for (let i = 0; i * 5 < w - 8; i++) s += r(x + 3 + i * 5, y + 2, 4, 9, C[(i * 7 + (i >> 1)) % 5]); return s; };
const FURN = {
  hall: (w,h) => r(w*.18,h*.3,w*.64,h*.42,'#8f2a24','rx="4"') + r(w*.18+6,h*.3+6,w*.64-12,h*.42-12,'none','stroke="#f0cf7a" stroke-width="2"') + r(w/2-26,2,52,12,'#554a42') + r(w/2-16,2,32,8,'#e8782a'),
  dining: (w,h) => chairs(w/2-44,h/2-16,88,32,'#5a1e18') + r(w/2-44,h/2-16,88,32,'#f3ead6','rx="14"') + o(w/2-22,h/2,6,'#fff','stroke="#bbb"') + o(w/2+22,h/2,6,'#fff','stroke="#bbb"') + o(w/2,h/2,4,'#f7c81e'),
  library: (w,h) => books(8,h-18,w-16) + r(w/2-20,h/2-14,40,26,'#7a4a24','rx="3"') + r(w/2-12,h/2-8,14,10,'#f3ead6') + o(w/2+12,h/2-3,5,'#f7c81e'),
  study: (w,h) => r(w/2-30,h/2-12,60,28,'#4a2c16','rx="3"') + r(w/2-14,h/2-6,18,13,'#f3ead6') + o(w/2,h/2+28,9,'#7c1d2b') + r(w-20,h*.4,14,34,'#3b2616'),
  conserv: (w,h) => [[18,h-20],[w-20,h-20],[w-18,h*.5],[w/2,h-22],[20,h*.55]].map(([x,y],i) => o(x,y,12,'#3f7040') + o(x-4,y-4,5,'#6da05a') + o(x+4,y+1,2.5,i%2?'#d0201b':'#f7c81e')).join(''),
  billiard: (w,h) => r(w/2-42,h/2-20,84,42,'#4a2c16','rx="5"') + r(w/2-36,h/2-14,72,30,'#2f7a4b') + o(w/2-14,h/2,3,'#fff') + o(w/2+12,h/2-5,3,'#d0201b') + o(w/2+20,h/2+6,3,'#f7c81e'),
  drawing: (w,h) => r(w/2-38,h-32,76,22,'#7c1d2b','rx="8"') + r(w/2-32,h-32,64,8,'#a03040','rx="4"') + o(w/2,h/2,14,'#7a4a24') + r(14,h/2-12,20,24,'#f0cf7a','rx="6"') + r(w-34,h/2-12,20,24,'#f0cf7a','rx="6"'),
  music: (w,h) => `<path d="M${w/2-30} ${h/2+20}v-34h38c18 0 20 14 8 18-10 4-8 16-18 16z" fill="#16130c"/>` + r(w/2-30,h/2-14,8,34,'#fff') + r(w/2-46,h/2-6,10,18,'#7a4a24','rx="2"') + o(w-22,h-22,10,'#c79a3a') + o(w-22,h-22,4,'#16130c'),
  kitchen: (w,h) => r(8,h-26,46,18,'#3a3a3c') + o(20,h-17,5,'#e8782a') + o(40,h-17,5,'#777') + r(w/2-20,h/2-14,50,26,'#b98a55','rx="2"') + o(w/2,h/2-2,6,'#d0201b') + r(w/2+10,h/2-6,14,3,'#ddd'),
  gun: (w,h) => r(10,h-20,w-20,12,'#3b2616') + [0,1,2,3].map(i => r(18+i*(w-44)/3,h-34,4,18,'#2a2a2c')).join('') + r(w/2-22,h/2-10,44,20,'#5c4326','rx="2"'),
  chapel: (w,h) => [0,1,2].map(i => r(22,h/2-4+i*17,w/2-32,7,'#5a3a1e') + r(w/2+10,h/2-4+i*17,w/2-32,7,'#5a3a1e')).join('') + r(w/2-16,h/2-26,32,12,'#f3ead6') + r(w/2-1.500,h/2-27,3,12,'#c79a3a') + r(w/2-5,h/2-24,10,3,'#c79a3a'),
  maps: (w,h) => o(w-30,h-30,17,'#3f7f9a') + `<path d="M${w-40} ${h-36}q8-8 14 0t8 8q-8 8-14 2z" fill="#d9c07a"/>` + r(18,h/2-14,58,34,'#f0e2b8') + `<path d="M24 ${h/2+8}q12-22 24-8t22-8" stroke="#d0201b" stroke-width="2" fill="none" stroke-dasharray="4 3"/>`,
  tower: (w,h) => o(w/2,h/2+4,30,'#526188') + o(w/2,h/2+4,30,'none','stroke="#c79a3a" stroke-width="2"') + `<path d="M${w/2-20} ${h/2+20}L${w/2+18} ${h/2-16}" stroke="#c79a3a" stroke-width="10" stroke-linecap="round"/>` + o(w/2+18,h/2-16,6,'#dff1f5') };

const PAT = { hall:'tile', dining:'rug', library:'wood', study:'wood', conserv:'tile', billiard:'rug', drawing:'rug', music:'wood', kitchen:'tile', gun:'wood', chapel:'flag', maps:'wood', tower:'flag' };
const DEFS = `<defs>
<pattern id="f-wood" width="48" height="24" patternUnits="userSpaceOnUse"><path d="M0 0H48M0 12H48M14 0V12M38 12V24" stroke="#000" stroke-opacity=".2" fill="none"/><path d="M0 1H48M0 13H48" stroke="#fff" stroke-opacity=".08"/></pattern>
<pattern id="f-tile" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#000" fill-opacity=".09"/></pattern>
<pattern id="f-rug" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M10 2l8 8-8 8-8-8z" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="1.500"/><circle cx="10" cy="10" r="1.500" fill="#fff" fill-opacity=".2"/></pattern>
<pattern id="f-flag" width="40" height="28" patternUnits="userSpaceOnUse"><path d="M0 0H40M0 14H40M10 0V14M30 14V28" stroke="#000" stroke-opacity=".22" fill="none"/></pattern>
<radialGradient id="lamp"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>`;
/* small drawings for the evidence file, 64 x 64 */
const INK = '#16130c', ICON = {
  poker: '<path d="M12 54L46 20" stroke="#c79a3a" stroke-width="6" stroke-linecap="round"/><path d="M44 22l10-4-2 10z" fill="#8a6418"/><circle cx="12" cy="54" r="5" fill="#8a6418"/>',
  cue: '<path d="M10 56L54 10" stroke="#7a4a24" stroke-width="7" stroke-linecap="round"/><path d="M36 29L54 10" stroke="#e8c98f" stroke-width="5" stroke-linecap="round"/><circle cx="54" cy="10" r="3" fill="#3b78d8"/>',
  candlestick: '<path d="M22 56h20l-4-6H26z" fill="#a87f1c"/><path d="M29 24h6v26h-6z" fill="#e0b53c"/><path d="M22 20h20l-4 7H26z" fill="#a87f1c"/><path d="M29 8h6v12h-6z" fill="#fbf7ee"/><path d="M32 1q5 5 0 8-5-3 0-8z" fill="#e8782a"/>',
  astrolabe: '<circle cx="32" cy="35" r="22" fill="#c79a3a"/><circle cx="32" cy="35" r="16" fill="#f1dda0"/><path d="M32 19v32M16 35h32M21 24l22 22" stroke="#8a6418" stroke-width="2.500"/><circle cx="32" cy="8" r="5" fill="none" stroke="#8a6418" stroke-width="3"/>',
  metronome: '<path d="M22 8h20l10 48H12z" fill="#d8d5cd"/><path d="M27 16h10l5 28H22z" fill="#8f8a7e"/><path d="M32 46L42 14" stroke="#16130c" stroke-width="2.500"/><path d="M36 26l7 2-2 6-7-2z" fill="#c71a16"/>',
  paperknife: '<path d="M10 54L42 16q8-6 12-6 0 5-6 12L16 58z" fill="#f4ecd6" stroke="#b9a878" stroke-width="2"/><path d="M8 50l10 10-6 2-6-6z" fill="#7c1d2b"/>',
  carver: '<path d="M26 38L50 6q8 12-14 38z" fill="#d8dde0" stroke="#8d9599" stroke-width="1.500"/><path d="M8 56L26 36l9 8-19 18z" fill="#3b2616"/><circle cx="18" cy="52" r="1.700" fill="#e0b53c"/><circle cx="25" cy="44" r="1.700" fill="#e0b53c"/>',
  dividers: '<path d="M32 10L16 58M32 10l16 48" stroke="#9aa3a8" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="11" r="7" fill="#c79a3a"/><path d="M23 36q9 6 18 0" stroke="#c79a3a" stroke-width="3" fill="none"/>',
  secateurs: '<path d="M30 34Q34 8 56 8 52 28 38 40z" fill="#d8dde0" stroke="#8d9599" stroke-width="1.500"/><path d="M10 58l18-24 10 7-17 21q-9 4-11-4z" fill="#3f7040"/>',
  bayonet: '<path d="M22 42L56 6l-26 42z" fill="#d8dde0" stroke="#8d9599" stroke-width="1.500"/><path d="M14 38l14 14" stroke="#8a6418" stroke-width="5" stroke-linecap="round"/><path d="M8 58l12-14" stroke="#5a3a1e" stroke-width="8" stroke-linecap="round"/>',
  wire: '<g fill="none" stroke="#8d9599" stroke-width="3"><circle cx="32" cy="32" r="19"/><circle cx="34" cy="34" r="15"/><path d="M48 44l10 12"/></g><rect x="6" y="28" width="14" height="7" rx="2" fill="#7a4a24"/>',
  bellrope: '<path d="M32 4v34" stroke="#c9ad74" stroke-width="7"/><path d="M29 8l6 4M29 16l6 4M29 24l6 4M29 32l6 4" stroke="#8a6b34" stroke-width="2"/><path d="M26 38h12l3 20H23z" fill="#c71a16"/><circle cx="32" cy="39" r="6" fill="#8f100d"/>',
  curtain: '<path d="M10 10q40 4 24 24t18 16" stroke="#7c1d2b" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M46 46h13l2 14H44z" fill="#e0b53c"/><circle cx="52" cy="47" r="5" fill="#a87f1c"/>',
  twine: '<circle cx="30" cy="34" r="20" fill="#b89b62"/><path d="M13 26q18-8 34 2M11 35q20-8 38 3M15 45q16-6 30 1M22 16q-6 18 4 37M36 15q6 18-2 38" stroke="#7d6636" stroke-width="2" fill="none"/><path d="M48 42q12 2 10 14" stroke="#b89b62" stroke-width="3" fill="none"/>',
  time: '<path d="M24 2h16v14H24zM24 48h16v14H24z" fill="#5a3a1e"/><circle cx="32" cy="32" r="19" fill="#c79a3a"/><circle cx="32" cy="32" r="15" fill="#fffdf5"/><path d="M32 32V21M32 32l8 5" stroke="#16130c" stroke-width="3" stroke-linecap="round"/><path d="M22 22l9 9-5 7M31 31l12-8" stroke="#16130c" fill="none"/>',
  wound: '<circle cx="26" cy="26" r="17" fill="#dff1f5" stroke="#16130c" stroke-width="4"/><path d="M39 39l16 17" stroke="#5a3a1e" stroke-width="8" stroke-linecap="round"/><path d="M26 17q9 10 0 18-9-8 0-18z" fill="#c71a16"/>',
  hand: '<path d="M20 58V40L10 30q3-6 8-1l4 4V13q4-5 7 0v14-19q4-5 7 0v19-16q4-4 7 0v19-10q4-4 6 0v20q0 12-7 18z" fill="#e8b98d" stroke="#8f5a34" stroke-width="2"/>',
  hair: '<circle cx="32" cy="32" r="24" fill="#fffdf5" stroke="#16130c" stroke-width="3"/><path d="M14 40q10-26 18-8t18-8" stroke="var(--h,#b3401a)" stroke-width="3" fill="none" stroke-linecap="round"/>',
  tall: '<path d="M10 4h12v56H10z" fill="#e0b53c"/><path d="M10 12h7M10 20h5M10 28h7M10 36h5M10 44h7M10 52h5" stroke="#16130c" stroke-width="2"/><circle cx="42" cy="17" r="8" fill="#16130c"/><path d="M29 60q0-32 13-32t13 32z" fill="#16130c"/>',
  smoke: '<path d="M6 48h34v8H6z" fill="#fff" stroke="#16130c" stroke-width="2"/><path d="M40 48h10v8H40z" fill="#8f8a7e"/><path d="M48 42q8-8 0-16t2-18" stroke="#8f8a7e" stroke-width="4" fill="none" stroke-linecap="round"/>',
  gap: '<path d="M8 22h48v34H8z" fill="#5a3a1e"/><path d="M13 27h38v24H13z" fill="#7c1d2b"/><path d="M20 45L44 32" stroke="#fff" stroke-width="5" stroke-dasharray="4 4" opacity=".7"/>',
  motive: '<path d="M10 8h36l8 8v42H10z" fill="#fffdf5" stroke="#16130c" stroke-width="2"/><path d="M18 20h24M18 28h28M18 36h28M18 44h14" stroke="#8f8a7e" stroke-width="2.500"/><circle cx="43" cy="47" r="8" fill="#c71a16"/><path d="M39 47l3 3 5-6" stroke="#fff" stroke-width="2" fill="none"/>',
  secret: '<path d="M6 16h52v36H6z" fill="#f0e2b8" stroke="#16130c" stroke-width="2"/><path d="M6 16l26 21 26-21" fill="none" stroke="#16130c" stroke-width="2"/><circle cx="32" cy="38" r="7" fill="#4a3b6b"/>' };
const icon = (k, hair) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"${hair ? ` style="--h:${HAIR[hair][0]}"` : ''}>${ICON[k] || ICON.motive}</svg>`;
function plan(c, opt) {
  /* opt: {tokens:[{p,room,cls}], searched:Set, sel, body:bool, marks} */
  const T = opt.tokens || [], S = [DEFS];
  S.push(`<rect x="-14" y="-14" width="${12*U+28}" height="${9*U+28}" fill="#16130c" rx="4"/>`);
  for (const m of c.rooms) {
    const w = m.w * U, h = m.h * U, seen = opt.searched?.has(m.id);
    S.push(`<g transform="translate(${m.x*U} ${m.y*U})" class="room${opt.sel === m.id ? ' sel' : ''}" data-room="${m.id}" tabindex="0" role="button" aria-label="${m.name}${seen ? ', searched' : ''}">`);
    S.push(`<rect class="fl" x="3" y="3" width="${w-6}" height="${h-6}" fill="${FLOOR[m.kind]}"/><rect x="3" y="3" width="${w-6}" height="${h-6}" fill="url(#f-${PAT[m.kind]})"/><ellipse cx="${w/2}" cy="${h/2}" rx="${w*.55}" ry="${h*.6}" fill="url(#lamp)"/><path d="M3 3h${w-6}v9H3z" fill="#000" opacity=".18"/><path d="M3 3h9v${h-6}H3z" fill="#000" opacity=".1"/>`);
    S.push(`<g class="furn" transform="scale(1.22)">${FURN[m.kind](w / 1.22, h / 1.22)}</g>`);
    if (opt.body && m.id === c.scene) S.push(`<g transform="translate(${w/2} ${h/2+6}) rotate(-24)" fill="none" stroke="#fff" stroke-width="3.500" stroke-linejoin="round"><circle cx="0" cy="-30" r="9"/><path d="M-9-19L-28-30l-4 7L-12-6l-3 40h9l5-24 8 24h9L9-6l20 8 3-7L9-19z"/></g>`);
    const big = opt.small, label = big ? opt.small[m.kind] : m.name, tw = label.length * (big ? 14.5 : 8.3) + 14;
    S.push(`<rect x="3" y="3" width="${tw}" height="${big ? 35 : 23}" fill="#16130c"/><text x="10" y="${big ? 30 : 20}" class="rl"${big ? ' style="font-size:29px"' : ''}>${label}</text>`);
    if (seen) S.push(`<g transform="translate(${w-17} 17)"><circle r="9" fill="#f7c81e"/><path d="M-4 0l3 3.500 5.500-7" stroke="#16130c" stroke-width="2.500" fill="none"/></g>`);
    /* detectives looking at this room */
    (opt.eyes?.[m.id] || []).forEach((e, i) => S.push(`<g transform="translate(${20 + i * 26} ${h - 20})"><circle r="12" fill="${e.c}" stroke="#fff" stroke-width="2.500"/><text class="eye" y="5" text-anchor="middle">${e.i}</text></g>`));
    /* windows on the outside walls, with the storm behind them */
    if (m.y === 0) S.push(`<path d="M${w*.6} -9h${w*.28}v9h-${w*.28}z" fill="#7fb3c9"/>`); if (m.y + m.h === 9) S.push(`<path d="M${w*.36} ${h}h${w*.28}v9h-${w*.28}z" fill="#7fb3c9"/>`);
    S.push('</g>');
  }
  /* doors: a gap on every wall shared with the hall, and between side neighbours */
  const hall = c.rooms[0];
  for (const m of c.rooms) if (m.id) {
    const x0 = Math.max(m.x, hall.x), x1 = Math.min(m.x + m.w, hall.x + hall.w), y0 = Math.max(m.y, hall.y), y1 = Math.min(m.y + m.h, hall.y + hall.h);
    if (x1 > x0 && (y0 === y1)) S.push(r((x0 + x1) / 2 * U - 14, y0 * U - 4, 28, 8, '#e9dfc3'));
    else if (y1 > y0 && x0 === x1) S.push(r(x0 * U - 4, (y0 + y1) / 2 * U - 14, 8, 28, '#e9dfc3'));
    else { const n = c.rooms.find(q => q.id && q.id !== m.id && Math.min(q.x + q.w, m.x + m.w) > Math.max(q.x, m.x) && (q.y === m.y + m.h || q.y + q.h === m.y));
      if (n) S.push(r((Math.min(n.x + n.w, m.x + m.w) + Math.max(n.x, m.x)) / 2 * U - 14, (n.y > m.y ? n.y : m.y) * U - 4, 28, 8, '#e9dfc3')); }
  }
  const by = {}; T.forEach(t => (by[t.room] ??= []).push(t));
  for (const k in by) { const m = c.rooms[k], a = by[k], per = Math.max(3, Math.floor(m.w * U / 46));
    a.forEach((t, i) => { const row = Math.floor(i / per), inRow = Math.min(per, a.length - row * per);
      const x = m.x * U + m.w * U / 2 + (i % per - (inRow - 1) / 2) * 44, yy = m.y * U + m.h * U - 28 - row * 42;
      S.push(`<g class="tok ${t.cls || ''}" data-p="${t.p}" style="transform:translate(${x}px,${yy}px)"><circle r="21" class="ring"/><svg x="-18" y="-18" width="36" height="36" viewBox="22 ${c.people[t.p].tall === 'tall' ? 12 : 25} 56 56" style="border-radius:50%;overflow:hidden">${portrait(c.people[t.p], { k: 'm' + (opt.k || ''), dead: t.dead }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></g>`); }); }
  return `<svg viewBox="-16 -16 ${12*U+32} ${9*U+32}" class="plan">${S.join('')}</svg>`;
}
return { portrait, plan, icon, U };
})();
