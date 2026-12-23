// Astro räumt auf – Außenhülle als stehender Turm (Teil 7), eigener Entwurf von Depot-01: ein Kern mit senkrechter Achse, darin fünf Decks übereinander.
// Gleiche Sprache wie Teil 5 (dunkle Grundschale, helle Platten mit Fugen, dunkle Spanten, Signalorange, türkise Lichtlinien), nur um die Hochachse gebaut.
// Winkel w in Grad um die Hochachse: 0 = Osten (+x), 90 = Norden (+z). Ein Abschnitt ist eine Strecke im Profil [r, y] → [r, y], von oben nach unten.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { Flaechen, PLATTE } from './aussenhuelle.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), D = Math.PI / 180;
export const PROFIL = [[16.5, 14.6], [34, 14.6], [42, 9.6], [42, -1.9], [38.5, -3.4], [38.5, -9.6], [44, -11.6], [44, -21.4], [50, -24.2], [50, -42.8], [45.5, -46], [16, -48.6]];
// Umriss für die Kollision [Radius, Höhe]: Turm mit Platten und Spanten, Sortierrad, darunter der Antrieb mit Düsen
export const KOERPER = [[0, 15.2], [34.3, 15.2], [42.8, 10], [42.8, -2], [39.3, -3.6], [39.3, -9.4], [44.8, -11.4], [44.8, -14.3], [46.4, -14.3], [46.4, -19], [44.8, -19], [44.8, -21.2], [50.9, -24], [50.9, -43], [46, -46.6], [20, -48.9], [20, -56.7], [17, -59.2], [15, -64.2], [5.2, -64.4], [5, -66.8], [0, -66.8]];
export const DECK_WAND = { haupt: 2, wohn: 4, betrieb: 6, luxx: 8 };     // Abschnitte mit senkrechter Wand
export const FENSTERFRONT = { z: 31.2, x: 39.2, y: [-42.6, -24.6] };     // Luxx: Glasfronten nach Norden und Osten, davor bleiben die Spanten als Säulen stehen
export const RIPPEN = Array.from({ length: 24 }, (_, k) => k * 15 + 7.5);
export const radiusBei = y => { let r = 0; for (let i = 1; i < PROFIL.length - 1; i++) { const [r0, y0] = PROFIL[i], [r1, y1] = PROFIL[i + 1]; if (y <= y0 && y >= y1) r = Math.max(r, y0 === y1 ? r0 : r0 + (r1 - r0) * (y0 - y) / (y0 - y1)); } return r; };
// Kasten [x0, y0, z0, x1, y1, z1] ganz im Turm?
export const imTurm = b => { const e = Math.hypot(Math.max(Math.abs(b[0]), Math.abs(b[3])), Math.max(Math.abs(b[2]), Math.abs(b[5]))); if (b[4] > 14.4 || b[1] < -46) return false; const n = Math.max(1, Math.ceil((b[4] - b[1]) / 0.8)); for (let i = 0; i <= n; i++) if (e > radiusBei(b[1] + (b[4] - b[1]) * i / n) - 0.3) return false; return true; };

