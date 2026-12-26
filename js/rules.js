/**
 * Șahist — regulile șahului.
 * Fără legătură cu interfața. Merge și în browser, și în Node (teste).
 * Câmpurile sunt numerotate 0 = a8 … 63 = h1. Piesele sunt litere FEN ('P' alb, 'p' negru).
 * Mutarea: { from, to, piece, cap, promo, ep, castle, dbl }. Forma scurtă e UCI: 'e2e4', 'e7e8q'.
 */
(function (root) {
  'use strict';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const N_D = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  const B_D = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  const R_D = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const Q_D = B_D.concat(R_D);
  const DIRS = { b: B_D, r: R_D, q: Q_D };

  const sqName = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  const sqIdx = s => (8 - +s[1]) * 8 + s.charCodeAt(0) - 97;
  const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
  const other = c => (c === 'w' ? 'b' : 'w');
  const uci = m => sqName(m.from) + sqName(m.to) + (m.promo || '');

  class Game {
    constructor(fen) { this.load(fen || START); }

    load(fen) {
      const p = fen.trim().split(/\s+/);
      this.b = [];
      for (const ch of p[0]) {
        if (ch === '/') continue;
        if (ch >= '1' && ch <= '8') for (let i = 0; i < +ch; i++) this.b.push(null);
        else this.b.push(ch);
      }
      if (this.b.length !== 64) throw new Error('FEN invalid');
      this.turn = p[1] || 'w';
      this.castle = !p[2] || p[2] === '-' ? '' : p[2];
      this.ep = !p[3] || p[3] === '-' ? -1 : sqIdx(p[3]);
      this.half = +p[4] || 0;
      this.full = +p[5] || 1;
      this.startFen = fen;
      this.hist = [];
      this.keys = [this.key()];
      return this;
    }

    placement() {
      let s = '';
      for (let r = 0; r < 8; r++) {
        let e = 0;
        for (let c = 0; c < 8; c++) {
          const p = this.b[r * 8 + c];
          if (!p) { e++; continue; }
          if (e) { s += e; e = 0; }
          s += p;
        }
        if (e) s += e;
        if (r < 7) s += '/';
      }
      return s;
    }

    fen() {
      return `${this.placement()} ${this.turn} ${this.castle || '-'} ${this.ep < 0 ? '-' : sqName(this.ep)} ${this.half} ${this.full}`;
    }

    /** Cheia poziției pentru regula repetării: en passant contează doar dacă se poate lua. */
    key() {
      let ep = '-';
      if (this.ep >= 0) {
        const r = (this.ep >> 3) + (this.turn === 'w' ? 1 : -1), c = this.ep & 7, me = this.turn === 'w' ? 'P' : 'p';
        if ((c > 0 && this.b[r * 8 + c - 1] === me) || (c < 7 && this.b[r * 8 + c + 1] === me)) ep = sqName(this.ep);
      }
      return `${this.placement()} ${this.turn} ${this.castle} ${ep}`;
    }

    king(color) { return this.b.indexOf(color === 'w' ? 'K' : 'k'); }

    attacked(sq, by) {
      const b = this.b, r = sq >> 3, c = sq & 7, w = by === 'w';
      const is = (rr, cc, t) => rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === (w ? t.toUpperCase() : t);
      const pr = r + (w ? 1 : -1);
      if (is(pr, c - 1, 'p') || is(pr, c + 1, 'p')) return true;
      for (const [dr, dc] of N_D) if (is(r + dr, c + dc, 'n')) return true;
      for (const [dr, dc] of Q_D) {
        if (is(r + dr, c + dc, 'k')) return true;
        let rr = r + dr, cc = c + dc;
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          const p = b[rr * 8 + cc];
          if (p) {
            if (colorOf(p) === by) {
              const t = p.toLowerCase();
              if (t === 'q' || t === (dr && dc ? 'b' : 'r')) return true;
            }
            break;
          }
          rr += dr; cc += dc;
        }
      }
      return false;
    }

    inCheck(color) {
      const k = this.king(color || this.turn);
      return k >= 0 && this.attacked(k, other(color || this.turn));
    }

    pseudo(from, out) {
      const b = this.b, p = b[from], r = from >> 3, c = from & 7, me = this.turn, t = p.toLowerCase();
      const add = (to, x) => out.push(Object.assign({ from, to, piece: p, cap: b[to] || null }, x));
      if (t === 'p') {
        const d = me === 'w' ? -1 : 1, last = me === 'w' ? 0 : 7, r1 = r + d;
        if (r1 < 0 || r1 > 7) return;
        const push = (to, x) => { if (r1 === last) for (const promo of 'qrbn') add(to, Object.assign({ promo }, x)); else add(to, x); };
        if (!b[r1 * 8 + c]) {
          push(r1 * 8 + c);
          if (r === (me === 'w' ? 6 : 1) && !b[(r + 2 * d) * 8 + c]) add((r + 2 * d) * 8 + c, { dbl: true });
        }
        for (const dc of [-1, 1]) {
          const cc = c + dc; if (cc < 0 || cc > 7) continue;
          const to = r1 * 8 + cc;
          if (b[to] && colorOf(b[to]) !== me) push(to);
          else if (to === this.ep && !b[to]) add(to, { ep: true, cap: me === 'w' ? 'p' : 'P' });
        }
        return;
      }
      const step = (dr, dc, slide) => {
        let rr = r + dr, cc = c + dc;
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8) {
          const to = rr * 8 + cc, q = b[to];
          if (q && colorOf(q) === me) return;
          add(to);
          if (q || !slide) return;
          rr += dr; cc += dc;
        }
      };
      if (t === 'n') { for (const [x, y] of N_D) step(x, y, false); return; }
      if (t !== 'k') { for (const [x, y] of DIRS[t]) step(x, y, true); return; }
      for (const [x, y] of Q_D) step(x, y, false);
      const home = me === 'w' ? 60 : 4, foe = other(me);
      if (from !== home || !this.castle) return;
      const K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q', R = me === 'w' ? 'R' : 'r';
      if (this.castle.includes(K) && b[home + 3] === R && !b[home + 1] && !b[home + 2] &&
          !this.attacked(home, foe) && !this.attacked(home + 1, foe)) add(home + 2, { castle: 'k' });
      if (this.castle.includes(Q) && b[home - 4] === R && !b[home - 1] && !b[home - 2] && !b[home - 3] &&
          !this.attacked(home, foe) && !this.attacked(home - 1, foe)) add(home - 2, { castle: 'q' });
    }

    /** Mutările legale, toate sau doar de pe un câmp. */
    moves(from) {
      const out = [], me = this.turn;
      if (from !== undefined) { if (this.b[from] && colorOf(this.b[from]) === me) this.pseudo(from, out); }
      else for (let i = 0; i < 64; i++) if (this.b[i] && colorOf(this.b[i]) === me) this.pseudo(i, out);
      return out.filter(m => {
        const u = this._apply(m), ok = !this.inCheck(me);
        this.b = u; return ok;
      });
    }

    _apply(m) {
      const old = this.b, b = old.slice();
      b[m.to] = m.promo ? (m.piece === 'P' ? m.promo.toUpperCase() : m.promo) : m.piece;
      b[m.from] = null;
      if (m.ep) b[(m.from >> 3) * 8 + (m.to & 7)] = null;
      if (m.castle === 'k') { b[m.from + 1] = b[m.from + 3]; b[m.from + 3] = null; }
      if (m.castle === 'q') { b[m.from - 1] = b[m.from - 4]; b[m.from - 4] = null; }
      this.b = b; return old;
    }

    /** Joacă o mutare fără notație și fără istoric de repetări: pentru căutare. */
    push(m) {
      const s = { b: this.b, castle: this.castle, ep: this.ep, half: this.half, full: this.full, turn: this.turn };
      this._apply(m);
      if (this.castle) {
        let c = this.castle;
        for (const sq of [m.from, m.to]) {
          if (sq === 60) c = c.replace(/[KQ]/g, '');
          else if (sq === 4) c = c.replace(/[kq]/g, '');
          else if (sq === 63) c = c.replace('K', '');
          else if (sq === 56) c = c.replace('Q', '');
          else if (sq === 7) c = c.replace('k', '');
          else if (sq === 0) c = c.replace('q', '');
        }
        this.castle = c;
      }
      this.ep = m.dbl ? (m.from + m.to) / 2 : -1;
      this.half = m.cap || m.piece === 'P' || m.piece === 'p' ? 0 : this.half + 1;
      if (this.turn === 'b') this.full++;
      this.turn = other(this.turn);
      return s;
    }
    pop(s) { Object.assign(this, s); }

    find(u) { return this.moves(sqIdx(u.slice(0, 2))).find(m => uci(m) === u) || null; }

    /** Joacă o mutare (obiect sau UCI). Întoarce înregistrarea din istoric sau null dacă nu e legală. */
    move(x) {
      const m = typeof x === 'string' ? this.find(x) : x;
      if (!m) return null;
      const san = this.san(m), prev = this.push(m);
      const rec = { m, uci: uci(m), san, prev };
      this.hist.push(rec); this.keys.push(this.key());
      return rec;
    }
    undo() {
      const h = this.hist.pop(); if (!h) return null;
      this.keys.pop(); this.pop(h.prev); return h;
    }

    san(m) {
      let s;
      if (m.castle) s = m.castle === 'k' ? 'O-O' : 'O-O-O';
      else {
        const t = m.piece.toUpperCase();
        if (t === 'P') s = (m.cap ? 'abcdefgh'[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : '');
        else {
          const same = this.moves().filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
          let d = '';
          if (same.length) {
            if (!same.some(o => (o.from & 7) === (m.from & 7))) d = 'abcdefgh'[m.from & 7];
            else if (!same.some(o => (o.from >> 3) === (m.from >> 3))) d = String(8 - (m.from >> 3));
            else d = sqName(m.from);
          }
          s = t + d + (m.cap ? 'x' : '') + sqName(m.to);
        }
      }
      const u = this.push(m);
      if (this.inCheck()) s += this.moves().length ? '+' : '#';
      this.pop(u);
      return s;
    }

    /** Citește SAN internațional sau UCI. */
    parse(txt) {
      const t = txt.replace(/[+#!?]/g, '').replace(/0/g, m => 'O');
      if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(txt)) return this.find(txt);
      const clean = s => s.replace(/[+#=]/g, '');
      const want = clean(/^O-O/.test(t) ? t : txt.replace(/[!?]/g, ''));
      const ms = this.moves();
      let m = ms.find(x => clean(this.san(x)) === want);
      if (m) return m;
      // PGN scris de alte programe poate preciza în plus câmpul de plecare
      const g = want.match(/^([KQRBN]?)([a-h]?)([1-8]?)x?([a-h][1-8])([QRBN]?)$/);
      if (!g) return null;
      const c = ms.filter(x => !x.castle && x.piece.toUpperCase() === (g[1] || 'P') && x.to === sqIdx(g[4]) &&
        (!g[2] || 'abcdefgh'[x.from & 7] === g[2]) && (!g[3] || String(8 - (x.from >> 3)) === g[3]) &&
        (x.promo || '').toUpperCase() === g[5]);
      return c.length === 1 ? c[0] : null;
    }

    insufficient() {
      const men = [];
      this.b.forEach((p, i) => { if (p && p.toLowerCase() !== 'k') men.push([p, ((i >> 3) + i) & 1]); });
      if (!men.length) return true;
      if (men.length === 1) return 'nb'.includes(men[0][0].toLowerCase());
      return men.every(([p, sh]) => p.toLowerCase() === 'b' && sh === men[0][1]);
    }

    /** { over, kind, winner, check } — kind: mate | stalemate | material | fifty | repetition */
    status() {
      const check = this.inCheck();
      if (!this.moves().length) return check ? { over: true, kind: 'mate', winner: other(this.turn), check } : { over: true, kind: 'stalemate', winner: null, check };
      if (this.insufficient()) return { over: true, kind: 'material', winner: null, check };
      if (this.half >= 100) return { over: true, kind: 'fifty', winner: null, check };
      const k = this.keys[this.keys.length - 1];
      if (this.keys.filter(x => x === k).length >= 3) return { over: true, kind: 'repetition', winner: null, check };
      return { over: false, kind: null, winner: null, check };
    }

    /** Piese luate de fiecare parte și diferența de material. */
    captured() {
      const res = { w: [], b: [], diff: 0 }, V = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      for (const h of this.hist) if (h.m.cap) res[colorOf(h.m.piece)].push(h.m.cap);
      for (const p of this.b) if (p && V[p.toLowerCase()]) res.diff += (colorOf(p) === 'w' ? 1 : -1) * V[p.toLowerCase()];
      const o = 'pnbrq'; for (const s of 'wb') res[s].sort((x, y) => o.indexOf(x.toLowerCase()) - o.indexOf(y.toLowerCase()));
      return res;
    }
  }

  /** O poziție care se poate juca: câte un rege, fără pioni pe margini, iar cine nu mută nu e în șah. */
  function validFen(fen) {
    try {
      if (typeof fen !== 'string' || fen.length > 120 || !/^[pnbrqkPNBRQK1-8/]+ [wb]( (-|K?Q?k?q?)( (-|[a-h][36])( \d+){0,2})?)?$/.test(fen.trim())) return false;
      const g = new Game(fen), n = c => g.b.filter(p => p === c).length;
      return g.b.length === 64 && n('K') === 1 && n('k') === 1 && !g.b.some((p, i) => p && 'pP'.includes(p) && (i < 8 || i > 55)) && !g.attacked(g.king(other(g.turn)), g.turn);
    } catch { return false; }
  }

  /** Extrage prima partidă dintr-un text PGN: { game, tags, more }. Aruncă o eroare cu mutarea care nu se potrivește. */
  function readPGN(txt) {
    const tags = {};
    let s = txt.replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/[\u00a0\u202f]/g, ' ').replace(/\r\n?/g, '\n').replace(/[‐-―−]/g, '-').replace(/…/g, '...').replace(/^%.*$/gm, '');
    // Etichetele se citesc doar din antetul primei partide
    for (let m; (m = s.match(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\s*\]/)); s = s.slice(m[0].length)) tags[m[1]] = m[2].replace(/\\(.)/g, '$1');
    s = s.replace(/\{[^}]*(\}|$)/g, ' ').replace(/;[^\n]*/g, ' ');
    while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, ' ');
    const next = s.search(/^\s*\[\w+\s+"/m); let more = next >= 0; if (more) s = s.slice(0, next);
    const list = []; let ended = false;
    for (let t of s.replace(/\$\d+/g, ' ').split(/\s+/)) {
      if (/^(1-0|0-1|1\/2-1\/2|½-½|\*)$/.test(t)) { ended = true; if (!tags.Result) tags.Result = t === '½-½' ? '1/2-1/2' : t; continue; }
      t = t.replace(/^\d+\.+/, '').replace(/^\.+/, '').replace(/e\.?p\.?$/, '');
      if (!t || /^\d+$/.test(t) || /^[-+=/!?±∓⩲⩱∞□]+$/.test(t)) continue;
      if (ended) { more = true; break; } list.push(t);
    }
    if (tags.FEN && !validFen(tags.FEN)) throw new Error('FEN');
    const EN = { R: 'K', D: 'Q', T: 'R', N: 'B', C: 'N' };
    const play = ro => {
      const g = new Game(tags.FEN || START);
      for (const t of list) {
        const x = ro ? t.replace(/[RDTNC]/g, c => EN[c]) : t, long = x.match(/^[KQRBN]?([a-h][1-8])[-x]?([a-h][1-8])=?([QRBNqrbn]?)[+#!?]*$/);
        const m = g.parse(x) || (long && g.find(long[1] + long[2] + long[3].toLowerCase()));
        if (!m) { const e = new Error(t); e.ply = g.hist.length; throw e; }
        g.move(m);
      }
      return { game: g, tags, more };
    };
    // Literele C, D și T există doar în notația românească
    const ro = list.some(t => /^[CDT][a-h1-8x]/.test(t));
    try { return play(ro); } catch (e) { try { return play(!ro); } catch { throw e; } }
  }

  const LETTERS = { K: 'R', Q: 'D', R: 'T', B: 'N', N: 'C' };
  /** Notația românească: Nf3 → Cf3. */
  const sanRo = s => s.replace(/[KQRBN]/g, c => LETTERS[c]);

  root.Rules = { Game, START, validFen, sqName, sqIdx, colorOf, other, uci, readPGN, sanRo };
})(typeof module !== 'undefined' ? module.exports : window);
