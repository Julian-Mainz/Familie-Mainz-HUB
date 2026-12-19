// Astro räumt auf – feste Spieldaten: Schrottarten, Sektoren, Upgrades, Aufträge, Erfolge, Funksprüche.
import { GEBIET } from './daten/gebiete.js';
export const SAVE_KEY = 'astro-aufraeumen-v1';
export const TOTAL = 1000000;
// Teil 2: In welchem Gebiet steht die Station? (steht im Spielstand). Seit Teil 3 (T3-1) wird beim Reisen nicht mehr neu geladen:
// gebietSetzen tauscht Sektoren und Schrottwerte im laufenden Spiel (GEBIET_AKTIV ist eine lebende Bindung).
export let GEBIET_AKTIV = (() => { try { const o = JSON.parse(globalThis.localStorage && localStorage.getItem(SAVE_KEY) || 'null'); return o && GEBIET[o.gebiet] && GEBIET[o.gebiet].sektoren ? GEBIET[o.gebiet] : GEBIET.orbit1; } catch (e) { return GEBIET.orbit1; } })();

// Schrottarten: Wert in Sternmünzen, Farbe(n), Größe
export const KINDS = [
    { id: 'schraube', name: 'Schraube', value: 1, size: 0.16, colors: [0x9aa4b2, 0xb8c0cc, 0x7c8796], weight: 46 },
    { id: 'blech', name: 'Blechteil', value: 2, size: 0.34, colors: [0xd97706, 0xb45309, 0x94a3b8, 0xe2e8f0], weight: 28 },
    { id: 'kabel', name: 'Kabelsalat', value: 3, size: 0.28, colors: [0xef4444, 0x22c55e, 0x3b82f6, 0xfacc15], weight: 15 },
    { id: 'panel', name: 'Solarpanel', value: 5, size: 0.5, colors: [0x1d4ed8, 0x1e3a8a, 0x2563eb], weight: 10.7 },
    { id: 'gold', name: 'Goldbolzen', value: 40, size: 0.2, colors: [0xfbbf24], weight: 0.3 },
];

// Sektoren: Teile insgesamt, sichtbare Stücke (Klumpen zählen mehrfach), Lage (Abstand, Winkel, Höhe), Radius, Freischaltung
export const SECTORS = [
    { id: 'parkbucht', name: 'Parkbucht am Wertstoffhof', parts: 2000, per: 1, dist: 147, ang: 0.35, y: -4, r: 13, cost: 0, tint: 0x60a5fa },
    { id: 'satelliten-friedhof', name: 'Satelliten-Friedhof', parts: 8000, per: 1, dist: 235, ang: 1.3, y: 18, r: 22, cost: 500, tint: 0xa78bfa },
    { id: 'schrauben-ring', name: 'Ring der Schrauben', parts: 20000, per: 1, dist: 355, ang: 2.35, y: -26, r: 32, cost: 5000, tint: 0x94a3b8 },
    { id: 'kabelsalat-nebel', name: 'Kabelsalat-Nebel', parts: 40000, per: 1, dist: 505, ang: 3.4, y: 30, r: 42, cost: 25000, tint: 0x4ade80 },
    { id: 'raketen-allee', name: 'Raketenstufen-Allee', parts: 80000, per: 1, dist: 685, ang: 4.45, y: -40, r: 54, cost: 80000, tint: 0xfb923c },
    { id: 'panel-schwarm', name: 'Panel-Schwarm', parts: 150000, per: 2, dist: 905, ang: 5.5, y: 45, r: 64, cost: 180000, tint: 0x38bdf8 },
    { id: 'grosse-wolke', name: 'Die Große Wolke', parts: 300000, per: 3, dist: 1165, ang: 0.9, y: -55, r: 76, cost: 450000, tint: 0xf472b6 },
    { id: 'chaos-kern', name: 'Kern des Chaos', parts: 400000, per: 4, dist: 1465, ang: 2.9, y: 60, r: 88, cost: 900000, tint: 0xef4444 },
];
const ORBIT1_SEKTOREN = SECTORS.map(d => ({ ...d })), KINDS_BASIS = KINDS.map(k => ({ ...k, colors: [...k.colors] }));
// Teil 3: die Station reicht mit Streben und Pads gut 175 m weit – kein Sektor liegt näher als 250 m (plus sein Radius) an der Mitte
export const SEKTOR_ABSTAND = 250;
// Gebiet setzen: dessen Sektoren, Schrottwerte, Gewichte, Namen und Farben (Orbit 1 = die Grundwerte)
export function gebietSetzen(g) {
    GEBIET_AKTIV = g;
    SECTORS.splice(0, SECTORS.length, ...(g.sektoren || ORBIT1_SEKTOREN).map(d => ({ ...d })));
    SECTORS.forEach((s, i) => { s.i = i; s.dist = Math.max(s.dist, SEKTOR_ABSTAND + s.r); s.count = Math.round(s.parts / s.per); s.cx = Math.cos(s.ang) * s.dist; s.cz = Math.sin(s.ang) * s.dist; s.cy = s.y; });
    KINDS.forEach((k, i) => { const b = KINDS_BASIS[i]; Object.assign(k, b, { colors: [...b.colors] });
        if (g.faktor !== 1) { k.value *= g.faktor; if (g.gewichte && g.gewichte[k.id] !== undefined) k.weight = g.gewichte[k.id]; if (g.namen && g.namen[k.id]) k.name = g.namen[k.id]; if (g.farben && g.farben[k.id]) k.colors = [...g.farben[k.id]]; } });
}
gebietSetzen(GEBIET_AKTIV);
export const UNLOCK_PCT = 0.5;