class Turm extends Flaechen {
    // Platte auf einem Profilstück: Winkel w0..w1, Lage t0..t1 (0..1) zwischen A und B, Unterseite h0, Oberseite h1 über der Schale
    platte(A, B, w0, w1, t0, t1, h0, h1, f = 0.09) {
        const L = Math.hypot(B[0] - A[0], B[1] - A[1]), nr = (A[1] - B[1]) / L, ny = (B[0] - A[0]) / L, rm = Math.max(4, A[0] + (B[0] - A[0]) * (t0 + t1) / 2); f = Math.min(f, (t1 - t0) * L / 4, (w1 - w0) * D * rm / 4); const ft = f / L, fw = f / rm / D, n = Math.max(1, Math.ceil((w1 - w0) / 3));
        const P = (w, t, h) => { const r = A[0] + (B[0] - A[0]) * t + nr * h, y = A[1] + (B[1] - A[1]) * t + ny * h; return V(r * Math.cos(w * D), y, r * Math.sin(w * D)); }, N = w => V(nr * Math.cos(w * D), ny, nr * Math.sin(w * D)), T = w => V(-Math.sin(w * D), 0, Math.cos(w * D)), S = w => V((B[0] - A[0]) / L * Math.cos(w * D), (B[1] - A[1]) / L, (B[0] - A[0]) / L * Math.sin(w * D));
        const W = i => w0 + (w1 - w0) * i / n, I = i => Math.min(w1 - fw, Math.max(w0 + fw, W(i)));
        for (let i = 0; i < n; i++) { const a = W(i), b = W(i + 1), ai = I(i), bi = I(i + 1), na = N(a), nb = N(b); this.vier(P(ai, t0 + ft, h1), P(bi, t0 + ft, h1), P(bi, t1 - ft, h1), P(ai, t1 - ft, h1), na, nb, nb, na);
            this.vier(P(a, t0, h0), P(b, t0, h0), P(bi, t0 + ft, h1), P(ai, t0 + ft, h1), S(a).negate()); this.vier(P(a, t1, h0), P(b, t1, h0), P(bi, t1 - ft, h1), P(ai, t1 - ft, h1), S(a)); }
        this.vier(P(w0, t0, h0), P(w0, t1, h0), P(w0 + fw, t1 - ft, h1), P(w0 + fw, t0 + ft, h1), T(w0).negate()); this.vier(P(w1, t0, h0), P(w1, t1, h0), P(w1 - fw, t1 - ft, h1), P(w1 - fw, t0 + ft, h1), T(w1));
    }
}
const punkt = (A, B, w, t, h = 0) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), r = A[0] + (B[0] - A[0]) * t + (A[1] - B[1]) / L * h, y = A[1] + (B[1] - A[1]) * t + (B[0] - A[0]) / L * h; return V(r * Math.cos(w * D), y, r * Math.sin(w * D)); };
export { punkt as turmPunkt };

