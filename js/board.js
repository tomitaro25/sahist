/**
 * Șahist — tabla. Aceeași componentă pentru partide, probleme, lecții și analiză.
 * Mutare prin atingere, tragere sau tastatură (săgeți + Enter).
 */
(function () {
  'use strict';
  const { sqName, sqIdx, colorOf } = window.Rules;
  const NAME = { p: 'pion', n: 'cal', b: 'nebun', r: 'turn', q: 'damă', k: 'rege' };
  const pName = p => `${NAME[p.toLowerCase()]} ${p < 'a' ? 'alb' : 'negru'}`;

  class Board {
    /** o: { legal(from) → [{uci,to,cap}], onMove(uci), onTap(sq), color: 'w'|'b'|'both'|null } */
    constructor(host, o) {
      this.o = o || {}; this.flip = !!this.o.flip; this.sel = -1; this.focus = 52; this.pcs = new Map(); this.stars = new Set(); this.marksMap = {};
      host.classList.add('board'); this.el = host;
      host.innerHTML = '<div class="sqs" role="grid" aria-label="Tabla de șah"></div><div class="men"></div><svg class="ink" viewBox="0 0 800 800" aria-hidden="true"></svg>';
      [this.sqs, this.men, this.ink] = host.children;
      this.grid();
      host.addEventListener('pointerdown', e => this.down(e));
      host.addEventListener('keydown', e => this.key(e));
      host.addEventListener('contextmenu', e => { if (this.o.color) e.preventDefault(); });
    }
    pos(i) { const r = i >> 3, c = i & 7; return this.flip ? [7 - c, 7 - r] : [c, r]; }
    grid() {
      this.sqs.innerHTML = ''; this.sq = [];
      const coords = Store.settings.coords;
      for (let y = 0; y < 8; y++) {
        const row = document.createElement('div'); row.setAttribute('role', 'row'); row.className = 'row';
        for (let x = 0; x < 8; x++) {
          const i = this.flip ? (7 - y) * 8 + 7 - x : y * 8 + x, d = document.createElement('div');
          d.className = 'sq ' + (((i >> 3) + i) & 1 ? 'dk' : 'lt'); d.dataset.i = i; d.setAttribute('role', 'gridcell');
          d.tabIndex = i === this.focus ? 0 : -1;
          if (coords && y === 7) d.insertAdjacentHTML('beforeend', `<i class="cf" aria-hidden="true">${sqName(i)[0]}</i>`);
          if (coords && x === 0) d.insertAdjacentHTML('beforeend', `<i class="cr" aria-hidden="true">${sqName(i)[1]}</i>`);
          row.append(d); this.sq[i] = d;
        }
        this.sqs.append(row);
      }
    }
    setFlip(f) { if (f === this.flip) return; this.flip = f; this.grid(); this.men.innerHTML = ''; this.pcs.clear(); this.paint(false); this.arrows(this.arr || []); }

    /** Arată o poziție. o: { last:[from,to], check:sq } */
    set(b, o) {
      const p = this.view || {}; this.view = { b: b.slice(), last: (o && o.last) || [], check: o && o.check !== undefined ? o.check : -1 };
      this.sel = -1; this.closePromo(); this.paint(!!p.b);
    }
    show(g, extra) {
      const h = g.hist[g.hist.length - 1];
      this.set(g.b, Object.assign({ last: h ? [h.m.from, h.m.to] : [], check: g.inCheck() ? g.king(g.turn) : -1 }, extra));
    }
    place(el, i) { const [x, y] = this.pos(i); el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
    paint(anim) {
      const b = this.view ? this.view.b : [], used = new Map(), need = [];
      for (let i = 0; i < 64; i++) if (b[i]) { const e = this.pcs.get(i); if (e && e.p === b[i]) { used.set(i, e); this.pcs.delete(i); } else need.push(i); }
      for (const i of need) {
        let k = -1;
        if (anim) {
          const last = this.view.last;
          if (last[1] === i && this.pcs.has(last[0]) && this.pcs.get(last[0]).p === b[i]) k = last[0];
          else for (const [j, e] of this.pcs) if (e.p === b[i]) { k = j; break; }
        }
        let e;
        if (k >= 0) { e = this.pcs.get(k); this.pcs.delete(k); }
        else { e = document.createElement('div'); e.className = 'man'; e.p = b[i]; e.innerHTML = pieceSVG(b[i]); this.men.append(e); }
        this.place(e, i); used.set(i, e);
      }
      this.pcs.forEach(e => e.remove()); this.pcs = used;
      used.forEach((e, i) => { if (!e.drag) this.place(e, i); });
      this.deco();
    }
    deco() {
      const v = this.view || { b: [], last: [], check: -1 }, tg = {}, on = Store.settings.legal;
      if (this.sel >= 0 && this.o.legal) for (const m of this.o.legal(this.sel)) tg[m.to] = m.cap ? 'cap' : 'dot';
      for (let i = 0; i < 64; i++) {
        const d = this.sq[i], c = d.classList;
        c.toggle('last', v.last.includes(i)); c.toggle('chk', v.check === i); c.toggle('sel', this.sel === i);
        c.toggle('dot', on && tg[i] === 'dot'); c.toggle('cap', on && tg[i] === 'cap'); c.toggle('star', this.stars.has(i));
        for (const k of ['good', 'bad', 'hint']) c.toggle(k, this.marksMap[i] === k);
        d.setAttribute('aria-label', sqName(i) + (v.b[i] ? ', ' + pName(v.b[i]) : '') + (this.stars.has(i) ? ', stea' : '') + (tg[i] ? ', mutare posibilă' : ''));
        d.setAttribute('aria-selected', this.sel === i);
      }
    }
    setStars(l) { this.stars = new Set(l.map(s => (typeof s === 'string' ? sqIdx(s) : s))); this.deco(); }
    /** marks({ e4: 'good' }) */
    marks(o) { this.marksMap = {}; for (const k in o || {}) this.marksMap[sqIdx(k)] = o[k]; this.deco(); }
    /** arrows(['e2e4', …], 'clasa') */
    arrows(l, cls) {
      this.arr = l; if (cls !== undefined) this.arrCls = cls; let s = '';
      for (const a of l) {
        const [x1, y1] = this.pos(sqIdx(a.slice(0, 2))).map(v => v * 100 + 50), [x2, y2] = this.pos(sqIdx(a.slice(2, 4))).map(v => v * 100 + 50);
        const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, w = 9, h = 34, hw = 25;
        const p = (d, o) => `${(x1 + ux * d - uy * o).toFixed(1)},${(y1 + uy * d + ux * o).toFixed(1)}`, e = L - 12;
        s += `<polygon class="${this.arrCls || ''}" points="${p(26, w)} ${p(e - h, w)} ${p(e - h, hw)} ${p(e, 0)} ${p(e - h, -hw)} ${p(e - h, -w)} ${p(26, -w)}"/>`;
      }
      this.ink.innerHTML = s;
    }
    clear() { this.arrows([]); this.marksMap = {}; this.deco(); }
    enable(color) { this.o.color = color; this.el.classList.toggle('live', !!color); if (!color && this.sel >= 0) { this.sel = -1; this.deco(); } }
    mineAt(i) { const p = this.view && this.view.b[i], c = this.o.color; return !!p && !!c && (c === 'both' || colorOf(p) === c); }

    at(e) {
      const r = this.sqs.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
      return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : this.flip ? (7 - y) * 8 + 7 - x : y * 8 + x;
    }
    down(e) {
      if (e.button || !e.isPrimary || e.target.closest('.promo')) return;
      const i = this.at(e); if (i < 0) return; this.closePromo();
      if (this.o.onTap) { this.o.onTap(sqName(i)); return; }
      if (!this.o.color) return;
      e.preventDefault(); this.setFocus(i, true);
      const was = this.sel;
      if (!this.mineAt(i)) { this.tap(i); return; }
      if (was >= 0 && was !== i && this.o.legal(was).some(m => m.to === i)) { this.tap(i); return; }
      this.sel = i; this.deco();
      const man = this.pcs.get(i), r = this.sqs.getBoundingClientRect(), s = r.width / 8, x0 = e.clientX, y0 = e.clientY; let go = false, over = -1;
      const mv = ev => {
        if (!go && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        go = true; man.drag = true; man.classList.add('drag');
        man.style.transform = `translate(${ev.clientX - r.left - s / 2}px,${ev.clientY - r.top - s / 2 - (ev.pointerType === 'touch' ? s * .55 : 0)}px) scale(${ev.pointerType === 'touch' ? 1.5 : 1.12})`;
        const n = this.at(ev); if (n !== over) { if (over >= 0) this.sq[over].classList.remove('over'); over = n; if (n >= 0) this.sq[n].classList.add('over'); }
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        man.drag = false; man.classList.remove('drag'); if (over >= 0) this.sq[over].classList.remove('over');
        const t = go && ev.type === 'pointerup' ? this.at(ev) : -1;
        if (go) { man.classList.add('snap'); requestAnimationFrame(() => man.classList.remove('snap')); this.place(man, i); if (t >= 0 && t !== i && this.sel === i) this.tap(t, true); }
        else if (was === i) { this.sel = -1; this.deco(); }
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    }
    tap(i, drag) {
      if (this.sel >= 0) {
        const ms = this.o.legal(this.sel).filter(m => m.to === i);
        if (ms.length) { const from = this.sel; this.sel = -1; this.deco(); if (ms.length > 1) this.promo(from, i); else this.o.onMove(ms[0].uci, drag); return; }
        // Regele tras peste turnul propriu face rocada
        const c = drag && this.view.b[i] && this.view.b[i].toLowerCase() === 'r' && this.view.b[this.sel].toLowerCase() === 'k' && this.o.legal(this.sel).find(m => Math.abs(m.to - this.sel) === 2 && m.to > this.sel === i > this.sel && m.to >> 3 === i >> 3);
        if (c) { this.sel = -1; this.deco(); this.o.onMove(c.uci, true); return; }
        if (drag) return;
      }
      this.sel = this.mineAt(i) && this.sel !== i ? i : -1; this.deco();
    }
    promo(from, to) {
      this.closePromo();
      const [x, y] = this.pos(to), white = to < 8, box = document.createElement('div');
      box.className = 'promo'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Alege piesa în care se transformă pionul');
      box.style.left = Math.min(x, 7) * 12.5 + '%'; box.style[y === 0 ? 'top' : 'bottom'] = '0';
      // Atingerea care a deschis fereastra nu are voie să și aleagă: contează doar o apăsare începută aici sau tastatura
      let armed = false; box.addEventListener('pointerdown', () => { armed = true; });
      box.addEventListener('click', e => { if (!armed && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
      for (const t of 'qnrb') {
        const b = document.createElement('button'); b.type = 'button'; b.innerHTML = pieceSVG(white ? t.toUpperCase() : t); b.setAttribute('aria-label', NAME[t]);
        b.onclick = () => { this.closePromo(); this.o.onMove(sqName(from) + sqName(to) + t); }; box.append(b);
      }
      const x2 = document.createElement('button'); x2.type = 'button'; x2.className = 'no'; x2.textContent = '✕'; x2.setAttribute('aria-label', 'Renunță'); x2.onclick = () => { this.closePromo(); this.sq[from].focus(); };
      box.append(x2); this.el.append(box); this.pbox = box; box.firstChild.focus({ preventScroll: true });
    }
    closePromo() { if (this.pbox) { this.pbox.remove(); this.pbox = null; } }
    setFocus(i, quiet) { this.sq[this.focus].tabIndex = -1; this.focus = i; this.sq[i].tabIndex = 0; if (!quiet) this.sq[i].focus(); }
    /** Focusul pe tablă, după un buton care a dispărut. */
    focusNow() { this.sq[this.focus].focus({ preventScroll: true }); }
    key(e) {
      if (e.target.closest('.promo')) { if (e.key === 'Escape') { this.closePromo(); this.sq[this.focus].focus(); e.stopPropagation(); } return; }
      const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (D) {
        e.preventDefault(); e.stopPropagation();
        const [x, y] = this.pos(this.focus), nx = Math.max(0, Math.min(7, x + D[0])), ny = Math.max(0, Math.min(7, y + D[1]));
        this.setFocus(this.flip ? (7 - ny) * 8 + 7 - nx : ny * 8 + nx);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); if (this.o.onTap) this.o.onTap(sqName(this.focus)); else if (this.o.color) this.tap(this.focus);
      } else if (e.key === 'Escape' && this.sel >= 0) { this.sel = -1; this.deco(); }
    }
    shake() { this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake'); }
  }
  window.Board = Board; window.pieceName = pName; window.PIECE_NAME = NAME;
})();
