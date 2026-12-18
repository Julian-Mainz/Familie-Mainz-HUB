// Teil 2, Schritt T2-1: Stationsbetrieb ohne Browser prüfen – node Astro/tests/tbetrieb.mjs
import { neuerBetrieb, schritt, bilanz, laeuft, kaufe, schalte, reichweite, BEWOHNER, BASIS, sauberBetrieb, teil2Offen, bewohnerAktiv, MODULE, baueModul, stufe, K, erzeugung, garten, bestelle, korbPreis, lagerSumme, FRACHT, BESTELLUNG, LIEFERUNG } from '../js/daten/betrieb.js';
const ok = [], bad = []; const schalte_ = st => schalte(st, 'hydro'); const check = (c, m) => (c ? ok : bad).push(m);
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
  const ev = lauf(st, FRACHT.lieferzeit + 1); check(b.flug.phase === 'angedockt' && ev.some(e => /angedockt/.test(e.text)), 'nach der Lieferzeit angedockt');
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
  check(bewohnerAktiv(st.betrieb).length === 16, '16 Bewohner'); const summe = MODULE.reduce((a, m) => a + m.preise.reduce((x, y) => x + y, 0), 0); check(summe > 1e6 && summe < 2e6, `alle Module zusammen ${summe.toLocaleString('de-DE')} ★`); }
console.log('OK:\n - ' + ok.join('\n - ')); if (bad.length) { console.log('\nFEHLER:\n - ' + bad.join('\n - ')); process.exit(1); } else console.log('\nALLES OK');
