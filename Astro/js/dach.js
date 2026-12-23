// Astro räumt auf – Technik auf dem Stationsdach (Feinschliff T7-4): Drohnenplatz auf der Leitstelle, Radarkuppel und Drehradar auf dem Aussichtsdeck,
// Rundgang um das Glasdach, Lüfter mit Rohren und eine Ringleitung am Dachrand. Feste Teile kommen in die Außenhülle (keine eigenen Zeichenaufrufe), nur Lüfterräder und Radar drehen sich.
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { HUELLE, STATION } from './daten/station.js';
import { PLATTE } from './aussenhuelle.js';

const D = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z), DY = STATION.dach + PLATTE;
const kasten = (w, h, d, x, y, z, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const zyl = (r0, r1, h, x, y, z, seg = 24) => new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y, z);
const stab = (r, a, b, seg = 8) => { const d = b.clone().sub(a), l = d.length(); return new THREE.CylinderGeometry(r, r, l, seg).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); };
const reif = (R, r, y, x = 0, z = 0, von = 0, bis = 360, seg = 72) => new THREE.TorusGeometry(R, r, 8, seg, (bis - von) * D).rotateX(Math.PI / 2).rotateY(-von * D).translate(x, y, z);   // Ring um die Hochachse, Winkel wie überall: 0 = Osten, 90 = Norden
const oben = id => HUELLE.find(h => h.id === id).box[4];

// Drohnenplatz: Mitte, Höhe der Platte, Radius und die fünf Stellplätze (Stationskoordinaten außen)
export const DROHNENPLATZ = { x: -15, z: 31, y: oben('leitstelle') + 1.5, r: 9, plaetze: [0, 72, 144, 216, 288].map(w => [-15 + 5.4 * Math.cos(w * D), 31 + 5.4 * Math.sin(w * D)]) };
export const LUEFTER = [[310, 24], [321, 21.5], [33, 22.5], [214, 24.5], [172, 23.5]].map(([w, r]) => ({ w, x: r * Math.cos(w * D), z: r * Math.sin(w * D), r }));
export const RADAR = { x: 7.6, z: 24.5, y: oben('aussichtsdeck') + 3.6 };