// put wie in station.js; offen(p) = true, wo ein Raum, ein Fenster oder ein Tunnel durch die Hülle geht; ruhig = Felder [Abschnitt, w0, w1, t0, t1] ohne Schmuck (Schriftzug)
export function turmHaut(put, offen, rnd, ruhig = []) {
    const F = {}, f = k => F[k] || (F[k] = new Turm()), rohr = [];
    const lage = (A, B, w0, w1, t0, t1) => { let auf = 0, da = 0; const n = Math.max(2, Math.ceil((w1 - w0) * D * Math.max(A[0], B[0]) / 1.2)), m = Math.max(2, Math.ceil((t1 - t0) * Math.hypot(B[0] - A[0], B[1] - A[1]) / 1.2)); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) offen(punkt(A, B, w0 + (w1 - w0) * i / n, t0 + (t1 - t0) * j / m)) ? auf++ : da++; return auf ? (da ? 1 : 2) : 0; };
    const setze = (k, A, B, w0, w1, t0, t1, h, tiefe = 3, h0 = -0.05, fa) => { const z = lage(A, B, w0, w1, t0, t1); if (z === 2) return false; if (!z) { f(k).platte(A, B, w0, w1, t0, t1, h0, h, fa); return true; }
        if (!tiefe) return false; const wm = (w0 + w1) / 2, tm = (t0 + t1) / 2; for (const [p, q, a, b] of [[w0, wm, t0, tm], [wm, w1, t0, tm], [w0, wm, tm, t1], [wm, w1, tm, t1]]) setze(k, A, B, p, q, a, b, h, tiefe - 1, h0, fa); return false; };
    const inRuhe = (i, w, t) => ruhig.some(q => q[0] === i && w > q[1] && w < q[2] && t > q[3] && t < q[4]);
    for (let i = 0; i < PROFIL.length - 1; i++) { const A = PROFIL[i], B = PROFIL[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), wand = Math.abs(A[0] - B[0]) < 0.1, R = Math.max(A[0], B[0]);
        // Grundschale (dunkel), innen schwarz
        for (let w = 0; w < 360; w += 3) { const m = Math.max(1, Math.round(L / 1.6)); for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m; if (offen(punkt(A, B, w + 1.5, (t0 + t1) / 2)) || (offen(punkt(A, B, w, t0)) || offen(punkt(A, B, w + 3, t1)))) continue;
            const q = [punkt(A, B, w, t0), punkt(A, B, w + 3, t0), punkt(A, B, w + 3, t1), punkt(A, B, w, t1)], n = punkt(A, B, w + 1.5, 0.5, 1).sub(punkt(A, B, w + 1.5, 0.5)); f('rumpfZ').vier(...q, n); f('zylInnen').vier(...q, n.clone().negate()); } }
        // Spanten
        const sp = wand ? 0.95 : 0.7, dw = 0.85 / R / D; for (const w of RIPPEN) { if (i === 0 && Math.round((w - 7.5) / 15) % 2) continue; if (inRuhe(i, w, 0.5)) continue; const m = Math.max(1, Math.round(L / 2.4)); for (let j = 0; j < m; j++) if (setze('spant', A, B, w - dw, w + dw, j / m, (j + 1) / m, sp, 0) && wand && j % 2 === 0) { const c = (j + 0.5) / m; f('anthrazit').platte(A, B, w - dw * 0.6, w + dw * 0.6, c - 0.55 / L, c + 0.55 / L, sp - 0.05, sp + 0.16, 0.03); f(j % 4 ? 'bernstein' : 'weisslicht').platte(A, B, w - dw * 0.4, w + dw * 0.4, c - 0.1, c + 0.1, sp, sp + 0.2, 0.02); } }
        // Gurte an den Kanten, darunter Lichtlinie
        for (let w = 0; w < 360; w += 3) { if (wand) { for (const [a, b, h, k] of [[0, 0.55 / L, 0.75, 'spant'], [1 - 0.55 / L, 1, 0.75, 'spant'], [0.75 / L, 0.92 / L, 0.3, 'padRing']]) if (!inRuhe(i, w + 1.5, (a + b) / 2)) setze(k, A, B, w, w + 3, a, b, h, 0, -0.05, 0.03); } }
        if (i === DECK_WAND.betrieb) { betrieb(A, B, L); continue; }
        // Platten zwischen den Spanten
        for (let s = 0; s < 24; s++) { const w0 = RIPPEN[s] + dw * 1.25, w1 = RIPPEN[s] + 15 - dw * 1.25, tr = wand ? [1.05 / L, 1 - 0.7 / L] : [0.02, 0.98], reihen = i === DECK_WAND.wohn ? 1 : Math.max(1, Math.round((tr[1] - tr[0]) * L / (wand ? 2.9 : 3.6)));
            if (i === DECK_WAND.wohn) { wohnband(A, B, L, w0, w1); continue; }
            for (let r = 0; r < reihen; r++) { const t0 = tr[0] + (tr[1] - tr[0]) * r / reihen, t1 = tr[0] + (tr[1] - tr[0]) * (r + 1) / reihen, g = 0.06 / L; let w = w0; const gw = 0.07 / R / D;
                while (w < w1 - 0.1) { let b = [3, 4.4, 5.8, 8][Math.floor(rnd() * 4)] / R / D; if (w1 - w - b < 2.4 / R / D) b = w1 - w; const a0 = w, a1 = w + b, t = rnd(), l = rnd(), l2 = rnd(), still = inRuhe(i, (a0 + a1) / 2, (t0 + t1) / 2); w = a1; const dunkel = i === 3 || i === 5 || i === 7 || i >= 9;
                    const k = still ? 'hautHell' : t < (dunkel ? 0.35 : 0.76) ? 'hautHell' : t < 0.965 ? 'hautMittel' : 'signal', h = still ? PLATTE : PLATTE - ((r + s) % 2 ? 0.1 : 0); if (!setze(k, A, B, a0 + gw, a1 - gw, t0 + g, t1 - g, h) || still) continue; const tm = (t0 + t1) / 2, wm = (a0 + a1) / 2, u = m => m / R / D, v = m => m / L, d = (k2, wa, wb, ta, tb, hh = 0.09) => f(k2).platte(A, B, wa, wb, ta, tb, h - 0.05, h + hh, 0.03);
                    if (l < 0.22) d('anthrazit', wm - u(0.6), wm + u(0.6), tm - v(0.55), tm + v(0.55)); else if (l < 0.4 && a1 - a0 > u(4)) for (let q = 0; q < 4; q++) d('anthrazit', wm - u(1.3), wm + u(1.3), tm - v(0.9) + v(q * 0.48), tm - v(0.72) + v(q * 0.48));
                    else if (l < 0.52) d('signal', a0 + u(0.4), a1 - u(0.4), t0 + v(0.3), t0 + v(0.5), 0.04); else if (l < 0.6 && wand) d('hautMittel', wm - u(1), wm + u(1), tm - v(0.7), tm + v(0.7), 0.5);
                    if (wand && l2 < 0.42 && l >= 0.6) for (let q = a0 + u(0.7); q < a1 - u(1); q += u(1.05)) if (rnd() < 0.8) d('fensterZ', q, q + u(0.5), tm - v(0.35), tm + v(0.35), 0.05); } } } }
    // Wohndeck: umlaufende Kabinenfenster in zwei Reihen, warm erleuchtet
    function wohnband(A, B, L, w0, w1) { const R = A[0], u = m => m / R / D, v = m => m / L; setze('hautMittel', A, B, w0, w1, v(1.05), v(1.5), 0.42); setze('hautHell', A, B, w0, w1, v(3.0), v(3.55), 0.5); setze('hautMittel', A, B, w0, w1, v(5.05), v(5.5), 0.42); const n = 5, b = (w1 - w0) / n;
        for (const [ta, tb] of [[1.55, 2.95], [3.6, 5.0]]) for (let i = 0; i < n; i++) { const a = w0 + i * b; setze('spant', A, B, a, a + u(0.28), v(ta), v(tb), 0.4, 0); setze(rnd() < 0.72 ? 'fensterZ' : 'glas', A, B, a + u(0.36), a + b - u(0.08), v(ta + 0.08), v(tb - 0.08), 0.1, 1, -0.05, 0.03); } }
    // Betriebsdeck: dunkles Technikband mit Rohren, Tanks und Klappen, davor läuft das Sortierrad
    function betrieb(A, B, L) { const R = A[0], u = m => m / R / D, v = m => m / L;
        for (const [t, r, h, k] of [[1.35, 0.3, 0.5, 'metall'], [2.0, 0.17, 0.4, 'signal'], [8.0, 0.28, 0.45, 'metall'], [8.6, 0.2, 0.4, 'metall']]) for (let w = 0; w < 360; w += 3) { if (lage(A, B, w, w + 3, v(t - 0.3), v(t + 0.3))) continue; const p = punkt(A, B, w + 1.5, v(t), h); rohr.push([k, p, w + 1.5, r, 3 * D * (R + h) * 1.02]); }
        for (let s = 0; s < 24; s++) { const w0 = RIPPEN[s] + u(1.1), w1 = RIPPEN[s] + 15 - u(1.1), wm = (w0 + w1) / 2; setze('hautMittel', A, B, w0, w1, v(2.5), v(3.1), 0.35); setze('hautMittel', A, B, w0, w1, v(6.9), v(7.5), 0.35);
            for (let q = 0; q < 6; q++) setze('anthrazit', A, B, w0 + (w1 - w0) * q / 6 + u(0.1), w0 + (w1 - w0) * (q + 1) / 6 - u(0.1), v(3.3), v(6.7), 0.18, 0); setze('bernstein', A, B, w0 + u(0.5), w1 - u(0.5), v(7.62), v(7.72), 0.12, 0, -0.05, 0.01); } }
    for (const [k, p, w, r, l] of rohr) put(k, new THREE.CylinderGeometry(r, r, l, 8, 1, true).rotateX(Math.PI / 2).rotateY(-w * D).translate(p.x, p.y, p.z));
    for (const [k, q] of Object.entries(F)) if (q.p.length) put(k, q.geo());
    return lage;
}

