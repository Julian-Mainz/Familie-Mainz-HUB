// Astro räumt auf – Nordstern-Werft als Daten (Teil 12). Maße passen zu Astro/werkstatt/werft.py.
// Eigener Rahmen: Mitte der Kuppelhalle auf dem Deck = 0/0/0, nicht gedreht. Arm i ist um 72° · i um die Hochachse gedreht und zeigt im Armrahmen nach +z.
const PI = Math.PI, GRAD = PI / 180;
export const ORT = [-516, 300, 737];                                   // Welt: frei neben dem Schrottfeld, von Depot-01 aus in der Sonne
export const ARM = [[7.5, 20], [17, 47], [17.5, 74], [9, 101], [2.2, 112]];   // halbe Breite, Abstand von der Mitte
export const armWinkel = i => 72 * i * GRAD;
export const HALLE = { innen: 20.3, aussen: 21.8, deck: 25, tresen: 3.75 };
// Tore in Grad: fünf Arme und das Fährdock (36°); halbe Breite
export const TORE = [0, 36, 72, 144, 216, 288], TOR_HALB = 2.68;
export const FAEHRDOCK = { winkel: 36 * GRAD, r: [-4.4, 24, 4.4, 35.8], schiff: 41 };
// Runde Hindernisse in der Halle [Grad, Abstand, Radius]: Sitzgruppen und Sockel mit den kleinen Tierschiffen
export const RUND = [...[1, 2, 3, 4].map(i => [72 * i + 36, 13.2, 2.75]), ...[72, 144, 216].map(g => [g - 17, 16.2, 1.05])];
// Hindernisse auf den Armen, Armrahmen: [Arm, x0, z0, x1, z1]
export const FEST = [
    ...[0, 1, 2, 3].map(i => [i, -7.3, 39.8, -3.7, 40.4]),                // Tafeln
    [0, 8.5, 38.3, 13, 44.6], [1, 12.2, 50.5, 14.2, 53.5], [1, -14.2, 50.5, -12.2, 53.5],
    [2, -13.5, 42.3, -9, 48.6], [2, 8.8, 44.3, 13.4, 50.6], [2, 14.2, 58, 16.2, 61], [2, -16.2, 63.5, -14.2, 66.5],
    [3, -14, 42.3, -9.5, 48.6], [3, 13.6, 52.5, 15.6, 55.5], [3, -15.6, 52.5, -13.6, 55.5],
    [4, -4.4, 45.5, 4.4, 80.5], [4, -11.9, 56.6, -7.1, 65.4], [4, 7.1, 58.6, 11.9, 65.4], [4, 7.5, 42.3, 12, 48.6], [4, -12.1, 68.9, -7.9, 77.5], ...[50, 74].flatMap(z => [[4, 13.6, z - 1.7, 17.2, z + 1.7], [4, -17.2, z - 1.7, -13.6, z + 1.7]]),
];
// Geländer am Hals der Arme (|x| nahe Kante − 0,9 zwischen diesen Abständen)
export const GELAENDER = [25.4, 43.7];
// Körper für fliegende Schiffe und Astro im Anzug: [Arm oder null, x0, y0, z0, x1, y1, z1]
export const KOERPER = [
    ...[0, 1, 2, 3, 4].map(i => [i, -1.2, -9, 22, 1.2, -2, 70]), ...[0, 1, 2, 3, 4].map(i => [i + 0.5, -6.7, -32.1, 12, 6.7, -31, 46]), [0.5, -4.7, -0.8, 24, 4.7, 0, 36],
    ...[[4, 50, 18.2], [4, 74, 18.2]].flatMap(([i, z, h]) => [[i, 13, 0, z - 1.6, 17, h, z + 1.6], [i, -17, 0, z - 1.6, -13, h, z + 1.6], [i, -14, h - 2.4, z - 1.3, 14, h, z + 1.3]]), [4, -4, 0, 46, 4, 7.6, 80],
];
// Docks: Arm, ausgestelltes Schiff (null = noch im Bau) und Text der Tafel
export const DOCKS = [
    { arm: 0, titel: 'BESUCHERPAD' }, { arm: 1, schiff: 'l3', titel: 'LIBELLE', tier: 'libelle', dock: 'Libellen-Dock', probe: 'Links Klick saugt, F scannt.' },
    { arm: 2, schiff: 's8', titel: 'SKORPION', tier: 'skorpion', dock: 'Skorpion-Dock', probe: 'Links Klick saugt. Mit rechts schneidet die Schere jedes Wrack klein.' },
    { arm: 3, schiff: 'w56', titel: 'WAL', tier: 'wal', dock: 'Wal-Dock', probe: 'Links Klick saugt. Mit G schickst du die vier Drohnen los. Der Recycler läuft erst, wenn der Wal dir gehört.' },
];
export const TAFEL = { x: -5.5, y: 1.95, z: 39.98, breite: 3.0, hoehe: 1.8 };
export const PAD_Z = id => id > 40 ? 73 : 62;                             // Mitte des Schiffs auf dem Arm nach Länge
// Bibers Lehrlinge (js/werftleben.js). arm = Ort im Armrahmen (null: Rahmen der Halle), blick = Richtung im selben Rahmen (0 = +z), farbe = Helm und Latz.
// weg: Punkte, die er abläuft [x, z, Wartezeit, Blick beim Warten]; mit = Kiste tragen zwischen diesen Punkten
export const LEHRLINGE = [
    { id: 'knabber', name: 'Knabber', tut: 'schweissen', arm: 4, x: 4.95, z: 63, blick: -PI / 2, farbe: 0xf2b21d, sagt: ['Nicht in die Funken gucken! Hab ich auch mal. Einmal.', 'Eine Naht, so glatt wie ein Biberzahn.'] },
    { id: 'nagel', name: 'Nagel', tut: 'haemmern', arm: 4, x: -6.35, z: 61, blick: -PI / 2, farbe: 0xe0572a, sagt: ['Klopf, klopf! Wer da? Die nächste Rumpfplatte.', 'Biber sagt, ich soll leiser hämmern. Was hat er gesagt?'] },
    { id: 'spaene', name: 'Späne', tut: 'tragen', arm: 1, weg: [[0, 6.6, 3, PI], [0.9, 17, 0], [1.4, 30, 0], [6, 42, 0], [9.6, 45.2, 4, 0]], mit: [0, 4], farbe: 0x2f8fd0, sagt: ['Kiste rein, Kiste raus. Ich zähl schon Schritte statt Schäfchen.', 'Vorsicht, hier drin sind die guten Schrauben!'] },
    { id: 'planke', name: 'Planke', tut: 'polieren', arm: 1, x: 4.6, z: 64.4, blick: -PI / 2, farbe: 0x35a86b, sagt: ['Wenn du dich drin spiegeln kannst, ist es fertig.', 'Bitte nicht anfassen. Na gut, einmal.'] },
    { id: 'duebel', name: 'Dübel', tut: 'giessen', arm: null, weg: [108, 180, 252, 324, 0, 54].map((g, i) => [Math.sin(g * GRAD) * 9.7, Math.cos(g * GRAD) * 9.7, i < 4 ? 7 : 0, i < 4 ? g * GRAD : null]), farbe: 0xb06bd0, sagt: ['Pflanzen im All. Biber knabbert sie heimlich an, ich hab’s gesehen.', 'Ohne Grün keine Ideen. Sagt der Chef.'] },
    { id: 'stift', name: 'Stift', tut: 'winken', arm: 0, x: -9.6, z: 46.5, blick: 0.5, farbe: 0xe8edf0, sagt: ['Links, rechts, runter. Ganz einfach. Für mich.', 'Landest du heute noch? Meine Stäbe leuchten extra für dich!'] },
];
// Portalkräne am Baudock (Arm 4): z = Lage, seite = wo die Last auf dem Deck steht. Höhen des Hakens über Deck: unten, fahren, über dem Rumpf
export const KRAENE = [{ z: 50, seite: -9.6, t: 0 }, { z: 74, seite: 9.6, t: 27 }], KRAN = { katze: 15.6, seil: 15, unten: 3.45, oben: 13.2, rumpf: 11.4, last: [2.4, 1.35] };
// Frachtdrohnen pendeln zwischen Skorpion-Dock und Baudock: [Arm, x, z, Höhe über den Kisten]
export const FRACHT = { a: [2, -12.4, 44.6, 4.2], b: [4, 9.8, 45.4, 4.2], hoehe: 27, takt: 84 };
