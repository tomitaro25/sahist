/** Verifică lecțiile și problemele: poziții legale, mutări legale, mat unde se spune mat, stele care se pot strânge în numărul promis.
 *  Rulare: node tools/check-content.js   (cu --sf verifică și cu Stockfish că mutările cerute sunt cele mai bune) */
const path = require('path'), fs = require('fs');
global.window = global; const R = require(path.join(__dirname, '../js/rules.js')).Rules;
require('../js/data-lessons.js'); if (fs.existsSync(path.join(__dirname, '../js/data-puzzles.js'))) require('../js/data-puzzles.js');
const G = R.Game; let bad = 0, n = 0; const err = (id, m) => { bad++; console.log('✗', id, m); };
const legalPos = f => { const g = new G(f); if (g.b.filter(p => p === 'K').length !== 1 || g.b.filter(p => p === 'k').length !== 1) return 'regi'; g.turn = R.other(g.turn); if (g.inCheck()) return 'adversarul e deja în șah'; return ''; };
const jobs = [];
for (const c of LESSONS) for (const l of c.lessons) {
  n++;
  if (l.line) { const g = new G(), S = l.line.split(' '); S.forEach((s, i) => { const m = g.parse(s); if (!m) return err(l.id, 'ilegală ' + s); const san = g.san(m); if (san !== s) err(l.id, s + ' ≠ ' + san); jobs.push({ id: l.id + ' ' + (i + 1), fen: g.fen(), u: R.uci(m), op: 1 }); g.move(m); });
    for (const k in l.notes) if (+k > S.length) err(l.id, 'notă fără mutare ' + k); if ((S.length % 2 === 1) !== (l.side === 'w')) err(l.id, 'linia trebuie să se termine cu mutarea ta'); continue; }
  l.steps.forEach((s, i) => {
    const id = l.id + ' pas ' + (i + 1), g = new G(s.fen);
    if (s.play || s.drill) { const e = legalPos(s.fen); if (e) err(id, e); }
    if (s.play) {
      const S = s.play.split(' ');
      S.forEach((x, k) => { const m = g.parse(x); if (!m) return err(id, 'ilegală ' + x); const san = g.san(m); if (san !== x) err(id, x + ' ≠ ' + san); jobs.push({ id: id + ' ' + x, fen: g.fen(), u: R.uci(m), me: k % 2 === 0, all: s }); g.move(m); });
      if (/mat[ .!:,]/i.test((s.ok || '').slice(0, 6)) && g.status().kind !== 'mate') err(id, 'nu e mat');
      if (/E pat/.test(s.ok) && g.status().kind !== 'stalemate') err(id, 'nu e pat');
    }
    if (s.stars) { // drum minim, căutare pe lățime
      const key = (b, st) => b.join() + st; let fr = [[g.b, s.stars.map(R.sqIdx)]], d = 0; const seen = new Set();
      out: while (fr.length && d <= 4) { const nx = []; for (const [b, st] of fr) { if (!st.length) break out; g.b = b; g.turn = 'w'; for (const m of g.moves()) { const u = g.push(m), nb = g.b; g.pop(u); g.b = b; const ns = st.filter(q => q !== m.to), k = key(nb, ns); if (!seen.has(k)) { seen.add(k); nx.push([nb, ns]); } } } fr = nx; d++; }
      if (d !== s.par) err(id, `minimul e ${d}, scrie ${s.par}`);
    }
    if (s.arrows) for (const a of s.arrows) if (!/^[a-h][1-8][a-h][1-8]$/.test(a)) err(id, a);
  });
}
let np = 0;
for (const p of global.PUZZLES || []) {
  np++; const e = legalPos(p.f); if (e) err(p.id, e); const g = new G(p.f); let ok = true;
  for (const u of p.m.split(' ')) if (!g.move(u)) { err(p.id, 'ilegală ' + u); ok = false; break; }
  if (ok && /^mat/.test(p.t) && g.status().kind !== 'mate') err(p.id, 'nu e mat');
  if (p.m.split(' ').length % 2 === 0) err(p.id, 'se termină cu adversarul');
}
console.log(`${n} lecții, ${np} probleme, ${bad} erori`);
module.exports = { jobs, bad }; if (require.main === module && !process.argv.includes('--jobs')) process.exitCode = bad ? 1 : 0;
