// Astro räumt auf – Selberbauen (Fahrplan Schritt 7): feste Bauteile für eigene Schiffe, als Daten.
// Ein eigenes Schiff ist eine Liste von Teilen auf einem Raster: [art, x, y, z, drehung] (ganze Zahlen, eine Zelle = ZELLE Meter, drehung 0–3 in Vierteln).
// Vorne ist −Z (dort sitzen die Saugdüsen), hinten +Z (dort zeigen die Triebwerke hin). Gekauft wird mit Sternmünzen in der Werkstatt.
// Keine Abhängigkeit von three.js: Werte und Prüfung laufen auch in Node (Test tests/tbauteile.mjs).

export const ZELLE = 2;                                            // Kantenlänge einer Zelle in Metern
export const RASTER = { x: [-5, 5], y: [-3, 3], z: [-9, 9] };     // Bauraum: 11 × 7 × 19 Zellen
export const MAX_TEILE = 150;
export const ERSTATTUNG = 0.5;                                     // Abbauen gibt die Hälfte zurück

// Feste Bauteile: Preis in ★, Masse in Tonnen (für das Tempo), Wirkung
export const BAUTEILE = [
    { id: 'cockpit', name: 'Cockpit', preis: 25000, masse: 4, farbe: '#e4e5e0', wirkung: 'Kanzel für Astro – genau eins pro Schiff', kurz: 'Pflicht, genau 1' },
    { id: 'rumpf', name: 'Rumpfblock', preis: 600, masse: 1, farbe: '#c9ccd1', wirkung: 'Verbindet die Teile', kurz: 'Struktur' },
    { id: 'keil', name: 'Rumpfkeil', preis: 900, masse: 0.8, farbe: '#c9ccd1', wirkung: 'Schräge Bugform, nach vorn abfallend', kurz: 'Struktur' },
    { id: 'triebwerk', name: 'Triebwerk', preis: 12000, masse: 2, farbe: '#7cc4ff', wirkung: 'Schub – mehr Triebwerke, mehr Tempo. Hinten muss frei sein.', kurz: 'Pflicht, hinten frei' },
    { id: 'tank', name: 'Treibstofftank', preis: 5000, masse: 2, farbe: '#b34d22', wirkung: '+90 Sekunden Flugzeit', kurz: '+90 s Tank' },
    { id: 'container', name: 'Laderaum', preis: 10000, masse: 3, farbe: '#2a5578', wirkung: '+600 Teile Laderaum', kurz: '+600 Teile' },
    { id: 'duese', name: 'Saugdüse', preis: 20000, masse: 2, farbe: '#00ff66', wirkung: '+40 Teile/s Saugleistung. Vorne muss frei sein.', kurz: 'Pflicht, vorne frei' },
    { id: 'laser', name: 'Schneidlaser-Turm', preis: 35000, masse: 3, farbe: '#ff8a2a', wirkung: '+500 Schaden/s gegen Wracks (rechte Maustaste)', kurz: '+500 Schaden/s' },
    { id: 'greifer', name: 'Greifarm', preis: 12000, masse: 2, farbe: '#eaa81b', wirkung: '+4 m Greifweite für Netzpakete und Wracksegmente', kurz: '+4 m Greifweite' },
    { id: 'solar', name: 'Solarflügel', preis: 6000, masse: 1, farbe: '#1d4ed8', wirkung: '−8 % Treibstoffverbrauch (höchstens −40 %)', kurz: '−8 % Verbrauch' },
    { id: 'schild', name: 'Schild-Generator', preis: 60000, masse: 2.5, farbe: '#a78bfa', wirkung: 'Schutzfeld gegen Sonnenstürme (L1): erst damit ist ein Eigenbau Deckung im Sturm', kurz: 'Sturm-Deckung' },
    { id: 'licht', name: 'Scheinwerfer', preis: 800, masse: 0.2, farbe: '#fff4dd', wirkung: 'Licht nach vorn – sieht gut aus', kurz: 'Optik' },
];
export const TEIL = Object.fromEntries(BAUTEILE.map(t => [t.id, t]));
// Diese Teile lassen sich in Vierteldrehungen um die Hochachse drehen (Triebwerke und Saugdüsen zeigen immer nach hinten bzw. vorn)
export const DREHBAR = ['keil', 'laser', 'greifer', 'solar', 'licht', 'container', 'tank', 'rumpf', 'schild'];
export const spiegelDrehung = r => (4 - (r | 0)) % 4;

// Vorlage: ein einfaches, flugfähiges Schiff zum Loslegen (ca. 118.000 ★)
export const VORLAGEN = {
    sammler: { name: 'Einfacher Sammler', teile: [
        ['duese', -1, 0, -3], ['keil', 0, 0, -3], ['duese', 1, 0, -3],
        ['rumpf', -1, 0, -2], ['cockpit', 0, 0, -2], ['rumpf', 1, 0, -2],
        ['container', -1, 0, -1], ['tank', 0, 0, -1], ['container', 1, 0, -1],
        ['rumpf', -1, 0, 0], ['rumpf', 0, 0, 0], ['rumpf', 1, 0, 0],
        ['triebwerk', -1, 0, 1], ['triebwerk', 1, 0, 1],
    ] },
};

const schluessel = (x, y, z) => `${x},${y},${z}`;
export const zellenKarte = teile => { const m = new Map(); teile.forEach(t => m.set(schluessel(t[1], t[2], t[3]), t)); return m; };
export const imRaster = (x, y, z) => x >= RASTER.x[0] && x <= RASTER.x[1] && y >= RASTER.y[0] && y <= RASTER.y[1] && z >= RASTER.z[0] && z <= RASTER.z[1];

