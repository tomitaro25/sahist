/**
 * Șahist — tot ce se salvează pe dispozitiv (localStorage, prefix „sahist_”).
 * Cheile din versiunile vechi (settings, stats, lesson_progress) sunt citite o dată și convertite.
 */
(function () {
  'use strict';
  const PRE = 'sahist_', V = PRE + 'v8_';
  // Cu localStorage blocat sau plin, aplicația merge mai departe din memorie, până la închidere
  const mem = new Map();
  const LS = {
    get(k) { if (mem.has(k)) return mem.get(k); try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); mem.delete(k); return true; } catch { mem.set(k, v); return false; } },
    del(k) { mem.delete(k); try { localStorage.removeItem(k); } catch { /* blocat */ } },
    keys() { let l = []; try { l = Object.keys(localStorage); } catch { /* blocat */ } return [...new Set(l.concat([...mem.keys()]))].filter(k => k.startsWith(V)); },
  };
  const read = (k, d) => { try { const v = LS.get(k); const j = v === null ? d : JSON.parse(v); return j === null || (d !== null && typeof j !== typeof d) || Array.isArray(j) !== Array.isArray(d) && d !== null ? d : j; } catch { return d; } };
  let warned = false;
  const write = (k, v) => {
    if (LS.set(k, JSON.stringify(v))) return true;
    if (!warned) { warned = true; const tell = () => window.toast('Nu pot salva pe acest dispozitiv: spațiul e plin sau blocat de browser. Progresul nou se pierde la închidere.'); if (typeof window.toast === 'function') tell(); else addEventListener('load', tell); }
    return false;
  };
  const today = (t) => { const d = t ? new Date(t) : new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return today(d); };

  // Nivelurile vechi 1–20 → cei 8 adversari de acum
  const oldLevel = n => (n <= 2 ? n : n <= 5 ? 3 : n <= 10 ? 4 : n <= 12 ? 5 : n <= 15 ? 6 : n <= 19 ? 7 : 8);

  // ── Verificarea datelor: și la citire, și la încărcarea unei copii ──
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const int = (x, lo, hi, d) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d);
  const has = (l, x) => l.includes(x), BIG = 1e7, DATE = /^\d{4}-\d\d-\d\d$/, ID = /^[\w-]{1,60}$/;
  const isUci = x => typeof x === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(x);
  const entries = (o, f) => { const r = {}; for (const k of Object.keys(o)) { const v = f(k, o[k]); if (v !== undefined) r[k] = v; } return r; };
  const PICK = { color: ['w', 'b', 'r'], mode: ['ai', '2'], theme: ['auto', 'light', 'dark'], board: ['verde', 'lemn'], notation: ['ro', 'en'], legal: [true, false], sound: [true, false], coords: [true, false], level: [1, 2, 3, 4, 5, 6, 7, 8] };
  const cleanEv = e => obj(e) && Number.isFinite(e.c) && (e.m === null || Number.isFinite(e.m)) && (e.b === null || isUci(e.b)) && Array.isArray(e.l) && e.l.every(isUci);
  /** O partidă fără câmpuri necunoscute, sau null. */
  function cleanGame(g) {
    if (!obj(g) || typeof g.id !== 'string' || !ID.test(g.id) || !Array.isArray(g.moves) || !g.moves.every(isUci) || (g.fen && !Rules.validFen(g.fen))) return null;
    const mode = has(['ai', '2', 'pgn'], g.mode) ? g.mode : 'ai';
    if (mode === 'ai' && (!has(PICK.level, g.level) || !has(['w', 'b'], g.me))) return null;
    const r = { id: g.id, mode, moves: g.moves, date: int(g.date, 0, 8e15, 0), me: has(['w', 'b'], g.me) ? g.me : null, hints: int(g.hints, 0, BIG, 0), undos: int(g.undos, 0, BIG, 0) };
    if (has(PICK.level, g.level)) r.level = g.level; if (g.fen) r.fen = g.fen; if (g.imported) r.imported = true; if (g.practice) r.practice = true;
    if (has(['win', 'loss', 'draw'], g.result)) r.result = g.result; r.winner = has(['w', 'b'], g.winner) ? g.winner : null;
    if (has(['mate', 'stalemate', 'material', 'fifty', 'repetition', 'resign'], g.reason)) r.reason = g.reason;
    if (typeof g.title === 'string') r.title = g.title.slice(0, 80);
    const pct = x => x === null || (Number.isFinite(x) && x >= 0 && x <= 100);
    if (Array.isArray(g.ev) && g.ev.length === g.moves.length + 1 && g.ev.every(cleanEv) && Array.isArray(g.mk) && g.mk.length === g.moves.length && g.mk.every(k => has([0, 1, 2, 3], k)) && obj(g.acc) && pct(g.acc.w) && pct(g.acc.b)) Object.assign(r, { ev: g.ev, mk: g.mk, acc: { w: g.acc.w, b: g.acc.b }, mined: int(g.mined, 0, BIG, 0) });
    return r;
  }
  const CLEAN = {
    settings: o => entries(o, (k, v) => (PICK[k] && has(PICK[k], v) ? v : undefined)),
    base: o => ({ win: int(o.win, 0, BIG, 0), loss: int(o.loss, 0, BIG, 0), draw: int(o.draw, 0, BIG, 0) }),
    lessons: o => entries(o, k => (ID.test(k) ? 1 : undefined)),
    cards: o => entries(o, (k, c) => (ID.test(k) && obj(c) && DATE.test(c.due) ? { n: int(c.n, 0, 99, 0), ok: int(c.ok, 0, BIG, 0), ko: int(c.ko, 0, BIG, 0), due: c.due } : undefined)),
    train: o => ({ lvl: int(o.lvl, 1, 5, 1), prog: int(o.prog, -4, 5, 0), ...Object.fromEntries(['run', 'solved', 'best', 'coord', 'cur'].map(k => [k, int(o[k], 0, BIG, 0)])) }),
    days: o => entries(o, (k, v) => (DATE.test(k) ? int(v, 0, BIG, 0) : undefined)),
  };
  const okMine = p => obj(p) && ID.test(p.id || '') && Rules.validFen(p.fen) && Array.isArray(p.line) && p.line.length > 0 && p.line.every(isUci) && isUci(p.was) && (!p.last || isUci(p.last));
  const sec = k => { const o = read(V + k, {}); return CLEAN[k](obj(o) ? o : {}); };

  if (LS.get(V + 'settings') === null) {
    const o = read(PRE + 'settings', {}), st = read(PRE + 'stats', {});
    write(V + 'settings', {
      color: o.playerColor === 'b' ? 'b' : 'w',
      level: typeof o.engineLevel === 'number' ? oldLevel(o.engineLevel) : 1,
      legal: o.showLegalMoves !== false,
    });
    const n = x => (Number.isFinite(x) && x > 0 ? x : 0);
    write(V + 'base', { win: n(st.wins), loss: n(st.losses), draw: n(st.draws) });
    // Lecțiile de deschideri au aceleași linii; tacticile și finalurile s-au rescris, deci se iau de la capăt
    const lp = read(PRE + 'lesson_progress', {}), done = {};
    for (const m of ['italian-game', 'sicilian-defense', 'french-defense']) for (const id in lp[m] || {}) done[id] = 1;
    write(V + 'lessons', done);
  }

  const DEF = { color: 'w', level: 1, legal: true, sound: true, theme: 'auto', board: 'verde', notation: 'ro', coords: true, mode: 'ai' };
  const S = {
    today, addDays,
    get settings() { return Object.assign({}, DEF, sec('settings')); },
    set(o) { write(V + 'settings', Object.assign(S.settings, o)); },

    get current() { return cleanGame(read(V + 'current', null)); },
    set current(g) { if (g) write(V + 'current', g); else LS.del(V + 'current'); },

    get base() { return sec('base'); },
    get games() { return read(V + 'games', []).map(cleanGame).filter(Boolean); },
    saveGame(g) {
      const all = S.games, i = all.findIndex(x => x.id === g.id);
      if (i >= 0) all[i] = g; else all.unshift(g);
      // Partidele care ies din listă rămân în totaluri
      const b = S.base;
      while (all.length > 80) { const x = all.pop(); if (x.result && !x.imported && x.mode !== '2' && !x.practice) b[x.result]++; }
      write(V + 'base', b); write(V + 'games', all);
    },
    deleteGame(id) {
      const all = S.games, g = all.find(x => x.id === id), b = S.base;
      if (g && g.result && !g.imported && g.mode !== '2' && !g.practice) { b[g.result]++; write(V + 'base', b); }
      write(V + 'games', all.filter(x => x.id !== id));
    },

    get lessons() { return sec('lessons'); },
    lessonDone(id) { const l = S.lessons; l[id] = 1; write(V + 'lessons', l); S.active(); },

    // ── Repetare la intervale ── cheie → { n: treapta, due: 'AAAA-LL-ZZ', ok, ko }
    get cards() { return sec('cards'); },
    grade(id, good, due) {
      const all = S.cards, c = all[id] || { n: 0, ok: 0, ko: 0 }, STEP = [1, 3, 7, 16, 35, 80];
      if (good) { c.due = addDays(STEP[Math.min(c.n, 5)]); c.n++; c.ok++; } else { c.n = 0; c.ko++; c.due = addDays(1); }
      if (due) c.due = due;
      all[id] = c; write(V + 'cards', all); S.active();
      return c;
    },
    isDue(c) { return !!c && c.due <= today(); },

    get mine() { return read(V + 'mine', []).filter(okMine); },
    addMine(list) {
      const all = S.mine, have = new Set(all.map(p => p.id));
      const add = list.filter(p => !have.has(p.id));
      write(V + 'mine', add.concat(all).slice(0, 120)); return add.length;
    },

    get train() { return sec('train'); },
    set train(t) { write(V + 'train', t); },

    get days() { return sec('days'); },
    active() { const d = S.days, t = today(); d[t] = (d[t] || 0) + 1; write(V + 'days', d); },
    streak() {
      const d = S.days; let n = 0, i = d[today()] ? 0 : -1;
      while (d[addDays(i)]) { n++; i--; }
      return n;
    },

    backup() {
      const data = {};
      for (const k of LS.keys()) data[k.slice(V.length)] = read(k, null);
      return JSON.stringify({ app: 'sahist', v: 8, date: today(), data }, null, 1);
    },
    /** Verifică tot înainte să scrie ceva, apoi înlocuiește progresul. Dacă nu încape, pune la loc ce era. */
    restore(txt) {
      let j; try { j = JSON.parse(txt); } catch { return false; }
      if (!obj(j) || j.app !== 'sahist' || !obj(j.data)) return false;
      const d = j.data, out = {}, legal = (fen, l) => { const t = new Rules.Game(fen || undefined); return l.every(m => t.move(m)); };
      for (const k of Object.keys(CLEAN)) if (d[k]) { if (!obj(d[k])) return false; out[k] = CLEAN[k](d[k]); }
      if (d.games) { if (!Array.isArray(d.games)) return false; out.games = d.games.map(cleanGame); if (!out.games.every(g => g && legal(g.fen, g.moves))) return false; }
      if (d.mine) { if (!Array.isArray(d.mine) || !d.mine.every(p => okMine(p) && legal(p.fen, p.line) && legal(p.fen, [p.was]))) return false; out.mine = d.mine; }
      if (d.current) { out.current = cleanGame(d.current); if (!out.current || !legal(out.current.fen, out.current.moves)) return false; }
      if (!Object.keys(out).length) return false;
      const old = LS.keys().map(k => [k, LS.get(k)]);
      // Setările rămân dacă fișierul nu le are; restul se înlocuiește
      LS.keys().forEach(k => { if (k !== V + 'settings') LS.del(k); });
      if (Object.keys(out).every(k => write(V + k, out[k]))) return true;
      LS.keys().forEach(LS.del); old.forEach(([k, v]) => LS.set(k, v)); return false;
    },
    wipe() { LS.keys().forEach(LS.del); write(V + 'settings', DEF); },
  };
  window.Store = S;
})();