export function dachTechnik(put, station) {
    const O = DROHNENPLATZ, unten = oben('leitstelle');
    // ---- Drohnenplatz ----
    put('anthrazit', new THREE.CylinderGeometry(O.r, O.r - 0.5, 0.6, 8).rotateY(22.5 * D).translate(O.x, O.y - 0.3, O.z)); put('hautMittel', new THREE.CylinderGeometry(O.r - 0.7, O.r - 0.7, 0.06, 8).rotateY(22.5 * D).translate(O.x, O.y + 0.02, O.z));
    for (let k = 0; k < 8; k++) { const w = (k * 45 + 22.5) * D, c = Math.cos(w), s = Math.sin(w); put('spant', stab(0.22, V(O.x + 7 * c, O.y - 0.5, O.z + 7 * s), V(O.x + 7 * c, unten - 0.1, O.z + 7 * s))); put('signal', kasten(0.5, 0.7, 0.5, O.x + (O.r - 0.15) * c, O.y - 0.2, O.z + (O.r - 0.15) * s, -w)); put('bernstein', kasten(0.24, 0.12, 0.24, O.x + (O.r - 0.15) * c, O.y + 0.2, O.z + (O.r - 0.15) * s, -w));
        const m = (k * 45) * D, L = 2 * O.r * Math.sin(22.5 * D) - 0.9; put('padRing', kasten(0.09, 0.08, L, O.x + (O.r * Math.cos(22.5 * D) - 0.05) * Math.cos(m), O.y - 0.28, O.z + (O.r * Math.cos(22.5 * D) - 0.05) * Math.sin(m), -m)); }
    for (const [x, z] of O.plaetze) { put('anthrazit', zyl(1.5, 1.5, 0.05, x, O.y + 0.06, z)); put('padRing', reif(1.32, 0.05, O.y + 0.1, x, z, 0, 360, 32)); put('signal', kasten(0.9, 0.03, 0.16, x, O.y + 0.1, z)); put('signal', kasten(0.16, 0.03, 0.9, x, O.y + 0.1, z)); }
    // Ladesäule in der Mitte, Kistenregal und Treppe am Rand
    put('spant', zyl(0.7, 0.9, 0.5, O.x, O.y + 0.25, O.z, 8)); put('hautHell', zyl(0.45, 0.55, 2.2, O.x, O.y + 1.5, O.z, 8)); put('padRing', reif(0.56, 0.05, O.y + 2.2, O.x, O.z, 0, 360, 24)); put('signal', zyl(0.6, 0.5, 0.25, O.x, O.y + 2.7, O.z, 8)); put('weisslicht', zyl(0.4, 0.4, 0.08, O.x, O.y + 2.87, O.z, 12));
    { const x = -4.4, y = unten + 0.45, z = 24.4, F = ['hautMittel', 'signal', 'anthrazit', 'hautHell']; put('spant', kasten(3.4, 0.2, 7.2, x, y, z)); for (const a of [-1.6, 1.6]) for (const b of [-3.5, 0, 3.5]) put('spant', kasten(0.14, 3.4, 0.14, x + a, y + 1.7, z + b)); put('spant', kasten(3.4, 0.12, 7.2, x, y + 1.7, z)); put('signal', kasten(3.5, 0.14, 0.18, x, y + 3.4, z - 3.5)); put('signal', kasten(3.5, 0.14, 0.18, x, y + 3.4, z + 3.5)); let n = 0;
      for (const e of [0.75, 2.4]) for (const b of [-2.6, -1.2, 0.8, 2.3]) for (const a of [-0.75, 0.75]) if ((n++ * 7) % 5) put(F[(n * 3) % 4], new THREE.BoxGeometry(1.2, 1.15, 1.15).translate(x + a, y + e, z + b)); station.kaesten.push([x - 1.8, y - 0.2, z - 3.7, x + 1.8, y + 3.5, z + 3.7]); }
    for (let i = 0; i < 5; i++) put('gitter', kasten(1.6, 0.08, 0.5, O.x, unten + 0.35 + i * 0.28, O.z - O.r - 1.9 + i * 0.45));
    station.kaesten.push([O.x - O.r + 1.2, unten, O.z - O.r + 1.2, O.x + O.r - 1.2, O.y, O.z + O.r - 1.2], [O.x - 3.7, unten, O.z - O.r, O.x + 3.7, O.y, O.z + O.r], [O.x - O.r, unten, O.z - 3.7, O.x + O.r, O.y, O.z + 3.7]); station.caps.push([V(O.x, O.y, O.z), V(O.x, O.y + 2.6, O.z), 0.8]);

    // ---- Radarkuppel und Antennen auf dem Aussichtsdeck ----
    { const y = oben('aussichtsdeck') + 0.3, x = 17, z = 28.6, R = 4.4, k = new THREE.IcosahedronGeometry(R, 3).toNonIndexed(); k.computeVertexNormals(); put('hautHell', k.translate(x, y + 3.6, z)); const netz = new THREE.IcosahedronGeometry(R + 0.03, 1), P = netz.attributes.position, da = new Set();   // Kuppel aus Dreiecken, darüber ein grobes Netz aus Rippen
      for (let i = 0; i < P.count; i += 3) for (let e = 0; e < 3; e++) { const a = V().fromBufferAttribute(P, i + e), b = V().fromBufferAttribute(P, i + (e + 1) % 3), key = [a, b].map(q => q.toArray().map(v => v.toFixed(1)).join()).sort().join('|'); if (da.has(key)) continue; da.add(key);
          let q0 = a.clone(); for (let n = 1; n <= 3; n++) { const q1 = a.clone().lerp(b, n / 3).setLength(R + 0.03); if (Math.max(q0.y, q1.y) > -3.4) put('spant', stab(0.055, q0.clone().add(V(x, y + 3.6, z)), q1.clone().add(V(x, y + 3.6, z)), 5)); q0 = q1; } }
      put('spant', zyl(3.5, 3.9, 1.3, x, y + 0.6, z, 32)); put('padRing', reif(3.72, 0.07, y + 1.05, x, z)); put('signal', reif(3.86, 0.14, y + 0.2, x, z)); station.caps.push([V(x, y + 1, z), V(x, y + 3.6, z), R + 0.1]);
      const A = RADAR; put('spant', zyl(0.9, 1.2, 0.8, A.x, y + 0.3, A.z, 12)); put('hautMittel', zyl(0.4, 0.6, 2.8, A.x, y + 1.9, A.z, 12)); put('bernstein', reif(0.5, 0.05, y + 2.9, A.x, A.z, 0, 360, 20)); station.caps.push([V(A.x, y, A.z), V(A.x, A.y + 1, A.z), 1.6]);
      for (const [a, b, h] of [[5.2, 33.6, 5.5], [6.6, 34.6, 3.8], [8.4, 34.2, 7], [22.6, 21.4, 4.6]]) { put('anthrazit', zyl(0.05, 0.12, h, a, y + h / 2, b, 6)); put('spant', kasten(0.5, 0.5, 0.5, a, y + 0.2, b)); put('rot', zyl(0.09, 0.09, 0.16, a, y + h, b, 8)); station.caps.push([V(a, y, b), V(a, y + h, b), 0.3]); }
      for (const [a, b, w] of [[12, 21.6, 0.6], [14.4, 21.4, 1.4]]) { put('hautHell', new THREE.SphereGeometry(1.1, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.36).scale(1, 0.7, 1).rotateX(Math.PI).rotateX(0.9).rotateY(w).translate(a, y + 2.3, b)); put('spant', stab(0.1, V(a, y, b), V(a, y + 1.6, b))); station.caps.push([V(a, y, b), V(a, y + 2, b), 1]); } }

    // ---- Rundgang um das Glasdach: Gitter, Geländer, kleine Lichter ----
    { const R0 = 17.1, R1 = 18.7; const g = new THREE.RingGeometry(R0, R1, 96, 1).rotateX(-Math.PI / 2).translate(0, DY + 0.12, 0); put('gitter', g); put('signal', reif(R1, 0.05, DY + 1.15, 0, 0, 0, 360, 120)); put('spant', reif(R1, 0.03, DY + 0.65, 0, 0, 0, 360, 120)); put('spant', reif(R1, 0.09, DY + 0.1, 0, 0, 0, 360, 120));
      for (let w = 0; w < 360; w += 7.5) { const c = Math.cos(w * D), s = Math.sin(w * D); put('spant', stab(0.045, V(R1 * c, DY, R1 * s), V(R1 * c, DY + 1.15, R1 * s), 6)); if (w % 30 === 0) put('weisslicht', kasten(0.12, 0.3, 0.12, (R1 + 0.02) * c, DY + 1.3, (R1 + 0.02) * s, -w * D)); } }

    // ---- Lüfter mit Rohren zum Rundgang ----
    for (const L of LUEFTER) { const c = Math.cos(L.w * D), s = Math.sin(L.w * D), ry = -L.w * D, T = g => g.rotateY(ry).translate(L.x, DY, L.z), b = (w, h, d, x, y, z) => T(new THREE.BoxGeometry(w, h, d).translate(x, y, z));
        put('spant', b(4.4, 0.4, 4.4, 0, 0.2, 0)); put('hautMittel', b(4, 1.7, 4, 0, 1.2, 0)); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) put('anthrazit', b(3.2, 0.16, 0.1, 0, 0.7 + i * 0.32, q * 2.02)); put('signal', b(0.08, 0.3, 3.4, 2.02, 1.75, 0));
        put('spant', T(new THREE.CylinderGeometry(1.85, 1.95, 0.6, 32, 1, true).translate(0, 2.3, 0))); put('spant', T(new THREE.TorusGeometry(1.87, 0.1, 8, 32).rotateX(Math.PI / 2).translate(0, 2.6, 0))); put('anthrazit', T(new THREE.CircleGeometry(1.86, 32).rotateX(-Math.PI / 2).translate(0, 2.07, 0))); put('padRing', T(new THREE.TorusGeometry(1.7, 0.04, 6, 32).rotateX(Math.PI / 2).translate(0, 2.12, 0)));
        for (const q of [-1.1, -0.4]) { put('metall', T(stab(0.2, V(-2, 0.75, q), V(-(L.r - 19), 0.75, q)))); put('spant', b(0.24, 0.9, 0.55, -2.3, 0.45, q)); }
        station.klotz(new THREE.Matrix4().makeRotationY(ry).setPosition(L.x, DY + 1.3, L.z), 2.2, 1.4, 2.2); }
    // ---- Ringleitung am Dachrand (nicht an den beiden Räumen im Norden) ----
    for (const [r, q, k] of [[32.6, 0.26, 'metall'], [33.2, 0.15, 'signal']]) put(k, reif(r, q, DY + 0.55, 0, 0, 150, 390, 160)); for (let w = 150; w <= 390; w += 15) put('spant', kasten(1.3, 0.75, 0.3, 32.8 * Math.cos(w * D), DY + 0.36, 32.8 * Math.sin(w * D), -w * D));
}

