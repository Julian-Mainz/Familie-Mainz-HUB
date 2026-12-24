// Astro räumt auf – Raffinerie, Halle von Eisenhart Industrie und Bergbauschiff Meißel M5 als Daten (Teil 13). Station und Halle: js/raffinerie.js (T13-4). Meißel (BORD_M5, GELENK_M5, DUESEN_M5): js/ships.js und js/daten/schiffsraeume.js.
// Maße passen zu werkstatt/raffinerie.py, raffinerie_innen.py, meissel.py und meissel_innen.py.
const PI = Math.PI;

// ---------- Station: eigener Rahmen, y = 0 Oberkante Deck, +z = Vorderseite mit den Landeplätzen ----------
export const DECK = [[-56, -30], [-50, -36], [78, -36], [84, -30], [84, 24], [78, 30], [-50, 30], [-56, 24]];
export const PADS = { verladung: [-93, -3, 72, 46], erzannahme: [-22, 54, 42, 46], eisenhart: [53, 54, 46, 46] };      // Mitte x, z, Breite, Tiefe
export const UEBERGAENGE = [[-39, 29.2, -29, 31.8], [-15, 29.2, -5, 31.8], [36, 29.2, 46, 31.8], [60, 29.2, 70, 31.8], [-57.8, -19, -55.2, -9], [-57.8, 5, -55.2, 15]];      // Stahlplatten über den Spalt zwischen Deck und Landeplatz
export const HALLE = { r: [27.6, -31, 79.4, 16], tor: [33.6, 73.4, 14.5], sockel: [53.5, -4, 13.6, 27], tresen: [37.2, 4], amboss: [35.2, 4], hoehe: 20 };      // Amboss schaut nach +x
export const MEISTEREI = { r: [20.8, -15.2, 26.3, -6], tuer: [21.9, 25.1, 3.1], pult: [23.55, -13.4], waage: [25.1, -9.4] };
// Hindernisse zu Fuß auf dem Deck und in den Räumen: [x0, z0, x1, z1, Höhe]
export const FEST = [
    [-35.6, -25.6, 21, -8.4, 36], [-34.5, -34.2, 20.4, -25, 12], [-34.7, -8.4, 20.7, 11, 3], [-55, -33, -34.8, -12.2, 18],                                                         // Öfen, Kühlfinnen, Gießbett, Silos
    [-52.4, 7.6, -39.6, 20.4, 10], ...[-28, -20.5, -13, -4, 4, 12].map(x => [x - 3.4, 19.2, x + 3.4, 23.8, 3]), [-35.3, 12.2, -32.7, 27.8, 13], [17.7, 12.2, 20.3, 27.8, 13],    // Trichter, Barren, Portalkran
    [20.5, -30, 26.6, -15.4, 25], [20.2, -15.4, 20.75, -6, 5], [26.35, -15.4, 26.9, -6, 5], [20.2, -6.1, 21.85, -5.4, 5], [25.15, -6.1, 26.9, -5.4, 5],                         // Leitstand mit Schmelzmeisterei
    [22, -14.7, 25.1, -13.6, 2], [24.1, -10.4, 26.2, -8.4, 2], [25.75, -14.2, 26.3, -11.1, 3], [20.8, -12.1, 21.45, -8.7, 1], [21.1, -14.8, 22.3, -13.5, 2],
    [26.5, -31.6, 28.5, 16.6, 14], [78.5, -31.6, 80.6, 16.6, 14], [26.5, -31.6, 80.6, -30.2, 20], [26.5, 15.4, 33.6, 17.8, 14], [73.4, 15.4, 80.6, 17.8, 14],                     // Halle: Wände und Tor
    [36.3, 0.1, 38.1, 7.9, 1.2], [30.2, -2.5, 31, 10.4, 7], [29.6, -7.6, 33.4, -3.6, 5], [30.9, 11.5, 31.9, 14.4, 3], [33.3, 11.5, 36.7, 14.6, 1.2],                              // Tresen, Tafelwand, Esse, Sitzecke
    [76.9, -29, 79.4, 1, 4], [68.2, -13.2, 72.2, -5.6, 4.4], [69.3, 1.9, 71.5, 6.8, 2.4], [68.4, 10.4, 73.6, 13.8, 2.6], [42.8, -30.4, 64.2, -20.6, 11],                         // Werkbänke, Triebwerk, Bohrköpfe, Kisten, Rohbau Rammbock
    [-48.6, 23.9, -40, 27.3, 1.6], [-55.2, 0.6, -52.8, 6.4, 1.6], [16.8, -3.4, 19.2, -0.6, 1.6], [-38.8, -3, -35.8, 1.2, 12], [-47.6, 0.6, -34.6, 11, 5], [66, -7.3, 68.2, -5.5, 3.4],                                                              // Kisten, Stütze und Fuß des Förderbands, Strahler
    ...[[-54, 28], [22, 28], [82, 28], [-54, -34], [82, -34]].map(([x, z]) => [x - 1, z - 1, x + 1, z + 1, 14]),                                                                  // Lichtmasten
    ...Object.values(PADS).flatMap(([x, z, w, t]) => [-1, 1].flatMap(a => [-1, 1].map(c => { const p = x + a * (w / 2 - 1.6), q = z + c * (t / 2 - 6.4); return [p - 0.55, q - 0.55, p + 0.55, q + 0.55, 7.6]; }))),
];
// Körper für fliegende Schiffe: [x0, y0, z0, x1, y1, z1]; der Asteroid ist grob mit drei Kästen erfasst
export const KOERPER = [
    [-56, -5.6, -36, 84, 0, 30], ...Object.values(PADS).map(([x, z, w, t]) => [x - w / 2, -2.6, z - t / 2, x + w / 2, 0, z + t / 2]), [-72, -40, -42, 80, -6, 36], [-58, -66, -34, 66, -40, 28], [-36, -82, -22, 44, -66, 18],
    [-35.6, 0, -34.5, 21, 39, -8.4], [-52, 4, -41, 38, 34, -30], [-55, 0, -33, -34.8, 20, -12], [17.8, 0, -32.6, 29.3, 37, -3.2], [-52.4, 0, 7.6, -39.6, 11, 20.4], [-35.6, 11, 17.4, 20.6, 16.4, 22.6],
    [26.4, 0, -32, 27.6, 14, 17], [79.4, 0, -32, 80.6, 14, 17], [26.4, 0, -32, 80.6, 20.5, -30.4], [27, 13.5, -31, 80, 22, 17], [40, 20.5, 8, 64, 32, 12],
];
// Punkte zum Benutzen (F): tun = Name der späteren Funktion
export const PUNKTE = [{ tun: 'haendler', pos: [38.9, 4], r: 2 }, { tun: 'schmelze', pos: [23.55, -13], r: 1.4 }, { tun: 'waage', pos: [23.6, -9.4], r: 1.1 }];

