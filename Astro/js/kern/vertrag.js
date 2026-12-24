// Astro räumt auf – Schnittstellen-Vertrag (Fahrplan Schritt 0).
// Feste IDs für alles, was im Spielstand, in den Raumdaten oder zwischen Modulen weitergegeben wird.
// Regeln: IDs werden nie umbenannt oder neu vergeben. Was wegfällt, bleibt als „alt“ stehen und wird beim Laden umgewandelt.
// Neue IDs nur anhängen. Jede Änderung am Spielstand-Aufbau erhöht SPIELSTAND_VERSION und bekommt eine Umwandlung in save.js.
// Die gleiche Liste steht lesbar in Astro/konzept/VERTRAG.md.

export const VERTRAG = 1;                  // Version dieses Vertrags
export const SPIELSTAND_VERSION = 10;      // 1 = bis Astro 1.5, 2 = ab Fundament (Schiff „b7“ heißt „b1“), 3 = ab 1.12 (Schiffs-Ausbau und Tankstand), 4 = ab 1.13 (Anzug-Akku, Fundstücke), 5 = ab 1.14 (höchstens 30 Drohnen, Strom-Restbetrag), 6 = ab 1.15 (Eigenbau „bau“), 7 = ab 1.16 (Sauerstoff „o2“, Rucksack nach Sorten „bag.k“, Bauteil-Drehung), 8 = ab 1.18 (Teil 2: Stationsbetrieb „betrieb“), 9 = ab 1.67 (Teil 13: fester Ort am Mond, Schrottfeld mit drei Zonen, Aufträge mit ID „missionen“), 10 = ab 1.80 (Teil 14: Stationen weit auseinander, „shipPos“ mit dem Ort als sechstem Wert)

// Maßstab und Achsen (gilt für Code-Modelle und .glb-Dateien)
export const EINHEIT = 'm';                // 1 Einheit = 1 Meter
export const OBEN = '+y';                  // +Y ist oben
export const VORNE = '+z';                 // Bug / Vorderseite zeigt nach +Z (glTF-Standard)
export const RASTER = [2, 4, 10];          // Baukasten-Raster in Metern

// Sektoren (Reihenfolge = Freischaltung, Index im Spielstand „sec“)
export const SEKTOREN = ['feld-rand', 'feld-mitte', 'feld-kern'];   // Zonen des Schrottfelds (Teil 13)
export const SEKTOREN_ALT = ['parkbucht', 'satelliten-friedhof', 'schrauben-ring', 'kabelsalat-nebel', 'raketen-allee', 'panel-schwarm', 'grosse-wolke', 'chaos-kern'];

// Schiffe (Spielstand „ships“, „shipSel“). alt → neu
export const SCHIFFE = ['k1', 'b1', 'mf40', 'l3', 's8', 'w56', 'm5', 'r40'];
export const SCHIFFE_ALT = { b7: 'b1' };
export const EIGENBAU = 'eigen';                       // Schiff aus der Werkstatt (Teile im Spielstand „bau“)
export const BAUTEIL_IDS = ['cockpit', 'rumpf', 'keil', 'triebwerk', 'tank', 'container', 'duese', 'laser', 'greifer', 'solar', 'licht'];

// Werkzeuge (Spielstand „tool“, Taste 1–6)
export const WERKZEUGE = ['net', 'vac', 'beam', 'nade', 'laser', 'charge', 'rep', 'harp', 'bohr'];

// Fundstücke im All (Spielstand „funde“: { a, p, … }) und gepanzerte Wracks („wreckOpen“ = schon geknackte Wrack-IDs)
export const FUNDE = ['paket', 'seg'];

// Schrottarten
export const SCHROTT = ['schraube', 'blech', 'kabel', 'panel', 'gold'];

// Figuren (Roboter mit Laden oder Aufgabe)
export const FIGUREN = ['werner', 'rumms', 'luxx', 'kowalski', 'hank'];

// Räume der Station. „geplant“ = im Konzept, noch nicht gebaut
export const RAEUME = ['schleuse', 'gang', 'atrium', 'werner', 'rumms', 'schauraum', 'leitstelle', 'aussichtsdeck', 'quartier', 'hangar', 'wohnring', 'krankenstation', 'lager', 'werkstatt', 'garten', 'maschinen',
    'treppenhaus', 'galerie', 'gangA', 'gangB', 'gangC', 'gangD', 'loungeA', 'loungeB', 'loungeC', 'loungeD', 'padA1', 'padA2', 'padB1', 'padB2', 'padC1', 'padC2', 'padD1', 'padD2', 'frachtlager', 'drohnenbucht', 'annahme', 'gangV', 'aufzug0', 'aufzug1', 'aufzug2', 'aufzug3', 'aufzug4'];
