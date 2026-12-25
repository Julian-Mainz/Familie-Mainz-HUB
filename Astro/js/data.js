// Astro räumt auf – feste Spieldaten: Schrottarten, Sektoren, Upgrades, Aufträge, Erfolge, Funksprüche.
import { MOND, FELD_RICHTUNG } from './daten/gebiete.js';
import { LACKE, lackVon } from './daten/lack.js';
import { LEHRLINGE } from './daten/werft.js';
export const SAVE_KEY = 'astro-aufraeumen-v1';
export const TOTAL = 1000000;                                           // Meilenstein „1.000.000 Teile“ (das Feld selbst wird nie leer)

// Schrottarten: Wert in Sternmünzen, Farbe(n), Größe
export const KINDS = [
    { id: 'schraube', name: 'Schraube', value: 1, size: 0.16, colors: [0x9aa4b2, 0xb8c0cc, 0x7c8796], weight: 46 },
    { id: 'blech', name: 'Blechteil', value: 2, size: 0.34, colors: [0xd97706, 0xb45309, 0x94a3b8, 0xe2e8f0], weight: 28 },
    { id: 'kabel', name: 'Kabelsalat', value: 3, size: 0.28, colors: [0xef4444, 0x22c55e, 0x3b82f6, 0xfacc15], weight: 15 },
    { id: 'panel', name: 'Solarpanel', value: 5, size: 0.5, colors: [0x1d4ed8, 0x1e3a8a, 0x2563eb], weight: 10.7 },
    { id: 'gold', name: 'Goldbolzen', value: 40, size: 0.2, colors: [0xfbbf24], weight: 0.3 },
];

// Schrottfeld (Teil 13): drei Zonen aus daten/gebiete.js. Im Code heißen sie weiter „Sektoren“ (SECTORS, Sector, st.sec), damit alles andere gleich bleibt.
// count = sichtbare Stücke, cx/cy/cz = Mitte, ux/uz = Richtung von der Station ins Feld (quer dazu ist die Zone breiter)
export const SECTORS = MOND.zonen.map((z, i) => ({ ...z, i, count: Math.round(z.parts / z.per), ux: Math.cos(FELD_RICHTUNG), uz: Math.sin(FELD_RICHTUNG), cx: Math.cos(FELD_RICHTUNG) * z.dist, cy: z.y, cz: Math.sin(FELD_RICHTUNG) * z.dist }));

