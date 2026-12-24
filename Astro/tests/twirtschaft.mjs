// Wirtschaft (Fahrplan Schritt 6, seit T13-1 mit dem Schrottfeld am Mond): passen Einnahmen und Preise zusammen?
// Läuft ohne Browser: node Astro/tests/twirtschaft.mjs        (md = Tabelle für konzept/WIRTSCHAFT.md ausgeben)
import { durchrechnen, SPIELPLAN, SCHIFF_PREIS, TANK_PREIS, PREIS, notrufGebuehr, schleppGebuehr, tankKosten, stromKosten, teilwertIn, bergbau, barrenTour, schiffBergbau, schuerfRate } from '../js/wirtschaft.js';
import { readFileSync } from 'fs';
import { LASER, GESTEIN, neueAder, schritt, besteLeistung, ausbeute, aufteilen } from '../js/daten/bohrlaser.js';
import { SECTORS, UP, MISSIONS } from '../js/data.js';
import { ERZE, rohpreis } from '../js/daten/erz.js';
import { ANKAUF, ankaufPreis, ankaufWert, waren } from '../js/daten/ankauf.js';
import { OEFEN, OFEN_KISTEN, schmelzeSauber, auftragStarten, freierOfen, ofenStand, abholbereit, abholen, schmelzDauer } from '../js/daten/schmelze.js';
import { NACHSCHUB, DROHNEN, drohnenRate, drohnenEinsatz, drohnenVerdienst, drohnenEinteilen, drohnenFrei, drohneDazu, drohnenZone, vonHand, buche, buchSumme, sauberBuch, BUCH_TAGE } from '../js/daten/schrott.js';
import { schiffWerte, pruefeBau, umbauKosten, VORLAGEN } from '../js/daten/bauteile.js';

const fehler = [], check = (ok, text) => { if (!ok) fehler.push(text); else console.log('OK:', text); };
const f = n => Math.round(n).toLocaleString('de-DE'), r = durchrechnen(), Z = r.stunden, h = m => (m / 60).toFixed(1).replace('.', ',') + ' h';