// Werte des Schiffs aus seinen Teilen (dieselben Felder wie die Schiffe von Luxx)
export function schiffWerte(teile, name = 'Eigenbau') {
    const n = id => teile.filter(t => t[0] === id).length, masse = teile.reduce((a, t) => a + (TEIL[t[0]] ? TEIL[t[0]].masse : 0), 0) || 1;
    const E = n('triebwerk'), D = n('duese'), C = n('container'), T = n('tank'), L = n('laser'), Gr = n('greifer'), S = n('solar');
    const xs = teile.map(t => t[1]), ys = teile.map(t => t[2]), zs = teile.map(t => t[3]);
    const ausd = a => a.length ? (Math.max(...a) - Math.min(...a) + 1) * ZELLE : 0, breite = ausd(xs), hoehe = ausd(ys), laenge = ausd(zs);
    const speed = E ? Math.round(Math.min(95, 15 + 700 * E / masse)) : 0, cargo = 200 + 600 * C, rate = 40 * D, range = Math.min(45, 24 + 3 * D), tank = 60 + 90 * T;
    const preis = teile.reduce((a, t) => a + (TEIL[t[0]] ? TEIL[t[0]].preis : 0), 0), fmt = v => Math.round(v).toLocaleString('de-DE');
    return {
        id: 'eigen', eigen: true, name, sub: 'Eigenbau aus der Werkstatt', price: preis, cargo, speed, rate, range, cone: 0.5, laser: 500 * L, laserRange: L ? 70 : 0, tank,
        greif: 4 * Gr, schild: n('schild') > 0, spar: Math.min(0.4, 0.08 * S), masse, tankPreis: 1000 + 600 * T,
        kollision: { laenge: Math.max(ZELLE, laenge), radius: Math.max(ZELLE, Math.max(breite, hoehe) / 2) * 0.9 },
        specs: [['Maße', `${fmt(laenge)} × ${fmt(breite)} × ${fmt(hoehe)} m`], ['Teile', fmt(teile.length)], ['Laderaum', fmt(cargo) + ' Teile'], ['Saugdüsen', `${D} (${fmt(rate)} Teile/s)`], ['Tempo', speed + ' m/s'], ['Masse', fmt(masse) + ' t']],
        text: 'Selbst gebaut in der Werkstatt von Orbit 1 – Teil für Teil.',
    };
}

// Prüfung: was fehlt oder ist falsch? Leere Liste = flugfähig.
export function pruefeBau(teile) {
    const f = [], karte = new Map(), n = id => teile.filter(t => t[0] === id).length;
    for (const t of teile) { const k = schluessel(t[1], t[2], t[3]); if (!TEIL[t[0]]) f.push(`Unbekanntes Teil „${t[0]}“`); if (!imRaster(t[1], t[2], t[3])) f.push('Ein Teil liegt außerhalb des Bauraums'); if (karte.has(k)) f.push('Zwei Teile in derselben Zelle'); karte.set(k, t); }
    if (teile.length > MAX_TEILE) f.push(`Höchstens ${MAX_TEILE} Teile`);
    if (n('cockpit') !== 1) f.push(n('cockpit') ? 'Nur ein Cockpit erlaubt' : 'Ein Cockpit fehlt');
    if (!n('triebwerk')) f.push('Mindestens ein Triebwerk');
    if (!n('duese')) f.push('Mindestens eine Saugdüse');
    teile.forEach(t => { if (t[0] === 'triebwerk' && karte.has(schluessel(t[1], t[2], t[3] + 1))) f.push('Hinter einem Triebwerk muss frei sein');
        if (t[0] === 'duese' && karte.has(schluessel(t[1], t[2], t[3] - 1))) f.push('Vor einer Saugdüse muss frei sein'); });
    // alles verbunden? (Nachbarn über Flächen, vom Cockpit aus)
    const start = teile.find(t => t[0] === 'cockpit');
    if (start) { const gesehen = new Set([schluessel(start[1], start[2], start[3])]), offen = [start];
        while (offen.length) { const [, x, y, z] = offen.pop(); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const k = schluessel(x + dx, y + dy, z + dz); if (karte.has(k) && !gesehen.has(k)) { gesehen.add(k); offen.push(karte.get(k)); } } }
        if (gesehen.size < karte.size) f.push(`${karte.size - gesehen.size} Teile hängen nicht am Schiff`); }
    return [...new Set(f)];
}

// Was kostet der Umbau von „alt“ zu „neu“? Neue Teile voll, abgebaute zur Hälfte zurück.
export function umbauKosten(alt, neu) {
    const zaehl = l => l.reduce((m, t) => (m[t[0]] = (m[t[0]] || 0) + 1, m), {}), a = zaehl(alt || []), b = zaehl(neu || []);
    let neuKosten = 0, zurueck = 0;
    for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = (b[id] || 0) - (a[id] || 0), p = TEIL[id] ? TEIL[id].preis : 0; if (d > 0) neuKosten += d * p; else zurueck += -d * p * ERSTATTUNG; }
    return { neu: neuKosten, zurueck: Math.floor(zurueck), zahlen: neuKosten - Math.floor(zurueck) };
}
export const sauber = teile => (Array.isArray(teile) ? teile : []).filter(t => Array.isArray(t) && TEIL[t[0]] && [1, 2, 3].every(i => Number.isInteger(t[i]))).map(t => [t[0], t[1], t[2], t[3], DREHBAR.includes(t[0]) && Number.isInteger(t[4]) ? ((t[4] % 4) + 4) % 4 : 0]);
