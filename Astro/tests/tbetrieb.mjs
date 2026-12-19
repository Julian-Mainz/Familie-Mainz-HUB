// Teil 2, Schritt T2-1: Stationsbetrieb ohne Browser prüfen – node Astro/tests/tbetrieb.mjs
import { gebietWechseln, sonne, schattenInfo, GEBIET, gebietVon } from '../js/daten/gebiete.js';
import { reiseGrund, reiseStart, REISEZEIT, solarKw, solarRoh } from '../js/daten/betrieb.js';
import { METEOR, SCHAEDEN, neuerSchaden, repariere, raffinerieAbzweig, RAFF, schadenZahl, DROHNE_REP } from '../js/daten/betrieb.js';
METEOR.erstNach = 1e9; METEOR.min = METEOR.max = 1e9;   // Einschläge nur, wo der Test sie will
import { schrottSchritt, nachschubMenge, NACHSCHUB, EREIGNIS, tagesauftraege, tagPruefen, annehmen, tagSchritt, fortschritt, auftragTitel, heute } from '../js/daten/schrott.js';
import { sturmPhase, sturmAktiv, STURM, lieferzeit } from '../js/daten/betrieb.js';
import { schiffWerte, VORLAGEN } from '../js/daten/bauteile.js';
import { VERBRAUCHER, stationsStrahlung, STRAHLUNG, SCHILD_SCHUTZ } from '../js/daten/betrieb.js';
import { gebietGeschafft, strahlung, leeresGebiet, staub, GEBIETE } from '../js/daten/gebiete.js';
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
  check(bewohnerAktiv(st.betrieb).length === 16, '16 Bewohner'); const summe = MODULE.reduce((a, m) => a + m.preise.reduce((x, y) => x + y, 0), 0); check(summe > 2e7 && summe < 3e7, `alle Module zusammen ${summe.toLocaleString('de-DE')} ★`); }
// T2-4: Reise und Polarbahn
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); const b = st.betrieb; st.credits = 1e7; Object.assign(st, { gebiet: 'orbit1', unlocked: 8, sec: Array.from({ length: 8 }, (_, i) => ({ a: '', done: 100 + i, cur: 0 })), found: [0, 1], wrecks: ['0-1'], wreckOpen: [], wreckRep: [], funde: [], droneTarget: 3 });
  check(/Antrieb Stufe 1/.test(reiseGrund(st, 'polar', {})), 'ohne Antrieb keine Reise'); baueModul(st, 'antrieb');
  check(/Erst Polarbahn ganz säubern/.test(reiseGrund(st, 'geo', {})), 'GEO-Friedhof erst nach der Polarbahn'); check(GEBIETE.every(g => g.offen), 'alle fünf Gebiete sind offen'); check(/schon hier/.test(reiseGrund(st, 'orbit1', {})), 'Ziel = hier wird abgelehnt');
  check(/in der Station/.test(reiseGrund(st, 'polar', { draussen: true })) && /Schiff/.test(reiseGrund(st, 'polar', { schiffDraussen: true })), 'nur aus der Station, Schiff im Hangar');
  b.t = 5; check(/Treibstoff/.test(reiseGrund(st, 'polar', {})), 'zu wenig Treibstoff'); b.t = 20;
  check(reiseStart(st, 'polar', {}) === null && b.t === 12 && b.reise.t === REISEZEIT, 'Reise startet, kostet 8 t');
  check(/Reise/.test(bestelle(st, { nahrung: 1 })), 'kein Frachter während der Reise');
  let ev = lauf(st, REISEZEIT - 1); check(!ev.some(e => e.art === 'ankunft') && ev.some(e => /Triebwerke/.test(e.text)) && ev.some(e => /Halbe Strecke/.test(e.text)), 'Meldungen unterwegs');
  ev = lauf(st, 2); check(ev.some(e => e.art === 'ankunft' && e.ziel === 'polar'), 'nach 3 Minuten Ankunft');
  gebietWechseln(st, 'polar'); check(st.gebiet === 'polar' && st.sec.length === 5 && st.unlocked === 1 && st.found.length === 0 && st.droneTarget === -1 && st.gebiete.orbit1.sec[3].done === 103 && st.gebiete.orbit1.found.length === 2, 'Polarbahn frisch, Orbit 1 eingepackt');
  st.sec[0].done = 777; b.reise = null; check(reiseStart(st, 'orbit1', {}) === null, 'Rückreise möglich'); gebietWechseln(st, 'orbit1');
  check(st.gebiet === 'orbit1' && st.sec.length === 8 && st.sec[3].done === 103 && st.unlocked === 8 && st.wrecks[0] === '0-1' && st.gebiete.polar.sec[0].done === 777 && !st.gebiete.orbit1, 'zurück in Orbit 1: alles wie vorher, Polarbahn eingepackt');
  const s2 = sauberBetrieb(JSON.parse(JSON.stringify(Object.assign(b, { reise: { ziel: 'polar', t: 42, von: 'orbit1' } })))); check(s2.reise.t === 42 && s2.reise.ziel === 'polar', 'Reise wird mit Restzeit gespeichert'); b.reise = null; }
