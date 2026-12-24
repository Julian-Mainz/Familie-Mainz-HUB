// Astro räumt auf – Möbel und Geräte aus der Modell-Werkstatt (Teil 4, Schritt T4-7).
// Für einige Möbel gibt es ein Modell in modelle/m-<datei>.glb (Astro/werkstatt/innen.py). Sobald die Datei geladen ist, wird der Körper
// des Code-Möbels gegen das Modell getauscht. Bildschirme (bemalte oder bewegte Leinwände) bleiben aus dem Code, die Kollision auch.
// Fehlt die Datei, bleibt das Code-Möbel stehen.
// teile(e) sagt, welche Teile der Datei wo stehen (Matrix im Rahmen des Möbels: Mitte x = 0, Wand bei z = 0, vorne +z).
// Materialnamen der Datei: i_<name> = Spiel-Material (mats[name] des Möbels oder material(name)), leucht_<name> = Leuchtteil (mats[name]).
// Je Detailstufe werden alle Teile je Material zu einem Körper zusammengefasst: so viele Zeichenaufrufe wie Materialien.
import * as THREE from '../../three.module.min.js';
import { mergeGeometries } from '../../vendor/utils/BufferGeometryUtils.js';
import { ladeModell } from './asset.js';
import { material, leuchtMaterial } from './material.js';
import { pbr } from '../gfx.js';

const CACHE = new Map(), eigen = (k, f) => { if (!CACHE.has(k)) CACHE.set(k, f()); return CACHE.get(k); };
const lack = c => eigen('lack' + c, () => pbr('moebellack', { repeat: 0.6, ao: true, color: c, env: 0.8 }));
const metall = c => eigen('metall' + c, () => pbr('metall', { repeat: 0.6, color: c, env: 1 }));
const glut = (c, s) => eigen('glut' + c, () => new THREE.MeshStandardMaterial({ color: 0x02060a, emissive: c, emissiveIntensity: s }));
const M4 = (x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z);
// Reihe aus gleichen Abschnitten (Länge seg, leicht gestreckt, damit die Breite stimmt) und zwei Endkappen
const reihe = (W, seg, teil) => { const n = Math.max(1, Math.round(W / seg)), L = [];
    for (let i = 0; i < n; i++) L.push([teil, M4(-W / 2 + (i + 0.5) * W / n, 0, 0, W / n / seg, 1, 1)]);
    L.push([teil + '_ENDE_L', M4(-W / 2)], [teil + '_ENDE_R', M4(W / 2)]); return L; };

export const MOEBEL_GLB = {
    terminal: { datei: 'm-terminal', teile: () => [['TERMINAL', M4()]], mats: { bernstein: () => glut(0xeaa81b, 2) } },
    konsole: { datei: 'm-konsole', mats: { korpus: () => lack(0x3a4a5e), anzeige: () => glut(0x38bdf8, 1.8) },
        teile: ({ breite = 2.2, schirme = 2 }) => { const sw = (breite - 0.2) / schirme, L = [['KONSOLE', M4(0, 0, 0, breite / 2.2, 1, 1)]];
            for (let i = 0; i < schirme; i++) L.push(['RAHMEN', M4(-breite / 2 + 0.1 + sw * (i + 0.5), 0, 0, sw - 0.06, 1, 1)]); return L; } },
    theke: { datei: 'm-theke', teile: ({ breite = 5.5 }) => reihe(breite, 1.6, 'THEKE'),
        mats: { korpus: e => e.warn ? material('warn') : lack(e.farbe ?? 0xd8dad3), kante: e => leuchtMaterial(e.kante || (e.warn ? 0xf97316 : 0x38bdf8), 1.6) } },
    werkbank: { datei: 'm-werkbank', teile: ({ breite = 5.5 }) => reihe(breite, 1.6, 'WERKBANK'), mats: { korpus: e => lack(e.farbe ?? 0x6b7280) } },
    reaktor: { datei: 'm-reaktor', teile: ({ radius = 2.2, hoehe = 7 }) => [['REAKTOR', M4(0, 0, 0, radius / 2.2, hoehe / 7, radius / 2.2)]],
        mats: { metallR: () => lack(0xaab3bc), glut: () => glut(0x67e8f9, 2.8) } },
    batterieschrank: { datei: 'm-akku', teile: () => [['AKKU', M4()]], mats: { gehaeuse: () => lack(0x55606c), gruen: () => glut(0x22c55e, 2.6) } },
    wassertank: { datei: 'm-tank', teile: ({ radius = 1.4, hoehe = 4 }) => [['TANK', M4(0, 0, 0, radius / 1.4, hoehe / 4, radius / 1.4)]],
        mats: { blau: () => lack(0x2f6fb3), pegel: () => eigen('pegel', () => new THREE.MeshStandardMaterial({ color: 0x0b2540, emissive: 0x38bdf8, emissiveIntensity: 1.6 })) } },
    schmelzofen: { datei: 'm-ofen', teile: () => [['OFEN', M4()]], mats: { ofen: () => metall(0x4a4f56), glut: () => glut(0xff7a1a, 3) } },
};
export const LOD_MOEBEL = [0, 14, 36];                                        // ab diesen Metern die nächste Detailstufe

// Spiel-Material zu einem Namen aus der Datei; Haut-Materialien bekommen die gebackenen Eckfarben (Verdeckung)
const MIT_FARBE = new Map();
function spielMaterial(def, name, e, datei) {
    const roh = name.replace(/^(i|leucht)_/, ''), leucht = name.startsWith('leucht_');
    const m = def.mats && def.mats[roh] ? def.mats[roh](e) : leucht ? glut(0xffffff, 1.5) : material(roh);
    if (leucht || m.emissiveMap || m.transparent) return m;
    if (!MIT_FARBE.has(m.uuid)) MIT_FARBE.set(m.uuid, Object.assign(m.clone(), { vertexColors: true }));
    return MIT_FARBE.get(m.uuid);
}

// Code-Körper weg (außer Leinwänden), Modell als THREE.LOD dazu. Gibt ein Promise auf true (getauscht) oder false.
export function moebelTauschen(objekt, teil, e = {}) {
    const def = MOEBEL_GLB[teil]; if (!def) return Promise.resolve(false);
    return ladeModell(def.datei).then(m => {
        if (!m) return false;
        m.updateMatrixWorld(true); const plan = def.teile(e), lod = new THREE.LOD(); lod.name = 'modell:' + def.datei;
        for (let i = 0; i < 3; i++) {
            const je = {};
            for (const [name, P] of plan) { const stufe = m.getObjectByName(name + '_LOD' + i); if (!stufe) return false;
                stufe.traverse(o => { if (!o.isMesh) return; const n = (o.material && o.material.name) || 'i_dunkel';
                    (je[n] = je[n] || []).push(o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(P)); }); }
            const grp = new THREE.Group();
            for (const [n, geos] of Object.entries(je)) { const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos, false); if (!geo) return false;
                const o = new THREE.Mesh(geo, spielMaterial(def, n, e, def.datei)); o.castShadow = !n.startsWith('leucht'); o.receiveShadow = true; grp.add(o); }
            lod.addLevel(grp, LOD_MOEBEL[i]);
        }
        const weg = []; objekt.traverse(o => { if (o.isMesh && !(o.material && (o.material.emissiveMap || o.material.map && o.material.map.isCanvasTexture))) weg.push(o); });
        for (const o of weg) { o.parent.remove(o); o.geometry.dispose(); }
        objekt.add(lod); objekt.userData.modell = def.datei; return true;
    });
}
