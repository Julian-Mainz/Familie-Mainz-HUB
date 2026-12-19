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
        stil: { wandTextur: 'w-schleuse', wand: 0xb4bac2, akzent: 0xf97316, boden: 'gitter', kachel: 1, bodenFarbe: 0xc9ced6, decke: 0x7d838c },
        start: { pos: [0, 2.2], blick: PI },
        zonen: [{ pos: [0, 3], r: 2.6, text: 'Luftschleuse: nach draußen', aktion: 'schleuse-raus' }],
        lichter: [[0, 3.9, 3, 0x9fd8ff, 14, 10]],
    },
    gang: {
        name: 'Gang', grundriss: [-3, 6, 3, 16], hoehe: 4.5,
        stil: { wandTextur: 'w-gang', wandTon: 0xa9adb2, deckeTextur: 'd-platten', wand: 0xbfc4cb, akzent: 0xf97316, boden: 'b-gummi', kachel: 2, bodenFarbe: 0xffffff, decke: 0x7d838c },
        lichter: [[0, 4.0, 9, 0xfff1da, 12, 9], [0, 4.0, 14, 0xffd8a8, 12, 9]],
    },
    atrium: {
        name: 'Atrium', grundriss: [-24, 16, 24, 44], hoehe: 13,
        stil: { wandTextur: 'w-atrium', wandTon: 0xc8c4bc, deckeTextur: 'd-platten', wand: 0xdcd8d0, akzent: 0x2dd4bf, boden: 'b-terrazzo', kachel: 4, bodenFarbe: 0x948f86, decke: 0x9aa0a8, licht: 'warm' },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'quer' },
        oberlicht: [-12, 22, 12, 38],
        grube: { mitte: [0, 30], stufen: [[7.4, -0.3], [6.6, -0.6], [5.8, -0.9], [5.0, -1.2]] },   // vertiefte Mitte (Bild 24), von außen nach innen
        schilder: [
            { text: 'WERNERS WERKZEUG', farbe: '#eaa81b', pos: [-23.8, 5.1, 23.5], blick: PI / 2, w: 6.8, h: 1.5, sub: 'AUSRÜSTUNG & RECYCLING-TOOLS' },
            { text: 'RUMMS SCHROTTBRECHER', farbe: '#f87171', pos: [-23.8, 5.1, 36.5], blick: PI / 2, w: 6.8, h: 1.5, sub: 'SCHNEIDLASER · SPRENGLADUNGEN' },
            { text: 'LUXX · SCHIFFE', farbe: '#c4b5fd', pos: [23.8, 8.5, 31], blick: -PI / 2, w: 9, h: 0.75 },
            { text: 'LEITSTELLE', farbe: '#93c5fd', pos: [-12, 5.6, 43.8], blick: PI, w: 6, h: 1, sub: 'Kowalski · Sektoren & Station' },
            { text: 'AUSSICHTSDECK', farbe: '#a5f3fc', pos: [14, 7.1, 43.8], blick: PI, w: 7, h: 1, sub: 'Blick auf die Erde' },
            { text: 'QUARTIER', farbe: '#e2e8f0', pos: [-13, 3.75, 16.2], blick: 0, w: 3.4, h: 0.6 },
            { text: 'HANGAR', farbe: '#86efac', pos: [13, 4.75, 16.2], blick: 0, w: 4.4, h: 0.85, sub: 'Hank · Drohnen' },
            { text: 'WOHNRING', farbe: '#7dd3fc', pos: [-22, 4.05, 16.2], blick: 0, w: 4.2, h: 0.75, sub: 'Krankenstation · Lager' },
        ],
        // Ladenzeile (Bild 09): Körbe vor Werner, Warnlampen, Gasflaschen und Feuerlöscher bei Rumms
        einrichtung: [
            { teil: 'korb', pos: [-23.1, 27.6] }, { teil: 'korb', pos: [-22.1, 27.8], radius: 0.4 }, { teil: 'gasflasche', pos: [-23.3, 28.8], farbe: 0xb34d22 },
            { teil: 'warnlampe', pos: [-23.85, 33.0], y: 3.2, blick: PI / 2 }, { teil: 'warnlampe', pos: [-23.85, 40.0], y: 3.2, blick: PI / 2 },
            { teil: 'feuerloescher', pos: [-23.85, 32.4], blick: PI / 2 },
            { teil: 'gasflasche', pos: [-23.4, 41.2] }, { teil: 'gasflasche', pos: [-22.95, 41.55], farbe: 0x2f5fa8 }, { teil: 'gasflasche', pos: [-23.4, 41.9], farbe: 0xeaa81b },
            { teil: 'kiste', pos: [-22.6, 43.35], blick: PI, farbe: 0x3a4a5e, breite: 1, hoehe: 0.6, tiefe: 0.6 }, { teil: 'kiste', pos: [-22.6, 43.35], y: 0.6, blick: PI, farbe: 0x3a4a5e, breite: 0.8, hoehe: 0.45, tiefe: 0.5 },
            // Orbit-Café an der Nordwand (Bild 24)
            { teil: 'cafetheke', pos: [0, 43.85], blick: PI, breite: 8 },
            { teil: 'hocker', pos: [-2.6, 41.15] }, { teil: 'hocker', pos: [-0.9, 41.15] }, { teil: 'hocker', pos: [0.9, 41.15] }, { teil: 'hocker', pos: [2.6, 41.15] },
            { teil: 'saeule', pos: [-4.6, 43.45], hoehe: 4.4 }, { teil: 'saeule', pos: [4.6, 43.45], hoehe: 4.4 },
            { teil: 'sitzecke', pos: [-7.2, 39.6] }, { teil: 'sitzecke', pos: [7.2, 39.6], farbe: 0x4a5560 },
            { teil: 'pflanzwand', pos: [6.6, 16.15], breite: 2.4 },
            { teil: 'terminal', pos: [-4.3, 16.15], text: 'STATION', zeilen: ['Leitstelle ▲ Nord', 'Läden ◄ West', 'Luxx ► Ost', 'Hangar ▼ Süd'] },
            { teil: 'laufkran', pos: [0, 30], spannweite: 47, hoehe: 11.2, bahn: 10, seil: 1, hub: 0.5 },
        ],
        bewohner: [
            { id: 'crew2', weg: [[12.5, 19.5], [12.5, 38.4], [14, 41.5], [14, 46.4]], art: 'pendel', tempo: 1.2, pause: 4 },
            { id: 'barista', weg: [[0, 40.2]], blick: PI },
        ],
        zonen: [{ pos: [0, 39], r: 2.2, text: 'Mit Barista Bolt sprechen', aktion: 'info', info: 'Bolt: „Ein Orbit-Latte? Geht aufs Haus – Kowalski zahlt.“' }],
        lichter: [[-12, 11.5, 24, 0xfff1da, 55, 30], [12, 11.5, 24, 0xfff1da, 55, 30], [-12, 11.5, 38, 0xfff1da, 55, 30], [12, 11.5, 38, 0xfff1da, 55, 30], [0, 7.5, 30, 0x60a5fa, 22, 16], [-18, 8, 30, 0xffe4c4, 20, 14], [18, 8, 30, 0xffe4c4, 20, 14]],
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
        stil: { wandTextur: 'w-schauraum', deckeTextur: 'd-platten', wand: 0x9aa1aa, akzent: 0xa78bfa, boden: 'b-epoxy', kachel: 4, bodenFarbe: 0xffffff, decke: 0x4e545c, licht: 'warm' },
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
            { text: 'LUXX BERATUNG', farbe: '#d4a84a', pos: [24.2, 3.5, 48], blick: PI / 2, w: 3.6, h: 0.6 },
        ],
        // Ausstellungsplätze: rund (r) oder eckig (w × d)
        schiffe: [{ schiff: 'k1', pos: [40, 32], blick: 0.65, r: 8.5 }, { schiff: 'b1', pos: [70, 35], blick: -0.55, r: 18 }, { schiff: 'mf40', pos: [62, 63.5], blick: -PI / 2, w: 62, d: 18 }],
        lichter: [[40, 15, 32, 0xe9e2ff, 60, 26], [70, 15, 35, 0xe9e2ff, 80, 32], [62, 15, 63, 0xe9e2ff, 90, 36], [90, 15, 50, 0xe9e2ff, 50, 30], [92, 7, 35, 0xfff6e8, 28, 16]],   // letztes: Fundstücke an der Ostwand
    },
    leitstelle: {                                          // nach Konzeptbild 11
        name: 'Leitstelle', grundriss: [-28, 44, -2, 66], hoehe: 10,
        stil: { wandTextur: 'w-akustik', deckeTextur: 'd-platten', wand: 0x7c8794, akzent: 0x38bdf8, boden: 'b-teppich', kachel: 2, bodenFarbe: 0xffffff, decke: 0x3a4048 },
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
        stil: { wandTextur: 'w-holz', deckeTextur: 'd-platten', wand: 0x8f99a6, akzent: 0x67e8f9, boden: 'b-holzdeck', kachel: 2, bodenFarbe: 0xffffff, decke: 0x6c737d },
        ausstattung: { pfeiler: true, rohre: true },
        fenster: [{ seite: 'z1', bruestung: 0, teilung: 4 }],
        glasboden: 0.45,                                   // ab diesem Anteil der Tiefe ist der Boden aus Glas
        gelaender: [{ von: [4, 50.5], bis: [24, 50.5], abstand: 2 }],
        schilder: [{ text: 'BLICK AUF DIE ERDE', farbe: '#a5f3fc', pos: [14, 0.75, 50.42], blick: PI, w: 1.6, h: 0.26 }],
        einrichtung: [                                     // nach Konzeptbild 23
            { teil: 'fernrohr', pos: [6.6, 49.5] }, { teil: 'fernrohr', pos: [21.4, 49.5] },
            { teil: 'infotafel', pos: [11.3, 49.6], blick: PI, titel: 'ERDE', zeilen: ['Höhe 2.700 km', 'Umlauf 92 Minuten', 'Orbit 1 · 8 Sektoren'] },
            { teil: 'infotafel', pos: [16.7, 49.6], blick: PI, titel: 'DEPOT-01', zeilen: ['Wertstoffhof Orbit 1', 'Ring 152 m', '4 Abgabeports'] },
            { teil: 'pflanzkuebel', pos: [4.15, 47.2], blick: PI / 2, breite: 2.4 }, { teil: 'pflanzkuebel', pos: [23.85, 47.2], blick: -PI / 2, breite: 2.4 },
            { teil: 'bodentext', pos: [14, 45.2], text: 'AUSSICHTSDECK // OBSERVATION DECK', breite: 7, hoehe: 0.5, farbe: 'rgba(103,232,249,.6)' },
        ],
        lichter: [[14, 7, 50, 0xbff6ff, 18, 14]],
    },
    quartier: {                                            // nach Konzeptbild 12: kompakte Kabine
        name: 'Quartier', grundriss: [-18, 8, -8, 16], hoehe: 3.8,
        stil: { wandTextur: 'w-stoff', wandTon: 0xc4bcb0, deckeTextur: 'd-platten', wand: 0xd2c9b8, akzent: 0xf97316, boden: 'b-laminat', kachel: 1.5, bodenFarbe: 0xb8aa98, decke: 0x5b616b },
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
        modelle: [{ modell: 'test-kiste', pos: [23, 1], blick: 0 }],
        lichter: [[14, 14, 4, 0xe0ffe6, 70, 28], [48, 20, -20, 0xf0fff4, 220, 46], [14, 14, -30, 0xe0ffe6, 70, 28], [40, 18, 8, 0xe0ffe6, 80, 30], [70, 18, -45, 0xe0ffe6, 90, 34]],
    },
    // ---------- Wohnflügel (Teil 4, eigener Entwurf im Stil der Konzeptbilder) ----------
    wohnring: {                                            // Gang im Wohn- und Schwerkraftring: Kabinen, Fenster, Bänke
        name: 'Wohnring', grundriss: [-46, 4, -20, 16], hoehe: 4.6,
        stil: { wandTextur: 'w-laminat', wandTon: 0xd0ccc4, deckeTextur: 'd-platten', wand: 0xc9c3b8, akzent: 0x38bdf8, boden: 'b-vinyl', kachel: 2, bodenFarbe: 0xa4a8ae, decke: 0x5b616b },
        ausstattung: { rohre: true },
        fenster: [{ seite: 'x0', von: 6, bis: 14, bruestung: 1.0, oben: 3.4, teilung: 2.7 }],
        einrichtung: [
            { teil: 'kabinentuer', pos: [-36.5, 15.85], blick: PI, nummer: 'W-01', name: 'Kowalski' }, { teil: 'kabinentuer', pos: [-33, 15.85], blick: PI, nummer: 'W-02', name: 'Hank' },
            { teil: 'kabinentuer', pos: [-29.5, 15.85], blick: PI, nummer: 'W-03', name: 'Luxx' }, { teil: 'kabinentuer', pos: [-26, 15.85], blick: PI, nummer: 'W-04', name: 'Werner & Rumms' },
            { teil: 'kabinentuer', pos: [-32, 4.15], nummer: 'W-05', name: 'Doc Volt' }, { teil: 'kabinentuer', pos: [-28.5, 4.15], nummer: 'W-06', name: 'frei', frei: true },
            { teil: 'kabinentuer', pos: [-25, 4.15], nummer: 'W-07', name: 'frei', frei: true },
            { teil: 'pinnwand', pos: [-22.4, 4.15], breite: 1.6 },
            { teil: 'terminal', pos: [-34.2, 4.15], text: 'RING A', zeilen: ['Schwerkraft 0,9 g', 'Drehung 1,8 U/min', 'Kabinen 7 · frei 2'] },
            { teil: 'bank', pos: [-45.85, 8], blick: PI / 2 }, { teil: 'bank', pos: [-45.85, 12], blick: PI / 2 },
            { teil: 'pflanzkuebel', pos: [-20.15, 5.4], blick: -PI / 2, breite: 1.4 }, { teil: 'pflanzkuebel', pos: [-20.15, 14.6], blick: -PI / 2, breite: 1.4 },
            { teil: 'bodentext', pos: [-33, 9.6], text: 'WOHNRING // RING A', breite: 5, hoehe: 0.55, farbe: 'rgba(56,189,248,.55)' },
        ],
        schilder: [
            { text: 'KRANKENSTATION', farbe: '#f87171', pos: [-40.5, 3.65, 15.8], blick: PI, w: 3.2, h: 0.5 },
            { text: 'LAGER', farbe: '#eaa81b', pos: [-38, 4.2, 4.2], blick: 0, w: 3, h: 0.5 },
        ],
        bewohner: [{ id: 'crew1', weg: [[-12, 19], [-22, 17.6], [-22, 12.5], [-27, 10], [-43, 10]], art: 'pendel', tempo: 1.3, pause: 3 }],
        lichter: [[-40, 4.2, 10, 0xffe8cc, 14, 10], [-31, 4.2, 10, 0xffe8cc, 14, 10], [-23, 4.2, 10, 0xffe8cc, 14, 10]],
    },
    krankenstation: {                                      // Med-Bay: zwei Liegen mit Scanner, Medizinschrank, Doc Volt
        name: 'Krankenstation', grundriss: [-46, 16, -34, 30], hoehe: 4.4,
        stil: { wandTextur: 'w-fliesen', wandTon: 0xe0e4e8, deckeTextur: 'd-platten', wand: 0xe6e9ec, akzent: 0x22d3ee, boden: 'b-medboden', kachel: 4, bodenFarbe: 0xa2aab2, decke: 0x8c96a0 },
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
        stil: { wandTextur: 'w-werkstatt', wandTon: 0xb8bcbc, wand: 0x6f7a86, akzent: 0x22d3ee, boden: 'b-riffel', kachel: 3, bodenFarbe: 0xc0c0c0, decke: 0x4b535c },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        fenster: [{ seite: 'x0', von: -32, bis: -16, bruestung: 1.4, oben: 7.4, teilung: 4 }],
        einrichtung: [
            { teil: 'laufkran', pos: [-6, -24], spannweite: 23, hoehe: 7.8, bahn: 9.6, seil: 1, hub: 0.5, last: false, frei: 4.2 },
            { teil: 'lochwand', pos: [-12, -12.15], blick: PI, breite: 8, hoehe: 2.6, unten: 1.1 },
            { teil: 'theke', pos: [-12, -13.1], blick: PI, breite: 6.5, farbe: 0x6b7280 },
            { teil: 'terminal', pos: [-2.5, -12.15], blick: PI, text: 'WERKSTATT', zeilen: ['Selberbauen aus festen Bauteilen', 'Bezahlt wird beim Bauen', 'E: Bau-Editor öffnen'] },
            { teil: 'hochregal', pos: [-14, -35.85], hoehe: 4.5, ebenen: 3 },
            { teil: 'container', pos: [-3.5, -35.83], laenge: 6.06, aufschrift: 'BAUTEILE', farbe: 0x2a5578 },
            { teil: 'kiste', pos: [-17.4, -24.5], blick: PI / 2, farbe: 0xeaa81b, breite: 1, hoehe: 0.8, tiefe: 0.8 }, { teil: 'kiste', pos: [-17.4, -24.5], y: 0.8, blick: PI / 2, farbe: 0xb34d22, breite: 0.8, hoehe: 0.6, tiefe: 0.6 },
            { teil: 'gasflasche', pos: [4.9, -14.4] }, { teil: 'feuerloescher', pos: [5.8, -21.5], blick: -PI / 2 },
            { teil: 'bodentext', pos: [-7, -16.6], text: 'WERKSTATT // SELBERBAUEN', breite: 7, hoehe: 0.7, farbe: 'rgba(34,211,238,.6)' },
        ],
        montage: { pos: [-7, -24.5], r: 6 },                 // Montageplatz: zeigt den Eigenbau als Modell
        zonen: [{ pos: [-2.5, -13.6], r: 2.6, text: 'Werkstatt: eigenes Schiff bauen', aktion: 'werkstatt' }, { pos: [-7, -24.5], r: 7.5, text: 'Am Montageplatz bauen', aktion: 'werkstatt' }],
        schilder: [{ text: 'WERKSTATT – SELBERBAUEN', farbe: '#22d3ee', pos: [5.85, 6.6, -29], blick: -PI / 2, w: 8, h: 1.2, sub: 'Feste Bauteile · eigene Schiffe' }],
        bewohner: [{ id: 'schrauber', weg: [[-15, -15.8], [-1.5, -15.8], [-1.5, -17.5]], art: 'pendel', tempo: 1, pause: 2.2 }],
        lichter: [[-7, 9.4, -24.5, 0xe0f2ff, 60, 22], [-12, 9.4, -15, 0xfff1da, 30, 14]],
    },
    lager: {                                               // Hochregale, Container, Fracht-Roboter
        name: 'Lager', grundriss: [-46, -12, -28, 4], hoehe: 9,
        stil: { wandTextur: 'w-beton', wandTon: 0xb0aca4, wand: 0x8f969c, akzent: 0xeaa81b, boden: 'b-beton', kachel: 6, bodenFarbe: 0xa09c96, decke: 0x4b5056 },
        ausstattung: { pfeiler: true, rohre: true, traeger: 'gitter' },
        einrichtung: [
            { teil: 'hochregal', pos: [-42.5, -11.85] }, { teil: 'hochregal', pos: [-37.7, -11.85] }, { teil: 'hochregal', pos: [-32.9, -11.85] },
            { teil: 'hochregal', pos: [-39.4, -5.2], hoehe: 4.5, ebenen: 2 }, { teil: 'hochregal', pos: [-34.6, -5.2], hoehe: 4.5, ebenen: 2 },
            { teil: 'hochregal', pos: [-39.4, -5.2], blick: PI, hoehe: 4.5, ebenen: 2 }, { teil: 'hochregal', pos: [-34.6, -5.2], blick: PI, hoehe: 4.5, ebenen: 2 },
            { teil: 'container', pos: [-30.5, 3.85], blick: PI, laenge: 4.2, aufschrift: 'LAGER' },
            { teil: 'kiste', pos: [-44.6, 3.85], blick: PI, farbe: 0xeaa81b, breite: 1, hoehe: 0.8, tiefe: 0.8 }, { teil: 'kiste', pos: [-44.6, 3.85], y: 0.8, blick: PI, farbe: 0xb34d22, breite: 0.8, hoehe: 0.6, tiefe: 0.6 },
            { teil: 'bodentext', pos: [-37, 0.6], text: 'LAGER // FRACHTUMSCHLAG', breite: 6, hoehe: 0.6, farbe: 'rgba(234,168,27,.6)' },
        ],
        schilder: [                                        // Teil 2: Durchgänge zu Hydrokultur-Garten und Maschinenraum
            { text: 'HYDROKULTUR', farbe: '#86efac', pos: [-28.2, 4.4, -4], blick: -PI / 2, w: 3.4, h: 0.55 },
            { text: 'MASCHINENRAUM', farbe: '#67e8f9', pos: [-45.8, 4.4, -5], blick: PI / 2, w: 3.8, h: 0.55 },
        ],
        bewohner: [{ id: 'frachtbot', weg: [[-44, -1.5], [-30, -1.5], [-30, -8.6], [-44, -8.6]], art: 'runde', tempo: 1.6, pause: 1.5 }],
        lichter: [[-37, 8.4, -1.5, 0xfff1da, 40, 16], [-37, 8.4, -8.6, 0xfff1da, 40, 16]],
    },
    // ---------- Teil 2 (T2-3): Räume für die Stations-Module (eigener Entwurf) ----------
    garten: {                                              // Hydrokultur-Garten: Pflanzregale unter violettem Licht, wächst mit der Ausbaustufe
        name: 'Hydrokultur-Garten', grundriss: [-28, -30, -18, 4], hoehe: 6,
        stil: { wandTextur: 'w-atrium', wandTon: 0xdfe8df, deckeTextur: 'd-platten', wand: 0xd5ddd5, akzent: 0x86efac, boden: 'b-gummi', kachel: 2, bodenFarbe: 0x7f9a84, decke: 0x5f6e64 },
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
        stil: { wandTextur: 'w-lochblech', wandTon: 0xb8c0c8, wand: 0x6f7a86, akzent: 0x67e8f9, boden: 'b-stahl', kachel: 4, bodenFarbe: 0x9aa0a6, decke: 0x3d444c },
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
            { teil: 'bodentext', pos: [-56, -1.8], text: 'MASCHINENRAUM // ENERGIE', breite: 6, hoehe: 0.6, farbe: 'rgba(103,232,249,.55)' },
        ],
        lichter: [[-57, 8.4, -5, 0xe0f2ff, 50, 18], [-50, 8.4, -5, 0xfff1da, 20, 12]],
    },
};