// Upgrades: Stufen mit Kosten und Wert. req = nur sichtbar/kaufbar, wenn Bedingung erfüllt
const geo = (base, f, n, round = 10) => Array.from({ length: n }, (_, i) => Math.round(base * Math.pow(f, i) / round) * round);
export const UPGRADES = [
    // Ausrüstung
    { id: 'bag', tab: 'ausruestung', icon: 'bag', name: 'Rucksack', unit: 'Teile', desc: 'So viel Schrott passt rein, bevor du zur Station musst.', vals: [25, 50, 100, 200, 400, 800, 1600], costs: [60, 250, 900, 3000, 10000, 35000] },
    { id: 'jet', tab: 'ausruestung', icon: 'jet', name: 'Jetpack', unit: 'm/s', desc: 'Grundtempo beim Fliegen. Mit Umschalt doppelt so schnell.', vals: [8, 11, 15, 20, 28, 38, 50], costs: [80, 400, 2000, 8000, 30000, 100000] },
    { id: 'scan', tab: 'ausruestung', icon: 'scan', name: 'Scanner', unit: 'm', desc: 'Taste F: zeigt Goldbolzen und piept in der Nähe des Sternsplitters.', vals: [0, 60, 120, 250], costs: [500, 4000, 25000], fmt: v => v ? v + ' m' : 'nicht vorhanden' },
    { id: 'akku', tab: 'ausruestung', icon: 'akku', name: 'Anzug-Akku', unit: 'Energie', desc: 'Jetpack und Werkzeuge ziehen Strom, der Kescher fast keinen. Geladen wird an der Schleuse, an den Abgabeports und in der Station – Strom kostet 0,15 ★ je Energie, bis 25 % gratis. Leer treibst du nur noch – Taste N ruft den Notruf (3 % vom Guthaben).', vals: [100, 160, 250, 400, 600, 900], costs: [300, 1500, 6000, 25000, 90000] },
    { id: 'strahl', tab: 'ausruestung', icon: 'strahl', name: 'Strahlenschutz', unit: '%', desc: 'Teil 2: Bleibeschichtung und Dosimeter für den Anzug. Im GEO-Friedhof sammelt sich draußen Strahlung an – ohne Schutz musst du nach 10 Minuten rein. An Schleuse, Ports, in der Station und im Schiff baut sich die Dosis wieder ab.', vals: [0, 50, 80, 95], costs: [150000, 600000, 2000000], req: s => !!s.betrieb, fmt: v => v ? v + ' % Schutz' : 'nicht vorhanden' },
    { id: 'sgen', tab: 'ausruestung', icon: 'sgen', name: 'Schild-Generator', unit: '%', desc: 'Teil 2: Schutzfeld am Anzug gegen Sonnenstürme (L1). Schaltet sich draußen bei Sturm von selbst ein und zieht dann 2 Energie je Sekunde aus dem Akku. Ohne ihn ist die Dosis im Sturm nach 25 Sekunden voll – gegen Stürme hilft Strahlenschutz nicht.', vals: [0, 60, 85, 98], costs: [500000, 2000000, 5000000], req: s => !!s.betrieb, fmt: v => v ? v + ' % Schutz im Sturm' : 'nicht vorhanden' },
    { id: 'tele', tab: 'ausruestung', icon: 'tele', name: 'Rucksack-Teleporter', unit: '', desc: 'Ist der Rucksack voll, wird er sofort zum Recycler gebeamt (10 % Gebühr).', vals: [0, 1], costs: [25000], fmt: v => v ? 'eingebaut' : 'nicht vorhanden' },
    // Werkzeuge
    { id: 'net', tab: 'werkzeuge', icon: 'net', name: 'Kescher', unit: 'm', desc: 'Präzise und fast ohne Strom. Nur der Kescher lässt Goldbolzen heil und fängt den Sternsplitter. Stufen erhöhen die Reichweite.', vals: [3.2, 4, 5, 6.5], costs: [40, 200, 1200] },
    { id: 'vac', tab: 'werkzeuge', icon: 'vac', name: 'Saugi 3000', unit: 'Teile/s', desc: 'Linke Maustaste halten: saugt Kleinkram im breiten Kegel, am schnellsten von allen. Solarpanels sind zu sperrig, Goldbolzen werden zerkratzt. Holt auch Netzpakete ein.', vals: [0, 6, 12, 25, 50, 90], costs: [150, 700, 3000, 12000, 45000], fmt: v => v ? v + ' Teile/s' : 'nicht vorhanden', range: [0, 6, 8, 10, 13, 16] },
    { id: 'beam', tab: 'werkzeuge', icon: 'beam', name: 'Traktorstrahl', unit: 'Teile/s', desc: 'Langer, schmaler Strahl mit der größten Reichweite. Zieht alles auf seiner Linie heran – auch Solarpanels, Netzpakete und Wracksegmente.', vals: [0, 30, 60, 120, 240], costs: [4000, 20000, 80000, 300000], fmt: v => v ? v + ' Teile/s' : 'nicht vorhanden', range: [0, 28, 38, 50, 65] },
    { id: 'nade', tab: 'werkzeuge', icon: 'nade', name: 'Netzgranate', unit: 'm', desc: 'Taste 4 oder rechte Maustaste: bündelt eine ganze Schrottwolke aus der Ferne zu einem Paket – auch wenn der Rucksack gerade voll ist. Einholen mit Saugi oder Traktorstrahl.', vals: [0, 4, 6, 9, 13], costs: [1500, 9000, 40000, 160000], fmt: v => v ? 'Radius ' + v + ' m' : 'nicht vorhanden' },
    { id: 'rep', tab: 'werkzeuge', icon: 'rep', name: 'Reparaturgerät', unit: '%/s', desc: 'Taste 7 (Teil 2): Linke Maustaste halten. Repariert die Station von außen (Zustand steigt) und Wracks vor dem Zerlegen – reparierte Wracks bringen 50 % mehr. Braucht Strom aus dem Anzug.', vals: [0, 1, 2, 4], costs: [8000, 30000, 90000], req: s => !!s.betrieb, fmt: v => v ? `${v} % Zustand/s` : 'nicht vorhanden' },
    { id: 'harp', tab: 'werkzeuge', icon: 'harp', name: 'Harpune', unit: '×', desc: 'Taste 8 (Teil 2): Für die riesigen Funksatelliten im GEO-Friedhof, die für den Schneidlaser zu groß sind. Linksklick schießt die Harpune ins Wrack, Maustaste halten zieht am Seil, bis ein Stück abreißt und zu dir kommt. Stück für Stück. Ziehen braucht Strom.', vals: [0, 1, 1.6, 2.5], costs: [300000, 1200000, 3000000], req: s => !!s.betrieb, fmt: v => v ? `Zugkraft × ${String(v).replace('.', ',')}` : 'nicht vorhanden', range: [0, 45, 60, 80] },
    { id: 'bohr', tab: 'werkzeuge', icon: 'bohr', name: 'Bohrer', unit: '×', desc: 'Taste 9 (Teil 2): Für die Mondbrocken im Mondorbit. Nah ran, auf eine helle Gesteinsader zielen und die Maustaste halten – das Gestein bricht heraus und kommt zu dir. Braucht Strom.', vals: [0, 1, 1.6, 2.5], costs: [1500000, 4000000, 10000000], req: s => !!s.betrieb, fmt: v => v ? `Bohrtempo × ${String(v).replace('.', ',')}` : 'nicht vorhanden', range: [0, 9, 11, 13] },
    // Automatik
    { id: 'schuerf', tab: 'automatik', icon: 'bohr', name: 'Schürfdrohne', unit: 'Drohnen', desc: 'Teil 2: Fliegt selbst von der Drohnenbucht zu den Mondbrocken in freigeschalteten Sektoren, bohrt eine Ader nach der anderen heraus und liefert das Gestein ab. Jede Stufe eine Drohne mehr.', vals: [0, 1, 2, 3], costs: [3000000, 8000000, 18000000], req: s => !!s.betrieb, fmt: v => v ? v + (v === 1 ? ' Drohne' : ' Drohnen') : 'keine' },
    { id: 'drones', tab: 'automatik', icon: 'drone', name: 'Sammler D-01', unit: 'Drohnen', desc: 'Fliegen selbstständig ins Einsatzgebiet, sammeln und liefern ab. Arbeiten auch, wenn das Spiel zu ist (dann halb so schnell, höchstens 8 Stunden).', vals: Array.from({ length: 31 }, (_, i) => i), costs: geo(1000, 1.2, 30), fmt: v => v + (v === 1 ? ' Drohne' : ' Drohnen') },
    { id: 'dgreif', tab: 'automatik', icon: 'drone', name: 'Greifer D-02', unit: 'Drohnen', desc: 'Schwere Bergungsdrohne: holt Wracksegmente und Netzpakete selbstständig zur Station und liefert sie ab.', vals: [0, 1, 2, 3, 4, 5], costs: [15000, 40000, 100000, 250000, 600000], req: s => s.up.drones > 0 },
    { id: 'dscout', tab: 'automatik', icon: 'scan', name: 'Scout D-03', unit: 'Drohnen', desc: 'Sensordrohne: kreist über dem Einsatzgebiet oder deinem Sektor, markiert Goldbolzen für den Kescher und spürt Sternsplitter auf.', vals: [0, 1, 2, 3], costs: [8000, 30000, 90000], req: s => s.up.drones > 0 },
    { id: 'dcap', tab: 'automatik', icon: 'box', name: 'Drohnen-Ladung', unit: 'Teile', desc: 'So viele Stücke bringt eine Drohne pro Flug.', vals: [5, 10, 20, 40, 80, 160], costs: [2500, 15000, 80000, 300000, 500000], req: s => s.up.drones > 0 },
    { id: 'dspd', tab: 'automatik', icon: 'jet', name: 'Drohnen-Antrieb', unit: 'm/s', desc: 'Fluggeschwindigkeit der Drohnen.', vals: [10, 16, 25, 40, 65, 100], costs: [2500, 12000, 60000, 250000, 800000], req: s => s.up.drones > 0 },
    // Schrott-Waffen (für Wracks)
    { id: 'laser', tab: 'waffen', icon: 'laser', name: 'Schneidlaser', unit: 'Schaden/s', desc: 'Taste 5: zerlegt Wracks in wertvolle Segmente (30 % mehr als die Prämie). Gepanzerte Wracks erst mit einer Sprengladung knacken. Mehr Stufen = schneller und weiter.', vals: [0, 25, 60, 140, 320, 700], costs: [800, 6000, 30000, 120000, 300000], fmt: v => v ? v + ' Schaden/s' : 'nicht vorhanden', range: [0, 30, 38, 48, 60, 75] },
    { id: 'boom', tab: 'waffen', icon: 'boom', name: 'Sprengladung', unit: 'Schaden', desc: 'Taste 6: an ein Wrack heften, nach drei Sekunden knallt es. Knackt die Panzerung von Tanks und Stationsmodulen. Was eine Ladung ganz zerlegt, bringt nur 60 % der Prämie. Ladungen kaufst du einzeln dazu.', vals: [0, 600, 2000, 6000, 18000], costs: [2500, 15000, 60000, 200000], fmt: v => v ? v.toLocaleString('de-DE') + ' Schaden' : 'nicht vorhanden' },
    // Station
    { id: 'rec', tab: 'station', icon: 'rec', name: 'Recycler', unit: '×', desc: 'Mehr Sternmünzen für jedes abgegebene Teil.', vals: [1, 1.25, 1.5, 2, 3, 4.5], costs: [3000, 15000, 60000, 250000, 800000], fmt: v => '× ' + String(v).replace('.', ',') },
    { id: 'gate', tab: 'station', icon: 'gate', name: 'Sprungtor', unit: '', desc: 'Schnellreise: in der Werkstatt unter „Sektoren“ in jeden freigeschalteten Sektor springen, mit Taste H zurück zur Station.', vals: [0, 1], costs: [5000], fmt: v => v ? 'gebaut' : 'nicht gebaut' },
];
export const UP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
export const TABS = [['ausruestung', 'Ausrüstung'], ['werkzeuge', 'Werkzeuge'], ['waffen', 'Schrott-Waffen'], ['automatik', 'Drohnen'], ['station', 'Station'], ['betrieb', 'Stationsbetrieb'], ['ausbau', 'Station ausbauen'], ['reise', 'Reisekarte'], ['tag', 'Tagesaufträge'], ['sektoren', 'Sektoren'], ['erfolge', 'Erfolge']];
export const CHARGE_PRICE = s => 150 * (1 + s.up.boom);              // Preis je Sprengladung

