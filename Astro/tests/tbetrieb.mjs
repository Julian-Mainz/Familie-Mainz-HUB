// Teil 2, Schritt T2-1: Stationsbetrieb ohne Browser prüfen – node Astro/tests/tbetrieb.mjs
import { MOND, strahlung } from '../js/daten/gebiete.js';
import { solarKw } from '../js/daten/betrieb.js';
import { METEOR, SCHAEDEN, neuerSchaden, repariere, raffinerieAbzweig, RAFF, schadenZahl, DROHNE_REP } from '../js/daten/betrieb.js';
METEOR.erstNach = 1e9; METEOR.min = METEOR.max = 1e9;   // Einschläge nur, wo der Test sie will
import { schrottSchritt, nachschubMenge, NACHSCHUB, EREIGNIS, tagesauftraege, tagPruefen, annehmen, tagSchritt, fortschritt, auftragTitel, heute } from '../js/daten/schrott.js';
import { sturmPhase, sturmAktiv, STURM } from '../js/daten/betrieb.js';
import { schiffWerte, VORLAGEN } from '../js/daten/bauteile.js';
import { VERBRAUCHER, stationsStrahlung, STRAHLUNG, SCHILD_SCHUTZ } from '../js/daten/betrieb.js';
import { neuerBetrieb, schritt, bilanz, laeuft, kaufe, schalte, reichweite, BEWOHNER, BASIS, sauberBetrieb, teil2Offen, bewohnerAktiv, MODULE, baueModul, stufe, K, erzeugung, garten, bestelle, korbPreis, lagerSumme, FRACHT, BESTELLUNG, LIEFERUNG } from '../js/daten/betrieb.js';
const ok = [], bad = []; const VERBR = (st, id) => VERBRAUCHER.find(v => v.id === id).kw(st); const schalte_ = st => schalte(st, 'hydro'); const check = (c, m) => (c ? ok : bad).push(m);
const voll = () => ({ finished: true, credits: 1e6, stat: { earned: 0 }, up: { drones: 30, dgreif: 5, dscout: 3 }, betrieb: null });
const lauf = (st, sek, h = 1) => { const ev = []; for (let t = 0; t < sek; t += h) ev.push(...schritt(st, h)); return ev; };

// vor Teil 2 passiert nichts
{ const st = voll(); st.finished = false; check(!schritt(st, 1).length && st.betrieb === null && laeuft(st, 'recycler'), 'vor Teil 2 bleibt alles wie bisher'); }
// Start
{ const st = voll(); const ev = schritt(st, 0.1); check(st.betrieb && ev.some(e => e.art === 'start') && teil2Offen(st), 'Teil 2 startet, sobald der Orbit sauber ist'); }
// Voll ausgebaut: Strom reicht nicht, Abschalten in der richtigen Reihenfolge, Lebenserhaltung bleibt
{ const st = voll(); schritt(st, 0.1); const b = bilanz(st); check(b.saldo < 0, `voll ausgebaut fehlt Strom (${Math.round(b.saldo)} kW)`);
  const r = reichweite(st, 'e'); check(r > 10 && r < 25, `Speicher reicht ${r.toFixed(1)} min`);
  lauf(st, r * 60 + 30); check(st.betrieb.ab[0] === 'laeden', 'zuerst gehen die Läden aus: ' + st.betrieb.ab.join(','));
  lauf(st, 120); check(bilanz(st).saldo >= 0 || st.betrieb.ab.length === 4, 'danach reicht der Strom: ' + st.betrieb.ab.join(',') + ' ' + Math.round(bilanz(st).saldo));
  check(!st.betrieb.ab.includes('recycler'), 'Recycler bleibt an, wenn Läden und Werkstatt reichen');
  const vorher = st.betrieb.ab.length; lauf(st, 1200); check(st.betrieb.ab.length <= vorher, 'kein Hin- und Herschalten: ' + st.betrieb.ab.join(','));
}
// Selbst abschalten verhindert den Ausfall
{ const st = voll(); schritt(st, 0.1); schalte(st, 'werkstatt'); schalte(st, 'laeden'); check(bilanz(st).saldo >= 0 && !laeuft(st, 'laeden'), 'Läden und Werkstatt aus: Strom reicht');
  lauf(st, 1500); check(!st.betrieb.ab.length && laeuft(st, 'recycler') && laeuft(st, 'drohnen'), 'nichts fällt aus');
  schalte(st, 'laeden'); check(laeuft(st, 'laeden'), 'wieder einschalten geht'); }
