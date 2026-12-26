/**
 * Șahist — lecțiile. Fiecare e verificată automat de tools/check-content.js.
 * Pași:
 *   { t, fen, arrows, marks }            explicație
 *   { t, fen, stars, par }               strânge stelele cu piesa ta
 *   { t, fen, play: 'Nf6+ Kh8 Nxd5', ok, alt }  găsești mutările cu culoarea ta (cea la mutare în fen)
 *   { t, fen, drill: 'mat'|'promovare' } joci până la capăt cu motorul
 * Mutările sunt scrise în notație internațională; pe ecran apar în română.
 */
window.LESSONS = [
{ id: 'start', title: 'Primii pași', sub: 'Cum mută piesele și cum se termină o partidă', lessons: [
  { id: 'turn', title: 'Turnul', piece: 'r', steps: [
    { t: 'Turnul merge drept: pe linie sau pe coloană, oricât de departe, dar nu sare peste piese.', fen: '8/8/8/8/3R4/8/8/8 w - - 0 1', arrows: ['d4d8', 'd4d1', 'd4a4', 'd4h4'] },
    { t: 'Strânge stelele din cel mult 2 mutări.', fen: '8/8/8/8/8/8/8/R7 w - - 0 1', stars: ['a6', 'g6'], par: 2 },
    { t: 'Pionul tău îți blochează coloana. Ocolește-l în 3 mutări.', fen: '8/8/8/8/P7/8/8/R7 w - - 0 1', stars: ['a7'], par: 3 },
  ] },
  { id: 'nebun', title: 'Nebunul', piece: 'b', steps: [
    { t: 'Nebunul merge în diagonală. De aceea rămâne toată partida pe câmpuri de aceeași culoare.', fen: '8/8/8/8/3B4/8/8/8 w - - 0 1', arrows: ['d4h8', 'd4a7', 'd4g1', 'd4a1'] },
    { t: 'Strânge stelele din 2 mutări.', fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', stars: ['g5', 'd8'], par: 2 },
    { t: 'Încă o dată, din 3 mutări.', fen: '8/8/8/8/8/8/8/5B2 w - - 0 1', stars: ['b5', 'e8', 'h5'], par: 3 },
  ] },
  { id: 'dama', title: 'Dama', piece: 'q', steps: [
    { t: 'Dama e cea mai puternică: merge drept, ca turnul, și în diagonală, ca nebunul.', fen: '8/8/8/8/3Q4/8/8/8 w - - 0 1', arrows: ['d4d8', 'd4d1', 'd4a4', 'd4h4', 'd4h8', 'd4a7', 'd4g1', 'd4a1'] },
    { t: 'Strânge stelele din 3 mutări.', fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', stars: ['d5', 'h5', 'e8'], par: 3 },
  ] },
  { id: 'cal', title: 'Calul', piece: 'n', steps: [
    { t: 'Calul sare în formă de L: două câmpuri într-o direcție, apoi unul în lateral. E singura piesă care sare peste altele.', fen: '8/8/8/8/3N4/8/8/8 w - - 0 1', arrows: ['d4e6', 'd4c6', 'd4f5', 'd4b5', 'd4f3', 'd4b3', 'd4e2', 'd4c2'] },
    { t: 'Strânge stelele din 3 mutări.', fen: '8/8/8/8/8/8/8/6N1 w - - 0 1', stars: ['f3', 'e5', 'c6'], par: 3 },
    { t: 'Ești înconjurat de pionii tăi. Sari peste ei: 2 mutări.', fen: '8/8/8/8/8/2PPP3/2PNP3/2PPP3 w - - 0 1', stars: ['f3', 'g5'], par: 2 },
  ] },
  { id: 'rege', title: 'Regele', piece: 'k', steps: [
    { t: 'Regele face un singur pas, în orice direcție. Nu are voie să intre pe un câmp atacat.', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', arrows: ['d4d5', 'd4e5', 'd4e4', 'd4e3', 'd4d3', 'd4c3', 'd4c4', 'd4c5'] },
    { t: 'Strânge stelele din 3 mutări.', fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', stars: ['f2', 'g3', 'g4'], par: 3 },
  ] },
  { id: 'pion', title: 'Pionul', piece: 'p', steps: [
    { t: 'Pionul merge numai înainte, câte un câmp. De pe câmpul de plecare poate face și doi pași.', fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', arrows: ['e2e3', 'e2e4'] },
    { t: 'Pionul ia altfel decât merge: un câmp în diagonală. Ia piesele de pe stele, din 2 mutări.', fen: '8/8/8/5p2/3p4/2p5/1P6/8 w - - 0 1', stars: ['c3', 'd4'], par: 2 },
    { t: 'Dacă ajunge pe ultima linie, pionul se transformă în ce piesă vrei, de obicei în damă. Încearcă.', fen: '7k/1P6/8/8/8/8/8/K7 w - - 0 1', play: 'b8=Q+', ok: 'Pionul a devenit damă și dă șah. Asta se numește promovare.' },
  ] },
  { id: 'sah-mat', title: 'Șah și mat', piece: 'k', steps: [
    { t: 'Când regele e atacat, e în șah. Trebuie să scape chiar la mutarea asta: fuge, ia piesa care atacă sau pune ceva la mijloc.', fen: '4r2k/8/8/8/8/8/3P1P2/R3K3 w - - 0 1', arrows: ['e8e1'], marks: { e1: 'bad' } },
    { t: 'Regele alb e în șah de la turn. Ia turnul!', fen: '4r2k/8/8/8/B7/8/3P1P2/4K3 w - - 0 1', play: 'Bxe8', ok: 'De multe ori cel mai bun răspuns la șah este să iei atacatorul.' },
    { t: 'Dacă regele e în șah și nu mai are nicio scăpare, e mat și partida s-a terminat. Dă mat într-o mutare cu turnul.', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', play: 'Ra8#', ok: 'Mat! Pionii negri își blochează propriul rege.' },
    { t: 'Dă mat cu dama. Regele tău o apără, deci poate sta chiar lângă regele negru.', fen: '6k1/1Q6/6K1/8/8/8/8/8 w - - 0 1', play: 'Qg7#', ok: 'Mat. Regele negru nu are voie să ia dama, fiindcă regele alb o apără.' },
  ] },
  { id: 'pat', title: 'Patul', piece: 'k', steps: [
    { t: 'Dacă un jucător nu e în șah, dar nu mai are nicio mutare permisă, e pat. Partida se termină la egalitate.', fen: '7k/5Q2/8/8/8/8/8/K7 b - - 0 1', marks: { h8: 'hint' } },
    { t: 'Ești mult în față, așa că ai grijă: dacă muți dama pe g6, e pat și pierzi victoria. Găsește mutarea care dă mat.', fen: '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1', play: 'Qg7#', ok: 'Mat, nu pat: regele e atacat și nu are unde să plece.' },
  ] },
  { id: 'rocada', title: 'Rocada', piece: 'r', steps: [
    { t: 'Rocada e singura mutare cu două piese. Regele merge două câmpuri spre turn, iar turnul sare de cealaltă parte. Mută regele de pe e1 pe g1.', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', play: 'O-O', ok: 'Asta e rocada mică. Regele e la adăpost, iar turnul a intrat în joc.' },
    { t: 'Spre cealaltă parte e rocada mare: regele merge pe c1.', fen: '4k3/8/8/8/8/8/PPP5/R3K3 w Q - 0 1', play: 'O-O-O', ok: 'Rocada mare.' },
    { t: 'Nu ai voie să faci rocada dacă regele sau turnul au mutat deja, dacă ești în șah ori dacă regele trece peste un câmp atacat. Aici nebunul negru atacă f1.', fen: '4k3/8/b7/8/8/8/5PPP/4K2R w K - 0 1', arrows: ['a6f1'], marks: { f1: 'bad' } },
  ] },
  { id: 'en-passant', title: 'En passant', piece: 'p', steps: [
    { t: 'Când un pion face doi pași și ajunge lângă pionul tău, îl poți lua ca și cum ar fi făcut un singur pas. Numai imediat! Negrul tocmai a mutat d7–d5. Ia-l.', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2', arrows: ['d7d5'], play: 'exd6', ok: 'En passant, adică „în trecere”. O mutare mai târziu n-ai mai fi avut voie.' },
  ] },
  { id: 'valori', title: 'Cât valorează piesele', piece: 'q', steps: [
    { t: 'Ca să știi ce schimburi merită: pionul face 1 punct, calul și nebunul câte 3, turnul 5, dama 9. Regele nu are preț.', fen: '8/8/8/8/1PNBRQ2/8/8/8 w - - 0 1' },
    { t: 'Turnul tău poate lua nebunul, apărat de un pion, sau calul, care nu e apărat. Alege bine.', fen: '4k3/1p6/b7/8/8/8/R6n/4K3 w - - 0 1', play: 'Rxh2', ok: 'Ai câștigat 3 puncte fără să dai nimic. Dacă luai nebunul, pierdeai turnul: 5 puncte pentru 3.' },
  ] },
] },

{ id: 'tactici', title: 'Tactici', sub: 'Loviturile care câștigă piese', lessons: [
  { id: 'furculita-cal', title: 'Furculița calului', piece: 'n', steps: [
    { t: 'Furculița înseamnă o piesă care atacă două deodată. Adversarul salvează una, tu o iei pe cealaltă. Calul e maestru aici.', fen: '6k1/5ppp/8/3q4/8/2N5/5PPP/6K1 w - - 0 1', play: 'Nxd5', ok: 'Aici dama era pur și simplu neapărată. Verifică mereu întâi asta!' },
    { t: 'De pe f6 calul ar ataca și regele, și dama. Dar pionul g7 apără câmpul și ar lua calul. O furculiță merge numai dacă piesa ta nu poate fi luată.', fen: '6k1/3q2pp/8/8/4N3/8/5PPP/6K1 w - - 0 1', arrows: ['e4f6', 'g7f6'], marks: { f6: 'bad' } },
    { t: 'Aici pionul e pe g6 și nu mai apără f6. Fă furculița!', fen: '6k1/3q1p1p/6p1/8/4N3/8/5PPP/6K1 w - - 0 1', play: 'Nf6+ Kf8 Nxd7+', ok: 'Regele a trebuit să fugă din șah, iar dama a căzut.' },
    { t: 'Calul atacă regele și turnul. Unde sare?', fen: 'r3k3/ppp2ppp/8/3N4/8/8/PPP2PPP/4K3 w - - 0 1', play: 'Nxc7+ Kd7 Nxa8', ok: 'Câmpul c7 e slăbiciunea clasică din deschidere: șah la rege și turnul din colț.' },
  ] },
  { id: 'furculita-pion', title: 'Furculița pionului', piece: 'p', steps: [
    { t: 'Și pionul face furculițe, iar piesele fug de el, fiindcă valorează cel mai puțin. De pe d5 ar ataca și calul, și nebunul, dar singur ar fi luat de nebun.', fen: '4k3/pp3ppp/2n1b3/8/3P4/8/PP3PPP/4K3 w - - 0 1', arrows: ['d4d5', 'e6d5'], marks: { d5: 'bad' } },
    { t: 'Aici pionul de pe c4 îl sprijină. Fă furculița!', fen: '4k3/pp3ppp/2n1b3/8/2PP4/8/PP3PPP/4K3 w - - 0 1', play: 'd5 Bxd5 cxd5', ok: 'Ai dat un pion și ai luat un nebun. Oricum ar fi jucat, negrul pierdea o piesă.' },
  ] },
  { id: 'legatura', title: 'Legătura', piece: 'b', steps: [
    { t: 'O piesă e legată când nu poate pleca, fiindcă în spatele ei e una mai valoroasă. Aici calul de pe c6 nu are voie să mute: ar lăsa regele în șah.', fen: '4k3/ppp2ppp/2n5/1B6/8/8/PPP2PPP/4K3 w - - 0 1', arrows: ['b5e8'], marks: { c6: 'hint' } },
    { t: 'Turnul de pe e1 ar lega dama de rege. Dar nu îl apără nimeni, deci dama l-ar lua pur și simplu. Piesa care leagă trebuie apărată.', fen: '4k3/ppp2ppp/8/4q3/8/8/PPP2PP1/R5K1 w - - 0 1', arrows: ['a1e1', 'e5e1'], marks: { e1: 'bad' } },
    { t: 'Acum regele stă pe f1 și apără turnul. Leagă dama!', fen: '4k3/ppp2ppp/8/4q3/8/8/PPP2PP1/R4K2 w - - 0 1', play: 'Re1 Qxe1+ Kxe1', ok: 'Negrul a dat dama pentru un turn. Mai mult nu putea obține.' },
    { t: 'O piesă legată nu poate fugi, deci o ataci încă o dată. Ce pion mută?', fen: '4k3/pp3ppp/2n5/1B6/3P4/8/PP3PPP/4K3 w - - 0 1', play: 'd5', ok: 'Calul e legat și atacat de un pion. Cade la mutarea următoare.' },
  ] },
  { id: 'frigarea', title: 'Frigarea', piece: 'r', steps: [
    { t: 'Frigarea e legătura pe dos: în față e piesa valoroasă. Ea fuge, iar tu o iei pe cea din spate. Dă șah cu turnul.', fen: '4q3/8/8/4k3/8/8/5PPP/R5K1 w - - 0 1', play: 'Re1+ Kd6 Rxe8', ok: 'Regele a plecat, dama a rămas.' },
    { t: 'Aceeași idee, cu nebunul, pe diagonală.', fen: 'q7/8/8/3k4/8/7B/5P1P/6K1 w - - 0 1', play: 'Bg2+ Kd6 Bxa8', ok: 'Când regele și dama stau pe aceeași linie sau diagonală, caută frigarea.' },
  ] },
  { id: 'descoperire', title: 'Atacul prin descoperire', piece: 'n', steps: [
    { t: 'Muți o piesă, iar cea din spatele ei începe să atace. Dacă și piesa mutată atacă ceva, sunt două amenințări deodată. Calul pleacă, turnul dă șah. Unde sare calul ca să ia mult?', fen: '4k1q1/pp3ppp/8/8/4N3/8/PP3PPP/4R1K1 w - - 0 1', play: 'Nf6+ Kd8 Nxg8', ok: 'Șah dublu, de la cal și de la turn. Regele a trebuit să mute și dama a căzut.' },
    { t: 'Nebunul stă în fața turnului. Mută-l astfel încât să ataci și dama, și regele.', fen: '4k3/ppp2ppp/8/3q4/4B3/8/PPP2PPP/4R1K1 w - - 0 1', play: 'Bxd5+', ok: 'Ai luat dama cu șah prin descoperire. Negrul nu poate face nimic.' },
  ] },
  { id: 'ultima-linie', title: 'Matul pe ultima linie', piece: 'r', steps: [
    { t: 'După rocadă, regele stă în spatele pionilor. Dacă nu are pe unde ieși, un turn pe ultima linie dă mat.', fen: '3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1', play: 'Rxd8#', ok: 'Mat. Ca să nu pățești la fel, deschide o ieșire: h3 sau h6.' },
    { t: 'Aici ultima linie e păzită. Ia turnul cu dama!', fen: '2r3k1/5ppp/8/8/8/8/2Q2PPP/2R3K1 w - - 0 1', play: 'Qxc8#', ok: 'Mat direct: dama era apărată de turn.' },
    { t: 'Apărătorul poate fi alungat. Mat în două.', fen: '3rr1k1/5ppp/8/8/8/4Q3/5PPP/4R1K1 w - - 0 1', play: 'Qxe8+ Rxe8 Rxe8#', ok: 'Ai sacrificat dama pentru mat. Numără atacatorii și apărătorii ultimei linii.' },
  ] },
  { id: 'mat-sufocat', title: 'Matul sufocat', piece: 'n', steps: [
    { t: 'Calul dă mat unui rege sufocat de propriile piese. Regele nu are aer. Un singur salt.', fen: '6rk/6pp/8/6N1/8/8/5PPP/6K1 w - - 0 1', play: 'Nf7#', ok: 'Mat sufocat, cel mai frumos truc al calului.' },
    { t: 'Întâi trebuie să-l închizi. Dă dama lângă rege!', fen: 'r6k/6pp/7N/8/2Q5/8/5PPP/6K1 w - - 0 1', play: 'Qg8+ Rxg8 Nf7#', ok: 'Matul lui Philidor. Turnul a fost obligat să-și închidă regele.' },
  ] },
] },

{ id: 'finaluri', title: 'Finaluri', sub: 'Cum transformi avantajul în victorie', lessons: [
  { id: 'mat-turnuri', title: 'Mat cu două turnuri', piece: 'r', steps: [
    { t: 'Turnurile urcă pe rând, ca pe o scară: unul ține linia, celălalt dă șah pe următoarea.', fen: '8/8/8/3k4/7R/6R1/8/K7 w - - 0 1', play: 'Rg5+ Kd6 Rh6+ Kd7 Rg7+ Kd8 Rh8#', ok: 'Mat. Dacă regele se apropie de un turn, du turnul pe partea cealaltă a tablei și continuă scara.' },
    { t: 'Acum singur, contra motorului. Dă mat.', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', drill: 'mat', par: 12 },
  ] },
  { id: 'mat-dama', title: 'Mat cu dama', piece: 'q', steps: [
    { t: 'Dama singură nu dă mat: împinge regele la margine, apoi vine regele tău s-o apere. Ține dama la un salt de cal de regele negru și el rămâne fără loc.', fen: '8/8/8/4k3/8/3Q4/8/4K3 w - - 0 1', marks: { d3: 'hint', e5: 'hint' } },
    { t: 'Termină: regele e la margine și regele tău e aproape. Mat într-o mutare.', fen: '3k4/8/3K4/8/8/8/8/6Q1 w - - 0 1', play: 'Qg8#', ok: 'Mat pe ultima linie: regele tău închide câmpurile din față.' },
    { t: 'Acum de la început, contra motorului. Ferește-te de pat!', fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1', drill: 'mat', par: 14 },
  ] },
  { id: 'mat-turn', title: 'Mat cu turnul', piece: 'r', steps: [
    { t: 'Turnul taie tabla și face o cutie. Regele tău ajută la micșorarea ei.', fen: '8/8/8/3k4/8/8/4R3/4K3 w - - 0 1', arrows: ['e2e8'] },
    { t: 'Când regii stau față în față, cu un câmp între ei, șahul din lateral îl împinge pe negru înapoi. Aici chiar dă mat.', fen: '4k3/8/4K3/8/8/8/8/7R w - - 0 1', play: 'Rh8#', ok: 'Regele alb păzește d7, e7 și f7, iar turnul ultima linie.' },
    { t: 'Încearcă de la început. E mai greu decât cu dama: ai răbdare.', fen: '8/8/8/3k4/8/8/8/R3K3 w - - 0 1', drill: 'mat', par: 22 },
  ] },
  { id: 'patrat', title: 'Regula pătratului', piece: 'p', steps: [
    { t: 'Ajunge regele negru la pion? Desenează un pătrat de la pion până la ultima linie. Dacă regele nu poate intra în el, pionul trece singur. Aici pătratul e b5–b8–e8–e5, iar regele e pe g4, în afară.', fen: '8/8/8/1P6/6k1/8/8/7K w - - 0 1', marks: { b5: 'hint', b8: 'hint', e8: 'hint', e5: 'hint' } },
    { t: 'Fugi cu pionul până la damă.', fen: '8/8/8/1P6/6k1/8/8/7K w - - 0 1', play: 'b6 Kf5 b7 Ke6 b8=Q', ok: 'Regele negru a rămas cu un pas în urmă.' },
  ] },
  { id: 'opozitia', title: 'Opoziția', piece: 'k', steps: [
    { t: 'Regii stau față în față, cu un câmp între ei. Cine trebuie să mute cedează terenul. Celălalt „are opoziția”. Aici e rândul negrului, deci albul o are.', fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1', arrows: ['e6e8'] },
    { t: 'Ia opoziția: pune regele chiar în fața celuilalt, cu un câmp între ei.', fen: '8/8/4k3/8/8/4K3/4P3/8 w - - 0 1', play: 'Ke4 Kd6 Kf5', ok: 'Regele negru a trebuit să se dea la o parte, iar al tău a înaintat. Regele merge în fața pionului, nu în spatele lui.' },
    { t: 'Du pionul la damă contra motorului. Regele merge primul!', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', drill: 'promovare', par: 14 },
  ] },
  { id: 'opozitia-aparare', title: 'Cum salvezi egalul', piece: 'k', steps: [
    { t: 'Joci cu negrul și ai un pion mai puțin. Singura salvare: dă-te drept înapoi, ca să poți lua opoziția. Unde mută regele?', fen: '8/4k3/4P3/4K3/8/8/8/8 b - - 0 1', play: 'Ke8 Kd6 Kd8 e7+ Ke8 Ke6', ok: 'E pat: egalitate! Dacă te-ai fi dat pe d8 sau f8 de la început, albul câștiga.' },
  ] },
] },

{ id: 'deschideri', title: 'Deschideri', sub: 'Întâi cu explicații, apoi din memorie', openings: true, lessons: [
  { id: 'principii', title: 'Trei reguli de început', piece: 'p', steps: [
    { t: '1. Ocupă centrul. Pune un pion pe e4: deschide drum și nebunului, și damei.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', play: 'e4', ok: 'Centrul sunt câmpurile e4, d4, e5 și d5.' },
    { t: '2. Scoate caii și nebunii, fiecare cu o singură mutare. Calul merge spre centru și atacă pionul e5.', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', play: 'Nf3', ok: 'De pe f3 calul vede d4 și e5. De pe h3 ar fi văzut mai puțin din centru.' },
    { t: '3. Fă rocada repede, ca regele să fie la adăpost.', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', play: 'O-O', ok: 'Regele e în siguranță și turnul intră în joc. Dama mai așteaptă: dacă iese prea devreme, e alungată.' },
  ] },
  { id: 'italian-01', title: 'Italiana, linia calmă', side: 'w', line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O', notes: { 1: 'Ocupi centrul.', 3: 'Dezvolți calul și ataci pionul e5.', 5: 'Nebunul țintește f7, punctul cel mai slab al negrului: îl apără doar regele.', 7: 'Pregătești d4 și îi faci loc nebunului să se retragă pe c2.', 9: 'Aperi pionul e4 și deschizi drum nebunului de pe c1.', 11: 'Regele e la adăpost. Planul: Te1, Cbd2 și mai târziu d4.' }, about: 'Una dintre cele mai vechi deschideri și cea mai potrivită pentru început: piesele ies firesc.' },
  { id: 'italian-02', title: 'Apărarea celor doi cai', side: 'w', line: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6 Bd3', notes: { 6: 'Negrul atacă e4 în loc să iasă cu nebunul.', 7: 'Al doilea atacator pe f7.', 8: 'Singura apărare bună: închide diagonala nebunului.', 10: 'Mai bine decât să ia pe d5, unde ar urma Cxf7, atacul „ficatului prăjit”.', 11: 'Dai șah și câștigi timp.', 15: 'Ai un pion în plus, iar negrul are piese mai active.' }, about: 'O linie ascuțită: câștigi un pion, dar trebuie să rezolvi atacul negrului.' },
  { id: 'italian-03', title: 'Gambitul Evans', side: 'w', line: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4', notes: { 7: 'Dai un pion ca să câștigi timp.', 9: 'Ataci nebunul și pregătești d4.', 11: 'Pentru pionul dat ai un centru puternic și piese care ies repede.' }, about: 'Joc de atac din secolul al XIX-lea, folosit și de Kasparov.' },
  { id: 'spaniola', title: 'Spaniola', side: 'w', line: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3', notes: { 5: 'Ataci calul care apără e5.', 7: 'Păstrezi nebunul și presiunea.', 9: 'Pionul e4 pare lăsat singur, dar îl recâștigi cu Te1.', 11: 'Acum e4 e apărat cu adevărat.', 15: 'Pregătești d4 și faci loc nebunului pe c2.' }, about: 'Deschiderea marilor campioni: presiune lentă și de durată.' },
  { id: 'gambit-dama', title: 'Gambitul damei', side: 'w', line: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3', notes: { 1: 'Alt fel de a ocupa centrul, cu pionul apărat de damă.', 3: 'Ataci pionul d5 din lateral. Dacă negrul ia pe c4, pionul se recâștigă ușor.', 5: 'Încă un atacator pe d5.', 7: 'Legi calul de damă.', 9: 'Deschizi drum nebunului de pe f1.', 11: 'Toate piesele au locuri bune.' }, about: 'Solidă și logică. Lupta se dă pentru câmpul d5.' },
  { id: 'londra', title: 'Sistemul Londra', side: 'w', line: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Bd3 c5 c3', notes: { 3: 'Nebunul iese înainte ca pionul e3 să-l închidă.', 5: 'Un lanț de pioni solid.', 9: 'Nu te grăbești cu schimbul: dacă negrul ia pe g3, se deschide coloana h pentru turnul tău.', 11: 'Nebunul privește spre h7.', 13: 'Triunghiul c3–d4–e3 e semnul Londrei.' }, about: 'Aceleași mutări aproape orice ar face negrul: puțină teorie, plan clar.' },
  { id: 'sicilian-01', title: 'Siciliana Najdorf', side: 'b', line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6', notes: { 2: 'Lupți pentru d4 din lateral, fără simetrie.', 4: 'Controlezi e5 și deschizi drum nebunului.', 6: 'Schimbi un pion de flanc cu unul central și primești coloana c.', 8: 'Ataci e4 și îl obligi pe alb să-l apere.', 10: 'Mutarea Najdorf: oprește piesele albe pe b5 și pregătește b5.' }, about: 'Arma lui Fischer și a lui Kasparov: joc complicat, în care negrul luptă pentru victorie.' },
  { id: 'sicilian-02', title: 'Siciliana Dragon', side: 'b', line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O', notes: { 2: 'Siciliana.', 6: 'Schimbul central obișnuit.', 8: 'Ataci e4.', 10: 'Pregătești locul nebunului.', 12: 'Nebunul „dragon” bate toată diagonala mare. Atenție: Cg4 imediat ar fi greșit din cauza lui Nb5+.', 14: 'Regele e la adăpost, urmează Cc6 și jocul pe coloana c.' }, about: 'Nebunul de pe g7 e sufletul poziției.' },
  { id: 'sicilian-03', title: 'Siciliana Scheveningen', side: 'b', line: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6 Be2 Be7 O-O O-O', notes: { 2: 'Siciliana.', 6: 'Deschizi coloana c.', 8: 'Ataci e4.', 10: 'Pionii d6 și e6 fac un zid mic, dar greu de spart.', 12: 'Pregătești rocada.', 14: 'Poziție elastică: urmează a6, Dc7 și Cc6.' }, about: 'Mai liniștită decât Najdorf, cu o structură ușor de înțeles.' },
  { id: 'caro-kann', title: 'Caro-Kann', side: 'b', line: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7', notes: { 2: 'Pregătești d5, sprijinit de un pion.', 4: 'Lupți pentru centru.', 6: 'Schimbi pionul central.', 8: 'Nebunul iese înainte de e6: marele avantaj față de Franceză.', 10: 'Te retragi și păstrezi nebunul.', 12: 'Faci loc nebunului pe h7, altfel h5 îl prinde.', 14: 'Oprești Ce5.' }, about: 'Foarte solidă și fără capcane grele. Potrivită dacă nu vrei multă teorie.' },
  { id: 'french-01', title: 'Franceza clasică', side: 'b', line: 'e4 e6 d4 d5 Nc3 Nf6 Bg5 Be7 e5 Nfd7 Bxe7 Qxe7', notes: { 2: 'Pregătești d5.', 4: 'Ataci pionul e4.', 6: 'Încă un atac pe e4.', 8: 'Ieși din legătură.', 10: 'Calul se retrage și va ajuta la c5, lovitura în lanțul de pioni.', 12: 'Dama reia și urmează c5.' }, about: 'Cedezi spațiu, apoi ataci centrul alb cu c5 și f6.' },
  { id: 'french-02', title: 'Franceza, varianta de schimb', side: 'b', line: 'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O', notes: { 2: 'Franceza.', 4: 'Ataci centrul.', 6: 'Reiei cu pionul, iar nebunul de pe c8 e liber.', 8: 'Dezvoltare simplă.', 10: 'La fel ca albul.', 12: 'Poziție egală și simetrică. Câștigă cine are planul mai bun.' }, about: 'Albul alege liniștea. Ai toate piesele libere, deci nu te teme de ea.' },
  { id: 'french-03', title: 'Franceza Winawer', side: 'b', line: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7', notes: { 2: 'Franceza.', 4: 'Ataci e4.', 6: 'Legi calul care apăra e4.', 8: 'Lovești imediat baza lanțului de pioni.', 10: 'Dai nebunul, dar albul rămâne cu pioni dublați pe coloana c.', 12: 'De aici calul merge spre f5 sau c6.' }, about: 'Cea mai ascuțită Franceză: structură contra perechii de nebuni.' },
] },
];
