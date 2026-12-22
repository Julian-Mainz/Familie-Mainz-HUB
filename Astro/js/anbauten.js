// Astro räumt auf – Außenhaut der Anbauten (Teil 5, T5-2): Schauraum, Lounges, Streben, Schleusen und alle Räume, die aus dem Hauptzylinder ragen.
// Gleiche Sprache wie der Zylinder (aussenhuelle.js): dunkle Grundschale (die Raumkästen aus station.js), darauf helle Platten mit Fugen, dunkle Kanten, Lichtlinien.
// Alle Teile sparen Nachbarkästen, Fenster und Türen aus. Maße in Metern, Außen-Koordinaten wie in station.js.
import * as THREE from '../three.module.min.js';
import { Flaechen } from './aussenhuelle.js';
import { HUELLE } from './daten/station.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SR = HUELLE.find(h => h.id === 'schauraum').box;
export const KENNUNG = [SR[0] + 51.92, SR[4], SR[5] - 19.5, SR[3] - 14.07, SR[4] + 2, SR[5] - 7.9];   // ruhiges dunkles Feld auf dem Dach des Schauraums für die „01“
export const TAFEL = 0.14, KANTE = 0.4, ATTIKA = 0.55;                      // Plattendicke, Überstand der Kanten, Höhe des Dachrands