// Händler in der Station (Roboter) und was sie verkaufen
export const VENDORS = {
    werner: { name: 'Werner', job: 'Werkzeug & Ausrüstung', tabs: ['werkzeuge', 'ausruestung'], hi: ['Moin! Werner mein Name, Werkzeug mein Spiel.', 'Na, wieder was kaputtgekescht?', 'Für jeden Schrott das passende Werkzeug.'] },
    rumms: { name: 'Rumms', job: 'Schrottbrecher – Schrott-Waffen', tabs: ['waffen'], hi: ['RUMMS! Äh, hallo. Wracks zerlegen? Bist hier richtig.', 'Laser an, Wrack auf. So einfach.', 'Vorsicht mit den Ladungen. Ich hab nur noch zwei Finger.'] },
    luxx: { name: 'Luxx', job: 'Schiffe', tabs: [], ships: true, hi: ['Willkommen im Schauraum, Liebling.', 'Alle drei sind sofort lieferbar. Hank stellt dir dein Schiff auf Pad C2.', 'Diese Linien! Diese Triebwerke!'] },
    kowalski: { name: 'Kowalski', job: 'Leitstelle – Sektoren & Station', tabs: ['sektoren', 'tag', 'station', 'betrieb', 'ausbau', 'reise'], hi: ['Da bist du ja. Kaffee? Ach nee, du trinkst ja nix.', 'Die Leitstelle. Hier läuft alles zusammen. Meistens.', 'Neue Sektoren gibt es bei mir.'] },
    hank: { name: 'Hank', job: 'Werft – Drohnen', tabs: ['automatik'], hi: ['Hey Boss! Die Drohnen laufen rund.', 'Mehr Drohnen? Ich hab noch Platz in der Drohnenbucht.', 'Frisch geölt und startklar.'] },
    quartier: { name: 'Quartier', job: 'Erfolge & Statistik', tabs: ['erfolge'], hi: [] },
};

