// Astro räumt auf – Teil 2, Schritt T2-1: Stationsbetrieb (Energie, Nahrung, Wasser, Treibstoff, Zustand, Bewohner).
// Reine Spiellogik ohne three.js: läuft im Spiel und direkt in Node (Test Astro/tests/tbetrieb.mjs).
// Zeit: dt in Sekunden; Raten stehen „je Minute“ und gelten nur, solange das Spiel läuft (offline geht nichts kaputt).

// ---------- Grundwerte der Station in Orbit 1 (ohne Module) ----------
export const BASIS = {
    solarKw: 300,            // 12 Solar-Doppelflügel
    batterie: 600,           // kWh Speicher; 1 Sekunde Spiel = 1 Minute Stationszeit beim Strom
    nahrungMax: 300,         // Portionen im Lager
    wasserMax: 1000,         // Liter im Tank
    treibstoffMax: 20,       // Tonnen
    garten: 0.5,             // Portionen je Minute aus dem kleinen Garten im Wohnring
    portionen: 0.25,         // je Bewohner und Minute (eine Portion alle 4 Minuten)
    wasser: 2,               // Liter je Bewohner und Minute
    lage: 0.04,              // Tonnen Treibstoff je Minute, um die Lage zu halten
    alterung: 1 / 15 / 100,  // Zustand: 1 % alle 15 Minuten
    drift: 1 / 100,          // Zustand: 1 % je Minute zusätzlich, wenn kein Treibstoff da ist
    filterVerschleiss: 1 / 3 / 100,   // Filter: 1 % alle 3 Minuten
    miete: 40,               // ★ je zufriedenem Bewohner und Minute
};

// Verbraucher: fest = läuft immer; prio = Reihenfolge beim Abschalten (1 zuerst)
export const VERBRAUCHER = [
    { id: 'leben', name: 'Lebenserhaltung', kw: () => 70, fest: true, info: 'Luft, Wärme, Druck – bleibt immer an' },
    { id: 'licht', name: 'Licht und Räume', kw: () => 40, fest: true, info: 'Beleuchtung, Türen, Leitstelle' },
    { id: 'laeden', name: 'Läden', kw: () => 35, prio: 1, info: 'Werner, Rumms, Luxx, Hank – ohne Strom geschlossen' },
    { id: 'werkstatt', name: 'Werkstatt', kw: () => 25, prio: 2, info: 'Bau-Terminal und Montageplatz' },
    { id: 'drohnen', name: 'Drohnen laden', kw: st => 3 * (st.up.drones | 0) + 6 * (st.up.dgreif | 0) + 2 * (st.up.dscout | 0), prio: 3, info: 'ohne Strom bleiben alle Drohnen stehen' },
    { id: 'recycler', name: 'Recycler', kw: () => 40, prio: 4, info: 'ohne Strom keine Abgabe von Schrott' },
];
const ABSCHALTBAR = VERBRAUCHER.filter(v => !v.fest).sort((a, b) => a.prio - b.prio);