// h: Raum aus HUELLE, waende: Wandstücke, fenster: Öffnungen, kaesten: alles, was frei bleiben muss (Nachbarräume), hilfe: { ohneLoecher, schnitt, imZylinder }
export function anbauHaut(put, h, { waende, fenster, kaesten, rnd, ohneLoecher, schnitt, imZylinder, licht }) {
    const F = {}, f = k => F[k] || (F[k] = new Flaechen()), [X0, Y0, Z0, X1, Y1, Z1] = h.box, stangen = [];
    const punkt = (ax, w, u, v) => ax === 'x' ? V(w, v, u) : ax === 'z' ? V(u, v, w) : V(u, w, v), dir = (ax, n) => ax === 'x' ? V(n, 0, 0) : ax === 'z' ? V(0, 0, n) : V(0, n, 0);
    const kasten = (ax, w0, w1, u0, u1, v0, v1) => { const a = punkt(ax, Math.min(w0, w1), u0, v0), b = punkt(ax, Math.max(w0, w1), u1, v1); return [a.x, a.y, a.z, b.x, b.y, b.z]; };
    // Platte mit Fase auf einer Ebene (ax, Richtung n, Lage w): u = waagerecht, v = hoch (bei Dächern x und z)
    const tafel = (k, ax, n, w, u0, u1, v0, v1, d = TAFEL, fa = 0.06) => { const F1 = f(k), e = Math.min(fa, (u1 - u0) / 4, (v1 - v0) / 4), o = w + n * d, u = w - n * 0.02, Q = (a, b, c) => punkt(ax, a, b, c), nu = Q(0, 1, 0), nv = Q(0, 0, 1);
        const A = [Q(o, u0 + e, v0 + e), Q(o, u1 - e, v0 + e), Q(o, u1 - e, v1 - e), Q(o, u0 + e, v1 - e)], B = [Q(u, u0, v0), Q(u, u1, v0), Q(u, u1, v1), Q(u, u0, v1)];
        F1.vier(...A, dir(ax, n)); [nv.clone().negate(), nu, nv, nu.clone().negate()].forEach((m, i) => F1.vier(B[i], B[(i + 1) % 4], A[(i + 1) % 4], A[i], m)); };
    // Balken aus sechs Flächen
    const balken = (k, b) => { const F1 = f(k), [a0, b0, c0, a1, b1, c1] = b; for (const [ax, u0, u1, v0, v1, w0, w1] of [['x', c0, c1, b0, b1, a0, a1], ['y', a0, a1, c0, c1, b0, b1], ['z', a0, a1, b0, b1, c0, c1]]) for (const [w, n] of [[w0, -1], [w1, 1]]) F1.vier(punkt(ax, w, u0, v0), punkt(ax, w, u1, v0), punkt(ax, w, u1, v1), punkt(ax, w, u0, v1), dir(ax, n)); };
    // Balken entlang einer Achse (0 = x, 2 = z), wo er in einen Nachbarn oder den Zylinder läuft, ausgespart
    const stab = (k, b, i, merk = false) => { const n = Math.max(1, Math.round((b[i + 3] - b[i]) / 0.5)), d = (b[i + 3] - b[i]) / n, teil = j => { const q = b.slice(); q[i] = b[i] + j * d; q[i + 3] = q[i] + d; return q; }; let an = -1;
        for (let j = 0; j <= n; j++) { const frei = j < n && !kaesten.some(q => schnitt(teil(j), q)) && !imZylinder(teil(j)); if (frei && an < 0) an = j; if (!frei && an >= 0) { const q = teil(an); q[i + 3] = b[i] + j * d; balken(k, q); if (merk) stangen.push(q); an = -1; } } };
    // Fläche in Platten teilen: Reihen und Spalten mit Fugen, löcher = [u0, u1, v0, v1]
    const feld = (ax, n, w, u0, u1, v0, v1, loecher, { breit = [2.6, 4.2, 5.6], hoch = 3, schmuck = true } = {}) => {
        const sp = kasten(ax, w + n * 0.01, w + n * (TAFEL + 0.05), u0, u1, v0, v1), raus = kaesten.map(b => schnitt(sp, b)).filter(Boolean).map(s => ax === 'x' ? [s[2], s[5], s[1], s[4]] : ax === 'z' ? [s[0], s[3], s[1], s[4]] : [s[0], s[3], s[2], s[5]]);
        const reihen = Math.max(1, Math.round((v1 - v0) / hoch)), dv = (v1 - v0) / reihen, alle = loecher.concat(raus);
        for (let r = 0; r < reihen; r++) { const b0 = v0 + r * dv, b1 = b0 + dv; let u = u0;
            while (u < u1 - 0.05) { let b = breit[Math.floor(rnd() * breit.length)]; if (u1 - u - b < breit[0] * 0.7) b = u1 - u; const a0 = u, a1 = u + b, t = rnd(), s = rnd(); u = a1;
                const k = t < (h.dunkel ? 0.4 : 0.8) ? 'hautHell' : t < (ax === 'y' ? 0.99 : 0.97) ? 'hautMittel' : 'signal', st = ohneLoecher(a0, a1, b0, b1, alle.filter(q => q[0] < a1 && q[1] > a0 && q[2] < b1 && q[3] > b0));
                for (const [p0, p1, q0, q1] of st) { if (p1 - p0 < 0.35 || q1 - q0 < 0.35 || imZylinder(kasten(ax, w, w + n * TAFEL, p0, p1, q0, q1))) continue; tafel(k, ax, n, w, p0 + 0.05, p1 - 0.05, q0 + 0.05, q1 - 0.05);
                    if (!schmuck || st.length > 1 || b < 2 || dv < 1.4) continue; const m = (p0 + p1) / 2, z = (q0 + q1) / 2, o = w + n * TAFEL;
                    if (s < 0.16) for (let i = 0; i < 4; i++) tafel('anthrazit', ax, n, o, m - b * 0.25, m + b * 0.25, z - 0.62 + i * 0.36, z - 0.46 + i * 0.36, 0.05, 0.02);   // Lüftungsschlitze
                    else if (s < 0.3) { tafel('anthrazit', ax, n, o, p0 + 0.5, p0 + 1.3, z - 0.4, z + 0.4, 0.05, 0.02); }                                                         // Luke
                    else if (s < 0.38) tafel('signal', ax, n, o, p0 + 0.3, p1 - 0.3, q0 + 0.35, q0 + 0.5, 0.03, 0.01);                                                                 // Farbstreifen
                    else if (s < 0.62 && ax !== 'y') for (let t = p0 + 0.6; t < p1 - 0.7; t += 0.75) if (rnd() < 0.8) tafel('fensterZ', ax, n, o, t, t + 0.4, z + 0.1, z + 0.55, 0.03, 0.01); } } } };
    const hoch = h.hoehe >= 8, strebe = h.art === 'strebe', ganz = st => st.y0 <= Y0 + 0.01 && st.y1 >= Y1 - 0.01;
    // ---- Wände ----
    for (const [ax, n, w, u0, u1, seite] of [['x', -1, X0, Z0, Z1, 'x0'], ['x', 1, X1, Z0, Z1, 'x1'], ['z', -1, Z0, X0, X1, 'z0'], ['z', 1, Z1, X0, X1, 'z1']]) { const meine = waende.filter(s => s.seite === seite); if (!meine.length) continue;
        const loecher = fenster.filter(q => q.seite === seite).map(q => [q.von - 0.45, q.bis + 0.45, q.unten - 0.6, q.oben + 0.6]);
        if (h.art === 'padschleuse' && seite === h.tuer) { const m = (u0 + u1) / 2; loecher.push([m - 2.1, m + 2.1, Y0, Y1]); }
        // was die Wand ausspart (Nachbarräume), bleibt auch ohne Platten
        for (const q of ohneLoecher(u0, u1, Y0, Y1, meine.map(s => [s.a0, s.a1, s.y0, s.y1]))) loecher.push(q);
        feld(ax, n, w, u0 + (strebe ? 0 : 0.6), u1 - (strebe ? 0 : 0.6), Y0 + 0.95, Y1 - 0.5, loecher);
        // Rippen an hohen Wänden, mit Licht im Fuß
        if (hoch) for (const st of meine.filter(s => ganz(s) && s.a1 - s.a0 > 6)) for (let t = st.a0 + 3.5; t < st.a1 - 2.5; t += 8) { const b = kasten(ax, w, w + n * 0.45, t - 0.4, t + 0.4, Y0 + 0.4, Y1 - 0.5); if (kaesten.some(q => schnitt(b, q)) || imZylinder(b)) continue; balken('spant', b); balken('bernstein', kasten(ax, w + n * 0.45, w + n * 0.5, t - 0.12, t + 0.12, Y0 + 1.4, Y0 + 2.6)); }
        // Dachrand und Lichtlinie darunter
        if (!strebe) { const i = ax === 'x' ? 2 : 0; stab('spant', kasten(ax, w - n * 0.8, w + n * KANTE, u0 - (i ? 0 : KANTE), u1 + (i ? 0 : KANTE), Y1 - 0.35, Y1 + ATTIKA), i, true); stab('padRing', kasten(ax, w + n * 0.18, w + n * 0.3, u0 + 0.8, u1 - 0.8, Y1 - 0.47, Y1 - 0.36), i); } }
    // ---- Scheinwerfer am Dachrand: gemalte Lichtflecken auf geschlossenen Wänden (für die Nachtseite) ----
    for (const st of waende.filter(s => ganz(s) && s.a1 - s.a0 > 5)) { const n = Math.max(1, Math.round((st.a1 - st.a0) / 10)), d = (st.a1 - st.a0) / n, b = Math.min(d, 9), t = Math.min(Y1 - Y0 - 0.6, 9);
        for (let i = 0; i < n; i++) { const m = st.a0 + (i + 0.5) * d, w = st.aussen + st.n * (TAFEL + 0.1), q = kasten(st.ax, st.aussen + st.n * 0.02, w, m - b / 2, m + b / 2, Y1 - 0.5 - t, Y1 - 0.5); if (kaesten.some(k => schnitt(q, k)) || imZylinder(q) || fenster.some(f => f.seite === st.seite && f.von < m + b / 2 && f.bis > m - b / 2)) continue;
            const p = new THREE.PlaneGeometry(b, t).toNonIndexed(), P = p.attributes.position; for (let k = 0; k < P.count; k++) { const v = punkt(st.ax, w, m + P.getX(k), Y1 - 0.5 - t / 2 + P.getY(k)); P.setXYZ(k, v.x, v.y, v.z); } licht.push(p);
            balken('weisslicht', kasten(st.ax, st.aussen + st.n * KANTE, st.aussen + st.n * (KANTE + 0.06), m - 0.5, m + 0.5, Y1 - 0.2, Y1 - 0.05)); } }
    // ---- Eckpfosten ----
    if (!strebe) for (const [x, sx] of [[X0, 1], [X1, -1]]) for (const [z, sz] of [[Z0, 1], [Z1, -1]]) { const b = [Math.min(x - sx * 0.3, x + sx * 0.55), Y0 - 0.05, Math.min(z - sz * 0.3, z + sz * 0.55), Math.max(x - sx * 0.3, x + sx * 0.55), Y1 - 0.35, Math.max(z - sz * 0.3, z + sz * 0.55)]; if (kaesten.some(q => schnitt(b, q)) || imZylinder(b)) continue; balken('spant', b); }
    // ---- Dach und Boden ----
    const rand = strebe ? 0.1 : 0.95, W = X1 - X0, T = Z1 - Z0, lang = W >= T, L0 = (lang ? X0 : Z0) + rand, L1 = (lang ? X1 : Z1) - rand, Q0 = (lang ? Z0 : X0) + rand, Q1 = (lang ? Z1 : X1) - rand, gross = Math.min(W, T) > 16;
    if (h.art !== 'lounge') { const n = strebe ? 1 : Math.max(1, Math.round((L1 - L0) / 13)), d = (L1 - L0) / n, bahnen = gross ? [[Q0, Q0 + (Q1 - Q0) * 0.32], [Q0 + (Q1 - Q0) * 0.32 + 2.2, Q1]] : [[Q0, Q1]];
        for (let i = 0; i < n; i++) for (const [q0, q1] of bahnen) { const l0 = L0 + i * d + (i ? 0.5 : 0), l1 = L0 + (i + 1) * d - (i < n - 1 ? 0.5 : 0); const aus = h.id === 'schauraum' ? [[KENNUNG[0], KENNUNG[3], KENNUNG[2], KENNUNG[5]]] : []; if (lang) feld('y', 1, Y1, l0, l1, q0, q1, aus, { breit: [3, 4.4, 6], hoch: 3.6 }); else feld('y', 1, Y1, q0, q1, l0, l1, aus, { breit: [3, 4.4, 6], hoch: 3.6 }); }
        for (let i = 1; i < n; i++) { const l = L0 + i * d; stab('spant', lang ? [l - 0.4, Y1, Q0, l + 0.4, Y1 + 0.32, Q1] : [Q0, Y1, l - 0.4, Q1, Y1 + 0.32, l + 0.4], lang ? 2 : 0); }
        if (gross) { const g = Q0 + (Q1 - Q0) * 0.32, zeile = (k, a, b, y0, y1) => stab(k, lang ? [L0, Y1 + y0, g + a, L1, Y1 + y1, g + b] : [g + a, Y1 + y0, L0, g + b, Y1 + y1, L1], lang ? 0 : 2);   // Leitungsgraben mit Lichtlinien
            zeile('metall', 0.45, 0.85, 0.02, 0.36); zeile('signal', 1.0, 1.2, 0.02, 0.2); zeile('metall', 1.35, 1.7, 0.02, 0.3); zeile('padRing', 0.12, 0.24, 0.02, 0.17); zeile('padRing', 1.96, 2.08, 0.02, 0.17); } }
    else { const r = 4.9, m = 1.3, q = [X0 + r, X1 - r, Z0 + r, Z1 - r];   // Lounge: Platten auf der Dachkanzel, Antennenkuppel und Kästen
        feld('y', 1, Y1 + 2.2, ...q, [], { breit: [2.4, 3.4, 4.2], hoch: 2.5 }); const mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2, y = Y1 + 2.2 + TAFEL;
        for (const [s, k, a, d] of [[-4.6, 'spant', m, 0.5], [-4.6, 'hautMittel', m * 0.7, 0.75], [4.6, 'spant', m, 0.35], [4.6, 'bernstein', 0.25, 0.45]]) balken(k, lang ? [mx + s - a, y, mz - a, mx + s + a, y + d, mz + a] : [mx - a, y, mz + s - a, mx + a, y + d, mz + s + a]); }
    if (h.y0 < 0.1 || !hoch) feld('y', -1, Y0, X0 + 0.3, X1 - 0.3, Z0 + 0.3, Z1 - 0.3, [], { breit: [4.4, 6, 8], hoch: 5, schmuck: false }); else feld('y', -1, Y0, X0 + 0.3, X1 - 0.3, Z0 + 0.3, Z1 - 0.3, [], { breit: [4, 6], hoch: 4, schmuck: false });
    // ---- Schauraum: große Kennung „01“ auf dem Dach (aus flachen Balken) ----
    if (h.id === 'schauraum') { const [x0, , z0, x1, , z1] = KENNUNG; tafel('spant', 'y', 1, Y1, x0 + 0.05, x1 - 0.05, z0 + 0.05, z1 - 0.05, TAFEL); const s = (x1 - x0 - 2) / 8.4, xm = x0 + 1, zm = (z0 + z1) / 2 + 3.5 * s, st = (a0, a1, b0, b1) => tafel('signal', 'y', 1, Y1 + TAFEL, xm + a0 * s, xm + a1 * s, zm - b1 * s, zm - b0 * s, 0.08, 0.02);   // von Norden lesbar
        for (const q of [[0, 1, 0, 7], [3.2, 4.2, 0, 7], [1, 3.2, 0, 1], [1, 3.2, 6, 7], [6.4, 7.4, 0, 7], [5.4, 6.4, 5, 6], [5.4, 8.4, 0, 1]]) st(...q); }
    for (const [k, q] of Object.entries(F)) if (q.p.length) put(k, q.geo());
    return stangen;                                                          // Dachränder für die Kollision
}
