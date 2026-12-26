/** Șahist — bucăți de interfață folosite peste tot. */
(function () {
  'use strict';
  const { sanRo, Game } = window.Rules;
  const I = {
    play: '<path d="M4 4h16v16H4zM4 12h16M12 4v16"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3z"/>',
    puzzle: '<path d="M12 3l2.600 5.700 6.200.6-4.700 4.100 1.400 6.100L12 16.300l-5.500 3.200 1.400-6.100L3.200 9.300l6.200-.6z"/>', book: '<path d="M4 5c3-1 6-.5 8 1 2-1.500 5-2 8-1v14c-3-1-6-.5-8 1-2-1.500-5-2-8-1zM12 6v14"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
    undo: '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6"/>', flip: '<path d="M7 4v15M7 4L4 7M7 4l3 3M17 20V5M17 20l-3-3M17 20l3-3"/>', flag: '<path d="M6 21V4M6 4c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M14 6l-6 6 6 6"/>', fwd: '<path d="M10 6l6 6-6 6"/>', first: '<path d="M17 6l-6 6 6 6M7 6v12"/>', end: '<path d="M7 6l6 6-6 6M17 6v12"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>', redo: '<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4"/>',
  };
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  const fmt = san => (Store.settings.notation === 'ro' ? sanRo(san) : san);
  /** Mutările din textele lecțiilor sunt scrise în română; aici trec pe notația aleasă. */
  const EN = { R: 'K', D: 'Q', T: 'R', N: 'B', C: 'N' };
  const fmtText = t => (Store.settings.notation === 'ro' ? t : t.replace(/\b([RDTNC])(?=[a-h1-8]?x?[a-h][1-8])/g, c => EN[c]));
  /** „1 problemă”, „3 probleme”, „24 de probleme” */
  const nr = (n, one, many) => (n === 1 ? `${n} ${one}` : `${n} ${n === 0 || (n % 100 > 0 && n % 100 < 20) ? '' : 'de '}${many}`);

  // ── Ferestre: butonul Înapoi le închide ──
  const dlg = $('#sheet'); let after = null, sheetOpen = false, closing = false;
  function sheet(title, html) {
    dlg.innerHTML = `<div class="in"><header><h2 id="sheet-t">${title}</h2><button class="ibtn" data-x aria-label="Închide">${icon('x')}</button></header>${html}</div>`;
    if (!sheetOpen) { sheetOpen = true; history.pushState({ sheet: 1 }, ''); dlg.showModal(); }
    $('[data-x]', dlg).onclick = () => closeSheet(); return dlg;
  }
  function closeSheet(then) { if (!sheetOpen) { if (then) then(); return; } if (closing) return; closing = true; after = then || null; history.back(); }
  function popped() { if (!sheetOpen) return false; sheetOpen = closing = false; dlg.close(); const f = after; after = null; if (f) f(); return true; }
  dlg.addEventListener('cancel', e => { e.preventDefault(); closeSheet(); });
  dlg.addEventListener('click', e => { if (e.target === dlg) closeSheet(); });
  function ask(title, text, yes, fn, cls) {
    const d = sheet(title, `<p>${text}</p><div class="row-b"><button class="btn" data-n>Renunță</button><button class="btn ${cls || 'pri'}" data-y>${yes}</button></div>`);
    $('[data-n]', d).onclick = () => closeSheet(); $('[data-y]', d).onclick = () => closeSheet(fn);
  }

  let tt; const tEl = $('#toast');
  function toast(msg, act, fn) {
    clearTimeout(tt); tEl.innerHTML = `<span>${esc(msg)}</span>`;
    if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { tEl.hidden = true; fn(); }; tEl.append(b); }
    tEl.hidden = false; tt = setTimeout(() => { tEl.hidden = true; }, act ? 15000 : 4500);
  }
  const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 60); };
  const PN = { K: 'regele', Q: 'dama', R: 'turnul', B: 'nebunul', N: 'calul', P: 'pionul' };
  function speak(rec) {
    const m = rec.m, a = Rules.sqName(m.to);
    if (m.castle) return m.castle === 'k' ? 'rocada mică' : 'rocada mare';
    return `${PN[m.piece.toUpperCase()]} ${m.cap ? 'ia pe' : 'pe'} ${a}${m.promo ? ', devine ' + PIECE_NAME[m.promo] : ''}${/#/.test(rec.san) ? ', mat' : /\+/.test(rec.san) ? ', șah' : ''}`;
  }

  /** Mutările, pe perechi. marks[i] = 1..3 pentru ?! ? ?? */
  function moveList(el, g, cur, pick, marks) {
    let n = +(g.startFen.split(' ')[5] || 1), h = ''; const black = g.startFen.split(' ')[1] === 'b', T = ['', '?!', '?', '??'];
    if (black) h += `<span>${n}.</span><span style="text-align:left;padding-left:8px">…</span>`;
    g.hist.forEach((r, i) => {
      if ((i + (black ? 1 : 0)) % 2 === 0) { if (i) n++; h += `<span>${n}.</span>`; }
      const k = marks && marks[i];
      h += `<button data-i="${i + 1}" ${cur === i + 1 ? 'aria-current="true"' : ''}>${fmt(r.san)}${k ? `<em class="q${k}">${T[k]}</em>` : ''}</button>`;
    });
    el.innerHTML = h; el.onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
    const c = $('[aria-current]', el); if (c) { el.scrollTop = c.offsetTop - el.offsetTop - 80; el.scrollLeft = c.offsetLeft - el.offsetLeft - el.clientWidth / 2; }
  }
  /** Mutările legale în forma cerută de tablă. */
  const legalFor = g => from => g.moves(from).map(m => ({ uci: Rules.uci(m), to: m.to, cap: !!m.cap }));
  /** Un șir de UCI scris ca „14…Dxh2+ 15.Rf1 Dh1#” */
  function lineText(fen, ucis, max) {
    const g = new Game(fen), out = [];
    for (const u of ucis.slice(0, max || 99)) { const w = g.turn === 'w', n = g.full, r = g.move(u); if (!r) break; out.push((w ? n + '.' : out.length ? '' : n + '…') + fmt(r.san)); }
    return out.join(' ');
  }
  Object.assign(window, { $, $$, esc, icon, fmt, fmtText, nr, sheet, closeSheet, sheetPopped: popped, ask, toast, say, speak, moveList, legalFor, lineText });
})();