// Bewohner im Wohnring – jeder mit Namen, Beruf und einem Wunsch
export const BEWOHNER = [
    { id: 'mira', name: 'Mira Sander', job: 'Ingenieurin', wunsch: 'Station in gutem Zustand (über 70 %)', ok: b => b.z > 0.7 },
    { id: 'theo', name: 'Theo Brandt', job: 'Koch im Orbit-Café', wunsch: 'volle Vorratskammer (Nahrung über 50 %)', ok: b => b.n / BASIS.nahrungMax > 0.5 },
    { id: 'jule', name: 'Jule Okafor', job: 'Pilotin', wunsch: 'genug Treibstoff (über 40 %)', ok: b => b.t / BASIS.treibstoffMax > 0.4 },
    { id: 'ben', name: 'Ben Kraus', job: 'Funker', wunsch: 'kein Stromausfall', ok: b => !b.ab.length && b.e > 0 },
    { id: 'lena', name: 'Lena Wolf', job: 'Biologin', wunsch: 'sauberes Wasser (Tank über 50 %, Filter über 40 %)', ok: b => b.w / BASIS.wasserMax > 0.5 && b.filter > 0.4 },
    { id: 'ole', name: 'Ole Petersen', job: 'Gärtner', wunsch: 'Nahrung und Wasser über 30 %', ok: b => b.n / BASIS.nahrungMax > 0.3 && b.w / BASIS.wasserMax > 0.3 },
    { id: 'aylin', name: 'Aylin Demir', job: 'Lehrerin', wunsch: 'offene Läden', ok: (b, st) => laeuft(st, 'laeden') },
    { id: 'karl', name: 'Karl Ritter', job: 'Rentner, früher Raumfahrer', wunsch: 'ruhige Station (Zustand über 50 %)', ok: b => b.z > 0.5 },
];

// Notlieferung (T2-1: kommt sofort, dafür teuer; ab T2-2 fliegt ein Frachter)
export const LIEFERUNG = [
    { id: 'nahrung', name: 'Nahrung', menge: 100, einheit: 'Portionen', preis: 4000 },
    { id: 'wasser', name: 'Wasser', menge: 500, einheit: 'Liter', preis: 3000 },
    { id: 'treibstoff', name: 'Treibstoff', menge: 5, einheit: 't', preis: 6000 },
    { id: 'filter', name: 'Filtersatz', menge: 1, einheit: 'Satz', preis: 2500 },
    { id: 'wartung', name: 'Wartung mit Ersatzteilen', menge: 0.25, einheit: 'Zustand', preis: 8000 },
];
// Bestellung mit dem Versorgungsfrachter (T2-2): günstiger als die Notlieferung, kommt aber erst nach der Lieferzeit.
// Jede Position ist eine Kiste; sie landet im Frachtlager im Hangar, der Fracht-Roboter füllt daraus nach.
export const BESTELLUNG = [
    { id: 'nahrung', name: 'Nahrung', menge: 100, einheit: 'Portionen', preis: 1600, farbe: 0x4f8a3c, nutzen: b => b.n <= BASIS.nahrungMax - 100, auf: b => { b.n += 100; }, text: '+100 Portionen' },
    { id: 'wasser', name: 'Wasser', menge: 500, einheit: 'Liter', preis: 1200, farbe: 0x2f6fb3, nutzen: b => b.w <= BASIS.wasserMax - 500, auf: b => { b.w += 500; }, text: '+500 Liter' },
    { id: 'treibstoff', name: 'Treibstoff', menge: 5, einheit: 't', preis: 2400, farbe: 0xc0582a, nutzen: b => b.t <= BASIS.treibstoffMax - 5, auf: b => { b.t += 5; }, text: '+5 t' },
    { id: 'filter', name: 'Filtersatz', menge: 1, einheit: 'Satz', preis: 1000, farbe: 0x9aa0a6, nutzen: b => b.filter < 0.3, auf: b => { b.filter = 1; }, text: 'neue Filter' },
    { id: 'ersatzteile', name: 'Ersatzteile', menge: 0.25, einheit: 'Zustand', preis: 3200, farbe: 0xeaa81b, nutzen: b => b.z <= 0.75, auf: b => { b.z = Math.min(1, b.z + 0.25); }, text: '+25 % Zustand' },
];
export const FRACHT = { name: 'Frachter VF-2 „Pelikan“', lieferzeit: 180, entladen: 24, abflug: 20, lagerMax: 12, flug: 500 };
export const lagerSumme = b => Object.values(b.lager || {}).reduce((a, c) => a + (c | 0), 0);
export const korbSumme = k => Object.values(k || {}).reduce((a, c) => a + (c | 0), 0);
export const korbPreis = k => korbSumme(k) ? FRACHT.flug + BESTELLUNG.reduce((a, x) => a + (k[x.id] | 0) * x.preis, 0) : 0;
const leeresLager = () => Object.fromEntries(BESTELLUNG.map(x => [x.id, 0]));
// Bestellung aufgeben: gibt null zurück, wenn es geklappt hat, sonst den Grund
export function bestelle(st, korb) {
    const b = st.betrieb; if (!b) return 'Noch kein Stationsbetrieb';
    if (b.flug) return 'Der Frachter ist schon unterwegs – nächste Bestellung nach dieser Lieferung';
    const n = korbSumme(korb); if (!n) return 'Nichts im Warenkorb';
    if (lagerSumme(b) + n > FRACHT.lagerMax) return `Im Frachtlager ist nur Platz für ${FRACHT.lagerMax - lagerSumme(b)} Kisten`;
    const preis = korbPreis(korb); if (st.credits < preis) return 'Nicht genug Sternmünzen';
    st.credits -= preis; b.flug = { teile: Object.fromEntries(BESTELLUNG.map(x => [x.id, korb[x.id] | 0])), phase: 'anflug', t: FRACHT.lieferzeit, n }; return null;
}

