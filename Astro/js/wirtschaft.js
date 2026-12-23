// Astro räumt auf – Wirtschaft (Fahrplan Schritt 6). Alle laufenden Kosten und Gebühren an einer Stelle, nur in Sternmünzen.
// Dazu eine Durchrechnung über alle 8 Sektoren (durchrechnen): ein typischer Spielverlauf mit Einnahmen, Käufen,
// laufenden Kosten und Zeit je Sektor. Der Test Astro/tests/twirtschaft.mjs prüft damit, dass Preise und Einnahmen zusammenpassen.
// Keine Abhängigkeit von three.js, damit Node die Datei direkt laden kann.
import { KINDS, SECTORS, UP, UNLOCK_PCT, WRECK_TYPES, wreckCount, wreckReward } from './data.js';

// ---------- Schiffe: Kaufpreis und volle Tankfüllung ----------
export const SCHIFF_PREIS = { k1: 200000, b1: 700000, mf40: 1200000, l3: 1200000, s8: 4000000, w56: 7000000 };
export const TANK_PREIS = { k1: 2500, b1: 9000, mf40: 25000, l3: 8000, s8: 18000, w56: 40000 };      // eine volle Tankfüllung (Grundtank)

// ---------- Laufende Kosten und Gebühren ----------
export const PREIS = {
    strom: 0.15,                // ★ je Energie im Anzug-Akku
    grundstrom: 0.25,           // so viel Akku lädt Kowalski immer gratis, auch ohne Münzen
    notrufAnteil: 0.03, notrufMin: 25, notrufMax: 8000,     // Notruf: 3 % vom Guthaben, mindestens 25, höchstens 8.000 ★
    schleppAnteil: 0.01,        // Abschleppen: 1 % vom Schiffspreis
    teleAnteil: 0.1,            // Rucksack-Teleporter: 10 % vom Wert
};
export const stromKosten = energie => Math.ceil(Math.max(0, energie) * PREIS.strom);
export const notrufGebuehr = credits => Math.min(Math.max(0, credits), Math.max(PREIS.notrufMin, Math.min(PREIS.notrufMax, Math.round(credits * PREIS.notrufAnteil))));
export const schleppGebuehr = id => Math.round((SCHIFF_PREIS[id] || 0) * PREIS.schleppAnteil);
// Tanken: Anteil (0–1) des Tanks auffüllen; tankFaktor = 1 + Ausbau. Liefert Kosten in ★.
export const tankKosten = (id, anteil, tankFaktor = 1) => Math.ceil((TANK_PREIS[id] || 0) * Math.max(0, anteil) * tankFaktor);

// ---------- Durchrechnung ----------
// Durchschnittswert eines Teils (Gold ohne Kescher nur ein Viertel – gerechnet wird vorsichtig mit zerkratztem Gold)
const W = KINDS.reduce((a, k) => a + k.weight, 0);
export const TEILWERT = KINDS.reduce((a, k) => a + k.weight / W * k.value * (k.id === 'gold' ? 0.25 : 1), 0);
const WRACK_SCHNITT = WRECK_TYPES.reduce((a, t) => a + t.hp, 0) / WRECK_TYPES.length;