// Durchgänge zwischen zwei Räumen: Wand in Achse („z“ = Wand bei z = bei, läuft in x), von–bis entlang der Wand, Höhe
export const TUEREN = [
    { id: 'schleuse-innen', zwischen: ['schleuse', 'gang'], achse: 'z', bei: 6, von: -1.9, bis: 1.9, hoehe: 3.6, art: 'schleuse' },
    { id: 'gang-atrium', zwischen: ['gang', 'atrium'], achse: 'z', bei: 16, von: -3, bis: 3, hoehe: 4.5 },
    { id: 'atrium-werner', zwischen: ['atrium', 'werner'], achse: 'x', bei: -24, von: 20.6, bis: 26.4, hoehe: 3.8 },
    { id: 'atrium-rumms', zwischen: ['atrium', 'rumms'], achse: 'x', bei: -24, von: 33.6, bis: 39.4, hoehe: 3.8, rahmen: 'warn' },
    { id: 'atrium-schauraum', zwischen: ['atrium', 'schauraum'], achse: 'x', bei: 24, von: 21, bis: 41, hoehe: 8 },
    { id: 'atrium-leitstelle', zwischen: ['atrium', 'leitstelle'], achse: 'z', bei: 44, von: -18, bis: -6, hoehe: 4.5 },
    { id: 'atrium-aussichtsdeck', zwischen: ['atrium', 'aussichtsdeck'], achse: 'z', bei: 44, von: 6, bis: 22, hoehe: 6 },
    { id: 'atrium-quartier', zwischen: ['atrium', 'quartier'], achse: 'z', bei: 16, von: -15, bis: -11, hoehe: 3.2 },
    { id: 'atrium-hangar', zwischen: ['atrium', 'hangar'], achse: 'z', bei: 16, von: 10, bis: 16, hoehe: 4 },
    { id: 'atrium-wohnring', zwischen: ['atrium', 'wohnring'], achse: 'z', bei: 16, von: -23.4, bis: -20.6, hoehe: 3.4 },
    { id: 'wohnring-krankenstation', zwischen: ['wohnring', 'krankenstation'], achse: 'z', bei: 16, von: -42, bis: -39, hoehe: 3.0 },
    { id: 'wohnring-lager', zwischen: ['wohnring', 'lager'], achse: 'z', bei: 4, von: -41, bis: -35, hoehe: 3.6, rahmen: 'warn' },
    { id: 'hangar-werkstatt', zwischen: ['hangar', 'werkstatt'], achse: 'x', bei: 6, von: -33, bis: -25, hoehe: 8, rahmen: 'warn' },
    { id: 'lager-garten', zwischen: ['lager', 'garten'], achse: 'x', bei: -28, von: -6, bis: -2, hoehe: 3.6 },                    // Teil 2
    { id: 'lager-maschinen', zwischen: ['lager', 'maschinen'], achse: 'x', bei: -46, von: -7, bis: -3, hoehe: 3.6, rahmen: 'warn' },
];

// Hilfen für den Stationsbau
export const raumBox = id => { const r = RAEUME[id]; return [...r.grundriss, r.hoehe]; };
export function raumBei(x, z) { for (const [id, r] of Object.entries(RAEUME)) { const [x0, z0, x1, z1] = r.grundriss; if (x > x0 && x < x1 && z > z0 && z < z1) return id; } return null; }
export function grenzen(rand = 3) {
    const g = Object.values(RAEUME).map(r => r.grundriss);
    return { bx: [Math.min(...g.map(b => b[0])) - rand, Math.max(...g.map(b => b[2])) + rand], bz: [Math.min(...g.map(b => b[1])) - rand, Math.max(...g.map(b => b[3])) + rand] };
}
