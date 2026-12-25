'use strict';
/* Rain, wind and the occasional thunder, synthesised. Off until asked for. */
const Sound = (() => {
let ac, master, timer;
function noise(sec) { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function start() {
  ac ??= new (self.AudioContext || self.webkitAudioContext)(); ac.resume();
  if (master) { master.gain.setTargetAtTime(.5, ac.currentTime, .4); }
  else {
    master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination);
    const n = noise(4);
    for (const [type, f, g] of [['highpass', 2400, .05], ['bandpass', 700, .05], ['lowpass', 220, .16]]) {
      const s = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain();
      s.buffer = n; s.loop = true; q.type = type; q.frequency.value = f; v.gain.value = g; s.connect(q).connect(v).connect(master); s.start();
      if (type === 'lowpass') { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = .09; a.gain.value = .08; l.connect(a).connect(v.gain); l.start(); }
    }
  }
  clearInterval(timer); timer = setInterval(() => Math.random() < .3 && thunder(), 12000);
}
function stop() { clearInterval(timer); master?.gain.setTargetAtTime(0, ac.currentTime, .2); }
function thunder() { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; s.buffer = noise(4); q.type = 'lowpass'; q.frequency.setValueAtTime(260, t); q.frequency.exponentialRampToValueAtTime(50, t + 3.5); v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(.8, t + .12); v.gain.exponentialRampToValueAtTime(.001, t + 3.8); s.connect(q).connect(v).connect(master); s.start(); }
function sting() { if (!on) return; [[196, 0], [233, .02], [277, .04], [98, .06]].forEach(([f, d]) => { const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + d; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.25, t); v.gain.exponentialRampToValueAtTime(.001, t + 2.2); o.connect(v).connect(master); o.start(t); o.stop(t + 2.3); }); }
function tick() { if (!on) return; const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.frequency.value = 880; v.gain.setValueAtTime(.12, t); v.gain.exponentialRampToValueAtTime(.001, t + .15); o.connect(v).connect(master); o.start(t); o.stop(t + .16); }
let on = false;
/* phones silence the page after a call or a locked screen: wake it on the next press, and rest while hidden */
addEventListener('pointerdown', () => { if (on && ac.state !== 'running') ac.resume(); });
document.addEventListener('visibilitychange', () => { if (on) document.hidden ? ac.suspend() : ac.resume(); });
return { tick, toggle() { on = !on; on ? start() : stop(); return on; }, sting, get on() { return on; } };
})();
