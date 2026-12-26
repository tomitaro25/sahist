/** Șahist — progresul, partidele salvate, import PGN și copia de siguranță. */
(function () {
  'use strict';
  const L = Engine.LEVELS;
  const RES = { win: 'Victorie', loss: 'Înfrângere', draw: 'Remiză' };
  function mount(el) {
    const gs = Store.games, ai = gs.filter(g => g.mode !== '2' && !g.imported && !g.practice), b = Store.base, t = Store.train, days = Store.days, c = { win: b.win, loss: b.loss, draw: b.draw };
    ai.forEach(g => c[g.result]++); const tot = c.win + c.loss + c.draw, acc = gs.filter(g => g.me && g.acc && g.acc[g.me] !== null).slice(0, 10), avg = acc.length ? Math.round(acc.reduce((s, g) => s + g.acc[g.me], 0) / acc.length) : null;
    const cell = (v, l) => `<div class="card"><span class="big">${v}</span><span class="dim sm">${l}</span></div>`;
    const per = L.slice(1).map((x, i) => { const g = ai.filter(q => q.level === i + 1), w = g.filter(q => q.result === 'win').length, l = g.filter(q => q.result === 'loss').length; return g.length ? `<div style="display:grid;gap:4px"><div style="display:flex;justify-content:space-between"><b>${x.name}</b><span class="dim sm num">${nr(w, 'victorie', 'victorii')}, ${nr(g.length - w - l, 'remiză', 'remize')}, ${nr(l, 'înfrângere', 'înfrângeri')}</span></div><div class="wdl"><i class="w" style="flex:${w}"></i><i class="d" style="flex:${g.length - w - l}"></i><i class="l" style="flex:${l}"></i></div></div>` : ''; }).join('');
    const ds = Array.from({ length: 28 }, (_, i) => { const d = Store.addDays(i - 27), n = days[d] || 0; return `<i class="${n ? 'a' + (n > 15 ? 3 : n > 5 ? 2 : 1) : ''}" title="${d}: ${n}"></i>`; }).join(''), nd = Array.from({ length: 28 }, (_, i) => days[Store.addDays(i - 27)] ? 1 : 0).reduce((a, x) => a + x, 0);
    el.innerHTML = `<div class="page"><h1>Progresul tău</h1><div class="st4 num">${cell(Store.streak(), Store.streak() === 1 ? 'zi la rând' : 'zile la rând')}${cell(tot, `${tot === 1 ? 'partidă' : 'partide'}: ${nr(c.win, 'victorie', 'victorii')}, ${nr(c.draw, 'remiză', 'remize')}, ${nr(c.loss, 'înfrângere', 'înfrângeri')}`)}${cell(t.solved, `probleme din prima, nivelul ${t.lvl}`)}${cell(`${Object.keys(Store.lessons).length}<small class="dim" style="font-size:1rem">/${Learn.total}</small>`, 'lecții terminate')}${avg !== null ? cell(avg + '%', acc.length === 1 ? 'precizie, ultima partidă' : `precizie, ultimele ${nr(acc.length, 'partidă', 'partide')}`) : ''}</div>
      <div class="two"><section class="card stack"><h2>Ultimele 4 săptămâni</h2><div class="days" role="img" aria-label="Ai exersat în ${nd} din ultimele 28 de zile">${ds}</div><p class="dim sm">Ai exersat în ${nd} din 28 de zile.</p></section><section class="card stack"><h2>Pe adversari</h2>${per || '<p class="dim">Aici apare scorul tău cu fiecare adversar, după prima partidă.</p>'}</section></div>
      <section><div class="chd"><h2>Partide</h2><button class="btn" id="imp">Adaugă din PGN</button></div>${gs.length ? `<div class="lst g2" id="gl"></div><button class="btn" id="more" style="margin-top:12px" hidden>Arată toate</button>` : '<p class="dim">Partidele terminate se salvează aici. Poți adăuga și partide de pe Lichess sau Chess.com.</p>'}</section>
      <section class="card stack"><h2>Copie de siguranță</h2><p class="dim">Progresul stă doar pe acest dispozitiv. Salvează-l într-un fișier ca să-l muți sau să nu-l pierzi.</p><div class="row-b"><button class="btn" id="exp">Salvează fișierul</button><button class="btn" id="res">Încarcă din fișier</button></div><input type="file" id="fl" accept=".json,application/json" hidden></section></div>`;
    const item = g => { const l = L[g.level], n = g.title ? esc(g.title) : g.mode === '2' ? 'În doi' : 'Contra ' + (l ? l.name : '?'), r = g.mode === '2' || !g.me ? (g.winner ? (g.winner === 'w' ? 'Câștigă albul' : 'Câștigă negrul') : g.result ? 'Remiză' : 'Neterminată') : RES[g.result] || 'Neterminată';
      return `<a class="it" href="#/partida/${g.id}"><div><b>${n}</b><span class="dim sm">${new Date(g.date).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })} · ${nr(Math.ceil(g.moves.length / 2), 'mutare', 'mutări')}${g.acc && g.me && g.acc[g.me] !== null ? ` · precizie ${g.acc[g.me]}%` : ''}</span></div><span class="tag ${g.me ? g.result || '' : ''}">${r}</span></a>`; };
    const gl = $('#gl', el); if (gl) { gl.innerHTML = gs.slice(0, 8).map(item).join(''); const m = $('#more', el); m.hidden = gs.length <= 8; m.onclick = () => { gl.innerHTML = gs.map(item).join(''); m.hidden = true; }; }
    $('#imp', el).onclick = importPGN;
    $('#exp', el).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Store.backup()], { type: 'application/json' })); a.download = `sahist-${Store.today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
    const fl = $('#fl', el); $('#res', el).onclick = () => fl.click();
    fl.onchange = async () => { const f = fl.files[0]; fl.value = ''; if (!f) return; const txt = await f.text(); ask('Încarci copia?', 'Progresul de pe acest dispozitiv va fi înlocuit cu cel din fișier.', 'Încarcă', () => { if (Store.restore(txt)) { applyTheme(); Play.reset(); route(); toast('Progresul a fost încărcat.'); } else toast('Fișierul nu e o copie Șahist sau e stricat. Nu s-a schimbat nimic.'); }); };
  }
  function importPGN() {
    const d = sheet('Adaugă o partidă', `<p>Pe Lichess sau Chess.com alege „PGN” la partida ta, copiaz-o și lipește-o aici.</p><textarea aria-label="Textul PGN" placeholder="1. e4 e5 2. Nf3 …"></textarea><fieldset class="seg" aria-label="Cu ce ai jucat"><label><input type="radio" name="m" value="w" checked><span>Eu cu albul</span></label><label><input type="radio" name="m" value="b"><span>Eu cu negrul</span></label><label><input type="radio" name="m" value=""><span>Nu e a mea</span></label></fieldset><p class="q2" id="er" role="alert"></p><button class="btn pri wide">Analizează</button>`);
    $('.pri', d).onclick = () => {
      const v = $('textarea', d).value.trim(), er = $('#er', d); let r;
      if (!v) { er.textContent = 'Lipește întâi partida.'; return; }
      try { r = Rules.readPGN(v); } catch (e) { er.textContent = e.ply === undefined ? 'Poziția de start din text nu e validă.' : `Nu înțeleg mutarea ${Math.floor(e.ply / 2) + 1}: „${e.message.slice(0, 20)}”. Verifică textul copiat.`; return; }
      const g = r.game, t = r.tags; if (g.hist.length < 2) { er.textContent = 'Nu am găsit mutări în text.'; return; }
      const me = $('[name=m]:checked', d).value || null, w = t.Result === '1-0' ? 'w' : t.Result === '0-1' ? 'b' : null, st = g.status(), win = w || st.winner, over = win || t.Result === '1/2-1/2' || st.over;
      const rec = { id: 'i' + Date.now().toString(36), mode: 'pgn', imported: true, me, moves: g.hist.map(h => h.uci), date: Date.now(), winner: win, result: !over ? null : !win ? 'draw' : (me ? win === me : win === 'w') ? 'win' : 'loss', title: t.White && t.Black && t.White !== '?' ? `${t.White} – ${t.Black}`.slice(0, 80) : 'Partidă adăugată' };
      if (t.FEN) rec.fen = t.FEN.trim(); if (r.more) toast('Textul are mai multe partide. Am luat-o pe prima.'); Store.saveGame(rec); closeSheet(() => { location.hash = '#/partida/' + rec.id; });
    };
  }
  window.Progress = { mount };
})();