// 1 Nach innen wird es wertvoller, aber keine Zone ist sinnlos
const wert = SECTORS.map(s => s.parts * teilwertIn(s)); check(wert[1] > wert[0] * 1.3 && wert[2] > wert[1] * 1.5, `Volle Zonen sind wert: ${wert.map(f).join(' / ')} ★ (ohne Recycler)`);
// 2 Zu Fuß geht es am Rand los, der Kern kommt später dazu
const erste = Z[0].zonen; check(erste[0] >= 10 && Z.slice(0, 2).some(z => z.zonen[2] > 0), `erste Stunde: ${erste.join(' / ')} Minuten in Rand / Mitte / Kern`);
// 3 Es gibt früh und regelmäßig etwas zu kaufen
check(r.wann('up bag 1') <= 5 && r.wann('up vac 1') <= 8 && r.wann('up drones 1') <= 20, `Rucksack nach ${r.wann('up bag 1')}, Saugi nach ${r.wann('up vac 1')}, erste Drohne nach ${r.wann('up drones 1')} Minuten`);
{ let laengste = 0, vor = 0; for (const [, m] of r.kaeufe.filter(k => k[1] <= 180)) { laengste = Math.max(laengste, m - vor); vor = m; } check(laengste <= 30, `in den ersten drei Stunden nie länger als ${laengste} Minuten ohne Kauf`); }
// 4 Schiffe kommen in der richtigen Reihenfolge und nicht zu schnell
const s = ['k1', 'b1', 'mf40', 'l3', 's8'].map(id => r.wann('schiff ' + id)); check(s.every(Boolean) && s.every((m, i) => i === 0 || m > s[i - 1]) && s[0] >= 60 && s[0] <= 180 && s[4] >= 240 && s[4] <= 600, `Schiffe: ${['K1', 'B1', 'MF-40', 'Libelle', 'Skorpion'].map((n, i) => n + ' nach ' + h(s[i])).join(', ')}`);
// 5 Alles ist bezahlbar, aber nicht an einem Nachmittag. Seit T13-4 (Aufträge für Barren) knapp sieben statt gut sieben Stunden, deshalb 400 statt 420 Minuten
check(!r.offen.length && r.fertig >= 400 && r.fertig <= 1200, `Einkaufsliste (${SPIELPLAN.length} Punkte) fertig nach ${h(r.fertig)}`);
check(r.missionen.length === MISSIONS.length, `alle ${MISSIONS.length} Aufträge geschafft, die letzte Million Teile nach ${h((r.missionen.find(m => m[0] === 't1m') || [])[1])}`);
// 6 Strom und Treibstoff spürbar, aber klein; Drohnen helfen mit, ersetzen den Spieler aber nicht
{ const a = r.sum.laufend / (r.sum.teile + r.sum.wracks), d = r.sum.drohnen / (r.sum.teile + r.sum.wracks + r.sum.drohnen); check(a >= 0.002 && a <= 0.08, `Strom und Treibstoff ${(a * 100).toFixed(1)} % der Einnahmen`); check(d >= 0.02 && d <= 0.3, `Drohnen bringen ${(d * 100).toFixed(0)} % der Einnahmen`); }
// 7 Nachschub trägt: auch nach Stunden bleibt etwas zu holen; volle Drohnen lassen dem Spieler den größeren Teil
{ const letzte = Z[Z.length - 1], vorletzte = Z[Z.length - 3], ein = z => z.teile + z.wracks; check(ein(letzte) > ein(vorletzte) * 0.7, `Einnahmen bleiben stabil: ${f(ein(vorletzte))} → ${f(ein(letzte))} ★ je Stunde`); }
{ const st = { up: { drones: 30, dcap: 5, dspd: 5 }, droneTarget: 0 }; check(SECTORS.every((z, i) => { st.droneTarget = i; const v = drohnenRate(st, i) / (z.parts / NACHSCHUB.dauer); return v > 0.2 && v <= DROHNEN.anteil && v < 0.5; }), `Drohnen nehmen höchstens ${DROHNEN.anteil * 100} % des Nachschubs einer Zone`); }
// 7b Drohnen einteilen (T13-2)
{ const st = { up: { drones: 10, dcap: 1, dspd: 0, rec: 0 }, droneTarget: -1, droneZonen: null }, alles = z => z.reduce((a, b) => a + b, 0), geld = (s, z) => z.reduce((a, n, i) => a + drohnenVerdienst(s, i, n), 0);
  check(drohnenEinsatz(st).join() === '10,0,0' && !vonHand(st), 'Ohne Antrieb bleiben alle Sammler am Rand');
  st.up.dspd = 3; const auto = drohnenEinsatz(st); let best = 0; for (let a = 0; a <= 10; a++) for (let b = 0; a + b <= 10; b++) best = Math.max(best, geld(st, [a, b, 10 - a - b]));
  check(alles(auto) === 10 && auto[2] > auto[0] && geld(st, auto) >= best * 0.9999, `Hank verteilt bestmöglich: ${auto.join(' / ')}`);
  check(drohnenEinteilen(st, 0, 1) === false && drohnenEinteilen(st, 2, -1) && drohnenFrei(st) === 1 && vonHand(st) && drohnenEinteilen(st, 0, 1) && drohnenEinsatz(st)[0] === auto[0] + 1 && drohnenFrei(st) === 0, 'Von Hand: − holt eine Drohne in die Bucht, + teilt sie neu ein, mehr als da sind geht nicht');
  check(drohnenEinteilen(st, 1, 'alle') && drohnenEinsatz(st).join() === '0,10,0' && drohnenZone(st) === 1, 'Alle in eine Zone');
  st.up.drones = 11; drohneDazu(st); check(alles(drohnenEinsatz(st)) === 11 && drohnenEinsatz(st)[1] === 10, 'Eine neue Drohne wird gleich eingeteilt');
  st.up.dspd = 0; check(drohnenEinsatz(st)[1] === 0 && !drohnenEinteilen(st, 2, 'alle'), 'Zonen außer Reichweite bekommen keine Drohnen'); st.up.dspd = 3;
  st.droneZonen = [99, -5, 'x']; check(drohnenEinsatz(st).join() === '11,0,0', 'Kaputte Einteilung wird begrenzt'); drohnenEinteilen(st, 'auto'); check(!vonHand(st) && alles(drohnenEinsatz(st)) === 11, 'Zurück zu Hank');
  check(drohnenEinsatz({ up: st.up, droneTarget: 1 }).join() === '0,11,0', 'Gewählte Zone aus 1.67 bleibt'); }
