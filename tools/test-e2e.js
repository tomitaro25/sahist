/** Teste cap-coadă în Chromium. Pornește singur un server. Rulare: node tools/test-e2e.js [filtru]
 *  Cere Playwright (require('playwright')). */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2' };
let down = false, noEngine = false, override = {}, B, BASE; const T = [], test = (n, f) => T.push([n, f]);
const ok = (c, m) => { if (!c) throw new Error(m); };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  const f = path.join(override.root || ROOT, u); if (noEngine && u.includes('stockfish')) { r.writeHead(404); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } if (override[u]) d = override[u](d.toString()); r.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()] || 'text/plain', 'Cache-Control': 'max-age=600' }); r.end(d); });
});
async function open(hash, o = {}) {
  const c = await B.newContext(Object.assign({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' }, o)); c.setDefaultTimeout(12000); const p = await c.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message)); if (o.seed) await p.addInitScript(s => { if (!localStorage.getItem('_s')) { localStorage.setItem('_s', 1); for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); } }, o.seed);
  await p.goto(BASE + (hash || '')); return p;
}
const sq = (p, s) => p.locator(`.sq[data-i="${(8 - s[1]) * 8 + s.charCodeAt(0) - 97}"]`);
const mv = async (p, u) => { for (const s of [u.slice(0, 2), u.slice(2, 4)]) { const r = await sq(p, s).boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2); } if (u[4]) await p.locator(`.promo [aria-label="${{ q: 'damă', r: 'turn', b: 'nebun', n: 'cal' }[u[4]]}"]`).click(); };
const mine = p => p.waitForFunction(() => /Rândul tău|În șah/.test(document.querySelector('#w2 .st')?.textContent || ''), null, { timeout: 30000 });
const cur = p => p.evaluate(() => Store.current);

test('joacă: prima partidă, reîncărcare, retrage, Înapoi', async () => {
  const p = await open(); await p.click('text=Începe partida'); await mv(p, 'e2e4'); await mine(p); let c = await cur(p); ok(c.moves.length === 2, 'calculatorul nu a răspuns');
  await p.reload(); await mine(p); ok((await cur(p)).moves.join() === c.moves.join(), 'partida pierdută la reîncărcare'); ok(await p.locator('.mv button').count() === 2, 'lista de mutări');
  await p.click('text=Retrage'); ok((await cur(p)).moves.length === 0, 'retrage'); ok(await p.locator('.man').count() === 32, 'piese');
  await p.click('#gear'); ok(await p.locator('dialog[open]').count() === 1, 'setări'); await p.goBack(); ok(await p.locator('dialog[open]').count() === 0, 'Înapoi nu închide'); ok(p.url().endsWith('joaca'), 'Înapoi a ieșit'); return p;
});
test('joacă: tragere, tastatură, negru cu coordonate corecte', async () => {
  const p = await open(); await p.click('label:has-text("Negru")'); await p.click('text=Începe partida'); await mine(p);
  const a = await sq(p, 'h8').boundingBox(), z = await sq(p, 'a1').boundingBox(); ok(a.y > z.y && a.x < z.x, 'orientare'); ok((await sq(p, 'h8').innerText()).replace(/\s/g, '') === 'h8', 'coordonata din colț: ' + await sq(p, 'h8').innerText());
  const f = await sq(p, 'e7').boundingBox(), t = await sq(p, 'e5').boundingBox(); await p.mouse.move(f.x + 20, f.y + 20); await p.mouse.down(); await p.mouse.move(t.x + 25, t.y + 25, { steps: 5 }); await p.mouse.up();
  await p.waitForTimeout(50); ok((await cur(p)).moves[1] === 'e7e5', 'tragerea'); await mine(p);
  await sq(p, 'e5').focus().catch(() => {}); await p.evaluate(() => { document.querySelector('.sq[tabindex="0"]').focus(); });
  const at = () => p.evaluate(() => document.activeElement.getAttribute('aria-label')); const from = await at(); await p.keyboard.press('ArrowDown'); ok(from !== await at() && /^[a-h][1-8]/.test(await at()), 'săgeți'); return p;
});
test('joacă: joc nou cât gândește calculatorul nu primește mutarea veche', async () => {
  const p = await open(); await p.click('text=Începe partida'); await mv(p, 'e2e4'); await p.click('text=Cedează'); await p.click('dialog [data-y]'); await p.click('text=Începe partida'); await p.waitForTimeout(1800);
  ok((await cur(p)).moves.length === 0, 'mutare fantomă'); await p.evaluate(() => { location.hash = '#/lectie/italian-01'; }); await p.waitForTimeout(300); await p.evaluate(() => { location.hash = '#/joaca'; }); await mine(p); ok(await p.locator('.man').count() === 32, 'partida după lecție'); return p;
});
test('joacă: Stockfish, rocada lui și en passant ajung corect pe tablă', async () => {
  const p = await open('#/joaca', { seed: { sahist_v8_settings: { level: 5 }, sahist_v8_current: { id: 'x', mode: 'ai', me: 'w', level: 5, moves: ['e2e4', 'e7e5', 'g1f3', 'g8f6', 'f1c4', 'f8c5', 'd2d3'], hints: 0, undos: 0, date: 1 } } });
  await p.evaluate(() => { const o = Engine.play; Engine.play = async (f, l, d) => ({ uci: 'e8g8' }); Engine._o = o; }); await p.evaluate(() => { location.hash = '#/invata'; }); await p.waitForTimeout(100); await p.evaluate(() => { Play.reset(); location.hash = '#/joaca'; }); await mine(p);
  ok((await cur(p)).moves.pop() === 'e8g8', 'mutarea'); const b = await p.evaluate(() => [...document.querySelectorAll('.sq')].filter(x => /^(f8|g8|h8)/.test(x.getAttribute('aria-label'))).map(x => x.getAttribute('aria-label')).sort().join('|')); ok(b === 'f8, turn negru|g8, rege negru|h8', b);
  await p.evaluate(() => { Engine.play = Engine._o; }); await mv(p, 'e1g1'); await mine(p); ok((await cur(p)).moves.length === 10, 'Stockfish nu a răspuns'); ok(await p.evaluate(() => Engine.state) === 'ready', 'motorul'); return p;
});
test('joacă: fără Stockfish trece pe motorul simplu', async () => {
  noEngine = true; try { const p = await open(); await p.click('label:has-text("Dama")'); await p.click('text=Începe partida'); await mv(p, 'd2d4'); await mine(p); ok((await cur(p)).moves.length === 2, 'fără răspuns'); ok(/motorul puternic/i.test(await p.locator('#toast').innerText()), 'mesaj'); return p; } finally { noEngine = false; }
});
test('sfârșit: mat, statistici o singură dată, analiză, probleme din greșeli', async () => {
  const p = await open('#/joaca', { seed: { sahist_v8_current: { id: 'fin', mode: 'ai', me: 'w', level: 2, moves: 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 b1c3 f6h5'.split(' '), hints: 0, undos: 0, date: 1 } } });
  await mine(p); await p.evaluate(() => { let q = ['h5f4', 'f8c5', 'd8g5', 'g5g2']; Engine.play = async () => ({ uci: q.shift() }); });
  for (const u of ['a2a3', 'h2h3', 'a3a4']) { await mv(p, u); await mine(p); } await mv(p, 'a4a5'); await p.waitForTimeout(200);
  let c = await cur(p); if (c) { await p.click('text=Cedează'); await p.click('dialog [data-y]'); } await p.waitForSelector('text=Ai pierdut'); ok(await p.evaluate(() => Store.games.length) === 1, 'salvare');
  await p.click('text=Vezi unde s-a hotărât'); await p.waitForSelector('.graph', { timeout: 60000 }); const g = await p.evaluate(() => Store.games[0]); ok(g.ev.length === g.moves.length + 1 && g.acc.w < 95, 'analiza'); ok(g.mk[6] === 3, 'Cc3 care pierde dama trebuie să fie gafă'); ok(await p.locator('.ink polygon').count() >= 1, 'săgeți');
  await p.click('[data-n=back]'); await p.click('[data-n=end]'); if (g.mined) { await p.click('text=din greșelile tale'); await p.waitForSelector('text=Aici ai jucat'); } ok(g.mined > 0, 'fără probleme din greșeli'); return p;
});
test('PGN: import cu greșeală, apoi corect', async () => {
  const p = await open('#/progres'); await p.click('text=Adaugă din PGN'); await p.fill('textarea', '1. e4 e5 2. Ke5'); await p.click('text=Analizează'); ok(/mutarea 2.*Ke5/.test(await p.locator('#er').innerText()), 'eroarea');
  await p.fill('textarea', '[White "<b>A</b>"]\n[Black "B"]\n[Result "1-0"]\n\n1. e4 {bun} e5 2. Qh5 (2. Nf3 Nc6) Nc6 3. Bc4 Nf6?? 4. Qxf7# 1-0'); await p.click('text=Analizează'); await p.waitForSelector('.graph', { timeout: 40000 }); ok(await p.locator('h1 b').count() === 0, 'HTML din PGN'); ok(/#/.test(await p.locator('.mv').innerText()), 'mat'); return p;
});
test('probleme: zece rezolvate, greșeala revine', async () => {
  const p = await open('#/probleme'); await p.click('text=Începe antrenamentul');
  for (let i = 0; i < 10; i++) {
    const q = await p.evaluate(() => { const f = [...document.querySelectorAll('.sq')].map(s => 0) && 0; const b = Array(64).fill(null); document.querySelectorAll('.sq').forEach(s => { b[s.dataset.i] = s.getAttribute('aria-label').split(', ')[1] || null; }); const N = { p: 'pion', n: 'cal', b: 'nebun', r: 'turn', q: 'damă', k: 'rege' }; const w = /Albul/.test(document.querySelector('#tx h1').textContent) ? 'w' : 'b'; const x = Puzzles.ALL.find(x => { const g = new Rules.Game(x.fen); return g.turn === w && g.b.every((c, i) => (c ? `${N[c.toLowerCase()]} ${c < 'a' ? 'alb' : 'negru'}` : null) === b[i]); }); return x; });
    ok(q, 'nu recunosc problema ' + i); if (i === 1) { await p.click('text=Arată soluția'); } else for (let k = 0; k < q.line.length; k += 2) { await mv(p, q.line[k]); if (k + 2 < q.line.length) await p.waitForTimeout(720); }
    await p.waitForSelector('[data-n]', { timeout: 8000 }); await p.waitForTimeout(60); await p.click('#tx [data-n]');
  }
  ok(/9 din 10/.test(await p.locator('#tx h1').innerText()), await p.locator('#tx h1').innerText()); const c = await p.evaluate(() => Object.values(Store.cards)); ok(c.filter(x => x.ko).length === 1 && c.length === 10, 'repetarea'); return p;
});
const lessonIds = (() => { global.window = global; if (!global.Rules) global.Rules = require('../js/rules.js').Rules; require('../js/data-lessons.js'); return LESSONS.flatMap(c => c.lessons); })();
const R = global.Rules;
for (const part of [0, 1, 2]) test('lecții: toate se pot termina (' + (part + 1) + '/3)', async () => {
  const p = await open('#/invata'); await p.clock.install();
  for (const l of lessonIds.filter((_, i) => i % 3 === part)) {
    await p.evaluate(h => { location.hash = h; }, '#/lectie/' + l.id); await p.waitForFunction(t => document.querySelector('#tx') && document.querySelector('h1').textContent === t, l.title);
    const wait = ms => p.clock.runFor(ms);
    if (l.line) for (const blind of [0, 1]) { const g = new R.Game(), S = l.line.split(' '); for (let k = 0; k < S.length; k++) { const m = g.parse(S[k]); if ((k % 2 === 0) === (l.side === 'w')) await mv(p, R.uci(m)); else await wait(1200); g.move(m); } if (!blind) await p.click('text=Acum din memorie'); }
    else for (const s of l.steps) {
      if (s.play) { const g = new R.Game(s.fen), S = s.play.split(' '); for (let k = 0; k < S.length; k++) { const m = g.parse(S[k]); if (k % 2 === 0) await mv(p, R.uci(m)); else await wait(700); g.move(m); } await wait(600); }
      else if (s.stars) { const g = new R.Game(s.fen), path = (function find(d, left) { if (!left.length) return []; if (!d) return null; for (const m of g.moves()) { const u = g.push(m); g.turn = 'w'; const r = find(d - 1, left.filter(x => x !== R.sqName(m.to))); g.pop(u); if (r) return [R.uci(m), ...r]; } return null; })(s.par, s.stars); for (const u of path) await mv(p, u); }
      else if (s.drill) break;
      await p.click('text=Mai departe', { timeout: 3000 });
    }
    if (!(l.steps || []).some(s => s.drill)) { ok(await p.evaluate(id => Store.lessons[id], l.id), l.id + ' nu s-a terminat'); }
  } return p;
});
test('finaluri: matul cu două turnuri se joacă până la capăt', async () => {
  const p = await open('#/lectie/mat-dama'); await p.click('text=Mai departe'); await mv(p, 'g1g8'); await p.click('text=Mai departe');
  // joc cu motorul de ambele părți
  for (let i = 0; i < 30; i++) {
    const fen = await p.evaluate(() => { const b = Array(64).fill(null), N = { rege: 'k', 'damă': 'q' }; document.querySelectorAll('.sq').forEach(s => { const t = s.getAttribute('aria-label').split(', ')[1]; if (t) { const [n, c] = t.split(' '); b[s.dataset.i] = c === 'alb' ? N[n].toUpperCase() : N[n]; } }); const g = new Rules.Game('8/8/8/8/8/8/8/8 w - - 0 1'); g.b = b; return g.fen(); });
    const u = await p.evaluate(async f => (await Engine.search(f, { depth: 12 })).best, fen); await mv(p, u); await p.waitForFunction(o => { const n = document.querySelector('#cn'); return !n || n.textContent !== o; }, null).catch(() => {}); await p.waitForTimeout(700); if (await p.locator('text=Mat în').count()) break;
  } ok(await p.locator('text=Mat în').count(), 'fără mat: ' + await p.locator('#m').innerText()); await p.click('text=Mai departe'); ok(await p.evaluate(() => Store.lessons['mat-dama']), 'lecția'); return p;
});
test('date: migrare din v7, date stricate, copie de siguranță', async () => {
  let p = await open('', { seed: { sahist_settings: { playerColor: 'b', engineLevel: 14, showLegalMoves: false }, sahist_stats: { gamesPlayed: 5, wins: 2, losses: 2, draws: 1 }, sahist_lesson_progress: { 'italian-game': { 'italian-01': true }, fork: { 'fork-knight-01': true } }, sahist_app_version: 'sahist-v7' } });
  const s = await p.evaluate(() => [Store.settings.level, Store.settings.color, Store.settings.legal, Store.base.win, Object.keys(Store.lessons).join()]); ok(s.join() === '6,b,false,2,italian-01', s.join()); ok(await p.locator('text=Începe partida').isVisible(), 'pornire'); ok(!p.errs.length, p.errs.join());
  for (const bad of ['{x', 'null', '[]', '5', '"a"']) { const q = await open('#/progres', { seed: Object.fromEntries(['settings', 'games', 'cards', 'days', 'train', 'mine', 'current', 'lessons', 'base'].map(k => ['sahist_v8_' + k, bad])) }); for (const h of ['joaca', 'probleme', 'invata', 'progres']) { await q.evaluate(x => { location.hash = '#/' + x; }, h); await q.waitForTimeout(40); } ok(!q.errs.length, bad + ': ' + q.errs[0]); await q.context().close(); }
  const r = await p.evaluate(() => { Store.lessonDone('cal'); const b = Store.backup(); Store.wipe(); const e = !Store.lessons.cal, bad = Store.restore('{"app":"sahist","data":{"games":[{"id":"<img>","moves":[]}]}}') || Store.restore('{') || Store.restore('{"app":"sahist","data":{"mine":[{"id":"a","fen":"x","line":["e2e4"]}]}}'); return [e, bad, Store.restore(b), Store.lessons.cal].join(); }); ok(r === 'true,false,true,1', r); return p;
});
test('actualizare din v7 și offline cu Stockfish', async () => {
  const old = process.env.OLD; const p = await open('', { serviceWorkers: 'allow' });
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }); await p.evaluate(() => Engine.best(Rules.START)); ok(await p.evaluate(async () => (await (await caches.open('sahist-engine-18')).keys()).length) === 2, 'motorul nu e în cache');
  await p.context().setOffline(true); await p.reload(); await p.waitForSelector('text=Începe partida'); const b = await p.evaluate(() => Engine.search(Rules.START, { depth: 8 }).then(r => r.best)); ok(b, 'motor offline'); await p.context().setOffline(false); ok(!p.errs.length, p.errs.join()); await p.context().close();
  // versiune nouă: întreabă, apoi se actualizează, iar motorul rămâne
  const q = await open('', { serviceWorkers: 'allow' }); await q.waitForFunction(() => navigator.serviceWorker.controller); override['/sw.js'] = d => d.replace("'sahist-v8'", "'sahist-v9'"); await q.reload(); await q.click('text=Actualizează', { timeout: 15000 }); await q.waitForFunction(async () => (await caches.keys()).includes('sahist-v9') && !(await caches.keys()).includes('sahist-v8'), null, { timeout: 15000 }); delete override['/sw.js']; await q.context().setOffline(true); await q.waitForTimeout(500); await q.reload(); await q.waitForSelector('text=Începe partida');
  if (old) { await q.context().close(); override.root = old; const o = await open('', { serviceWorkers: 'allow' }); await o.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }); await o.waitForTimeout(800); delete override.root; await o.reload(); await o.waitForSelector('text=Începe partida', { timeout: 20000 }).catch(async () => { await o.reload(); await o.waitForSelector('text=Începe partida', { timeout: 8000 }); }); await o.waitForTimeout(500); await o.context().setOffline(true); await o.reload(); await o.waitForSelector('text=Începe partida'); return o; }
  return q;
});
test('aspect: nimic nu iese din ecran, ținte de cel puțin 40 px', async () => {
  let last; for (const [w, h] of [[320, 568], [360, 740], [390, 844], [820, 1180], [844, 390], [1440, 900]]) { const p = await open('', { viewport: { width: w, height: h } }); for (const u of ['joaca', 'probleme', 'probleme/azi', 'coordonate', 'invata', 'lectie/cal', 'lectie/italian-01', 'progres']) {
    await p.evaluate(x => { location.hash = '#/' + x; }, u); await p.waitForTimeout(60); const r = await p.evaluate(() => ({ o: document.documentElement.scrollWidth - innerWidth, s: [...document.querySelectorAll('button,a.btn,a.it,.nav a')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 40).map(b => b.textContent.slice(0, 20)) })); ok(r.o <= 0, `${w} ${u}: depășire ${r.o}`); ok(!r.s.length, `${w} ${u}: mici ${r.s}`); } ok(!p.errs.length, p.errs.join()); if (last) await last.context().close(); last = p; } return last;
});

(async () => {
  await new Promise(r => srv.listen(0, r)); BASE = `http://localhost:${srv.address().port}/`; B = await chromium.launch(); const f = process.argv[2]; let bad = 0;
  for (const [n, fn] of T.filter(t => !f || new RegExp(f).test(t[0]))) { const t0 = Date.now(); try { const p = await Promise.race([fn(), new Promise((_, no) => setTimeout(() => no(new Error('peste 60 s')), 60000))]); ok(!p.errs.length, 'eroare JS: ' + p.errs.join(' | ')); console.log('✓', n, ((Date.now() - t0) / 1000).toFixed(1) + 's'); } catch (e) { bad++; console.log('✗', n, '\n   ', e.message.split('\n').slice(0, 4).join('\n    ')); } for (const c of B.contexts()) await c.close(); }
  await B.close(); srv.close(); console.log(bad ? bad + ' picate' : 'toate trec'); process.exit(bad ? 1 : 0);
})();
