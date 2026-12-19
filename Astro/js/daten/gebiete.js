// Astro räumt auf – Teil 2: die Gebiete, in die die Station reisen kann (T2-4).
// Jedes Gebiet hat eigene Sektoren; Schrott ist dort „faktor“-mal so viel wert. Was ein Gebiet ausmacht (Himmel, Schatten),
// steht hier als Daten. Welches Gebiet gerade aktiv ist, steht im Spielstand („gebiet“); data.js liest es beim Start.

// Sektoren wie in data.js: Teile, sichtbare Stücke (Klumpen), Lage, Radius, Freischaltpreis, Farbe
const POLAR = [
    { id: 'polar-tor', name: 'Polartor', parts: 3000, per: 1, dist: 160, ang: 0.6, y: 10, r: 15, cost: 0, tint: 0x7dd3fc },
    { id: 'eisbahn', name: 'Eisbahn der Wettersatelliten', parts: 9000, per: 1, dist: 260, ang: 1.8, y: -22, r: 24, cost: 15000, tint: 0xa5f3fc },
    { id: 'nordlicht-schleier', name: 'Nordlicht-Schleier', parts: 20000, per: 1, dist: 380, ang: 3.1, y: 34, r: 34, cost: 50000, tint: 0x86efac },
    { id: 'kamera-kluft', name: 'Kamera-Kluft', parts: 40000, per: 2, dist: 540, ang: 4.3, y: -38, r: 46, cost: 140000, tint: 0xc4b5fd },
    { id: 'polarwirbel', name: 'Großer Polarwirbel', parts: 70000, per: 3, dist: 720, ang: 5.4, y: 48, r: 58, cost: 320000, tint: 0xf0abfc },
];

// GEO-Friedhof (T2-6): sehr weite Abstände zwischen den Sektoren, riesige Funksatelliten (Harpune), Strahlung
const GEO = [
    { id: 'friedhofstor', name: 'Friedhofstor', parts: 4000, per: 1, dist: 220, ang: 0.3, y: 14, r: 18, cost: 0, tint: 0xfcd34d },
    { id: 'antennenwald', name: 'Antennenwald', parts: 12000, per: 1, dist: 470, ang: 1.55, y: -30, r: 28, cost: 40000, tint: 0xfde68a },
    { id: 'titanfeld', name: 'Titanfeld', parts: 26000, per: 2, dist: 730, ang: 2.85, y: 42, r: 38, cost: 120000, tint: 0xcbd5e1 },
    { id: 'funkriesen', name: 'Ring der Funkriesen', parts: 50000, per: 3, dist: 990, ang: 4.1, y: -52, r: 50, cost: 300000, tint: 0xfb7185 },
    { id: 'grosser-friedhof', name: 'Großer Friedhof', parts: 90000, per: 4, dist: 1260, ang: 5.35, y: 60, r: 62, cost: 700000, tint: 0xf59e0b },
];

// Lagrange-Punkt L1 (T2-7): ausgebrannte Raketenstufen, alte Raumsonden, Sonnenstürme
const L1 = [
    { id: 'sattel', name: 'Schwerkraftsattel', parts: 5000, per: 1, dist: 200, ang: 0.9, y: -12, r: 20, cost: 0, tint: 0xfde047 },
    { id: 'oberstufen', name: 'Feld der Oberstufen', parts: 14000, per: 1, dist: 420, ang: 2.1, y: 28, r: 30, cost: 80000, tint: 0xfb923c },
    { id: 'sondenruh', name: 'Sondenruh', parts: 30000, per: 2, dist: 640, ang: 3.3, y: -36, r: 40, cost: 220000, tint: 0xa3e635 },
    { id: 'halo-bahn', name: 'Halo-Bahn', parts: 60000, per: 3, dist: 880, ang: 4.5, y: 48, r: 52, cost: 550000, tint: 0x67e8f9 },
    { id: 'sonnenwindkante', name: 'Sonnenwindkante', parts: 100000, per: 4, dist: 1120, ang: 5.7, y: -58, r: 64, cost: 1200000, tint: 0xf472b6 },
];

// Mondorbit (T2-8): der Mond groß unter der Station, abgestürzte Lander, Mondbrocken mit Gestein, Mondstaub
const MOND = [
    { id: 'landeplatz', name: 'Alter Landeplatz', parts: 6000, per: 1, dist: 210, ang: 0.5, y: 10, r: 22, cost: 0, tint: 0xe5e7eb },
    { id: 'kraterrand', name: 'Kraterrand', parts: 16000, per: 1, dist: 430, ang: 1.75, y: -24, r: 32, cost: 150000, tint: 0xd6d3d1 },
    { id: 'heliumfeld', name: 'Helium-Feld', parts: 34000, per: 2, dist: 650, ang: 3.0, y: 30, r: 42, cost: 400000, tint: 0x7dd3fc },
    { id: 'landergrab', name: 'Landergrab', parts: 66000, per: 3, dist: 870, ang: 4.25, y: -40, r: 54, cost: 1000000, tint: 0xfca5a5 },
    { id: 'meer-der-ruhe', name: 'Meer der Ruhe', parts: 110000, per: 4, dist: 1100, ang: 5.5, y: 46, r: 66, cost: 2200000, tint: 0xfde68a },
];