// Einkaufsliste eines typischen Spielers: [Sektor (0-basiert), ab dem er es will, Art, id, Stufe]
export const SPIELPLAN = [
    [0, 'up', 'bag', 1], [0, 'up', 'vac', 1], [0, 'up', 'jet', 1], [0, 'up', 'bag', 2], [0, 'up', 'net', 1],
    [1, 'up', 'rec', 1], [1, 'up', 'vac', 2], [1, 'up', 'laser', 1], [1, 'up', 'drones', 1], [1, 'up', 'akku', 1], [1, 'up', 'jet', 2], [1, 'up', 'drones', 2], [1, 'up', 'scan', 1],
    [2, 'up', 'rec', 2], [2, 'up', 'bag', 3], [2, 'up', 'gate', 1], [2, 'up', 'beam', 1], [2, 'up', 'nade', 1], [2, 'up', 'boom', 1], [2, 'up', 'vac', 3], [2, 'up', 'drones', 5], [2, 'up', 'akku', 2], [2, 'up', 'laser', 2], [2, 'up', 'jet', 3], [2, 'up', 'tele', 1],
    [3, 'up', 'rec', 3], [3, 'up', 'bag', 4], [3, 'up', 'dcap', 1], [3, 'up', 'dspd', 1], [3, 'up', 'vac', 4], [3, 'up', 'drones', 10], [3, 'up', 'beam', 2], [3, 'up', 'nade', 2], [3, 'up', 'scan', 2], [3, 'up', 'akku', 3], [3, 'up', 'dscout', 1],
    [4, 'schiff', 'k1'], [4, 'up', 'bag', 5], [4, 'up', 'jet', 4], [4, 'up', 'vac', 5], [4, 'up', 'dcap', 2], [4, 'up', 'drones', 15], [4, 'up', 'laser', 3], [4, 'up', 'boom', 2], [4, 'up', 'dspd', 2], [4, 'up', 'dgreif', 1],
    [5, 'up', 'rec', 4], [5, 'ausbau', 'k1', 2], [5, 'schiff', 'b1'], [5, 'up', 'beam', 3], [5, 'up', 'nade', 3], [5, 'up', 'drones', 20], [5, 'up', 'dcap', 3], [5, 'up', 'akku', 4], [5, 'up', 'laser', 4], [5, 'up', 'scan', 3], [5, 'up', 'dgreif', 2],
    [6, 'schiff', 'mf40'], [6, 'up', 'rec', 5], [6, 'ausbau', 'b1', 2], [6, 'up', 'bag', 6], [6, 'up', 'jet', 5], [6, 'up', 'drones', 25], [6, 'up', 'dcap', 4], [6, 'up', 'dspd', 3], [6, 'up', 'boom', 3],
    [7, 'ausbau', 'mf40', 2], [7, 'up', 'beam', 4], [7, 'up', 'nade', 4], [7, 'up', 'laser', 5], [7, 'up', 'jet', 6], [7, 'up', 'akku', 5], [7, 'up', 'drones', 30], [7, 'up', 'dcap', 5], [7, 'up', 'dspd', 4], [7, 'up', 'boom', 4],
];
// Ausbau-Preise je Schiff (Anteile am Schiffspreis wie SCHIFF_AUSBAU in ships.js: Tank 8/16 %, Lader 10/20 %, Düse 10/20 %)
const AUSBAU_ANTEIL = [0.08 + 0.1 + 0.1, 0.16 + 0.2 + 0.2];
// Auftragsbelohnungen, grob dem Sektor zugeordnet, in dem man sie meist schafft (ohne „Der ganze Orbit“ am Ende)
const AUFTRAG_JE_SEKTOR = [1290, 2400, 4000, 13000, 65000, 0, 150000, 0];
const SCHIFF_EFFIZIENZ = 0.35;   // ein Schiff saugt selten mit voller Leistung: Anflug, Zielen, lockere Wolke
const SCHIFF = { k1: { cargo: 2500, speed: 70, rate: 160, tank: 180 }, b1: { cargo: 8000, speed: 60, rate: 260, tank: 240 }, mf40: { cargo: 120000, speed: 50, rate: 700, tank: 360 } };

function preisVon(p, st) {
    const [, art, id, stufe] = p;
    if (art === 'up') { const u = UP[id]; let s = 0; for (let l = st.up[id] || 0; l < stufe && l < u.costs.length; l++) s += u.costs[l]; return s; }
    if (art === 'schiff') return st.schiffe.includes(id) ? 0 : SCHIFF_PREIS[id];
    if (art === 'ausbau') { let s = 0; for (let l = st.ausbau[id] || 0; l < stufe; l++) s += SCHIFF_PREIS[id] * AUSBAU_ANTEIL[l]; return Math.round(s); }
    return 0;
}
function kaufen(p, st) { const [, art, id, stufe] = p; if (art === 'up') st.up[id] = Math.max(st.up[id] || 0, stufe); else if (art === 'schiff') st.schiffe.push(id); else if (art === 'ausbau') st.ausbau[id] = stufe; }
const besitzt = (p, st) => { const [, art, id, stufe] = p; return art === 'up' ? (st.up[id] || 0) >= stufe : art === 'schiff' ? st.schiffe.includes(id) : (st.ausbau[id] || 0) >= stufe; };

