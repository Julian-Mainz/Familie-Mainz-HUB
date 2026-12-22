// Schneidet aus einer Geometrie (ohne Index, drei Ecken je Dreieck) alles heraus, was in einem der Kästen [x0, y0, z0, x1, y1, z1] liegt.
// Dreiecke, die nur teilweise hineinragen, werden an den Kastenflächen zerlegt; alle Attribute werden dabei zwischen den Ecken gemischt.
import * as THREE from '../../three.module.min.js';

export function ohneKaesten(geo, kaesten) {
    const A = Object.entries(geo.attributes).map(([name, a]) => ({ name, a, k: a.itemSize })), P = geo.attributes.position.array, n = geo.attributes.position.count, neu = A.map(() => []), behalten = []; let anders = false;
    const ecke = i => A.map(({ a, k }) => Array.from(a.array.subarray(i * k, (i + 1) * k))), pi = A.findIndex(q => q.name === 'position');
    const misch = (a, b, t) => a.map((v, i) => v.map((w, j) => w + (b[i][j] - w) * t));
    // Vieleck an einer Ebene teilen: [innen, außen]
    const teile = (V, ax, w, s) => { const I = [], O = []; for (let i = 0; i < V.length; i++) { const a = V[i], b = V[(i + 1) % V.length], da = s * (a[pi][ax] - w), db = s * (b[pi][ax] - w); if (da >= 0) I.push(a); if (da <= 0) O.push(a); if (da * db < 0) { const m = misch(a, b, da / (da - db)); I.push(m); O.push(m); } } return [I, O]; };
    for (let i = 0; i < n; i += 3) { const o = i * 3, lo = [0, 1, 2].map(d => Math.min(P[o + d], P[o + 3 + d], P[o + 6 + d])), hi = [0, 1, 2].map(d => Math.max(P[o + d], P[o + 3 + d], P[o + 6 + d]));
        const treffer = kaesten.filter(b => hi[0] > b[0] && lo[0] < b[3] && hi[1] > b[1] && lo[1] < b[4] && hi[2] > b[2] && lo[2] < b[5]);
        if (!treffer.length) { behalten.push(i); continue; }
        let stuecke = [[ecke(i), ecke(i + 1), ecke(i + 2)]], geschnitten = false;
        for (const b of treffer) { const weiter = []; for (const V of stuecke) { let rest = V; const raus = []; for (let ax = 0; ax < 3 && rest.length > 2; ax++) for (const [w, s] of [[b[ax], 1], [b[ax + 3], -1]]) { const [I, O] = teile(rest, ax, w, s); if (O.length > 2) raus.push(O); rest = I; if (rest.length < 3) break; }
                if (rest.length > 2) { geschnitten = true; weiter.push(...raus); } else weiter.push(V); } stuecke = weiter; }
        if (!geschnitten) { behalten.push(i); continue; }
        anders = true; for (const V of stuecke) for (let k = 1; k < V.length - 1; k++) for (const e of [V[0], V[k], V[k + 1]]) e.forEach((v, j) => neu[j].push(...v)); }
    if (!anders) return geo;
    const out = new THREE.BufferGeometry(); A.forEach(({ name, a, k }, j) => { const arr = new a.array.constructor(behalten.length * 3 * k + neu[j].length); behalten.forEach((i, q) => arr.set(a.array.subarray(i * k, (i + 3) * k), q * 3 * k)); arr.set(neu[j], behalten.length * 3 * k);
        out.setAttribute(name, new THREE.BufferAttribute(arr, k, a.normalized)); });   // normalized mitnehmen: sonst leuchten Eckfarben (Uint16) als riesiger Fleck
    return out;
}
