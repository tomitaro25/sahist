/**
 * Șahist — tot ce se salvează pe dispozitiv (localStorage, prefix „sahist_”).
 * Cheile din versiunile vechi (settings, stats, lesson_progress) sunt citite o dată și convertite.
 */
(function () {
  'use strict';
  const PRE = 'sahist_', V = PRE + 'v8_';
  const read = (k, d) => { try { const v = localStorage.getItem(k); const j = v === null ? d : JSON.parse(v); return j === null || (d !== null && typeof j !== typeof d) || Array.isArray(j) !== Array.isArray(d) && d !== null ? d : j; } catch { return d; } };
  let warned = false;
  const write = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch { if (!warned && window.toast) { warned = true; toast('Nu mai am loc de salvare pe dispozitiv. Progresul nou s-ar putea pierde.'); } return false; }
  };
  const today = (t) => { const d = t ? new Date(t) : new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return today(d); };

  // Nivelurile vechi 1–20 → cei 8 adversari de acum
  const oldLevel = n => (n <= 2 ? n : n <= 5 ? 3 : n <= 10 ? 4 : n <= 12 ? 5 : n <= 15 ? 6 : n <= 19 ? 7 : 8);

  if (localStorage.getItem(V + 'settings') === null) {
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
    get settings() { return Object.assign({}, DEF, read(V + 'settings', {})); },
    set(o) { write(V + 'settings', Object.assign(S.settings, o)); },

    get current() { return read(V + 'current', null); },
    set current(g) { if (g) write(V + 'current', g); else localStorage.removeItem(V + 'current'); },

    get base() { return Object.assign({ win: 0, loss: 0, draw: 0 }, read(V + 'base', {})); },
    get games() { return read(V + 'games', []).filter(g => g && Array.isArray(g.moves)); },
    saveGame(g) {
      const all = S.games, i = all.findIndex(x => x.id === g.id);
      if (i >= 0) all[i] = g; else all.unshift(g);
      // Partidele care ies din listă rămân în totaluri
      const b = S.base;
      while (all.length > 80) { const x = all.pop(); if (x.result && !x.imported && x.mode !== '2') b[x.result]++; }
      write(V + 'base', b); write(V + 'games', all);
    },
    deleteGame(id) {
      const all = S.games, g = all.find(x => x.id === id), b = S.base;
      if (g && g.result && !g.imported && g.mode !== '2') { b[g.result]++; write(V + 'base', b); }
      write(V + 'games', all.filter(x => x.id !== id));
    },

    get lessons() { return read(V + 'lessons', {}); },
    lessonDone(id) { const l = S.lessons; l[id] = 1; write(V + 'lessons', l); S.active(); },

    // ── Repetare la intervale ── cheie → { n: treapta, due: 'AAAA-LL-ZZ', ok, ko }
    get cards() { return read(V + 'cards', {}); },
    grade(id, good, due) {
      const all = S.cards, c = all[id] || { n: 0, ok: 0, ko: 0 }, STEP = [1, 3, 7, 16, 35, 80];
      if (good) { c.due = addDays(STEP[Math.min(c.n, 5)]); c.n++; c.ok++; } else { c.n = 0; c.ko++; c.due = addDays(1); }
      if (due) c.due = due;
      all[id] = c; write(V + 'cards', all); S.active();
      return c;
    },
    isDue(c) { return !!c && c.due <= today(); },

    get mine() { return read(V + 'mine', []); },
    addMine(list) {
      const all = S.mine, have = new Set(all.map(p => p.id));
      const add = list.filter(p => !have.has(p.id));
      write(V + 'mine', add.concat(all).slice(0, 120)); return add.length;
    },

    get train() { return Object.assign({ lvl: 1, run: 0, solved: 0, best: 0, coord: 0 }, read(V + 'train', {})); },
    set train(t) { write(V + 'train', t); },

    get days() { return read(V + 'days', {}); },
    active() { const d = S.days, t = today(); d[t] = (d[t] || 0) + 1; write(V + 'days', d); },
    streak() {
      const d = S.days; let n = 0, i = d[today()] ? 0 : -1;
      while (d[addDays(i)]) { n++; i--; }
      return n;
    },

    backup() {
      const data = {};
      for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(V)) data[k.slice(V.length)] = read(k, null); }
      return JSON.stringify({ app: 'sahist', v: 8, date: today(), data }, null, 1);
    },
    /** Verifică fiecare secțiune înainte să scrie ceva. */
    restore(txt) {
      let j; try { j = JSON.parse(txt); } catch { return false; }
      if (!j || j.app !== 'sahist' || !j.data || typeof j.data !== 'object') return false;
      const obj = x => x && typeof x === 'object' && !Array.isArray(x);
      const R = window.Rules, okFen = f => { try { const g = new R.Game(f); return g.king('w') >= 0 && g.king('b') >= 0; } catch { return false; } };
      const u = x => typeof x === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(x);
      const okGame = g => {
        if (!obj(g) || !/^[\w-]{1,40}$/.test(g.id || '') || !Array.isArray(g.moves) || !g.moves.every(u)) return false;
        if (g.fen && !okFen(g.fen)) return false;
        const t = new R.Game(g.fen || undefined); return g.moves.every(m => t.move(m));
      };
      const okMine = p => obj(p) && /^[\w-]{1,60}$/.test(p.id || '') && okFen(p.fen) && Array.isArray(p.line) && p.line.length > 0 && p.line.every(u);
      const test = { settings: obj, base: obj, lessons: obj, cards: obj, train: obj, days: obj, games: x => Array.isArray(x) && x.every(okGame), mine: x => Array.isArray(x) && x.every(okMine), current: okGame };
      const d = j.data, keys = Object.keys(d).filter(k => test[k] && d[k] !== null);
      if (!keys.length || !keys.every(k => test[k](d[k]))) return false;
      return keys.every(k => write(V + k, d[k]));
    },
    wipe() { Object.keys(localStorage).filter(k => k.startsWith(V)).forEach(k => localStorage.removeItem(k)); write(V + 'settings', DEF); },
  };
  window.Store = S;
})();