export const GEBIETE = [
    { id: 'orbit1', name: 'Orbit 1 (Wertstoffhof)', kurz: 'Orbit 1', antrieb: 0, faktor: 1, reise: 8, text: 'Die Heimat der Station. Gereinigt – hier fing alles an.', offen: true },
    { id: 'polar', name: 'Polarbahn', kurz: 'Polarbahn', antrieb: 1, faktor: 2, reise: 8, sektoren: POLAR, offen: true,
        text: 'Tote Erdbeobachtungs-Satelliten über den Polen. Lange Erdschatten-Phasen: die Solarflügel liefern dann nichts.',
        schatten: { zyklus: 600, dauer: 240 }, gewichte: { schraube: 30, blech: 26, kabel: 22, panel: 21, gold: 0.5 }, erdeKippen: 1.15 },
    { id: 'geo', name: 'GEO-Friedhof', kurz: 'GEO-Friedhof', antrieb: 2, faktor: 4, reise: 14, sektoren: GEO, offen: true,
        text: 'Riesige Funksatelliten im Friedhofsorbit, 36.000 km über der Erde. Strahlung: der Anzug braucht Strahlenschutz, die Station einen Strahlungsschild. Die Sektoren liegen sehr weit auseinander.',
        strahlung: 1, riesen: i => 1 + Math.floor(i / 2), erde: { r: 0.42, abstand: 2.1 },
        gewichte: { schraube: 22, blech: 34, kabel: 18, panel: 25, gold: 1 },
        namen: { blech: 'Titanplatte', panel: 'Treibstoffzelle' }, farben: { blech: [0xc7ccd3, 0x9aa3ad, 0xe5e7eb], panel: [0xe8eaed, 0xea580c, 0xf5f5f4] } },
    { id: 'l1', name: 'Lagrange-Punkt L1', kurz: 'L1', antrieb: 3, faktor: 7, reise: 20, sektoren: L1, offen: true,
        text: 'Zwischen Erde und Sonne, 1,5 Millionen km draußen: ausgebrannte Raketenstufen und alte Raumsonden. Sonnenstürme – Kowalski warnt eine Minute vorher, dann ab in Deckung: Station oder Schiff. Der Frachter braucht hierher dreimal so lange.',
        strahlung: 1, stuerme: { erstNach: 240, abstand: [480, 840], warnung: 60, dauer: 45 }, liefer: { zeit: 3, preis: 2.5 }, erde: { r: 0.07, abstand: 3.6 },
        gewichte: { schraube: 26, blech: 30, kabel: 20, panel: 23, gold: 1 }, namen: { blech: 'Goldfolie', panel: 'Sondenteil' }, farben: { blech: [0xe0b04a, 0xc8952e, 0xf2d27a] },
        wracks: { kapsel: 'sonde', modul: 'sonde' } },
    { id: 'mond', name: 'Mondorbit', kurz: 'Mondorbit', antrieb: 4, faktor: 12, reise: 26, sektoren: MOND, offen: true,
        text: 'Der Mond groß unter der Station: abgestürzte Lander, Helium-3-Behälter und Mondbrocken voller Gestein für Bohrer und Schürfdrohnen. Mondstaub verstopft den Saugi und die Filter der Station. Ohne Atmosphäre und Magnetfeld: etwas Strahlung.',
        strahlung: 0.5, staub: 1, liefer: { zeit: 2, preis: 2 }, erde: { r: 0.11, pos: [-9000, 9500, -24000] }, mond: { pos: [0, -5200, 0], r: 3600 }, brocken: i => 2 + Math.floor(i / 2),
        gewichte: { schraube: 24, blech: 32, kabel: 20, panel: 23, gold: 1.2 }, namen: { blech: 'Landerblech', panel: 'Landebein', gold: 'Helium-3-Behälter' }, farben: { blech: [0xd4d4d8, 0xa1a1aa, 0xe7c46a] },
        wracks: { kapsel: 'lander', modul: 'lander' } },
];
export const GEBIET = Object.fromEntries(GEBIETE.map(g => [g.id, g]));
export const gebietVon = st => GEBIET[(st && st.gebiet) || 'orbit1'] || GEBIET.orbit1;

