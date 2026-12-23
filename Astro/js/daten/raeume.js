// Astro räumt auf – die Station als Daten (Fundament).
// Jeder Raum ist ein Datensatz: Grundriss, Höhe, Stil, Fenster, Figuren, Interaktionszonen, Schilder, Lichter,
// Startpunkte und Modell-Plätze. Der Stationsbau (interior.js) liest nur noch diese Liste.
// Koordinaten in Metern: Boden y = 0, Norden = +Z, Osten = +X. IDs laut kern/vertrag.js.
// Teil 3 (T3-3): Die Räume unten in RAEUME sind „Vorlagen“ in ihren alten Koordinaten. LAGE schiebt jede Vorlage an ihren Platz in der neuen Station
// (Hub mit vier Streben im Port-Olisar-Stil) und auf ihre Etage (y0). Neue Räume (neu: true) stehen direkt in Stationskoordinaten.
// Die Station liegt bei z ≈ 180–400, also abseits der Vorlagen – so ist jedes Teil eindeutig einem Raum zuzuordnen.

const PI = Math.PI;

// Stil: wand = Wandfarbe, akzent = Leitfarbe (Streifen, Lichter), boden = Textur, kachel = Kachelgröße, bodenFarbe, decke = Deckenfarbe,
// licht = 'warm' für warmweiße Deckenleisten
// ausstattung: pfeiler (Wandpfeiler mit Leuchtstreifen), rohre (Rohre unter der Decke), traeger (Deckenträger)
export const RAEUME = {
    schleuse: {
        name: 'Schleuse 1', grundriss: [-3, 0, 3, 6], hoehe: 4.5,
        stil: { wandTextur: 'w-olisar-d', wand: 0xb4bac2, akzent: 0x2ee6c5, boden: 'gitter', kachel: 1, bodenFarbe: 0xc9ced6, decke: 0x4a4a4a, wandTon: 0xffffff, deckeTextur: 'd-olisar', look: 'depot', eigeneDecke: 'platten' },
        start: { pos: [0, 2.2], blick: PI },
        zonen: [{ pos: [0, 3], r: 2.6, text: 'Luftschleuse: nach draußen', aktion: 'schleuse-raus' }],
        lichter: [[0, 3.9, 3, 0x9fd8ff, 14, 10]],
    },
    gang: {
        name: 'Gang', grundriss: [-3, 6, 3, 16], hoehe: 4.5,
        stil: { wandTextur: 'w-olisar-d', wandTon: 0xffffff, deckeTextur: 'd-olisar', wand: 0xbfc4cb, akzent: 0x2ee6c5, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x4a4a4a, look: 'depot', eigeneDecke: 'platten' },
        lichter: [[0, 4.0, 9, 0xfff1da, 12, 9], [0, 4.0, 14, 0xffd8a8, 12, 9]],
    },
    atrium: {
        name: 'Atrium', grundriss: [-24, 16, 24, 44], hoehe: 13,
        stil: { wandTextur: 'w-olisar', wandTon: 0xf4f2ee, deckeTextur: 'd-olisar', wand: 0xdcd8d0, akzent: 0x2ee6c5, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x4a4a4a, look: 'depot' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'quer' },
        oberlicht: [-12, 22, 12, 38],
        grube: { mitte: [0, 30], stufen: [[7.4, -0.3], [6.6, -0.6], [5.8, -0.9], [5.0, -1.2]] },   // vertiefte Mitte (Bild 24), von außen nach innen
        schilder: [
            { text: 'WERNERS WERKZEUG', farbe: '#eaa81b', pos: [-23.7, 5.2, 21.3], blick: PI / 2, w: 6.8, h: 1.5, sub: 'AUSRÜSTUNG & RECYCLING-TOOLS' },
            { text: 'RUMMS SCHROTTBRECHER', farbe: '#f87171', pos: [-23.7, 5.2, 38.6], blick: PI / 2, w: 6.8, h: 1.5, sub: 'SCHNEIDLASER · SPRENGLADUNGEN' },
            { text: 'STREBE D · WERTSTOFFHOF', farbe: '#86efac', pos: [23.7, 5.6, 30], blick: -PI / 2, w: 7, h: 0.9, sub: 'Annahme · Schleuse 1 · Pads D1 D2' },
            { text: 'STREBE C · WERFT', farbe: '#22d3ee', pos: [-23.7, 5.6, 30], blick: PI / 2, w: 5.6, h: 0.9, sub: 'Werkstatt · Hank · Pads C1 C2' },
            { text: 'TREPPE · LEITSTELLE', farbe: '#93c5fd', pos: [-13.8, 4.6, 43.72], blick: PI, w: 5.4, h: 0.85, sub: 'Aussichtsdeck · Galerie' },
            { text: 'STREBE A · WOHNEN', farbe: '#e2e8f0', pos: [21, 5.6, 43.72], blick: PI, w: 5.6, h: 0.9, sub: 'Quartier · Kabinen · Luxx Schiffe' },
            { text: 'STREBE B · VERSORGUNG', farbe: '#eaa81b', pos: [0, 5.6, 16.28], blick: 0, w: 6.4, h: 0.9, sub: 'Lager · Garten · Frachtlager' },
        ],
        // Ladenzeile (Bild 09): Körbe vor Werner, Warnlampen, Gasflaschen und Feuerlöscher bei Rumms
        einrichtung: [
            { teil: 'korb', pos: [-23.3, 25.1] }, { teil: 'korb', pos: [-23.35, 26.1], radius: 0.4 }, { teil: 'gasflasche', pos: [-23.55, 34.7], farbe: 0xb34d22 },
            { teil: 'warnlampe', pos: [-23.85, 33.8], y: 3.2, blick: PI / 2 }, { teil: 'warnlampe', pos: [-23.85, 40.0], y: 3.2, blick: PI / 2 },
            { teil: 'feuerloescher', pos: [-23.85, 33.8], blick: PI / 2 },
            { teil: 'gasflasche', pos: [-23.4, 41.2] }, { teil: 'gasflasche', pos: [-22.95, 41.55], farbe: 0x2f5fa8 }, { teil: 'gasflasche', pos: [-23.4, 41.9], farbe: 0xeaa81b },
            { teil: 'kiste', pos: [-22.6, 43.35], blick: PI, farbe: 0x3a4a5e, breite: 1, hoehe: 0.6, tiefe: 0.6 }, { teil: 'kiste', pos: [-22.6, 43.35], y: 0.6, blick: PI, farbe: 0x3a4a5e, breite: 0.8, hoehe: 0.45, tiefe: 0.5 },
            // Orbit-Café an der Nordwand (Bild 24)
            { teil: 'cafetheke', pos: [0, 43.85], blick: PI, breite: 8 },
            { teil: 'hocker', pos: [-2.6, 41.15] }, { teil: 'hocker', pos: [-0.9, 41.15] }, { teil: 'hocker', pos: [0.9, 41.15] }, { teil: 'hocker', pos: [2.6, 41.15] },
            { teil: 'saeule', pos: [-4.6, 43.45], hoehe: 4.4 }, { teil: 'saeule', pos: [4.6, 43.45], hoehe: 4.4 },
            { teil: 'sitzecke', pos: [-7.2, 39.6] }, { teil: 'sitzecke', pos: [7.2, 39.6], farbe: 0x4a5560 },
            { teil: 'pflanzwand', pos: [7.2, 16.15], breite: 2.4 },
            { teil: 'terminal', pos: [-5.3, 16.15], text: 'DEPOT-01', zeilen: ['A Wohnen · Luxx ▲ Nord', 'C Werft ◄ West', 'D Wertstoffhof ► Ost', 'B Versorgung ▼ Süd'] },
            { teil: 'laufkran', pos: [0, 30], spannweite: 47, hoehe: 11.2, bahn: 10, seil: 1, hub: 0.5 },
        ],
        bewohner: [
            { id: 'crew2', weg: [[12.5, 19.5], [12.5, 38.4], [15, 42], [21, 43], [21, 56]], art: 'pendel', tempo: 1.2, pause: 4 },
            { id: 'barista', weg: [[0, 40.2]], blick: PI },
        ],
        zonen: [{ pos: [0, 39], r: 2.2, text: 'Mit Barista Bolt sprechen', aktion: 'info', info: 'Bolt: „Ein Orbit-Latte? Geht aufs Haus – Kowalski zahlt.“' }],
        lichter: [[-12, 11.5, 24, 0xe9f0ff, 34, 30], [12, 11.5, 24, 0xe9f0ff, 34, 30], [-12, 11.5, 38, 0xe9f0ff, 34, 30], [12, 11.5, 38, 0xe9f0ff, 34, 30], [0, 7.5, 30, 0x60a5fa, 22, 16], [-18, 7, 30, 0xffe4c4, 16, 14], [18, 7, 30, 0xffe4c4, 16, 14]],
    },
    werner: {                                              // nach Konzeptbild 09: offene Ladenfront mit Theke
        name: 'Werners Werkzeug', grundriss: [-34, 18, -24, 29], hoehe: 6, nurPersonal: true,
        stil: { wandTextur: 'w-lochblech', wandTon: 0xd0d0d0, deckeTextur: 'd-platten', wand: 0x9a9fa5, akzent: 0xf59e0b, boden: 'b-werkstatt', kachel: 4, bodenFarbe: 0x9a9a9a, decke: 0x5a5f66 },
        ausstattung: { rohre: true },
        figuren: [{ id: 'werner', pos: [-26.6, 23.5], blick: PI / 2 }],
        zonen: [{ pos: [-23, 23.5], r: 2.6, text: 'Mit Werner sprechen (Werkzeug & Ausrüstung)', aktion: 'haendler:werner' }],
        werkzeuge: { pos: [-33.95, 23.5], blick: PI / 2, ids: ['net', 'vac', 'beam', 'nade'], hoehe: 2.4, abstand: 1.5 },
        einrichtung: [
            { teil: 'theke', pos: [-25.2, 23.5], blick: PI / 2, breite: 5.4 },
            { teil: 'lochwand', pos: [-33.85, 23.5], blick: PI / 2, breite: 7, hoehe: 2.3, unten: 1.2 },
            { teil: 'regal', pos: [-29.4, 18.15], breite: 2.4, hoehe: 2.6 }, { teil: 'regal', pos: [-31.9, 18.15], breite: 2.2, hoehe: 2.6 },
            { teil: 'regal', pos: [-29.4, 28.85], blick: PI, breite: 2.4, hoehe: 2.6 }, { teil: 'kiste', pos: [-32.2, 28.4], blick: PI, farbe: 0xb34d22 },
            { teil: 'kiste', pos: [-27.4, 19.0], farbe: 0xeaa81b, breite: 0.8 },
        ],
        schilder: [{ text: 'TOOL BAY 01', farbe: '#eaa81b', pos: [-33.8, 4.35, 20.3], blick: PI / 2, w: 2.2, h: 0.5 }],
        lichter: [[-29, 4.6, 23.5, 0xfff1da, 16, 11], [-26, 4.6, 23.5, 0xdce8ff, 7, 7]],
    },
    rumms: {                                               // nach Konzeptbild 09: Ladenfront mit Warnrahmen
        name: 'Rumms Schrottbrecher', grundriss: [-34, 31, -24, 42], hoehe: 6, nurPersonal: true,
        stil: { wandTextur: 'w-rost', wandTon: 0xb0aaa4, wand: 0x8f8a86, akzent: 0xef4444, boden: 'b-stahl', kachel: 4, bodenFarbe: 0x8a8680, decke: 0x4b4744 },
        ausstattung: { rohre: true },
        figuren: [{ id: 'rumms', pos: [-26.6, 36.5], blick: PI / 2 }],
        zonen: [{ pos: [-23, 36.5], r: 2.6, text: 'Mit Rumms sprechen (Schrott-Waffen)', aktion: 'haendler:rumms' }],
        einrichtung: [
            { teil: 'theke', pos: [-25.2, 36.5], blick: PI / 2, breite: 5.2, warn: true },
            { teil: 'laserregal', pos: [-33.85, 36.5], blick: PI / 2, breite: 6 },
            { teil: 'kiste', pos: [-32.9, 31.6], farbe: 0x3a4a5e, breite: 1.1, hoehe: 0.7, tiefe: 0.7 }, { teil: 'kiste', pos: [-31.6, 31.6], farbe: 0xb34d22, breite: 0.9, hoehe: 0.6 },
            { teil: 'gasflasche', pos: [-27.3, 41.4] }, { teil: 'gasflasche', pos: [-27.8, 41.5], farbe: 0xeaa81b },
            { teil: 'warnlampe', pos: [-33.85, 40.4], y: 4.3, blick: PI / 2 },
        ],
        lichter: [[-29, 4.6, 36.5, 0xffc9a0, 26, 12], [-31, 3.5, 36.5, 0xf97316, 10, 7]],
    },
    schauraum: {
        name: 'Luxx Schiffe', grundriss: [24, 16, 100, 76], hoehe: 18,
        stil: { wandTextur: 'w-schauraum', deckeTextur: 'd-olisar', wand: 0x9aa1aa, akzent: 0xa78bfa, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x505050, licht: 'warm', look: 'depot' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        fenster: [{ seite: 'z1', bruestung: 1.2, teilung: 6 }, { seite: 'x1', bruestung: 1.2, teilung: 6 }],
        figuren: [{ id: 'luxx', pos: [25.2, 48], blick: PI / 2 }],
        zonen: [{ pos: [28.4, 48], r: 2.6, text: 'Mit Luxx sprechen (Schiffe)', aktion: 'schiffe' }],
        einrichtung: [                                     // nach Konzeptbild 25: Beratung, Lounge, Holo-Katalog
            { teil: 'theke', pos: [26.2, 48], blick: PI / 2, breite: 5, farbe: 0xe9e6df, kante: 0xd4a84a },
            { teil: 'poster', pos: [24.15, 42.6], y: 2.6, blick: PI / 2, titel: 'KEHRFIX K1', sub: 'Compact Salvage · 250.000 ★' },
            { teil: 'poster', pos: [24.15, 53.6], y: 2.6, blick: PI / 2, titel: 'BERGUNGSSCHLEPPER B1', sub: 'Towing & Salvage · 1,2 Mio ★' },
            { teil: 'sofa', pos: [26.3, 55.7], blick: PI }, { teil: 'tisch', pos: [26.3, 53.9] },
            { teil: 'holotafel', pos: [30.4, 27], blick: -PI / 2, titel: 'SCHIFFSKATALOG', zeilen: ['K1 · 250.000 ★', 'B1 · 1,2 Mio ★', 'MF-40 · 5 Mio ★'] },
            { teil: 'holotafel', pos: [30.4, 38.6], blick: -PI / 2, titel: 'LUXX KONFIGURATOR', zeilen: ['Farbe · Laderaum', 'Triebwerk · Laser', 'Ausbau folgt'] },
            { teil: 'pflanzkuebel', pos: [24.15, 45.4], blick: PI / 2, breite: 1.2 },
            { teil: 'bodentext', pos: [36, 46], blick: -PI / 2, text: 'LUXX SCHIFFE // VERTRIEBSZENTRUM DEPOT-01', breite: 8, hoehe: 0.6, farbe: 'rgba(226,232,240,.55)' },
            // Teil 2: besondere Funde aus den Gebieten an der Ostwand (Infotafel zur Raummitte)
            { teil: 'ausstellung', pos: [95.5, 22], blick: -PI / 2, fund: 'wettersat' }, { teil: 'ausstellung', pos: [95.5, 30.5], blick: -PI / 2, fund: 'funkantenne' },
            { teil: 'ausstellung', pos: [95.5, 39], blick: -PI / 2, fund: 'schallplatte' }, { teil: 'ausstellung', pos: [95.5, 47.5], blick: -PI / 2, fund: 'mondlander' },
            { teil: 'bodentext', pos: [90.5, 34.8], blick: -PI / 2, text: 'FUNDSTÜCKE AUS DEM ALL', breite: 6, hoehe: 0.5, farbe: 'rgba(196,181,253,.6)' },
        ],
        schilder: [
            { text: 'LUXX SCHIFFE', farbe: '#f8fafc', pos: [26.5, 7.2, 31], blick: -PI / 2, w: 6.5, h: 1.4, sub: 'SCHIFFSVERKAUF · NEUBESTELLUNG · UPGRADES', haengen: 10 },
            { text: 'LUXX BERATUNG', farbe: '#d4a84a', pos: [24.32, 3.5, 48], blick: PI / 2, w: 3.6, h: 0.6 },
        ],
        // Ausstellungsplätze: rund (r) oder eckig (w × d)
        schiffe: [{ schiff: 'k1', pos: [40, 32], blick: 0.65, r: 8.5 }, { schiff: 'b1', pos: [70, 35], blick: -0.55, r: 18 }, { schiff: 'mf40', pos: [62, 63.5], blick: -PI / 2, w: 62, d: 18 }],
        lichter: [[40, 15, 32, 0xe9e2ff, 60, 26], [70, 15, 35, 0xe9e2ff, 80, 32], [62, 15, 63, 0xe9e2ff, 90, 36], [90, 15, 50, 0xe9e2ff, 50, 30], [92, 7, 35, 0xfff6e8, 28, 16]],   // letztes: Fundstücke an der Ostwand
    },
    leitstelle: {                                          // nach Konzeptbild 11
        name: 'Leitstelle', grundriss: [-28, 44, -2, 66], hoehe: 10,
        stil: { wandTextur: 'w-olisar', deckeTextur: 'd-olisar', wand: 0x7c8794, akzent: 0x2ee6c5, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x4c4c4c, wandTon: 0xe8ebee, look: 'depot' },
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
        schilder: [{ text: 'LEITSTELLE – ORBITAL DEPOT 01', farbe: '#eaa81b', pos: [-27.68, 6.2, 58], blick: PI / 2, w: 8, h: 1.1, sub: 'Auftragssteuerung · Kowalski' }],
        lichter: [[-15, 9.2, 50, 0xdce8ff, 30, 20], [-15, 9.2, 61, 0xdce8ff, 30, 20], [-24, 8, 56, 0xbfdcff, 18, 14], [-5, 8, 58, 0xffe4c4, 18, 12], [-15, 4.2, 57, 0x38bdf8, 30, 12]],
    },
    aussichtsdeck: {
        name: 'Aussichtsdeck', grundriss: [4, 44, 24, 60], hoehe: 8,
        stil: { wandTextur: 'w-olisar', deckeTextur: 'd-olisar', wand: 0x8f99a6, akzent: 0x2ee6c5, boden: 'b-holzdeck', kachel: 2, bodenFarbe: 0xb8b0a6, decke: 0x4a4a4a, wandTon: 0xf0ece6, licht: 'warm', look: 'depot' },
        ausstattung: { pfeiler: true, rohre: true },
        fenster: [{ seite: 'z1', bruestung: 0, teilung: 4 }],
        gelaender: [{ von: [4, 50.5], bis: [24, 50.5], abstand: 2 }],
        schilder: [{ text: 'BLICK AUF DIE ERDE', farbe: '#a5f3fc', pos: [14, 0.75, 50.42], blick: PI, w: 1.6, h: 0.26 }],
        einrichtung: [                                     // nach Konzeptbild 23
            { teil: 'fernrohr', pos: [6.6, 49.5] }, { teil: 'fernrohr', pos: [21.4, 49.5] },
            { teil: 'infotafel', pos: [11.3, 49.6], blick: PI, titel: 'ERDE', zeilen: ['Höhe 2.700 km', 'Umlauf 92 Minuten', 'Orbit 1 · 8 Sektoren'] },
            { teil: 'infotafel', pos: [16.7, 49.6], blick: PI, titel: 'DEPOT-01', zeilen: ['Wertstoffhof Orbit 1', 'Hub · 4 Streben', '8 Landepads'] },
            { teil: 'pflanzkuebel', pos: [4.15, 47.2], blick: PI / 2, breite: 2.4 }, { teil: 'pflanzkuebel', pos: [23.85, 47.2], blick: -PI / 2, breite: 2.4 },
            { teil: 'bodentext', pos: [14, 45.2], text: 'AUSSICHTSDECK // OBSERVATION DECK', breite: 7, hoehe: 0.5, farbe: 'rgba(103,232,249,.6)' },
        ],
        lichter: [[14, 6.4, 50, 0xffeedd, 16, 14]],
    },
    quartier: {                                            // nach Konzeptbild 12: kompakte Kabine
        name: 'Quartier', grundriss: [-18, 8, -8, 16], hoehe: 3.8,
        stil: { wandTextur: 'w-olisar', wandTon: 0xefe6da, deckeTextur: 'd-olisar', wand: 0xd2c9b8, akzent: 0x5b9dff, boden: 'b-laminat', kachel: 1.5, bodenFarbe: 0x9c8f80, decke: 0x5a5a5a, licht: 'warm', look: 'depot', eigeneDecke: 'platten' },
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
        name: 'Hangar', grundriss: [6, -56, 80, 16], hoehe: 22, entfernt: true,   // Teil 3: ersetzt durch Landepads; bleibt nur als Vorlage für die alte Außenhülle
        stil: { wandTextur: 'w-hangar', wandTon: 0xc8ccc8, wand: 0x7d8783, akzent: 0x4ade80, boden: 'hangarboden', kachel: 4, bodenFarbe: 0xd8dcd8, decke: 0x7b827b },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        kraftfeld: 'x1',                                   // offene Seite zum All, durch ein Kraftfeld gesichert
        fenster: [{ seite: 'z0', von: 12, bis: 74, bruestung: 9, oben: 19, teilung: 10.3 }, { seite: 'x0', von: -50, bis: -38, bruestung: 9.6, oben: 19, teilung: 12 }, { seite: 'x0', von: -10, bis: 4, bruestung: 11, oben: 19, teilung: 14 }],
        ebenen: [{ grundriss: [10, -56, 70, -52], hoehe: 6, gelaender: [{ von: [10, -52], bis: [65.8, -52] }, { von: [68.2, -52], bis: [70, -52] }, { von: [10, -52], bis: [10, -55.9] }, { von: [70, -52], bis: [70, -55.9] }] }],
        treppen: [{ pos: [68, -43], breite: 2, stufen: 20, stufeH: 0.3, stufeT: 0.45, blick: PI }],
        einrichtung: [
            { teil: 'laufkran', pos: [43, -20], spannweite: 73, hoehe: 19.6, bahn: 28, seil: 0.9, hub: 0.6, frei: 12.8 },   // Last bleibt über geparkten Schiffen (MF-40: 11,2 m)
            { teil: 'container', pos: [37, 15.85], blick: PI, aufschrift: 'ORBIT-1' }, { teil: 'container', pos: [37, 15.85], y: 2.6, blick: PI, farbe: 0xb34d22 },
            { teil: 'container', pos: [43.4, 15.85], blick: PI, farbe: 0xb34d22, aufschrift: 'SCHROTT' }, { teil: 'container', pos: [58, 15.85], blick: PI, farbe: 0x6b7280 },
            { teil: 'container', pos: [64.4, 15.85], blick: PI, aufschrift: 'DEPOT-01' }, { teil: 'container', pos: [64.4, 15.85], y: 2.6, blick: PI, farbe: 0xeaa81b },
            { teil: 'container', pos: [30, -55.85], y: 6, aufschrift: 'ERSATZTEILE' }, { teil: 'container', pos: [50, -55.85], y: 6, farbe: 0xb34d22 },
            { teil: 'kiste', pos: [20, -55.85], y: 6, farbe: 0xeaa81b, breite: 1, hoehe: 0.8, tiefe: 0.8 },
            { teil: 'gasflasche', pos: [19.2, -46.5] }, { teil: 'gasflasche', pos: [19.7, -46.9], farbe: 0xb34d22 },
            { teil: 'bodentext', pos: [44, 0.5], text: 'ACHTUNG · FLUGBETRIEB', breite: 12, hoehe: 1.1, farbe: 'rgba(234,168,27,.7)' },
            { teil: 'bodentext', pos: [75.1, -36.6], text: 'FRACHTLAGER', breite: 6, hoehe: 0.9, farbe: 'rgba(34,211,238,.7)' },   // Teil 2: Kisten vom Versorgungsfrachter
        ],
        schilder: [
            { text: 'HANGAR – HANK & DROHNEN', farbe: '#eaa81b', pos: [24, 7.5, 15.8], blick: PI, w: 10, h: 1.4, sub: 'Landefelder · Drohnenstart' },
            { text: 'SCHROTTDEPOT', farbe: '#eaa81b', pos: [52, 7, 15.8], blick: PI, w: 6, h: 1 },
            { text: 'WERKSTATT', farbe: '#22d3ee', pos: [6.3, 9.6, -29], blick: PI / 2, w: 7, h: 1.2, sub: 'Selberbauen · eigene Schiffe' },
            { text: 'ACHTUNG – FLUGBETRIEB', farbe: '#fbbf24', pos: [40, 8.1, -55.6], blick: 0, w: 9, h: 0.9 },
        ],
        landefeld: { pos: [48, -20], r: 30 },
        figuren: [{ id: 'hank', pos: [19, 9], blick: 0 }],
        zonen: [{ pos: [19, 10.6], r: 2.6, text: 'Mit Hank sprechen (Drohnen)', aktion: 'haendler:hank' }, { pos: [48, -20], r: 12, aktion: 'landefeld' }],
        lichter: [[14, 14, 4, 0xe0ffe6, 70, 28], [48, 20, -20, 0xf0fff4, 220, 46], [14, 14, -30, 0xe0ffe6, 70, 28], [40, 18, 8, 0xe0ffe6, 80, 30], [70, 18, -45, 0xe0ffe6, 90, 34]],
    },
    // ---------- Wohnflügel (Teil 4, eigener Entwurf im Stil der Konzeptbilder) ----------
    wohnring: {                                            // Gang im Wohn- und Schwerkraftring: Kabinen, Fenster, Bänke
        name: 'Kabinengang', grundriss: [-46, 4, -20, 16], hoehe: 4.6,
        stil: { wandTextur: 'w-olisar', wandTon: 0xeceae6, deckeTextur: 'd-olisar', wand: 0xc9c3b8, akzent: 0x5b9dff, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x5a5a5a, licht: 'warm', look: 'depot', eigeneDecke: 'platten', leitlinien: 1.6 },
        ausstattung: { rohre: true },
        fenster: [{ seite: 'x0', von: 6, bis: 14, bruestung: 1.0, oben: 3.4, teilung: 2.7 }],
        einrichtung: [
            { teil: 'kabinentuer', pos: [-36.5, 15.85], blick: PI, nummer: 'W-01', name: 'Kowalski' }, { teil: 'kabinentuer', pos: [-33, 15.85], blick: PI, nummer: 'W-02', name: 'Hank' },
            { teil: 'kabinentuer', pos: [-29.5, 15.85], blick: PI, nummer: 'W-03', name: 'Luxx' }, { teil: 'kabinentuer', pos: [-26, 15.85], blick: PI, nummer: 'W-04', name: 'Werner & Rumms' },
            { teil: 'kabinentuer', pos: [-32, 4.15], nummer: 'W-05', name: 'Doc Volt' }, { teil: 'kabinentuer', pos: [-28.5, 4.15], nummer: 'W-06', name: 'frei', frei: true },
            { teil: 'kabinentuer', pos: [-25, 4.15], nummer: 'W-07', name: 'frei', frei: true },
            { teil: 'pinnwand', pos: [-22.4, 4.15], breite: 1.6 },
            { teil: 'terminal', pos: [-34.2, 4.15], text: 'KABINEN A', zeilen: ['Strebe A · Wohnen', 'Kabinen 7 · frei 2', 'Ruhezeit 22–6 Uhr'] },
            { teil: 'bank', pos: [-45.85, 8], blick: PI / 2 }, { teil: 'bank', pos: [-45.85, 12], blick: PI / 2 },
            { teil: 'pflanzkuebel', pos: [-20.15, 5.4], blick: -PI / 2, breite: 1.4 }, { teil: 'pflanzkuebel', pos: [-20.15, 14.6], blick: -PI / 2, breite: 1.4 },
            { teil: 'bodentext', pos: [-33, 9.6], text: 'KABINENGANG // STREBE A', breite: 2.9, hoehe: 0.4, farbe: 'rgba(91,157,255,.75)' },
        ],
        schilder: [
            { text: 'KRANKENSTATION', farbe: '#f87171', pos: [-40.5, 3.65, 15.8], blick: PI, w: 3.2, h: 0.5 },
            { text: 'STREBE A ►', farbe: '#e2e8f0', pos: [-20.2, 3.6, 10], blick: -PI / 2, w: 2.6, h: 0.45 },
        ],
        bewohner: [{ id: 'crew1', weg: [[-23, 10], [-43, 10]], art: 'pendel', tempo: 1.3, pause: 3 }],
        lichter: [[-40, 4.2, 10, 0xffe8cc, 14, 10], [-31, 4.2, 10, 0xffe8cc, 14, 10], [-23, 4.2, 10, 0xffe8cc, 14, 10]],
    },
    krankenstation: {                                      // Med-Bay: zwei Liegen mit Scanner, Medizinschrank, Doc Volt
        name: 'Krankenstation', grundriss: [-46, 16, -34, 30], hoehe: 4.4,
        stil: { wandTextur: 'w-olisar', wandTon: 0xf6f8fa, deckeTextur: 'd-olisar', wand: 0xe6e9ec, akzent: 0x5b9dff, boden: 'b-medboden', kachel: 4, bodenFarbe: 0xa2aab2, decke: 0x666666, look: 'depot', eigeneDecke: 'platten' },
        ausstattung: { rohre: true },
        fenster: [{ seite: 'x0', von: 19.5, bis: 26.5, bruestung: 1.1, oben: 3.2, teilung: 3.5 }],
        einrichtung: [
            { teil: 'medbett', pos: [-43.2, 29.85], blick: PI }, { teil: 'medbett', pos: [-39.2, 29.85], blick: PI },
            { teil: 'trennwand', pos: [-41.2, 28.4], blick: PI / 2, breite: 2.4 },
            { teil: 'medschrank', pos: [-34.15, 24.6], blick: -PI / 2 },
            { teil: 'terminal', pos: [-34.15, 20.8], blick: -PI / 2, text: 'MEDIZIN', zeilen: ['Astro: gesund', 'Anzug-Akku: OK', 'Nächster Check: bald'] },
            { teil: 'pflanzkuebel', pos: [-45.85, 17.4], blick: PI / 2, breite: 1.2 },
            { teil: 'bodentext', pos: [-40, 18.6], text: 'KRANKENSTATION // MED-BAY', breite: 5, hoehe: 0.5, farbe: 'rgba(248,113,113,.6)' },
        ],
        zonen: [{ pos: [-40, 23.2], r: 3, text: 'Mit Doc Volt sprechen', aktion: 'info', info: 'Doc Volt: „Alle Werte grün, Astro. Und draußen immer schön den Helm zu!“' }],
        bewohner: [{ id: 'doc', weg: [[-41.3, 25.6], [-36.8, 25.6], [-36.8, 21], [-43.6, 21]], art: 'runde', tempo: 0.8, pause: 2.5 }],
        lichter: [[-40, 4, 23, 0xf0fbff, 22, 12]],
    },
    werkstatt: {                                           // Fahrplan Schritt 7 (eigener Entwurf, ohne Bild): Montageplatz, Werkbank, Lochwand, Bau-Terminal
        name: 'Werkstatt', grundriss: [-18, -36, 6, -12], hoehe: 10,
        stil: { wandTextur: 'w-olisar-d', wandTon: 0xffffff, wand: 0x6f7a86, akzent: 0xffa22e, boden: 'b-riffel', kachel: 3, bodenFarbe: 0xc0c0c0, decke: 0x4a4a4a, deckeTextur: 'd-olisar', look: 'depot', wandArt: 'betrieb' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        fenster: [{ seite: 'x0', von: -32, bis: -16, bruestung: 1.4, oben: 7.4, teilung: 4 }],
        einrichtung: [
            { teil: 'laufkran', pos: [-6, -24], spannweite: 23, hoehe: 7.8, bahn: 9.6, seil: 1, hub: 0.5, last: false, frei: 4.2 },
            { teil: 'lochwand', pos: [-12, -12.15], blick: PI, breite: 8, hoehe: 2.6, unten: 1.1 },
            { teil: 'werkbank', pos: [-12, -13.1], blick: PI, breite: 6.5 },
            { teil: 'terminal', pos: [-2.5, -12.15], blick: PI, text: 'WERKSTATT', zeilen: ['Selberbauen aus festen Bauteilen', 'Bezahlt wird beim Bauen', 'E: Bau-Editor öffnen'] },
            { teil: 'hochregal', pos: [-14, -35.85], hoehe: 4.5, ebenen: 3 },
            { teil: 'container', pos: [-3.5, -35.83], laenge: 6.06, aufschrift: 'BAUTEILE', farbe: 0x2a5578 },
            { teil: 'kiste', pos: [-17.4, -24.5], blick: PI / 2, farbe: 0xeaa81b, breite: 1, hoehe: 0.8, tiefe: 0.8 }, { teil: 'kiste', pos: [-17.4, -24.5], y: 0.8, blick: PI / 2, farbe: 0xb34d22, breite: 0.8, hoehe: 0.6, tiefe: 0.6 },
            { teil: 'gasflasche', pos: [4.9, -14.4] }, { teil: 'feuerloescher', pos: [5.8, -21.5], blick: -PI / 2 },
            { teil: 'bodentext', pos: [-7, -16.6], text: 'WERKSTATT // SELBERBAUEN', breite: 7, hoehe: 0.7, farbe: 'rgba(255,162,46,.75)' },
        ],
        montage: { pos: [-7, -24.5], r: 6 },                 // Montageplatz: zeigt den Eigenbau als Modell
        zonen: [{ pos: [-2.5, -13.6], r: 2.6, text: 'Werkstatt: eigenes Schiff bauen', aktion: 'werkstatt' }, { pos: [-7, -24.5], r: 7.5, text: 'Am Montageplatz bauen', aktion: 'werkstatt' }],
        schilder: [{ text: 'WERKSTATT – SELBERBAUEN', farbe: '#ffa22e', pos: [5.68, 6.6, -29], blick: -PI / 2, w: 8, h: 1.2, sub: 'Feste Bauteile · eigene Schiffe' }],
        bewohner: [{ id: 'schrauber', weg: [[-15, -15.8], [-1.5, -15.8], [-1.5, -17.5]], art: 'pendel', tempo: 1, pause: 2.2 }],
        lichter: [[-7, 9.4, -24.5, 0xe0f2ff, 60, 22], [-12, 9.4, -15, 0xfff1da, 30, 14]],
    },
    lager: {                                               // Hochregale, Container, Fracht-Roboter
        name: 'Lager', grundriss: [-46, -12, -28, 4], hoehe: 9,
        stil: { wandTextur: 'w-olisar-d', wandTon: 0xffffff, wand: 0x8f969c, akzent: 0x5fe08a, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x484848, deckeTextur: 'd-olisar', look: 'depot', wandArt: 'betrieb' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        einrichtung: [
            { teil: 'hochregal', pos: [-42.5, -11.85] }, { teil: 'hochregal', pos: [-37.7, -11.85] }, { teil: 'hochregal', pos: [-32.9, -11.85] },
            { teil: 'hochregal', pos: [-39.4, -5.2], hoehe: 4.5, ebenen: 2 }, { teil: 'hochregal', pos: [-34.6, -5.2], hoehe: 4.5, ebenen: 2 },
            { teil: 'hochregal', pos: [-39.4, -5.2], blick: PI, hoehe: 4.5, ebenen: 2 }, { teil: 'hochregal', pos: [-34.6, -5.2], blick: PI, hoehe: 4.5, ebenen: 2 },
            { teil: 'container', pos: [-30.5, 3.85], blick: PI, laenge: 4.2, aufschrift: 'LAGER' },
            { teil: 'kiste', pos: [-44.6, 3.85], blick: PI, farbe: 0xeaa81b, breite: 1, hoehe: 0.8, tiefe: 0.8 }, { teil: 'kiste', pos: [-44.6, 3.85], y: 0.8, blick: PI, farbe: 0xb34d22, breite: 0.8, hoehe: 0.6, tiefe: 0.6 },
            { teil: 'bodentext', pos: [-37, 0.6], text: 'LAGER // FRACHTUMSCHLAG', breite: 6, hoehe: 0.6, farbe: 'rgba(95,224,138,.75)' },
        ],
        schilder: [                                        // Teil 2: Durchgänge zu Hydrokultur-Garten und Maschinenraum
            { text: 'HYDROKULTUR', farbe: '#86efac', pos: [-28.32, 4.4, -4], blick: -PI / 2, w: 3.4, h: 0.55 },
            { text: 'MASCHINENRAUM', farbe: '#67e8f9', pos: [-45.68, 4.4, -5], blick: PI / 2, w: 3.8, h: 0.55 },
        ],
        bewohner: [{ id: 'frachtbot', weg: [[-44, -1.5], [-30, -1.5], [-30, -8.6], [-44, -8.6]], art: 'runde', tempo: 1.6, pause: 1.5 }],
        lichter: [[-37, 8.4, -1.5, 0xfff1da, 40, 16], [-37, 8.4, -8.6, 0xfff1da, 40, 16]],
    },
    // ---------- Teil 2 (T2-3): Räume für die Stations-Module (eigener Entwurf) ----------
    garten: {                                              // Hydrokultur-Garten: Pflanzregale unter violettem Licht, wächst mit der Ausbaustufe
        name: 'Hydrokultur-Garten', grundriss: [-28, -30, -18, 4], hoehe: 6,
        stil: { wandTextur: 'w-olisar', wandTon: 0xe6efe6, deckeTextur: 'd-olisar', wand: 0xd5ddd5, akzent: 0x5fe08a, boden: 'b-gummi', kachel: 2, bodenFarbe: 0x7f9a84, decke: 0x5a5a5a, licht: 'warm', look: 'depot', eigeneDecke: 'platten' },
        ausstattung: { rohre: true },
        einrichtung: [
            { teil: 'hydroregal', pos: [-23, -9], blick: PI / 2, breite: 5, modul: 'hydro', ab: 1 }, { teil: 'hydroregal', pos: [-18.15, -9], blick: -PI / 2, breite: 5, tiefe: 1, wand: true, modul: 'hydro', ab: 1 },
            { teil: 'hydroregal', pos: [-27.85, -11], blick: PI / 2, breite: 4, tiefe: 1, wand: true, modul: 'hydro', ab: 1 },
            { teil: 'hydroregal', pos: [-23, -15], blick: PI / 2, breite: 5, modul: 'hydro', ab: 2 }, { teil: 'hydroregal', pos: [-18.15, -15], blick: -PI / 2, breite: 5, tiefe: 1, wand: true, modul: 'hydro', ab: 2 },
            { teil: 'hydroregal', pos: [-27.85, -15], blick: PI / 2, breite: 5, tiefe: 1, wand: true, modul: 'hydro', ab: 2 },
            { teil: 'hydroregal', pos: [-23, -21], blick: PI / 2, breite: 5, modul: 'hydro', ab: 3 }, { teil: 'hydroregal', pos: [-18.15, -21], blick: -PI / 2, breite: 5, tiefe: 1, wand: true, modul: 'hydro', ab: 3 },
            { teil: 'hydroregal', pos: [-27.85, -21], blick: PI / 2, breite: 5, tiefe: 1, wand: true, modul: 'hydro', ab: 3 },
            { teil: 'hydroregal', pos: [-23, -27], blick: PI / 2, breite: 5, modul: 'hydro', ab: 4 }, { teil: 'hydroregal', pos: [-18.15, -27], blick: -PI / 2, breite: 5, tiefe: 1, wand: true, modul: 'hydro', ab: 4 },
            { teil: 'hydroregal', pos: [-27.85, -27], blick: PI / 2, breite: 5, tiefe: 1, wand: true, modul: 'hydro', ab: 4 },
            { teil: 'terminal', pos: [-23, 3.85], blick: PI, text: 'HYDROKULTUR', zeilen: ['Ausbau bei Kowalski: 4 Stufen', 'Je Stufe +1 Portion/min', 'Braucht Strom und Wasser'] },
            { teil: 'pflanzkuebel', pos: [-27.85, 2], blick: PI / 2, breite: 1.4 }, { teil: 'pflanzkuebel', pos: [-18.15, 2], blick: -PI / 2, breite: 1.4 },
            { teil: 'bodentext', pos: [-23, -3.6], text: 'HYDROKULTUR-GARTEN', breite: 5, hoehe: 0.55, farbe: 'rgba(134,239,172,.6)' },
        ],
        lichter: [[-23, 5.6, -1, 0xfff1da, 14, 10], [-23, 5.6, -12, 0xf5e1ff, 22, 13], [-23, 5.6, -24, 0xf5e1ff, 22, 13]],
    },
    maschinen: {                                           // Maschinenraum: Reaktor, Akkuschränke, Wassertanks – je nach Ausbaustufe
        name: 'Maschinenraum', grundriss: [-68, -14, -46, 4], hoehe: 9,
        stil: { wandTextur: 'w-olisar-d', wandTon: 0xffffff, wand: 0x6f7a86, akzent: 0x5fe08a, boden: 'b-riffel', kachel: 3, bodenFarbe: 0xc0c0c0, decke: 0x444444, deckeTextur: 'd-olisar', look: 'depot', wandArt: 'betrieb' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        einrichtung: [
            { teil: 'reaktor', pos: [-60, -6], radius: 2.4, hoehe: 7, modul: 'reaktor', ab: 1 },
            { teil: 'reaktor', pos: [-52.5, -10.2], radius: 1.5, hoehe: 5, modul: 'reaktor', ab: 2 }, { teil: 'reaktor', pos: [-52.5, 0.2], radius: 1.5, hoehe: 5, modul: 'reaktor', ab: 3 },
            { teil: 'batterieschrank', pos: [-66, 3.85], blick: PI, modul: 'batterie', ab: 1 }, { teil: 'batterieschrank', pos: [-63.2, 3.85], blick: PI, modul: 'batterie', ab: 2 },
            { teil: 'batterieschrank', pos: [-60.4, 3.85], blick: PI, modul: 'batterie', ab: 3 }, { teil: 'batterieschrank', pos: [-57.6, 3.85], blick: PI, modul: 'batterie', ab: 4 },
            { teil: 'wassertank', pos: [-67.85, -11.2], blick: PI / 2, modul: 'recycler', ab: 1 }, { teil: 'wassertank', pos: [-67.85, -6.4], blick: PI / 2, modul: 'recycler', ab: 2 },
            { teil: 'wassertank', pos: [-67.85, -1.6], blick: PI / 2, modul: 'recycler', ab: 3 },
            { teil: 'schmelzofen', pos: [-59, -13.85], modul: 'raffinerie', ab: 1 },                         // T2-5
            { teil: 'terminal', pos: [-50, 3.85], blick: PI, text: 'MASCHINENRAUM', zeilen: ['Reaktor · Akkus · Wasser-Recycler', 'Ausbau bei Kowalski', 'Kein Zutritt ohne Helm'] },
            { teil: 'feuerloescher', pos: [-46.6, -12.4], blick: -PI / 2 }, { teil: 'gasflasche', pos: [-47, 2.6] },
            { teil: 'bodentext', pos: [-56, -1.8], text: 'MASCHINENRAUM // ENERGIE', breite: 6, hoehe: 0.6, farbe: 'rgba(95,224,138,.75)' },
        ],
        lichter: [[-57, 8.4, -5, 0xe0f2ff, 50, 18], [-50, 8.4, -5, 0xfff1da, 20, 12]],
    },
};

// ---------- Teil 3: die neue Station ----------
// Lage der Vorlagen: d = Verschiebung [x, z], y0 = Bodenhöhe der Etage. Räume, die schon nebeneinander lagen, behalten ihre Türen.
// Teil 7: fünf Decks übereinander, verbunden durch den Aufzug (Treppe weiter zwischen Haupt- und Oberdeck). Index = Etage; 0 und 1 wie bisher, die neuen Decks darunter.
export const ETAGEN = [0, 6.6, -8.5, -21.5, -42.5];                  // Hauptdeck, Oberdeck, Wohndeck, Betriebsdeck, Luxx-Deck
export const DECKNAMEN = ['Hauptdeck', 'Oberdeck', 'Wohndeck', 'Betriebsdeck', 'Luxx Schiffe'];
export const LAGE = {
    atrium: { d: [0, 270] }, werner: { d: [0, 268] }, rumms: { d: [0, 272] },
    schleuse: { d: [29, 281] }, gang: { d: [29, 281] },
    leitstelle: { d: [0, 276], y0: ETAGEN[1] }, aussichtsdeck: { d: [0, 276], y0: ETAGEN[1] },
    wohnring: { d: [21, 268], y0: ETAGEN[2] }, krankenstation: { d: [21, 268], y0: ETAGEN[2] }, quartier: { d: [-8, 256], y0: ETAGEN[2] },
    lager: { d: [13, 292], y0: ETAGEN[3] }, garten: { d: [13, 292], y0: ETAGEN[3] }, maschinen: { d: [41, 310], y0: ETAGEN[3] }, werkstatt: { d: [7, 350], y0: ETAGEN[3] },
    schauraum: { d: [-62, 254], y0: ETAGEN[4] },
};
// Teil 3 (T3-7): Innen-Look wie Port Olisar – helle Paneele, Graphitboden, Deckenkassetten, Voute mit Lichtband, Lichtlisenen (look: 'olisar')
const GANG_STIL = { wandTextur: 'w-olisar', wandTon: 0xf2f1ee, deckeTextur: 'd-olisar', wand: 0xd8dad3, akzent: 0x38bdf8, boden: 'b-olisar', kachel: 4, bodenFarbe: 0xffffff, decke: 0x5e5e5e, look: 'olisar' };
// Teil 5: neuer Look der Gänge (js/depot.js), je Strebe eine Kennfarbe und ein Bereichsname für den Aufdruck an der Wand
const DEPOT_STIL = (akzent, bereich) => ({ ...GANG_STIL, look: 'depot', akzent, bereich });
const LOUNGE_STIL = akzent => ({ ...GANG_STIL, look: 'depot', akzent, boden: 'b-epoxy', bodenFarbe: 0xffffff, licht: 'warm', eigeneDecke: true });   // Teil 5: Wände, Decke und Sitzinseln aus js/depot.js
const SCHLEUSE_STIL = akzent => ({ wandTextur: 'w-olisar-d', wandTon: 0xffffff, deckeTextur: 'd-olisar', wand: 0xb4bac2, akzent, boden: 'gitter', kachel: 1, bodenFarbe: 0xc9ced6, decke: 0x4a4a4a, look: 'depot' });
const gangLichter = (x0, z0, x1, z1) => { const L = [], lang = x1 - x0 > z1 - z0, n = Math.max(2, Math.round((lang ? x1 - x0 : z1 - z0) / 9));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; L.push([lang ? x0 + (x1 - x0) * t : (x0 + x1) / 2, 4.0, lang ? (z0 + z1) / 2 : z0 + (z1 - z0) * t, i % 2 ? 0xffe6c8 : 0xe9f0ff, 8, 9]); } return L; };
// Landepads außen (Mitte in Stationskoordinaten); das eigene Schiff steht auf C2 und ist durch das Fenster der Lounge C zu sehen
export const PADS = {
    A1: { pos: [-26, 375], groesse: 24 }, A2: { pos: [34, 383], groesse: 40 },
    B1: { pos: [-34, 217], groesse: 40 }, B2: { pos: [26, 225], groesse: 24 },
    C1: { pos: [-84, 334], groesse: 50 }, C2: { pos: [-80, 266], groesse: 40 },
    D1: { pos: [84, 334], groesse: 50, lang: { laengs: true, versatz: [5, 0] } }, D2: { pos: [74, 274], groesse: 24 },
};
const asop = (pad, pos, blick) => ({ teil: 'terminal', pos, blick, text: 'ASOP · PAD ' + pad, zeilen: ['Schiff rufen · starten', 'Schiff einlagern', 'Landehilfe an'] });
const asopZone = (pad, pos) => ({ pos, r: 2.2, aktion: 'landefeld', pad });
const padSchleuse = (pad, grundriss, tuerSeite) => ({ name: 'Schleuse Pad ' + pad, neu: true, grundriss, hoehe: 4, stil: SCHLEUSE_STIL({ A: 0x5b9dff, B: 0x5fe08a, C: 0xffa22e, D: 0x2ee6c5 }[pad[0]]), pad, tuerSeite,
    zonen: [{ pos: [(grundriss[0] + grundriss[2]) / 2, (grundriss[1] + grundriss[3]) / 2], r: 2.4, text: `Schleuse zu Pad ${pad}`, aktion: 'info', info: `Pad ${pad}: Die Außentür geht auf, wenn du davorstehst. Draußen gilt Schwerkraft, die Luft kommt aus dem Anzug – über den Rand des Pads schwebst du ins All.` }],
    lichter: [[(grundriss[0] + grundriss[2]) / 2, 3.5, (grundriss[1] + grundriss[3]) / 2, 0x9fd8ff, 10, 8]] });
Object.assign(RAEUME, {
    // Hub: Treppenhaus vom Atrium hinauf zur Galerie, von dort Leitstelle und Aussichtsdeck (Obergeschoss)
    treppenhaus: { name: 'Treppenhaus', neu: true, grundriss: [-24, 314, -12, 321], hoehe: 6, stil: DEPOT_STIL(0x2ee6c5),
        deckenloch: [-23.34, 317.3, -18.2, 319.7],
        treppen: [{ pos: [-14.1, 317.3], breite: 2.4, stufen: 22, stufeH: 0.3, stufeT: 0.42, blick: -PI / 2, m: 'depotStufe', kanteM: 'depotKante' }],
        schilder: [{ text: 'GALERIE · LEITSTELLE ▲', farbe: '#93c5fd', pos: [-18, 2.6, 314.28], blick: 0, w: 4.4, h: 0.5 }],
        lichter: [[-15, 5.4, 316.5, 0xe9f0ff, 6, 9], [-21, 5.4, 316.5, 0xe9f0ff, 6, 9]] },
    galerie: { name: 'Galerie', neu: true, grundriss: [-28, 314, 24, 320], hoehe: 4, y0: ETAGEN[1], stil: { ...GANG_STIL, look: 'depot', akzent: 0x2ee6c5, boden: 'b-epoxy' },
        bodenloch: [-23.34, 317.3, -18.2, 319.7],
        gelaender: [{ von: [-23.34, 317.15], bis: [-18.05, 317.15], abstand: 1.2 }, { von: [-18.05, 317.15], bis: [-18.05, 319.85], abstand: 1 }, { von: [-23.34, 319.85], bis: [-18.05, 319.85], abstand: 1.2 }],
        einrichtung: [{ teil: 'bank', pos: [-0.5, 314.4] }, { teil: 'pflanzkuebel', pos: [3, 314.2], breite: 1.4 }, { teil: 'pflanzkuebel', pos: [23.8, 317], blick: -PI / 2, breite: 1.4 },
            { teil: 'bodentext', pos: [-8, 317], text: 'GALERIE // OBERGESCHOSS', breite: 5, hoehe: 0.5, farbe: 'rgba(147,197,253,.55)' }],
        schilder: [{ text: 'LEITSTELLE ►', farbe: '#93c5fd', pos: [-22.2, 2.6, 319.7], blick: PI, w: 3.4, h: 0.5 }, { text: '◄ AUSSICHTSDECK', farbe: '#a5f3fc', pos: [1, 2.6, 319.7], blick: PI, w: 3.6, h: 0.5 }],
        lichter: [[-20, 3.5, 317, 0xffeedd, 8, 10], [-6, 3.5, 317, 0xffeedd, 8, 10], [10, 3.5, 317, 0xffeedd, 8, 10]] },
    // Strebe A (Norden): Wohnen, Eingang zu Luxx
    gangA: { name: 'Strebe A', neu: true, grundriss: [18, 314, 24, 380], hoehe: 4.5, stil: DEPOT_STIL(0x5b9dff, 'WOHNEN'), lichter: gangLichter(18, 314, 24, 380),
        schilder: [{ text: 'LUXX SCHIFFE ►', farbe: '#c4b5fd', pos: [23.32, 3.25, 331], blick: -PI / 2, w: 3.6, h: 0.5 }, { text: '◄ KABINEN · QUARTIER', farbe: '#e2e8f0', pos: [18.68, 3.25, 336], blick: PI / 2, w: 3.8, h: 0.5 },
            { text: 'LOUNGE A · PADS A1 A2', farbe: '#38bdf8', pos: [21, 3.6, 379.25], blick: PI, w: 4.6, h: 0.5 }] },
    loungeA: { name: 'Lounge A', neu: true, grundriss: [8, 380, 34, 396], hoehe: 5, stil: LOUNGE_STIL(0x5b9dff),
        fenster: [{ seite: 'z1', von: 10, bis: 32, bruestung: 0.5, oben: 4.4, teilung: 3.6 }],
        einrichtung: [asop('A1', [10.5, 380.15], 0), asop('A2', [31.5, 380.15], 0),
            { teil: 'bodentext', pos: [21, 384], blick: PI, text: 'LOUNGE A // PADS A1 · A2', breite: 3.3, hoehe: 0.4, farbe: 'rgba(91,157,255,.75)' }],
        zonen: [asopZone('A1', [10.5, 381.6]), asopZone('A2', [31.5, 381.6])],
        lichter: [[15, 3.9, 388, 0xffe2c4, 26, 16], [27, 3.9, 388, 0xffe2c4, 26, 16]] },
    padA1: padSchleuse('A1', [2, 385, 8, 391], 'x0'), padA2: padSchleuse('A2', [34, 385, 40, 391], 'x1'),
    // Strebe B (Süden): Versorgung
    gangB: { name: 'Strebe B', neu: true, grundriss: [-3, 200, 3, 286], hoehe: 4.5, stil: DEPOT_STIL(0x5fe08a, 'VERSORGUNG'), lichter: gangLichter(-3, 200, 3, 286),
        schilder: [{ text: '◄ HYDROKULTUR · LAGER', farbe: '#86efac', pos: [-2.32, 3.25, 236.75], blick: PI / 2, w: 3.4, h: 0.5 }, { text: 'FRACHTLAGER ►', farbe: '#22d3ee', pos: [2.32, 3.25, 235], blick: -PI / 2, w: 3.4, h: 0.5 },
            { text: 'LOUNGE B · PADS B1 B2', farbe: '#38bdf8', pos: [0, 3.6, 200.75], blick: 0, w: 4.6, h: 0.5 }] },
    frachtlager: { name: 'Frachtlager', neu: true, grundriss: [3, 220, 27, 250], hoehe: 8, stil: { wandTextur: 'w-olisar-d', wandTon: 0xffffff, wand: 0x8f969c, akzent: 0x5fe08a, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x484848, deckeTextur: 'd-olisar', look: 'depot', wandArt: 'betrieb', stellplaetze: [[-9, -4, 6, 5], [-9, 3, 6, 5], [9, -4, 6, 5]]},
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        einrichtung: [{ teil: 'container', pos: [26.85, 226], blick: -PI / 2, aufschrift: 'ORBIT-1' }, { teil: 'container', pos: [26.85, 226], y: 2.6, blick: -PI / 2, farbe: 0xb34d22 },
            { teil: 'container', pos: [26.85, 244], blick: -PI / 2, aufschrift: 'DEPOT-01' }, { teil: 'hochregal', pos: [12, 249.85], blick: PI }, { teil: 'hochregal', pos: [18, 249.85], blick: PI }, { teil: 'hochregal', pos: [15, 220.15] }, { teil: 'hochregal', pos: [20, 220.15] },
            { teil: 'terminal', pos: [8, 220.15], text: 'FRACHTLAGER', zeilen: ['Versorgungsfrachter: Pad B1', 'Kisten kommen hier an', 'Bestellen bei Kowalski'] },
            { teil: 'bodentext', pos: [15, 225], text: 'FRACHTLAGER', breite: 6, hoehe: 0.9, farbe: 'rgba(95,224,138,.75)' }],
        modelle: [{ modell: 'test-kiste', pos: [21, 236], blick: 0 }],
        lichter: [[10, 7.4, 228, 0xfff1da, 34, 16], [20, 7.4, 242, 0xfff1da, 34, 16]] },
    loungeB: { name: 'Lounge B', neu: true, grundriss: [-13, 184, 13, 200], hoehe: 5, stil: LOUNGE_STIL(0x5fe08a),
        fenster: [{ seite: 'z0', von: -11, bis: 11, bruestung: 0.5, oben: 4.4, teilung: 3.6 }],
        einrichtung: [asop('B1', [-10.5, 199.85], PI), asop('B2', [10.5, 199.85], PI),
            { teil: 'bodentext', pos: [0, 196], text: 'LOUNGE B // PADS B1 · B2', breite: 3.3, hoehe: 0.4, farbe: 'rgba(95,224,138,.75)' }],
        zonen: [asopZone('B1', [-10.5, 198.4]), asopZone('B2', [10.5, 198.4])],
        lichter: [[-6, 3.9, 192, 0xffe2c4, 26, 16], [6, 3.9, 192, 0xffe2c4, 26, 16]] },
    padB1: padSchleuse('B1', [-19, 189, -13, 195], 'x0'), padB2: padSchleuse('B2', [13, 189, 19, 195], 'x1'),
    // Strebe C (Westen): Werft – Werkstatt, Hank, Blick auf das eigene Schiff
    gangC: { name: 'Strebe C', neu: true, grundriss: [-110, 297, -24, 303], hoehe: 4.5, stil: DEPOT_STIL(0xffa22e, 'WERFT'), lichter: gangLichter(-110, 297, -24, 303),
        schilder: [{ text: 'WERKSTATT', farbe: '#22d3ee', pos: [-51, 3.25, 302.32], blick: PI, w: 3, h: 0.5 }, { text: 'DROHNENBUCHT · HANK', farbe: '#eaa81b', pos: [-49, 3.25, 297.68], blick: 0, w: 4.4, h: 0.5 },
            { text: 'LOUNGE C · PADS C1 C2', farbe: '#38bdf8', pos: [-109.25, 3.6, 300], blick: PI / 2, w: 4.6, h: 0.5 }] },
    drohnenbucht: { name: 'Drohnenbucht', neu: true, grundriss: [-60, 280, -36, 297], hoehe: 8, stil: { wandTextur: 'w-olisar-d', wandTon: 0xffffff, wand: 0x7d8783, akzent: 0xffa22e, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x4a4a4a, deckeTextur: 'd-olisar', look: 'depot', wandArt: 'betrieb' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        drohnenplaetze: { x0: -57, z0: 294, dx: 3.6, dz: -4.6, spalten: 6 },
        figuren: [{ id: 'hank', pos: [-38.5, 288], blick: -PI / 2 }],
        zonen: [{ pos: [-40.2, 288], r: 2.6, text: 'Mit Hank sprechen (Drohnen)', aktion: 'haendler:hank' }],
        einrichtung: [{ teil: 'theke', pos: [-37.4, 288], blick: -PI / 2, breite: 4.4 }, { teil: 'kiste', pos: [-36.6, 281], farbe: 0xeaa81b }, { teil: 'kiste', pos: [-37.8, 281], farbe: 0xb34d22 },
            { teil: 'gasflasche', pos: [-59.2, 281] }, { teil: 'bodentext', pos: [-50, 283.2], text: 'DROHNENBUCHT // HANK', breite: 6, hoehe: 0.6, farbe: 'rgba(255,162,46,.75)' }],
        schilder: [{ text: 'HANK & DROHNEN', farbe: '#eaa81b', pos: [-36.32, 5, 288], blick: -PI / 2, w: 5, h: 0.9, sub: 'Drohnen · Reparatur · Bergung' }],
        lichter: [[-50, 7.4, 288, 0xe0ffe6, 40, 18], [-40, 7.4, 288, 0xe0ffe6, 24, 12]] },
    loungeC: { name: 'Lounge C', neu: true, grundriss: [-126, 287, -110, 313], hoehe: 5, stil: LOUNGE_STIL(0xffa22e),
        fenster: [{ seite: 'x0', von: 289, bis: 311, bruestung: 0.5, oben: 4.4, teilung: 3.6 }],
        einrichtung: [asop('C1', [-110.15, 309.5], -PI / 2), asop('C2', [-110.15, 290.5], -PI / 2),
            { teil: 'bodentext', pos: [-114, 300], blick: PI / 2, text: 'LOUNGE C // PADS C1 · C2', breite: 3.3, hoehe: 0.4, farbe: 'rgba(255,162,46,.75)' }],
        zonen: [asopZone('C1', [-111.6, 309.5]), asopZone('C2', [-111.6, 290.5])],
        lichter: [[-118, 3.9, 294, 0xffe2c4, 26, 16], [-118, 3.9, 306, 0xffe2c4, 26, 16]] },
    padC1: padSchleuse('C1', [-121, 313, -115, 319], 'z1'), padC2: padSchleuse('C2', [-121, 281, -115, 287], 'z0'),
    // Strebe D (Osten): Wertstoffhof – Annahme, Schleuse 1 für Ausflüge im Anzug
    gangD: { name: 'Strebe D', neu: true, grundriss: [24, 297, 110, 303], hoehe: 4.5, stil: DEPOT_STIL(0x2ee6c5, 'WERTSTOFFHOF'), lichter: gangLichter(24, 297, 110, 303),
        schilder: [{ text: 'SCHLEUSE 1 · ANZUG', farbe: '#f97316', pos: [43, 3.25, 297.68], blick: 0, w: 4, h: 0.5 }, { text: 'WERTSTOFF-ANNAHME', farbe: '#86efac', pos: [69, 3.25, 302.32], blick: PI, w: 3.8, h: 0.5 },
            { text: 'LOUNGE D · PADS D1 D2', farbe: '#38bdf8', pos: [109.25, 3.6, 300], blick: -PI / 2, w: 4.6, h: 0.5 }] },
    annahme: { name: 'Wertstoff-Annahme', neu: true, grundriss: [56, 303, 84, 315], hoehe: 5, stil: { wandTextur: 'w-olisar-d', wandTon: 0xffffff, wand: 0x6f7a86, akzent: 0x2ee6c5, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x444444, deckeTextur: 'd-olisar', look: 'depot', wandArt: 'betrieb' },
        ausstattung: { rohre: true },
        einrichtung: [{ teil: 'konsole', pos: [62, 314.6], blick: PI, breite: 2.4, schirme: 2 }, { teil: 'konsole', pos: [70, 314.6], blick: PI, breite: 2.4, schirme: 2, arten: ['radar', 'welle'] }, { teil: 'konsole', pos: [78, 314.6], blick: PI, breite: 2.4, schirme: 2 },
            { teil: 'stuhl', pos: [62, 313.2] }, { teil: 'stuhl', pos: [70, 313.2] },
            { teil: 'terminal', pos: [83.85, 309], blick: -PI / 2, text: 'ANNAHME', zeilen: ['4 Abgabeports · außen', 'Brecher läuft', 'Zahlung sofort'] },
            { teil: 'container', pos: [59, 303.2], laenge: 4.2, aufschrift: 'SCHROTT', farbe: 0xb34d22 },
            { teil: 'bodentext', pos: [70, 308], text: 'WERTSTOFF-ANNAHME // PORTS 1–4', breite: 7, hoehe: 0.6, farbe: 'rgba(46,230,197,.75)' }],
        lichter: [[64, 4.4, 309, 0xe0f2ff, 20, 12], [76, 4.4, 309, 0xe0f2ff, 20, 12]] },
    loungeD: { name: 'Lounge D', neu: true, grundriss: [110, 287, 126, 313], hoehe: 5, stil: LOUNGE_STIL(0x2ee6c5),
        fenster: [{ seite: 'x1', von: 289, bis: 311, bruestung: 0.5, oben: 4.4, teilung: 3.6 }],
        einrichtung: [asop('D1', [110.15, 309.5], PI / 2), asop('D2', [110.15, 290.5], PI / 2),
            { teil: 'bodentext', pos: [114, 300], blick: -PI / 2, text: 'LOUNGE D // PADS D1 · D2', breite: 3.3, hoehe: 0.4, farbe: 'rgba(46,230,197,.75)' }],
        zonen: [asopZone('D1', [111.6, 309.5]), asopZone('D2', [111.6, 290.5])],
        lichter: [[118, 3.9, 294, 0xffe2c4, 26, 16], [118, 3.9, 306, 0xffe2c4, 26, 16]] },
    padD1: padSchleuse('D1', [115, 313, 121, 319], 'z1'), padD2: padSchleuse('D2', [115, 281, 121, 287], 'z0'),
});
// Teil 7: kompakter Aufbau – die neuen Räume rücken an den Hub, der Betrieb zieht ein Deck tiefer
const versetze = (id, dx, dz, y0 = 0) => { const r = RAEUME[id], p = q => { q[0] += dx; q[1] += dz; }; r.y0 = y0; r.grundriss = [r.grundriss[0] + dx, r.grundriss[1] + dz, r.grundriss[2] + dx, r.grundriss[3] + dz];
    for (const k of ['einrichtung', 'zonen', 'figuren', 'modelle']) (r[k] || []).forEach(e => p(e.pos)); (r.schilder || []).forEach(e => { e.pos[0] += dx; e.pos[2] += dz; }); (r.lichter || []).forEach(l => { l[0] += dx; l[2] += dz; });
    (r.fenster || []).forEach(f => { if (f.von != null) { const d = f.seite[0] === 'z' ? dx : dz; f.von += d; f.bis += d; } }); if (r.drohnenplaetze) { r.drohnenplaetze.x0 += dx; r.drohnenplaetze.z0 += dz; } };
versetze('loungeA', -21, -46); versetze('loungeB', 0, 66); versetze('loungeC', 76, 0); versetze('loungeD', -76, 0); versetze('drohnenbucht', 33, -11); versetze('frachtlager', -2, 55, ETAGEN[3]);
const kurz = (id, g, schilder) => { const r = RAEUME[id]; r.grundriss = g; r.lichter = gangLichter(...g); r.schilder = schilder; };
kurz('gangA', [-3, 314, 3, 334], [{ text: 'LOUNGE A · PADS A1 A2', farbe: '#38bdf8', pos: [0, 3.6, 333.25], blick: PI, w: 4.6, h: 0.5 }]);
kurz('gangB', [-3, 266, 3, 286], [{ text: 'LOUNGE B · PADS B1 B2', farbe: '#38bdf8', pos: [0, 3.6, 266.75], blick: 0, w: 4.6, h: 0.5 }]);
kurz('gangC', [-34, 297, -24, 303], [{ text: 'LOUNGE C · PADS C1 C2', farbe: '#38bdf8', pos: [-33.25, 3.6, 300], blick: PI / 2, w: 4.6, h: 0.5 }]);
kurz('gangD', [24, 297, 34, 303], [{ text: 'LOUNGE D · PADS D1 D2', farbe: '#38bdf8', pos: [33.25, 3.6, 300], blick: -PI / 2, w: 4.6, h: 0.5 }]);
Object.assign(RAEUME, {
    gangV: { name: 'Betriebsgang', neu: true, y0: ETAGEN[3], grundriss: [-5, 282, 1, 314], hoehe: 4.5, stil: DEPOT_STIL(0x5fe08a, 'BETRIEB'), lichter: gangLichter(-5, 282, 1, 314) },
    padA1: padSchleuse('A1', [-19, 344, -13, 350], 'z1'), padA2: padSchleuse('A2', [13, 344, 19, 350], 'z1'),
    padB1: padSchleuse('B1', [-19, 250, -13, 256], 'z0'), padB2: padSchleuse('B2', [13, 250, 19, 256], 'z0'),
    padC1: padSchleuse('C1', [-50, 313, -44, 319], 'x0'), padC2: padSchleuse('C2', [-50, 281, -44, 287], 'x0'),
    padD1: padSchleuse('D1', [44, 313, 50, 319], 'x1'), padD2: padSchleuse('D2', [44, 281, 50, 287], 'x1'),
});
{ const A = RAEUME.annahme; A.grundriss = [3, 274, 23, 286];
  A.einrichtung = [{ teil: 'konsole', pos: [8, 274.4], blick: 0, breite: 2.4, schirme: 2 }, { teil: 'konsole', pos: [18, 274.4], blick: 0, breite: 2.4, schirme: 2, arten: ['radar', 'welle'] }, { teil: 'stuhl', pos: [8, 275.8], blick: PI }, { teil: 'stuhl', pos: [18, 275.8], blick: PI },
    { teil: 'terminal', pos: [22.85, 280], blick: -PI / 2, text: 'ANNAHME', zeilen: ['4 Abgabeports · außen', 'Brecher läuft', 'Zahlung sofort'] }, { teil: 'container', pos: [6, 285.8], blick: PI, laenge: 4.2, aufschrift: 'SCHROTT', farbe: 0xb34d22 },
    { teil: 'bodentext', pos: [13, 280], blick: PI, text: 'WERTSTOFF-ANNAHME // PORTS 1–4', breite: 7, hoehe: 0.6, farbe: 'rgba(46,230,197,.75)' }];
  A.lichter = [[8, 4.4, 280, 0xe0f2ff, 20, 12], [18, 4.4, 280, 0xe0f2ff, 20, 12]]; }
// Aufzug: je Deck eine Kabine; Tür zu, Fahrt, Tür auf (die Kabinen liegen dort, wo das Deck sie braucht)
export const AUFZUG = { zeit: 5, kabinen: [] };
for (const [e, g, seite] of [[0, [-10.5, 314, -6.5, 318], 'z0'], [1, [24, 315, 28, 319], 'x0'], [2, [1, 276, 5, 280], 'x0'], [3, [-4, 278, 0, 282], 'z1'], [4, [-42, 283, -38, 287], 'x1']]) { const id = 'aufzug' + e;
    RAEUME[id] = { name: 'Aufzug', neu: true, y0: ETAGEN[e], grundriss: g, hoehe: 3.2, stil: SCHLEUSE_STIL(0x2ee6c5), lichter: [[(g[0] + g[2]) / 2, 2.9, (g[1] + g[3]) / 2, 0xe9f0ff, 8, 7]] }; AUFZUG.kabinen.push({ id, etage: e, g, seite }); }
// Café an der Nordwand rückt nach Osten, die Mitte gehört jetzt Strebe A
{ const A = RAEUME.atrium, C = new Set(['cafetheke', 'hocker', 'saeule', 'sitzecke']); for (const e of A.einrichtung) if (C.has(e.teil)) e.pos[0] += 13.5; for (const b of A.bewohner) if (b.id === 'barista') b.weg = [[13.5, 40.2]]; else b.weg = [[9, 17.5], [9, 34], [3, 38], [0, 43], [0, 56]]; A.zonen[0].pos = [13.5, 39];
  for (const S of A.schilder) { if (S.text.startsWith('STREBE A')) { S.pos[0] = 0; S.sub = 'Pads A1 A2 · Aussicht'; } if (S.text.startsWith('STREBE B')) S.sub = 'Pads B1 B2 · Frachter'; if (S.text.startsWith('TREPPE')) S.w = 4.4; } }
// Lagerplatz der Frachtkisten (Versorgungsfrachter) im Frachtlager
export const FRACHTPLATZ = { x: [7, 9.4], z: [284, 286.4, 288.8, 291.2, 293.6], kiste: 1.6 };

// Durchgänge zwischen zwei Räumen (Stationskoordinaten): Wand in Achse („z“ = Wand bei z = bei, läuft in x), von–bis entlang der Wand, Höhe ab Etagenboden
export const TUEREN = [
    // Hauptdeck
    { id: 'atrium-werner', zwischen: ['atrium', 'werner'], achse: 'x', bei: -24, von: 288.6, bis: 294.4, hoehe: 3.8 },
    { id: 'atrium-rumms', zwischen: ['atrium', 'rumms'], achse: 'x', bei: -24, von: 305.6, bis: 311.4, hoehe: 3.8, rahmen: 'warn' },
    { id: 'atrium-gangC', zwischen: ['atrium', 'gangC'], achse: 'x', bei: -24, von: 297, bis: 303, hoehe: 4.5 },
    { id: 'atrium-gangD', zwischen: ['atrium', 'gangD'], achse: 'x', bei: 24, von: 297, bis: 303, hoehe: 4.5 },
    { id: 'atrium-gangA', zwischen: ['atrium', 'gangA'], achse: 'z', bei: 314, von: -3, bis: 3, hoehe: 4.5 },
    { id: 'atrium-gangB', zwischen: ['atrium', 'gangB'], achse: 'z', bei: 286, von: -3, bis: 3, hoehe: 4.5 },
    { id: 'atrium-treppenhaus', zwischen: ['atrium', 'treppenhaus'], achse: 'z', bei: 314, von: -15.6, bis: -12.4, hoehe: 3.4 },
    { id: 'atrium-drohnenbucht', zwischen: ['atrium', 'drohnenbucht'], achse: 'z', bei: 286, von: -19, bis: -13, hoehe: 4.4 },
    { id: 'atrium-annahme', zwischen: ['atrium', 'annahme'], achse: 'z', bei: 286, von: 11, bis: 15, hoehe: 3.6 },
    { id: 'gangA-loungeA', zwischen: ['gangA', 'loungeA'], achse: 'z', bei: 334, von: -3, bis: 3, hoehe: 4.5 },
    { id: 'loungeA-padA1', zwischen: ['loungeA', 'padA1'], achse: 'x', bei: -13, von: 345.5, bis: 348.5, hoehe: 3, art: 'schleuse' },
    { id: 'loungeA-padA2', zwischen: ['loungeA', 'padA2'], achse: 'x', bei: 13, von: 345.5, bis: 348.5, hoehe: 3, art: 'schleuse' },
    { id: 'gangB-loungeB', zwischen: ['gangB', 'loungeB'], achse: 'z', bei: 266, von: -3, bis: 3, hoehe: 4.5 },
    { id: 'loungeB-padB1', zwischen: ['loungeB', 'padB1'], achse: 'x', bei: -13, von: 251.5, bis: 254.5, hoehe: 3, art: 'schleuse' },
    { id: 'loungeB-padB2', zwischen: ['loungeB', 'padB2'], achse: 'x', bei: 13, von: 251.5, bis: 254.5, hoehe: 3, art: 'schleuse' },
    { id: 'gangC-loungeC', zwischen: ['gangC', 'loungeC'], achse: 'x', bei: -34, von: 297, bis: 303, hoehe: 4.5 },
    { id: 'loungeC-padC1', zwischen: ['loungeC', 'padC1'], achse: 'z', bei: 313, von: -48.5, bis: -45.5, hoehe: 3, art: 'schleuse' },
    { id: 'loungeC-padC2', zwischen: ['loungeC', 'padC2'], achse: 'z', bei: 287, von: -48.5, bis: -45.5, hoehe: 3, art: 'schleuse' },
    { id: 'gangD-gang', zwischen: ['gangD', 'gang'], achse: 'z', bei: 297, von: 26, bis: 32, hoehe: 4.5 },
    { id: 'schleuse-innen', zwischen: ['schleuse', 'gang'], achse: 'z', bei: 287, von: 27.1, bis: 30.9, hoehe: 3.6, art: 'schleuse' },
    { id: 'gangD-loungeD', zwischen: ['gangD', 'loungeD'], achse: 'x', bei: 34, von: 297, bis: 303, hoehe: 4.5 },
    { id: 'loungeD-padD1', zwischen: ['loungeD', 'padD1'], achse: 'z', bei: 313, von: 45.5, bis: 48.5, hoehe: 3, art: 'schleuse' },
    { id: 'loungeD-padD2', zwischen: ['loungeD', 'padD2'], achse: 'z', bei: 287, von: 45.5, bis: 48.5, hoehe: 3, art: 'schleuse' },
    { id: 'aufzug0-tuer', zwischen: ['atrium', 'aufzug0'], achse: 'z', bei: 314, von: -10, bis: -7, hoehe: 2.8, art: 'schleuse', lift: 0 },
    // Oberdeck
    { id: 'galerie-leitstelle', zwischen: ['galerie', 'leitstelle'], achse: 'z', bei: 320, von: -18, bis: -6, hoehe: 3.6, etage: 1 },
    { id: 'galerie-aussichtsdeck', zwischen: ['galerie', 'aussichtsdeck'], achse: 'z', bei: 320, von: 6, bis: 22, hoehe: 3.8, etage: 1 },
    { id: 'aufzug1-tuer', zwischen: ['galerie', 'aufzug1'], achse: 'x', bei: 24, von: 315.5, bis: 318.5, hoehe: 2.8, art: 'schleuse', lift: 1, etage: 1 },
    // Wohndeck
    { id: 'wohnring-quartier', zwischen: ['wohnring', 'quartier'], achse: 'z', bei: 272, von: -23, bis: -19, hoehe: 3.2, etage: 2 },
    { id: 'wohnring-krankenstation', zwischen: ['wohnring', 'krankenstation'], achse: 'z', bei: 284, von: -21, bis: -18, hoehe: 3.0, etage: 2 },
    { id: 'aufzug2-tuer', zwischen: ['wohnring', 'aufzug2'], achse: 'x', bei: 1, von: 276.5, bis: 279.5, hoehe: 2.8, art: 'schleuse', lift: 2, etage: 2 },
    // Betriebsdeck
    { id: 'gangV-garten', zwischen: ['gangV', 'garten'], achse: 'x', bei: -5, von: 287, bis: 290.5, hoehe: 3.6, etage: 3 },
    { id: 'lager-garten', zwischen: ['lager', 'garten'], achse: 'x', bei: -15, von: 286, bis: 290, hoehe: 3.6, etage: 3 },
    { id: 'gangV-frachtlager', zwischen: ['gangV', 'frachtlager'], achse: 'x', bei: 1, von: 287, bis: 293, hoehe: 4.4, etage: 3 },
    { id: 'gangV-maschinen', zwischen: ['gangV', 'maschinen'], achse: 'x', bei: -5, von: 303, bis: 307, hoehe: 3.6, rahmen: 'warn', etage: 3 },
    { id: 'gangV-werkstatt', zwischen: ['gangV', 'werkstatt'], achse: 'z', bei: 314, von: -4.5, bis: 0.5, hoehe: 4.4, rahmen: 'warn', etage: 3 },
    { id: 'aufzug3-tuer', zwischen: ['gangV', 'aufzug3'], achse: 'z', bei: 282, von: -3.5, bis: -0.5, hoehe: 2.8, art: 'schleuse', lift: 3, etage: 3 },
    // Luxx-Deck
    { id: 'aufzug4-tuer', zwischen: ['schauraum', 'aufzug4'], achse: 'x', bei: -38, von: 283.5, bis: 286.5, hoehe: 2.8, art: 'schleuse', lift: 4, etage: 4 },
];
// Teil 5: Türrahmen an Räumen im neuen Look sind glatt und dunkel
for (const t of TUEREN) if (!t.rahmen && t.zwischen.some(r => RAEUME[r].stil.look === 'depot')) t.rahmen = 'depotRahmen';
// Teil 3 (T3-5): Außentüren der Pad-Schleusen hinaus auf die Stege (öffnen sich, wenn man davorsteht)
for (const [id, r] of Object.entries(RAEUME)) if (r.pad && r.tuerSeite) { const [x0, z0, x1, z1] = r.grundriss, s = r.tuerSeite, ax = s[0] === 'x' ? 'x' : 'z', mitte = ax === 'x' ? (z0 + z1) / 2 : (x0 + x1) / 2;
    TUEREN.push({ id: id + '-aussen', zwischen: [id], achse: ax, bei: { x0, x1, z0, z1 }[s], von: mitte - 1.5, bis: mitte + 1.5, hoehe: 3.1, art: 'schleuse', aussen: true, pad: r.pad, rahmen: 'depotRahmen' }); }

// Hilfen für den Stationsbau
// Lage eines Raums: Verschiebung der Vorlage und Etage; null = Raum ist nicht (mehr) in der Station
export function lage(id) { const r = RAEUME[id]; if (!r || r.entfernt) return null; if (r.neu) return { dx: 0, dz: 0, y0: r.y0 || 0 }; const L = LAGE[id]; return L ? { dx: L.d[0], dz: L.d[1], y0: L.y0 || 0 } : null; }
export const etageVon = id => { const L = lage(id); return L ? Math.max(0, ETAGEN.findIndex(y => Math.abs(y - L.y0) < 0.1)) : 0; };
// Grundriss in Stationskoordinaten
export function weltBox(id) { const r = RAEUME[id], L = lage(id); if (!L) return null; const [x0, z0, x1, z1] = r.grundriss; return [x0 + L.dx, z0 + L.dz, x1 + L.dx, z1 + L.dz]; }
export const WELT_IDS = Object.keys(RAEUME).filter(id => lage(id));
export const raumBox = id => { const b = weltBox(id); return b && [...b, RAEUME[id].hoehe]; };
// Raum an einer Stelle der Station; y wählt bei übereinanderliegenden Räumen die Etage (ohne y: Erdgeschoss)
export function raumBei(x, z, y = 0) { let best = null, by = -1e9; for (const id of WELT_IDS) { const [x0, z0, x1, z1] = weltBox(id), y0 = lage(id).y0; if (x > x0 && x < x1 && z > z0 && z < z1 && y0 <= y + 1 && y0 > by && y < y0 + RAEUME[id].hoehe + 3) { best = id; by = y0; } } return best; }
// Vorlage, in der ein Punkt (alte Koordinaten) liegt – zum Einsortieren beim Aufbau
export function vorlageBei(x, z, rand = 0.8) { for (const [id, r] of Object.entries(RAEUME)) { if (r.neu) continue; const [x0, z0, x1, z1] = r.grundriss; if (x > x0 - rand && x < x1 + rand && z > z0 - rand && z < z1 + rand) return id; } return null; }
// Fenster in Stationskoordinaten (für die Außenhülle): Wand (achse 'z' = Wand bei z = at, läuft in x), Bereich von–bis, Höhe unten–oben absolut, aussen = Richtung nach draußen (±1)
export function fensterWelt() {
    const out = [];
    for (const id of WELT_IDS) { const r = RAEUME[id], L = lage(id), [x0, z0, x1, z1] = weltBox(id);
        for (const f of r.fenster || []) { const ax = f.seite[0], d = ax === 'z' ? L.dx : L.dz, voll = f.von == null;
            out.push({ raum: id, seite: f.seite, achse: ax, at: { x0, x1, z0, z1 }[f.seite], von: voll ? (ax === 'z' ? x0 : z0) : f.von + d, bis: voll ? (ax === 'z' ? x1 : z1) : f.bis + d,
                unten: L.y0 + (f.bruestung || 0), oben: L.y0 + (voll ? r.hoehe : f.oben), teilung: f.teilung || 4, voll, aussen: f.seite[1] === '0' ? -1 : 1 }); } }
    return out;
}
export function grenzen(rand = 3) {
    const g = WELT_IDS.map(weltBox);
    return { bx: [Math.min(...g.map(b => b[0])) - rand, Math.max(...g.map(b => b[2])) + rand], bz: [Math.min(...g.map(b => b[1])) - rand, Math.max(...g.map(b => b[3])) + rand] };
}
