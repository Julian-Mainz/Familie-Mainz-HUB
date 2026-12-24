// Astro räumt auf – Rammbock R40 von Eisenhart Industrie (Teil 13, T13-8): Wege, Türen, Bildschirme, Gelenke und Kistenplätze in Schiffskoordinaten.
// Gleiche Zahlen wie werkstatt/rammbock.py (außen), rammbock_innen.py (Räume) und rammbock_cockpit.py (Pilotenplatz). +x links in Flugrichtung, +y oben, +z Bug, y = 0 Unterkante der Füße.
const PI = Math.PI;

// Gelenke im Außenmodell: RAMMLASER dreht frei, TOR_L und TOR_R (die Hälften des Rammkopfs) schwenken um y auf
export const GELENK_R40 = { laser: [0, 4.2, 12.3], tore: [['TOR_L', 1], ['TOR_R', -1]], offen: 0.38 };
// 120 Kistenplätze (Mitte), gefüllt von vorn nach hinten und von unten nach oben: Reihe, Lage, Platz, Seite. Außen und innen dieselben
export const PLAETZE_R40 = Array.from({ length: 10 }, (_, i) => -5.0 - i * 1.28).flatMap(z => [3.0, 4.26, 5.52].flatMap(y => [1.95, 3.35].flatMap(x => [[x, y, z], [-x, y, z]])));
export const DUESEN_R40 = [-1, 1].flatMap(s => [-0.82, 0.82].map(u => [s * 5.75 + u, 8.55, -19.6, 0.85]));

