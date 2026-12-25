// Astro räumt auf – Teil 13 (T13-1): der feste Ort am Mond und das große Schrottfeld.
// Die Station reist nicht mehr. Vor ihr liegt ein Schrottfeld mit drei Zonen: Rand (Kescher und Saugi), Mitte (erste Schiffe), Kern (große Brocken).
// Das Feld füllt sich laufend auf (js/daten/schrott.js). Hier stehen Ort, Zonen, Bestückung mit Wracks, Sonnenstürme und Schaufunde als Daten.

// Alle Zonen liegen hintereinander in dieser Richtung (Werft und Pads liegen anderswo), quer dazu ist das Feld breiter.
export const FELD_RICHTUNG = 0.35;
export const FELD_BREITE = 1.5;                                            // quer zur Flugrichtung so viel breiter als tief
// Zonen: Teile, Teile je sichtbarem Stück, Abstand, Höhe, Radius, Farbe. gewichte = Häufigkeit der Schrottarten.
// nest = dichter Klumpen am Eingang (Abstand vor der Mitte, Radius, Stücke): das erste Ziel für den Kescher.
// wracks = Anzahl, Stufen von–bis (Größe, Haltbarkeit, Prämie), dazu feste Plätze für besondere Wracks. antrieb = Drohnen-Antrieb, ab dem Sammler hinfliegen.
const FELD = [
    { id: 'feld-rand', name: 'Rand', im: 'am Rand', parts: 30000, per: 1, dist: 370, y: -4, r: 75, tint: 0x60a5fa, antrieb: 0, nest: { vor: 66, r: 8, stueck: 1600 },
        gewichte: { schraube: 46, blech: 28, kabel: 15, panel: 10.7, gold: 0.3 }, wracks: { anzahl: 8, stufen: [0, 1] },
        text: 'Kleine Teile und kleine Wracks, gleich vor der Station. Gut mit Kescher und Saugi.' },
    { id: 'feld-mitte', name: 'Mitte', im: 'in der Mitte', parts: 45000, per: 1, dist: 565, y: 12, r: 100, tint: 0xfb923c, antrieb: 1,
        gewichte: { schraube: 20, blech: 25, kabel: 27, panel: 27, gold: 1 }, wracks: { anzahl: 14, stufen: [2, 4] },
        text: 'Dichte Wolken und große Wracks. Hier lohnt sich das erste Schiff.' },
    { id: 'feld-kern', name: 'Kern', im: 'im Kern', parts: 120000, per: 2, dist: 790, y: -14, r: 120, tint: 0xef4444, antrieb: 3,
        gewichte: { schraube: 22, blech: 34, kabel: 18, panel: 25, gold: 1 }, wracks: { anzahl: 18, stufen: [5, 7], fest: ['funksat', 'funksat', 'funksat', null, null, null, 'sonde', 'sonde', 'lander', 'lander'] },
        text: 'Große Klumpen, Funksatelliten, alte Raumsonden und abgestürzte Lander. Für große Schiffe.' },
];

// Der Ort: Mondorbit. Strahlung gibt es an der Station keine, nur im Fernfeld (js/daten/erz.js).
export const MOND = { id: 'mond', name: 'Mondorbit', zonen: FELD,
    strahlung: 0, stuerme: { erstNach: 2400, abstand: [3600, 7200], warnung: 60, dauer: 45 },
    erde: { r: 0.11, pos: [-9000, 9500, -24000] }, spiegelBoden: { pos: [0, -5200, 0], r: 3600 } };   // spiegelBoden: Kugel, die im Umgebungsbild unter der Station liegt (Grundlicht der Stationen, bewusst kleiner als der echte Planet)

export const strahlung = () => MOND.strahlung;                            // an der Station; im Fernfeld gilt strahlungBei() aus js/daten/erz.js