// 7c Preise der Drohnen: jede Stufe hat sich in ein paar Stunden bezahlt, voll ausgebaut verdienen sie deutlich weniger als der Spieler
{ const verdient = up => { const s = { up, droneTarget: -1 }; return drohnenEinsatz(s).reduce((a, n, i) => a + drohnenVerdienst(s, i, n), 0); }, erste = UP.drones.costs[0] / verdient({ drones: 1, dcap: 0, dspd: 0, rec: 0 }), voll = verdient({ drones: 30, dcap: 5, dspd: 5, rec: 5 }), kosten = ['drones', 'dcap', 'dspd'].reduce((a, id) => a + UP[id].costs.reduce((x, y) => x + y, 0), 0);
  check(erste <= 2 && kosten / voll <= 3, `Erste Drohne nach ${erste.toFixed(1)} h bezahlt, alle zusammen (${f(kosten)} ★) nach ${(kosten / voll).toFixed(1)} h`);
  const ich = Z.slice(-1)[0]; check(voll < (ich.teile + ich.wracks) * 0.4, `30 volle Sammler: höchstens ${f(voll)} ★ je Stunde, selbst mit gutem Schiff ${f(ich.teile + ich.wracks)} ★`); }
// 7d Drohnenbuch
{ const st = {}; for (let i = 1; i <= 9; i++) buche(st, i % 3, 100, 10, i === 9, `2026-12-0${i}`); buche(st, 'greifer', 50, 0, false, '2026-12-09'); buche(st, 'schuerf', 7, 0, false, '2026-12-09'); const b = st.drohnenBuch;
  check(b.tage.length === BUCH_TAGE && b.tage[0].d === '2026-12-09' && buchSumme(b.tage[0]) === 157 && b.tage[0].weg === 100 && buchSumme(b.ges) === 957 && b.ges.n === 90 && b.seit === '2026-12-01', 'Drohnenbuch: sieben Tage, je Zone, Greifer, Schürfdrohnen und Verdienst ohne Spiel');
  const k = sauberBuch({ ges: { z: ['x', -3, 5] }, tage: [null, { d: 5 }, { d: '2026-12-01', z: [1] }] }); check(k.ges.z.join() === '0,0,5' && k.tage.length === 1 && k.tage[0].z.join() === '1,0,0' && buchSumme(sauberBuch(null).ges) === 0, 'Kaputtes Drohnenbuch wird repariert'); }
// 8 Gebühren wie beschrieben
check(notrufGebuehr(0) === 0 && notrufGebuehr(100) === 25 && notrufGebuehr(100000) === 3000 && notrufGebuehr(1e9) === 8000, 'Notruf: 3 %, mindestens 25, höchstens 8.000 ★, nie mehr als das Guthaben');
check(schleppGebuehr('k1') === SCHIFF_PREIS.k1 / 100 && tankKosten('mf40', 1, 1.5) === TANK_PREIS.mf40 * 1.5 && stromKosten(100) === 15, 'Abschleppen 1 %, Tank je Ausbau, Strom 0,15 ★ je Energie');
check(UP.drones.vals.length === 31 && UP.drones.costs.length === 30, 'Höchstens 30 Drohnen');
// 8b Bergbau (T13-3): zu Fuß schon früh lohnend, weiter draußen mehr, ersetzt den Schrott aber nicht; roh unter dem halben Barrenpreis
{ const frueh = [0, 1, 2].map(z => bergbau({ up: { bohr: 1, jet: 3, akku: 1, gate: 1, scan: 1 } }, z).rate * 3600), spaet = bergbau({ up: { bohr: 3, jet: 5, akku: 4, gate: 1, scan: 3 } }, 2).rate * 3600, ein = Z[4].teile + Z[4].wracks;
  check(frueh[0] > UP.bohr.costs[0] * 3 && frueh[1] > frueh[0] * 1.2 && frueh[2] > frueh[1] * 1.1 && spaet > frueh[2] * 1.5 && spaet < ein, `Bergbau zu Fuß: ${frueh.map(f).join(' / ')} ★ je Stunde (vorn / mitte / außen), voll ausgerüstet ${f(spaet)} ★`);
  check(ERZE.every(e => rohpreis(e.id) < e.barren / 2) && UP.schuerf.costs[0] / (schuerfRate() * 3600) < 3, `Rohes Erz unter dem halben Barrenpreis, eine Schürfdrohne bringt ${f(schuerfRate() * 3600)} ★ je Stunde`); }
// 8c Barren (T13-4): Einschmelzen lohnt sich deutlich, jede Ware hat einen Käufer, Schrott mit Schiff bleibt vorn, bis es den Meißel gibt
{ const up = { bohr: 2, jet: 3, akku: 2, gate: 1, scan: 2 }, roh = [0, 1, 2].map(z => bergbau({ up }, z).rate * 3600), barren = [0, 1, 2].map(z => barrenTour({ up, schiffe: ['b1'] }, z).rate * 3600), ein = Z[4].teile + Z[4].wracks;
  check(barren.every((b, i) => b > roh[i] * 1.5 && b < ein), `Mit Raffinerie: ${barren.map(f).join(' / ')} ★ je Stunde statt ${roh.map(f).join(' / ')} ★ roh`);
  check(ERZE.every(e => ankaufPreis('biber', e.id) || ankaufPreis('raffinerie', e.id)) && ERZE.every(e => Object.keys(ANKAUF).every(o => !ankaufPreis(o, e.id) || ankaufPreis(o, e.id) > rohpreis(e.id) * 1.5)) && waren('biber').join() === 'eisen,kupfer,titan' && !ankaufPreis('biber', 'eisen', 'erz') && !ankaufPreis('gibtsnicht', 'eisen') && ankaufWert('biber', 'barren', { eisen: 150, platin: 500 }) === 6000, 'Jeder Barren hat einen Käufer und bringt viel mehr als rohes Erz'); }
