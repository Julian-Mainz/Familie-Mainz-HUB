// Astro räumt auf – misst Laufkarten aus der sichtbaren Geometrie (läuft im Browser, gestartet von werkstatt/laufkarten.cjs und tests/tlaufkarten.cjs).
// Alles zwischen Knie und Scheitel eines Körpers zählt als Hindernis, flache Kanten bis 22 cm nicht. Niedriges (bis 45 cm) sperrt nur, wenn es nicht am Rand des Decks liegt:
// über die Randleisten muss Astro ins All schweben können.
import * as THREE from '../three.module.min.js';
import { ZELLE, packen } from '../js/kern/laufkarte.js';

export const RADIUS = 0.32, TIEF = 0.22, KNIE = 0.45, SCHEITEL = 1.85;
const kappen = (P, y, oben) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ia = oben ? a[1] <= y : a[1] >= y, ib = oben ? b[1] <= y : b[1] >= y; if (ia) o.push(a); if (ia !== ib) { const t = (y - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]); } } return o; };
const luftig = m => !m || m.visible === false || m.blending === THREE.AdditiveBlending || (m.transparent && m.opacity < 0.2);

// Zellen, in denen zwischen y0 und y1 etwas steht. wurzeln = [{ o: Object3D, m: Matrix Welt → Karte }], ohne(o) = Teil auslassen
export function treffer(R, wurzeln, y0, y1, ohne = () => false) {
    const { w, h } = R, G = new Uint8Array(w * h), wer = new Uint16Array(w * h), namen = [''], v = [0, 1, 2].map(() => new THREE.Vector3()), M = new THREE.Matrix4(), I = new THREE.Matrix4(), B = new THREE.Box3();
    const an = (x, z, n) => { const i = Math.floor((x - R.x0) / ZELLE), j = Math.floor((z - R.z0) / ZELLE); if (i >= 0 && j >= 0 && i < w && j < h) { G[j * w + i] = 1; wer[j * w + i] = n; } };
    const fuellen = (P, n) => {
        for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], q = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / (ZELLE * 0.5))); for (let i = 0; i <= q; i++) an(a[0] + (b[0] - a[0]) * i / q, a[2] + (b[2] - a[2]) * i / q, n); }
        let F = 0; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; F += a[0] * b[2] - b[0] * a[2]; } if (Math.abs(F) < ZELLE * ZELLE) return; const s = Math.sign(F), X = P.map(p => p[0]), Z = P.map(p => p[2]);
        for (let j = Math.max(0, Math.floor((Math.min(...Z) - R.z0) / ZELLE)); j <= Math.min(h - 1, Math.floor((Math.max(...Z) - R.z0) / ZELLE)); j++) for (let i = Math.max(0, Math.floor((Math.min(...X) - R.x0) / ZELLE)); i <= Math.min(w - 1, Math.floor((Math.max(...X) - R.x0) / ZELLE)); i++) {
            const x = R.x0 + (i + 0.5) * ZELLE, z = R.z0 + (j + 0.5) * ZELLE; let drin = true; for (let k = 0; k < P.length && drin; k++) { const a = P[k], b = P[(k + 1) % P.length]; if (s * ((b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0])) < 0) drin = false; } if (drin) { G[j * w + i] = 1; wer[j * w + i] = n; } } };
    const netz = (q, m) => {
        const g = q.geometry, A = g && g.attributes.position; if (!A || (Array.isArray(q.material) ? q.material.every(luftig) : luftig(q.material))) return; const X = g.index, z = X ? X.count : A.count; if (!g.boundingBox) g.computeBoundingBox();
        let n = 0; { const a = []; for (let o = q; o && a.length < 4; o = o.parent) if (o.name) a.push(o.name); namen.push(a.join('<') + '|' + (q.material.name || '')); n = namen.length - 1; }
        for (let k = 0; k < (q.isInstancedMesh ? q.count : 1); k++) {
            M.multiplyMatrices(m, q.matrixWorld); if (q.isInstancedMesh) { q.getMatrixAt(k, I); M.multiply(I); } B.copy(g.boundingBox).applyMatrix4(M); if (B.max.y < y0 || B.min.y > y1 || B.max.x < R.x0 || B.min.x > R.x0 + w * ZELLE || B.max.z < R.z0 || B.min.z > R.z0 + h * ZELLE) continue;
            for (let i = 0; i < z; i += 3) { for (let c = 0; c < 3; c++) v[c].fromBufferAttribute(A, X ? X.getX(i + c) : i + c).applyMatrix4(M); const lo = Math.min(v[0].y, v[1].y, v[2].y), hi = Math.max(v[0].y, v[1].y, v[2].y); if (hi < y0 || lo > y1) continue;
                let P = v.map(p => [p.x, p.y, p.z]); if (lo < y0) P = kappen(P, y0, false); if (hi > y1 && P.length) P = kappen(P, y1, true); if (P.length > 1) fuellen(P, n); } } };
    for (const { o, m } of wurzeln) { o.updateMatrixWorld(true); const geh = (q, fest) => { if ((!fest && !q.visible) || ohne(q) || q.isSprite || q.isPoints || q.isLine) return; if (q.isLOD) { if (q.levels.length) geh(q.levels[0].object, true); return; } if (q.isMesh) netz(q, m); for (const c of q.children) geh(c); }; geh(o); }
    return { G, wer, namen };
}
export const weiten = (G, w, h, r) => { const o = new Uint8Array(w * h), n = Math.ceil(r / ZELLE), S = []; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (Math.hypot(a, b) * ZELLE <= r) S.push([a, b]); for (let c = 0; c < w * h; c++) { if (!G[c]) continue; const i = c % w, j = (c / w) | 0; for (const [a, b] of S) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < w && y < h) o[y * w + x] = 1; } } return o; };
export function fluten(frei, w, h, start) { const da = new Uint8Array(w * h), S = [...start]; while (S.length) { const c = S.pop(); if (c < 0 || c >= w * h || da[c] || !frei[c]) continue; da[c] = 1; const i = c % w; if (i) S.push(c - 1); if (i < w - 1) S.push(c + 1); S.push(c - w, c + w); } return da; }
export const rahmen = (x0, z0, x1, z1) => ({ x0, z0, w: Math.ceil((x1 - x0) / ZELLE), h: Math.ceil((z1 - z0) / ZELLE) });