export const RAEUME_GEPLANT = [];          // Café steht im Atrium (Bild 24)

// Bewohner (laufende Roboter, Aussehen in robots.js)
export const BEWOHNER = ['doc', 'frachtbot', 'crew1', 'crew2', 'barista', 'schrauber'];

// Baukasten-Teile
export const TEILE = ['wand', 'wand-tuer', 'fenster', 'rahmen', 'boden', 'decke', 'treppe', 'gelaender', 'saeule', 'terminal'];

// Einrichtung (Möbel-Bausteine, kern/moebel.js)
export const EINRICHTUNG = ['ausstellung', 'koje', 'spind', 'schreibtisch', 'regal', 'trophaeen', 'vitrine', 'kiste', 'griff', 'bodentext', 'konsole', 'stuhl', 'holotisch', 'bildschirmwand',
    'theke', 'werkbank', 'lochwand', 'laserregal', 'warnlampe', 'gasflasche', 'feuerloescher', 'korb', 'container', 'hangartor', 'laufkran',
    'cafetheke', 'hocker', 'sitzecke', 'sofa', 'tisch', 'pflanzwand', 'pflanzkuebel', 'fernrohr', 'infotafel', 'holotafel', 'poster',
    'medbett', 'medschrank', 'trennwand', 'hochregal', 'kabinentuer', 'bank', 'pinnwand', 'hydroregal', 'reaktor', 'batterieschrank', 'wassertank', 'schmelzofen', 'asop'];

// Modelle, die als .glb-Datei kommen können (Ordner Astro/modelle/<id>.glb)
export const MODELLE = ['test-kiste', 'k1', 'b1', 'mf40'];

// Schiffs-Ausbau (Spielstand „shipUp“ je Schiff, „shipFuel“ = Tankstand 0–1 je Schiff)
export const SCHIFF_AUSBAU_IDS = ['tank', 'lader', 'duese'];

// Aktionen in Interaktionszonen der Raumdaten: „art“ oder „art:ziel“
export const AKTIONEN = ['schleuse-raus', 'haendler', 'schiffe', 'schiff', 'erfolge', 'landefeld', 'info', 'werkstatt'];

// Prüft Daten gegen den Vertrag; gibt eine Liste mit Fehlern zurück (leer = alles gut)
export function pruefe({ sectors = [], ships = [], tools = [], kinds = [], raeume = {}, tueren = [] } = {}) {
    const f = [], hat = (liste, id, was) => { if (!liste.includes(id)) f.push(`${was} „${id}“ steht nicht im Vertrag`); };
    sectors.forEach((s, i) => { if (s.id !== SEKTOREN[i]) f.push(`Sektor ${i + 1} hat ID „${s.id}“, Vertrag sagt „${SEKTOREN[i]}“`); });
    ships.forEach(s => hat(SCHIFFE, s.id, 'Schiff')); tools.forEach(t => hat(WERKZEUGE, t.id, 'Werkzeug')); kinds.forEach(k => hat(SCHROTT, k.id, 'Schrottart'));
    for (const [id, r] of Object.entries(raeume)) {
        hat(RAEUME, id, 'Raum');
        (r.figuren || []).forEach(n => hat(FIGUREN, n.id, 'Figur'));
        (r.zonen || []).forEach(z => hat(AKTIONEN, z.aktion.split(':')[0], 'Aktion'));
        (r.modelle || []).forEach(m => hat(MODELLE, m.modell, 'Modell'));
        (r.einrichtung || []).forEach(e => hat([...EINRICHTUNG, ...TEILE], e.teil, 'Einrichtung'));
        (r.bewohner || []).forEach(b => hat(BEWOHNER, b.id, 'Bewohner'));
        (r.schiffe || []).forEach(s => hat(SCHIFFE, s.schiff, 'Schiff'));
    }
    tueren.forEach(t => (t.zwischen || []).forEach(id => hat(RAEUME, id, 'Raum')));
    return f;
}
