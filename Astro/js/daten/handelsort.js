// Astro räumt auf – Handelsstation als Daten (Teil 13, T13-7): Deck, Landeplätze, Hindernisse, Lampen, Tafeln. Station: js/handelsstation.js.
// Eigener Rahmen in Metern: y = 0 Oberkante Deck, +z vorn (Landeplätze), +x Bug. Maße passen zu werkstatt/handelsstation.py und handelsstation_innen.py.
const PI = Math.PI;
export const DECK = [[-66, 11], [-60, 19], [-48, 24], [44, 24], [58, 20], [70, 11.5], [80, 1.6]];          // x, halbe Breite
export const halbBreit = x => { for (let i = 0; i < DECK.length - 1; i++) { const [a, v] = DECK[i], [b, w] = DECK[i + 1]; if (x >= a && x <= b) return v + (w - v) * (x - a) / (b - a); } return -1; };
export const PADS = { lieferungen: [0, 54, 72, 46], gaeste: [62, 50, 34, 34] };                             // Mitte x, z, Breite, Tiefe
export const STEGE = [[-4.5, 23.4, 4.5, 31.6], [48.8, 21.4, 53.2, 34.2]];                                  // Brücken vom Deck zu den Landeplätzen
export const RELING = 0.55, LUECKEN = [[-9.42, 8.39], [46.8, 55.2]];                                        // Geländer so weit innen vom Rand; vorn offen vor den Brücken
export const HALLE = { r: [-20, -22, 20, 12], tor: [-4.3, 4.3], hoehe: 19 };
export const GROSCHEN = [0, 0.42, -13];
// Hindernisse zu Fuß: Kästen [x0, z0, x1, z1, Höhe]
const beide = L => L.flatMap(([a, b, c, d, h]) => [[a, b, c, d, h], [-c, b, -a, d, h]]);
export const FEST = [
    ...beide([[19.3, -22.6, 20.8, 12.6, 19], [4.35, 11.5, 20.8, 12.6, 6], [4.9, -16.15, 6.1, -12.05, 1.1], [6.28, -10.97, 6.52, -10.73, 4.4], [6.28, -16.32, 6.52, -16.08, 4.4], ...[6.4, 0.2, -6].map(z => [14.8, z - 2.05, 17.7, z + 2.05, 1.1])]),
    [-20.8, -22.7, 20.8, -21.4, 19], [-13, -21.5, 13, -20.2, 7], [-6.1, -12.25, 6.1, -10.95, 1.1], [6, -20.2, 6.8, -18.5, 6], [13.7, -14.5, 17.9, -12.7, 2.4], [13.7, -18.3, 18.3, -16.3, 2],      // Rückwand, Regal, Tresen, Leiter, Fässer, Kisten
    [27.3, -21.6, 33.7, -11.6, 6], [-32.7, -20.9, -26.3, -16.1, 6],                                         // Containerstapel
    ...[[-14, 21], [16, 20.6], [-22, 20.5]].flatMap(([x, z]) => [[x - 0.8, z - 0.8, x + 2.6, z + 0.8, 2.3], [x - 0.8, z - 2.5, x + 0.8, z - 0.8, 1.2]]),
    ...[-4.35, 4.35].map(x => [x - 0.08, 23.2, x + 0.08, 31.8, 1.15]), ...[48.95, 53.05].map(x => [x - 0.08, 21.2, x + 0.08, 34.4, 1.15]),                                                          // Geländer der Brücken
    ...Object.values(PADS).flatMap(([x, z, w, t]) => [-1, 1].flatMap(a => [-1, 1].map(c => { const p = x + a * (w / 2 - 1.7), q = z + c * (t / 2 - 7.4); return [p - 0.5, q - 0.5, p + 0.5, q + 0.5, 7]; }))),
];
// gedrehte Kästen [x, z, halbe Länge, halbe Tiefe, Drehung, Höhe]: Tafeln, Buden, Container
export const SCHRAEG = [[-9.8, -8.6, 2.0, 0.3, 0.35, 3.8], [9.8, -8.6, 2.0, 0.3, -0.35, 3.8], [-25.5, 7, 2.1, 0.85, 0.25, 3], [-31.5, 5, 2.1, 0.85, 0.45, 3], [25.5, 7, 2.1, 0.85, -0.25, 3], [31.5, 5, 2.1, 0.85, -0.45, 3], [49, -9.5, 3.15, 2.35, 0.5, 6], [57, 7, 3.15, 2.35, -0.35, 3]];
// runde Hindernisse [x, z, Radius, Höhe]: Masten, Tanks, Kran, Laternenpfähle, Teeecke, Beet
export const RUND = [
    [-37, -8, 1.35, 40], [37, -8, 1.35, 40], [-55, 0, 6.5, 13], [-44, -13, 5.35, 11], [-44, 12.6, 5.35, 11], [47, 2, 1.65, 19], ...[0.55, 0.64].flatMap(t => [[-55 + 11 * t, -13 * t, 0.5, 1.6], [-55 + 11 * t, 12.6 * t, 0.5, 1.6]]),
    ...[[-4.4, 17.5], [4.4, 17.5], [-4.4, 24.4], [4.4, 24.4], [-30, 19], [30, 19], [-52, 14], [52, 14], [-52, -14], [54, -12], [66, 0]].map(([x, z]) => [x, z, 0.26, 5]),
    [-15.6, -13.4, 0.8, 0.5], ...[0, 1, 2, 3, 4].map(k => [-15.6 + Math.sin(k * 1.2566 + 0.3) * 1.62, -13.4 + Math.cos(k * 1.2566 + 0.3) * 1.62, 0.42, 0.33]), [-17, -18.2, 1.78, 0.6], [0, -13, 0.75, 2.4],
];
// Körper für fliegende Schiffe: [x0, y0, z0, x1, y1, z1]
export const KOERPER = [
    [-66, -10, -24, 50, 0, 24], [50, -10, -20, 66, 0, 20], [66, -8, -11, 84, 0, 11], [-58, -20, -20, 48, -10, 20], [-46, -27, -9, 40, -20, 9], [-70, -11, -9, -66, -4, 9], [-36, -3, 31, 36, 0, 77], [45, -3, 33, 79, 0, 67],
    [-20.8, 0, -22.8, 20.8, 11, 12.8], [-16.5, 11, -22.8, 16.5, 16.5, 12.8], [-9, 16.5, -22.8, 9, 20.5, 12.8], [-4.8, 20.5, 11, 4.8, 29.5, 13], [-61.5, 0, -6.5, -48.5, 14, 6.5], [-49.4, 0, -18.4, -38.6, 12, -7.6], [-49.4, 0, 7.2, -38.6, 12, 18],
    [-38, 0, -9, -36, 45, -7], [36, 0, -9, 38, 45, -7], [3, -6, -29.5, 5, 66, -27.5], [-61, 10, -13.5, -38, 38, -7], [38, 10, -13.5, 61, 38, -7], [5, 22, -30, 34, 58, -26], [45.4, 0, 0.4, 48.6, 20, 3.6], [55, 9.5, 20, 62.5, 20, 25],
    [27.3, 0, -21.6, 33.7, 9, -11.6], [-32.7, 0, -20.9, -26.3, 6, -16.1], [45.5, 0, -12.8, 52.5, 6, -6.2], [80, 0, -1.3, 85.5, 12.5, 1.3], [-1, -47, -1, 1, -27, 1], [-13, -42, -13, 13, -36, 13],
];
// Lampen: [x, y, z, Farbe, Stärke, Reichweite]
export const LAMPEN = {
    deck: [[0, 6, 18, 0xffd1a0, 160, 34], [-20, 6, 18, 0xffd1a0, 140, 30], [20, 6, 18, 0xffd1a0, 140, 30], [-32, 6, 8, 0xffd1a0, 140, 28], [32, 6, 8, 0xffd1a0, 140, 28], [-34, 7, 35, 0xfff1d6, 200, 34], [34, 7, 35, 0xfff1d6, 200, 34], [-34, 7, 73, 0xfff1d6, 200, 34], [34, 7, 73, 0xfff1d6, 200, 34],
        [-52, 8, 14, 0xffd1a0, 120, 26], [-52, 8, -14, 0xffd1a0, 120, 26], [50, 6, 12, 0xffd1a0, 120, 26], [54, 6, -12, 0xffd1a0, 120, 26], [66, 6, 0, 0xffd1a0, 110, 24], [47, 7, 40, 0xfff1d6, 150, 28], [77, 7, 40, 0xfff1d6, 150, 28], [47, 7, 60, 0xfff1d6, 150, 28], [77, 7, 60, 0xfff1d6, 150, 28], [0, 8, -26, 0xffd1a0, 120, 28]],
    innen: [[0, 9.5, 8, 0xffd7a8, 120, 22], [-10, 8, 4, 0xffd7a8, 100, 20], [10, 8, 4, 0xffd7a8, 100, 20], [-10, 8, -6, 0xffd7a8, 100, 20], [10, 8, -6, 0xffd7a8, 100, 20], [0, 9.5, -3, 0xffd7a8, 120, 22], [0, 3.6, -11.2, 0xffdaae, 30, 9], [0, 8, -17, 0xffdaae, 90, 16]],
};
// Bildschirme: [Mitte, Drehung um y, [Breite, Höhe]]
export const TAFELN = { kursAussen: [[0, 8.35, 12.66], 0, [14.7, 3.45]], kurs: [[0, 9.75, -21.07], 0, [16.5, 4.75]], auftraege: [[-9.8, 2, -8.6], 0.35, [3.6, 2.2]], ankauf: [[9.8, 2, -8.6], -0.35, [3.6, 2.2]] };
// Punkte zum Benutzen (F)
export const PUNKTE = [{ tun: 'haendler', pos: [0, -9.7], r: 2.4 }, { tun: 'auftraege', pos: [-9.2, -7.0], r: 1.7 }, { tun: 'ankauf', pos: [9.2, -7.0], r: 1.7 }];
export const LIEGEPLATZ = { lieferungen: { gier: -PI / 2, lang: 68, name: 'LIEFERUNGEN' }, gaeste: { gier: 0, lang: 30, name: 'GÄSTE' } };