// Was sich dreht: fünf Lüfterräder (ein Körper) und das Radar
export class DachDreher {
    constructor(gruppe, M) {
        const blatt = []; for (let i = 0; i < 6; i++) blatt.push(new THREE.BoxGeometry(1.5, 0.05, 0.5).rotateX(0.5).translate(0.95, 0, 0).rotateY(i * Math.PI / 3)); blatt.push(new THREE.CylinderGeometry(0.32, 0.32, 0.25, 16)); this.raeder = new THREE.InstancedMesh(mergeGeometries(blatt.map(g => g.toNonIndexed()), false), M.hautHell, LUEFTER.length); this.raeder.name = 'luefter'; this.raeder.frustumCulled = false; gruppe.add(this.raeder); this.m = new THREE.Matrix4();
        const t = [new THREE.CylinderGeometry(3.4, 3.4, 1.5, 24, 1, true, -0.75, 1.5).translate(0, 0.75, -3), new THREE.CylinderGeometry(3.32, 3.32, 1.5, 24, 1, true, -0.75, 1.5).scale(1, 1, 1).translate(0, 0.75, -3), new THREE.BoxGeometry(0.4, 0.3, 1.4).translate(0, 0.15, -0.3), new THREE.BoxGeometry(0.5, 0.35, 0.35).translate(0, 0.8, -1.2)]; { const N = t[1].index.array; for (let i = 0; i < N.length; i += 3) [N[i], N[i + 1]] = [N[i + 1], N[i]]; const n = t[1].attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i]; }
        this.radar = new THREE.Mesh(mergeGeometries(t.map(g => g.toNonIndexed()), false), M.signal); this.radar.name = 'radar'; this.radar.position.set(RADAR.x, RADAR.y, RADAR.z); this.radar.castShadow = true; gruppe.add(this.radar); this.t = 0; this.update(0);
    }
    update(dt) { this.t += dt; this.radar.rotation.y = this.t * 1.1; LUEFTER.forEach((L, i) => this.raeder.setMatrixAt(i, this.m.makeRotationY(-this.t * (5 + i * 0.7)).setPosition(L.x, DY + 2.32, L.z))); this.raeder.instanceMatrix.needsUpdate = true; }
}
