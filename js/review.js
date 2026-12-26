/** Șahist — analiza unei partide: grafic, greșeli explicate, probleme făcute din greșelile tale. */
(function () {
  'use strict';
  const { Game, START } = window.Rules;
  const win = cp => 100 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, cp))));
  const NAMES = ['', 'Inexactitate', 'Greșeală', 'Gafă'];
  let job = 0;

  function positions(rec) { const g = new Game(rec.fen || START), fens = [g.fen()]; for (const m of rec.moves) { g.move(m); fens.push(g.fen()); } return { g, fens }; }

  /** ev[i] = { c: centipioni pentru alb, m: mat în n (pentru alb +), b: cea mai bună, l: continuarea } */
  async function analyse(rec, onStep, dead) {
    const { g, fens } = positions(rec), ev = []; const st = g.status();
    for (let i = 0; i < fens.length; i++) {
      if (dead()) return null; const w = fens[i].split(' ')[1] === 'w' ? 1 : -1;
      if (i === fens.length - 1 && st.over) ev.push({ c: st.winner ? (st.winner === 'w' ? 10000 : -10000) : 0, m: null, b: null, l: [] });
      else { const r = await Engine.search(fens[i], { depth: 12, dead }); if (!r || !r[0]) { if (dead()) return null; throw new Error('fără răspuns'); } ev.push({ c: r[0].cp * w, m: r[0].mate === null ? null : r[0].mate * w, b: r[0].pv[0], l: r[0].pv.slice(0, 6) }); }
      onStep((i + 1) / fens.length);
    }
    rec.ev = ev; grade(rec, fens); return rec;
  }
  function grade(rec, fens) {
    const acc = { w: [], b: [] }; rec.mk = [];
    for (let i = 1; i < fens.length; i++) {
      const side = fens[i - 1].split(' ')[1], s = side === 'w' ? 1 : -1, a = win(rec.ev[i - 1].c * s), b = win(rec.ev[i].c * s), d = rec.moves[i - 1] === rec.ev[i - 1].b ? 0 : Math.max(0, a - b);
      rec.mk.push(d >= 28 ? 3 : d >= 17 ? 2 : d >= 9 ? 1 : 0);
      acc[side].push(Math.max(0, Math.min(100, 103.17 * Math.exp(-0.04354 * d) - 3.17)));
    }
    const m = a => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
    rec.acc = { w: m(acc.w), b: m(acc.b) };
  }
  /** Din greșelile tale cu un singur răspuns bun se fac probleme. */
  async function harvest(rec, dead) {
    if (!rec.me) return 0; const { fens } = positions(rec), out = [];
    for (let i = 0; i < rec.moves.length; i++) {
      if (rec.mk[i] < 2 || fens[i].split(' ')[1] !== rec.me || !rec.ev[i].b) continue;
      const r = await Engine.search(fens[i], { depth: 13, multipv: 2, dead }); if (!r) return 0; if (!r[0]) continue;
      if (r[0].pv[0] === rec.moves[i]) continue;
      if (r[1] && win(r[0].cp) - win(r[1].cp) < 12) continue;
      out.push({ id: `${rec.id}-${i}`, fen: fens[i], last: i ? rec.moves[i - 1] : '', line: [r[0].pv[0]], was: rec.moves[i] });
    }
    return Store.addMine(out);
  }
  const evTxt = e => (e.m !== null && e.m !== undefined && e.m !== 0 ? `Mat în ${Math.abs(e.m)}` : Math.abs(e.c) >= 10000 ? 'Mat' : (e.c > 0 ? '+' : e.c < 0 ? '−' : '') + (Math.abs(e.c) / 100).toFixed(1).replace('.', ','));

  function mount(el, id) {
    const rec = Store.games.find(x => x.id === id);
    if (!rec) { el.innerHTML = `<div class="page"><h1>Partida nu mai e salvată</h1><p>Se păstrează ultimele 80 de partide.</p><a class="btn pri" href="#/progres">Vezi partidele</a></div>`; return; }
    const my = ++job; let alive = true; const dead = () => !alive || my !== job;
    const { g, fens } = positions(rec); let ply = fens.length - 1, flip = rec.me === 'b';
    const lvl = Engine.LEVELS[rec.level], title = rec.title ? esc(rec.title) : rec.mode === '2' ? 'Partidă în doi' : `Tu contra ${lvl ? lvl.name : '?'}`;
    el.innerHTML = `<div class="stage"><section class="bcol" aria-label="Tabla"><div id="bd"></div></section><section class="stack">
      <div><h1>${title}</h1><p class="dim">${new Date(rec.date).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div id="sum"></div><div class="nav4">${[['first', 'Început'], ['back', 'Mutarea dinainte'], ['fwd', 'Mutarea următoare'], ['end', 'Final']].map(([i, t]) => `<button class="btn" data-n="${i}" aria-label="${t}">${icon(i)}</button>`).join('')}</div>
      <div class="card stack" id="exp" aria-live="polite"></div><div class="mv strip" aria-label="Mutările"></div>
      <div class="row-b"><button class="btn" data-n="play">Joacă de aici</button><button class="btn" data-n="flip">Întoarce tabla</button><button class="btn" data-n="pgn">Copiază PGN</button></div></section></div>`;
    const board = new Board($('#bd', el), { flip });
    const bad = i => rec.mk && rec.mk[i] > 0;

    function explain() {
      const x = $('#exp', el); if (!rec.ev) { x.hidden = true; return; } x.hidden = false;
      const e = rec.ev[ply], tag = `<span class="ev ${e.c >= 0 ? 'w' : ''}">${evTxt(e)}</span>`;
      if (!ply) { x.innerHTML = `<div>${tag}</div><p>Poziția de început. Mergi înainte sau sari la prima greșeală.</p>${nextBad()}`; bindNext(); return; }
      const i = ply - 1, k = rec.mk[i], side = fens[i].split(' ')[1], who = !rec.me ? (side === 'w' ? 'Albul' : 'Negrul') : side === rec.me ? 'Tu' : 'Adversarul', p = rec.ev[i], s = side === 'w' ? 1 : -1;
      const mv = `${fens[i].split(' ')[5]}${side === 'w' ? '.' : '…'}${fmt(g.hist[i].san)}`; let t;
      if (!k) t = `<p><b>${mv}</b> ${rec.moves[i] === p.b ? 'e cea mai bună mutare.' : 'e o mutare bună.'}</p>`;
      else {
        const mate = p.m && p.m * s > 0, lost = e.m && e.m * s < 0;
        t = `<p><b class="q${k}">${NAMES[k]}: ${mv}</b></p><p>${mate ? `${who === 'Tu' ? 'Aveai' : who + ' avea'} mat în ${Math.abs(p.m)}. ` : ''}Mai bine era <b>${lineText(fens[i], p.l, 1)}</b>${p.l.length > 1 ? `, cu ideea ${lineText(fens[i], p.l, 5)}` : ''}.</p>`;
        if (e.l.length) t += `<p>După mutarea jucată urmează ${lost ? `mat în ${Math.abs(e.m)}: ` : ''}${lineText(fens[ply], e.l, 4)}.</p>`;
        t += `<p class="sm dim">Săgeata albastră arată mutarea mai bună, cea portocalie răspunsul adversarului.</p>`;
      }
      x.innerHTML = `<div>${tag}</div>${t}${nextBad()}`; bindNext();
    }
    const jump = () => { for (let i = ply; i < rec.moves.length; i++) if (rec.mk[i] > 1 && (!rec.me || fens[i].split(' ')[1] === rec.me)) return i + 1; return 0; };
    const nextBad = () => (jump() ? '<button class="btn" data-n="bad">Următoarea greșeală</button>' : '');
    const bindNext = () => { const b = $('#exp [data-n=bad]', el); if (b) b.onclick = () => go(jump()); };

    function go(n) {
      ply = Math.max(0, Math.min(fens.length - 1, n)); const s = new Game(rec.fen || START); for (const m of rec.moves.slice(0, ply)) s.move(m);
      board.show(s); board.clear();
      if (ply && bad(ply - 1)) { board.arrows([rec.ev[ply - 1].b], 'blue'); const a = rec.ev[ply].b; if (a) { board.arrows([a], ''); const one = board.ink.innerHTML; board.arrows([rec.ev[ply - 1].b], 'blue'); board.ink.innerHTML += one; } board.marks({ [rec.moves[ply - 1].slice(2, 4)]: 'bad' }); }
      moveList($('.mv', el), g, ply, go, rec.mk); explain(); const c = $('.graph .c', el); if (c) { const q = ply / Math.max(1, fens.length - 1) * 1000; c.setAttribute('x1', q); c.setAttribute('x2', q); }
    }
    function summary() {
      const s = $('#sum', el), n = c => [1, 2, 3].map(k => rec.mk.filter((v, i) => v === k && fens[i].split(' ')[1] === c).length);
      const row = (t, c) => { const [a, b, d] = n(c); return `<div class="card" style="flex:1"><b>${t}</b><span class="big num" style="font-size:1.75rem;display:block">${rec.acc[c] === null ? '–' : rec.acc[c] + '%'}</span><span class="sm dim">precizie · ${nr(d, 'gafă', 'gafe')}, ${nr(b, 'greșeală', 'greșeli')}, ${nr(a, 'inexactitate', 'inexactități')}</span></div>`; };
      const X = i => (i / Math.max(1, fens.length - 1) * 1000).toFixed(1), Y = e => (100 - win(e.c)).toFixed(1);
      s.className = 'stack'; s.innerHTML = `<svg class="graph" viewBox="0 0 1000 100" preserveAspectRatio="none" role="img" aria-label="Cine stătea mai bine de-a lungul partidei. Sus negrul, jos albul."><polygon class="a" points="0,100 ${rec.ev.map((e, i) => X(i) + ',' + Y(e)).join(' ')} 1000,100"/><line class="z" x1="0" x2="1000" y1="50" y2="50"/><line class="c" y1="0" y2="100"/></svg>
        <div style="display:flex;gap:8px">${rec.me ? row('Tu', rec.me) + row(rec.mode === 'pgn' ? 'Adversarul' : lvl ? lvl.name : 'Adversarul', rec.me === 'w' ? 'b' : 'w') : row('Albul', 'w') + row('Negrul', 'b')}</div>
        ${rec.mined ? `<a class="btn pri wide" href="#/probleme/mele">${nr(rec.mined, 'problemă', 'probleme')} din greșelile tale</a>` : ''}`;
      $('.graph', s).onclick = e => { const r = e.currentTarget.getBoundingClientRect(); go(Math.round((e.clientX - r.left) / r.width * (fens.length - 1))); };
    }
    async function work() {
      const s = $('#sum', el); s.innerHTML = `<div class="card stack"><p><b>Caut greșelile…</b> <span class="dim" id="pw"></span></p><div class="bar"><i style="width:0"></i></div></div>`;
      const off = Engine.onState((st, p) => { const w = $('#pw', el); if (w) w.textContent = st === 'loading' ? `descarc motorul ${p || 0}%` : ''; });
      try {
        const r = await analyse(rec, f => { const b = $('.bar i', s); if (b) b.style.width = f * 100 + '%'; }, dead);
        if (!r) return; rec.mined = await harvest(rec, dead); if (dead()) return; if (Store.games.some(x => x.id === rec.id)) Store.saveGame(rec);
        summary(); const f = (ply = 0, jump()); go(f || fens.length - 1);
      } catch (e) {
        if (dead()) return;
        s.innerHTML = `<div class="card stack"><p>Analiza are nevoie de motorul Stockfish (7 MB), care nu s-a încărcat. Verifică internetul: după prima descărcare merge și fără.</p><button class="btn pri">Încearcă din nou</button></div>`; $('button', s).onclick = work;
      } finally { off(); }
    }
    el.onclick = e => {
      const b = e.target.closest('[data-n]'); if (!b) return; const n = b.dataset.n;
      if (n === 'first') go(0); else if (n === 'back') go(ply - 1); else if (n === 'fwd') go(ply + 1); else if (n === 'end') go(fens.length - 1);
      else if (n === 'flip') { flip = !flip; board.setFlip(flip); go(ply); }
      else if (n === 'play') { const s = new Game(fens[ply]); if (s.status().over) toast('Partida e deja terminată aici. Mergi câteva mutări înapoi.'); else Play.from(fens[ply], s.turn); }
      else if (n === 'pgn') copy(pgn(rec, g));
    };
    go(ply); if (rec.ev && rec.mk && rec.acc) { summary(); go(ply); } else work();
    mount.key = e => { if (e.key === 'ArrowLeft') go(ply - 1); else if (e.key === 'ArrowRight') go(ply + 1); };
    return () => { alive = false; mount.key = null; el.onclick = null; };
  }
  const copy = t => (navigator.clipboard ? navigator.clipboard.writeText(t).then(() => toast('Partida e copiată. O poți lipi pe Lichess sau Chess.com.')) : Promise.reject()).catch(() => { const d = sheet('PGN', `<textarea readonly></textarea>`); $('textarea', d).value = t; $('textarea', d).select(); });
  function pgn(rec, g) {
    const d = new Date(rec.date), R = !rec.winner ? (rec.result === 'draw' ? '1/2-1/2' : '*') : rec.winner === 'w' ? '1-0' : '0-1', l = Engine.LEVELS[rec.level], nm = c => (!rec.me ? '?' : rec.me === c ? 'Eu' : l ? 'Șahist: ' + l.name : 'Adversar');
    let s = `[Event "Șahist"]\n[Date "${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}"]\n[White "${nm('w')}"]\n[Black "${nm('b')}"]\n[Result "${R}"]\n`;
    if (rec.fen) s += `[SetUp "1"]\n[FEN "${rec.fen}"]\n`; s += '\n';
    const f = new Game(rec.fen || START); g.hist.forEach((h, i) => { s += (f.turn === 'w' ? f.full + '. ' : i ? '' : f.full + '... ') + h.san + ' '; f.move(h.uci); });
    return s + R;
  }
  window.Review = { mount, key: e => mount.key && mount.key(e), pgn };
})();