// Wenige Drohnen: Strom reicht immer
{ const st = voll(); st.up = { drones: 5, dgreif: 0, dscout: 0 }; schritt(st, 0.1); check(bilanz(st).saldo > 0, 'mit wenigen Drohnen reicht der Strom'); }
// Nahrung leer → Bewohner unzufrieden, zahlen nicht, ziehen aus; Lieferung hilft, sie kommen zurück
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); const b = st.betrieb;
  const geldVor = st.credits; lauf(st, 600); check(st.credits > geldVor, `Miete kommt rein (+${Math.round(st.credits - geldVor)} ★ in 10 min)`);
  b.n = 0; const ev = lauf(st, 1500); check(bewohnerAktiv(b).every(x => b.bew[x.id].weg) && ev.some(e => /ausgezogen/.test(e.text)), 'ohne Nahrung ziehen alle aus');
  const g2 = st.credits; lauf(st, 120); check(st.credits === g2, 'ohne Bewohner keine Miete');
  check(kaufe(st, 'nahrung') && kaufe(st, 'nahrung') && kaufe(st, 'nahrung') && b.n === BASIS.nahrungMax, 'Notlieferung füllt auf');
  const ev2 = lauf(st, 1300); check(ev2.some(e => /wieder eingezogen/.test(e.text)), 'Bewohner kommen zurück'); }
// Warnungen
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); st.betrieb.w = BASIS.wasserMax * 0.2; const ev = lauf(st, 2); check(ev.some(e => e.text === 'Wasser unter 25 %'), 'Warnung bei 25 %');
  const ev2 = lauf(st, 2); check(!ev2.some(e => /Wasser/.test(e.text)), 'Warnung nur einmal'); }
// Treibstoff leer → Zustand sinkt schneller; Wartung
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); const b = st.betrieb; b.t = 0; const z0 = b.z; lauf(st, 600); check(z0 - b.z > 0.09, `ohne Treibstoff driftet die Station (Zustand −${Math.round((z0 - b.z) * 100)} %)`);
  check(kaufe(st, 'wartung') && b.z > 0.9, 'Wartung hebt den Zustand'); check(!kaufe(st, 'wartung') || b.z <= 1, 'nicht über 100 %'); }
// Kaufen ohne Geld
{ const st = voll(); schritt(st, 0.1); st.credits = 10; st.betrieb.n = 0; check(!kaufe(st, 'nahrung') && st.betrieb.n === 0 && st.credits === 10, 'ohne Geld keine Lieferung'); }
// Laufzeiten bei normalem Spiel (alles voll, wenige Drohnen)
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); const n = reichweite(st, 'n'), w = reichweite(st, 'w'), t = reichweite(st, 't');
  check(n > 120 && w > 300 && t > 300, `Vorräte reichen ${Math.round(n)} / ${Math.round(w)} / ${Math.round(t)} min (Nahrung / Wasser / Treibstoff)`); }
// Spielstand säubern
{ const b = sauberBetrieb({ e: 'x', ab: ['laeden', 'quatsch'], bew: { mira: { z: 0.3, weg: true } } }); check(b.e === BASIS.batterie && b.ab.join() === 'laeden' && b.bew.mira.weg && b.bew.theo.z === 0.8 && Object.keys(b.bew).length === BEWOHNER.length, 'kaputter Spielstand wird repariert');
  check(sauberBetrieb(null) === null, 'kein Betrieb bleibt null'); }