export const WERTE = [
    { id: 'e', name: 'Energie', kurz: 'Energie', max: () => BASIS.batterie, fmt: (b) => Math.round(b.e / BASIS.batterie * 100) + ' %' },
    { id: 'n', name: 'Nahrung', kurz: 'Nahrung', max: () => BASIS.nahrungMax, fmt: b => Math.floor(b.n) + ' Port.' },
    { id: 'w', name: 'Wasser', kurz: 'Wasser', max: () => BASIS.wasserMax, fmt: b => Math.floor(b.w) + ' l' },
    { id: 't', name: 'Treibstoff', kurz: 'Treibst.', max: () => BASIS.treibstoffMax, fmt: b => (Math.floor(b.t * 10) / 10).toString().replace('.', ',') + ' t' },
    { id: 'z', name: 'Zustand', kurz: 'Zustand', max: () => 1, fmt: b => Math.round(b.z * 100) + ' %' },
];

// ---------- Zustand anlegen, prüfen ----------
export const teil2Offen = st => !!(st && st.finished);
export function neuerBetrieb() {
    return { e: BASIS.batterie, n: BASIS.nahrungMax, w: BASIS.wasserMax, t: BASIS.treibstoffMax, z: 1, filter: 1, an: {}, ab: [], bew: Object.fromEntries(BEWOHNER.map(x => [x.id, { z: 0.8, weg: false, t: 0 }])),
        warn: {}, abT: 0, zuT: 0, okT: 0, miete: 0, uhr: 0, lager: leeresLager(), flug: null, roboT: 0 };
}
// alten oder fremden Stand auf die richtige Form bringen
export function sauberBetrieb(o) {
    if (!o || typeof o !== 'object') return null; const b = Object.assign(neuerBetrieb(), o);
    for (const k of ['e', 'n', 'w', 't', 'z', 'filter']) b[k] = Number.isFinite(+b[k]) ? +b[k] : neuerBetrieb()[k];
    b.an = b.an && typeof b.an === 'object' ? b.an : {}; b.ab = Array.isArray(b.ab) ? b.ab.filter(id => ABSCHALTBAR.some(v => v.id === id)) : [];
    const bew = {}; BEWOHNER.forEach(x => { const q = (o.bew || {})[x.id] || {}; bew[x.id] = { z: Number.isFinite(+q.z) ? +q.z : 0.8, weg: !!q.weg, t: +q.t || 0 }; }); b.bew = bew;
    b.warn = b.warn && typeof b.warn === 'object' ? b.warn : {};
    const lg = leeresLager(); BESTELLUNG.forEach(x => { lg[x.id] = Math.max(0, Math.min(FRACHT.lagerMax, (o.lager || {})[x.id] | 0)); }); b.lager = lg;
    const f = o.flug; b.flug = f && typeof f === 'object' && ['anflug', 'angedockt', 'abflug'].includes(f.phase) ? { teile: Object.fromEntries(BESTELLUNG.map(x => [x.id, Math.max(0, (f.teile || {})[x.id] | 0)])), phase: f.phase, t: Number.isFinite(+f.t) ? +f.t : 0, n: f.n | 0 } : null;
    return b;
}