// 8d Schmelzaufträge: laufen nach der Uhr, volle Öfen, Lager, kaputte Spielstände
{ const S = schmelzeSauber(null), t = 1e12, a = auftragStarten(S, 'eisen', 1000, t), viel = auftragStarten(S, 'titan', 1e6, t); auftragStarten(S, 'platin', 100, t); const voll = auftragStarten(S, 'kupfer', 100, t), d = schmelzDauer(1000) * 1000;
  check(a.ofen === 0 && a.n === 1000 && viel.n === OFEN_KISTEN * 100 && voll === null && d === 170000 && !ofenStand(S.oefen[0], t + d - 1000).fertig && ofenStand(S.oefen[0], t + d).fertig && abholbereit(S, t + d).eisen === 1000 && freierOfen(S, t + d) === 0, `${OEFEN} Öfen: zehn Kisten brauchen ${d / 1000} s, höchstens ${OFEN_KISTEN} Kisten je Ofen`);
  const neu = auftragStarten(S, 'helium', 200, t + d), teil = abholen(S, 300, t + d), rest = abholen(S, 1e9, t + 1e9); check(neu.ofen === 0 && teil.n === 300 && S.lager.eisen <= 1000, 'Fertiger Ofen lässt sich neu füllen, die Barren warten im Lager'); check(rest.n === 1000 + 12000 + 100 + 200 - 300 && S.oefen.every(o => !o), 'Nichts geht verloren, auch wenn nur ein Teil mitkommt');
  const k = schmelzeSauber({ oefen: [{ erz: 'gold', n: 5 }, { erz: 'eisen', n: -3, start: 1, dauer: 1 }, 'x', 4], lager: { eisen: 'viel', titan: 50 } }); check(k.oefen.length === OEFEN && k.oefen.every(o => o === null) && k.lager.eisen === 0 && k.lager.titan === 50, 'Kaputte Schmelzaufträge werden bereinigt'); }
// 8e Meißel (T13-5): deutlich schneller als zu Fuß und als der Bohrer des Skorpions, in wenigen Stunden bezahlt, Schrott mit großem Schiff bleibt vorn. Werte aus js/ships.js
{ const text = readFileSync(new URL('../js/ships.js', import.meta.url), 'utf8'), wert = (id, n) => +text.slice(text.indexOf(`{ id: '${id}'`)).match(new RegExp(`\\b${n}: ([\\d.]+)`))[1], S = id => ({ cargo: wert(id, 'cargo'), speed: wert(id, 'speed') }), LS = { weite: wert('m5', 'weite'), kraft: wert('m5', 'kraft'), tempo: wert('m5', 'tempo'), ausbeute: wert('m5', 'ausbeute') }, m5 = { ...S('m5'), bohrlaser: LS };
  const M = [0, 1, 2].map(z => schiffBergbau(m5, z)), k = [0, 1, 2].map(z => schiffBergbau(S('s8'), z)), fuss = [0, 1, 2].map(z => barrenTour({ up: { bohr: 3, jet: 5, akku: 4, gate: 1, scan: 0 }, schiffe: ['b1'] }, z)), ein = Z[4].teile + Z[4].wracks;
  check(M.every((m, z) => m.barren > k[z].barren * 1.4 && m.barren > fuss[z].rate * 1.25 && m.barren > m.roh * 1.5 && m.barren * 3600 < ein) && SCHIFF_PREIS.m5 / (M[1].barren * 3600) < 2, `Meißel: ${M.map(m => f(m.barren * 3600)).join(' / ')} ★ je Stunde (vorn / mitte / außen), Skorpion ${k.map(m => f(m.barren * 3600)).join(' / ')} ★, zu Fuß ${fuss.map(m => f(m.rate * 3600)).join(' / ')} ★, volle Kisten nach ${M.map(m => Math.round(m.arbeit / 60)).join(' / ')} Minuten`);
  // Bohren: jede Erzart lässt sich sauber brechen, mit voller Leistung platzt sie, bei kleiner passiert nichts
  const bohre = (erz, leistung) => { const a = neueAder(erz, 4); for (let t = 0; t < 60; t += 0.05) { const r = schritt(a, leistung(a), 30, LS, 0.05); if (r) return [r, t]; } return [null, 60, a.riss]; }, arten = Object.keys(GESTEIN), gut = arten.map(e => bohre(e, a => besteLeistung(a, 30, LS))), viel = arten.map(e => bohre(e, () => 1)), wenig = arten.map(e => bohre(e, () => 0.1));
  check(arten.join() === ERZE.map(e => e.id).join() && gut.every(([r, t]) => r === 'bruch' && t < 14) && viel.every(([r]) => r === 'geplatzt') && wenig.every(([r, , riss]) => !r && !riss), `Bohrlaser: im grünen Bereich sauber nach ${gut.map(x => x[1].toFixed(0)).join(' / ')} s, volle Leistung platzt, zehn Prozent tun nichts`);
  check(ausbeute(100, 'bruch', LS) === 100 * LS.ausbeute && ausbeute(100, 'geplatzt', LS) === 100 * LASER.geplatzt && [1, 7, 96, 1000].every(n => { const t = aufteilen(n); return t.reduce((a, b) => a + b, 0) === n && t.length <= 12 && t.every(x => x > 0); }), 'Geplatzte Adern bringen nur einen kleinen Teil, beim Aufteilen geht nichts verloren'); }