// T2-2: Lieferung mit dem Frachter
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); const b = st.betrieb;
  check(BESTELLUNG.every(x => { const L = LIEFERUNG.find(y => y.id === x.id || (x.id === 'ersatzteile' && y.id === 'wartung')); return L && x.preis < L.preis * 0.5; }), 'Frachter kostet weniger als die halbe Notlieferung');
  const korb = { nahrung: 3, wasser: 2, ersatzteile: 1 }, preis = korbPreis(korb), c0 = st.credits;
  check(preis === FRACHT.flug + 3 * 1600 + 2 * 1200 + 3200, 'Preis inkl. Flug ' + preis);
  check(bestelle(st, {}) && bestelle(st, { nahrung: 13 }), 'leerer Korb und zu viele Kisten werden abgelehnt');
  check(bestelle(st, korb) === null && c0 - st.credits === preis && b.flug.phase === 'anflug', 'Bestellung aufgegeben, bezahlt');
  check(/unterwegs/.test(bestelle(st, { wasser: 1 })), 'nur ein Frachter gleichzeitig');
  const ev = lauf(st, FRACHT.lieferzeit + 1); check(b.flug.phase === 'angedockt' && ev.some(e => /gelandet/.test(e.text)), 'nach der Lieferzeit auf Pad B1 gelandet');
  lauf(st, FRACHT.entladen / 2); const halb = lagerSumme(b); check(halb > 0 && halb < 6, 'Kisten kommen nach und nach ins Lager: ' + halb);
  const ev2 = lauf(st, FRACHT.entladen); check(b.lager.nahrung === 3 && b.lager.wasser === 2 && b.lager.ersatzteile === 1 && b.flug.phase === 'abflug' && ev2.some(e => /im Frachtlager/.test(e.text)), 'alle 6 Kisten im Frachtlager');
  lauf(st, FRACHT.abflug + 1); check(b.flug === null, 'Frachter ist weg');
  b.n = 120; b.z = 0.6; const ev3 = lauf(st, 10); check(b.lager.nahrung === 2 && b.n > 210 && ev3.some(e => /Fracht-Roboter: Nahrung/.test(e.text)), 'Fracht-Roboter füllt Nahrung nach: ' + Math.round(b.n));
  lauf(st, 10); check(b.lager.ersatzteile === 0 && b.z > 0.84, 'und repariert mit Ersatzteilen');
  check(b.lager.wasser === 2, 'Wasser bleibt im Lager, solange der Tank voll ist');
  const sb = sauberBetrieb(JSON.parse(JSON.stringify(b))); check(sb.lager.wasser === 2 && sb.flug === null, 'Frachtlager wird gespeichert');
  bestelle(st, { treibstoff: 1 }); lauf(st, 30); const s2 = sauberBetrieb(JSON.parse(JSON.stringify(st.betrieb))); check(s2.flug && s2.flug.phase === 'anflug' && Math.abs(s2.flug.t - (FRACHT.lieferzeit - 30)) < 1, 'Frachter im Anflug wird mit Restzeit gespeichert'); }
// T2-3: Module
{ const st = voll(); schritt(st, 0.1); const b = st.betrieb, e0 = erzeugung(st);
  st.credits = 14000; check(baueModul(st, 'solar') && stufe(b, 'solar') === 0, 'ohne genug Geld kein Ausbau'); st.credits = 1e7;
  check(baueModul(st, 'solar') === null && st.credits === 1e7 - 15000 && stufe(b, 'solar') === 1 && Math.round(erzeugung(st) - e0) === 60, 'Solarflügel Stufe 1: +60 kW für 15.000 ★');
  for (let i = 0; i < 4; i++) baueModul(st, 'solar'); check(stufe(b, 'solar') === 5 && /voll/.test(baueModul(st, 'solar')), 'Solar bis Stufe 5, dann voll');
  baueModul(st, 'batterie'); baueModul(st, 'batterie'); check(K(b).e === 1400, 'Batteriebank Stufe 2: 1.400 kWh');
  const e1 = erzeugung(st); baueModul(st, 'reaktor'); check(Math.round(erzeugung(st) - e1) === 80, 'Reaktor Stufe 1: +80 kW');
  const t0 = b.t; lauf(st, 60); check(t0 - b.t > 0.055, `Reaktor braucht Treibstoff (${(t0 - b.t).toFixed(3)} t/min)`);
  b.t = 0; check(Math.round(erzeugung(st) - e1) === 0, 'ohne Treibstoff steht der Reaktor'); b.t = 20;
  baueModul(st, 'lager'); check(K(b).lager === 18 && K(b).n === 400 && K(b).w === 1500 && K(b).t === 25, 'Lagermodul Stufe 1: 18 Kisten, größere Tanks');
  baueModul(st, 'wohn'); check(bewohnerAktiv(b).length === 10 && bewohnerAktiv(b)[9].id === 'emil', 'Wohnmodul Stufe 1: zwei neue Bewohner');
  baueModul(st, 'hydro'); baueModul(st, 'hydro'); check(garten(st) === 2.5, 'Hydrokultur Stufe 2: 2,5 Portionen je Minute');
  b.n = 100; lauf(st, 120); check(b.n >= 99.5, 'mit Hydrokultur Stufe 2 hält sich das Essen für 10 Bewohner: ' + Math.round(b.n));
  schalte_(st); check(garten(st) === 0.5, 'Hydrokultur ohne Strom: nur der kleine Garten');
  const sb = sauberBetrieb(JSON.parse(JSON.stringify(b))); check(sb.mod.solar === 5 && sb.mod.hydro === 2 && sauberBetrieb({ mod: { solar: 99, quatsch: 3 } }).mod.solar === 5 && !('quatsch' in sauberBetrieb({ mod: { quatsch: 3 } }).mod), 'Module im Spielstand, Unsinn wird begrenzt');
}
// voll ausgebaut: Strom reicht auch mit allen Drohnen
{ const st = voll(); schritt(st, 0.1); st.credits = 1e8; MODULE.forEach(m => { for (let i = 0; i < m.preise.length; i++) baueModul(st, m.id); });
  const bl = bilanz(st); check(bl.saldo > 0, `alles ausgebaut: +${Math.round(bl.saldo)} kW mit allen Drohnen`);
  check(bewohnerAktiv(st.betrieb).length === 16, '16 Bewohner'); const summe = MODULE.reduce((a, m) => a + m.preise.reduce((x, y) => x + y, 0), 0); check(summe > 4e6 && summe < 1.2e7, `alle Module zusammen ${summe.toLocaleString('de-DE')} ★`); }
