/**
 * Șahist — adversarii și analiza.
 *  - Stockfish 18 lite, într-un Web Worker, cu o coadă de cereri (joc, indiciu, analiză).
 *  - Un motor mic, local, pentru primii doi adversari și ca rezervă dacă Stockfish nu pornește.
 */
(function () {
  'use strict';
  const { Game, uci } = window.Rules;
  const DIR = 'stockfish/', JS = DIR + 'stockfish-18-lite-single.js', WASM = DIR + 'stockfish-18-lite-single.wasm';
  const CACHE = 'sahist-engine-18';

  /** Adversarii. Elo e scris doar unde Stockfish îl garantează prin UCI_Elo (minimum 1320). */
  const LEVELS = [
    null,
    { name: 'Pionul', piece: 'p', desc: 'Abia a învățat regulile. Greșește des.', local: 1 },
    { name: 'Pionul trecut', piece: 'p', desc: 'Vede capturile simple, dar uită de apărare.', local: 2 },
    { name: 'Calul', piece: 'n', desc: 'Joacă ordonat, cu câte o scăpare.', skill: 0, depth: 2, slip: 0.22 },
    { name: 'Nebunul', piece: 'b', desc: 'Jucător de club la început. Aproximativ 1320 Elo.', elo: 1320, ms: 350 },
    { name: 'Turnul', piece: 'r', desc: 'Pedepsește greșelile. Aproximativ 1600 Elo.', elo: 1600, ms: 450 },
    { name: 'Dama', piece: 'q', desc: 'Tactică serioasă. Aproximativ 1950 Elo.', elo: 1950, ms: 600 },
    { name: 'Regele', piece: 'k', desc: 'Nivel de maestru. Aproximativ 2400 Elo.', elo: 2400, ms: 800 },
    { name: 'Stockfish', piece: 'k', desc: 'Motorul la putere maximă. Nimeni nu câștigă.', ms: 1200 },
  ];

  // ── Stockfish ──────────────────────────────────────────────────
  let w = null, ready = null, onLine = null, chain = Promise.resolve(), failed = 0, job = null;
  const listeners = new Set();
  const say = (state, pct) => { api.state = state; listeners.forEach(f => f(state, pct)); };

  /** Descarcă motorul o singură dată, cu progres, și îl păstrează pentru modul offline. */
  async function fetchEngine() {
    if (!('caches' in window) || location.protocol === 'file:') return;
    let c; try { c = await caches.open(CACHE); } catch { return; }
    // Fără rețea și fără copie salvată, eroarea trece mai departe și jucăm imediat contra motorului simplu
    const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
    const keep = (u, r) => c.put(u, r).catch(() => { /* fără loc: rămâne doar pentru sesiunea asta */ });
    if (!(await c.match(JS))) await keep(JS, await get(JS));
    if (await c.match(WASM)) return;
    const r = await get(WASM);
    const total = 7295411, rd = r.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; say('loading', Math.min(99, Math.round(got / total * 100))); }
    await keep(WASM, new Response(new Blob(parts), { headers: { 'Content-Type': 'application/wasm' } }));
  }

  function kill() {
    if (w) w.terminate();
    w = null; ready = null; onLine = null;
    if (job) { const j = job; job = null; j.fail(new Error('oprit')); }
  }

  function start() {
    if (ready) return ready;
    if (failed && Date.now() - failed < 20000) return Promise.reject(new Error('indisponibil'));
    say('loading', 0);
    ready = (async () => {
      await fetchEngine();
      w = new Worker(JS);
      w.onmessage = e => { if (onLine && typeof e.data === 'string') onLine(e.data); };
      const dead = new Promise((_, no) => { w.onerror = () => { no(new Error('worker')); kill(); say('error'); failed = Date.now(); }; });
      dead.catch(() => {});
      await Promise.race([dead, cmd(['uci'], /^uciok/, 30000)]);
      await cmd(['setoption name Hash value 32', 'isready'], /^readyok/, 10000);
      failed = 0; say('ready');
    })();
    ready.catch(() => { failed = Date.now(); if (w) w.terminate(); w = null; ready = null; say('error'); });
    return ready;
  }

  function cmd(lines, end, ms, each) {
    return new Promise((ok, no) => {
      const t = setTimeout(() => { onLine = null; job = null; no(new Error('timp depășit')); }, ms);
      job = { fail: e => { clearTimeout(t); no(e); } };
      onLine = l => { if (each) each(l); if (end.test(l)) { clearTimeout(t); onLine = null; job = null; ok(l); } };
      for (const l of lines) w.postMessage(l);
    });
  }

  let applied = '';
  /** `from: { fen, moves }` îi dă motorului și istoricul, ca să vadă repetările. opts: { depth | ms, multipv, elo, skill, dead() } → [{ cp, mate, pv:[uci] }] din perspectiva celui la mutare */
  function search(fen, opts, first) {
    const run = async () => {
      if (opts.dead && opts.dead()) return null;
      await start();
      const o = [`setoption name MultiPV value ${opts.multipv || 1}`, `setoption name Skill Level value ${opts.skill ?? 20}`,
        `setoption name UCI_LimitStrength value ${!!opts.elo}`];
      if (opts.elo) o.push(`setoption name UCI_Elo value ${opts.elo}`);
      const k = o.join('|');
      if (k !== applied || !w._set) { await cmd(o.concat('isready'), /^readyok/, 8000); applied = k; w._set = 1; }
      if (opts.dead && opts.dead()) return null;
      const res = [];
      const best = await cmd([`position fen ${opts.from ? `${opts.from.fen} moves ${opts.from.moves.join(' ')}` : fen}`, opts.depth ? `go depth ${opts.depth}` : `go movetime ${opts.ms}`], /^bestmove/, 40000, l => {
        const m = l.match(/ multipv (\d+) score (cp|mate) (-?\d+) .*? pv (.+)$/);
        if (m && !/bound/.test(l)) res[m[1] - 1] = { cp: m[2] === 'cp' ? +m[3] : (+m[3] > 0 ? 10000 : -10000), mate: m[2] === 'mate' ? +m[3] : null, pv: m[4].split(' ') };
      });
      const b = best.split(' ')[1];
      res.best = b && b !== '(none)' ? b : null;
      return res;
    };
    const p = chain.then(run, run).catch(e => { if (/timp/.test(e.message)) kill(); throw e; });
    chain = p.catch(() => {});
    return p;
  }

  // ── Motorul mic ────────────────────────────────────────────────
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  function evalBoard(g) {
    let s = 0, men = 0;
    for (let i = 0; i < 64; i++) { const p = g.b[i]; if (p && !'pPkK'.includes(p)) men++; }
    for (let i = 0; i < 64; i++) {
      const p = g.b[i]; if (!p) continue;
      const white = p < 'a', t = p.toLowerCase(), r = white ? 7 - (i >> 3) : i >> 3, c = i & 7;
      const mid = 3.5 - Math.max(Math.abs(3.5 - c), Math.abs(3.5 - r));
      let v = VAL[t];
      if (t === 'p') v += r * 6 + (c > 1 && c < 6 ? mid * 6 : 0) + (men < 5 ? r * r * 3 : 0);
      else if (t === 'n') v += mid * 14; else if (t === 'b') v += mid * 8 + (r > 0 ? 8 : 0);
      else if (t === 'q') v += mid * 3; else if (t === 'r') v += r === 6 ? 20 : 0;
      else v += men < 5 ? mid * 16 : (r === 0 ? (c > 5 || c < 3 ? 30 : 0) : -r * 22);
      s += white ? v : -v;
    }
    return g.turn === 'w' ? s : -s;
  }
  const order = ms => ms.sort((a, b) => ((b.cap ? VAL[b.cap.toLowerCase()] * 10 - VAL[b.piece.toLowerCase()] : 0) + (b.promo === 'q' ? 9000 : 0)) - ((a.cap ? VAL[a.cap.toLowerCase()] * 10 - VAL[a.piece.toLowerCase()] : 0) + (a.promo === 'q' ? 9000 : 0)));
  function nega(g, d, a, b, end) {
    let ms = g.moves();
    if (!ms.length) return g.inCheck() ? -20000 - d : 0;
    if (g.half >= 100 || g.insufficient()) return 0;
    if (d <= 0) {
      const e = evalBoard(g); if (e >= b || d < -4) return e; if (e > a) a = e;
      ms = ms.filter(m => m.cap || m.promo === 'q'); if (!ms.length) return e;
    }
    let best = d <= 0 ? a : -Infinity;
    for (const m of order(ms)) {
      const u = g.push(m), v = -nega(g, d - 1, -b, -a, end); g.pop(u);
      if (v > best) best = v; if (v > a) a = v; if (a >= b || performance.now() > end) break;
    }
    return best;
  }
  function localBest(fen, depth, ms, noise) {
    const g = new Game(fen), end = performance.now() + ms; let list = order(g.moves()).map(m => ({ m, v: 0 }));
    if (!list.length) return null;
    for (let d = 1; d <= depth; d++) {
      const cur = [];
      for (const x of list) { const u = g.push(x.m), v = -nega(g, d - 1, -Infinity, Infinity, end); g.pop(u); if (performance.now() > end && d > 1) break; cur.push({ m: x.m, v }); }
      if (cur.length === list.length) list = cur.sort((a, b) => b.v - a.v); else break;
    }
    if (noise) list = list.map(x => ({ m: x.m, v: x.v + (Math.random() - .5) * 2 * noise })).sort((a, b) => b.v - a.v);
    return uci(list[0].m);
  }
  function localLevel(fen, n) {
    const ms = new Game(fen).moves(); if (!ms.length) return null;
    // Nu ratează la nesfârșit: uneori mută la întâmplare, altfel se uită o mutare înainte
    if (Math.random() < (n === 1 ? .4 : .14)) return uci(ms[Math.random() * ms.length | 0]);
    return localBest(fen, 1, 200, n === 1 ? 160 : 70);
  }

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const api = {
    LEVELS, state: 'idle',
    onState(f) { listeners.add(f); return () => listeners.delete(f); },
    warm: () => start().catch(() => {}),
    search,
    /** Mutarea adversarului. Nu aruncă erori: la nevoie trece pe motorul mic. → { uci, fallback } */
    async play(fen, level, dead, from) {
      const L = LEVELS[level], t0 = performance.now(); let u = null, fallback = false;
      if (!L.local) {
        try {
          if (L.slip && Math.random() < L.slip) u = localLevel(fen, 2);
          else {
            const r = await search(fen, L.depth ? { depth: L.depth, skill: L.skill, dead, from } : { ms: L.ms, elo: L.elo, dead, from });
            if (!r) return null; u = r.best;
          }
        } catch (e) { fallback = true; }
      }
      if (!u) u = L.local ? localLevel(fen, L.local) : localBest(fen, 3, 900, 15);
      const left = 450 + Math.random() * 350 - (performance.now() - t0);
      if (left > 0) await wait(left);
      return dead && dead() ? null : { uci: u, fallback };
    },
    /** Cea mai bună mutare, pentru indiciu și pentru apărarea din finaluri. */
    async best(fen, dead) {
      try { const r = await search(fen, { depth: 13, dead }); return r && r.best; }
      catch { return localBest(fen, 3, 900, 0); }
    },
    _local: { localLevel, localBest },
  };
  addEventListener('online', () => { failed = 0; });
  window.Engine = api;
})();
