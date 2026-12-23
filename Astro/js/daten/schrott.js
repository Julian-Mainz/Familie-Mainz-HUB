// Astro räumt auf – das Schrottfeld füllt sich laufend auf (Teil 13, vorher Teil 2/T2-9): reine Spiellogik ohne three.js (läuft auch in Node).
// 1. Nachschub: Eine leere Zone ist nach einer Stunde wieder voll, auch wenn das Spiel zu ist. Nie direkt neben Astro.
// 2. Drohnen: Die Sammler teilen sich einen Teil des Nachschubs. Mehr und bessere Drohnen kommen näher an diese Grenze heran.
// 3. Ereignisse alle 12 bis 20 Minuten: Kollision (von Anfang an); ein Satellit trudelt auf die Station zu, Meteoritenschauer (mit Stationsbetrieb).
// 4. Tagesaufträge: jeden Kalendertag drei neue Aufträge mit Zeitlimit und Bonus, einer davon läuft gleichzeitig.
import { MOND } from './gebiete.js';
import { UP } from '../data.js';

export const NACHSCHUB = { dauer: 3600, takt: 10, ruhe: 45, wrack: 3600, wrackRuhe: 200 };   // Sekunden leer → voll, Takt, Abstand zu Astro (m); Wracks kommen nach wrack Sekunden wieder, wenn Astro weit genug weg ist
export const EREIGNIS = { erstNach: 480, abstand: [720, 1200], kollision: 0.02, trudlerZeit: 150, trudlerAbstand: 300, schauerZeit: 20, schauerSchaeden: [1, 3] };
export const EREIGNIS_ARTEN = ['kollision', 'trudler', 'schauer'];
export const teil2 = st => !!(st && st.betrieb);

// Uhr für Nachschub und Ereignisse; gibt zurück, was jetzt passieren soll: { nachschub: Sekunden } und/oder { ereignis: 'kollision' | 'trudler' | 'schauer' }
export function schrottSchritt(st, dt, zufall = Math.random) {
    const out = {}; if (!st) return out;
    const s = st.schrott || (st.schrott = { nachT: NACHSCHUB.takt, ereignisT: EREIGNIS.erstNach, letzte: '' });
    s.nachT -= dt; if (s.nachT <= 0) { s.nachT = NACHSCHUB.takt; out.nachschub = NACHSCHUB.takt; }
    s.ereignisT -= dt; if (s.ereignisT <= 0) { const [a, b] = EREIGNIS.abstand; s.ereignisT = a + zufall() * (b - a);
        const moegl = teil2(st) ? EREIGNIS_ARTEN.filter(x => x !== s.letzte) : ['kollision']; out.ereignis = s.letzte = moegl[Math.floor(zufall() * moegl.length) % moegl.length]; }
    return out;
}
// Wie viele Stücke kommen in sek Sekunden in eine Zone zurück (höchstens so viele, wie fehlen)
export const nachschubMenge = (n, fehlen, sek = NACHSCHUB.takt) => Math.min(fehlen, Math.max(fehlen > 0 ? 1 : 0, Math.round(n * sek / NACHSCHUB.dauer)));

// ---------- Sammeldrohnen ----------
export const DROHNEN = { anteil: 0.25, offline: 0.5, hoechstens: 8 * 3600, arbeit: 6 };   // höchstens dieser Anteil am Nachschub einer Zone; ohne Spiel halb so viel, höchstens 8 Stunden
export const drohnenReicht = (st, i) => (st.up.dspd | 0) >= MOND.zonen[i].antrieb;       // kommt der Drohnen-Antrieb bis in diese Zone?
// Zone der Sammler: die gewählte, sonst die reichste, die sie erreichen
export function drohnenZone(st) { const t = st.droneTarget; if (t >= 0 && t < MOND.zonen.length && drohnenReicht(st, t)) return t; let best = 0; MOND.zonen.forEach((z, i) => { if (drohnenReicht(st, i)) best = i; }); return best; }
// Leistung aller Sammler in Teilen pro Sekunde: was sie tragen könnten, sanft begrenzt durch ihren Anteil am Nachschub
export function drohnenRate(st, i = drohnenZone(st)) {
    const z = MOND.zonen[i], n = st.up.drones | 0; if (!n) return 0;
    const roh = n * UP.dcap.vals[st.up.dcap | 0] * z.per / (2 * z.dist / UP.dspd.vals[st.up.dspd | 0] + DROHNEN.arbeit), grenze = z.parts / NACHSCHUB.dauer * DROHNEN.anteil;
    return grenze * roh / (roh + grenze);
}