// Werkzeuge in der Leiste
export const TOOLS = [
    { id: 'net', key: '1', name: 'Kescher', need: () => true },
    { id: 'vac', key: '2', name: 'Saugi 3000', need: s => s.up.vac > 0 },
    { id: 'beam', key: '3', name: 'Traktorstrahl', need: s => s.up.beam > 0 },
    { id: 'nade', key: '4', name: 'Netzgranate', need: s => s.up.nade > 0, alt: true },
    { id: 'laser', key: '5', name: 'Schneidlaser', need: s => s.up.laser > 0 },
    { id: 'charge', key: '6', name: 'Sprengladung', need: s => s.up.boom > 0 },
    { id: 'rep', key: '7', name: 'Reparaturgerät', need: s => s.up.rep > 0, teil2: true },
    { id: 'harp', key: '8', name: 'Harpune', need: s => s.up.harp > 0, teil2: true },
    { id: 'bohr', key: '9', name: 'Bohrer', need: s => s.up.bohr > 0, teil2: true },
];

// Aufträge (der Reihe nach). check(s) → erledigt; reward in ★
export const MISSIONS = [
    { t: 'Fang 10 Teile', d: 'Fliege zum Schrott (Markierung) und fange ihn mit dem Kescher: Linksklick.', check: s => s.stat.caught >= 10, reward: 20 },
    { t: 'Ab zum Recycler', d: 'Fliege zurück zur Station und durch den leuchtenden Recycler-Ring.', check: s => s.stat.sold >= 10, reward: 30 },
    { t: 'Mehr Platz', d: 'Flieg zur Luftschleuse der Station (Taste E) und kauf drinnen bei Werner den größeren Rucksack.', check: s => s.up.bag >= 1, reward: 40 },
    { t: 'Saugi 3000', d: 'Kauf bei Werner den Staubsauger. Linke Maustaste halten saugt alles heran.', check: s => s.up.vac >= 1, reward: 80 },
    { t: 'Parkbucht halb sauber', d: 'Räume Sektor 1 zur Hälfte auf.', check: s => s.sec[0].done >= SECTORS[0].count * 0.5, reward: 150 },
    { t: 'Neues Gebiet', d: 'Schalte bei Kowalski in der Leitstelle den Satelliten-Friedhof frei.', check: s => s.unlocked >= 2, reward: 200 },
    { t: 'Fleißige Helfer', d: 'Kauf bei Hank in der Drohnenbucht deine erste Sammeldrohne.', check: s => s.up.drones >= 1, reward: 400 },
    { t: 'Großschrott', d: 'Kauf bei Rumms (Schrottbrecher) den Schneidlaser und zerleg ein Wrack. Wracks sind die großen Brocken in den Sektoren. Die Segmente holst du mit dem Kescher oder dem Traktorstrahl.', check: s => (s.stat.wrecks || 0) >= 1, reward: 800 },
    { t: 'Die Nadel im Heuhaufen', d: 'In jedem Sektor versteckt sich ein Sternsplitter. Finde einen und fang ihn mit dem Kescher (Taste 1). Der Scanner (Taste F) hilft.', check: s => s.found.length >= 1, reward: 600 },
    { t: 'Parkbucht blitzblank', d: 'Räume Sektor 1 komplett auf.', check: s => s.sec[0].done >= SECTORS[0].count, reward: 800 },
    { t: 'Besserer Recycler', d: 'Lass bei Kowalski den Recycler ausbauen (Station).', check: s => s.up.rec >= 1, reward: 1000 },
    { t: 'Ring der Schrauben', d: 'Schalte Sektor 3 frei.', check: s => s.unlocked >= 3, reward: 1500 },
    { t: 'Drohnen-Staffel', d: 'Habe 5 Drohnen im Einsatz.', check: s => s.up.drones >= 5, reward: 3000 },
    { t: 'Abkürzung', d: 'Lass bei Kowalski das Sprungtor bauen.', check: s => s.up.gate >= 1, reward: 2500 },
    { t: '10.000 Teile', d: 'Insgesamt 10.000 Teile aus dem Orbit geholt.', check: s => s.total >= 10000, reward: 5000 },
    { t: 'Kabelsalat', d: 'Schalte Sektor 4 frei.', check: s => s.unlocked >= 4, reward: 8000 },
    { t: '100.000 Teile', d: 'Zehn Prozent des Orbits sind sauber.', check: s => s.total >= 100000, reward: 40000 },
    { t: 'Die Große Wolke', d: 'Schalte Sektor 7 frei.', check: s => s.unlocked >= 7, reward: 150000 },
    { t: 'Kapitän', d: 'Kauf bei Luxx (Schauraum) dein erstes Schiff und starte es am ASOP-Terminal.', check: s => (s.ships || []).length >= 1 && (s.stat.shipFlights || 0) >= 1, reward: 25000 },
    { t: 'Der ganze Orbit', d: 'Hol alle 1.000.000 Teile raus.', check: s => s.total >= TOTAL, reward: 1000000 },
];