// Glasfronten des Luxx-Decks: Boden und Decke des Vorbaus, Säulen (Spanten) davor, Lichtlinien
export function luxxFront(put) {
    const F = {}, f = k => F[k] || (F[k] = new Turm()), [y0, y1] = FENSTERFRONT.y, R = 49.6;
    for (const [mitte, tief] of [[90, FENSTERFRONT.z], [0, FENSTERFRONT.x]]) { const halb = Math.acos(tief / R) / D, n = 24, inn = w => { const c = Math.cos((w - mitte) * D); return tief / c; };
        for (let i = 0; i < n; i++) { const a = mitte - halb + 2 * halb * i / n, b = a + 2 * halb / n, P = (w, r, y) => V(r * Math.cos(w * D), y, r * Math.sin(w * D));
            for (const [y, ny, k] of [[y0, 1, 'hautMittel'], [y1, -1, 'spant']]) f(k).vier(P(a, inn(a), y), P(b, inn(b), y), P(b, R + 0.5, y), P(a, R + 0.5, y), V(0, ny, 0));
            f('padRing').platte([R + 0.4, y0], [R + 0.4, y0 - 0.3], a, b, 0, 1, 0, 0.3, 0.02); f('weisslicht').vier(P(a, R - 1.2, y1 - 0.02), P(b, R - 1.2, y1 - 0.02), P(b, R - 0.9, y1 - 0.02), P(a, R - 0.9, y1 - 0.02), V(0, -1, 0)); }
        for (const w of RIPPEN) { let d = Math.abs(((w - mitte + 540) % 360) - 180); if (d > halb - 1.5) continue; const dw = 0.75 / R / D; f('spant').platte([R + 0.35, y1 + 0.3], [R + 0.35, y0 - 0.2], w - dw, w + dw, 0, 1, -1.3, 0.6, 0.15); f('bernstein').platte([R + 0.35, y1], [R + 0.35, y0], w - dw * 0.18, w + dw * 0.18, 0.1, 0.32, 0.55, 0.68, 0.02); } }
    for (const [k, q] of Object.entries(F)) put(k, q.geo());
}

