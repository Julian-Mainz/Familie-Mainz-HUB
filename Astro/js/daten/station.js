// Astro räumt auf – die Station außen als Daten (Teil 3, T3-2 „Neue Außenhülle“).
// Stillstehendes Hauptdeck als geschlossene Station: eine durchgehende Hülle (Kiel, Achterschiff, Mittelschiff, Bug, Brücke) umschließt die Räume
// aus raeume.js knapp; Fenster der Räume werden auf die Hülle übertragen, die Luftschleuse liegt in einer offenen Bucht.
// Außen herum dreht sich der Wohnring (Ø 340 m, eine Runde in 26 Sekunden ≈ Erdschwerkraft), getragen von 6 Speichen auf einem Lagerring;
// feste Stützen verbinden den Lagerring mit dem Deck. Andocken, Hangar, Abgabeports und Luftschleuse sitzen am stillen Deck.
// Lokale Achsen: +x zeigt zu Sektor 1, y nach oben, der Ring dreht sich um die x-Achse.
import { RAEUME } from './raeume.js';

// Innen → außen: um 180° gedreht und so verschoben, dass die Mitte des Decks im Ursprung liegt.
// So zeigt der Maschinenraum mit der Wertstoff-Annahme zu den Sektoren, das Hangartor nach hinten.
export const DECK = {
    mitte: [16, 10],                 // Innenkoordinaten (x, z), die außen zur Stationsmitte werden
    wand: 0.8,                       // Wandstärke der Hülle
    dach: 1.2,                       // Dachstärke über der Raumhöhe
    boden: 1.5,                      // Bodenplatte unter den Räumen
    dunkel: ['maschinen', 'lager', 'werkstatt', 'rumms', 'werner'],   // Betriebsräume in dunklem Blech
};
export const innenNachAussen = (x, y, z) => [DECK.mitte[0] - x, y, DECK.mitte[1] - z];

// Hüllblöcke (lokal, Grundriss als Vieleck in x/z, Höhe y; fase = abgeschrägte Kanten; guerte = Höhen der Gurtbänder, sonst automatisch). kaesten = Rechtecke für Zusammenstöße [x0, z0, x1, z1].
export const RUMPF = [
    { id: 'kiel', name: 'Kiel mit Technikdeck und Vorfeld', y: [-9, -1.5], fase: 2.5, mat: 'rumpfD',
        poly: [[-90, -70], [-8, -70], [-8, -54], [17, -54], [17, -60], [74, -60], [74, -66], [98, -66], [98, 28], [76, 28], [50, 50], [14, 70], [-90, 70]],   // vor Aussichtsdeck und Leitstelle schmal: freier Blick nach unten zur Erde
        kaesten: [[-90, -70, -8, 28], [-8, -54, 17, 28], [17, -60, 74, 28], [74, -66, 98, 28], [-90, 28, 50, 50], [-90, 50, 14, 70]] },
    { id: 'achterschiff', name: 'Achterschiff mit Schauraum', y: [-1.5, 20.5], fase: 2, mat: 'rumpf',
        poly: [[-85.5, -68], [-8, -68], [-8, -7], [-85.5, -7]], kaesten: [[-85.5, -68, -8, -7]] },
    { id: 'mittelschiff', name: 'Mittelschiff', y: [-1.5, 17], fase: 2, mat: 'rumpf',
        poly: [[-8, -7], [-8, -52], [17, -52], [17, -58], [74, -58], [74, 26], [46, 26], [46, 42], [35, 42], [35, 48], [10.8, 48], [10.8, 21.2], [33.2, 21.2], [33.2, 2.8], [10.8, 2.8], [10.8, -7]],
        kaesten: [[-8, -52, 17, -7], [17, -58, 74, -7], [10.8, -7, 74, 2.8], [33.2, 2.8, 74, 26], [10.8, 21.2, 33.2, 48], [33.2, 26, 46, 42], [33.2, 42, 35, 48]] },
    { id: 'bug', name: 'Bug mit Wertstoff-Annahme', y: [-1.5, 22], fase: 2, mat: 'rumpfD', guerte: [],
        poly: [[74, -64], [96, -64], [96, 26], [74, 26]], kaesten: [[74, -64, 96, 26]] },
    { id: 'bruecke', name: 'Brücke über der Leitstelle', y: [16, 24], fase: 1.5, mat: 'rumpf',
        poly: [[20, -56], [44, -56], [44, -38], [20, -38]], kaesten: [[20, -56, 44, -38]] },
];
export const HANGAR = { aussen: [-65, -7, 11, 68], dach: [22.2, 26] };   // Hangarhülle: offen nach −x (Kraftfeld), Dach darüber

export const STATION = {
    ring: { x: 0, y: 8, radius: 170, rohr: 9, runde: 26 },        // Wohnring: Mitte der Röhre bei 170 m, Röhre Ø 18 m; eine Runde in 26 s
    lagerring: { radius: 90, rohr: 2.6 },                          // Drehlager um das Deck: innen fest, außen dreht er mit dem Ring
    speichen: [0, 60, 120, 180, 240, 300],                         // Winkel in der Ringebene (Grad, 90 = oben), mit Aufzügen
    stuetzen: [{ z: 40, seite: 1 }, { z: -40, seite: 1 }, { z: 40, seite: -1 }, { z: -40, seite: -1 }],   // feste Stützen: senkrecht vom Dach (seite 1) bzw. vom Unterdeck (−1) zum Lagerring
    krankenstation: 30,                                            // Lage der Krankenstation im Ring (Grad)
    annahme: [74, -1.5, -64, 96, 22, 26],                          // Bug mit der Wertstoff-Annahme (Kasten x0,y0,z0,x1,y1,z1), Ports zeigen nach +x
    abgabeports: [-52, -36, -20, -4],                              // z-Lage der vier Ports an der Annahme
    portY: 5,
    andockschleusen: [-52, -36, -20, -4],                          // x-Lage an der Südwand des Hangars (unter den Fenstern)
    solarausleger: [{ x: -40, seite: 1, z0: 70 }, { x: -40, seite: -1, z0: -70 }, { x: 46, seite: 1, z0: 52.2 }, { x: 46, seite: -1, z0: -60 }],   // seite = ±z, z0 = Rand des Kiels
    fluegelJeAusleger: 3,                                          // 4 × 3 = 12 Doppelflügel
    kraene: [[93, -46, 2.4], [93, -12, 3.6]],                      // x, z, Ausrichtung (auf dem Dach der Annahme)
};

// Teile, die gebaut sein müssen (Prüfung im Test: alle vorhanden, Anzahl stimmt)
export const BAUPLAN = {
    kiel: 1, achterschiff: 1, mittelschiff: 1, bug: 1, bruecke: 1, hangartor: 1, schleusenbucht: 1, oberlicht: 1, ring: 1, lagerring: 1, speiche: 6, stuetze: 4, krankenstation: 1,
    abgabeport: 4, luftschleuse: 1, andockschleuse: 4, solarfluegel: 12, kran: 2, schriftzug: 1, antenne: 1,
};