// Upgrades: Stufen mit Kosten und Wert. req = nur sichtbar/kaufbar, wenn Bedingung erfüllt
const geo = (base, f, n, round = 10) => Array.from({ length: n }, (_, i) => Math.round(base * Math.pow(f, i) / round) * round);
export const UPGRADES = [
    // Ausrüstung
    { id: 'bag', tab: 'ausruestung', icon: 'bag', name: 'Rucksack', unit: 'Teile', desc: 'So viel Schrott passt rein, bevor du zur Station musst.', vals: [25, 50, 100, 200, 400, 800, 1600], costs: [60, 250, 900, 3000, 10000, 35000] },
    { id: 'jet', tab: 'ausruestung', icon: 'jet', name: 'Jetpack', unit: 'm/s', desc: 'Grundtempo beim Fliegen. Mit Umschalt doppelt so schnell.', vals: [8, 11, 15, 20, 28, 38, 50], costs: [80, 400, 2000, 8000, 30000, 100000] },
    { id: 'scan', tab: 'ausruestung', icon: 'scan', name: 'Scanner', unit: 'm', desc: 'Taste F: zeigt Goldbolzen, piept in der Nähe des Sternsplitters und verrät, welche Erze in einem Asteroiden stecken.', vals: [0, 60, 120, 250], costs: [500, 4000, 25000], fmt: v => v ? v + ' m' : 'nicht vorhanden' },
    { id: 'akku', tab: 'ausruestung', icon: 'akku', name: 'Anzug-Akku', unit: 'Energie', desc: 'Jetpack und Werkzeuge ziehen Strom, der Kescher fast keinen. Geladen wird an der Schleuse, an den Abgabeports und in der Station – Strom kostet 0,15 ★ je Energie, bis 25 % gratis. Leer treibst du nur noch – Taste N ruft den Notruf (3 % vom Guthaben).', vals: [100, 160, 250, 400, 600, 900], costs: [300, 3000, 9000, 30000, 90000] },
    { id: 'strahl', tab: 'ausruestung', icon: 'strahl', name: 'Strahlenschutz', unit: '%', desc: 'Bleibeschichtung und Dosimeter für den Anzug. Im Fernfeld, 30 km vom Depot, herrscht harte Strahlung: ohne Schutz ist deine Dosis nach rund zehn Minuten voll. Dort steckt das Helium-3.', vals: [0, 50, 80, 95], costs: [150000, 600000, 2000000], fmt: v => v ? v + ' % Schutz' : 'nicht vorhanden' },
    { id: 'sgen', tab: 'ausruestung', icon: 'sgen', name: 'Schild-Generator', unit: '%', desc: 'Schutzfeld am Anzug gegen Sonnenstürme. Schaltet sich draußen bei Sturm von selbst ein und zieht dann 2 Energie je Sekunde aus dem Akku. Ohne ihn ist die Dosis im Sturm nach 25 Sekunden voll.', vals: [0, 60, 85, 98], costs: [150000, 500000, 1500000], req: s => !!s.betrieb, fmt: v => v ? v + ' % Schutz im Sturm' : 'nicht vorhanden' },
    { id: 'tele', tab: 'ausruestung', icon: 'tele', name: 'Rucksack-Teleporter', unit: '', desc: 'Ist der Rucksack voll, wird er sofort zum Recycler gebeamt (10 % Gebühr).', vals: [0, 1], costs: [25000], fmt: v => v ? 'eingebaut' : 'nicht vorhanden' },
    // Werkzeuge
    { id: 'net', tab: 'werkzeuge', icon: 'net', name: 'Kescher', unit: 'm', desc: 'Präzise und fast ohne Strom. Nur der Kescher lässt Goldbolzen heil und fängt den Sternsplitter. Stufen erhöhen die Reichweite.', vals: [3.2, 4, 5, 6.5], costs: [40, 200, 1200] },
    { id: 'vac', tab: 'werkzeuge', icon: 'vac', name: 'Saugi 3000', unit: 'Teile/s', desc: 'Linke Maustaste halten: saugt Kleinkram im breiten Kegel, am schnellsten von allen. Solarpanels sind zu sperrig, Goldbolzen werden zerkratzt. Holt auch Netzpakete ein.', vals: [0, 6, 12, 25, 50, 90], costs: [150, 700, 3000, 12000, 45000], fmt: v => v ? v + ' Teile/s' : 'nicht vorhanden', range: [0, 6, 8, 10, 13, 16] },
    { id: 'beam', tab: 'werkzeuge', icon: 'beam', name: 'Traktorstrahl', unit: 'Teile/s', desc: 'Langer, schmaler Strahl mit der größten Reichweite. Zieht alles auf seiner Linie heran – auch Solarpanels, Netzpakete und Wracksegmente.', vals: [0, 30, 60, 120, 240], costs: [4000, 20000, 80000, 300000], fmt: v => v ? v + ' Teile/s' : 'nicht vorhanden', range: [0, 28, 38, 50, 65] },
    { id: 'nade', tab: 'werkzeuge', icon: 'nade', name: 'Netzgranate', unit: 'm', desc: 'Taste 4 oder rechte Maustaste: bündelt eine ganze Schrottwolke aus der Ferne zu einem Paket – auch wenn der Rucksack gerade voll ist. Einholen mit Saugi oder Traktorstrahl.', vals: [0, 4, 6, 9, 13], costs: [1500, 9000, 40000, 160000], fmt: v => v ? 'Radius ' + v + ' m' : 'nicht vorhanden' },
    { id: 'rep', tab: 'werkzeuge', icon: 'rep', name: 'Reparaturgerät', unit: '%/s', desc: 'Taste 7: Linke Maustaste halten. Repariert die Station von außen (Zustand steigt) und Wracks vor dem Zerlegen – reparierte Wracks bringen 50 % mehr. Braucht Strom aus dem Anzug.', vals: [0, 1, 2, 4], costs: [8000, 30000, 90000], req: s => !!s.betrieb, fmt: v => v ? `${v} % Zustand/s` : 'nicht vorhanden' },
    { id: 'harp', tab: 'werkzeuge', icon: 'harp', name: 'Harpune', unit: '×', desc: 'Taste 8: Für die riesigen Funksatelliten im Kern des Schrottfelds, die für den Schneidlaser zu groß sind. Linksklick schießt die Harpune ins Wrack, Maustaste halten zieht am Seil, bis ein Stück abreißt und zu dir kommt. Stück für Stück. Ziehen braucht Strom.', vals: [0, 1, 1.6, 2.5], costs: [300000, 800000, 2000000], req: s => !!s.betrieb, fmt: v => v ? `Zugkraft × ${String(v).replace('.', ',')}` : 'nicht vorhanden', range: [0, 45, 60, 80] },
    { id: 'bohr', tab: 'werkzeuge', icon: 'bohr', name: 'Bohrer', unit: '×', desc: 'Taste 9: Bergbau in den Asteroidenfeldern, auch ganz ohne Schiff, und zu Fuß auf dem Planeten. Nah ran, auf einen Erzbrocken zielen und die Maustaste halten. Das Erz fliegt in deine Kisten, der Recycler kauft es roh an. Braucht Strom.', vals: [0, 1, 1.6, 2.5], costs: [15000, 120000, 600000], fmt: v => v ? `Bohrtempo × ${String(v).replace('.', ',')}` : 'nicht vorhanden', range: [0, 9, 11, 13] },
    // Automatik
    { id: 'schuerf', tab: 'automatik', icon: 'bohr', name: 'Schürfdrohne', unit: 'Drohnen', desc: 'Fliegt selbst zum Depot-Feld und zum Hochofen-Feld, bohrt Eisen, Kupfer und Titan heraus und liefert jede volle Kiste beim Recycler ab. Jede Stufe eine Drohne mehr.', vals: [0, 1, 2, 3], costs: [250000, 750000, 2000000], req: s => s.up.bohr > 0, fmt: v => v ? v + (v === 1 ? ' Drohne' : ' Drohnen') : 'keine' },
    { id: 'drones', tab: 'automatik', icon: 'drone', name: 'Sammler D-01', unit: 'Drohnen', desc: 'Fliegen selbstständig ins Schrottfeld, sammeln und liefern ab. In welcher Zone, teilst du oben ein. Arbeiten auch, wenn das Spiel zu ist (dann halb so schnell, höchstens 8 Stunden).', vals: Array.from({ length: 31 }, (_, i) => i), costs: geo(1000, 1.17, 30), fmt: v => v + (v === 1 ? ' Drohne' : ' Drohnen') },
    { id: 'dgreif', tab: 'automatik', icon: 'drone', name: 'Greifer D-02', unit: 'Drohnen', desc: 'Schwere Bergungsdrohne: holt Wracksegmente und Netzpakete selbstständig zur Station und liefert sie ab.', vals: [0, 1, 2, 3, 4, 5], costs: [15000, 40000, 100000, 250000, 600000], req: s => s.up.drones > 0 },
    { id: 'dscout', tab: 'automatik', icon: 'scan', name: 'Scout D-03', unit: 'Drohnen', desc: 'Sensordrohne: kreist über dem Einsatzgebiet oder deiner Zone, markiert Goldbolzen für den Kescher und spürt Sternsplitter auf.', vals: [0, 1, 2, 3], costs: [8000, 30000, 90000], req: s => s.up.drones > 0 },
    { id: 'dcap', tab: 'automatik', icon: 'box', name: 'Drohnen-Ladung', unit: 'Teile', desc: 'So viele Stücke bringt eine Drohne pro Flug.', vals: [8, 14, 25, 45, 85, 160], costs: [2500, 12000, 60000, 180000, 350000], req: s => s.up.drones > 0 },
    { id: 'dspd', tab: 'automatik', icon: 'jet', name: 'Drohnen-Antrieb', unit: 'm/s', desc: 'Fluggeschwindigkeit der Drohnen. Ab Stufe 1 fliegen die Sammler auch in die Mitte, ab Stufe 3 in den Kern.', vals: [12, 18, 26, 40, 65, 100], costs: [2500, 12000, 45000, 120000, 300000], req: s => s.up.drones > 0 },
    // Schrott-Waffen (für Wracks)
    { id: 'laser', tab: 'waffen', icon: 'laser', name: 'Schneidlaser', unit: 'Schaden/s', desc: 'Taste 5: zerlegt Wracks in wertvolle Segmente (30 % mehr als die Prämie). Gepanzerte Wracks erst mit einer Sprengladung knacken. Mehr Stufen = schneller und weiter.', vals: [0, 25, 60, 140, 320, 700], costs: [800, 6000, 30000, 120000, 300000], fmt: v => v ? v + ' Schaden/s' : 'nicht vorhanden', range: [0, 30, 38, 48, 60, 75] },
    { id: 'boom', tab: 'waffen', icon: 'boom', name: 'Sprengladung', unit: 'Schaden', desc: 'Taste 6: an ein Wrack heften, nach drei Sekunden knallt es. Knackt die Panzerung von Tanks und Stationsmodulen. Was eine Ladung ganz zerlegt, bringt nur 60 % der Prämie. Ladungen kaufst du einzeln dazu.', vals: [0, 600, 2000, 6000, 18000], costs: [2500, 15000, 60000, 200000], fmt: v => v ? v.toLocaleString('de-DE') + ' Schaden' : 'nicht vorhanden' },
    // Station
    { id: 'rec', tab: 'station', icon: 'rec', name: 'Recycler', unit: '×', desc: 'Mehr Sternmünzen für jedes abgegebene Teil.', vals: [1, 1.25, 1.5, 2, 3, 4.5], costs: [3000, 15000, 60000, 250000, 800000], fmt: v => '× ' + String(v).replace('.', ',') },
    { id: 'gate', tab: 'station', icon: 'gate', name: 'Sprungtor', unit: '', desc: 'Schnellreise: bei Kowalski unter „Schrottfeld“ direkt in eine Zone springen, mit Taste H zurück zur Station. Bringt nur dich selbst, dein Schiff bleibt stehen.', vals: [0, 1], costs: [5000], fmt: v => v ? 'gebaut' : 'nicht gebaut' },
];
export const UP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
export const TABS = [['ausruestung', 'Ausrüstung'], ['werkzeuge', 'Werkzeuge'], ['waffen', 'Schrott-Waffen'], ['automatik', 'Drohnen'], ['station', 'Station'], ['betrieb', 'Stationsbetrieb'], ['ausbau', 'Station ausbauen'], ['tag', 'Tagesaufträge'], ['sektoren', 'Schrottfeld'], ['erfolge', 'Erfolge']];
export const CHARGE_PRICE = s => 150 * (1 + s.up.boom);              // Preis je Sprengladung