// Sammelleistung in Stück pro Sekunde und Kosten je Stück (Strom/Treibstoff) für einen Sektor
function leistung(st, s) {
    const v = (k, i) => UP[k].vals[st.up[k] ?? i ?? 0], weg = 2 * s.dist;
    // zu Fuß: Hin- und Rückflug mit Boost, dann Saugen (oder Kescher ~2 Stück/s), Abgabe 8 s
    const sammel = Math.max(2, v('vac') * 0.7 + (st.up.beam ? v('beam') * 0.3 : 0)), bag = v('bag'), jet = v('jet') * 1.7;
    // mit Rucksack-Teleporter entfällt der Heimweg (10 % Gebühr), der Hinweg zählt nur alle paar Füllungen
    const tele = st.up.tele > 0, fuss = { stueck: bag, zeit: (tele ? weg / jet / 6 : weg / jet) + bag / sammel + (tele ? 2 : 8) }, energie = (tele ? weg / jet / 6 : weg / jet) * 2.4 + bag / sammel * 1.5;
    fuss.rate = fuss.stueck / fuss.zeit; fuss.kosten = stromKosten(energie) / bag + (tele ? TEILWERT * PREIS.teleAnteil : 0);
    // Schiff: das beste vorhandene
    let schiff = null;
    for (const id of ['mf40', 'b1', 'k1']) if (st.schiffe.includes(id)) { const d = SCHIFF[id], f = 1 + 0.5 * (st.ausbau[id] || 0), ladung = d.cargo * f, rate = d.rate * (1 + 0.4 * (st.ausbau[id] || 0));
        const zeit = weg / d.speed + ladung / (rate * SCHIFF_EFFIZIENZ) + 12, tankSek = d.tank * f, verbrauch = (weg / d.speed * 1.4 + ladung / (rate * SCHIFF_EFFIZIENZ)) / tankSek;
        schiff = { stueck: ladung, zeit, rate: ladung / zeit, kosten: tankKosten(id, verbrauch, f) / ladung }; break; }
    const drohnen = (st.up.drones || 0) * v('dcap') / (weg / v('dspd') + 4);
    const spieler = schiff && schiff.rate > fuss.rate ? schiff : fuss;
    return { rate: spieler.rate + drohnen, spieler: spieler.rate, drohnen, kostenJeStueck: spieler.kosten * spieler.rate / (spieler.rate + drohnen), schiff: !!schiff && spieler === schiff };
}

export function durchrechnen() {
    const st = { credits: 0, up: Object.fromEntries(Object.keys(UP).map(k => [k, 0])), schiffe: [], ausbau: {}, unlocked: 1 };
    const zeilen = []; let offen = SPIELPLAN.slice(), gesamtZeit = 0, gesamtEin = 0;
    for (let i = 0; i < SECTORS.length; i++) {
        const s = SECTORS[i], z = { sektor: i + 1, name: s.name, freiBei: null, teile: 0, wracks: 0, laufend: 0, zeit: 0, kaeufe: [], rec: 0 };
        const wracks = wreckCount(i) * wreckReward(i, { hp: WRACK_SCHNITT }) * 1.3;   // Segmente: 130 % der Prämie
        const auftraege = AUFTRAG_JE_SEKTOR[i] || 0;
        for (let schritt = 1; schritt <= 20; schritt++) {
            const anteil = 1 / 20, stueck = s.count * anteil, L = leistung(st, s), rec = UP.rec.vals[st.up.rec];
            const ein = stueck * TEILWERT * s.per * rec + (schritt === 10 ? wracks * rec : 0) + (schritt === 20 ? 1000 * (i + 1) * (i + 1) + auftraege : 0), kosten = stueck * L.kostenJeStueck;
            st.credits += ein - kosten; z.teile += stueck * TEILWERT * s.per * rec; if (schritt === 10) z.wracks += wracks * rec; z.laufend += kosten; z.zeit += stueck / L.rate / 60; gesamtEin += ein;
            // nächsten Sektor freischalten, sobald erlaubt und bezahlbar
            const naechster = SECTORS[i + 1];
            if (naechster && st.unlocked === i + 1 && schritt / 20 >= UNLOCK_PCT && st.credits >= naechster.cost) { st.credits -= naechster.cost; st.unlocked++; z.freiBei = schritt / 20; }
            // einkaufen (der Reihe nach, was für diesen Sektor schon dran ist)
            const ruecklage = naechster && st.unlocked === i + 1 && schritt / 20 >= UNLOCK_PCT - 0.1 ? naechster.cost : 0;   // erst sparen, dann einkaufen
            for (const p of offen) { if (p[0] > i || besitzt(p, st)) continue; const preis = preisVon(p, st); if (preis <= st.credits - ruecklage) { st.credits -= preis; kaufen(p, st); z.kaeufe.push(p.slice(1).join(' ')); } else break; }
            offen = offen.filter(p => !besitzt(p, st));
        }
        if (SECTORS[i + 1] && st.unlocked === i + 1) z.gesperrt = true;   // nächster Sektor wäre nicht bezahlbar gewesen
        z.rec = UP.rec.vals[st.up.rec]; z.kontostand = st.credits; z.rate = leistung(st, s).rate; z.schiff = leistung(st, s).schiff; gesamtZeit += z.zeit; zeilen.push(z);
    }
    const rest = offen.reduce((a, p) => a + preisVon(p, st), 0);
    return { zeilen, offen, rest, gesamtZeit, gesamtEin, st, planSumme: planSumme() };
}
// Was der ganze Spielplan kostet (inkl. Freischaltungen)
export function planSumme() {
    const st = { up: Object.fromEntries(Object.keys(UP).map(k => [k, 0])), schiffe: [], ausbau: {} }; let s = SECTORS.reduce((a, x) => a + x.cost, 0);
    for (const p of SPIELPLAN) { s += preisVon(p, st); kaufen(p, st); } return s;
}

