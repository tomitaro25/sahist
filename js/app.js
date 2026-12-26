/** Șahist — pagini, setări și actualizări. */
(function () {
  'use strict';
  const NAV = [['joaca', 'play', 'Joacă'], ['probleme', 'puzzle', 'Probleme'], ['invata', 'book', 'Învață'], ['progres', 'chart', 'Progres']];
  const view = $('#view'); let off = null, page = '';
  $('#logo').innerHTML = pieceSVG('N'); $('#gear').innerHTML = icon('gear');

  function nav() {
    const on = { lectie: 'invata', partida: 'progres', coordonate: 'probleme' }[page] || page, b = { probleme: Puzzles.dueCount(), invata: Learn.dueCount() };
    $('#nav').innerHTML = NAV.map(([k, i, t]) => `<a href="#/${k}" ${k === on ? 'aria-current="page"' : ''}>${icon(i)}<span>${t}</span>${b[k] ? `<b aria-label="${b[k]} de repetat">${b[k]}</b>` : ''}</a>`).join('');
  }
  let lastHash = null;
  window.route = function () {
    const h = location.hash, [, p, arg] = h.split('/'); if (off) off(); off = null; const same = lastHash === h; lastHash = h; page = p || 'joaca'; view.innerHTML = '';
    let a; try { a = decodeURIComponent(arg || ''); } catch { a = ''; }
    const R = { joaca: () => Play.mount(view), probleme: () => (a && (a === 'azi' || a === 'mele' || Puzzles.themes[a]) ? Puzzles.runner(view, a) : Puzzles.home(view)), coordonate: () => Puzzles.coords(view), invata: () => Learn.home(view), lectie: () => Learn.lesson(view, a), progres: () => Progress.mount(view), partida: () => Review.mount(view, a) };
    if (!Object.hasOwn(R, page)) page = 'joaca'; off = R[page]() || null; nav();
    document.title = (NAV.find(n => n[0] === page) || [, , 'Șahist'])[2] + (NAV.some(n => n[0] === page) ? ' · Șahist' : '');
    if (!same) scrollTo(0, 0);
  };
  let first = true;
  addEventListener('hashchange', () => { route(); if (!first) view.focus({ preventScroll: true }); first = false; });
  addEventListener('popstate', () => { sheetPopped(); });
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input,textarea,dialog,.mv')) return; if (page === 'joaca') Play.key(e); if (page === 'partida') Review.key(e); });

  $('#gear').onclick = () => {
    const s = Store.settings, seg = (n, l, o) => `<div class="fld"><span class="lbl">${l}</span><fieldset class="seg" aria-label="${l}">${o.map(([v, t]) => `<label><input type="radio" name="${n}" value="${v}" ${s[n] === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset></div>`;
    const sw = (n, l) => `<label class="sw">${l}<input type="checkbox" role="switch" name="${n}" ${s[n] ? 'checked' : ''}></label>`;
    const d = sheet('Setări', `<form class="stack">${seg('theme', 'Aspect', [['auto', 'Ca telefonul'], ['light', 'Luminos'], ['dark', 'Întunecat']])}${seg('board', 'Tabla', [['verde', 'Verde'], ['lemn', 'Lemn']])}${seg('notation', 'Notația mutărilor', [['ro', 'Română: Cf3'], ['en', 'Internațională: Nf3']])}<div>${sw('legal', 'Arată mutările posibile')}${sw('coords', 'Arată coordonatele')}${sw('sound', 'Sunete')}</div></form><p class="dim sm">Piesele în română: R rege, D damă, T turn, N nebun, C cal. În notația internațională N înseamnă cal.</p><p class="dim sm">Șahist v8 · Motor: Stockfish 18 lite (GPLv3) · <a href="https://github.com/tomitaro25/sahist" rel="noopener">Cod sursă și licențe</a></p>`);
    $('form', d).onchange = e => { const t = e.target; Store.set({ [t.name]: t.type === 'checkbox' ? t.checked : t.value }); applyTheme(); d.dataset.ch = 1; };
    d.addEventListener('close', () => { if (d.dataset.ch) { delete d.dataset.ch; if (page === 'joaca' || page === 'partida' || page === 'progres') route(); else $$('.board').length && toast('Setările tablei se văd de la următoarea poziție.'); } }, { once: true });
  };

  if (!Object.keys(Store.days).length && !location.hash) history.replaceState(null, '', '#/joaca');
  route(); first = false;

  // ── Actualizări: pagina nu se reîncarcă singură în mijlocul partidei ──
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const had = !!navigator.serviceWorker.controller; let asked = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && asked) location.reload(); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      const offer = w => toast('E gata o versiune nouă.', 'Actualizează', () => { asked = true; w.postMessage({ type: 'SKIP_WAITING' }); });
      if (reg.waiting && had) offer(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    }).catch(() => {});
  }
})();
