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
    l3: {
        datei: 'si-l3', auge: [0, 2.66, 5.5], huelle: false, versatz: 0.63,          // versatz: Das Außenmodell steht um so viel weiter vorn, weil es auf die Mitte seiner Länge gerückt wird
        boeden: [{ r: [-1.62, -0.85, 1.62, 2.36], y: 1.35 }, { r: [-0.56, 2.3, 1.62, 4.12], y: 1.35 }, { r: [-1.0, 2.76, -0.5, 3.74], y: 1.35 }, { r: [-1.98, 2.42, -0.72, 4.08], y: 1.35 }, { r: [-1.5, 4.12, 1.5, 5.4], y: 1.35 }],
        fest: [[1.1, -0.72, 2, 1.4, 1, 3], [1.36, 1.78, 2, 3.34, 1, 3], [-2, -0.85, -1.34, 0.84, 1, 3], [-2, 0.98, -1.28, 2.02, 1, 3], [-1.6, 4.98, 1.6, 7.5, 1, 4]],
        raeume: [{ name: 'Kabine', z: [-1.2, 4.1], sonne: 0.1 }, { name: 'Cockpit', z: [4.1, 7.5], sonne: 0.7 }],
        tueren: [{ name: 'SCHLEUSE', pos: [-0.67, 1.35, 3.25], dreh: PI / 2, breite: 1, r: 1.5 }],
        schirme: [['radar', [1.9, 1.35, 2.55], -PI / 2, [-0.375, 1.32, 0.166], [0.65, 0.44], 0.1], ['lader', [1.9, 1.35, 2.55], -PI / 2, [0.375, 1.32, 0.166], [0.65, 0.44], 0.1]],
        punkte: [{ tun: 'sitz', pos: [0, 4.95], y: 1.35, r: 1.0 }, { tun: 'koje', pos: [1.1, 0.35], y: 1.35, r: 0.95 }, { tun: 'kaffee', pos: [-1.3, 0.1], y: 1.35, r: 0.85 }, { tun: 'anzug', pos: [-1.2, 1.5], y: 1.35, r: 0.75 }, { tun: 'direkt', pos: [1.35, 3.95], y: 1.35, r: 0.6 }, { tun: 'luke', pos: [-1.6, 3.25], y: 1.35, r: 0.75 }],
        sitz: { pos: [0, 4.6], blick: PI },
        kammer: { r: [-1.98, 2.42, -0.72, 4.08], y: 1.35, drin: -1.55, mitte: [-1.35, 3.25] },
        luke: { angel: [-1.76, 3.48], winkel: -1.72 }, rampe: { gelenk: [-1.98, 1.3], laenge: 2.9, winkel: 0.476, r: [-4.56, 2.5, -1.94, 4.0], oben: 1.35, fuss: [-4.65, 3.25] },
        draussen: [-4.2, 2.4, 3.25],
        aussen: [[-2.3, -2.4, 2.3, 2.4], [-2.3, 4.1, 2.3, 7.7], [-0.66, 2.4, 2.3, 4.1], ...[-1, 1].flatMap(s => [6.0, 1.75, -1.9].map(z => { const a = s * 2.2, b = s * 3.7; return [Math.min(a, b), z - 0.35, Math.max(a, b), z + 0.35]; }))],
    },
    s8: {
        datei: 'si-s8', auge: [0, 6.2, 8.3], huelle: true, versatz: -2.115,         // huelle: vor den Scheiben sieht man Schere und Bohrer
        boeden: [
            { r: [-1.7, -8.85, 1.7, -4.1], y: 2.4 }, { r: [-0.78, -4.4, 0.78, -3.9], y: 2.4 },
            { r: [-4.0, -4.02, 4.0, -2.24], y: 2.4 }, { r: [-2.75, -2.3, 4.0, -0.45], y: 2.4 }, { r: [-4.0, -0.5, 4.0, 2.62], y: 2.4 },
            { r: [-3.05, -1.86, -2.6, -0.88], y: 2.4 }, { r: [-4.5, -2.2, -2.9, -0.54], y: 2.4 },
            { r: [-0.8, 2.55, 0.8, 5.08], y: [2.4, 4.9] }, { r: [-2.2, 5.06, 2.2, 7.55], y: 4.9 },
        ],
        fest: [[3.4, -3.95, 5, -0.25, 2, 4], [3.55, 0.45, 5, 2.45, 2, 4], [-5, -3.8, -3.65, -2.6, 2, 4], [-5, -0.4, -2.92, 1.06, 2, 4], [-5, 1.2, -3.4, 2.55, 2, 4], [0.86, -3.0, 2.05, -1.0, 2, 4], [1.55, 1.98, 3.15, 2.7, 2, 4], [-2.72, 2.26, -1.18, 2.7, 2, 4],
            [1.36, 5.22, 2.6, 7.32, 4.6, 7], [-2.6, 5.4, -1.7, 7.1, 4.6, 7], [-1.42, 7.32, 1.42, 10, 4.6, 7]],
        raeume: [{ name: 'Laderaum', z: [-10.4, -4.12] }, { name: 'Werkstatt', z: [-4.12, 2.7] }, { name: 'Treppe', z: [2.7, 5.1], sonne: 0.1 }, { name: 'Brücke', z: [5.1, 11], sonne: 0.8 }],
        tueren: [{ name: 'LADERAUM', pos: [0, 2.4, -4.15], dreh: 0, breite: 1.6, r: 2.2 }, { name: 'SCHLEUSE', pos: [-2.85, 2.4, -1.37], dreh: PI / 2, breite: 1, r: 1.7 }],
        schirme: [['lader', [0, 0, 0], 0, [1.75, 3.95, -4.023], [0.86, 0.54], 0], ['ziel', [-1.95, 2.4, 2.6], PI, [0, 1.72, 0.107], [1.5, 0.86], -0.06],
            ['harpune', [-2.26, 4.9, 6.25], PI / 2, [-0.4, 1.37, 0.166], [0.7, 0.44], 0.2], ['bohrer', [-2.26, 4.9, 6.25], PI / 2, [0.4, 1.37, 0.166], [0.7, 0.44], 0.2]],
        wuerfel: wuerfel([2.24, -2.24], [2.46, 3.28, 4.1], [-8.57, -7.75, -6.93, -6.11, -5.36, -4.62]),
        punkte: [{ tun: 'sitz', pos: [0, 6.95], y: 4.9, r: 1.1 }, { tun: 'direkt', pos: [-1.3, 5.3], y: 4.9, r: 0.75 }, { tun: 'koje', pos: [1.05, 6.3], y: 4.9, r: 0.9 }, { tun: 'kaffee', pos: [3.2, 1.45], y: 2.4, r: 1 }, { tun: 'anzug', pos: [-3.3, -3.2], y: 2.4, r: 0.9 }, { tun: 'luke', pos: [-3.8, -1.37], y: 2.4, r: 0.9 }],
        sitz: { pos: [0, 6.9], blick: PI },
        kammer: { r: [-4.5, -2.2, -2.9, -0.54], y: 2.4, drin: -4.0, mitte: [-3.65, -1.37] },
        luke: { angel: [-5.42, 4.7], winkel: -1.72 }, rampe: { gelenk: [-4.5, 2.35], laenge: 4.5, winkel: 0.545, r: [-8.35, -2.12, -4.46, -0.62], oben: 2.4, fuss: [-8.45, -1.37] },
        draussen: [-7.6, 3.6, -1.37],
        // unter Schere und Bohrer kann man durchlaufen, sie stehen über drei Meter hoch
        aussen: [[-5.8, -13.2, 5.8, -2.2], [-5.8, -0.54, 5.8, 11.6], [-2.85, -2.2, 5.8, -0.54], [5.8, -14.4, 9.5, -3.9], [-9.5, -14.4, -5.8, -3.9], ...[-1, 1].flatMap(s => [[0.45, 2.1], [6.0, 8.9]].map(([z0, z1]) => { const a = s * 5.8, b = s * 9; return [Math.min(a, b), z0, Math.max(a, b), z1]; }))],
    },
    mf40: {
        datei: 'si-mf40', auge: [0, 9.45, -18], huelle: true, blende: true,      // Flugkamera steht höher als der Sitz: kurzes Abblenden beim Hinsetzen
        boeden: [
            // Eingangshalle, Schleuse, Stufen zum Mannschaftsdeck
            { r: [-2.95, 16.0, 4.3, 17.95], y: 3.4 }, { r: [-2.95, 17.9, -1.0, 19.5], y: 3.4 }, { r: [-4.5, 18.36, -1.0, 19.5], y: 3.4 }, { r: [1.0, 17.9, 4.4, 19.5], y: 3.4 },
            { r: [-3.25, 16.78, -2.8, 17.72], y: 3.4 }, { r: [-4.67, 16.45, -3.11, 18.05], y: 3.4 }, { r: [-0.9, 17.9, 0.9, 19.62], y: [3.4, 4.7] }, { r: [-4.6, 19.6, 4.6, 24.3], y: 4.7 },
            // Ladegang, Maschinenraum (um die Treppe herum), Treppe, Brücke (um das Treppenloch herum)
            { r: [-0.64, -16.1, 0.64, 16.05], y: 3.4 }, { r: [-3.0, -24.3, 0.62, -16.05], y: 3.4 }, { r: [1.78, -24.3, 3.0, -16.05], y: 3.4 }, { r: [0.6, -17.25, 1.8, -16.05], y: 3.4 }, { r: [0.6, -24.3, 1.8, -23.0], y: 3.4 },
            { r: [0.62, -22.9, 1.78, -17.2], y: [8.1, 3.4] }, { r: [-1.85, -23.85, 0.62, -20.2], y: 8.1 }, { r: [0.6, -23.85, 1.78, -22.85], y: 8.1 }, { r: [-2.4, -20.25, 2.4, -17], y: 8.1 },
        ],
        fest: [[1.6, 15.9, 3.7, 16.5, 3, 6], [3.3, 17.3, 4.5, 19.0, 3, 5], [3.8, 19.7, 4.9, 24.3, 4.5, 7], [-4.9, 19.95, -4.05, 22.2, 4.5, 7], [-4.9, 22.3, -3.45, 24.0, 4.5, 7], [-1.9, 22.95, 1.9, 23.6, 4.5, 7], [-0.55, 23.8, 0.55, 24.9, 4.5, 7],
            [-2.4, -22.2, -0.3, -20.2, 3, 7], [-2.1, -24.4, -0.3, -23.75, 3, 5], [-2.5, -22.3, -1.7, -20.5, 8, 10], [-2.8, -20.05, -2.05, -18.75, 8, 10], [2.05, -20.05, 2.8, -18.75, 8, 10], [-1.42, -18.98, 1.42, -16, 8, 10], [-2.9, -18.72, 2.9, -16, 8, 10]],
        raeume: [{ name: 'Eingangshalle', z: [15.92, 19.6] }, { name: 'Mannschaftsdeck', z: [19.6, 26], y: 4.7, sonne: 0.7 }, { name: 'Ladegang', z: [-16, 15.92], y: 3.4 }, { name: 'Maschinenraum', z: [-24.5, -16], y: 3.4 }, { name: 'Brücke', z: [-24.5, -16], y: 8.1, sonne: 0.8 }],
        tueren: [{ name: 'LADEGANG', pos: [0, 3.4, 15.92], dreh: 0, breite: 1.04, r: 2.2 }, { name: 'MASCHINE', pos: [0, 3.4, -16.02], dreh: 0, breite: 1.04, r: 2.2 }, { name: 'SCHLEUSE', pos: [-3.05, 3.4, 17.25], dreh: PI / 2, breite: 1, r: 1.7 }],
        schirme: [['lader', [-1.2, 3.4, -24.3], 0, [-0.425, 1.37, 0.106], [0.75, 0.44], -0.08], ['nav', [-1.2, 3.4, -24.3], 0, [0.425, 1.37, 0.106], [0.75, 0.44], -0.08],
            ['container', [-2.28, 8.1, -21.4], PI / 2, [-0.425, 1.37, 0.166], [0.75, 0.44], 0.1], ['kran', [-2.28, 8.1, -21.4], PI / 2, [0.425, 1.37, 0.166], [0.75, 0.44], 0.1]],
        // Leuchten an den 24 Ladeklappen: so viele Container sind voll
        wuerfelFest: true, wuerfel: [0, 1, 2, 3, 4, 5].flatMap(i => [-1, 1].flatMap(s => [4.38, 4.965].map(y => [s * 0.682, y, 12.75 - 5.1 * i + s * 0.92]))),
        punkte: [{ tun: 'sitz', pos: [0, -19.35], y: 8.1, r: 1.15 }, { tun: 'direkt', pos: [-1.3, -23.1], y: 8.1, r: 0.8 }, { tun: 'koje', pos: [3.4, 20.85], y: 4.7, r: 1 }, { tun: 'koje', pos: [3.4, 23.0], y: 4.7, r: 1 }, { tun: 'kaffee', pos: [-3.6, 21.1], y: 4.7, r: 1 },
            { tun: 'anzug', pos: [2.7, 17.0], y: 3.4, r: 1 }, { tun: 'luke', pos: [-3.95, 17.25], y: 3.4, r: 0.9 }],
        sitz: { pos: [0, -19.4], blick: PI },
        kammer: { r: [-4.67, 16.45, -3.11, 18.05], y: 3.4, drin: -4.15, mitte: [-3.85, 17.25] },
        luke: { angel: [-4.85, 5.68], winkel: -1.72 }, rampe: { gelenk: [-4.78, 3.34], laenge: 6.05, winkel: 0.597, r: [-9.76, 16.5, -4.65, 18.0], oben: 3.4, fuss: [-9.85, 17.25] },
        draussen: [-7.6, 4.6, 17.25],
        aussen: [[-5.2, 15.7, 5.2, 16.42], [-5.2, 18.08, 5.2, 19.2], [-6.2, 19.2, 6.2, 27.8], [-3.05, 16.42, 5.2, 18.08], [-5.3, -16.2, 5.3, 15.7], [-5.8, 11.9, 5.8, 13.7], [-5.8, 1.7, 5.8, 3.5], [-5.8, -13.6, 5.8, -11.8], [-8.2, -28, 8.2, -16.2]],
    },
};