// Händler in der Station (Roboter) und was sie verkaufen
export const VENDORS = {
    werner: { name: 'Werner', job: 'Werkzeug & Ausrüstung', tabs: ['werkzeuge', 'ausruestung'], hi: ['Moin! Werner mein Name, Werkzeug mein Spiel.', 'Na, wieder was kaputtgekescht?', 'Für jeden Schrott das passende Werkzeug.'] },
    rumms: { name: 'Rumms', job: 'Schrottbrecher – Schrott-Waffen', tabs: ['waffen'], hi: ['RUMMS! Äh, hallo. Wracks zerlegen? Bist hier richtig.', 'Laser an, Wrack auf. So einfach.', 'Vorsicht mit den Ladungen. Ich hab nur noch zwei Finger.'] },
    luxx: { name: 'Luxx', job: 'Schiffe', tabs: [], ships: true, hi: ['Willkommen im Schauraum, Liebling.', 'Alle drei sind sofort lieferbar. Hank stellt dir dein Schiff auf Pad C2.', 'Diese Linien! Diese Triebwerke!'] },
    kowalski: { name: 'Kowalski', job: 'Leitstelle – Schrottfeld & Station', tabs: ['sektoren', 'tag', 'station', 'betrieb', 'ausbau'], hi: ['Da bist du ja. Kaffee? Ach nee, du trinkst ja nix.', 'Die Leitstelle. Hier läuft alles zusammen. Meistens.', 'Das Feld wird nie leer. Gut für uns.'] },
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
    { id: 'bohr', key: '9', name: 'Bohrer', need: s => s.up.bohr > 0 },
];

