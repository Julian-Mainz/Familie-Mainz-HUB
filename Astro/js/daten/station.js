// Astro räumt auf – die Station außen als Daten (Fahrplan Schritt 3).
// Nach Bauplan Depot-01 (Bild 01) und Turnaround (Bild 22): Kern Ø 28 × 115 m, Ring außen Ø 152 m mit 6 Speichen,
// zwei Seitenmodule (Schleuse vorne, Antennen hinten), 4 Abgabeports, 4 Andockschleusen, 12 Solar-Doppelflügel,
// Kopfmodul mit Hangar, Heckkuppel, Frachtdeck mit Containern und Kränen. Lokale Achsen: Kern entlang z, Ports zeigen nach +x.

export const STATION = {
    rumpf: { radius: 14, von: -57.5, bis: 57.5 },
    ring: { radius: 71, rohr: 5 },                               // Mitte der Laufröhre bei 71 m → außen 76 m (Ø 152 m)
    speichen: [30, 90, 150, 210, 270, 330],                      // Winkel in der Ringebene (Grad, 90 = oben)
    seitenmodule: [
        { id: 'schleusenmodul', seite: 1, ende: 30, radius: 7 },  // vorne (+x): Luftschleuse am Ende
        { id: 'antennenmodul', seite: -1, ende: 30, radius: 7 },  // hinten (−x): Nabe mit Schüsseln
    ],
    abgabeports: [-44, -22, 22, 44],                             // z-Lage der vier Ports
    andockschleusen: [-36, -12, 12, 36],                         // z-Lage auf der Rückseite
    solarausleger: [{ z: -36, seite: 1 }, { z: -36, seite: -1 }, { z: 40, seite: 1 }, { z: 40, seite: -1 }],
    fluegelJeAusleger: 3,                                        // 4 × 3 = 12 Doppelflügel
    kraene: [[-7, 3, 0.6], [7, 49, -2.2]],                       // x, z, Ausrichtung
};

// Teile laut Bauplan, die gebaut sein müssen (Prüfung im Test: alle vorhanden, Anzahl stimmt)
export const BAUPLAN = {
    rumpf: 1, kopfmodul: 1, heckkuppel: 1, ring: 1, speiche: 6, seitenmodul: 2, abgabeport: 4, luftschleuse: 1,
    andockschleuse: 4, solarfluegel: 12, frachtdeck: 1, kran: 2, schriftzug: 1,
};