// läuft ein Verbraucher? (vor Teil 2 läuft alles)
export function laeuft(st, id) { const b = st && st.betrieb; if (!b) return true; return b.an[id] !== false && !b.ab.includes(id); }
export const bewohnerDa = b => BEWOHNER.filter(x => !b.bew[x.id].weg);

// ---------- Strombilanz ----------
export function erzeugung(st) { const b = st.betrieb; return BASIS.solarKw * (0.5 + 0.5 * Math.max(0, Math.min(1, b.z))); }
export function verbrauch(st, ohne = []) { return VERBRAUCHER.reduce((a, v) => a + (laeuft(st, v.id) && !ohne.includes(v.id) ? v.kw(st) : 0), 0); }
export function bilanz(st) { const e = erzeugung(st), v = verbrauch(st); return { erzeugt: e, verbraucht: v, saldo: e - v }; }

// wie lange reicht ein Vorrat noch (Minuten; Infinity = wird nicht weniger)
export function reichweite(st, id) {
    const b = st.betrieb, leute = bewohnerDa(b).length;
    if (id === 'n') { const r = leute * BASIS.portionen - BASIS.garten; return r > 0 ? b.n / r : Infinity; }
    if (id === 'w') { const r = leute * BASIS.wasser * (1 - rueckgewinnung(b)); return r > 0 ? b.w / r : Infinity; }
    if (id === 't') return b.t / BASIS.lage;
    if (id === 'e') { const s = bilanz(st).saldo; return s < 0 ? b.e / -s : Infinity; }     // Strom: kWh / kW = Stationsstunden = echte Minuten
    if (id === 'z') return b.z / BASIS.alterung;
    return Infinity;
}
export const rueckgewinnung = b => 0.6 + 0.3 * Math.max(0, Math.min(1, b.filter));

