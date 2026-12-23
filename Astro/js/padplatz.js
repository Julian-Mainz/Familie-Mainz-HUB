// Astro räumt auf – Serviceplätze an den Landepads (Feinschliff T7-4): ein Balkon an jedem Pad mit Lotsenkabine, Palette für die Frachtdrohnen und Technik
// (reihum Tankstelle, Kistenlager, Ladestation). Alles fest und Teil der Außenhülle; was sich bewegt, steht in padleben.js.
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { DECK, SERVICE, SERVICEPLAETZE, serviceFeld } from './daten/station.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const platzMatrix = S => new THREE.Matrix4().makeBasis(V(S.a[0], 0, S.a[1]), V(0, 1, 0), V(S.o[0], 0, S.o[1])).setPosition(S.e[0], 0, S.e[1]);   // x = entlang der Kante, z = hinaus
const stab = (r, a, b, seg = 8) => { const d = b.clone().sub(a), l = d.length(); return new THREE.CylinderGeometry(r, r, l, seg).applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); };

export function servicePlaetze(put, station, teil) {
    const { halb: H, tief: T, kabine: K, technik: Q, palette: L } = SERVICE;
    for (const S of SERVICEPLAETZE) { teil('serviceplatz', 'service-' + S.id); const m = platzMatrix(S), t = (k, g) => put(k, g.applyMatrix4(m)), b = (k, w, h, d, x, y, z) => t(k, new THREE.BoxGeometry(w, h, d).translate(x, y, z)), feld = (f, y0, y1) => { const [x0, z0, x1, z1] = serviceFeld(S, f); station.kaesten.push([x0, y0, z0, x1, y1, z1]); };
        // Boden, Träger zum Pad, Warnkante, Geländer an den drei freien Seiten
        b('anthrazit', 2 * H, 0.5, T, 0, -0.27, T / 2); b('gitter', 2 * H - 0.4, 0.04, T - 0.3, 0, 0, T / 2); b('signal', 2 * H + 0.1, 0.16, 0.14, 0, -0.16, T + 0.02); for (const s of [-1, 1]) { b('signal', 0.14, 0.16, T, s * (H + 0.02), -0.16, T / 2); t('spant', stab(0.16, V(s * 2.9, -0.5, T - 0.8), V(s * 2.9, -1.5, -0.1))); t('spant', stab(0.13, V(s * 2.9, -0.45, 0.2), V(s * 2.9, -0.45, T - 0.4))); } feld([-H, 0, H, T], -0.55, 0);
        const ecken = [V(-H + 0.08, 0, 0.1), V(-H + 0.08, 0, T - 0.08), V(H - 0.08, 0, T - 0.08), V(H - 0.08, 0, 0.1)];
        for (let i = 0; i < 3; i++) { const p = ecken[i], q = ecken[i + 1], l = p.distanceTo(q), n = Math.round(l / 1.6), hoch = y => [p.clone().setY(y), q.clone().setY(y)]; t('signal', stab(0.045, ...hoch(1.1))); t('spant', stab(0.025, ...hoch(0.6))); t('padRing', stab(0.022, ...hoch(0.08), 5)); for (let k = i ? 1 : 0; k <= n; k++) { const x = p.clone().lerp(q, k / n); t('spant', stab(0.045, x, x.clone().setY(1.1))); } }
        // Lotsenkabine: Sockel, Fensterband ringsum, Dach mit Überstand, Antenne; das Fenster zum Pad ist schräg
        { const x = (K[0] + K[2]) / 2, z = (K[1] + K[3]) / 2, w = K[2] - K[0], d = K[3] - K[1]; b('spant', w + 0.1, 0.16, d + 0.1, x, 0.1, z); b('hautMittel', w, 0.85, d, x, 0.6, z); b('hautHell', w * 0.7, 0.5, 0.06, x, 0.6, K[1] - 0.02); b('signal', w + 0.02, 0.1, d + 0.02, x, 0.98, z); b('fensterZ', w - 0.16, 1.15, d - 0.16, x, 1.6, z);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) b('spant', 0.14, 1.25, 0.14, x + sx * (w / 2 - 0.07), 1.6, z + sz * (d / 2 - 0.07)); b('spant', 0.08, 1.2, 0.1, x, 1.6, K[1] + 0.03); b('spant', w + 0.5, 0.16, d + 0.5, x, 2.24, z); t('hautHell', new RoundedBoxGeometry(w + 0.3, 0.3, d + 0.3, 2, 0.1).translate(x, 2.45, z)); b('padRing', w + 0.3, 0.05, 0.05, x, 2.24, K[1] - 0.26); b('weisslicht', w * 0.6, 0.04, 0.2, x, 2.15, K[1] - 0.08);
          b('spant', 0.7, 0.35, 0.7, x + 0.6, 2.75, z + 0.5); t('anthrazit', stab(0.03, V(x + 0.6, 2.8, z + 0.5), V(x + 0.6, 4.6, z + 0.5), 5)); b('lager', 0.7, 0.42, 0.04, K[2] + 0.02 - 0.75, 0.62, K[1] - 0.05); feld(K, 0, 2.7); }
        // Palette für die Frachtdrohnen
        { const [x, z] = L; b('signal', 1.5, 0.1, 1.5, x, 0.06, z); b('anthrazit', 1.24, 0.12, 1.24, x, 0.08, z); for (const s of [-1, 1]) b('padRing', 1.5, 0.03, 0.05, x, 0.12, z + s * 0.72); }
        // Technik je Pad
        const x = (Q[0] + Q[2]) / 2, z = (Q[1] + Q[3]) / 2; feld(Q, 0, 2);
        if (S.art === 0) {                                                       // Tankstelle: zwei liegende Tanks, Pumpe, Schlauch
            for (const [y, dz] of [[0.72, -0.5], [0.72, 0.55], [1.62, 0.02]]) { t('hautHell', new THREE.CylinderGeometry(0.5, 0.5, 1.7, 20).rotateZ(Math.PI / 2).translate(x + 0.2, y, z + dz)); for (const s of [-1, 1]) { t('hautHell', new THREE.SphereGeometry(0.5, 20, 10).scale(0.45, 1, 1).translate(x + 0.2 + s * 0.85, y, z + dz)); t('signal', new THREE.TorusGeometry(0.505, 0.035, 6, 24).rotateY(Math.PI / 2).translate(x + 0.2 + s * 0.5, y, z + dz)); } }
            for (const s of [-0.7, 0.7]) b('spant', 0.14, 0.35, 2, x + 0.2 + s, 0.18, z); b('hautMittel', 0.5, 1.35, 0.7, Q[0] + 0.05, 0.7, z - 0.55); b('lager', 0.34, 0.3, 0.03, Q[0] + 0.05, 1.1, z - 0.92); t('anthrazit', new THREE.TorusGeometry(0.36, 0.055, 8, 28).translate(Q[0] + 0.05, 0.6, z - 0.95)); t('anthrazit', new THREE.TorusGeometry(0.27, 0.055, 8, 24).translate(Q[0] + 0.05, 0.6, z - 0.97));
        } else if (S.art === 1) {                                                // Kistenlager mit Spanngurten
            for (const [k, w, h, d, px, y, pz] of [['hautMittel', 1.3, 1.1, 1.0, -0.55, 0.58, 0.45], ['signal', 1.0, 1.0, 1.0, 0.7, 0.53, 0.4], ['anthrazit', 0.9, 0.7, 0.8, -0.6, 0.38, -0.65], ['hautHell', 1.1, 0.9, 0.9, -0.4, 1.6, 0.45], ['hautMittel', 0.8, 0.5, 0.6, 0.65, 1.3, 0.4]]) { b(k, w, h, d, x + px, y, z + pz); b('spant', 0.07, h + 0.03, d + 0.03, x + px + w * 0.22, y, z + pz); b('spant', 0.07, h + 0.03, d + 0.03, x + px - w * 0.22, y, z + pz); }
            b('signal', 0.7, 0.08, 0.9, x + 0.75, 0.1, z - 0.7); t('signal', stab(0.035, V(x + 0.45, 0.1, z - 0.3), V(x + 0.45, 1.1, z - 0.15))); t('signal', stab(0.035, V(x + 1.05, 0.1, z - 0.3), V(x + 1.05, 1.1, z - 0.15))); t('signal', stab(0.035, V(x + 0.45, 1.1, z - 0.15), V(x + 1.05, 1.1, z - 0.15)));
        } else {                                                                 // Ladestation: drei Akkutürme mit grünen Anzeigen, Kabel, Werkzeugwagen
            for (let i = 0; i < 3; i++) { const px = Q[0] + 0.45 + i * 0.78; t('hautMittel', new RoundedBoxGeometry(0.66, 1.75, 0.8, 2, 0.08).translate(px, 0.9, z + 0.55)); b('spant', 0.7, 0.14, 0.84, px, 0.09, z + 0.55); for (let k = 0; k < 4; k++) b(k <= i + 1 ? 'padRing' : 'anthrazit', 0.34, 0.09, 0.03, px, 0.6 + k * 0.2, z + 0.14); b('signal', 0.5, 0.07, 0.03, px, 1.5, z + 0.14); }
            t('signal', new RoundedBoxGeometry(1.1, 0.75, 0.6, 2, 0.06).translate(x + 0.45, 0.58, z - 0.6)); b('anthrazit', 1.15, 0.05, 0.65, x + 0.45, 0.98, z - 0.6); for (let k = 0; k < 3; k++) b('metall', 0.9, 0.03, 0.03, x + 0.45, 0.4 + k * 0.2, z - 0.92); b('hautHell', 0.35, 0.22, 0.3, x + 0.2, 1.1, z - 0.6); for (const sx of [-1, 1]) for (const sz of [-1, 1]) t('anthrazit', new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12).rotateZ(Math.PI / 2).translate(x + 0.45 + sx * 0.45, 0.1, z - 0.6 + sz * 0.22)); } }
}

// Laufkollision (Innenkoordinaten): Kabine, Technik, Palette und Lotse
export function serviceKollision(koll) {
    const [mx, mz] = DECK.mitte, { kabine, technik, palette: [a, b], lotse: [c, d] } = SERVICE;
    for (const S of SERVICEPLAETZE) for (const f of [kabine, technik, [a - 0.75, b - 0.75, a + 0.75, b + 0.75], [c - 0.35, d - 0.35, c + 0.35, d + 0.35]]) { const [x0, z0, x1, z1] = serviceFeld(S, f); koll.box(x0 + mx, z0 + mz, x1 + mx, z1 + mz, 'service', [-0.2, 5]); }
}
