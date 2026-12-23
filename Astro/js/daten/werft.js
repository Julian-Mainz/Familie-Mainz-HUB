// Astro räumt auf – Nordstern-Werft als Daten (Teil 12). Maße passen zu Astro/werkstatt/werft.py.
// Eigener Rahmen: Mitte der Kuppelhalle auf dem Deck = 0/0/0, nicht gedreht. Arm i ist um 72° · i um die Hochachse gedreht und zeigt im Armrahmen nach +z.
const PI = Math.PI, GRAD = PI / 180;
export const ORT = [-516, 300, 737];                                   // Welt: in allen Gebieten frei, von Depot-01 aus in der Sonne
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
    [2, -9.2, 48, 9.2, 74], [2, -7, 79.8, 7, 88.5], [2, -13.5, 42.3, -9, 48.6], [2, 8.8, 44.3, 13.4, 50.6],
    [3, -11.8, 36, 11.8, 91], [3, -14, 42.3, -9.5, 48.6], [3, 12.2, 56, 17, 60], [3, -17, 56, -12.2, 60],
    [4, -4.4, 45.5, 4.4, 80.5], [4, -11.9, 56.6, -7.1, 65.4], [4, 7.1, 58.6, 11.9, 65.4], [4, 7.5, 42.3, 12, 48.6], [4, -12.1, 68.9, -7.9, 77.5], ...[50, 74].flatMap(z => [[4, 13.6, z - 1.7, 17.2, z + 1.7], [4, -17.2, z - 1.7, -13.6, z + 1.7]]),
];
// Geländer am Hals der Arme (|x| nahe Kante − 0,9 zwischen diesen Abständen)
export const GELAENDER = [25.4, 43.7];
// Körper für fliegende Schiffe und Astro im Anzug: [Arm oder null, x0, y0, z0, x1, y1, z1]
export const KOERPER = [
    ...[0, 1, 2, 3, 4].map(i => [i, -1.2, -9, 22, 1.2, -2, 70]), ...[0, 1, 2, 3, 4].map(i => [i + 0.5, -6.7, -32.1, 12, 6.7, -31, 46]), [0.5, -4.7, -0.8, 24, 4.7, 0, 36],
    [2, -9.2, 0, 47, 9.2, 10, 74], [2, -1.5, 9, 44, 1.5, 16, 53], [2, -6.5, 0, 79.5, 6.5, 3.4, 88], [3, -11.8, 0, 36, 11.8, 14.5, 91],
    ...[[3, 58, 20.2], [4, 50, 18.2], [4, 74, 18.2]].flatMap(([i, z, h]) => [[i, 13, 0, z - 1.6, 17, h, z + 1.6], [i, -17, 0, z - 1.6, -13, h, z + 1.6], [i, -14, h - 2.4, z - 1.3, 14, h, z + 1.3]]), [4, -4, 0, 46, 4, 7.6, 80],
];
// Docks: Arm, ausgestelltes Schiff (null = noch im Bau) und Text der Tafel
export const DOCKS = [
    { arm: 0, titel: 'BESUCHERPAD' }, { arm: 1, schiff: 'l3', titel: 'LIBELLE', tier: 'libelle' },
    { arm: 2, titel: 'SKORPION', tier: 'skorpion', bau: ['Bergungsschiff · 38 m', 'Zwei Scheren, Greifer und Bohrer', 'Schwanz mit schwerer Harpune'], stand: 'IM BAU' },
    { arm: 3, titel: 'WAL', tier: 'wal', bau: ['Sammelfrachter · 56 m', 'Maul mit Bartenreihe saugt ganze Wolken', 'Vier Drohnen auf den Flossen'], stand: 'IM BAU' },
];
export const TAFEL = { x: -5.5, y: 1.95, z: 39.98, breite: 3.0, hoehe: 1.8 };
export const PAD_Z = id => id > 40 ? 73 : 62;                             // Mitte des Schiffs auf dem Arm nach Länge
export const SCHWEISSEN = [[2, 6, 5.4, 66], [2, -5, 6.6, 55], [3, 8.4, 9.5, 70], [3, -6, 12.6, 64], [4, 3.4, 4.4, 60]];   // Funken an den Baustellen