// ---------- Ein Zeitschritt ----------
// liefert Ereignisse [{art, text, funk?}] für Anzeige und Funk
export function schritt(st, dt) {
    const out = []; if (!teil2Offen(st)) return out;
    if (!st.betrieb) { st.betrieb = neuerBetrieb(); out.push({ art: 'start', text: 'Teil 2: Die Station wird jetzt betrieben', funk: 'Kowalski hier. Der Orbit ist sauber – jetzt kümmern wir uns um die Station selbst. Strom, Nahrung, Wasser, Treibstoff, Zustand: alles steht unten rechts. Bei mir in der Leitstelle unter „Stationsbetrieb“ siehst du alles genau.' }); }
    const b = st.betrieb, m = dt / 60; b.uhr += dt;
    // Strom (1 s = 1 min): Bilanz in kW
    const bil = bilanz(st); b.e = Math.max(0, Math.min(BASIS.batterie, b.e + bil.saldo * dt / 60));
    // Abschalten, wenn der Speicher leer ist und mehr verbraucht als erzeugt wird
    b.abT -= dt; b.zuT -= dt;
    if (b.e <= 0 && bil.saldo < 0 && b.abT <= 0) {
        const v = ABSCHALTBAR.find(x => b.an[x.id] !== false && !b.ab.includes(x.id));
        if (v) { b.ab.push(v.id); b.abT = 4; out.push({ art: 'warn', text: `Stromausfall: ${v.name} abgeschaltet`, funk: b.ab.length === 1 ? 'Kowalski hier: Der Speicher ist leer, ich muss abschalten. Erst die Läden, dann Werkstatt, Drohnen und zuletzt den Recycler. Schalte in der Leitstelle selbst etwas ab, dann geht es schneller wieder an.' : null }); }
    }
    // Wieder zuschalten (zuletzt abgeschaltet zuerst), wenn genug Strom da ist und es danach reicht
    if (b.ab.length && b.zuT <= 0 && b.e > BASIS.batterie * 0.25) {
        const id = b.ab[b.ab.length - 1], v = VERBRAUCHER.find(x => x.id === id), nach = bil.saldo - v.kw(st);
        if (nach >= 0 || b.e > BASIS.batterie * 0.6) { b.ab.pop(); b.zuT = 8; out.push({ art: 'ok', text: `${v.name} wieder am Strom` }); }
    }
    // Nahrung, Wasser
    const leute = bewohnerDa(b).length;
    b.n = Math.max(0, Math.min(BASIS.nahrungMax, b.n + (BASIS.garten - leute * BASIS.portionen) * m));
    b.w = Math.max(0, Math.min(BASIS.wasserMax, b.w - leute * BASIS.wasser * (1 - rueckgewinnung(b)) * m));
    b.filter = Math.max(0, b.filter - BASIS.filterVerschleiss * m);
    // Treibstoff und Zustand
    b.t = Math.max(0, b.t - BASIS.lage * m);
    b.z = Math.max(0, b.z - (BASIS.alterung + (b.t <= 0 ? BASIS.drift : 0)) * m);
    // Bewohner: Zufriedenheit folgt den Werten und dem eigenen Wunsch
    const ok = r => Math.max(0, Math.min(1, r / 0.3));
    const allg = (ok(b.n / BASIS.nahrungMax) + ok(b.w / BASIS.wasserMax) + (b.ab.length || b.e <= 0 ? 0.4 : 1) + Math.max(0, Math.min(1, (b.z - 0.2) / 0.4))) / 4;
    let zahler = 0;
    for (const x of BEWOHNER) {
        const p = b.bew[x.id];
        if (p.weg) continue;
        let ziel = allg * 0.7 + (x.ok(b, st) ? 0.3 : 0); if (b.n <= 0 || b.w <= 0) ziel = 0;
        p.z += (ziel > p.z ? Math.min(0.05 * m, ziel - p.z) : -Math.min(0.1 * m, p.z - ziel));
        if (p.z >= 0.5) zahler++;
        p.t = p.z <= 0.05 ? p.t + dt : 0;
        if (p.t > 600) { p.weg = true; p.t = 0; out.push({ art: 'warn', text: `${x.name} ist ausgezogen`, funk: `Kowalski hier: ${x.name} hat die Koffer gepackt. Wenn die Station wieder läuft, kommt sie vielleicht zurück.` }); }
    }
    // Ausgezogene kommen zurück, wenn alles 10 Minuten gut läuft (einer nach dem anderen)
    b.okT = allg >= 0.9 && bewohnerDa(b).length < BEWOHNER.length ? b.okT + dt : 0;
    if (b.okT > 600) { const x = BEWOHNER.find(y => b.bew[y.id].weg); if (x) { const p = b.bew[x.id]; p.weg = false; p.z = 0.6; out.push({ art: 'ok', text: `${x.name} ist wieder eingezogen` }); } b.okT = 0; }
    // Versorgungsfrachter: Anflug → angedockt (Kisten ins Frachtlager) → Abflug
    const f = b.flug;
    if (f) { f.t -= dt;
        if (f.phase === 'anflug' && f.t <= 0) { f.phase = 'angedockt'; f.t = FRACHT.entladen; out.push({ art: 'ok', text: `${FRACHT.name} hat im Hangar angedockt`, funk: 'Kowalski hier: Der Pelikan ist da. Die Kisten landen im Frachtlager im Hangar, der Fracht-Roboter füllt daraus nach.' }); }
        if (f.phase === 'angedockt') { const rest = BESTELLUNG.reduce((a, x) => a + f.teile[x.id], 0), soll = Math.ceil(f.n * Math.min(1, (1 - f.t / FRACHT.entladen) * 1.25));
            if (f.n - rest < soll) { const x = BESTELLUNG.find(y => f.teile[y.id] > 0); if (x) { f.teile[x.id]--; b.lager[x.id]++; } }
            if (f.t <= 0) { BESTELLUNG.forEach(x => { b.lager[x.id] += f.teile[x.id]; f.teile[x.id] = 0; }); f.phase = 'abflug'; f.t = FRACHT.abflug; out.push({ art: 'ok', text: `${f.n} ${f.n === 1 ? 'Kiste' : 'Kisten'} im Frachtlager – der Pelikan legt ab` }); } }
        if (f.phase === 'abflug' && f.t <= 0) b.flug = null;
    }
    // Fracht-Roboter: nimmt eine Kiste, wenn ihr Inhalt ganz hineinpasst
    b.roboT -= dt;
    if (b.roboT <= 0) { b.roboT = 3; const x = BESTELLUNG.find(y => b.lager[y.id] > 0 && y.nutzen(b)); if (x) { b.lager[x.id]--; x.auf(b); out.push({ art: 'ok', text: `Fracht-Roboter: ${x.name} nachgefüllt (${x.text})` }); } }
    // Miete
    b.miete += zahler * BASIS.miete * m; const ganz = Math.floor(b.miete); if (ganz > 0) { b.miete -= ganz; st.credits += ganz; if (st.stat) st.stat.earned += ganz; }
    // Warnungen bei 25 %, 10 % und leer (je Wert einmal, bis er wieder über 30 % ist)
    for (const w of WERTE) {
        const r = b[w.id] / w.max(), stufe = r <= 0 ? 3 : r < 0.1 ? 2 : r < 0.25 ? 1 : 0, alt = b.warn[w.id] | 0;
        if (stufe > alt) out.push({ art: 'warn', text: stufe === 3 ? `${w.name} ist leer` : `${w.name} unter ${stufe === 2 ? 10 : 25} %`, funk: stufe >= 2 && w.id !== 'e' ? `Kowalski hier: ${w.name} wird knapp. In der Leitstelle kannst du nachbestellen.` : null });
        if (stufe > alt) b.warn[w.id] = stufe; else if (r > 0.3) b.warn[w.id] = 0;
    }
    return out;
}