const TIERE = Object.keys(LACKE);                                            // die Tierschiffe von Biber
// Aufträge (der Reihe nach). Jeder hat eine feste ID, im Spielstand steht die Liste der erledigten (st.missionen).
// check(s) → erledigt; reward in ★. alt = Nummer des Auftrags bis Version 1.66: War er dort schon bezahlt, gilt er als erledigt.
const zone = (s, i) => (s.stat.zone || [])[i] || 0;                       // so viele Teile hat Astro selbst in dieser Zone gesammelt
export const MISSIONS = [
    { id: 'fang10', alt: 0, t: 'Fang 10 Teile', d: 'Fliege zum Schrott (Markierung) und fange ihn mit dem Kescher: Linksklick.', check: s => s.stat.caught >= 10, reward: 20 },
    { id: 'recycler', alt: 1, t: 'Ab zum Recycler', d: 'Fliege zurück zur Station und durch den leuchtenden Recycler-Ring.', check: s => s.stat.sold >= 10, reward: 30 },
    { id: 'rucksack', alt: 2, t: 'Mehr Platz', d: 'Flieg zur Luftschleuse der Station (Taste E) und kauf drinnen bei Werner den größeren Rucksack.', check: s => s.up.bag >= 1, reward: 40 },
    { id: 'saugi', alt: 3, t: 'Saugi 3000', d: 'Kauf bei Werner den Staubsauger. Linke Maustaste halten saugt alles heran.', check: s => s.up.vac >= 1, reward: 80 },
    { id: 'rand500', alt: 4, t: 'Aufräumen am Rand', d: 'Sammle selbst 500 Teile am Rand des Schrottfelds.', check: s => zone(s, 0) >= 500, reward: 350 },
    { id: 'drohne', alt: 6, t: 'Fleißige Helfer', d: 'Kauf bei Hank in der Drohnenbucht deine erste Sammeldrohne. Sie sammelt weiter, auch wenn du Feierabend machst.', check: s => s.up.drones >= 1, reward: 400 },
    { id: 'wrack', alt: 7, t: 'Großschrott', d: 'Kauf bei Rumms (Schrottbrecher) den Schneidlaser und zerleg ein Wrack am Rand. Die Segmente holst du mit dem Kescher oder dem Traktorstrahl.', check: s => (s.stat.wrecks || 0) >= 1, reward: 800 },
    { id: 'stern', alt: 8, t: 'Die Nadel im Heuhaufen', d: 'Im Schrottfeld verstecken sich acht Sternsplitter. Finde einen und fang ihn mit dem Kescher (Taste 1). Der Scanner (Taste F) hilft.', check: s => s.found.length >= 1, reward: 600 },
    { id: 'rec1', alt: 10, t: 'Besserer Recycler', d: 'Lass bei Kowalski den Recycler ausbauen (Station).', check: s => s.up.rec >= 1, reward: 1800 },
    { id: 'mitte500', alt: 11, t: 'Auf in die Mitte', d: 'Flieg weiter hinaus und sammle selbst 500 Teile in der Mitte des Schrottfelds. Dort treiben auch die großen Wracks.', check: s => zone(s, 1) >= 500, reward: 2500 },
    { id: 'drohnen5', alt: 12, t: 'Drohnen-Staffel', d: 'Habe 5 Drohnen im Einsatz.', check: s => s.up.drones >= 5, reward: 3000 },
    { id: 'tor', alt: 13, t: 'Abkürzung', d: 'Lass bei Kowalski das Sprungtor bauen.', check: s => s.up.gate >= 1, reward: 2500 },
    { id: 't10k', alt: 14, t: '10.000 Teile', d: 'Hol zusammen mit deinen Drohnen 10.000 Teile aus dem Feld.', check: s => s.total >= 10000, reward: 13000 },
    { id: 't100k', alt: 16, t: '100.000 Teile', d: 'Hol zusammen mit deinen Drohnen 100.000 Teile aus dem Feld.', check: s => s.total >= 100000, reward: 40000 },
    { id: 'kapitaen', alt: 18, t: 'Kapitän', d: 'Kauf bei Luxx (Schauraum) dein erstes Schiff und starte es am ASOP-Terminal.', check: s => (s.ships || []).length >= 1 && (s.stat.shipFlights || 0) >= 1, reward: 25000 },
    { id: 'betrieb', t: 'Die Station läuft', d: 'Mit deinem ersten Schiff kommen Bewohner auf die Station. Bestell bei Kowalski unter „Stationsbetrieb“ eine Lieferung oder bau ein Modul.', check: s => !!s.betrieb && (!!s.betrieb.flug || Object.keys(s.betrieb.mod || {}).length > 0 || (s.stat.bestellt || 0) > 0), reward: 30000 },
    { id: 'kern1000', alt: 17, t: 'Ab in den Kern', d: 'Sammle selbst 1.000 Teile im Kern des Schrottfelds.', check: s => zone(s, 2) >= 1000, reward: 150000 },
    { id: 'biber', t: 'Besuch beim Biber', d: 'Auf der Nordstern-Werft baut Biber Schiffe nach Tieren. Nimm an einem Schiffsterminal die Fähre (gratis) und rede mit ihm.', check: s => (s.stat.biber || 0) >= 1, reward: 10000 },
    { id: 'probeflug', t: 'Drei Minuten Flügel', d: 'Such dir auf der Werft ein Tierschiff aus und mach einen Probeflug. Der Knopf ist an der Tafel vor dem Dock.', check: s => (s.stat.probeflug || 0) >= 1, reward: 20000 },
    { id: 'erz1', t: 'Glück auf', d: 'Kauf bei Werner den Bohrer und spring mit dem Sprungtor zum Depot-Feld, 6 km vom Depot (bei Kowalski unter „Schrottfeld“). Im Schiff geht es auch. Bohr Erz heraus und bring eine volle Kiste zum Recycler oder zur Waage in der Raffinerie.', check: s => (s.stat.erzVerkauft || 0) >= 100, reward: 20000 },
    { id: 'funksat', t: 'Harpunier', d: 'Im Kern treiben riesige Funksatelliten. Berg einen davon ganz, mit der Harpune von Werner oder mit dem Skorpion.', check: s => (s.stat.riesen || 0) >= 1, reward: 200000 },
    { id: 'schaufund', t: 'Ein Stück für die Ausstellung', d: 'Im Feld treibt ab und zu etwas Besonderes, erkennbar am gelben Leuchtfeuer. Berg ein Fundstück für den Schauraum.', check: s => (s.schauFunde || []).length >= 1, reward: 150000 },
    { id: 'erztitan', t: 'Was glänzt denn da?', d: 'Such mit dem Scanner (Taste F) im Hochofen-Feld oder Hafen-Feld nach Titan oder Platin und bau etwas davon ab.', check: s => (s.erzArten || []).some(x => x === 'titan' || x === 'platin'), reward: 150000 },
    { id: 'barren1', t: 'Heißes Eisen', d: 'Bring Erz zur Raffinerie „Nyra\'s Hochofen“, 16 km vom Depot und 5 km vom Hochofen-Feld, und lass es in der Schmelzmeisterei einschmelzen. Hol danach eine volle Kiste Barren ab.', check: s => (s.stat.barren || 0) >= 100, reward: 100000 },
    { id: 'metall1', t: 'Metall für Biber', d: 'Biber braucht Metall für seine Schiffe. Verkauf ihm auf der Nordstern-Werft zehn Kisten Barren aus Eisen, Kupfer oder Titan.', check: s => (s.stat.metallBiber || 0) >= 1000, reward: 200000 },
    { id: 'markt1', t: 'Auf zum Silberhafen', d: 'Platin, Helium-3, rohes Erz und Schrott kauft Händler Groschen auf der Handelsstation Silberhafen, 20 km vom Depot. Flieg hin und verkauf ihm etwas. Bei viel Gleichem sinkt der Preis und erholt sich wieder.', check: s => (s.stat.handelVerkauft || 0) >= 1, reward: 150000 },
    { id: 'liefer1', t: 'Auslieferung', d: 'Nimm auf der Handelsstation einen Lieferauftrag an der Auftragstafel an und bring die Ware ans Ziel, bevor die Zeit abläuft.', check: s => (s.stat.lieferungen || 0) >= 1, reward: 200000 },
    { id: 'flotte3', t: 'Eine eigene Flotte', d: 'Besitze drei verschiedene Schiffe. Es gibt sie bei Luxx auf Depot-01 und bei Biber auf der Nordstern-Werft.', check: s => (s.ships || []).filter(x => x !== 'eigen').length >= 3, reward: 300000 },
    { id: 'tierschiff', t: 'Ein Schiff mit Seele', d: 'Kauf bei Biber dein erstes Tierschiff und such dir den Lack dazu aus. Vier Farben sind im Preis drin.', check: s => (s.ships || []).some(x => LACKE[x]), reward: 100000 },
    { id: 't1m', alt: 19, t: 'Eine Million Teile', d: 'Hol zusammen mit deinen Drohnen 1.000.000 Teile aus dem Feld.', check: s => s.total >= TOTAL, reward: 1000000 },
];
// der erste noch offene Auftrag
export const auftragJetzt = st => MISSIONS.find(m => !(st.missionen || []).includes(m.id));