// dunkles Band vor den Spanten, darauf steht der Schriftzug; oben und unten eine Lichtlinie
export const BAND = 1.25;
export function schriftband(put, [w0, w1], [y0, y1]) {
    const A = [50, y0], B = [50, y1], band = new Turm(), linie = new Turm(), ende = new Turm();
    band.platte(A, B, w0 - 1.5, w1 + 1.5, 0, 1, 0, BAND, 0.2); for (const t of [0.03, 0.955]) linie.platte(A, B, w0, w1, t, t + 0.015, BAND - 0.02, BAND + 0.06, 0.01);
    for (const w of [w0 - 0.9, w1 + 0.3]) ende.platte(A, B, w, w + 0.6, 0.12, 0.88, BAND - 0.02, BAND + 0.08, 0.02);
    put('spant', band.geo()); put('padRing', linie.geo()); put('signal', ende.geo());
}

// Strahlungsschild: bleigraue Platten mit gelben Rändern rund um das Wohndeck (unter und über dem Fensterband) und am Fuß des Luxx-Decks, je Stufe ein Kranz
export const SCHILD_KRANZ = [5, 3, 9];
export function schildRing(stufen) {
    const F = { platte: new Turm(), rand: new Turm() }; let n = 0;
    for (const i of SCHILD_KRANZ.slice(0, stufen)) for (let s = 0; s < 24; s++) { const A = PROFIL[i], B = PROFIL[i + 1], w0 = RIPPEN[s] + 1.5, w1 = RIPPEN[s] + 13.5, wm = (w0 + w1) / 2; for (const [a, b] of [[w0, wm - 0.25], [wm + 0.25, w1]]) { F.platte.platte(A, B, a, b, 0.1, 0.9, 0.35, 0.8, 0.12); for (const t of [0.1, 0.82]) F.rand.platte(A, B, a + 0.15, b - 0.15, t, t + 0.08, 0.75, 0.88, 0.03); n++; } }
    return { n, platten: F.platte.geo(), rand: F.rand.geo() };
}

// Sortierrad (Erkennungszeichen): läuft jetzt waagerecht um das Betriebsdeck, 24 Fächer in Orange und Grau; dreht sich langsam um die Hochachse
export function sortierring(M) {
    const F = {}, f = k => F[k] || (F[k] = new Turm()), R = 45.75, A = [R, -14.55], B = [R, -18.75], L = 4.2;
    for (let k = 0; k < 24; k++) { const w = k * 15; f('spant').platte(A, B, w, w + 15, 0, 0.1, -0.7, 0.5); f('spant').platte(A, B, w, w + 15, 0.9, 1, -0.7, 0.5); f('padRing').platte(A, B, w, w + 15, 0.035, 0.06, 0.45, 0.56, 0.01); f('padRing').platte(A, B, w, w + 15, 0.94, 0.965, 0.45, 0.56, 0.01);
        f('anthrazit').platte(A, B, w - 0.5, w + 0.5, 0.1, 0.9, -0.6, 0.42); f(k % 4 === 0 ? 'signal' : k % 2 ? 'hautHell' : 'hautMittel').platte(A, B, w + 1, w + 14, 0.15, 0.85, -0.5, 0.25); for (let q = 0; q < 3; q++) f('anthrazit').platte(A, B, w + 3, w + 12, 0.3 + q * 0.17, 0.37 + q * 0.17, 0.2, 0.3, 0.02); f('weisslicht').platte(A, B, w + 7.1, w + 7.9, 0.03, 0.07, 0.45, 0.6, 0.02); }
    const G = new THREE.Group(); G.name = 'sortierrad'; for (const [k, q] of Object.entries(F)) { const o = new THREE.Mesh(q.geo(), M[k]); o.castShadow = !['padRing', 'weisslicht'].includes(k); o.receiveShadow = true; G.add(o); } return G;
}