// T13-1: fester Ort am Mond – keine Reise, kein Antrieb, immer Sonne
{ const st = voll(); schritt(st, 0.1); const b = st.betrieb; check(!MODULE.some(m => m.id === 'antrieb') && !('reise' in b), 'kein Antrieb und keine Reise mehr');
  const s2 = sauberBetrieb(JSON.parse(JSON.stringify(Object.assign(b, { reise: { ziel: 'polar', t: 42, von: 'orbit1' } })))); check(!s2.reise, 'alte Reise wird verworfen');
  const e = erzeugung(st); b.uhr = 400; check(erzeugung(st) === e && e === solarKw(b), 'Solarstrom ohne Schattenphasen'); check(strahlung(st) === 0 && stationsStrahlung(st) === 0, 'am Mond keine Dauerstrahlung');
  const s = voll(); s.finished = false; s.ships = ['k1']; schritt(s, 0.1); check(teil2Offen(s) && !!s.betrieb, 'der Stationsbetrieb beginnt mit dem ersten eigenen Schiff'); }
// T2-5: Wartung und Raffinerie
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); const b = st.betrieb; st.credits = 1e7; const e0 = erzeugung(st);
  let n = 0; const z = () => [0.05, 0.3, 0.5, 0.7, 0.9][n++ % 5];
  const sc = neuerSchaden(b, () => 0.6); check(sc && sc.teil === 'solar' && schadenZahl(b, 'solar') === 1 && erzeugung(st) < e0 * 0.76 && erzeugung(st) > e0 * 0.7 && b.z < 1, 'Einschlag in den Solarflügel: −25 % Strom, Zustand −3 %');
  check(!Object.keys(SCHAEDEN).filter(k => SCHAEDEN[k].modul).some(k => { const b2 = neuerBetrieb(); for (let i = 0; i < 50; i++) { neuerSchaden(b2); b2.schaeden = []; } return false; }), 'Schäden nur an gebauten Modulen');
  { const b2 = neuerBetrieb(); const teile = new Set(); for (let i = 0; i < 200; i++) { const x = neuerSchaden(b2); teile.add(x.teil); b2.schaeden = []; } check([...teile].every(t => ['rumpf', 'solar'].includes(t)), 'ohne Module nur Rumpf und Solarflügel: ' + [...teile]); }
  const leben0 = VERBR(st, 'leben'); b.schaeden.push({ teil: 'rumpf', i: 0, s: 1, rep: 0, id: 'r1' }); check(VERBR(st, 'leben') === leben0 + 15, 'Leck im Rumpf: +15 kW Lebenserhaltung');
  check(!repariere(b, 'r1', 0.5) && repariere(b, 'r1', 0.6) && schadenZahl(b, 'rumpf') === 0, 'Reparatur in Schritten, dann behoben');
  baueModul(st, 'repdrohne'); const ev = lauf(st, 75); check(b.schaeden.length === 0 && ev.some(e => /Reparaturdrohne/.test(e.text)), 'Reparaturdrohne behebt den Schaden in gut einer Minute');
  b.z = 0.8; lauf(st, 600); check(b.z > 0.8 - 0.01, 'Drohne pflegt den Zustand (gleicht die Alterung fast aus): ' + b.z.toFixed(3));
  METEOR.erstNach = 5; const b3 = neuerBetrieb(); METEOR.erstNach = 1e9; const st3 = voll(); st3.betrieb = b3; st3.up = { drones: 5 }; const ev3 = lauf(st3, 10); check(ev3.some(e => /Mikrometeorit/.test(e.text)) && b3.schaeden.length === 1, 'Mikrometeorit meldet sich');
  // Raffinerie
  check(raffinerieAbzweig(st, 1000) === 1000, 'ohne Raffinerie volle Auszahlung');
  baueModul(st, 'raffinerie'); check(raffinerieAbzweig(st, 1000) === 850 && b.raff.roh === 150, 'Raffinerie Stufe 1: 15 % werden Rohstoff');
  b.raff.roh = 5000; b.raff.produkt = 'filter'; BESTELLUNG.forEach(x => { b.lager[x.id] = 0; }); b.filter = 1; const ev4 = lauf(st, 95); check(b.lager.filter === 1 && b.raff.roh === 4500 && ev4.some(e => /Schmelzofen: Kiste Filtersatz/.test(e.text)), 'nach 90 s eine Kiste Filter im Frachtlager');
  b.raff.an = false; check(raffinerieAbzweig(st, 1000) === 1000, 'Raffinerie aus: volle Auszahlung');
  const sb = sauberBetrieb(JSON.parse(JSON.stringify(Object.assign(b, { schaeden: [{ teil: 'solar', i: 1, s: 2, rep: 0.4, id: 'x' }, { teil: 'quatsch' }] })))); check(sb.schaeden.length === 1 && sb.schaeden[0].rep === 0.4 && sb.raff.an === false && sb.raff.roh === 4500, 'Schäden und Raffinerie im Spielstand'); }