// Schattenphasen der Polarbahn
{ const st = voll(); st.up = { drones: 5 }; schritt(st, 0.1); st.gebiet = 'polar'; const b = st.betrieb;
  check(sonne(st, 10) === 1 && sonne(st, 400) === 0 && sonne(st, 590) > 0 && sonne(st, 590) < 1, 'Polarbahn: 6 min Sonne, 4 min Erdschatten');
  b.uhr = 400; check(solarKw(b, st) === 0 && erzeugung(st) === 0, 'im Erdschatten kein Solarstrom'); b.uhr = 100; check(solarKw(b, st) === solarRoh(b), 'in der Sonne voller Solarstrom');
  const si = schattenInfo(st, 100); check(!si.schatten && si.rest === 260, 'Anzeige: Schatten in 4:20');
  st.gebiet = 'orbit1'; check(sonne(st, 400) === 1 && schattenInfo(st, 400) === null, 'in Orbit 1 kein Erdschatten'); }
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
  b.raff.roh = 5000; b.raff.produkt = 'filter'; BESTELLUNG.forEach(x => { b.lager[x.id] = 0; }); b.filter = 1; const ev4 = lauf(st, 95); check(b.lager.filter === 1 && b.raff.roh === 4500 && ev4.some(e => /Raffinerie: Kiste Filtersatz/.test(e.text)), 'nach 90 s eine Kiste Filter im Frachtlager');
  b.raff.an = false; check(raffinerieAbzweig(st, 1000) === 1000, 'Raffinerie aus: volle Auszahlung');
  const sb = sauberBetrieb(JSON.parse(JSON.stringify(Object.assign(b, { schaeden: [{ teil: 'solar', i: 1, s: 2, rep: 0.4, id: 'x' }, { teil: 'quatsch' }] })))); check(sb.schaeden.length === 1 && sb.schaeden[0].rep === 0.4 && sb.raff.an === false && sb.raff.roh === 4500, 'Schäden und Raffinerie im Spielstand'); }