export const BORD_R40 = {
    datei: 'si-r40', auge: [0, 8.75, 10.3], huelle: true, versatz: -0.19,          // huelle: Vor der Brücke sieht man den Rammkopf, im Kistengang das Gestell
    // Durch die Treppenöffnung sieht man vom Arbeitsdeck ins Quartier und umgekehrt, sonst nur das eigene Deck
    decks: [{ objekt: 'INNEN_U', sicht: y => y < 6.6 }, { objekt: 'INNEN_O', sicht: (y, z) => y > 3.2 || (z > -10 && z < 7) }],
    boeden: [
        // Unterdeck: Arbeitsdeck, Schleuse, Kistengang, Laserraum
        { r: [-4.4, -3.9, 4.4, 2.36], y: 2.9 }, { r: [-3.0, 2.3, 4.4, 4.2], y: 2.9 }, { r: [-4.4, 4.16, 4.4, 5.1], y: 2.9 }, { r: [-3.2, 2.73, -2.95, 3.73], y: 2.9 }, { r: [-4.7, 2.4, -3.15, 4.06], y: 2.9 },
        { r: [-0.55, -4.3, 0.55, -3.8], y: 2.9 }, { r: [-0.95, -16.7, 0.95, -4.1], y: 2.9 }, { r: [-0.6, 5.0, 0.6, 5.35], y: 2.9 }, { r: [-4.4, 5.2, 4.4, 9.3], y: 2.9 },
        // Treppe ins Quartier, Quartier um die Öffnung herum
        { r: [2.5, -2.9, 3.9, 2.3], y: [2.9, 5.9] }, { r: [-4.4, -3.9, 2.36, 3.5], y: 5.9 }, { r: [2.3, -3.9, 4.4, -2.1], y: 5.9 }, { r: [2.3, 2.3, 4.4, 3.5], y: 5.9 },
        // sechs Stufen auf die Brücke, dort das Podest des Piloten
        { r: [-1.0, 3.45, 1.0, 5.1], y: [5.86, 7.1] }, { r: [-2.72, 5.05, 2.72, 11.0], y: 7.1 }, { r: [-0.75, 8.8, 0.75, 9.15], y: 7.25 }, { r: [-1.15, 9.1, 1.15, 11.7], y: 7.4 },
    ],
    fest: [
        // Arbeitsdeck: Werkbank und Prüfbank, Pult am Fenster, Treppe mit Geländer und Schränken darunter, Anzugplätze
        [-4.4, -3.35, -3.48, 2.08, 2, 5], [-3.55, -3.9, -1.5, -3.2, 2, 5], [2.36, -2.9, 2.48, 2.36, 2, 5.6], [2.4, -1.9, 4.4, 2.36, 2, 3.25], [3.92, -2.9, 4.4, 2.36, 2, 5.6], [3.75, 2.36, 4.4, 4.75, 2, 5],
        [-0.7, -16.7, 0.7, -16.15, 2, 5],
        // Laserraum: Kern hinter dem Geländer, Leitstand, Kondensatoren
        [-1.68, 6.0, 1.68, 9.4, 2, 5], [3.72, 6.3, 4.4, 8.3, 2, 5], [-4.4, 5.65, -3.36, 8.92, 2, 5],
        // Quartier: Geländer der Öffnung, Kojen, Spinde, Essplatz mit Hockern, Küche, Regal
        [2.24, -2.24, 2.36, 2.4, 5.8, 8], [2.24, -2.24, 4.4, -2.1, 5.8, 8], [-4.12, -3.9, 0.32, -2.92, 5.8, 8], [0.42, -3.9, 2.42, -3.32, 5.8, 8], [-4.4, -2.55, -3.76, 0.25, 5.8, 8], [-3.76, -2.05, -2.95, -0.25, 5.8, 8],
        [-2.77, -1.92, -2.33, -1.48, 5.8, 8], [-2.77, -0.82, -2.33, -0.38, 5.8, 8], [-4.4, 0.9, -3.7, 3.2, 5.8, 8], [-2.7, 3.14, -1.3, 3.5, 5.8, 8],
        // Brücke: Pulte an der Rückwand, zwei Plätze mit Konsolen, Steuerpult
        [1.12, 5.0, 2.72, 5.72, 7, 10], [-2.72, 5.0, -1.12, 5.72, 7, 10], [1.48, 7.95, 2.72, 9.88, 7, 10], [-2.72, 7.95, -1.48, 9.88, 7, 10], [-2.72, 10.72, 2.72, 12, 7, 10],
    ],
    raeume: [{ name: 'Kistengang', z: [-17, -3.96], y: 2.9 }, { name: 'Arbeitsdeck', z: [-3.96, 5.15], y: 2.9 }, { name: 'Laserraum', z: [5.15, 9.6], y: 2.9 }, { name: 'Quartier', z: [-4, 3.5], y: 5.9, sonne: 0.2 }, { name: 'Brücke', z: [3.5, 12.5], y: 7.1, sonne: 0.75 }],
    tueren: [{ name: 'SCHLEUSE', pos: [-3.1, 2.9, 3.23], dreh: PI / 2, breite: 1, r: 1.7 }, { name: 'GANG', pos: [0, 2.9, -3.96], dreh: 0, breite: 1.1, r: 2.1 }, { name: 'LASER', pos: [0, 2.9, 5.15], dreh: 0, breite: 1.2, r: 2.1 }],
    // Leitstand im Laserraum, Bohrwarte und Ladung an der Rückwand der Brücke, Anzeige am Ende des Kistengangs
    schirme: [['laser', [4.34, 2.9, 7.3], -PI / 2, [-0.475, 1.37, 0.146], [0.85, 0.44], -0.05], ['erz', [4.34, 2.9, 7.3], -PI / 2, [0.475, 1.37, 0.146], [0.85, 0.44], -0.05],
        ['erz', [1.92, 7.1, 5.13], 0, [-0.3625, 1.37, 0.146], [0.625, 0.44], -0.05], ['laser', [1.92, 7.1, 5.13], 0, [0.3625, 1.37, 0.146], [0.625, 0.44], -0.05], ['kisten', [-1.92, 7.1, 5.13], 0, [-0.3625, 1.37, 0.146], [0.625, 0.44], -0.05], ['radar', [-1.92, 7.1, 5.13], 0, [0.3625, 1.37, 0.146], [0.625, 0.44], -0.05],
        ['kisten', [0, 2.9, -16.68], 0, [0, 1.37, 0.106], [1.2, 0.44], -0.08]],
    wuerfelFest: true, wuerfelVoll: true, wuerfel: PLAETZE_R40,
    punkte: [{ tun: 'sitz', pos: [0, 9.95], y: 7.4, r: 1.15 }, { tun: 'direkt', pos: [0, 7.0], y: 7.1, r: 0.9 }, { tun: 'koje', pos: [-3.0, -2.6], y: 5.9, r: 1 }, { tun: 'koje', pos: [-0.75, -2.6], y: 5.9, r: 1 }, { tun: 'kaffee', pos: [-3.3, 2.05], y: 5.9, r: 1.1 },
        { tun: 'anzug', pos: [3.4, 3.6], y: 2.9, r: 1.1 }, { tun: 'luke', pos: [-3.92, 3.23], y: 2.9, r: 0.8 }],
    sitz: { pos: [0, 10.08], blick: PI },
    kammer: { r: [-4.7, 2.4, -3.15, 4.06], y: 2.9, drin: -4.25, mitte: [-3.92, 3.23] },
    luke: { angel: [-5.02, 5.4], winkel: -1.72 }, rampe: { gelenk: [-4.75, 2.85], laenge: 5.0, winkel: 0.605, r: [-8.9, 2.48, -4.7, 3.98], oben: 2.9, fuss: [-9.0, 3.23] },
    draussen: [-8.4, 4.2, 3.23],
    // Grundriss zum Anstoßen am Boden: Rumpf ohne Schleuse, Kragen und Rammkopf, Gestell, die sechs Beine mit ihren Füßen
    aussen: [[-4.95, -4, 4.95, 2.4], [-3.15, 2.4, 4.95, 4.06], [-4.95, 4.06, 4.95, 9.4], [-6.5, 9.4, 6.5, 12.6], [-7.74, 12.6, 7.74, 16.5], [-6.6, 16.5, 6.6, 20.1], [-4.75, -17.8, 4.75, -4],
        ...[-1, 1].flatMap(s => [[5.95, 7.0], [5.55, -8.3], [5.55, -15.6]].map(([x, z]) => [s * x - 0.85, z - 1.15, s * x + 0.85, z + 1.15]))],
};
