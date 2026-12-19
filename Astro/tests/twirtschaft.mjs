// Wirtschaft (Fahrplan Schritt 6): passen Einnahmen und Preise zu allen 8 Sektoren?
// Läuft ohne Browser: node Astro/tests/twirtschaft.mjs        (md = Tabelle für konzept/WIRTSCHAFT.md ausgeben)
import { durchrechnenTeil2, TEIL2_PLAN, teilwertIn } from '../js/wirtschaft.js';
import { GEBIETE } from '../js/daten/gebiete.js';
import { durchrechnen, SCHIFF_PREIS, TANK_PREIS, PREIS, notrufGebuehr, schleppGebuehr, tankKosten, stromKosten, TEILWERT } from '../js/wirtschaft.js';
import { SECTORS, UP } from '../js/data.js';
import { schiffWerte, pruefeBau, umbauKosten, VORLAGEN } from '../js/daten/bauteile.js';

const fehler = [], check = (ok, text) => { if (!ok) fehler.push(text); else console.log('OK:', text); };
const f = n => Math.round(n).toLocaleString('de-DE'), r = durchrechnen(), Z = r.zeilen;

// 1 Jeder Sektor lässt sich rechtzeitig freischalten (spätestens, wenn der vorige zu 60 % sauber ist)
Z.slice(0, 7).forEach((z, i) => check(!z.gesperrt && z.freiBei !== null && z.freiBei <= 0.6, `Sektor ${i + 2} bezahlbar, wenn Sektor ${i + 1} zu ${Math.round((z.freiBei ?? 1) * 100)} % sauber ist`));
// 2 Freischaltung kostet spürbar, aber nicht zu viel: 5–40 % dessen, was der vorige Sektor einbringt
Z.slice(0, 7).forEach((z, i) => { const anteil = SECTORS[i + 1].cost / (z.teile + z.wracks); check(anteil >= 0.05 && anteil <= 0.4, `Freischaltung Sektor ${i + 2}: ${Math.round(anteil * 100)} % der Einnahmen aus Sektor ${i + 1}`); });
// 3 Strom und Treibstoff spürbar, aber klein: 0,2–8 % der Einnahmen je Sektor
Z.forEach(z => { const a = z.laufend / (z.teile + z.wracks); check(a >= 0.002 && a <= 0.08, `Sektor ${z.sektor}: Strom und Treibstoff ${(a * 100).toFixed(1)} % der Einnahmen`); });
// 4 Schiffe kommen zur richtigen Zeit: K1 spätestens in Sektor 5, B1 in 6, MF-40 in 7
const wann = id => Z.findIndex(z => z.kaeufe.includes('schiff ' + id)) + 1;
check(wann('k1') >= 4 && wann('k1') <= 5, `Kehrfix K1 gekauft in Sektor ${wann('k1')}`);
check(wann('b1') >= 5 && wann('b1') <= 6, `Bergungsschlepper B1 gekauft in Sektor ${wann('b1')}`);
check(wann('mf40') >= 6 && wann('mf40') <= 7, `Müllfrachter MF-40 gekauft in Sektor ${wann('mf40')}`);
// 5 Alles ist bezahlbar: was am Ende noch offen ist, deckt der Schlusslohn „Der ganze Orbit“ (1.000.000 ★)
check(r.rest <= r.st.credits + 1000000, `Alles kaufbar: offen ${f(r.rest)} ★, Konto ${f(r.st.credits)} ★ + 1.000.000 ★ Schlusslohn`);
// 6 Spielzeit je Sektor vernünftig (Schätzung): 3–60 Minuten, gesamt 2–8 Stunden
Z.forEach(z => check(z.zeit >= 3 && z.zeit <= 60, `Sektor ${z.sektor}: etwa ${Math.round(z.zeit)} Minuten`));
check(r.gesamtZeit >= 120 && r.gesamtZeit <= 480, `Ganzes Spiel etwa ${(r.gesamtZeit / 60).toFixed(1)} Stunden`);
// 7 Gebühren wie beschrieben
check(notrufGebuehr(0) === 0 && notrufGebuehr(100) === 25 && notrufGebuehr(100000) === 3000 && notrufGebuehr(1e9) === 8000, 'Notruf: 3 %, mindestens 25, höchstens 8.000 ★, nie mehr als das Guthaben');
check(schleppGebuehr('k1') === SCHIFF_PREIS.k1 / 100 && tankKosten('mf40', 1, 1.5) === TANK_PREIS.mf40 * 1.5 && stromKosten(100) === 15, 'Abschleppen 1 %, Tank je Ausbau, Strom 0,15 ★ je Energie');
check(UP.drones.vals.length === 31 && UP.drones.costs.length === 30, 'Höchstens 30 Drohnen');
// 8 Selberbauen (Schritt 7): Vorlage flugfähig und früh bezahlbar, ein K1-Gegenstück kostet ungefähr so viel wie der K1
const V = VORLAGEN.sammler.teile, vw = schiffWerte(V);
check(!pruefeBau(V).length && vw.speed >= 50 && vw.cargo >= 1000 && vw.rate >= 80, `Vorlage „Einfacher Sammler“ flugfähig: ${vw.speed} m/s, ${f(vw.cargo)} Teile, ${vw.rate} Teile/s`);
check(vw.price <= Z[3].kontostand, `Vorlage (${f(vw.price)} ★) bezahlbar am Ende von Sektor 4 (Konto ${f(Z[3].kontostand)} ★)`);
const K1 = [['cockpit', 0, 0, 0], ...[-2, -1, 1, 2].map(x => ['duese', x, 0, -1]), ['rumpf', 0, 0, -1], ...[-2, -1, 1, 2].map(x => ['container', x, 0, 0]), ...[-1, 0, 1].map(x => ['triebwerk', x, 0, 1]), ['tank', 0, 0, 2], ['rumpf', 0, 1, 0]].filter(Boolean);
K1.splice(K1.findIndex(t => t[0] === 'tank'), 1, ['tank', 2, 0, 1]); const kw = schiffWerte(K1), anteil = kw.price / SCHIFF_PREIS.k1;
check(!pruefeBau(K1).length && kw.cargo >= 2500 && kw.rate >= 160 && kw.speed >= 60 && anteil >= 0.7 && anteil <= 1.1, `Eigenbau wie K1 (${f(kw.cargo)} Teile, ${kw.rate} Teile/s, ${kw.speed} m/s) kostet ${Math.round(anteil * 100)} % des K1-Preises`);
const u = umbauKosten(V, V.slice(0, -2)); check(u.neu === 0 && u.zurueck === 12000 && u.zahlen === -12000, 'Abbauen gibt die Hälfte zurück');

