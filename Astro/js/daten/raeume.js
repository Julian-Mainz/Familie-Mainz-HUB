// Astro räumt auf – die Station als Daten (Fundament).
// Jeder Raum ist ein Datensatz: Grundriss, Höhe, Stil, Fenster, Figuren, Interaktionszonen, Schilder, Lichter,
// Startpunkte und Modell-Plätze. Der Stationsbau (interior.js) liest nur noch diese Liste.
// Koordinaten in Metern: Boden y = 0, Norden = +Z (Aussichtsdeck), Osten = +X (Schauraum, Hangar). IDs laut kern/vertrag.js.

const PI = Math.PI;

// Stil: wand = Wandfarbe, akzent = Leitfarbe (Streifen, Lichter), boden = Textur, kachel = Kachelgröße, bodenFarbe, decke = Deckenfarbe,
// licht = 'warm' für warmweiße Deckenleisten
// ausstattung: pfeiler (Wandpfeiler mit Leuchtstreifen), rohre (Rohre unter der Decke), traeger (Deckenträger)
export const RAEUME = {
    schleuse: {
        name: 'Schleuse 1', grundriss: [-3, 0, 3, 6], hoehe: 4.5,
        stil: { wand: 0xb4bac2, akzent: 0xf97316, boden: 'gitter', kachel: 1, bodenFarbe: 0xc9ced6, decke: 0x7d838c },
        start: { pos: [0, 2.2], blick: PI },
        zonen: [{ pos: [0, 3], r: 2.6, text: 'Luftschleuse: nach draußen', aktion: 'schleuse-raus' }],
        lichter: [[0, 3.9, 3, 0x9fd8ff, 14, 10]],
    },
    gang: {
        name: 'Gang', grundriss: [-3, 6, 3, 16], hoehe: 4.5,
        stil: { wand: 0xbfc4cb, akzent: 0xf97316, boden: 'gitter', kachel: 1, bodenFarbe: 0xc9ced6, decke: 0x7d838c },
        lichter: [[0, 4.0, 9, 0xfff1da, 12, 9], [0, 4.0, 14, 0xffd8a8, 12, 9]],
    },
    atrium: {
        name: 'Atrium', grundriss: [-24, 16, 24, 44], hoehe: 13,
        stil: { wand: 0xdcd8d0, akzent: 0x2dd4bf, boden: 'boden', kachel: 4, bodenFarbe: 0xc4c9d0, decke: 0x9aa0a8, licht: 'warm' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'quer' },
        oberlicht: [-12, 22, 12, 38],
        podest: { mitte: [0, 30], stufen: [[5.5, 0.9], [6.3, 0.6], [7.1, 0.3]] },
        schilder: [
            { text: 'WERNERS WERKZEUG', farbe: '#fbbf24', pos: [-23.8, 7.1, 23.5], blick: PI / 2, w: 7.4, h: 1.25, sub: 'Werkzeug · Ausrüstung' },
            { text: 'RUMMS', farbe: '#f87171', pos: [-23.8, 7.1, 36.5], blick: PI / 2, w: 7.4, h: 1.25, sub: 'Schrottbrecher · Schrott-Waffen' },
            { text: 'LUXX · SCHIFFE', farbe: '#c4b5fd', pos: [23.8, 8.5, 31], blick: -PI / 2, w: 9, h: 0.75 },
            { text: 'LEITSTELLE', farbe: '#93c5fd', pos: [-12, 5.6, 43.8], blick: PI, w: 6, h: 1, sub: 'Kowalski · Sektoren & Station' },
            { text: 'AUSSICHTSDECK', farbe: '#a5f3fc', pos: [14, 7.1, 43.8], blick: PI, w: 7, h: 1, sub: 'Blick auf die Erde' },
            { text: 'QUARTIER', farbe: '#e2e8f0', pos: [-13, 3.75, 16.2], blick: 0, w: 3.4, h: 0.6 },
            { text: 'HANGAR', farbe: '#86efac', pos: [13, 4.75, 16.2], blick: 0, w: 4.4, h: 0.85, sub: 'Hank · Drohnen' },
        ],
        lichter: [[-12, 11.5, 24, 0xfff1da, 55, 30], [12, 11.5, 24, 0xfff1da, 55, 30], [-12, 11.5, 38, 0xfff1da, 55, 30], [12, 11.5, 38, 0xfff1da, 55, 30], [0, 7.5, 30, 0x60a5fa, 22, 16], [-18, 8, 30, 0xffe4c4, 20, 14], [18, 8, 30, 0xffe4c4, 20, 14]],
    },
    werner: {
        name: 'Werners Werkzeug', grundriss: [-34, 18, -24, 29], hoehe: 6,
        stil: { wand: 0xd3c7a6, akzent: 0xf59e0b, boden: 'boden', kachel: 4, bodenFarbe: 0xb8b2a4, decke: 0x8a8476 },
        figuren: [{ id: 'werner', pos: [-32, 23.5], blick: PI / 2 }],
        zonen: [{ pos: [-28.6, 23.5], r: 2.4, text: 'Mit Werner sprechen (Werkzeug & Ausrüstung)', aktion: 'haendler:werner' }],
        lichter: [[-29, 5, 23.5, 0xffd59a, 28, 12]],
    },
    rumms: {
        name: 'Rumms Schrottbrecher', grundriss: [-34, 31, -24, 42], hoehe: 6,
        stil: { wand: 0xbca7a2, akzent: 0xef4444, boden: 'boden', kachel: 4, bodenFarbe: 0xa79c9a, decke: 0x84797a },
        figuren: [{ id: 'rumms', pos: [-32, 36.5], blick: PI / 2 }],
        zonen: [{ pos: [-28.6, 36.5], r: 2.4, text: 'Mit Rumms sprechen (Schrott-Waffen)', aktion: 'haendler:rumms' }],
        lichter: [[-29, 5, 36.5, 0xffb0a0, 28, 12]],
    },
    schauraum: {
        name: 'Luxx Schiffe', grundriss: [24, 16, 100, 76], hoehe: 18,
        stil: { wand: 0x9aa1aa, akzent: 0xa78bfa, boden: 'boden', kachel: 4, bodenFarbe: 0x7c8594, decke: 0x4e545c, licht: 'warm' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        fenster: [{ seite: 'z1', bruestung: 1.2, teilung: 6 }, { seite: 'x1', bruestung: 1.2, teilung: 6 }],
        figuren: [{ id: 'luxx', pos: [27.5, 36], blick: -PI / 2 }],
        zonen: [{ pos: [26, 36], r: 2.4, text: 'Mit Luxx sprechen (Schiffe)', aktion: 'schiffe' }],
        // Ausstellungsplätze: rund (r) oder eckig (w × d)
        schiffe: [{ schiff: 'k1', pos: [40, 32], blick: 0.65, r: 8.5 }, { schiff: 'b1', pos: [70, 35], blick: -0.55, r: 18 }, { schiff: 'mf40', pos: [62, 63.5], blick: -PI / 2, w: 62, d: 18 }],
        lichter: [[40, 15, 32, 0xe9e2ff, 60, 26], [70, 15, 35, 0xe9e2ff, 80, 32], [62, 15, 63, 0xe9e2ff, 90, 36], [90, 15, 50, 0xe9e2ff, 50, 30]],
    },
    leitstelle: {                                          // nach Konzeptbild 11
        name: 'Leitstelle', grundriss: [-28, 44, -2, 66], hoehe: 10,
        stil: { wand: 0x7c8794, akzent: 0x38bdf8, boden: 'boden', kachel: 4, bodenFarbe: 0x5b636e, decke: 0x3a4048 },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        fenster: [{ seite: 'z1', von: -26, bis: -4, bruestung: 6.4, oben: 9.2, teilung: 5.5 }],
        lagekarte: { pos: [-15, 3.6, 65.58], blick: PI, w: 6, h: 3.6 },
        figuren: [{ id: 'kowalski', pos: [-15, 52.9], blick: PI }],
        zonen: [{ pos: [-15, 50.6], r: 2.8, text: 'Mit Kowalski sprechen (Sektoren & Station)', aktion: 'haendler:kowalski' }],
        // Galerie an der Ostwand, Treppe von Süden
        ebenen: [{ grundriss: [-8, 52, -2, 66], hoehe: 3.6, gelaender: [{ von: [-8, 52.1], bis: [-8, 65.9] }, { von: [-8, 52], bis: [-4.6, 52] }] }],
        treppen: [{ pos: [-4.4, 46.6], breite: 2, stufen: 12, stufeH: 0.3, stufeT: 0.45, blick: 0 }],
        einrichtung: [
            { teil: 'bildschirmwand', pos: [-15, 65.85], blick: PI, breite: 16, hoehe: 4.2, unten: 1.5, gross: 6.2 },
            { teil: 'holotisch', pos: [-15, 57], radius: 2.6 },
            { teil: 'konsole', pos: [-17.3, 52.6], blick: PI, breite: 2.4, schirme: 2 }, { teil: 'konsole', pos: [-12.7, 52.6], blick: PI, breite: 2.4, schirme: 2, arten: ['radar', 'welle'] },
            { teil: 'stuhl', pos: [-17.3, 51.2] }, { teil: 'stuhl', pos: [-12.7, 51.2] },
            { teil: 'konsole', pos: [-27.85, 51.5], blick: PI / 2, breite: 2.2 }, { teil: 'konsole', pos: [-27.85, 55], blick: PI / 2, breite: 2.2, arten: ['radar', 'welle'] }, { teil: 'konsole', pos: [-27.85, 58.5], blick: PI / 2, breite: 2.2 },
            { teil: 'stuhl', pos: [-26.6, 51.5], blick: -PI / 2 }, { teil: 'stuhl', pos: [-26.6, 58.5], blick: -PI / 2 },
            { teil: 'regal', pos: [-8, 56], blick: -PI / 2, breite: 1.6, hoehe: 2.2 }, { teil: 'regal', pos: [-8, 60.5], blick: -PI / 2, breite: 1.6, hoehe: 2.2 },
            { teil: 'kiste', pos: [-8.5, 63.6], blick: -PI / 2, breite: 0.9, hoehe: 0.7, tiefe: 0.7, farbe: 0x1c3d5a }, { teil: 'kiste', pos: [-27.4, 64.6], blick: PI / 2, farbe: 0xeaa81b },
            { teil: 'konsole', pos: [-2.15, 57], y: 3.6, blick: -PI / 2, breite: 2.4, schirme: 3 }, { teil: 'regal', pos: [-2.15, 62], y: 3.6, blick: -PI / 2, breite: 1.4 },
            { teil: 'kiste', pos: [-3.2, 64.8], y: 3.6, blick: PI, farbe: 0xb34d22, breite: 1, hoehe: 0.8, tiefe: 0.8 },
            { teil: 'bodentext', pos: [-12, 46.2], text: 'ZUTRITT NUR FÜR PERSONAL', breite: 6, hoehe: 0.55, farbe: 'rgba(249,115,22,.75)' },
        ],
        schilder: [{ text: 'LEITSTELLE – ORBITAL DEPOT 01', farbe: '#eaa81b', pos: [-27.8, 6.2, 58], blick: PI / 2, w: 8, h: 1.1, sub: 'Auftragssteuerung · Kowalski' }],
        lichter: [[-15, 9.2, 50, 0xdce8ff, 30, 20], [-15, 9.2, 61, 0xdce8ff, 30, 20], [-24, 8, 56, 0xbfdcff, 18, 14], [-5, 8, 58, 0xffe4c4, 18, 12], [-15, 4.2, 57, 0x38bdf8, 30, 12]],
    },
    aussichtsdeck: {
        name: 'Aussichtsdeck', grundriss: [4, 44, 24, 60], hoehe: 8,
        stil: { wand: 0x8f99a6, akzent: 0x67e8f9, boden: 'boden', kachel: 4, bodenFarbe: 0x8b93a0, decke: 0x6c737d },
        ausstattung: { pfeiler: true, rohre: true },
        fenster: [{ seite: 'z1', bruestung: 0, teilung: 4 }],
        glasboden: 0.45,                                   // ab diesem Anteil der Tiefe ist der Boden aus Glas
        gelaender: [{ von: [4, 50.5], bis: [24, 50.5], abstand: 2 }],
        schilder: [{ text: 'BLICK AUF DIE ERDE', farbe: '#a5f3fc', pos: [14, 0.75, 50.42], blick: PI, w: 1.6, h: 0.26 }],
        lichter: [[14, 7, 50, 0xbff6ff, 18, 14]],
    },
    quartier: {                                            // nach Konzeptbild 12: kompakte Kabine
        name: 'Quartier', grundriss: [-18, 8, -8, 16], hoehe: 3.8,
        stil: { wand: 0xd2c9b8, akzent: 0xf97316, boden: 'boden', kachel: 2, bodenFarbe: 0x6b7280, decke: 0x5b616b },
        ausstattung: { rohre: true },
        fenster: [{ seite: 'z0', von: -14.4, bis: -10.9, bruestung: 1.2, oben: 2.85, teilung: 4 }],
        einrichtung: [
            { teil: 'koje', pos: [-17.85, 12.9], blick: PI / 2 },
            { teil: 'spind', pos: [-17.85, 9.7], blick: PI / 2, tueren: 3 },
            { teil: 'regal', pos: [-16.2, 8.15], breite: 1.2 },
            { teil: 'schreibtisch', pos: [-9.5, 8.15], breite: 2.3 },
            { teil: 'trophaeen', pos: [-8.15, 13], blick: -PI / 2, breite: 2.2, hoehe: 1.5, unten: 1.35 },
            { teil: 'vitrine', pos: [-8.15, 10.6], blick: -PI / 2 },
            { teil: 'kiste', pos: [-16.6, 10.9], blick: PI / 2, breite: 0.6, hoehe: 0.45, tiefe: 0.45 },
            { teil: 'kiste', pos: [-12.1, 8.2], farbe: 0xb34d22, breite: 0.7, hoehe: 0.5 },
            { teil: 'griff', pos: [-10.55, 15.85], blick: PI },
            { teil: 'bodentext', pos: [-13, 12.4], text: 'QUARTIER // ASTRO // DEPOT 01', breite: 4.6, hoehe: 0.5 },
        ],
        zonen: [{ pos: [-9.5, 9.7], r: 2.2, text: 'Erfolge und Statistik ansehen', aktion: 'erfolge' }],
        lichter: [[-13, 3.4, 12.5, 0xffe4c4, 14, 9], [-10.5, 3.4, 9.3, 0xfff1da, 9, 6]],
    },
    hangar: {
        name: 'Hangar', grundriss: [6, -56, 80, 16], hoehe: 22,
        stil: { wand: 0x9ea99e, akzent: 0x4ade80, boden: 'hangarboden', kachel: 4, bodenFarbe: 0xd8dcd8, decke: 0x7b827b },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        kraftfeld: 'x1',                                   // offene Seite zum All, durch ein Kraftfeld gesichert
        landefeld: { pos: [48, -20], r: 30 },
        figuren: [{ id: 'hank', pos: [19, 9], blick: 0 }],
        zonen: [{ pos: [19, 10.6], r: 2.6, text: 'Mit Hank sprechen (Drohnen)', aktion: 'haendler:hank' }, { pos: [48, -20], r: 12, aktion: 'landefeld' }],
        modelle: [{ modell: 'test-kiste', pos: [23, 1], blick: 0 }],
        lichter: [[14, 14, 4, 0xe0ffe6, 70, 28], [48, 20, -20, 0xf0fff4, 220, 46], [14, 14, -30, 0xe0ffe6, 70, 28], [40, 18, 8, 0xe0ffe6, 80, 30], [70, 18, -45, 0xe0ffe6, 90, 34]],
    },
};

// Durchgänge zwischen zwei Räumen: Wand in Achse („z“ = Wand bei z = bei, läuft in x), von–bis entlang der Wand, Höhe
export const TUEREN = [
    { id: 'schleuse-innen', zwischen: ['schleuse', 'gang'], achse: 'z', bei: 6, von: -1.9, bis: 1.9, hoehe: 3.6, art: 'schleuse' },
    { id: 'gang-atrium', zwischen: ['gang', 'atrium'], achse: 'z', bei: 16, von: -3, bis: 3, hoehe: 4.5 },
    { id: 'atrium-werner', zwischen: ['atrium', 'werner'], achse: 'x', bei: -24, von: 19, bis: 28, hoehe: 5.5 },
    { id: 'atrium-rumms', zwischen: ['atrium', 'rumms'], achse: 'x', bei: -24, von: 32, bis: 41, hoehe: 5.5 },
    { id: 'atrium-schauraum', zwischen: ['atrium', 'schauraum'], achse: 'x', bei: 24, von: 21, bis: 41, hoehe: 8 },
    { id: 'atrium-leitstelle', zwischen: ['atrium', 'leitstelle'], achse: 'z', bei: 44, von: -18, bis: -6, hoehe: 4.5 },
    { id: 'atrium-aussichtsdeck', zwischen: ['atrium', 'aussichtsdeck'], achse: 'z', bei: 44, von: 6, bis: 22, hoehe: 6 },
    { id: 'atrium-quartier', zwischen: ['atrium', 'quartier'], achse: 'z', bei: 16, von: -15, bis: -11, hoehe: 3.2 },
    { id: 'atrium-hangar', zwischen: ['atrium', 'hangar'], achse: 'z', bei: 16, von: 10, bis: 16, hoehe: 4 },
];

// Hilfen für den Stationsbau
export const raumBox = id => { const r = RAEUME[id]; return [...r.grundriss, r.hoehe]; };
export function raumBei(x, z) { for (const [id, r] of Object.entries(RAEUME)) { const [x0, z0, x1, z1] = r.grundriss; if (x > x0 && x < x1 && z > z0 && z < z1) return id; } return null; }
export function grenzen(rand = 3) {
    const g = Object.values(RAEUME).map(r => r.grundriss);
    return { bx: [Math.min(...g.map(b => b[0])) - rand, Math.max(...g.map(b => b[2])) + rand], bz: [Math.min(...g.map(b => b[1])) - rand, Math.max(...g.map(b => b[3])) + rand] };
}
