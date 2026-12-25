// Astro räumt auf – Teil 15 (T15-4): Erz im Boden des Planeten. Ohne Grafik, läuft auch in Node.
// Überall ragen Felsen mit Erzadern aus dem Staub. Der Planet ist in Felder von rund 80 m geteilt, und ob dort ein Fels steht und was in ihm steckt, folgt aus der Nummer des Felds. Deshalb steht er immer an derselben Stelle.
// Welche Erze es gibt, hängt von der Gegend ab: Je weiter weg vom Depot, desto wertvoller. Am meisten bringt die Helium-Ebene (js/daten/ebene.js).
// Die Felsen sehen aus und rechnen wie kleine Asteroiden (js/asteroiden.js), ins Spiel bringt sie js/bodenerz.js. Im Spielstand (st.erzfeld) stehen sie mit ihrer Kennung ab BODEN_AB.
import { PLANET } from './planet.js';
import { ERZE, ERZ } from './erz.js';
import { lage } from './absturz.js';
import { geraeumt } from './posten.js';
import { EBENE, weg, anteil, richtung } from './ebene.js';

export const BODEN_AB = 100000, FELD_M = 80, DICHTE = 0.5, DICHTE_EBENE = 0.85;   // erste Kennung; Kantenlänge eines Felds (m); Anteil der Felder mit einem Fels
const R = PLANET.r, S = 480, H = S / 2, W = FELD_M / R;                        // S = Platz für Nummern je Würfelseite
// p = Mitte der Gegend als Richtung vom Mittelpunkt (Rahmen des Depots). Jeder Punkt gehört zur nächsten Mitte
const G = (p, name, eisen, kupfer, titan, platin, helium) => ({ p, name, gewichte: { eisen, kupfer, titan, platin, helium } });
export const GEGENDEN = [
    G([0.218, 0.976, 0.000], 'Rosthügel', 45, 55, 0, 0, 0), G([-0.522, 0.850, 0.074], 'Kupferpfanne', 25, 60, 15, 0, 0), G([0.420, 0.750, -0.511], 'Ockerbruch', 40, 40, 20, 0, 0), G([0.041, 0.650, 0.759], 'Südkessel', 15, 30, 40, 15, 0),
    G([-0.330, 0.740, -0.585], 'Titanrücken', 20, 25, 45, 10, 0), G([-0.700, 0.420, -0.578], 'Platingrat', 0, 15, 42, 43, 0), G([0.893, 0.450, 0.030], 'Ostwall', 30, 40, 25, 5, 0), G([-0.712, 0.350, 0.609], 'Silberstaub', 10, 30, 38, 22, 0),
    G([0.117, 0.250, -0.961], 'Nordnarbe', 20, 20, 42, 18, 0), G([0.575, 0.150, 0.804], 'Langer Schatten', 25, 35, 28, 12, 0), G([-0.977, 0.050, -0.207], 'Westkante', 0, 25, 47, 28, 0), G([0.860, -0.050, -0.508], 'Splitterfeld', 25, 40, 30, 5, 0),
    G([-0.288, -0.150, 0.946], 'Tiefe Mulde', 15, 25, 35, 25, 0), G([-0.417, -0.250, -0.874], 'Kronenberge', 0, 10, 40, 50, 0), G([0.869, -0.350, 0.351], 'Kahler Rücken', 15, 35, 38, 12, 0), G([-0.836, -0.450, 0.313], 'Stille See', 20, 30, 30, 20, 0),
    G([0.379, -0.550, -0.744], 'Kupferdorn', 5, 60, 25, 10, 0), G([0.203, -0.650, 0.732], 'Eisenmeer', 60, 15, 20, 5, 0), G([-0.561, -0.750, -0.351], 'Weites Fernland', 0, 20, 40, 40, 0), G([0.300, -0.950, 0.050], 'Rückseite', 0, 15, 40, 45, 0),
];
export const HELIUM = G(EBENE.n, EBENE.name, 0, 12, 38, 10, 40);
export const ALLE_GEGENDEN = [...GEGENDEN, HELIUM];
export function gegendBei(x, y, z) { if (anteil(x, y, z) > 0.4) return HELIUM; let b = GEGENDEN[0], d = -9; for (const g of GEGENDEN) { const q = g.p[0] * x + g.p[1] * y + g.p[2] * z; if (q > d) { d = q; b = g; } } return b; }
// Die zwei häufigsten Erze, für Karte und Anzeige
export const erzText = g => ERZE.filter(e => g.gewichte[e.id] > 0).sort((a, b) => g.gewichte[b.id] - g.gewichte[a.id]).slice(0, 2).map(e => e.name).join(', ');