// Erfolge (auch im Game Center)
export const ACH = [
    { id: 'c1', e: '🧹', n: 'Erster Fang', d: 'Fange dein erstes Teil.', check: s => s.stat.caught >= 1 },
    { id: 'c1k', e: '🗑️', n: 'Fleißig', d: 'Sammle 1.000 Teile.', check: s => s.total >= 1000 },
    { id: 'c10k', e: '🚛', n: 'Müllabfuhr', d: 'Sammle 10.000 Teile.', check: s => s.total >= 10000 },
    { id: 'c100k', e: '🏭', n: 'Recycling-Riese', d: 'Sammle 100.000 Teile.', check: s => s.total >= 100000 },
    { id: 'c1m', e: '🌍', n: 'Sauberer Orbit', d: 'Sammle alle 1.000.000 Teile.', check: s => s.total >= TOTAL },
    { id: 's1', e: '✨', n: 'Parkbucht blitzblank', d: 'Räume Sektor 1 komplett auf.', check: s => s.sec[0].done >= SECTORS[0].count },
    { id: 's4', e: '🧽', n: 'Halbe Miete', d: 'Räume 4 Sektoren komplett auf.', check: s => s.sec.filter((x, i) => x.done >= SECTORS[i].count).length >= 4 },
    { id: 'u8', e: '🗺️', n: 'Entdecker', d: 'Schalte alle 8 Sektoren frei.', check: s => s.unlocked >= 8 },
    { id: 'f1', e: '⭐', n: 'Nadel im Heuhaufen', d: 'Finde einen Sternsplitter.', check: s => s.found.length >= 1 },
    { id: 'f8', e: '🌟', n: 'Sternensammler', d: 'Finde alle 8 Sternsplitter.', check: s => s.found.length >= 8 },
    { id: 'g10', e: '🪙', n: 'Goldgräber', d: 'Fange 10 Goldbolzen.', check: s => s.stat.gold >= 10 },
    { id: 'd1', e: '🛸', n: 'Erste Drohne', d: 'Kaufe eine Sammeldrohne.', check: s => s.up.drones >= 1 },
    { id: 'd25', e: '🐝', n: 'Schwarm', d: 'Habe 25 Sammler-Drohnen.', check: s => s.up.drones >= 25 },
    { id: 'trio', e: '🛰️', n: 'Drohnen-Trio', d: 'Habe je einen Sammler, Greifer und Scout.', check: s => s.up.drones > 0 && (s.up.dgreif || 0) > 0 && (s.up.dscout || 0) > 0 },
    { id: 'm1k', e: '💰', n: 'Taschengeld', d: 'Verdiene insgesamt 1.000 ★.', check: s => s.stat.earned >= 1000 },
    { id: 'm1m', e: '🏦', n: 'Schrottmillionär', d: 'Verdiene insgesamt 1.000.000 ★.', check: s => s.stat.earned >= 1000000 },
    { id: 'n100', e: '🕸️', n: 'Volltreffer', d: 'Fange 100 Teile mit einer Netzgranate.', check: s => s.stat.bestNade >= 100 },
    { id: 'all', e: '🔧', n: 'Voll ausgestattet', d: 'Kaufe jedes Werkzeug.', check: s => s.up.vac > 0 && s.up.beam > 0 && s.up.nade > 0 },
    { id: 'gate', e: '🌀', n: 'Abkürzung', d: 'Bau das Sprungtor.', check: s => s.up.gate > 0 },
    { id: 'in', e: '🚪', n: 'Willkommen an Bord', d: 'Geh durch die Luftschleuse in die Station.', check: s => (s.stat.inside || 0) >= 1 },
    { id: 'ship', e: '🚀', n: 'Träumen erlaubt', d: 'Besuch den Schiffshändler.', check: s => (s.stat.showroom || 0) >= 1 },
    { id: 'w1', e: '🔥', n: 'Abrissbirne', d: 'Zerleg dein erstes Wrack.', check: s => (s.stat.wrecks || 0) >= 1 },
    { id: 'w20', e: '🏗️', n: 'Schrottbrecher', d: 'Zerleg 20 Wracks.', check: s => (s.stat.wrecks || 0) >= 20 },
    { id: 'cap', e: '⚓', n: 'Kapitän', d: 'Kauf dein erstes Schiff.', check: s => (s.ships || []).length >= 1 },
    { id: 'fleet', e: '🚢', n: 'Flotte', d: 'Besitze alle drei Schiffe.', check: s => (s.ships || []).length >= 3 },
    { id: 'bau', e: '🛠️', n: 'Selbst gebaut', d: 'Bau dein erstes eigenes Schiff in der Werkstatt.', check: s => !!(s.bau && s.bau.teile && s.bau.teile.length) },
    { id: 'boom', e: '💥', n: 'Großer Knall', d: 'Zerleg ein Wrack mit einer Sprengladung.', check: s => (s.stat.boomKill || 0) >= 1 },
];

