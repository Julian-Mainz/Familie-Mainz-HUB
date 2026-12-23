// Astro räumt auf – begehbare Schiffe als Daten (Teil 6, T6-5). Ein neues begehbares Schiff braucht: ein Innenmodell modelle/si-<schiff>.glb
// (werkstatt/<schiff>_innen.py), im Außenmodell die Objekte LUKE, RAMPE und KAMMER, und hier einen Eintrag. Die Technik steht in js/bord.js.
// Alle Punkte in Schiffskoordinaten wie in der Werkstatt: +x links in Flugrichtung, +y oben, +z Bug, y = 0 Unterkante. Blick 180° = zum Bug.
const PI = Math.PI;
// Schrottwürfel im Regal: unten zuerst, abwechselnd links und rechts
const wuerfel = (xs, ys, zs) => ys.flatMap(y => zs.flatMap(z => xs.map(x => [x, y, z])));

export const BORD = {
    b1: {
        datei: 'si-b1', auge: [0, 5.46, 7.84], huelle: false,                 // huelle: Außenmodell von innen weiter zeichnen (nur nötig, wenn man es durch die Fenster sieht)
        // begehbare Flächen: r = [x0, z0, x1, z1], y = Höhe oder [Höhe bei z0, Höhe bei z1]
        boeden: [
            { r: [-1.72, -5.98, 1.72, -2.2], y: 2 }, { r: [-0.64, -2.4, 0.64, -2.0], y: 2 },
            { r: [-2.95, -2.13, 2.95, 0.36], y: 2 }, { r: [-2.24, 0.3, 2.95, 2.1], y: 2 },
            { r: [-2.5, 0.78, -2.1, 1.72], y: 2 }, { r: [-3.92, 0.45, -2.36, 2.05], y: 2 },
            { r: [-0.72, 1.95, 0.72, 4.18], y: [2, 4.15] }, { r: [-2.2, 4.17, 2.2, 7.1], y: 4.15 },
        ],
        // Hindernisse: [x0, z0, x1, z1, Höhe von, bis]
        fest: [[2.2, -2.13, 3.3, 0.08, 2, 4], [2.47, 0.38, 3.3, 2.06, 2, 4], [-3.3, -2.05, -2.68, -0.96, 2, 4], [-3.3, -0.92, -1.86, 0.28, 2, 4],
            [1.7, 4.34, 2.4, 5.9, 4, 6], [-2.4, 4.34, -1.7, 5.9, 4, 6], [-1.42, 6.86, 1.42, 9, 4, 6]],
        raeume: [{ name: 'Laderaum', z: [-6.2, -2.2] }, { name: 'Kabine', z: [-2.2, 2.1] }, { name: 'Treppe', z: [2.1, 4.2], sonne: 0.1 }, { name: 'Brücke', z: [4.2, 9.5], sonne: 0.8 }],
        tueren: [{ name: 'LADERAUM', pos: [0, 2, -2.2], dreh: 0, breite: 1.3, r: 2 }, { name: 'SCHLEUSE', pos: [-2.3, 2, 1.25], dreh: PI / 2, breite: 1, r: 1.7 }],
        // Bildschirme an den Wänden zeigen dieselben Bilder wie das Cockpit: [Name, Rahmen (Lage und Drehung), Mitte im Rahmen, Größe, Neigung]
        schirme: [['lader', [0, 0, 0], 0, [1.45, 3.55, -2.083], [0.74, 0.5], 0],
            ['winde', [2.24, 4.15, 5.12], -PI / 2, [-0.375, 1.37, 0.186], [0.65, 0.44], 0.3], ['lader', [2.24, 4.15, 5.12], -PI / 2, [0.375, 1.37, 0.186], [0.65, 0.44], 0.3],
            ['radar', [-2.24, 4.15, 5.12], PI / 2, [-0.375, 1.37, 0.186], [0.65, 0.44], 0.3], ['licht', [-2.24, 4.15, 5.12], PI / 2, [0.375, 1.37, 0.186], [0.65, 0.44], 0.3]],
        wuerfel: wuerfel([2.2, -2.2], [2.06, 2.88, 3.7], [-5.31, -4.49, -3.67, -2.88]),
        // Punkte zum Benutzen (F): tun = Name in js/bord.js
        punkte: [{ tun: 'sitz', pos: [0, 6.5], y: 4.15, r: 1.15 }, { tun: 'direkt', pos: [-1.6, 6.4], y: 4.15, r: 0.75 }, { tun: 'koje', pos: [1.9, -1.0], y: 2, r: 1 }, { tun: 'kaffee', pos: [2.1, 1.2], y: 2, r: 0.9 },
            { tun: 'anzug', pos: [-2.3, -1.5], y: 2, r: 0.9 }, { tun: 'luke', pos: [-3.2, 1.25], y: 2, r: 0.9 }],
        sitz: { pos: [0, 6.45], blick: PI },
        // Einstieg: Kammer, Klappe (dreht sich um die Achse z an der Stelle angel) und Rampe (fährt aus dem Boden und klappt ab)
        kammer: { r: [-3.92, 0.45, -2.36, 2.05], y: 2, drin: -3.42, mitte: [-3.1, 1.25] },
        luke: { angel: [-3.98, 4.27], winkel: -1.72 }, rampe: { gelenk: [-3.93, 1.94], laenge: 4.15, winkel: 0.52, r: [-7.52, 0.5, -3.9, 2.0], oben: 2, fuss: [-7.6, 1.25] },
        draussen: [-6.6, 3.2, 1.25],                                          // hier schwebt man nach dem Ausstieg ins All
        // Rumpf am Pad als Kästen (Lücke für die Rampe); alles andere bleibt zu
        aussen: [[-4.9, -7.2, 4.9, 0.42], [-4.9, 2.08, 4.9, 9.6], [-2.3, 0.42, 4.9, 2.08], [4.9, -13.8, 9.3, -1.7], [-9.3, -13.8, -4.9, -1.7], [-3.1, -14, 3.1, -7.2], [-5.6, 6, 5.6, 14.1], [4.9, 2.4, 6.3, 4], [-6.3, 2.4, -4.9, 4]],
    },
};