// Antrieb in der Achse: Gehäuse unter dem Turm, sechs Düsen im Kreis und eine große in der Mitte, Schub genau durch den Schwerpunkt
export function antrieb(put, glut) {
    const t = new Turm(), s = new Turm(), a = new Turm(), P = [[17, -48.2], [19.5, -50], [19.5, -56.5], [16.5, -59]]; for (let i = 0; i < 3; i++) for (let k = 0; k < 24; k++) (i === 1 ? (k % 6 === 0 ? s : t) : a).platte(P[i], P[i + 1], k * 15 + 0.25, k * 15 + 14.75, 0.01, 0.99, -0.3, i === 1 ? 0.35 : 0.1);
    put('hautHell', t.geo()); put('signal', s.geo()); put('spant', a.geo()); put('rumpfZ', new THREE.CircleGeometry(16.6, 48).rotateX(Math.PI / 2).translate(0, -58.9, 0)); put('padRing', new THREE.TorusGeometry(19.9, 0.12, 6, 96).rotateX(Math.PI / 2).translate(0, -50.4, 0));
    const duese = (x, z, r, l) => { const p = [[0.62, 0], [0.55, 0.12], [0.72, 0.35], [0.9, 0.65], [1, 1]].map(([a, b]) => new THREE.Vector2(a * r, -b * l)); const aus = new THREE.LatheGeometry(p.slice().reverse(), 36), inn = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q.x * 0.94, q.y)), 36); for (const g of [aus, inn]) put('anthrazit', g.translate(x, -58.6, z));
        put('metall', new THREE.TorusGeometry(r, 0.16, 8, 40).rotateX(Math.PI / 2).translate(x, -58.6 - l, z)); put('spant', new THREE.TorusGeometry(r * 0.76, 0.22, 8, 32).rotateX(Math.PI / 2).translate(x, -58.6 - l * 0.4, z)); glut(new THREE.CircleGeometry(r * 0.6, 32).rotateX(Math.PI / 2).translate(x, -58.6 - l * 0.12, z)); };
    duese(0, 0, 5, 8); for (let k = 0; k < 6; k++) duese(Math.cos(k * Math.PI / 3) * 11.2, Math.sin(k * Math.PI / 3) * 11.2, 3.3, 5.5);
}

// gemalte Scheinwerferkegel auf den Wänden (ein Körper, additiv), damit die Nachtseite nicht schwarz ist
export function lichtTurm(lage, dazu = []) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 16, 2, 64, 36, 84); v.addColorStop(0, 'rgb(255,238,212)'); v.addColorStop(0.35, 'rgb(112,98,78)'); v.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const L = [...dazu];
    for (const [i, n] of [[DECK_WAND.haupt, 12], [DECK_WAND.luxx, 12], [1, 12], [DECK_WAND.betrieb, 24]]) { const A = PROFIL[i], B = PROFIL[i + 1]; for (let k = 0; k < n; k++) { const wm = (k + 0.5) * 360 / n + (n === 24 ? 0 : 7.5), b = Math.min(150 / n, 14); if (lage(A, B, wm - b * 0.3, wm + b * 0.3, 0.1, 0.5) === 2) continue;
        const w = new THREE.PlaneGeometry(2 * b, 1, 9, 1).toNonIndexed(), p = w.attributes.position; let ok = true; for (let q = 0; q < p.count; q++) { const z = punkt(A, B, wm - p.getX(q), 0.5 - p.getY(q), PLATTE + 0.22); p.setXYZ(q, z.x, z.y, z.z); } if (ok) { w.computeVertexNormals(); L.push(w); } } }
    const o = new THREE.Mesh(mergeGeometries(L, false), new THREE.MeshBasicMaterial({ map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.22, side: THREE.DoubleSide })); o.name = 'lichtkegel'; o.renderOrder = 3; return o;
}