// Funksprüche von Kowalski (Leitstelle)
export const RADIO = {
    start: ['Moin Astro. Kowalski hier, Leitstelle Wertstoffhof Orbit 1.', 'Da draußen treiben eine Million Teile Schrott. Hier ist dein Kescher. Viel Spaß.'],
    full: ['Rucksack voll. Ab zum Recycler, Astro.', 'Da passt nix mehr rein. Zurück zur Station!', 'Voll ist voll. Abgeben, dann weiter.'],
    sold: ['Sauber. Das gibt Münzen.', 'Ab in den Recycler damit.', 'Läuft bei dir.', 'Der Recycler sagt danke.'],
    gold: ['Ein Goldbolzen! Der ist was wert.', 'Glänzt. Gefällt mir.'],
    star: ['Ein Sternsplitter! Du hast tatsächlich die Nadel im Heuhaufen gefunden.', 'Ich glaub es nicht. Noch ein Sternsplitter!'],
    sector: ['Sektor sauber. Ich bin fast ein bisschen gerührt.', 'Blitzblank. Weiter so.'],
    unlock: ['Neuer Sektor freigegeben. Pass auf, da draußen ist mehr los.', 'Freigabe erteilt. Viel Glück.'],
    wreck: ['Sauber zerlegt. Die Bergungsprämie ist unterwegs.', 'Wieder ein Brocken weniger.', 'Das gab ordentlich Funken.'],
    inside: ['Willkommen auf Orbit 1. Werner, Rumms, Luxx und Hank warten schon.', 'Schön, dass du reinschaust.'],
    drone: ['Drohne startklar. Die arbeitet auch, wenn du Feierabend machst.', 'Noch eine Drohne. Bald brauchen wir eine größere Drohnenbucht.'],
};