// ---------- T2-6: GEO-Friedhof, Strahlung, Strahlungsschild ----------
{ const st = voll(); lauf(st, 1); const b = st.betrieb; b.metT = 1e9; b.mod = { antrieb: 2 }; b.t = 25; st.credits = 5e7;
  check(GEBIET.geo.offen && GEBIET.geo.sektoren.length === 5 && GEBIET.geo.faktor === 4 && GEBIET.geo.strahlung === 1, 'GEO-Friedhof offen: 5 Sektoren, Schrott × 4, Strahlung');
  const abst = GEBIET.geo.sektoren.map(d => d.dist), pol = GEBIET.polar.sektoren.map(d => d.dist); check(abst[4] - abst[0] > (pol[4] - pol[0]) * 1.5, `sehr weite Abstände (${abst.join(', ')} m)`);
  check(GEBIET.geo.riesen(0) === 1 && GEBIET.geo.riesen(4) === 3 && !GEBIET.polar.riesen, 'Funksatelliten je Sektor 1 bis 3, nur im GEO-Friedhof');
  check(!gebietGeschafft(st, 'polar') && /Erst Polarbahn ganz säubern/.test(reiseGrund(st, 'geo', {})), 'GEO erst, wenn die Polarbahn sauber ist');
  st.gebiete = { polar: leeresGebiet(5) }; st.gebiete.polar.sec.forEach((x, i) => { x.done = Math.round(GEBIET.polar.sektoren[i].parts / GEBIET.polar.sektoren[i].per); }); check(gebietGeschafft(st, 'polar') && reiseGrund(st, 'geo', {}) === null, 'Polarbahn ganz sauber (eingepackt) → GEO frei');
  delete st.gebiete; st.gebieteSauber = ['polar']; check(gebietGeschafft(st, 'polar'), 'auch über die Liste der sauberen Gebiete');
  b.mod.antrieb = 1; check(/Antrieb Stufe 2/.test(reiseGrund(st, 'geo', {})), 'Antrieb Stufe 2 nötig'); b.mod.antrieb = 2;
  b.z = 1; check(reiseStart(st, 'geo', {}) === null && b.t === 11, 'Reise in den GEO-Friedhof: 14 t Treibstoff');
  const evR = lauf(st, REISEZEIT - 1); check(b.z < 0.945 && b.z > 0.93 && evR.some(e => /Strahlungsgürtel/.test(e.funk || '')), `Strahlung beim Hinflug kostet Zustand (${(b.z * 100).toFixed(1)} %)`);
  lauf(st, 2); b.reise = null; gebietWechseln(st, 'geo'); check(st.gebiet === 'geo' && st.sec.length === 5 && st.wreckStuecke && typeof st.wreckStuecke === 'object' && strahlung(st) === 1, 'Ankunft: GEO-Friedhof frisch angelegt');
  check(stationsStrahlung(st) === 1, 'ohne Schild trifft die Strahlung die Station voll');
  const g0 = garten(st); b.z = 1; const evS = lauf(st, 900); const zOhne = 1 - b.z; check(evS.filter(e => /Strahlung trifft die Station/.test(e.text)).length === 1, 'Meldung „Strahlung trifft die Station“ einmal');
  check(Math.abs(zOhne - 0.03) < 0.002, `ohne Schild altert die Station dreimal so schnell (${(zOhne * 100).toFixed(2)} % in 15 min)`);
  check(Math.abs(g0 - BASIS.garten * (1 - STRAHLUNG.garten)) < 1e-9, 'der kleine Garten wächst nur halb');
  const allgOhne = BEWOHNER.slice(0, 8).reduce((a, x) => a + b.bew[x.id].z, 0);
  baueModul(st, 'schild'); check(stufe(b, 'schild') === 1 && Math.abs(stationsStrahlung(st) - 0.4) < 1e-9, 'Schild Stufe 1: 60 % Schutz');
  baueModul(st, 'schild'); baueModul(st, 'schild'); check(stationsStrahlung(st) === 0 && SCHILD_SCHUTZ[3] === 1, 'Schild Stufe 3 hält alles ab');
  b.z = 1; lauf(st, 900); check(Math.abs((1 - b.z) - 0.01) < 0.002, `mit Schild normale Alterung (${((1 - b.z) * 100).toFixed(2)} %)`);
  const allgMit = BEWOHNER.slice(0, 8).reduce((a, x) => a + b.bew[x.id].z, 0); check(allgMit > allgOhne, 'Bewohner mit Schild zufriedener');
  st.gebiete = st.gebiete || {}; b.mod.antrieb = 2; b.t = 25; check(reiseStart(st, 'polar', {}) === null, 'Rückreise in die Polarbahn möglich'); b.reise = null; gebietWechseln(st, 'polar'); check(stationsStrahlung(st) === 0 && strahlung(st) === 0, 'in der Polarbahn keine Strahlung');
  const sb = sauberBetrieb(JSON.parse(JSON.stringify(b))); check(sb.mod.schild === 3, 'Schild im Spielstand'); }