// boden(x, z) = gibt es dort ein Deck (Höhe 0), figuren = [[x, z, Radius]], um die man herumgeht, start = [[x, z]] sicher begehbare Punkte
export function vermessen(R, { wurzeln, ohne, boden = () => true, figuren = [], start }) {
    const { w, h } = R, N = w * h, hoch = treffer(R, wurzeln, KNIE, SCHEITEL, ohne).G, tief = treffer(R, wurzeln, TIEF, KNIE, ohne).G, deck = new Uint8Array(N), leer = new Uint8Array(N);
    for (let c = 0; c < N; c++) { deck[c] = boden(R.x0 + (c % w + 0.5) * ZELLE, R.z0 + (((c / w) | 0) + 0.5) * ZELLE) ? 1 : 0; leer[c] = 1 - deck[c]; }
    for (const [fx, fz, r] of figuren) for (let c = 0; c < N; c++) if (Math.hypot(R.x0 + (c % w + 0.5) * ZELLE - fx, R.z0 + (((c / w) | 0) + 0.5) * ZELLE - fz) < r) hoch[c] = 1;
    const rand = weiten(leer, w, h, 0.9); for (let c = 0; c < N; c++) if (tief[c] && !rand[c]) hoch[c] = 1;
    const nah = weiten(hoch, w, h, RADIUS), frei = new Uint8Array(N); for (let c = 0; c < N; c++) frei[c] = deck[c] && !nah[c] ? 1 : 0;
    const zelle = (x, z) => Math.floor((z - R.z0) / ZELLE) * w + Math.floor((x - R.x0) / ZELLE), da = fluten(frei, w, h, start.map(p => zelle(...p)));
    // Decksteile, die man nur aus dem All erreicht (Rand offen, mehr als 4 m²), bleiben frei; eingeschlossene Hohlräume sind zu
    const amRand = weiten(leer, w, h, 0.15), gesehen = da.slice(); for (let c = 0; c < N; c++) { if (!frei[c] || gesehen[c] || !amRand[c]) continue; const t = fluten(frei, w, h, [c]); let n = 0; for (let i = 0; i < N; i++) if (t[i]) { n++; gesehen[i] = 1; } if (n > 400) for (let i = 0; i < N; i++) if (t[i]) da[i] = 1; }
    const zu = new Uint8Array(N); for (let c = 0; c < N; c++) zu[c] = nah[c] || (deck[c] && !da[c]) ? 1 : 0; return zu;
}
export const karte = (R, zu) => ({ x0: +R.x0.toFixed(2), z0: +R.z0.toFixed(2), w: R.w, h: R.h, d: packen(zu, R.w, R.h) });

