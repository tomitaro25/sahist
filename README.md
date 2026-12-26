# Șahist

**Învață șah. Joacă șah.** Aplicație web în limba română, fără cont, fără reclame. După prima deschidere merge și fără internet; motorul Stockfish (7 MB, pentru adversarii 3–8 și analiză) se descarcă la prima folosire, apoi rămâne pe dispozitiv.

Live: https://tomitaro25.github.io/sahist/

## Ce face

- **Joacă**: 8 adversari, de la „Pionul” (începător) la Stockfish la putere maximă, plus partidă în doi pe același dispozitiv. Partida rămâne salvată la închiderea paginii.
- **Analiză după partidă**: graficul partidei, precizia, greșelile marcate și mutarea mai bună. Greșelile tale devin probleme de rezolvat. Se pot adăuga și partide din PGN.
- **Probleme**: câte zece, pe 5 niveluri și pe teme; ce greșești revine la intervale. Separat, un joc de 30 de secunde pentru coordonate.
- **Învață**: 38 de lecții (primii pași, tactici, finaluri jucate contra motorului, deschideri întâi ghidat, apoi din memorie).
- **Progres**: zile la rând, scor pe adversari, copie de siguranță într-un fișier.
- Temă luminoasă sau întunecată, două table, notație română (Cf3) sau internațională (Nf3), joc din tastatură.

Datele stau doar în browser (`localStorage`, chei cu prefixul `sahist`).

## Structura

```
index.html, manifest.json, sw.js
css/app.css
js/rules.js           regulile: mutări, FEN, SAN, PGN, remize
js/engine.js          adversarii și legătura cu Stockfish (Web Worker)
js/store.js           datele salvate și preluarea celor din v7
js/board.js, pieces.js, ui.js, sound.js, theme.js
js/play.js, review.js, puzzles.js, learn.js, progress.js    ecranele
js/data-lessons.js, data-puzzles.js                         conținutul
js/app.js             adresele (#/joaca, #/probleme, ...) și pornirea
assets/               fontul Archivo și pictogramele
stockfish/            Stockfish 18 lite (WASM)
tools/                testele
```

JavaScript simplu, fără framework și fără pas de build. `index.html` se deschide și direct din fișier, dar Stockfish, instalarea și modul offline cer un server (de exemplu `python3 -m http.server`).

## Teste

```bash
node tools/check-content.js
```

Verifică toate lecțiile și problemele: poziții legale, mutări legale, maturi reale.

```bash
node tools/test-e2e.js
```

Parcurge aplicația în Chromium (cere Playwright). Se poate da un filtru: `node tools/test-e2e.js "^lecții"`. Testul de actualizare din v7 cere `OLD=` cu calea unei copii a versiunii vechi.

## Publicare

GitHub Pages servește ramura `main`. La orice schimbare se crește `VERSION` din `sw.js` (și versiunea afișată în Setări); altfel telefoanele care au deja aplicația nu primesc noutățile. `ENGINE` se schimbă doar când se înlocuiește Stockfish.

## Ultimul audit

**26 decembrie 2026**, nivel „lucru”, doi auditori independenți (Folosire și Tehnic) pe v7, apoi un al treilea pe v8.

- Reparat în v8: rocada și en passant stricau tabla cu Stockfish; nivelurile 3–5 umpleau istoricul cu mutări fantomă; nivelurile 6–9 ignorau puterea aleasă; după actualizare aplicația nu mai pornea offline; partida se pierdea la reîncărcare; lipseau remiza prin repetare și cea prin material insuficient; trei lecții aveau poziții imposibile, iar cel puțin cinci susțineau lucruri false; nu se putea juca din tastatură. Verificatorul v8 a mai găsit, și s-au reparat: promovarea prin atingere pe telefon, copii de siguranță stricate sau ostile, `localStorage` blocat sau plin, PGN-uri neobișnuite.
- Rămas deschis: neverificat pe un telefon Android real și cu TalkBack; puterea nivelurilor 1–3 e ordonată prin meciuri între ele, nu măsurată în Elo.

## Licențe

- Aplicația: MIT.
- [Stockfish.js 18](https://github.com/nmrugg/stockfish.js): GPLv3, textul în `stockfish/LICENTA-GPLv3.txt`.
- Fontul Archivo: SIL OFL 1.1, textul în `assets/archivo-LICENSE.txt`.
- Problemele sunt generate pentru această aplicație din partide jucate de Stockfish; piesele sunt desenate pentru ea.