// ---------- T2-7: Lagrange-Punkt L1, Sonnenstürme, Lieferungen weit draußen ----------
{ const st = voll(); lauf(st, 1); const b = st.betrieb; b.metT = 1e9; b.mod = { antrieb: 3 }; b.t = 25; st.credits = 5e7; st.gebieteSauber = ['polar'];
  const g = GEBIET.l1; check(g.offen && g.sektoren.length === 5 && g.faktor === 7 && g.stuerme && g.liefer.zeit === 3, 'L1 offen: 5 Sektoren, Schrott × 7, Stürme, Lieferung × 3');
  check(/Erst GEO-Friedhof ganz säubern/.test(reiseGrund(st, 'l1', {})), 'L1 erst nach dem GEO-Friedhof'); st.gebieteSauber.push('geo');
  b.mod.antrieb = 2; check(/Antrieb Stufe 3/.test(reiseGrund(st, 'l1', {})), 'Antrieb Stufe 3 nötig'); b.mod.antrieb = 3;
  check(reiseStart(st, 'l1', {}) === null && b.t === 5, 'Reise nach L1: 20 t Treibstoff'); const zR = b.z; lauf(st, REISEZEIT + 1); check(!b.sturm, 'unterwegs kein Sturm'); b.reise = null; gebietWechseln(st, 'l1'); b.t = 25;
  check(st.gebiet === 'l1' && sturmPhase(st) === 'ruhe', 'Ankunft in L1, noch Ruhe');
  const korb = { nahrung: 1 }; check(lieferzeit(st) === FRACHT.lieferzeit * 3 && korbPreis(korb, st) === Math.round(FRACHT.flug * 2.5) + BESTELLUNG.find(x => x.id === 'nahrung').preis, `Frachter: dreimal so lange, Flug 2,5-mal so teuer (${korbPreis(korb, st)} ★)`);
  let ev = lauf(st, g.stuerme.erstNach + 0.5); check(sturmPhase(st) === 'warnung' && ev.some(e => e.sturm === 'warnung' && /in einer Minute/.test(e.text) && e.funk), 'nach 4 Minuten: Warnung eine Minute vorher');
  b.schaeden = []; b.z = 1; ev = lauf(st, g.stuerme.warnung); check(sturmAktiv(st) && ev.some(e => e.sturm === 'sturm'), 'dann der Sturm');
  check(b.schaeden.length === STURM.schaeden && b.z < 0.951, `ohne Schild: ${b.schaeden.length} Schäden, Zustand ${(b.z * 100).toFixed(1)} %`);
  st.credits = 5e7; check(bestelle(st, korb) === null && b.flug.t === lieferzeit(st), 'Bestellung aufgegeben'); const t0 = b.flug.t; ev = lauf(st, 20); check(b.flug.t === t0 && ev.some(e => /wartet den Sonnensturm ab/.test(e.text)), 'Frachter wartet den Sturm ab');
  ev = lauf(st, g.stuerme.dauer); check(sturmPhase(st) === 'ruhe' && ev.some(e => e.sturm === 'ende') && b.sturm.t >= g.stuerme.abstand[0] - 30 && b.flug.t < t0, 'Sturm vorbei, nächster in 8 bis 14 Minuten, Frachter fliegt weiter');
  b.flug = null; b.schaeden = []; baueModul(st, 'schild'); b.sturm.t = 0.5; lauf(st, 1); b.z = 1; lauf(st, g.stuerme.warnung); check(b.schaeden.length === 1 && Math.abs(b.z - (1 - STURM.zustand * 0.4 - METEOR.zustand)) < 0.003, `Schild Stufe 1: ein Schaden (${b.schaeden.length}, Zustand ${(b.z * 100).toFixed(2)} %)`);
  lauf(st, g.stuerme.dauer + 1); b.schaeden = []; baueModul(st, 'schild'); baueModul(st, 'schild'); b.sturm.t = 0.5; lauf(st, 1); b.z = 1; lauf(st, g.stuerme.warnung); check(b.schaeden.length === 0 && b.z > 0.999, 'Schild Stufe 3: der Sturm prallt ab');
  b.mod.antrieb = 3; b.t = 25; b.sturm = { phase: 'ruhe', t: 100 }; check(reiseStart(st, 'orbit1', {}) === null, 'Rückreise'); b.reise = null; gebietWechseln(st, 'orbit1'); lauf(st, 1); check(!b.sturm && sturmPhase(st) === 'ruhe' && lieferzeit(st) === FRACHT.lieferzeit, 'in Orbit 1 keine Stürme, normale Lieferzeit');
  const t = [...VORLAGEN.sammler.teile]; check(!schiffWerte(t).schild && schiffWerte([...t, ['schild', 0, 1, 0]]).schild, 'Bauteil Schild-Generator macht den Eigenbau sturmfest'); }