// Erfolge (auch im Game Center)
export const ACH = [
    { id: 'c1', e: '🧹', n: 'Erster Fang', d: 'Fange dein erstes Teil.', check: s => s.stat.caught >= 1 },
    { id: 'c1k', e: '🗑️', n: 'Fleißig', d: 'Sammle 1.000 Teile.', check: s => s.total >= 1000 },
    { id: 'c10k', e: '🚛', n: 'Müllabfuhr', d: 'Sammle 10.000 Teile.', check: s => s.total >= 10000 },
    { id: 'c100k', e: '🏭', n: 'Recycling-Riese', d: 'Sammle 100.000 Teile.', check: s => s.total >= 100000 },
    { id: 'c1m', e: '🌍', n: 'Eine Million', d: 'Sammle 1.000.000 Teile.', check: s => s.total >= TOTAL },
    // bis Version 1.66, nicht mehr zu holen: bleiben stehen, wenn man sie schon hat
    { id: 's1', e: '✨', n: 'Parkbucht blitzblank', d: 'Räume Sektor 1 komplett auf.', check: () => false, alt: true },
    { id: 's4', e: '🧽', n: 'Halbe Miete', d: 'Räume 4 Sektoren komplett auf.', check: () => false, alt: true },
    { id: 'u8', e: '🗺️', n: 'Entdecker', d: 'Schalte alle 8 Sektoren frei.', check: () => false, alt: true },
    { id: 'zr', e: '🧤', n: 'Randgänger', d: 'Sammle selbst 5.000 Teile am Rand.', check: s => zone(s, 0) >= 5000 },
    { id: 'zm', e: '🌫️', n: 'Mittendrin', d: 'Sammle selbst 25.000 Teile in der Mitte.', check: s => zone(s, 1) >= 25000 },
    { id: 'zk', e: '☄️', n: 'Harter Kern', d: 'Sammle selbst 100.000 Teile im Kern.', check: s => zone(s, 2) >= 100000 },
    { id: 'leer', e: '✨', n: 'Kurz mal sauber', d: 'Räum eine Zone des Schrottfelds zu 90 % leer.', check: s => s.sec.some((x, i) => SECTORS[i] && x.done >= SECTORS[i].count * 0.9) },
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
    { id: 'fleet', e: '🚢', n: 'Flotte', d: 'Besitze drei Schiffe.', check: s => (s.ships || []).length >= 3 },
    { id: 'bau', e: '🛠️', n: 'Selbst gebaut', d: 'Bau dein erstes eigenes Schiff in der Werkstatt.', check: s => !!(s.bau && s.bau.teile && s.bau.teile.length) },
    // Nordstern-Werft (Teil 12)
    { id: 'biber', e: '🦫', n: 'Moin, Biber', d: 'Lern Biber auf der Nordstern-Werft kennen.', check: s => (s.stat.biber || 0) >= 1 },
    { id: 'lehrlinge', e: '✋', n: 'High five', d: 'Klatsch alle sechs Lehrlinge auf der Werft ab.', check: s => LEHRLINGE.every(l => (s.lehrlinge || []).includes(l.id)) },
    { id: 'probe3', e: '🧪', n: 'Nur mal schauen', d: 'Flieg alle drei Tierschiffe Probe.', check: s => TIERE.every(id => (s.probiert || []).includes(id)) },
    { id: 'lack1', e: '🎨', n: 'Farbe bekennen', d: 'Flieg ein Tierschiff in einem anderen Lack als ab Werk.', check: s => (s.ships || []).some(id => LACKE[id] && lackVon(s, id) !== LACKE[id][0].id) },
    { id: 'lack12', e: '🌈', n: 'Einmal alle Farben', d: 'Sieh dir auf der Werft alle zwölf Lacke an.', check: s => TIERE.every(id => LACKE[id].every(l => (s.lackProbe || []).includes(id + '/' + l.id))) },
    { id: 'tier3', e: '🐋', n: 'Tierpark', d: 'Besitze Libelle, Skorpion und Wal.', check: s => TIERE.every(id => (s.ships || []).includes(id)) },
    { id: 'erz1', e: '⛏️', n: 'Glück auf', d: 'Bohr deinen ersten Erzbrocken heraus.', check: s => (s.erzArten || []).length >= 1 },
    { id: 'erz5', e: '💎', n: 'Alle fünf', d: 'Bau jede der fünf Erzsorten einmal ab.', check: s => (s.erzArten || []).length >= 5 },
    { id: 'erz100', e: '📦', n: 'Hundert Kisten', d: 'Verkauf oder schmilz 100 Kisten Erz.', check: s => (s.stat.erzVerkauft || 0) + (s.stat.barren || 0) >= 10000 },
    { id: 'barren1', e: '🧱', n: 'Heißes Eisen', d: 'Hol deine ersten Barren aus Nyra\'s Hochofen.', check: s => (s.stat.barren || 0) >= 1 },
    { id: 'barren200', e: '🏭', n: 'Schmelzmeister', d: 'Hol 200 Kisten Barren aus Nyra\'s Hochofen.', check: s => (s.stat.barren || 0) >= 20000 },
    { id: 'markt1', e: '⚖️', n: 'Gutes Geschäft', d: 'Verkauf Groschen auf der Handelsstation zum ersten Mal etwas.', check: s => (s.stat.handelVerkauft || 0) >= 1 },
    { id: 'liefer10', e: '🚚', n: 'Pünktlich', d: 'Schließ zehn Lieferaufträge ab.', check: s => (s.stat.lieferungen || 0) >= 10 },
    { id: 'flora10', e: '🌻', n: 'Grüner Daumen', d: 'Bring zehn Lieferungen zum Außenposten auf dem Planeten, bis unter der Kuppel ein Baum blüht.', check: s => (s.stat.posten || 0) >= 10 },
    { id: 'liefer50', e: '🗺️', n: 'Spediteur', d: 'Schließ 50 Lieferaufträge ab.', check: s => (s.stat.lieferungen || 0) >= 50 },
    { id: 'boom', e: '💥', n: 'Großer Knall', d: 'Zerleg ein Wrack mit einer Sprengladung.', check: s => (s.stat.boomKill || 0) >= 1 },
];