// Felder des Spielstands, die zu einem Gebiet gehören (beim Reisen eingepackt und ausgepackt)
export const GEBIETS_FELDER = ['unlocked', 'sec', 'found', 'wrecks', 'wreckOpen', 'wreckRep', 'wreckStuecke', 'funde', 'droneTarget'];
export function leeresGebiet(n) { return { unlocked: 1, sec: Array.from({ length: n }, () => ({ a: '', done: 0, cur: 0 })), found: [], wrecks: [], wreckOpen: [], wreckRep: [], wreckStuecke: {}, funde: [], droneTarget: -1 }; }
export const sektorZahl = id => id === 'orbit1' ? 8 : (GEBIET[id].sektoren || []).length;
// Gebiet wechseln: aktuelles einpacken, Ziel auspacken (oder neu anlegen)
export function gebietWechseln(st, ziel) {
    const von = st.gebiet || 'orbit1'; st.gebiete = st.gebiete || {};
    st.gebiete[von] = Object.fromEntries(GEBIETS_FELDER.map(k => [k, st[k] === undefined ? leeresGebiet(sektorZahl(von))[k] : st[k]]));
    const neu = st.gebiete[ziel] || leeresGebiet(sektorZahl(ziel)); GEBIETS_FELDER.forEach(k => { st[k] = neu[k] === undefined ? leeresGebiet(sektorZahl(ziel))[k] : neu[k]; });
    delete st.gebiete[ziel]; st.gebiet = ziel; st.player = null; st.shipPos = null; return st;
}
// Ist ein Gebiet ganz sauber? (für das aktive Gebiet aus den Sektoren, sonst aus dem eingepackten Stand)
export function gebietSauber(sec, defs) { return defs.length > 0 && defs.every((d, i) => (sec[i] && sec[i].done) >= d.count); }
// Ist ein Gebiet geschafft (alle Sektoren sauber)? Erst dann geht es ins nächste (T2-6)
export function gebietGeschafft(st, id) {
    if (id === 'orbit1') return !!st.finished; if ((st.gebieteSauber || []).includes(id)) return true;
    const defs = (GEBIET[id].sektoren || []).map(d => ({ count: Math.round(d.parts / d.per) })), sec = (st.gebiet || 'orbit1') === id ? st.sec : st.gebiete && st.gebiete[id] && st.gebiete[id].sec;
    return !!sec && gebietSauber(sec, defs);
}
// Strahlung im aktiven Gebiet (0 = keine)
export const strahlung = st => gebietVon(st).strahlung || 0;
// Lieferungen werden teurer und langsamer, je weiter draußen die Station steht (T2-7)
export const lieferFaktor = st => gebietVon(st).liefer || { zeit: 1, preis: 1 };
// Mondstaub (T2-8): 0 = keiner
export const staub = st => gebietVon(st).staub || 0;

// Schattenphasen: 1 = volle Sonne, 0 = Erdschatten (weicher Übergang 20 s)
export function sonne(st, uhr) {
    const s = gebietVon(st).schatten; if (!s) return 1; const t = ((uhr % s.zyklus) + s.zyklus) % s.zyklus, hell = s.zyklus - s.dauer, w = 20;
    if (t < hell - w) return 1; if (t < hell) return (hell - t) / w; if (t < s.zyklus - w) return 0; return (t - (s.zyklus - w)) / w;
}
// Sekunden bis zum nächsten Wechsel und ob gerade Schatten ist
export function schattenInfo(st, uhr) {
    const s = gebietVon(st).schatten; if (!s) return null; const t = ((uhr % s.zyklus) + s.zyklus) % s.zyklus, hell = s.zyklus - s.dauer;
    return t < hell ? { schatten: false, rest: hell - t } : { schatten: true, rest: s.zyklus - t };
}

// ---------- Besondere Funde für den Schauraum (je Gebiet einer) ----------
// Treibt in Sektor sek des Gebiets mit gelbem Leuchtfeuer; nah heranfliegen birgt ihn, Kowalski bringt ihn in den Schauraum.
// Jedes ausgestellte Stück lockt Besucher an: alle 10 Minuten Spielzeit gibt es Trinkgeld im Atrium.
export const SCHAUFUNDE = [
    { id: 'wettersat', gebiet: 'polar', sek: 2, modell: 'sat', name: 'Erhaltener Wettersatellit', text: 'Fast unversehrt – die Kamera zeigt noch Wolkenbilder von damals.', trinkgeld: 20000 },
    { id: 'funkantenne', gebiet: 'geo', sek: 2, modell: 'antenne', name: 'Alte Funkantenne mit Inschrift', text: 'Am Rand eingraviert: „Wir haben euch gehört.“', trinkgeld: 40000 },
    { id: 'schallplatte', gebiet: 'l1', sek: 2, modell: 'sonde', name: 'Raumsonde mit Schallplatte', text: 'Goldene Platte mit Grüßen und Geräuschen von der Erde.', trinkgeld: 70000 },
    { id: 'mondlander', gebiet: 'mond', sek: 2, modell: 'lander', name: 'Teile eines alten Mondlanders', text: 'Landebein und Abstiegsstufe einer frühen Mondlandung.', trinkgeld: 120000 },
];
export const TRINKGELD_TAKT = 600;
export const trinkgeld = st => SCHAUFUNDE.filter(f => (st.schauFunde || []).includes(f.id)).reduce((a, f) => a + f.trinkgeld, 0);