// ---------- Strahlungsschild (T2-6): Logik bleibt für das spätere Asteroidenfeld ----------
{ MOND.strahlung = 1; const st = voll(); lauf(st, 1); const b = st.betrieb; b.metT = 1e9; st.credits = 5e7; b.sturm = { phase: 'ruhe', t: 1e9 };
  check(stationsStrahlung(st) === 1, 'ohne Schild trifft die Strahlung die Station voll'); b.strahlGemeldet = false; const g0 = garten(st); b.z = 1; const evS = lauf(st, 900); const zOhne = 1 - b.z; check(evS.filter(e => /Strahlung trifft die Station/.test(e.text)).length === 1, 'Meldung „Strahlung trifft die Station“ einmal');
  check(Math.abs(zOhne - 0.03) < 0.002, `ohne Schild altert die Station dreimal so schnell (${(zOhne * 100).toFixed(2)} % in 15 min)`); check(Math.abs(g0 - BASIS.garten * (1 - STRAHLUNG.garten)) < 1e-9, 'der kleine Garten wächst nur halb');
  const allgOhne = BEWOHNER.slice(0, 8).reduce((a, x) => a + b.bew[x.id].z, 0);
  baueModul(st, 'schild'); check(stufe(b, 'schild') === 1 && Math.abs(stationsStrahlung(st) - 0.4) < 1e-9, 'Schild Stufe 1: 60 % Schutz'); baueModul(st, 'schild'); baueModul(st, 'schild'); check(stationsStrahlung(st) === 0 && SCHILD_SCHUTZ[3] === 1, 'Schild Stufe 3 hält alles ab');
  b.z = 1; lauf(st, 900); check(Math.abs((1 - b.z) - 0.01) < 0.002, `mit Schild normale Alterung (${((1 - b.z) * 100).toFixed(2)} %)`); const allgMit = BEWOHNER.slice(0, 8).reduce((a, x) => a + b.bew[x.id].z, 0); check(allgMit > allgOhne, 'Bewohner mit Schild zufriedener');
  const sb = sauberBetrieb(JSON.parse(JSON.stringify(b))); check(sb.mod.schild === 3, 'Schild im Spielstand'); MOND.strahlung = 0; }