// ---------- Teil 2 (T2-8): Durchrechnung über die vier neuen Gebiete ----------
// Start: Spielstand am Ende von Teil 1 (alles ausgebaut, MF-40). Je Gebiet: Einnahmen aus Teilen und Wracks (inkl. Funksatelliten
// und Mondbrocken), Freischaltungen der Sektoren, Einkäufe nach TEIL2_PLAN und laufender Unterhalt der Station (Lieferungen, Schätzung).
import { GEBIETE } from './daten/gebiete.js';
import { MODULE } from './daten/betrieb.js';
import { RIESE, BROCKEN, SONDE, LANDER } from './data.js';
// [Gebiet, in dem man es kauft, Art, id, Stufe] – Module bei Kowalski, Ausrüstung und Werkzeuge bei Werner
export const TEIL2_PLAN = [
    ['orbit1', 'modul', 'antrieb', 1], ['orbit1', 'modul', 'solar', 2], ['orbit1', 'modul', 'batterie', 2], ['orbit1', 'modul', 'hydro', 2], ['orbit1', 'modul', 'recycler', 1], ['orbit1', 'modul', 'lager', 1], ['orbit1', 'up', 'rep', 1],
    ['polar', 'modul', 'reaktor', 2], ['polar', 'modul', 'batterie', 3], ['polar', 'modul', 'repdrohne', 1], ['polar', 'modul', 'raffinerie', 1], ['polar', 'modul', 'wohn', 2], ['polar', 'up', 'rep', 2],
    ['polar', 'modul', 'antrieb', 2], ['polar', 'modul', 'schild', 1], ['polar', 'up', 'strahl', 1], ['polar', 'up', 'harp', 1],
    ['geo', 'modul', 'schild', 2], ['geo', 'up', 'harp', 2], ['geo', 'up', 'strahl', 2], ['geo', 'modul', 'raffinerie', 2], ['geo', 'modul', 'lager', 2], ['geo', 'modul', 'repdrohne', 2],
    ['geo', 'modul', 'antrieb', 3], ['geo', 'up', 'sgen', 1],
    ['l1', 'modul', 'schild', 3], ['l1', 'up', 'sgen', 2], ['l1', 'up', 'harp', 3], ['l1', 'modul', 'reaktor', 3], ['l1', 'modul', 'wohn', 3],
    ['l1', 'modul', 'antrieb', 4], ['l1', 'up', 'bohr', 1], ['l1', 'up', 'schuerf', 1],
    ['mond', 'up', 'bohr', 2], ['mond', 'up', 'schuerf', 2], ['mond', 'up', 'bohr', 3], ['mond', 'up', 'schuerf', 3], ['mond', 'up', 'sgen', 3], ['mond', 'up', 'strahl', 3], ['mond', 'modul', 'raffinerie', 3], ['mond', 'modul', 'repdrohne', 3],
];
// Unterhalt der Station je Stunde Spielzeit (Lieferungen von Ersatzteilen, Filtern, Nahrung; weiter draußen teurer) – Schätzung
export const UNTERHALT = { orbit1: 8000, polar: 15000, geo: 25000, l1: 45000, mond: 40000 };
const plan2Preis = (p, st) => { const [, art, id, stufe] = p; let s = 0; if (art === 'modul') { const m = MODULE.find(x => x.id === id); for (let l = st.mod[id] || 0; l < stufe; l++) s += m.preise[l]; } else { const u = UP[id]; for (let l = st.up[id] || 0; l < stufe; l++) s += u.costs[l]; } return s; };
const plan2Kauf = (p, st) => { const [, art, id, stufe] = p; if (art === 'modul') st.mod[id] = Math.max(st.mod[id] || 0, stufe); else st.up[id] = Math.max(st.up[id] || 0, stufe); };
// Teilwert in einem Gebiet: andere Gewichte, Wert × Gebietsfaktor (Gold vorsichtig ein Viertel)
export const teilwertIn = g => { const gw = k => g.gewichte && g.gewichte[k.id] !== undefined ? g.gewichte[k.id] : k.weight, s = KINDS.reduce((a, k) => a + gw(k), 0); return KINDS.reduce((a, k) => a + gw(k) / s * k.value * (k.id === 'gold' ? 0.25 : 1), 0) * g.faktor; };
const EXTRA = { sonde: SONDE, lander: LANDER };
function wrackWert(g, i) {   // Prämie aller Wracks eines Sektors × 1,3 (Segmente/Stücke)
    const typen = WRECK_TYPES.map(t => (g.wracks && EXTRA[g.wracks[t.id]]) || t), schnitt = typen.reduce((a, t) => a + t.hp, 0) / typen.length, n = wreckCount(i), r = g.riesen ? g.riesen(i) : 0, b = g.brocken ? g.brocken(i) : 0;
    return (wreckReward(i, { hp: schnitt }) * (n - r - b) + wreckReward(i, RIESE) * r + wreckReward(i, BROCKEN) * b) * g.faktor * 1.3;
}
export function durchrechnenTeil2(start) {
    const t1 = durchrechnen(), st = { credits: start ?? t1.st.credits + 1000000 - t1.rest, up: { ...t1.st.up }, schiffe: [...t1.st.schiffe], ausbau: { ...t1.st.ausbau }, mod: {} };
    Object.keys(UP).forEach(k => { if (st.up[k] === undefined) st.up[k] = 0; });
    const rec = UP.rec.vals[UP.rec.vals.length - 1], zeilen = []; let offen = TEIL2_PLAN.slice(), minKonto = Infinity;
    const einkaufen = gid => { const z = []; for (const p of offen.filter(x => x[0] === gid)) { const preis = plan2Preis(p, st); st.credits -= preis; plan2Kauf(p, st); z.push(`${p[2]} ${p[3]}`); minKonto = Math.min(minKonto, st.credits); } offen = offen.filter(x => x[0] !== gid); return z; };
    const vorOrbit = einkaufen('orbit1');
    for (const g of GEBIETE.slice(1)) {
        const z = { gebiet: g.id, name: g.kurz, teile: 0, wracks: 0, freischalten: 0, kaeufe: 0, unterhalt: 0, zeit: 0, sektoren: [] }, tw = teilwertIn(g);
        st.credits -= g.reise * 2400; z.kaeufe += g.reise * 2400;   // Treibstoff für die Reise (Lieferpreis)
        g.sektoren.forEach((s, i) => { const L = leistung(st, s), teile = s.parts * tw * rec, wr = wrackWert(g, i) * rec, min = s.parts / L.rate / 60;
            if (i > 0) { st.credits -= s.cost; z.freischalten += s.cost; minKonto = Math.min(minKonto, st.credits); }
            st.credits += teile + wr; z.teile += teile; z.wracks += wr; z.zeit += min; z.sektoren.push({ name: s.name, ein: teile + wr, kosten: s.cost, min }); });
        z.unterhalt = UNTERHALT[g.id] * z.zeit / 60; st.credits -= z.unterhalt;
        const vorher = st.credits; z.gekauft = einkaufen(g.id); z.kaeufe += vorher - st.credits; z.konto = st.credits; zeilen.push(z);
    }
    return { zeilen, vorOrbit, start: t1.st.credits + 1000000 - t1.rest, minKonto, st };
}