// ---------- Kaufen und Schalten ----------
export function kaufe(st, id) {
    const b = st.betrieb, L = LIEFERUNG.find(x => x.id === id); if (!b || !L || st.credits < L.preis) return false;
    if (id === 'nahrung') { if (b.n >= BASIS.nahrungMax) return false; b.n = Math.min(BASIS.nahrungMax, b.n + L.menge); }
    else if (id === 'wasser') { if (b.w >= BASIS.wasserMax) return false; b.w = Math.min(BASIS.wasserMax, b.w + L.menge); }
    else if (id === 'treibstoff') { if (b.t >= BASIS.treibstoffMax) return false; b.t = Math.min(BASIS.treibstoffMax, b.t + L.menge); }
    else if (id === 'filter') { if (b.filter >= 0.99) return false; b.filter = 1; }
    else if (id === 'wartung') { if (b.z >= 0.99) return false; b.z = Math.min(1, b.z + L.menge); }
    st.credits -= L.preis; return true;
}
export function schalte(st, id) {
    const b = st.betrieb, v = VERBRAUCHER.find(x => x.id === id); if (!b || !v || v.fest) return false;
    if (b.an[id] === false) { delete b.an[id]; } else { b.an[id] = false; b.ab = b.ab.filter(x => x !== id); }
    return true;
}
// Recycler zahlt bei schlechtem Zustand weniger aus
export const recyclerFaktor = st => { const b = st && st.betrieb; return !b || b.z >= 0.3 ? 1 : 0.7; };