// ---------- Meißel M5: gleicher Aufbau wie BORD in schiffsraeume.js, Schiffskoordinaten ----------
export const GELENK_M5 = [-1.95, 3.1, 4.75];                              // Drehlager des Lasermeißels (Objekt MEISSEL im Außenmodell)
export const BORD_M5 = {
    datei: 'si-m5', auge: [1.55, 3.7, 6.15], huelle: true, versatz: -0.19,        // huelle: vor den Scheiben sieht man den Lasermeißel und hinten die Kisten
    boeden: [
        { r: [-2.95, -3.4, 2.95, -1.94], y: 2.1 }, { r: [-1.62, -1.98, 2.95, -0.1], y: 2.1 }, { r: [-2.95, -0.14, 2.95, 3.0], y: 2.1 },
        { r: [-2.0, -1.57, -1.4, -0.57], y: 2.1 }, { r: [-3.3, -1.9, -1.75, -0.24], y: 2.1 },
        { r: [0.95, 2.9, 2.15, 3.3], y: 2.1 }, { r: [0.15, 3.18, 2.95, 5.24], y: 2.1 }, { r: [0.9, 5.2, 2.2, 5.52], y: [2.1, 2.4] }, { r: [0.55, 5.47, 2.55, 7.2], y: 2.4 },
    ],
    fest: [[-1.0, -3.4, 1.0, -2.72, 2, 4], [2.4, -3.3, 3.2, -2.2, 2, 4], [2.02, -2.05, 3.2, 0.02, 2, 4], [2.28, 0.4, 3.2, 2.3, 2, 4], [-3.2, -3.3, -2.35, -2.02, 2, 4], [-3.2, 0.04, -2.05, 2.2, 2, 4], [-3.2, 2.2, -0.4, 3.2, 2, 5],
        [0.05, 3.62, 0.72, 5.38, 2, 4], [2.45, 4.2, 3.1, 5.4, 2, 3], [2.62, 3.2, 3.1, 3.62, 2, 3], [0, 6.62, 3.1, 8, 2, 4]],
    raeume: [{ name: 'Arbeitsraum', z: [-3.6, 3.05] }, { name: 'Kabine', z: [3.05, 7.6], sonne: 0.7 }],
    tueren: [{ name: 'SCHLEUSE', pos: [-1.7, 2.1, -1.07], dreh: PI / 2, breite: 1, r: 1.7 }, { name: 'KABINE', pos: [1.55, 2.1, 3.07], dreh: 0, breite: 1.2, r: 2 }],
    schirme: [['erz', [0.17, 2.1, 4.5], PI / 2, [-0.4, 1.37, 0.146], [0.7, 0.44], -0.05], ['laser', [0.17, 2.1, 4.5], PI / 2, [0.4, 1.37, 0.146], [0.7, 0.44], -0.05]],
    punkte: [{ tun: 'sitz', pos: [1.55, 5.9], y: 2.4, r: 1.05 }, { tun: 'direkt', pos: [1.0, 4.4], y: 2.1, r: 0.7 }, { tun: 'koje', pos: [1.75, -1.0], y: 2.1, r: 1 }, { tun: 'kaffee', pos: [2.0, 1.35], y: 2.1, r: 0.9 }, { tun: 'anzug', pos: [2.1, -2.72], y: 2.1, r: 0.8 }, { tun: 'luke', pos: [-2.55, -1.07], y: 2.1, r: 0.8 }],
    sitz: { pos: [1.55, 5.93], blick: PI },
    kammer: { r: [-3.3, -1.9, -1.75, -0.24], y: 2.1, drin: -2.85, mitte: [-2.52, -1.07] },
    luke: { angel: [-3.1, 4.72], winkel: -1.72 }, rampe: { gelenk: [-3.2, 2.05], laenge: 3.7, winkel: 0.545, r: [-6.4, -1.82, -3.2, -0.32], oben: 2.1, fuss: [-6.5, -1.07] },
    draussen: [-6.2, 3.3, -1.07],
    aussen: [[-3.7, -3.8, 3.7, -1.9], [-3.7, -0.24, 3.7, 3.4], [-1.65, -1.9, 3.7, -0.24], [0, 3.4, 3.2, 8.4], [-3.4, 3.4, -0.4, 12.2], [-2, -11.9, 2, -3.8], [3.4, -11.9, 5.7, -4], [-5.7, -11.9, -3.4, -4]],
};
// Strahl der beiden Kastendüsen für DUESEN in js/ships.js: [x, y, z, Größe]
export const DUESEN_M5 = [[-4.55, 3.6, -11.9, 0.95], [4.55, 3.6, -11.9, 0.95]];
