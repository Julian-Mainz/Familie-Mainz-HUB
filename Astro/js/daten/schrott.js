// Astro räumt auf – „Der Schrott kommt wieder“ (Teil 2, T2-9): reine Spiellogik ohne three.js (läuft auch in Node).
// 1. Nachschub: saubere Sektoren verschmutzen langsam wieder (Kollisionen, Raketenstufen, verlorene Bauteile) – nur solange das Spiel läuft.
// 2. Ereignisse alle 12 bis 20 Minuten: Kollision (neues dichtes Trümmerfeld), ein Satellit trudelt auf die Station zu, Meteoritenschauer.
// 3. Tagesaufträge: jeden Kalendertag drei neue Aufträge mit Zeitlimit und Bonus, einer davon läuft gleichzeitig.
import { GEBIET, gebietVon } from './gebiete.js';

export const NACHSCHUB = { anteil: 0.004, takt: 600, erstNach: 300 };   // je 10 Minuten kommen 0,4 % der Teile jedes freien Sektors zurück
export const EREIGNIS = { erstNach: 480, abstand: [720, 1200], kollision: 0.02, trudlerZeit: 150, trudlerAbstand: 300, schauerZeit: 20, schauerSchaeden: [1, 3] };
export const EREIGNIS_ARTEN = ['kollision', 'trudler', 'schauer'];
export const teil2 = st => !!(st && st.finished && st.betrieb);

// Uhr für Nachschub und Ereignisse; gibt zurück, was jetzt passieren soll: { nachschub: true } und/oder { ereignis: 'kollision' | 'trudler' | 'schauer' }
export function schrottSchritt(st, dt, zufall = Math.random) {
    const out = {}; if (!teil2(st) || (st.betrieb && st.betrieb.reise)) return out;
    const s = st.schrott || (st.schrott = { nachT: NACHSCHUB.erstNach, ereignisT: EREIGNIS.erstNach, letzte: '' });
    s.nachT -= dt; if (s.nachT <= 0) { s.nachT += NACHSCHUB.takt; out.nachschub = true; }
    s.ereignisT -= dt; if (s.ereignisT <= 0) { const [a, b] = EREIGNIS.abstand; s.ereignisT = a + zufall() * (b - a);
        const moegl = EREIGNIS_ARTEN.filter(x => x !== s.letzte); out.ereignis = s.letzte = moegl[Math.floor(zufall() * moegl.length) % moegl.length]; }
    return out;
}
// Wie viele Teile kommen in einen Sektor zurück (höchstens so viele, wie fehlen)
export const nachschubMenge = (n, fehlen, anteil = NACHSCHUB.anteil) => Math.min(fehlen, Math.max(fehlen > 0 ? 1 : 0, Math.round(n * anteil)));

// ---------- Tagesaufträge ----------
export const heute = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const rngVon = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const runde = (v, s) => Math.max(s, Math.round(v / s) * s);
export const TAG_ARTEN = {
    teile: { titel: a => `${a.ziel.toLocaleString('de-DE')} Teile sammeln`, zeit: 900, wert: (st, a) => (st.stat.caught || 0) - a.basis },
    wrack: { titel: a => `${a.name} in Sektor ${a.sek + 1} bergen`, zeit: 600, wert: (st, a) => (st.wrecks || []).includes(a.wrack) ? 1 : 0 },
    verdienen: { titel: a => `${a.ziel.toLocaleString('de-DE')} ★ verdienen`, zeit: 1200, wert: (st, a) => (st.stat.earned || 0) - a.basis },
    sauber: { titel: a => `Sektor ${a.sek + 1} wieder ganz säubern`, zeit: 1800, wert: (st, a) => { const s = st.sec[a.sek]; return s ? s.done : 0; } },
};
// Drei Aufträge für einen Tag; kandidaten = Wracks, die gerade noch da sind [{ id, name, sec, reward }], fehlend = [{ sek, fehlen, count }]
export function tagesauftraege(st, datum, kandidaten = [], fehlend = []) {
    const g = gebietVon(st), f = g.faktor || 1, r = rngVon(datum + ':' + (st.gebiet || 'orbit1')), frei = st.unlocked || 1, liste = [];
    liste.push({ art: 'teile', ziel: runde((600 + 400 * frei) * (0.8 + r() * 0.4), 100), lohn: runde(15000 * f * (1 + frei * 0.3), 1000) });
    if (kandidaten.length) { const w = kandidaten[Math.floor(r() * kandidaten.length)]; liste.push({ art: 'wrack', wrack: w.id, name: w.name, sek: w.sec, ziel: 1, lohn: runde(w.reward * 0.5 + 10000 * f, 1000) }); }
    const offen = fehlend.filter(x => x.fehlen > 0);
    if (offen.length) { const s = offen[Math.floor(r() * offen.length)]; liste.push({ art: 'sauber', sek: s.sek, ziel: s.count, lohn: runde(40000 * f + s.fehlen * 30 * f, 1000) }); }
    if (liste.length < 3) { const z = runde(50000 * f * (1 + frei * 0.2), 1000); liste.push({ art: 'verdienen', ziel: z, lohn: runde(z * 0.3, 1000) }); }
    liste.forEach(a => { a.zeit = TAG_ARTEN[a.art].zeit; a.status = 'offen'; a.gebiet = st.gebiet || 'orbit1'; });
    return { datum, gebiet: st.gebiet || 'orbit1', liste: liste.slice(0, 3) };
}
// Liste für heute sicherstellen (neuer Tag oder anderes Gebiet ohne laufenden Auftrag → neue Liste)
export function tagPruefen(st, datum, kandidaten, fehlend) {
    const t = st.tag, laeuft = t && t.liste.some(a => a.status === 'laeuft');
    if (!t || (t.datum !== datum && !laeuft) || (t.gebiet !== (st.gebiet || 'orbit1') && !laeuft && !t.liste.some(a => a.status === 'fertig'))) { st.tag = tagesauftraege(st, datum, kandidaten, fehlend); return true; }
    if (t.datum !== datum && laeuft) t.neuerTag = datum;   // der laufende Auftrag darf noch fertig werden
    return false;
}
export function annehmen(st, k) {
    const t = st.tag, a = t && t.liste[k]; if (!a) return 'Kein Auftrag';
    if (a.status !== 'offen') return a.status === 'fertig' ? 'Schon erledigt' : a.status === 'verpasst' ? 'Zeit abgelaufen – morgen gibt es neue' : 'Läuft schon';
    if (t.liste.some(x => x.status === 'laeuft')) return 'Erst den laufenden Auftrag beenden';
    if (a.gebiet !== (st.gebiet || 'orbit1')) return `Nur in ${GEBIET[a.gebiet].kurz}`;
    a.status = 'laeuft'; a.rest = a.zeit; a.basis = a.art === 'teile' ? (st.stat.caught || 0) : a.art === 'verdienen' ? (st.stat.earned || 0) : 0; return null;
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