// ---------- Tagesaufträge ----------
export const heute = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const rngVon = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const runde = (v, s) => Math.max(s, Math.round(v / s) * s);
export const TAG_ARTEN = {
    teile: { titel: a => `${a.ziel.toLocaleString('de-DE')} Teile sammeln`, zeit: 900, wert: (st, a) => (st.stat.caught || 0) - a.basis },
    wrack: { titel: a => `${a.name} ${MOND.zonen[a.sek].im} bergen`, zeit: 600, wert: (st, a) => (st.wrecks || []).includes(a.wrack) ? 1 : 0 },
    verdienen: { titel: a => `${a.ziel.toLocaleString('de-DE')} ★ verdienen`, zeit: 1200, wert: (st, a) => (st.stat.earned || 0) - a.basis },
    zone: { titel: a => `${a.ziel.toLocaleString('de-DE')} Teile ${MOND.zonen[a.sek].im} sammeln`, zeit: 1800, wert: (st, a) => ((st.stat.zone || [])[a.sek] || 0) - a.basis },
};
// Drei Aufträge für einen Tag; kandidaten = Wracks, die gerade noch da sind [{ id, name, sec, reward }]. Mit jedem Schiff werden sie größer.
export function tagesauftraege(st, datum, kandidaten = []) {
    const r = rngVon(datum + ':mond'), kraft = Math.min(8, 3 + (st.ships || []).length), liste = [];
    liste.push({ art: 'teile', ziel: runde((600 + 400 * kraft) * (0.8 + r() * 0.4), 100), lohn: runde(15000 * (1 + kraft * 0.3), 1000) });
    if (kandidaten.length) { const w = kandidaten[Math.floor(r() * kandidaten.length)]; liste.push({ art: 'wrack', wrack: w.id, name: w.name, sek: w.sec, ziel: 1, lohn: runde(w.reward * 0.5 + 10000, 1000) }); }
    { const i = kraft > 4 && r() < 0.6 ? 2 : 1, ziel = runde((i === 2 ? 5000 : 2500) * kraft * (0.8 + r() * 0.4) / 2, 500); liste.push({ art: 'zone', sek: i, ziel, lohn: runde(30000 + ziel * 4, 1000) }); }
    if (liste.length < 3) { const z = runde(50000 * (1 + kraft * 0.2), 1000); liste.push({ art: 'verdienen', ziel: z, lohn: runde(z * 0.3, 1000) }); }
    liste.forEach(a => { a.zeit = TAG_ARTEN[a.art].zeit; a.status = 'offen'; });
    return { datum, liste: liste.slice(0, 3) };
}
// Liste für heute sicherstellen (neuer Tag → neue Liste)
export function tagPruefen(st, datum, kandidaten) {
    const t = st.tag, laeuft = t && t.liste.some(a => a.status === 'laeuft');
    if (!t || (t.datum !== datum && !laeuft)) { st.tag = tagesauftraege(st, datum, kandidaten); return true; }
    if (t.datum !== datum && laeuft) t.neuerTag = datum;   // der laufende Auftrag darf noch fertig werden
    return false;
}
export function annehmen(st, k) {
    const t = st.tag, a = t && t.liste[k]; if (!a) return 'Kein Auftrag';
    if (a.status !== 'offen') return a.status === 'fertig' ? 'Schon erledigt' : a.status === 'verpasst' ? 'Zeit abgelaufen – morgen gibt es neue' : 'Läuft schon';
    if (t.liste.some(x => x.status === 'laeuft')) return 'Erst den laufenden Auftrag beenden';
    a.status = 'laeuft'; a.rest = a.zeit; a.basis = a.art === 'teile' ? (st.stat.caught || 0) : a.art === 'verdienen' ? (st.stat.earned || 0) : a.art === 'zone' ? (st.stat.zone || [])[a.sek] || 0 : 0; return null;
}
export const fortschritt = (st, a) => Math.max(0, Math.min(1, TAG_ARTEN[a.art].wert(st, a) / a.ziel));
// Laufenden Auftrag weiterzählen; gibt Ereignisse zurück ({ art: 'fertig' | 'verpasst', a })
export function tagSchritt(st, dt) {
    const t = st.tag, out = []; if (!t) return out; const a = t.liste.find(x => x.status === 'laeuft'); if (!a) return out;
    if (fortschritt(st, a) >= 1) { a.status = 'fertig'; st.credits += a.lohn; st.stat.earned = (st.stat.earned || 0) + a.lohn; st.stat.tagesauftraege = (st.stat.tagesauftraege || 0) + 1; out.push({ art: 'fertig', a }); }
    else { a.rest -= dt; if (a.rest <= 0) { a.rest = 0; a.status = 'verpasst'; out.push({ art: 'verpasst', a }); } }
    if (out.length && t.neuerTag) { delete t.neuerTag; }
    return out;
}
export const auftragTitel = a => TAG_ARTEN[a.art].titel(a);