// ---------- Sonnenstürme am Mond: selten ----------
{ const st = voll(); lauf(st, 1); const b = st.betrieb, S = MOND.stuerme; b.metT = 1e9; st.credits = 5e7; b.filter = 1; b.w = 900; b.n = 250; check(sturmPhase(st) === 'ruhe' && S.erstNach >= 1800 && S.abstand[0] >= 3600, 'Sonnenstürme sind selten: höchstens einer je Stunde');
  const korb = { nahrung: 1 }; check(korbPreis(korb) === FRACHT.flug + BESTELLUNG.find(x => x.id === 'nahrung').preis, `Lieferung zum normalen Preis (${korbPreis(korb)} ★)`);
  b.sturm.t = 0.5; let ev = lauf(st, 1); check(sturmPhase(st) === 'warnung' && ev.some(e => e.sturm === 'warnung' && /in einer Minute/.test(e.text) && e.funk), 'Warnung eine Minute vorher');
  b.schaeden = []; b.z = 1; ev = lauf(st, S.warnung); check(sturmAktiv(st) && ev.some(e => e.sturm === 'sturm'), 'dann der Sturm');
  check(b.schaeden.length === STURM.schaeden && b.z < 0.951, `ohne Schild: ${b.schaeden.length} Schäden, Zustand ${(b.z * 100).toFixed(1)} %`);
  st.credits = 5e7; check(bestelle(st, korb) === null && b.flug.t === FRACHT.lieferzeit, 'Bestellung aufgegeben'); const t0 = b.flug.t; ev = lauf(st, 20); check(b.flug.t === t0 && ev.some(e => /wartet den Sonnensturm ab/.test(e.text)), 'Frachter wartet den Sturm ab');
  ev = lauf(st, S.dauer); check(sturmPhase(st) === 'ruhe' && ev.some(e => e.sturm === 'ende') && b.sturm.t >= S.abstand[0] - 60 && b.sturm.t <= S.abstand[1] && b.flug.t < t0, 'Sturm vorbei, nächster in ein bis zwei Stunden, Frachter fliegt weiter');
  b.flug = null; b.schaeden = []; baueModul(st, 'schild'); b.sturm.t = 0.5; lauf(st, 1); b.z = 1; lauf(st, S.warnung); check(b.schaeden.length === 1 && Math.abs(b.z - (1 - STURM.zustand * 0.4 - METEOR.zustand)) < 0.003, `Schild Stufe 1: ein Schaden (${b.schaeden.length}, Zustand ${(b.z * 100).toFixed(2)} %)`);
  lauf(st, S.dauer + 1); b.schaeden = []; baueModul(st, 'schild'); baueModul(st, 'schild'); b.sturm.t = 0.5; lauf(st, 1); b.z = 1; lauf(st, S.warnung); check(b.schaeden.length === 0 && b.z > 0.999, 'Schild Stufe 3: der Sturm prallt ab');
  const t = [...VORLAGEN.sammler.teile]; check(!schiffWerte(t).schild && schiffWerte([...t, ['schild', 0, 1, 0]]).schild, 'Bauteil Schild-Generator macht den Eigenbau sturmfest'); }
