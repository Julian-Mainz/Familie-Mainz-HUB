// Astro räumt auf – saubere Flächen: kein Flackern, keine verzogenen Texturen.
// tiefenRang: liegen zwei Flächen (fast) in derselben Ebene, streiten sie um denselben Bildpunkt und flackern. Jedes Material bekommt deshalb einen festen Rang;
// der höhere Rang liegt immer vorn (polygonOffset in Tiefenstufen, also in jeder Entfernung passend). Die Außenhülle liegt immer hinter dem Innenraum.
// uvEntzerren: Dreiecke, deren Textur stark verzogen ist (Streifen auf langen Trägern, Scheiben, Gittern), bekommen Texturkoordinaten in Metern.
import * as THREE from '../../three.module.min.js';

const STUFE = 4, RANG = {
    // hinten: große Flächen …
    rumpf: 0, rumpfZ: 0, hautHell: 1, hautMittel: 1, spant: 2, signal: 2, zylInnen: 0, haut: 0, paneel: 0, wand: 0, wandD: 0, boden: 0, bodenG: 0, decke: 0,
    rumpfD: 1, anthrazit: 2, dunkel: 2, sockel: 2, traeger: 2, metall: 3, gesims: 3, pfeiler: 4, lack: 4, lackG: 4, rahmen: 5, panzer: 5, gitter: 5,
    // … vorne: Farbe, Warnstreifen, Leuchten
    gelb: 6, lackO: 6, lackB: 6, warn: 7, strip: 8, stripW: 8, lager: 8, bernstein: 8, weisslicht: 8, padRing: 8, rot: 8, gruen: 8, glas: 8, fensterZ: 8,
};
export const rangVon = name => RANG[name] ?? 4;
// hinten = true: Außenhülle (hinter allem, was innen in derselben Ebene liegt)
export function tiefenRang(m, name, hinten = false) {
    if (!m || m.polygonOffset || m.transparent) return m;
    m.polygonOffset = true; m.polygonOffsetFactor = hinten ? 1 : 0; m.polygonOffsetUnits = STUFE * ((hinten ? 10 : 0) - rangVon(name)); return m;
}

// Texturen, die überall nahtlos weiterlaufen dürfen: Meter je Texturkoordinate 1
const KACHEL = { metall: 4, lack: 4, moebellack: 4, rumpf: 6, paneel: 6, mli: 4, gitter: 2, folie: 4, haut: 6, wand: 4, gummi: 4 };
export function uvEntzerren(geo, material, grenze = 4) {
    const t = KACHEL[material && material.userData && material.userData.textur], P = geo.attributes.position, U = geo.attributes.uv; if (!t || !P || !U || geo.index) return geo;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0; i < P.count; i += 3) {
        a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); n.crossVectors(b, c); const F = n.length(), L = b.length(); if (F < 1e-8 || L < 1e-6) continue;
        // Abbildung Fläche → Textur: Verhältnis der größten zur kleinsten Dehnung
        const x2 = c.dot(b) / L, y2 = F / L, u1 = U.getX(i + 1) - U.getX(i), v1 = U.getY(i + 1) - U.getY(i), u2 = U.getX(i + 2) - U.getX(i), v2 = U.getY(i + 2) - U.getY(i);
        const p = u1 / L, q = v1 / L, r = (u2 - p * x2) / y2, s = (v2 - q * x2) / y2, E = p * p + q * q + r * r + s * s, D = Math.abs(p * s - q * r), w = Math.sqrt(Math.max(0, E * E / 4 - D * D));
        if (E / 2 + w <= grenze * grenze * (E / 2 - w)) continue;
        const nx = Math.abs(n.x), ny = Math.abs(n.y), nz = Math.abs(n.z);
        for (let k = i; k < i + 3; k++) { const X = P.getX(k), Y = P.getY(k), Z = P.getZ(k); if (ny >= nx && ny >= nz) U.setXY(k, X / t, Z / t); else if (nx >= nz) U.setXY(k, Z / t, Y / t); else U.setXY(k, X / t, Y / t); }
    }
    return geo;
}