// ---------- Besondere Funde für den Schauraum ----------
// Treiben einer nach dem anderen im Feld, mit gelbem Leuchtfeuer (ab so vielen gesammelten Teilen); nah heranfliegen birgt ihn, Kowalski bringt ihn in den Schauraum.
// Jedes ausgestellte Stück lockt Besucher an: alle 10 Minuten Spielzeit gibt es Trinkgeld im Atrium.
export const SCHAUFUNDE = [
    { id: 'wettersat', zone: 0, ab: 50000, herkunft: 'Polarbahn', modell: 'sat', name: 'Erhaltener Wettersatellit', text: 'Fast unversehrt – die Kamera zeigt noch Wolkenbilder von damals.', trinkgeld: 20000 },
    { id: 'funkantenne', zone: 1, ab: 150000, herkunft: 'Friedhofsorbit', modell: 'antenne', name: 'Alte Funkantenne mit Inschrift', text: 'Am Rand eingraviert: „Wir haben euch gehört.“', trinkgeld: 40000 },
    { id: 'schallplatte', zone: 1, ab: 400000, herkunft: 'Sonnenbahn', modell: 'sonde', name: 'Raumsonde mit Schallplatte', text: 'Goldene Platte mit Grüßen und Geräuschen von der Erde.', trinkgeld: 70000 },
    { id: 'mondlander', zone: 2, ab: 800000, herkunft: 'Mondoberfläche', modell: 'lander', name: 'Teile eines alten Mondlanders', text: 'Landebein und Abstiegsstufe einer frühen Mondlandung.', trinkgeld: 120000 },
    // Absturzstelle auf dem Planeten (Teil 15): liegen im Wrack der Kormoran (js/absturz.js), treiben also nie im Schrottfeld. funk = Kowalskis Antwort
    { id: 'schiffsglocke', wo: 'absturz', herkunft: 'Absturzstelle', modell: 'kr_f_glocke', name: 'Glocke der Kormoran', text: 'Wurde bei jedem Schichtwechsel geläutet. Der Klöppel fehlt nicht.', trinkgeld: 30000, funk: 'Die Glocke der Kormoran! Die kommt in den Schauraum. Und wehe, einer von den Besuchern läutet nachts.' },
    { id: 'flugschreiber', wo: 'absturz', herkunft: 'Absturzstelle', modell: 'kr_f_schreiber', name: 'Flugschreiber der Kormoran', text: 'Letzter Eintrag: „Ladung verrutscht. Wer hat die Katze nicht festgeschnallt?“', trinkgeld: 50000, funk: 'Der Flugschreiber! Ich habe reingehört: Die Mannschaft ist damals heil ausgestiegen. Schuld war eine Katze. Den Rest verstehe ich auch nicht.' },
    { id: 'winkekatze', wo: 'absturz', herkunft: 'Absturzstelle', modell: 'kr_f_katze', name: 'Goldene Winkekatze', text: 'Lag gut verpackt im Tresor. Winkt seit über hundert Jahren ohne Pause.', trinkgeld: 90000, funk: 'Moment. Der ganze Tresor, nur für eine Winkekatze? Aus Gold? Die bekommt den besten Platz im Schauraum!' },
];
export const TRINKGELD_TAKT = 600;
export const trinkgeld = st => SCHAUFUNDE.filter(f => (st.schauFunde || []).includes(f.id)).reduce((a, f) => a + f.trinkgeld, 0);

// ---------- Nur noch zum Umwandeln alter Spielstände (bis Version 1.66) ----------
export const ALTE_GEBIETE = { orbit1: { woher: 'aus Orbit 1', reise: 8 }, polar: { woher: 'aus der Polarbahn', reise: 8 }, geo: { woher: 'vom GEO-Friedhof', reise: 14 }, l1: { woher: 'vom Punkt L1', reise: 20 }, mond: { woher: 'aus dem Mondorbit', reise: 26 } };
export const ANTRIEB_PREISE = [50000, 1500000, 5000000, 10000000];         // was die Stufen des Stationsantriebs gekostet haben (werden erstattet)