// Funksprüche von Kowalski (Leitstelle)
export const RADIO = {
    start: ['Moin Astro. Kowalski hier, Leitstelle Depot-01.', 'Vor der Station liegt das größte Schrottfeld am Mond, und es kommt ständig was nach. Hier ist dein Kescher. Viel Spaß.'],
    full: ['Rucksack voll. Ab zum Recycler, Astro.', 'Da passt nix mehr rein. Zurück zur Station!', 'Voll ist voll. Abgeben, dann weiter.'],
    sold: ['Sauber. Das gibt Münzen.', 'Ab in den Recycler damit.', 'Läuft bei dir.', 'Der Recycler sagt danke.'],
    gold: ['Ein Goldbolzen! Der ist was wert.', 'Glänzt. Gefällt mir.'],
    star: ['Ein Sternsplitter! Du hast tatsächlich die Nadel im Heuhaufen gefunden.', 'Ich glaub es nicht. Noch ein Sternsplitter!'],
    sector: ['Die Zone ist fast leer. Ich bin ein bisschen gerührt. In einer Stunde ist sie wieder voll.', 'Blitzblank. Hält bloß nicht lange.'],
    wreck: ['Sauber zerlegt. Die Bergungsprämie ist unterwegs.', 'Wieder ein Brocken weniger.', 'Das gab ordentlich Funken.'],
    inside: ['Willkommen auf Depot-01. Werner, Rumms, Luxx und Hank warten schon.', 'Schön, dass du reinschaust.'],
    drone: ['Drohne startklar. Die arbeitet auch, wenn du Feierabend machst.', 'Noch eine Drohne. Bald brauchen wir eine größere Drohnenbucht.'],
};

