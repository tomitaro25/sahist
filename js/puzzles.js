/** Șahist — antrenamentul cu probleme. Ce greșești revine la intervale, până îl știi. */
(function () {
  'use strict';
  const { Game, START } = window.Rules;
  const T = { mat1: 'Mat într-o mutare', mat2: 'Mat în două', mat3: 'Mat în trei sau mai multe', furculita: 'Furculiță', descoperire: 'Atac prin descoperire', sacrificiu: 'Sacrificiu', promovare: 'Pion spre damă', neaparata: 'Piesă neapărată', combinatie: 'Combinații' };
  const PC = { mat1: 'k', mat2: 'k', mat3: 'k', furculita: 'n', descoperire: 'b', sacrificiu: 'q', promovare: 'p', neaparata: 'r', combinatie: 'b' };
  const ALL = window.PUZZLES.map(p => ({ id: p.id, fen: p.f, line: p.m.split(' '), last: p.l, theme: p.t, d: p.d }));
  const DONE = '9999-12-31';
  const mine = () => Store.mine.map(p => ({ id: p.id, fen: p.fen, line: p.line, last: p.last, was: p.was, theme: 'mele', d: 0 }));
  const due = (all, c) => all.filter(p => c[p.id] && Store.isDue(c[p.id]));

  /** Zece probleme: întâi cele de repetat, apoi greșelile tale, apoi noi, la nivelul tău. */
  function pick(filter) {
    const c = Store.cards, t = Store.train, my = mine(), shuffle = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    if (filter === 'mele') return shuffle(my.filter(p => !c[p.id] || Store.isDue(c[p.id]))).concat(shuffle(my.filter(p => c[p.id] && !Store.isDue(c[p.id])))).slice(0, 10);
    const pool = filter ? ALL.filter(p => p.theme === filter) : ALL, near = l => shuffle(l).sort((a, b) => Math.abs(a.d - t.lvl) - Math.abs(b.d - t.lvl));
    const back = shuffle(due(filter ? pool : pool.concat(my), c)).slice(0, 6), own = filter ? [] : shuffle(my.filter(p => !c[p.id])).slice(0, 3);
    const out = back.concat(own), fresh = near(pool.filter(p => !c[p.id])); out.push(...fresh.slice(0, 10 - out.length));
    if (out.length < 10) out.push(...near(pool.filter(p => c[p.id] && !out.includes(p))).slice(0, 10 - out.length));
    return out;
  }
  function result(p, clean) {
    const c = Store.cards[p.id];
    Store.grade(p.id, clean, clean && (!c || c.n >= 2) ? DONE : 0);
    const t = Store.train; t.run = Math.max(0, t.run); if (clean) { t.solved++; t.cur = (t.cur || 0) + 1; t.best = Math.max(t.best, t.cur); } else t.cur = 0;
    let up = 0; if (p.d) { t.prog = (t.prog || 0) + (clean ? 1 : -1); if (t.prog >= 5 && t.lvl < 5) { t.lvl++; t.prog = 0; up = 1; } else if (t.prog <= -4) { if (t.lvl > 1) { t.lvl--; up = -1; } t.prog = 0; } }
    Store.train = t; return up;
  }

  function home(el) {
    const c = Store.cards, t = Store.train, my = mine(), d = due(ALL.concat(my), c).length, seen = ALL.filter(p => c[p.id] && c[p.id].ok).length;
    const newMine = my.filter(p => !c[p.id] || Store.isDue(c[p.id])).length;
    el.innerHTML = `<div class="page"><section class="card hero"><div class="art">${pieceSVG('N')}</div><h1>Zece probleme</h1><p>${d ? `${nr(d, 'problemă', 'probleme')} de repetat, apoi unele noi la nivelul tău.` : 'Alese la nivelul tău. Ce greșești revine mâine.'}</p>
      <button class="btn" data-go="">Începe antrenamentul</button><div><div class="bar" style="background:#ffffff40"><i style="width:${Math.max(0, (t.prog || 0)) * 20}%;background:currentColor"></i></div><p class="sm" style="margin-top:6px">Nivelul ${t.lvl} din 5${t.lvl < 5 ? `, încă ${nr(5 - Math.max(0, t.prog || 0), 'reușită', 'reușite')} până la următorul` : ''}</p></div></section>
      <section><div class="chd"><h2>Din partidele tale</h2></div>${my.length ? `<button class="it" data-go="mele"><span class="av">${pieceSVG('q')}</span><div><b>Greșelile mele</b><span class="dim sm">${newMine ? `${nr(newMine, 'problemă așteaptă', 'probleme așteaptă')}` : 'Toate rezolvate deocamdată'}</span></div>${icon('fwd')}</button>` : '<p class="dim">Analizează o partidă terminată, iar pozițiile în care ai greșit apar aici ca probleme.</p>'}</section>
      <section><div class="chd"><h2>Pe teme</h2><span class="dim sm num">${seen} din ${ALL.length} rezolvate</span></div><div class="lst g2">${Object.keys(T).map(k => { const l = ALL.filter(p => p.theme === k), s = l.filter(p => c[p.id] && c[p.id].ok).length; return l.length ? `<button class="it" data-go="${k}"><span class="av">${pieceSVG(PC[k].toUpperCase())}</span><div><b>${T[k]}</b><span class="dim sm num">${s} din ${l.length}</span></div></button>` : ''; }).join('')}</div></section>
      <section><div class="chd"><h2>Ochi de șahist</h2></div><a class="it" href="#/coordonate"><span class="av" style="font-size:1.375rem;font-weight:800;display:grid;place-items:center">e4</span><div><b>Găsește câmpul</b><span class="dim sm">30 de secunde. ${t.coord ? 'Recordul tău: ' + t.coord : 'Învață coordonatele tablei.'}</span></div>${icon('fwd')}</a></section></div>`;
    el.onclick = e => { const b = e.target.closest('[data-go]'); if (b) { const f = b.dataset.go; location.hash = '#/probleme/' + (f || 'azi'); } };
    return () => { el.onclick = null; };
  }

  function runner(el, filter) {
    const list = pick(filter === 'azi' ? '' : filter); if (!list.length) { location.replace('#/probleme'); return; }
    const res = []; let n = 0, g, p, step, clean, over, busy, hint, replay = false, alive = true, tm; const later = (f, ms) => { tm = setTimeout(() => alive && f(), ms); };
    el.innerHTML = `<div class="stage"><section class="bcol" aria-label="Tabla"><div id="bd"></div></section><section class="stack"><div class="pips" role="img"></div><div class="stack" id="tx"></div></section></div>`;
    const board = new Board($('#bd', el), { legal: s => legalFor(g)(s), onMove: u => play(u) }), tx = $('#tx', el);
    const pips = () => { const x = $('.pips', el); x.setAttribute('aria-label', `Problema ${n + 1} din ${list.length}`); x.innerHTML = list.map((_, i) => `<i class="${res[i] === undefined ? (i === n ? 'c' : '') : res[i] ? 'd' : 'x'}"></i>`).join(''); };

    function load() {
      p = list[n]; g = new Game(p.fen); step = 0; clean = true; over = false; busy = false; hint = 0; const w = g.turn === 'w';
      board.setFlip(!w); board.set(g.b, { last: p.last ? [Rules.sqIdx(p.last.slice(0, 2)), Rules.sqIdx(p.last.slice(2, 4))] : [], check: g.inCheck() ? g.king(g.turn) : -1 }); board.clear(); board.enable(g.turn); pips();
      const m = /^mat/.test(p.theme) ? `Dă mat în ${nr((p.line.length + 1) / 2, 'mutare', 'mutări')}.` : p.theme === 'mele' ? `Aici ai jucat ${lineText(p.fen, [p.was])}. Găsește ceva mai bun.` : 'Găsește mutarea care câștigă.';
      ask1(`<h1>${w ? 'Albul' : 'Negrul'} la mutare</h1><p class="say" id="msg">${m}</p>`); say(`Problema ${n + 1}. ${w ? 'Albul' : 'Negrul'} la mutare. ${m}`);
    }
    function ask1(h) {
      tx.innerHTML = `${h}<div class="row-b"><button class="btn" data-h>${icon('bulb')}Indiciu</button><button class="btn" data-s>${icon('eye')}Arată soluția</button></div>`;
      $('[data-h]', tx).onclick = () => { if (busy || over) return; clean = false; const u = p.line[step]; if (hint++) board.arrows([u], 'blue'); else board.marks({ [u.slice(0, 2)]: 'hint' }); say(hint > 1 ? `Mută de pe ${u.slice(0, 2)} pe ${u.slice(2, 4)}` : 'Mută piesa de pe ' + u.slice(0, 2)); };
      $('[data-s]', tx).onclick = () => { if (busy || over) return; clean = false; busy = true; board.enable(null); show(); };
    }
    const msg = (t, c) => { const m = $('#msg', tx); if (m) { m.textContent = t; m.className = 'say ' + (c || ''); } };
    function show() { if (step >= p.line.length) { end(false); return; } const r = g.move(p.line[step++]); board.show(g); sfxMove(r, g.status()); later(show, 850); }
    function play(u) {
      if (busy || over) return; const want = p.line[step]; let r = g.move(u); const mate = /#/.test(r.san);
      // La un mat, orice mutare care dă mat e bună
      if (u !== want && !mate) {
        board.show(g); board.marks({ [u.slice(2, 4)]: 'bad' }); busy = true; clean = false; sfx('bad'); msg('Nu e asta. Mai încearcă.', 'no'); say('Nu e asta. Mai încearcă.');
        later(() => { g.undo(); busy = false; board.show(g); board.clear(); board.enable(g.turn); }, 700); return;
      }
      step++; hint = 0; board.show(g); board.clear(); board.marks({ [u.slice(2, 4)]: 'good' });
      if (mate || step >= p.line.length) { sfx('good'); end(true); return; }
      sfxMove(r, g.status()); busy = true; board.enable(null); msg('Bine! Continuă.', 'ok');
      later(() => { r = g.move(p.line[step++]); board.show(g); sfxMove(r, g.status()); say(speak(r)); busy = false; board.enable(g.turn); }, 550);
    }
    function end(solved) {
      over = true; board.enable(null); const first = solved && clean; let up = 0; if (!replay) { res[n] = first; up = result(p, first); } pips();
      const t = first ? 'Exact!' : solved ? 'Ai găsit-o până la urmă' : 'Asta era soluția';
      tx.innerHTML = `<h1>${t}</h1><p><b>${lineText(p.fen, p.line)}</b></p><p class="dim">${T[p.theme] || 'Din partidele tale'}. ${first ? '' : 'Problema revine mâine.'}${up > 0 ? ` <b style="color:var(--good)">Ai urcat la nivelul ${Store.train.lvl}.</b>` : ''}</p>
        <button class="btn pri wide" data-n>${n + 1 < list.length ? 'Următoarea' : 'Vezi rezultatul'}</button><div class="row-b"><button class="btn" data-r>${icon('redo')}Încă o dată</button><button class="btn" data-p>Joacă de aici</button></div>`;
      say(t); const b = $('[data-n]', tx); b.onclick = next; b.focus({ preventScroll: true });
      $('[data-r]', tx).onclick = () => { replay = true; load(); board.focusNow(); };
      $('[data-p]', tx).onclick = () => { const s = new Game(p.fen); Play.from(p.fen, s.turn); };
    }
    const next = () => { replay = false; if (++n < list.length) { load(); board.focusNow(); } else finish(); };
    function finish() {
      const ok = res.filter(Boolean).length; board.enable(null); sfx('end');
      tx.innerHTML = `<h1>${ok} din ${list.length} din prima</h1><p>${ok === list.length ? 'Fără greșeală!' : `${nr(list.length - ok, 'problemă revine', 'probleme revin')} mâine.`} ${Store.streak() > 1 ? `Te antrenezi de ${nr(Store.streak(), 'zi', 'zile')} la rând.` : ''}</p><button class="btn pri wide" data-m>Încă zece</button><a class="btn wide" href="#/probleme">Gata pe azi</a>`;
      $('[data-m]', tx).onclick = () => { stop(); stop = runner(el, filter) || (() => {}); };
    }
    let stop = () => { alive = false; clearTimeout(tm); };
    load(); return () => stop();
  }

  function coords(el) {
    let score = 0, want = '', t0 = 0, iv, flip = false, on = false;
    el.innerHTML = `<div class="stage"><section class="bcol" aria-label="Tabla"><div id="bd"></div></section><section class="stack"><h1>Găsește câmpul</h1><p>Apasă câmpul cerut. Cât de multe găsești în 30 de secunde?</p><div class="card"><div class="target" id="tg" aria-live="assertive">–</div></div><p class="num" id="sc">&nbsp;</p>
      <fieldset class="seg" aria-label="Partea din care privești"><label><input type="radio" name="s" value="w" checked><span>De la alb</span></label><label><input type="radio" name="s" value="b"><span>De la negru</span></label></fieldset><button class="btn pri" id="go">Începe</button></section></div>`;
    const b = new Board($('#bd', el), { onTap: tap }); b.sqs.querySelectorAll('i').forEach(x => x.remove()); b.set(new Game(START).b);
    const nextSq = () => { let s; do s = Rules.sqName(Math.random() * 64 | 0); while (s === want); want = s; $('#tg', el).textContent = s; };
    function tap(s) { if (!on) return; const ok = s === want; if (ok) { score++; sfx('move'); nextSq(); } else sfx('bad'); b.marks({ [s]: ok ? 'good' : 'bad' }); tick(); }
    function tick() { const left = Math.max(0, 30 - (performance.now() - t0) / 1000); $('#sc', el).textContent = `${nr(score, 'câmp', 'câmpuri')} · ${Math.ceil(left)} s`; if (!left) fin(); }
    function fin() { clearInterval(iv); on = false; const t = Store.train, rec = score > t.coord; if (rec) { t.coord = score; Store.train = t; } if (score) Store.active(); $('#tg', el).textContent = score; $('#sc', el).textContent = rec ? 'Record nou!' : `Recordul tău: ${t.coord}`; const g = $('#go', el); g.hidden = false; g.textContent = 'Încă o dată'; }
    $('#go', el).onclick = e => { e.target.hidden = true; score = 0; on = true; t0 = performance.now(); nextSq(); clearInterval(iv); iv = setInterval(tick, 250); tick(); };
    $$('[name=s]', el).forEach(x => { x.onchange = () => { flip = x.value === 'b'; b.setFlip(flip); b.sqs.querySelectorAll('i').forEach(y => y.remove()); }; });
    return () => clearInterval(iv);
  }
  window.Puzzles = { home, runner, coords, themes: T, dueCount: () => due(ALL.concat(mine()), Store.cards).length, ALL };
})();
