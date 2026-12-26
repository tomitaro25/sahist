/** Șahist — sunete scurte, generate în browser. */
(function () {
  'use strict';
  let ac;
  function tick(freq, dur, gain, type, at) {
    const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * .6, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  const K = {
    move: () => { tick(300, .07, .16, 'triangle'); }, capture: () => { tick(210, .09, .24, 'triangle'); tick(420, .05, .1, 'square'); },
    check: () => { tick(520, .1, .14, 'triangle'); tick(700, .12, .12, 'triangle', .07); },
    good: () => { tick(660, .12, .1); tick(990, .2, .1, 'sine', .1); }, bad: () => { tick(180, .18, .16, 'sawtooth'); },
    end: () => { [440, 554, 659].forEach((f, i) => tick(f, .3, .09, 'sine', i * .11)); },
  };
  window.sfx = k => {
    if (!Store.settings.sound || !(navigator.userActivation ? navigator.userActivation.hasBeenActive : true)) return;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); K[k](); } catch { /* fără sunet */ }
  };
  window.sfxMove = (rec, st) => sfx(st && st.check ? 'check' : rec.m.cap ? 'capture' : 'move');
})();