// Wracks (Großschrott): je Sektor eine feste Zahl, mit Schneidlaser oder Sprengladung zerlegen
export const WRECK_TYPES = [
    { id: 'stufe', name: 'Raketenstufe', hp: 1, size: 1 },
    { id: 'sat', name: 'Alter Satellit', hp: 0.7, size: 0.8 },
    { id: 'kapsel', name: 'Rückkehrkapsel', hp: 0.6, size: 0.7 },
    { id: 'tank', name: 'Treibstofftank', hp: 0.8, size: 0.75, panzer: true },
    { id: 'modul', name: 'Stationsmodul', hp: 1.6, size: 1.2, panzer: true },
];
// Riesiger Funksatellit (GEO-Friedhof, T2-6): zu groß für Laser und Ladung, mit der Harpune Stück für Stück bergen
export const RIESE = { id: 'funksat', name: 'Funksatellit', hp: 6, size: 2.2, riesig: true };
export const RIESE_DAEMPFUNG = 0.05;
// Alte Raumsonde (L1, T2-7): ersetzt dort Kapseln und Stationsmodule
export const SONDE = { id: 'sonde', name: 'Alte Raumsonde', hp: 0.9, size: 0.85 };
// Mondorbit (T2-8): abgestürzter Lander statt Kapsel und Modul; Mondbrocken mit Gesteinsadern für Bohrer und Schürfdrohne
export const LANDER = { id: 'lander', name: 'Abgestürzter Lander', hp: 1.1, size: 0.95 };
export const BROCKEN = { id: 'brocken', name: 'Mondbrocken', hp: 4, size: 1.7, riesig: true, gestein: true };
export const EXTRA_WRACKS = { sonde: SONDE, lander: LANDER };   // so viel kommt vom Laser und von Ladungen an
export const wreckCount = i => 4 + i * 2;
export const wreckHp = (i, t) => Math.round(400 * Math.pow(i + 1, 1.7) * t.hp);
export const wreckReward = (i, t) => Math.round(wreckHp(i, t) * 1.2 * GEBIET_AKTIV.faktor);