const zufall = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ziehe = (r, g) => { const l = Object.entries(g).filter(x => x[1] > 0); let w = r() * l.reduce((a, x) => a + x[1], 0); for (const [id, n] of l) if ((w -= n) < 0) return id; return l[0][0]; };
// Feld, in dem die Richtung (x, y, z) liegt: Seite des Würfels und zwei Nummern, wie bei den Steinen (js/steine.js)
export function feldBei(x, y, z) { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z), s = a >= b && a >= c ? 0 : b >= c ? 1 : 2, h = s === 0 ? x : s === 1 ? y : z, u = s === 0 ? y : x, v = s === 2 ? y : z; return [s * 2 + (h < 0 ? 1 : 0), Math.floor(Math.atan2(u, Math.abs(h)) / W), Math.floor(Math.atan2(v, Math.abs(h)) / W)]; }
export const kennung = (s, i, j) => BODEN_AB + (s * S + i + H) * S + j + H;
export const istBoden = id => id >= BODEN_AB && id < BODEN_AB + 6 * S * S;
const FELSEN = new Map();
// Der Fels zu einer Kennung oder null, wenn das Feld leer ist. Aufbau wie in feldPlan (js/daten/erz.js), dazu n = Richtung vom Mittelpunkt und tief = so hoch liegt die Mitte über dem Boden (m). Lage und Drehung gelten im Rahmen des Depots
export function fels(id) {
    if (FELSEN.has(id)) return FELSEN.get(id); if (FELSEN.size > 3000) FELSEN.clear(); let a = null; const k = id - BODEN_AB, j = k % S - H, i = Math.floor(k / S) % S - H, s = Math.floor(k / S / S), r = zufall(Math.imul(id, 2654435761) | 0), wuerfel = r();
    const u = Math.tan((i + 0.15 + r() * 0.7) * W), v = Math.tan((j + 0.15 + r() * 0.7) * W), h = s & 1 ? -1 : 1, l = Math.hypot(1, u, v), q = s >> 1, n = (q === 0 ? [h, u, v] : q === 1 ? [u, h, v] : [u, v, h]).map(t => t / l), eb = anteil(...n), S0 = lage(...n);
    if (wuerfel < DICHTE + (DICHTE_EBENE - DICHTE) * eb && !(S0 && Math.hypot(...S0) < 235) && !geraeumt(...n, 6) && !(eb && (weg(...n) < EBENE.platz + 5 || Math.hypot(n[0] - BOJE.x, n[1] - BOJE.y, n[2] - BOJE.z) * R < 14))) {
        const g = gegendBei(...n), rad = 1.7 + 2.1 * r() ** 1.6, haupt = ziehe(r, g.gewichte), neben = ziehe(r, g.gewichte), form = Math.floor(r() * 4), Q = dreh(r), auf = zurueck(Q, n), anzahl = 2 + Math.floor(r() * 3), vork = [], tief = -0.38 + r() * 0.3;
        // Erz sitzt nur dort, wo Astro hinkommt: auf der oberen Hälfte, rundherum verteilt
        const t1 = quer(auf), t2 = kreuz(auf, t1), w0 = r() * 6.283; for (let m = 0; m < anzahl; m++) { const w = w0 + (m + (r() - 0.5) * 0.5) / anzahl * 6.283, o = 0.34 + r() * 0.42, c = Math.sqrt(1 - o * o); vork.push({ d: auf.map((x, t) => x * o + (t1[t] * Math.cos(w) + t2[t] * Math.sin(w)) * c), erz: r() < 0.68 ? haupt : neben, n: 3 + Math.floor(r() * 3), w: r() * 6.283, s: (0.62 + r() * 0.26) * Math.max(1, 7 / rad) }); }
        a = { id, name: 'Erzader', art: 'boden', form, r: rad, n, tief: rad * tief, q: Q, ton: 0.95 + r() * 0.35, warm: -1.1 + r() * 0.6, zone: -1, gruppe: 0, gegend: g, erze: [haupt, neben], vorkommen: vork };
    }
    FELSEN.set(id, a); return a;
}
// Alle Felsen im Umkreis weit (m) um die Richtung n
export function* felsenUm(n, weit) {
    const X = quer([n.x, n.y, n.z]), Z = kreuz(X, [n.x, n.y, n.z]), da = new Set(), w = weit + FELD_M, st = FELD_M * 0.6; for (let a = -w; a <= w; a += st) for (let b = -w; b <= w; b += st) { if (a * a + b * b > w * w) continue; const f = feldBei(n.x + (X[0] * a + Z[0] * b) / R, n.y + (X[1] * a + Z[1] * b) / R, n.z + (X[2] * a + Z[2] * b) / R), id = kennung(...f); if (da.has(id)) continue; da.add(id); const q = fels(id); if (q && Math.hypot(q.n[0] - n.x, q.n[1] - n.y, q.n[2] - n.z) * R < weit) yield q; }
}
const BOJE = richtung(...EBENE.boje);
function dreh(r) { const u = r(), a = r() * 6.283, b = r() * 6.283, p = Math.sqrt(1 - u), q = Math.sqrt(u); return [p * Math.sin(a), p * Math.cos(a), q * Math.sin(b), q * Math.cos(b)]; }
function zurueck([x, y, z, w], v) { x = -x; y = -y; z = -z; const a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; }
function quer(n) { const a = Math.abs(n[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0], d = a[0] * n[0] + a[2] * n[2], v = a.map((t, i) => t - n[i] * d), l = Math.hypot(...v); return v.map(t => t / l); }
function kreuz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
// Im Schnitt über eine Gegend: Brocken je Fels und Abstand bis zum nächsten Fels (m), für js/wirtschaft.js
export const SCHNITT = { brocken: 12, weg: g => 0.62 * FELD_M / Math.sqrt(g === HELIUM ? DICHTE_EBENE : DICHTE) };
export const wertJeKiste = (g, preis) => { const L = Object.entries(g.gewichte), s = L.reduce((a, [e, n]) => a + n * ERZ[e].stueck, 0); return L.reduce((a, [e, n]) => a + n * ERZ[e].stueck / s * preis(e), 0); };