// 9 Selberbauen (Schritt 7): Vorlage flugfähig und früh bezahlbar, ein K1-Gegenstück kostet ungefähr so viel wie der K1
const V = VORLAGEN.sammler.teile, vw = schiffWerte(V);
check(!pruefeBau(V).length && vw.speed >= 50 && vw.cargo >= 1000 && vw.rate >= 80, `Vorlage „Einfacher Sammler“ flugfähig: ${vw.speed} m/s, ${f(vw.cargo)} Teile, ${vw.rate} Teile/s`);
check(vw.price <= SCHIFF_PREIS.k1 * 0.6, `Vorlage (${f(vw.price)} ★) deutlich billiger als der K1 (${f(SCHIFF_PREIS.k1)} ★)`);
const K1 = [['cockpit', 0, 0, 0], ...[-2, -1, 1, 2].map(x => ['duese', x, 0, -1]), ['rumpf', 0, 0, -1], ...[-2, -1, 1, 2].map(x => ['container', x, 0, 0]), ...[-1, 0, 1].map(x => ['triebwerk', x, 0, 1]), ['tank', 0, 0, 2], ['rumpf', 0, 1, 0]].filter(Boolean);
K1.splice(K1.findIndex(t => t[0] === 'tank'), 1, ['tank', 2, 0, 1]); const kw = schiffWerte(K1), anteil = kw.price / SCHIFF_PREIS.k1;
check(!pruefeBau(K1).length && kw.cargo >= 2500 && kw.rate >= 160 && kw.speed >= 60 && anteil >= 0.7 && anteil <= 1.1, `Eigenbau wie K1 (${f(kw.cargo)} Teile, ${kw.rate} Teile/s, ${kw.speed} m/s) kostet ${Math.round(anteil * 100)} % des K1-Preises`);
const u = umbauKosten(V, V.slice(0, -2)); check(u.neu === 0 && u.zurueck === 12000 && u.zahlen === -12000, 'Abbauen gibt die Hälfte zurück');

if (process.argv[2] === 'md') {
    console.log('\n| Stunde | Minuten in Rand / Mitte / Kern | Teile | Wracks | Drohnen | Aufträge | Strom/Treibstoff | Käufe |\n|---|---|---|---|---|---|---|---|');
    Z.forEach(z => console.log(`| ${z.stunde} | ${z.zonen.join(' / ')} | ${f(z.teile)} ★ | ${f(z.wracks)} ★ | ${f(z.drohnen)} ★ | ${f(z.auftraege)} ★ | ${f(z.laufend)} ★ | ${z.neu.length}${z.neu.filter(k => k.startsWith('schiff')).map(k => ', ' + k.replace('schiff ', '').toUpperCase()).join('')} |`));
    console.log(`\nTeilwert im Schnitt ${SECTORS.map(z => teilwertIn(z).toFixed(2).replace('.', ',')).join(' / ')} ★ (Rand / Mitte / Kern), Einkaufsliste fertig nach etwa ${h(r.fertig)}`);
}
if (fehler.length) { console.log('\nFEHLER:\n - ' + fehler.join('\n - ')); process.exit(1); } else console.log('\nALLES OK');