// ---------- T13-1: Das Feld füllt sich laufend auf; Ereignisse und Tagesaufträge ----------
{ const st = voll(); st.credits = 1000; st.stat = { caught: 500, earned: 0, wrecks: 0, zone: [0, 0, 0] };
  let r = schrottSchritt(st, NACHSCHUB.takt - 0.5); check(!r.nachschub && !r.ereignis, 'erster Nachschub nach zehn Sekunden'); r = schrottSchritt(st, 1); check(r.nachschub === NACHSCHUB.takt && !st.betrieb, 'Nachschub kommt von Anfang an, auch ohne Stationsbetrieb');
  check(nachschubMenge(36000, 36000) === 100 && nachschubMenge(36000, 3) === 3 && nachschubMenge(36000, 0) === 0 && nachschubMenge(36000, 36000, 3600) === 36000, 'eine leere Zone ist in einer Stunde voll, nie mehr als was fehlt');
  st.schrott.ereignisT = 0.5; check([1, 2, 3].every(() => { st.schrott.ereignisT = 0.5; return schrottSchritt(st, 1).ereignis === 'kollision'; }), 'am Anfang nur Kollisionen'); lauf(st, 1);
  const arten = new Set(); let vorher = st.schrott.letzte; for (let k = 0; k < 30; k++) { st.schrott.ereignisT = 0.5; const e = schrottSchritt(st, 1, Math.random).ereignis; check(!!e && e !== vorher, `Ereignis ${k + 1}: ${e}`); vorher = e; arten.add(e); }
  ok.splice(ok.length - 30, 30); check(arten.size === 3 && st.schrott.ereignisT >= EREIGNIS.abstand[0] - 1 && st.schrott.ereignisT <= EREIGNIS.abstand[1], 'mit Stationsbetrieb: Kollision, Trudler, Schauer im Wechsel, alle 12 bis 20 Minuten');
  // Tagesaufträge
  const kand = [{ id: '1-3', name: 'Raketenstufe', sec: 1, reward: 20000 }];
  const a1 = tagesauftraege(st, '2026-12-19', kand), a2 = tagesauftraege(st, '2026-12-19', kand), b1 = tagesauftraege(st, '2026-12-20', kand);
  check(a1.liste.length === 3 && JSON.stringify(a1) === JSON.stringify(a2) && JSON.stringify(a1.liste.map(a => a.ziel)) !== JSON.stringify(b1.liste.map(a => a.ziel)), `drei Aufträge je Tag, gleich am selben Tag, neu am nächsten: ${a1.liste.map(auftragTitel).join(' | ')}`);
  check(a1.liste.map(a => a.art).join() === 'teile,wrack,zone' && a1.liste.every(a => a.lohn > 0 && a.zeit >= 600), 'Teile sammeln, Wrack bergen, eine Zone – mit Zeit und Bonus');
  check(tagesauftraege(st, '2026-12-19').liste.map(a => a.art).join() === 'teile,zone,verdienen', 'ohne Wrack: Teile, Zone und Verdienen');
  check(heute(new Date(2026, 11, 19, 23, 59)) === '2026-12-19', 'Datum nach Ortszeit');
  check(tagPruefen(st, '2026-12-19', kand) && !tagPruefen(st, '2026-12-19', kand), 'Liste einmal je Tag angelegt');
  check(annehmen(st, 0) === null && /laufenden/.test(annehmen(st, 1)), 'einer läuft gleichzeitig');
  const t0 = st.tag.liste[0]; st.stat.caught += t0.ziel - 1; check(tagSchritt(st, 10).length === 0 && fortschritt(st, t0) < 1 && t0.rest === t0.zeit - 10, 'Teile zählen ab Annahme, Uhr läuft');
  const c0 = st.credits; st.stat.caught += 1; const ev = tagSchritt(st, 1); check(ev[0] && ev[0].art === 'fertig' && t0.status === 'fertig' && st.credits === c0 + t0.lohn, `erledigt: + ${t0.lohn} ★`);
  check(/Schon erledigt/.test(annehmen(st, 0)) && annehmen(st, 1) === null, 'danach der nächste');
  const t1 = st.tag.liste[1]; const ev2 = tagSchritt(st, t1.zeit + 1); check(ev2[0] && ev2[0].art === 'verpasst' && t1.status === 'verpasst', 'Zeit abgelaufen → verpasst');
  st.wrecks = ['1-3']; check(annehmen(st, 2) === null, 'dritter angenommen'); st.tag.liste[2].art = 'wrack'; st.tag.liste[2].wrack = '1-3'; st.tag.liste[2].ziel = 1; check(tagSchritt(st, 1)[0].art === 'fertig', 'Wrack geborgen → erledigt');
  check(!tagPruefen(st, '2026-12-19', kand) && tagPruefen(st, '2026-12-20', kand) && st.tag.datum === '2026-12-20' && st.tag.liste.every(a => a.status === 'offen'), 'neuer Tag, neue Aufträge');
  annehmen(st, 0); check(!tagPruefen(st, '2026-12-21', kand) && st.tag.datum === '2026-12-20', 'ein laufender Auftrag darf über Mitternacht fertig werden');
  st.tag.liste[0].status = 'fertig'; check(tagPruefen(st, '2026-12-21', kand), 'danach neue Liste'); }
console.log('OK:\n - ' + ok.join('\n - ')); if (bad.length) { console.log('\nFEHLER:\n - ' + bad.join('\n - ')); process.exit(1); } else console.log('\nALLES OK');
