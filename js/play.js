/** Șahist — partida: contra calculatorului sau în doi. Partida supraviețuiește schimbării de pagină și reîncărcării. */
(function () {
  'use strict';
  const { Game, sqName } = window.Rules, L = Engine.LEVELS;
  let cur = null, g = null, board = null, root = null, ply = -1, thinking = false, run = 0, done = null, flip = false, warnedFallback = false, hint = 0, asking = false;
  const REASON = { mate: 'mat', stalemate: 'pat, nicio mutare permisă', material: 'nu mai sunt piese pentru mat', fifty: '50 de mutări fără captură și fără pion', repetition: 'aceeași poziție de trei ori', resign: 'cedare' };

  function restore() {
    const c = Store.current; if (!c || !Array.isArray(c.moves)) return;
    try { const t = new Game(c.fen || undefined); for (const m of c.moves) if (!t.move(m)) throw 0; if (t.status().over) throw 0; cur = c; g = t; flip = c.mode !== '2' && c.me === 'b'; }
    catch { Store.current = null; }
  }
  const save = () => { cur.moves = g.hist.map(h => h.uci); Store.current = cur; };
  const foe = () => (cur.mode === '2' ? { name: 'Negrul', piece: 'k' } : L[cur.level]);
  const myTurn = () => cur && !done && (cur.mode === '2' || g.turn === cur.me);

  function begin(o) {
    run++; thinking = false; done = null; ply = -1; hint = 0;
    cur = Object.assign({ id: 'p' + Date.now().toString(36), mode: 'ai', me: 'w', level: 1, moves: [], hints: 0, undos: 0, date: Date.now() }, o);
    g = new Game(cur.fen || undefined); flip = cur.mode !== '2' && cur.me === 'b'; save(); draw(); reply();
    if (board && cur.mode === 'ai' && !L[cur.level].local) Engine.warm();
  }

  async function reply() {
    if (!cur || done || cur.mode === '2' || g.turn === cur.me) return;
    const id = ++run, dead = () => id !== run; thinking = true; strips();
    const r = await Engine.play(g.fen(), cur.level, dead, { fen: cur.fen || Rules.START, moves: g.hist.map(h => h.uci) });
    if (dead()) return; thinking = false;
    if (r && r.fallback && !warnedFallback) { warnedFallback = true; toast('Motorul puternic nu s-a încărcat. Continui contra celui simplu.'); }
    if (r && r.uci) make(r.uci); else strips();
  }

  function make(u) {
    const rec = g.move(u); if (!rec) return;
    ply = -1; hint = 0; const st = g.status(); sfxMove(rec, st); say((cur.mode === '2' || g.turn !== cur.me ? '' : 'Calculatorul: ') + speak(rec));
    if (st.over) finish(st.kind, st.winner); else { save(); refresh(); reply(); }
  }
  function finish(kind, winner) {
    if (!cur || done) return;
    run++; thinking = false; cur.moves = g.hist.map(h => h.uci); cur.reason = kind; cur.winner = winner; cur.date = Date.now();
    cur.result = !winner ? 'draw' : cur.mode === '2' ? (winner === 'w' ? 'win' : 'loss') : winner === cur.me ? 'win' : 'loss';
    done = cur; Store.current = null;
    if (g.hist.length > 1) { Store.saveGame(cur); Store.active(); }
    sfx('end'); say(endTitle() + ', ' + REASON[kind]); draw();
  }
  const endTitle = () => (done.result === 'draw' ? 'Remiză' : done.mode === '2' ? (done.winner === 'w' ? 'A câștigat albul' : 'A câștigat negrul') : done.result === 'win' ? 'Ai câștigat' : 'Ai pierdut');

  function undo() {
    if (!cur || done || !g.hist.length) return;
    if (cur.mode === 'ai') { const mine = g.hist.filter((h, i) => (h.prev.turn === cur.me)).length; if (!mine) return; }
    run++; thinking = false; ply = -1; hint = 0; cur.undos++;
    g.undo(); if (cur.mode === 'ai') while (g.hist.length && g.turn !== cur.me) g.undo();
    save(); refresh();
  }
  async function giveHint() {
    if (!myTurn() || ply >= 0 || thinking) return;
    if (hint && hint.uci) { board.marks({}); board.arrows([hint.uci], 'blue'); say('Indiciu: ' + hint.uci.slice(0, 2) + ' ' + hint.uci.slice(2, 4)); return; }
    const id = run, n = g.hist.length, btn = $('[data-a=hint]', root); btn.disabled = true; asking = true; strips(); btn.disabled = true;
    const u = await Engine.best(g.fen(), () => id !== run); asking = false;
    if (id !== run || n !== g.hist.length || !board) return;
    strips(); if (!u) return; cur.hints++; save(); hint = { uci: u }; board.marks({ [u.slice(0, 2)]: 'hint' });
    say('Indiciu: mută piesa de pe ' + u.slice(0, 2)); toast('Mută piesa marcată cu albastru. Apasă încă o dată ca să vezi și unde.');
  }

  // ── Desen ──
  function strip(c) {
    const s = cur, top = c !== (flip ? 'b' : 'w'), cap = g.captured(), diff = c === 'w' ? cap.diff : -cap.diff, me = s.mode === '2' ? null : s.me;
    const o = foe(), name = s.mode === '2' ? (c === 'w' ? 'Albul' : 'Negrul') : c === me ? 'Tu' : o.name, p = s.mode !== '2' && c !== me ? o.piece : 'k', turn = !done && g.turn === c;
    let st = '', k = '';
    if (done) st = done.winner === c ? '1' : done.winner ? '0' : '½';
    else if (turn) { k = 'on'; st = thinking && c !== me ? '<span class="think">Se gândește</span>' : g.inCheck() ? 'În șah!' : s.mode === '2' ? 'La mutare' : 'Rândul tău'; if (g.inCheck() && !thinking) k = 'al'; }
    if (turn && (thinking || asking) && Engine.state === 'loading') st = '<span class="think">Se descarcă motorul (7 MB) <span id="dl"></span></span>';
    return `<div class="av">${pieceSVG(c === 'w' ? p.toUpperCase() : p)}</div><div><b>${name}</b><div class="tk">${cap[c].map(x => pieceSVG(x)).join('')}${diff > 0 ? `<span>+${diff}</span>` : ''}</div></div><div class="st ${k}">${st}</div>`;
  }
  function strips() {
    if (!root || !cur) return; const t = flip ? 'w' : 'b';
    $('#w1', root).innerHTML = strip(t); $('#w2', root).innerHTML = strip(t === 'w' ? 'b' : 'w');
    const u = $('[data-a=undo]', root); if (u) { u.disabled = !g.hist.length || (cur.mode === 'ai' && !g.hist.some(h => h.prev.turn === cur.me)); $('[data-a=hint]', root).disabled = !myTurn() || ply >= 0; }
  }
  function refresh() {
    if (!root || !cur) return;
    let s = g; if (ply >= 0) { s = new Game(cur.fen || undefined); for (const h of g.hist.slice(0, ply)) s.move(h.uci); }
    board.o.legal = legalFor(g); board.setFlip(flip); board.show(s); board.clear();
    board.enable(done || ply >= 0 ? null : cur.mode === '2' ? g.turn : cur.me);
    strips(); const ml = $('.mv', root);
    if (ml) { moveList(ml, g, ply >= 0 ? ply : g.hist.length, i => go(i)); const bk = $('#live-b', root); if (bk) bk.hidden = ply < 0; }
  }
  function go(i) { i = Math.max(0, Math.min(g.hist.length, i)); ply = i === g.hist.length ? -1 : i; refresh(); }

  function setupForm() {
    const s = Store.settings;
    return `<form class="setup stack" id="setup"><h1>Alege adversarul</h1>
      <fieldset class="seg" aria-label="Cu cine joci">${[['ai', 'Contra calculatorului'], ['2', 'În doi, pe rând']].map(([v, t]) => `<label><input type="radio" name="mode" value="${v}" ${s.mode === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
      <div class="stack" id="ai-only">
      <fieldset class="foe" aria-label="Adversarul">${L.slice(1).map((x, i) => `<label><input type="radio" name="level" value="${i + 1}" ${s.level === i + 1 ? 'checked' : ''}><span><svg class="pc ${i === 7 ? 'pb' : 'pw'}" style="width:${34 + i * 3}px;height:${34 + i * 3}px" viewBox="0 0 45 45" aria-hidden="true"><use href="#pc-${x.piece}"/></svg><small>${x.name}</small></span></label>`).join('')}</fieldset>
      <p id="ldesc" class="dim" style="min-height:3em"></p>
      <fieldset class="seg" aria-label="Culoarea ta">${[['w', pieceSVG('K') + 'Alb'], ['b', pieceSVG('k') + 'Negru'], ['r', 'La întâmplare']].map(([v, t]) => `<label><input type="radio" name="color" value="${v}" ${s.color === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset></div>
      <button class="btn pri wide">Începe partida</button></form>`;
  }
  function bindSetup(f) {
    const up = () => {
      const v = Object.fromEntries(new FormData(f)), x = L[+v.level]; $('#ai-only', f).hidden = v.mode === '2';
      const r = Store.games.filter(q => q.mode !== '2' && !q.imported && !q.practice && q.level === +v.level), w = r.filter(q => q.result === 'win').length;
      $('#ldesc', f).textContent = x.desc + (r.length ? ` Ai câștigat ${w} din ${nr(r.length, 'partidă', 'partide')}.` : ''); return v;
    };
    f.onchange = up; up();
    f.onsubmit = e => {
      e.preventDefault(); const v = up(); Store.set({ mode: v.mode, level: +v.level, color: v.color });
      begin(v.mode === '2' ? { mode: '2' } : { level: +v.level, me: v.color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : v.color });
      board.focusNow();
    };
  }

  function draw() {
    if (!root) return;
    root.innerHTML = `<div class="stage ${cur ? '' : 'pre'}"><section class="bcol" aria-label="Tabla">${cur ? '<div class="who" id="w1"></div>' : ''}<div id="bd"></div>${cur ? '<div class="who" id="w2"></div>' : ''}</section><section class="stack" id="side"></section></div>`;
    board = new Board($('#bd', root), { flip, legal: () => [], onMove: u => { if (myTurn()) make(u); } });
    const side = $('#side', root);
    if (!cur) { board.show(new Game()); side.innerHTML = setupForm(); bindSetup($('#setup', side)); return; }
    const acts = done ? '' : `<div class="acts">${[['undo', 'undo', 'Retrage'], ['hint', 'bulb', 'Indiciu'], ['flip', 'flip', 'Întoarce'], ['end', 'flag', cur.mode === '2' ? 'Oprește' : 'Cedează']].map(([a, i, t]) => `<button data-a="${a}">${icon(i)}${t}</button>`).join('')}</div>`;
    const end = !done ? '' : `<div class="card stack end ${done.result}"><div><h1>${endTitle()}</h1><p>${cap(REASON[done.reason])}, după ${nr(Math.ceil(g.hist.length / 2), 'mutare', 'mutări')}.</p></div>
      ${g.hist.length > 5 ? `<a class="btn pri wide" href="#/partida/${done.id}">Vezi unde s-a hotărât partida</a>` : ''}<div class="row-b"><button class="btn" data-a="again">Revanșă</button><button class="btn" data-a="new">Alt adversar</button></div></div>`;
    side.innerHTML = `${cur.practice && !done ? '<p class="dim sm">Exersezi de la o poziție. Partida nu intră în statistici.</p>' : ''}${end}<div class="mv strip" aria-label="Mutările"></div><button class="btn" id="live-b" hidden>Înapoi la poziția curentă</button>${acts}`;
    side.onclick = e => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      ({ undo, hint: giveHint, flip: () => { flip = !flip; refresh(); }, new: () => { cur = null; done = null; draw(); },
        again: () => begin(done.mode === '2' ? { mode: '2' } : { level: done.level, me: done.fen ? done.me : Rules.other(done.me), fen: done.fen, practice: done.practice }),
        end: () => (g.hist.length < 2 || cur.mode === '2' ? ask('Oprești partida?', 'Partida începută nu se păstrează.', 'Oprește', drop, 'hot') : ask('Cedezi partida?', 'Se notează ca înfrângere, dar o poți analiza.', 'Cedez', () => finish('resign', Rules.other(cur.me)), 'hot')),
      })[a.dataset.a]();
    };
    $('#live-b', side).onclick = () => go(g.hist.length); refresh();
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function drop() { run++; thinking = false; cur = null; done = null; g = null; Store.current = null; draw(); }

  restore();
  Engine.onState((s, p) => { const d = $('#dl'); if (s === 'loading' && d && p) d.textContent = p + '%'; else if (root && cur && (thinking || asking)) { strips(); if (asking) $('[data-a=hint]', root).disabled = true; } });
  window.Play = {
    mount(el) { root = el; draw(); if (cur && !done && !thinking) reply(); return () => { root = null; board = null; }; },
    key(e) { if (!cur || !root) return; const n = ply < 0 ? g.hist.length : ply; if (e.key === 'ArrowLeft') go(n - 1); else if (e.key === 'ArrowRight') go(n + 1); },
    active: () => !!cur && !done,
    /** Pornește o partidă de la o poziție; întreabă dacă ar pierde una începută. */
    from(fen, me) {
      const go = () => { begin({ fen, me, level: Store.settings.level, practice: true }); location.hash = '#/joaca'; };
      if (Play.active() && g.hist.length > 1) ask('Ai o partidă începută', 'Dacă joci de aici, partida începută se pierde.', 'Joacă de aici', go); else go();
    },
    reset() { run++; cur = null; g = null; done = null; thinking = false; restore(); },
  };
})();