// ---------- T2-8: Mondorbit, Mondstaub ----------
{ const st = voll(); lauf(st, 1); const b = st.betrieb; b.metT = 1e9; b.mod = { antrieb: 4 }; b.t = 40; st.credits = 5e7; st.gebieteSauber = ['polar', 'geo'];
  const g = GEBIET.mond; check(g.offen && g.sektoren.length === 5 && g.faktor === 12 && g.staub === 1 && g.strahlung === 0.5 && !g.stuerme, 'Mondorbit offen: 5 Sektoren, Schrott × 12, Mondstaub, etwas Strahlung, keine Stürme');
  check(g.brocken(0) === 2 && g.brocken(4) === 4 && g.namen.gold === 'Helium-3-Behälter', 'Mondbrocken je Sektor 2 bis 4, Helium-3-Behälter');
  check(/Erst L1 ganz säubern/.test(reiseGrund(st, 'mond', {})), 'Mondorbit erst nach L1'); st.gebieteSauber.push('l1');
  b.mod.antrieb = 3; check(/Antrieb Stufe 4/.test(reiseGrund(st, 'mond', {})), 'Antrieb Stufe 4 nötig'); b.mod.antrieb = 4;
  check(/Tank fasst nur 20 t, die Reise braucht 26 t – Lagermodul/.test(reiseGrund(st, 'mond', {})), 'Tank zu klein: Lagermodul nötig'); b.mod.lager = 2; b.t = 30;
  b.filter = 1; lauf(st, 600); const ohne = 1 - b.filter;
  b.t = 30; check(reiseStart(st, 'mond', {}) === null && b.t === 30 - g.reise, `Reise zum Mond: ${g.reise} t Treibstoff`); lauf(st, REISEZEIT + 1); b.reise = null; gebietWechseln(st, 'mond');
  check(st.gebiet === 'mond' && staub(st) === 1 && lieferzeit(st) === FRACHT.lieferzeit * 2, 'Ankunft am Mond, Lieferzeit doppelt');
  b.filter = 1; lauf(st, 600); const mit = 1 - b.filter; check(Math.abs(mit / ohne - 2) < 0.05, `Mondstaub: Filter verschleißen doppelt (${(ohne * 100).toFixed(2)} % → ${(mit * 100).toFixed(2)} % in 10 min)`);
  b.t = 30; check(reiseStart(st, 'l1', {}) === null, 'Rückreise nach L1 möglich'); }
