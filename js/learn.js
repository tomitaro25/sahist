/** Șahist — lecțiile: explicații, stele, mutări de găsit, finaluri jucate cu motorul, deschideri pe de rost. */
(function () {
  'use strict';
  const { Game, START, sqName, uci } = window.Rules;
  const FLAT = LESSONS.flatMap(c => c.lessons.map(l => Object.assign(l, { cat: c })));
  const lineDue = () => { const c = Store.cards; return FLAT.filter(l => l.line && c['op-' + l.id] && Store.isDue(c['op-' + l.id])); };

  function home(el) {
    const done = Store.lessons, next = FLAT.find(l => !done[l.id]), due = lineDue();
    el.innerHTML = `<div class="page"><section class="card hero"><div class="art">${pieceSVG((next ? next.piece || 'p' : 'k').toUpperCase())}</div><h1>${next ? (Object.keys(done).length ? 'Continuă: ' : 'Începe cu: ') + next.title : 'Ai terminat toate lecțiile'}</h1><p>${next ? next.cat.title + '. ' + next.cat.sub + '.' : 'Repetă deschiderile ca să nu le uiți.'}</p>${next ? `<a class="btn" href="#/lectie/${next.id}">Deschide lecția</a>` : ''}</section>
      ${due.length ? `<section><div class="chd"><h2>De repetat azi</h2></div><div class="lst g2">${due.map(l => item(l, done, 1)).join('')}</div></section>` : ''}
      ${LESSONS.map(c => `<section><div class="chd"><h2>${c.title}</h2><span class="dim sm num">${c.lessons.filter(l => done[l.id]).length} din ${c.lessons.length}</span></div><p class="dim" style="margin:-6px 0 12px">${c.sub}</p><div class="lst g2">${c.lessons.map(l => item(l, done)).join('')}</div></section>`).join('')}</div>`;
    function item(l, d, due) { const p = l.piece || 'p', sub = l.line ? (due ? 'Joac-o din memorie' : l.side === 'w' ? 'Joci cu albul' : 'Joci cu negrul') : nr(l.steps.length, 'pas', 'pași'); return `<a class="it ${l === next ? 'next' : ''}" href="#/lectie/${l.id}"><span class="av">${pieceSVG(l.side === 'b' ? p : p.toUpperCase())}</span><div><b>${l.title}</b><span class="dim sm">${sub}</span></div>${d[l.id] ? `<span class="ok">${icon('check')}<span class="sr">terminată</span></span>` : ''}</a>`; }
  }

  function lesson(el, id) {
    const l = FLAT.find(x => x.id === id); if (!l) { location.replace('#/invata'); return; }
    let alive = true, g = new Game(START), tm, s = -1, canMove = () => null, run = 0; const later = (f, ms) => { const r = run; tm = setTimeout(() => alive && r === run && f(), ms); };
    el.innerHTML = `<div class="stage"><section class="bcol" aria-label="Tabla"><div id="bd"></div></section><section class="stack"><div style="display:flex;align-items:center;gap:4px;margin-left:-10px"><a class="ibtn" href="#/invata" aria-label="Înapoi la lecții">${icon('back')}</a><h1>${l.title}</h1></div><div class="pips"></div><div class="stack" id="tx"></div></section></div>`;
    const tx = $('#tx', el), board = new Board($('#bd', el), { legal: q => legalFor(g)(q), onMove: u => canMove(u) });
    const pips = (n, i) => { $('.pips', el).innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join(''); };
    const text = (t, btns) => { tx.innerHTML = `<p class="say" id="m">${t}</p>${btns || ''}`; say(t.replace(/<[^>]+>/g, '')); };
    const msg = (t, c) => { const m = $('#m', tx); m.className = 'say ' + (c || ''); m.innerHTML = t; say(t.replace(/<[^>]+>/g, '')); };
    const stopAll = () => { run++; clearTimeout(tm); };

    function done() {
      stopAll(); Store.lessonDone(l.id); sfx('end'); const i = FLAT.indexOf(l), nx = FLAT[i + 1]; pips(1, 1);
      text('Lecția e gata.', `${nx ? `<a class="btn pri wide" href="#/lectie/${nx.id}">Urmează: ${nx.title}</a>` : ''}<div class="row-b"><button class="btn" data-r>${icon('redo')}Încă o dată</button><a class="btn" href="#/invata">Toate lecțiile</a></div>`); $('[data-r]', tx).onclick = () => { s = -1; next(); };
    }
    function next() { stopAll(); s++; if (s >= l.steps.length) done(); else step(l.steps[s]); }
    const nextBtn = t => { const b = document.createElement('button'); b.className = 'btn pri wide'; b.textContent = t || 'Mai departe'; b.onclick = next; tx.append(b); b.focus({ preventScroll: true }); };
    const good = (t) => { sfx('good'); board.enable(null); tx.innerHTML = `<p class="say ok" id="m"></p>`; msg(t, 'ok'); nextBtn(); };

    function step(x) {
      g = new Game(x.fen); pips(l.steps.length, s); board.setStars([]); board.setFlip(g.turn === 'b' && !!x.play); board.show(g); board.clear(); board.arrows(x.arrows || [], ''); board.marks(x.marks || {}); board.enable(null); canMove = () => {};
      if (x.stars) stars(x); else if (x.play) play(x); else if (x.drill) drill(x); else { text(x.t); nextBtn(); }
    }
    const retry = `<div class="row-b"><button class="btn" data-r>${icon('redo')}Ia de la capăt</button></div>`;
    function stars(x) {
      let left = x.stars.slice(), n = 0; text(x.t, retry); $('[data-r]', tx).onclick = () => { stopAll(); step(x); }; board.setStars(left); board.enable('w');
      canMove = u => {
        const r = g.move(u); g.turn = 'w'; g.ep = -1; n++; const t = sqName(r.m.to), hit = left.includes(t); left = left.filter(q => q !== t); board.show(g); board.setStars(left); sfx(hit ? 'good' : 'move');
        if (!left.length) good(n <= x.par ? 'Perfect!' : `Gata, din ${n} mutări. Se poate din ${x.par}.`);
        else if (n >= x.par + 6) msg(`Ai făcut ${n} mutări. Se poate din ${x.par}: apasă „Ia de la capăt”.`);
      };
    }
    function play(x) {
      const S = x.play.split(' '); let k = 0, miss = 0, busy = false; const me = g.turn; text(x.t, `<div class="row-b"><button class="btn" data-h>${icon('bulb')}Indiciu</button></div>`); board.enable(me);
      const want = () => uci(g.parse(S[k]));
      const hint = () => { if (busy || k >= S.length) return; const w = want(); if (miss++) board.arrows([w.slice(0, 4)], 'blue'); else { board.arrows([]); board.marks({ [w.slice(0, 2)]: 'hint' }); } };
      $('[data-h]', tx).onclick = hint;
      canMove = u => {
        if (busy) return; const w = want(), wm = /#/.test(S[k]), r = g.move(u);
        if (u !== w && !(wm && /#/.test(r.san))) { board.show(g); busy = true; sfx('bad'); msg('Lecția caută altă mutare. Mai încearcă.', 'no'); later(() => { g.undo(); busy = false; board.show(g); msg(x.t); hint(); }, 900); return; }
        k++; miss = 0; board.show(g); board.clear(); board.marks({ [u.slice(2, 4)]: 'good' }); const fin = () => good(x.ok || 'Bravo!');
        if (k >= S.length) { fin(); return; }
        sfxMove(r, g.status()); busy = true; later(() => { const q = g.move(S[k].match(/^[a-h][1-8][a-h][1-8]/) ? S[k] : uci(g.parse(S[k]))); k++; board.show(g); sfxMove(q, g.status()); say(speak(q)); busy = false; if (k >= S.length) later(fin, 500); }, 650);
      };
    }
    function drill(x) {
      const me = g.turn, goal = x.drill === 'mat' ? 'Dă mat' : 'Fă damă din pion'; let n = 0, busy = false;
      text(x.t, `<p class="num dim" id="cn">${goal}. Țintă: ${x.par} mutări.</p>${retry}`); $('[data-r]', tx).onclick = () => { stopAll(); step(x); }; board.enable(me); Engine.warm();
      const lost = t => { board.enable(null); sfx('bad'); msg(t, 'no'); };
      canMove = async u => {
        if (busy) return; const r = g.move(u); n++; let st = g.status(); board.show(g); sfxMove(r, st); $('#cn', tx).textContent = `${nr(n, 'mutare', 'mutări')}. Țintă: ${x.par}.`;
        if (st.kind === 'mate') return good(`Mat în ${nr(n, 'mutare', 'mutări')}${n <= x.par ? ': excelent!' : `. Încearcă altă dată în ${x.par}.`}`);
        if (st.over) return lost(st.kind === 'stalemate' ? 'Pat! Regele nu e în șah, dar nu mai are mutări. Ia-o de la capăt.' : 'Remiză. Ia-o de la capăt.');
        busy = true; const id = run, b = await Engine.best(g.fen(), () => !alive || id !== run); if (!alive || id !== run || !b) return;
        const q = g.move(b); st = g.status(); board.show(g); sfxMove(q, st); say(speak(q)); busy = false;
        if (r.m.promo && x.drill === 'promovare') { if (q.m.cap && q.m.to === r.m.to) return lost('Dama a fost luată. Apără câmpul de promovare cu regele.'); return good('Damă! Știi deja cum se dă mat de aici.'); }
        if (st.over) lost(st.kind === 'stalemate' ? 'Pat. Ia-o de la capăt.' : 'Remiză: nu mai ai cu ce câștiga. Ia-o de la capăt.');
      };
    }

    // ── Deschideri: tura 1 cu explicații, tura 2 din memorie ──
    function opening(blind) {
      stopAll(); const S = l.line.split(' '); let k = 0, slips = 0, busy = false; g = new Game(); board.setStars([]); board.setFlip(l.side === 'b'); board.show(g); board.clear(); board.enable(null);
      const nm = i => `${(i >> 1) + 1}${i % 2 ? '…' : '.'}${fmt(S[i])}`;
      text(blind ? 'Acum din memorie, fără săgeți.' : l.about, `<div class="mv" id="ln"></div>${blind ? `<div class="row-b"><button class="btn" data-h>${icon('bulb')}Indiciu</button></div>` : `<div class="row-b"><button class="btn" data-b>O știu, din memorie</button></div>`}`);
      const h = $('[data-h]', tx), b = $('[data-b]', tx); if (b) b.onclick = () => opening(true); if (h) h.onclick = () => { if (!busy && k < S.length) { slips++; board.arrows([uci(g.parse(S[k])).slice(0, 4)], 'blue'); } };
      const list = () => { $('#ln', tx).innerHTML = S.slice(0, k).map((_, i) => `<b style="padding-right:.6em">${nm(i)}</b>`).join(''); };
      const turn = () => {
        pips(S.length, k); list();
        if (k >= S.length) { fin(); return; }
        if ((k % 2 === 0) === (l.side === 'w')) { busy = false; board.enable(l.side); if (!blind) board.arrows([uci(g.parse(S[k])).slice(0, 4)], 'blue'); }
        else { busy = true; board.enable(null); later(() => { const r = g.move(g.parse(S[k])); k++; board.show(g); board.clear(); sfxMove(r, g.status()); if (!blind && l.notes[k]) msg(`<b>${nm(k - 1)}</b> ${fmtText(l.notes[k])}`); else say(speak(r)); turn(); }, blind ? 500 : k ? 1100 : 700); }
      };
      canMove = u => {
        if (busy) return; const w = uci(g.parse(S[k])), r = g.move(u);
        if (u !== w) { slips++; busy = true; board.show(g); board.marks({ [u.slice(2, 4)]: 'bad' }); sfx('bad'); msg('Nu e mutarea din această linie.', 'no'); later(() => { g.undo(); board.show(g); board.clear(); busy = false; board.enable(l.side); if (!blind || slips > 1) board.arrows([w.slice(0, 4)], 'blue'); }, 800); return; }
        k++; board.show(g); board.clear(); sfxMove(r, g.status()); if (l.notes[k] && !blind) msg(`<b>${nm(k - 1)}</b> ${fmtText(l.notes[k])}`); else if (blind) msg('Bine.', 'ok'); turn();
      };
      function fin() {
        board.enable(null); const f = g.fen();
        if (!blind) { const last = $('#m', tx).innerHTML; text(last, `<div class="mv" id="ln"></div><button class="btn pri wide" data-b>Acum din memorie</button>`); list(); $('[data-b]', tx).onclick = () => opening(true); $('[data-b]', tx).focus({ preventScroll: true }); return; }
        const c = Store.grade('op-' + l.id, slips === 0); Store.lessonDone(l.id); sfx('end');
        const zile = [1, 3, 7, 16, 35, 80][Math.min(c.n - 1, 5)], i = FLAT.indexOf(l), nx = FLAT[i + 1];
        text(slips ? `Gata, cu ${nr(slips, 'ajutor', 'ajutoare')}. O repetăm mâine.` : `Fără greșeală! O repetăm ${zile === 1 ? 'mâine' : `peste ${nr(zile, 'zi', 'zile')}`}.`, `<div class="mv" id="ln"></div><button class="btn pri wide" data-p>Joacă de aici contra calculatorului</button><div class="row-b"><button class="btn" data-b>Încă o dată</button>${nx ? `<a class="btn" href="#/lectie/${nx.id}">Următoarea</a>` : ''}<a class="btn" href="#/invata">Toate lecțiile</a></div>`); list();
        $('[data-b]', tx).onclick = () => opening(true); $('[data-p]', tx).onclick = () => Play.from(f, l.side);
      }
      turn();
    }
    if (l.line) opening(!!lineDue().includes(l)); else next();
    return () => { alive = false; clearTimeout(tm); };
  }
  window.Learn = { home, lesson, dueCount: () => lineDue().length, total: FLAT.length };
})();