// ---------- Alle Karten des Spiels ----------
const E = new THREE.Matrix4();
// Schiff wie abgestellt: Luke zu, Rampe eingefahren, im Rahmen von buildShip (Bug und Lage wie in js/ort.js)
export async function schiffKarte(id, hoehe = 0.05) {
    const { buildShip } = await import('../js/ships.js'), g = new THREE.Group(), m = buildShip(id); m.position.y = hoehe; g.add(m); for (let i = 0; i < 400 && m.userData.quelle !== 'glb'; i++) await new Promise(r => setTimeout(r, 100));
    if (m.userData.quelle !== 'glb') throw new Error('Modell fehlt: ' + id); const ohne = o => /^(RAMPE|KAMMER)$/.test(o.name), B = new THREE.Box3().setFromObject(m), R = rahmen(Math.floor(B.min.x) - 1, Math.floor(B.min.z) - 1, Math.ceil(B.max.x) + 1, Math.ceil(B.max.z) + 1);
    return karte(R, vermessen(R, { wurzeln: [{ o: g, m: E }], ohne, start: [[R.x0 + 0.3, R.z0 + 0.3]] }));
}
// Station ohne Schiffe und ohne alles, was sich bewegt (Lehrlinge und Kranlasten: js/werftleben.js)
export function ortTeile(W) { const weg = new Set([W.biber, W.amboss, W.groschen]); for (const s of Object.values(W.schiffe)) weg.add(s.g); if (W.belegschaft) weg.add(W.belegschaft.group); return o => weg.has(o); }
export function ortWurzel(W) { W.nahTeile.visible = true; W.group.updateMatrixWorld(true); const m = new THREE.Matrix4().makeRotationY(-(W.drehung || 0)).multiply(new THREE.Matrix4().makeTranslation(-W.M.x, -W.M.y, -W.M.z)); return [{ o: W.group, m }]; }
// Umriss des Decks im Rahmen des Modells
export function ortRahmen(W) {
    const c = Math.cos(W.drehung || 0), s = Math.sin(W.drehung || 0), deck = (x, z) => W.deck(x * c + z * s, -x * s + z * c), B = [1e9, 1e9, -1e9, -1e9]; for (let x = -W.weite; x <= W.weite; x += 0.25) for (let z = -W.weite; z <= W.weite; z += 0.25) if (deck(x, z)) { B[0] = Math.min(B[0], x); B[1] = Math.min(B[1], z); B[2] = Math.max(B[2], x); B[3] = Math.max(B[3], z); }
    return { R: rahmen(Math.floor(B[0]) - 1, Math.floor(B[1]) - 1, Math.ceil(B[2]) + 1, Math.ceil(B[3]) + 1), deck };
}
export function ortKarte(W) { const { R, deck } = ortRahmen(W); return karte(R, vermessen(R, { wurzeln: ortWurzel(W), ohne: ortTeile(W), boden: deck, figuren: W.figuren, start: [W.imModell(...W.start)] })); }
// Karte nach Namen; lädt die Station vorher ganz (Astro muss dafür in ihrer Nähe sein)
export async function messen(G, name) {
    if (name.startsWith('schiff_')) return schiffKarte(name.slice(7)); const W = { werft: G.werft, raffinerie: G.raff, handel: G.markt }[name], da = () => name === 'werft' ? W.lod && W.halleModell && W.biber : name === 'handel' ? W.lod && W.halle && W.groschen : W.bereit && W.muster;
    if (!W.an) { W.betreten(...W.start); G.inside = true; } for (let i = 0; i < 600 && !da(); i++) { G.step(0.05); await new Promise(r => setTimeout(r, 100)); } if (!da()) throw new Error('Station lädt nicht: ' + name); if (name === 'raffinerie') for (let i = 0; i < 200 && W.muster.userData.quelle !== 'glb'; i++) await new Promise(r => setTimeout(r, 100));
    for (let i = 0; i < 3; i++) G.step(0.05); const k = ortKarte(W); W.weg(); return k;
}