// ---------- T2-9: Der Schrott kommt wieder ----------
{ const st = voll(); st.credits = 1000; st.stat = { caught: 500, earned: 0, wrecks: 0 }; st.unlocked = 3;
  check(Object.keys(schrottSchritt(st, 1)).length === 0 && !st.schrott, 'in Teil 1 kommt kein Schrott zurück'); st.finished = true; lauf(st, 1);
  let r = schrottSchritt(st, NACHSCHUB.erstNach - 1); check(!r.nachschub && !r.ereignis, 'erst nach 5 Minuten'); r = schrottSchritt(st, 2); check(r.nachschub && !r.ereignis, 'Nachschub nach 5 Minuten, dann alle 10');
  r = schrottSchritt(st, NACHSCHUB.takt); check(r.nachschub, 'nächster Nachschub nach 10 Minuten');
  check(nachschubMenge(10000, 10000) === 40 && nachschubMenge(10000, 3) === 3 && nachschubMenge(10000, 0) === 0 && nachschubMenge(100, 50) === 1, 'je Takt 0,4 % eines Sektors, höchstens was fehlt');
  st.schrott.ereignisT = 0.5; const arten = new Set(); let vorher = ''; for (let k = 0; k < 30; k++) { st.schrott.ereignisT = 0.5; const e = schrottSchritt(st, 1, Math.random).ereignis; check(!!e && e !== vorher, `Ereignis ${k + 1}: ${e}`); vorher = e; arten.add(e); }
  ok.splice(ok.length - 30, 30); check(arten.size === 3 && st.schrott.ereignisT >= EREIGNIS.abstand[0] - 1 && st.schrott.ereignisT <= EREIGNIS.abstand[1], 'Ereignisse: Kollision, Trudler, Schauer im Wechsel, alle 12 bis 20 Minuten');
  st.betrieb.reise = { ziel: 'polar', t: 100 }; check(Object.keys(schrottSchritt(st, 5000)).length === 0, 'während der Reise passiert nichts'); st.betrieb.reise = null;
  // Tagesaufträge
  const kand = [{ id: '1-3', name: 'Raketenstufe', sec: 1, reward: 20000 }], fehl = [{ sek: 0, fehlen: 40, count: 2000 }];
  const a1 = tagesauftraege(st, '2026-12-19', kand, fehl), a2 = tagesauftraege(st, '2026-12-19', kand, fehl), b1 = tagesauftraege(st, '2026-12-20', kand, fehl);
  check(a1.liste.length === 3 && JSON.stringify(a1) === JSON.stringify(a2) && JSON.stringify(a1.liste.map(a => a.ziel)) !== JSON.stringify(b1.liste.map(a => a.ziel)), `drei Aufträge je Tag, gleich am selben Tag, neu am nächsten: ${a1.liste.map(auftragTitel).join(' | ')}`);
  check(a1.liste.map(a => a.art).join() === 'teile,wrack,sauber' && a1.liste.every(a => a.lohn > 0 && a.zeit >= 600), 'Teile sammeln, Wrack bergen, Sektor säubern – mit Zeit und Bonus');
  check(tagesauftraege(st, '2026-12-19').liste.map(a => a.art).join() === 'teile,verdienen', 'ohne Wrack und fast sauberen Sektor: Teile und Verdienen');
  check(heute(new Date(2026, 11, 19, 23, 59)) === '2026-12-19', 'Datum nach Ortszeit');
  check(tagPruefen(st, '2026-12-19', kand, fehl) && !tagPruefen(st, '2026-12-19', kand, fehl), 'Liste einmal je Tag angelegt');
  check(annehmen(st, 0) === null && /laufenden/.test(annehmen(st, 1)), 'einer läuft gleichzeitig');
  const t0 = st.tag.liste[0]; st.stat.caught += t0.ziel - 1; check(tagSchritt(st, 10).length === 0 && fortschritt(st, t0) < 1 && t0.rest === t0.zeit - 10, 'Teile zählen ab Annahme, Uhr läuft');
  const c0 = st.credits; st.stat.caught += 1; const ev = tagSchritt(st, 1); check(ev[0] && ev[0].art === 'fertig' && t0.status === 'fertig' && st.credits === c0 + t0.lohn, `erledigt: + ${t0.lohn} ★`);
  check(/Schon erledigt/.test(annehmen(st, 0)) && annehmen(st, 1) === null, 'danach der nächste');
  const t1 = st.tag.liste[1]; const ev2 = tagSchritt(st, t1.zeit + 1); check(ev2[0] && ev2[0].art === 'verpasst' && t1.status === 'verpasst', 'Zeit abgelaufen → verpasst');
  st.wrecks = ['1-3']; check(annehmen(st, 2) === null, 'dritter angenommen'); st.tag.liste[2].art = 'wrack'; st.tag.liste[2].wrack = '1-3'; st.tag.liste[2].ziel = 1; check(tagSchritt(st, 1)[0].art === 'fertig', 'Wrack geborgen → erledigt');
  check(!tagPruefen(st, '2026-12-19', kand, fehl) && tagPruefen(st, '2026-12-20', kand, fehl) && st.tag.datum === '2026-12-20' && st.tag.liste.every(a => a.status === 'offen'), 'neuer Tag, neue Aufträge');
  annehmen(st, 0); check(!tagPruefen(st, '2026-12-21', kand, fehl) && st.tag.datum === '2026-12-20', 'ein laufender Auftrag darf über Mitternacht fertig werden');
  st.tag.liste[0].status = 'fertig'; check(tagPruefen(st, '2026-12-21', kand, fehl), 'danach neue Liste');
  st.gebiet = 'polar'; check(/^Nur in /.test(annehmen(st, 0) || ''), 'Aufträge gehören zum Gebiet'); check(tagPruefen(st, '2026-12-21', kand, fehl) && st.tag.gebiet === 'polar', 'im neuen Gebiet neue Liste'); }
console.log('OK:\n - ' + ok.join('\n - ')); if (bad.length) { console.log('\nFEHLER:\n - ' + bad.join('\n - ')); process.exit(1); } else console.log('\nALLES OK');