// Wracks (Großschrott): je Zone eine feste Zahl (daten/gebiete.js), zerlegte kommen nach einer Stunde wieder. Mit Schneidlaser oder Sprengladung zerlegen
export const WRECK_TYPES = [
    { id: 'stufe', name: 'Raketenstufe', hp: 1, size: 1 },
    { id: 'sat', name: 'Alter Satellit', hp: 0.7, size: 0.8 },
    { id: 'kapsel', name: 'Rückkehrkapsel', hp: 0.6, size: 0.7 },
    { id: 'tank', name: 'Treibstofftank', hp: 0.8, size: 0.75, panzer: true },
    { id: 'modul', name: 'Stationsmodul', hp: 1.6, size: 1.2, panzer: true },
];
// Riesiger Funksatellit (T2-6, seit Teil 13 im Kern): zu groß für Laser und Ladung, mit der Harpune Stück für Stück bergen
export const RIESE = { id: 'funksat', name: 'Funksatellit', hp: 6, size: 2.2, riesig: true };
export const RIESE_DAEMPFUNG = 0.05;                                     // so viel kommt vom Laser und von Ladungen an
// Alte Raumsonde (T2-7) und abgestürzter Lander (T2-8), im Kern
export const SONDE = { id: 'sonde', name: 'Alte Raumsonde', hp: 0.9, size: 0.85 };
export const LANDER = { id: 'lander', name: 'Abgestürzter Lander', hp: 1.1, size: 0.95 };
export const EXTRA_WRACKS = { sonde: SONDE, lander: LANDER, funksat: RIESE };
// Stufe eines Wracks (0 bis 7): bestimmt Haltbarkeit und Prämie
export const wreckHp = (lv, t) => Math.round(400 * Math.pow(lv + 1, 1.7) * t.hp);
export const wreckReward = (lv, t) => Math.round(wreckHp(lv, t) * 1.2);
