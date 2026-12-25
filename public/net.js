'use strict';
/* The link between detectives. Together: one shared, ordered list of actions. Race: only progress is shared. */
const Net = (() => {
let ws = null, retry, room = null, hooks = {}, N = { on: false, who: [], me: 0 };
const ns = 'dbb' + (self.name || '');
let uid; try { uid = sessionStorage.getItem(ns + 'uid'); } catch {}
if (!uid) { uid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem(ns + 'uid', uid); } catch {} }
function connect() {
  clearTimeout(retry); const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${room}&id=${uid}`);
  s.onopen = () => s.send(JSON.stringify({ t: 'hello', ...hooks.hello() }));
  s.onmessage = e => { if (s !== ws) return; const m = JSON.parse(e.data);
    if (m.t === 'none' || m.t === 'full' || m.t === 'busy') { leave(); return hooks.refused(m.t); }
    if (m.t === 'all') { N.on = true; hooks.all(m); } if (m.t === 'act') hooks.act(m); if (m.t === 'who') { N.who = m.p; N.me = m.me; hooks.who(); } };
  s.onclose = () => { if (s !== ws) return; N.on = false; hooks.who(); retry = setTimeout(connect, 1500); };
}
function join(code, h) { leave(); room = code; hooks = h; connect(); }
function leave() { const s = ws; ws = null; clearTimeout(retry); s?.close(); room = null; N.on = false; N.who = []; }
const send = o => ws?.readyState === 1 && N.on && (ws.send(JSON.stringify(o)), true);
Object.assign(N, { join, leave, send, drop: () => { N.on = false; ws?.close(); } }); Object.defineProperty(N, 'room', { get: () => room });
return N;
})();