// 9 Teil 2 (T2-8): Durchrechnung über alle Gebiete
const t2 = durchrechnenTeil2(), Z2 = t2.zeilen;
check(Z2.length === 4 && Z2.map(z => z.gebiet).join() === 'polar,geo,l1,mond', 'Teil 2: Polarbahn, GEO-Friedhof, L1, Mondorbit durchgerechnet');
check(t2.minKonto >= 0, `Teil 2: Konto nie im Minus (tiefster Stand ${f(t2.minKonto)} ★, Start ${f(t2.start)} ★)`);
check(GEBIETE.slice(1).every((g, i) => i === 0 || teilwertIn(g) > teilwertIn(GEBIETE[i])), 'Teile werden mit jedem Gebiet wertvoller');
Z2.forEach(z => { const ein = z.teile + z.wracks; check(ein >= 2 * (z.freischalten + z.unterhalt), `${z.name}: Arbeit lohnt sich (${f(ein)} ★ Einnahmen, ${f(z.freischalten + z.unterhalt)} ★ Freischalten und Unterhalt)`);
  const a = z.kaeufe / ein; check(a >= 0.3 && a <= 1.2, `${z.name}: Ausbau kostet spürbar – ${Math.round(a * 100)} % der Einnahmen`); });
{ const ein = Z2.reduce((a, z) => a + z.teile + z.wracks, 0), ende = Z2[Z2.length - 1].konto; check(ende <= ein * 0.3, `Teil 2: am Ende nicht einfach reich – Konto ${f(ende)} ★ bei ${f(ein)} ★ Einnahmen (${Math.round(ende / ein * 100)} %)`); }
Z2.forEach(z => z.sektoren.slice(1).forEach((s, i) => { const a = s.kosten / z.sektoren[i].ein; check(a >= 0.05 && a <= 0.4, `${z.name}, ${s.name}: Freischaltung ${Math.round(a * 100)} % der Einnahmen des Sektors davor`); }));
check(TEIL2_PLAN.filter(p => p[2] === 'antrieb').map(p => p[0]).join() === 'orbit1,polar,geo,l1', 'Antrieb jeweils im Gebiet davor kaufbar');
check(Z2.every(z => z.konto > 0), 'nach jedem Gebiet ist der nächste Antrieb bezahlt');
if (process.argv[2] === 'md') {
    console.log('\n| Sektor | frei bei | Teile | Wracks | Strom/Treibstoff | Recycler | Zeit | gekauft |\n|---|---|---|---|---|---|---|---|');
    Z.forEach(z => console.log(`| ${z.sektor} ${z.name} | ${z.freiBei ? Math.round(z.freiBei * 100) + ' %' : '–'} | ${f(z.teile)} ★ | ${f(z.wracks)} ★ | ${f(z.laufend)} ★ (${(z.laufend / (z.teile + z.wracks) * 100).toFixed(1)} %) | × ${String(z.rec).replace('.', ',')} | ${Math.round(z.zeit)} min | ${z.kaeufe.length} Käufe${z.kaeufe.filter(k => k.startsWith('schiff')).map(k => ', ' + k.replace('schiff ', '').toUpperCase()).join('')} |`));
    console.log('\n| Gebiet | Teile | Wracks | Freischalten | Käufe | Unterhalt | Konto danach |\n|---|---|---|---|---|---|---|');
    Z2.forEach(z => console.log(`| ${z.name} | ${f(z.teile)} ★ | ${f(z.wracks)} ★ | ${f(z.freischalten)} ★ | ${f(z.kaeufe)} ★ | ${f(z.unterhalt)} ★ | ${f(z.konto)} ★ |`));
    console.log(`\nTeilwert im Schnitt ${TEILWERT.toFixed(2)} ★, Einnahmen gesamt ${f(r.gesamtEin)} ★, Spielplan ${f(r.planSumme)} ★, Spielzeit etwa ${(r.gesamtZeit / 60).toFixed(1)} h`);
}
if (fehler.length) { console.log('\nFEHLER:\n - ' + fehler.join('\n - ')); process.exit(1); } else console.log('\nALLES OK');
