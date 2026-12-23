// Astro räumt auf – Schrott und Wracks aus der Modell-Werkstatt (Teil 11): modelle/wracks.glb und modelle/schrott.glb.
// Solange eine Datei lädt (oder wenn sie fehlt), stehen die Code-Modelle da; danach wird an Ort und Stelle getauscht.
// Die Farben und der Ruß stecken in den Eckfarben, deshalb reichen fünf Materialien für alle Wracks.
import * as THREE from '../three.module.min.js';
import { pbr, tex } from './gfx.js';
import { ladeModell } from './kern/asset.js';

let M = null;
export function truemmerMats() {
    if (M) return M;
    const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), leucht = (c, s) => new THREE.MeshStandardMaterial({ color: 0x050505, emissive: c, emissiveIntensity: s, roughness: 0.4 });
    M = { w_lack: std({ roughness: 0.62, metalness: 0.08, map: tex('kabel.jpg', true, 1), envMapIntensity: 0.9 }), w_metall: std({ roughness: 0.42, metalness: 0.55, envMapIntensity: 1.1 }), w_solar: std({ roughness: 0.24, metalness: 0.35, envMapIntensity: 1.3 }),
        w_folie: Object.assign(pbr('folie', { repeat: 1, env: 1.3, ns: 0.9, metal: 0.7, rough: 1 }), { vertexColors: true }), w_fels: std({ roughness: 0.96, metalness: 0 }),
        leucht_bernstein: leucht(0xffa63a, 4), leucht_kern: new THREE.MeshStandardMaterial({ color: 0x8fdcff, emissive: 0x1590d8, emissiveIntensity: 0.75, roughness: 0.12, metalness: 0.2, envMapIntensity: 1.6 }), leucht_tuerkis: leucht(0x2ee6c5, 4) };
    M.w_lack.map.repeat.set(0.5, 0.5);
    for (const [n, m] of Object.entries(M)) m.name = n; return M;
}
// Notlicht der Wracks: flackert, als ginge gleich der Strom aus
export function notlicht(t) { if (!M) return; const a = Math.sin(t * 2.1), b = Math.sin(t * 23) * Math.sin(t * 7.3); M.leucht_bernstein.emissiveIntensity = a > 0.35 ? 5 * (b > -0.3 ? 1 : 0.15) : 0.12; }

// ---------- Laden: Vorlagen je Name mit drei Stufen ----------
const VORLAGE = {}, STAND = { wracks: 0, schrott: 0 }, WARTET = { wracks: [], schrott: [] };
function lade(datei) {
    if (STAND[datei]) return; STAND[datei] = 1;
    ladeModell(datei).then(g => {
        if (g) { const T = truemmerMats(); g.updateMatrixWorld(true);
            g.traverse(o => { const m = /^(.*)_LOD(\d)$/.exec(o.name); if (!m) return; const teile = []; o.traverse(x => { if (x.isMesh) { x.geometry.userData.fest = true; teile.push([x.geometry, x.material.name]); } }); (VORLAGE[m[1]] || (VORLAGE[m[1]] = []))[+m[2]] = teile; });
            STAND[datei] = 2; } else STAND[datei] = 3;
        for (const fn of WARTET[datei].splice(0)) fn(!!g); });
}
export const bereit = datei => STAND[datei] === 2;
export function wennDa(datei, fn) { if (STAND[datei] > 1) fn(STAND[datei] === 2); else { WARTET[datei].push(fn); lade(datei); } }
lade('wracks'); lade('schrott');

export const vorlage = name => VORLAGE[name] || null;
// Ein Teil als THREE.LOD (bzw. Gruppe, wenn es nur eine Stufe hat); alle Exemplare teilen sich Geometrie und Material
export function truemmerTeil(name, weit = [0, 32, 110]) {
    const v = VORLAGE[name]; if (!v) return null; const T = truemmerMats();
    const stufe = (teile, nah) => { const g = new THREE.Group(); for (const [geo, mat] of teile) { const m = new THREE.Mesh(geo, T[mat] || T.w_metall); m.castShadow = nah && !mat.startsWith('leucht'); m.receiveShadow = nah; g.add(m); } return g; };
    if (!v[1]) return stufe(v[0], true);
    const lod = new THREE.LOD(); [0, 1, 2].forEach(i => lod.addLevel(stufe(v[i] || [], i < 2), weit[i])); return lod;
}

// ---------- Wracks: welche Teile gehören zu welchem Code-Modell ----------
const PI = Math.PI;
const FUNKSAT = [['fs_kern'], ['fs_schuessel', [-1.1, 0.9, 2.5]], ['fs_schuessel', [1.1, 0.7, 2.5], null, 1.45 / 1.7], ['fs_paneel', [-4.25, 0, 0], [-0.25, 0, 0]], ['fs_paneel', [-7.6, 0, 0], [-0.25, PI, 0]], ['fs_paneel', [4.25, 0, 0], [0.25, 0, 0]], ['fs_paneel', [7.6, 0, 0], [0.25, PI, 0]], ['fs_turm'], ['fs_radiator']];
function setze(ziel, name, p, r, s, weit) { const t = truemmerTeil(name, weit); if (!t) return; if (p) t.position.set(...p); if (r) t.rotation.set(...r); if (s) Array.isArray(s) ? t.scale.set(...s) : t.scale.setScalar(s); ziel.add(t); return t; }
// g = Code-Modell aus build(); Körper werden ersetzt, Stücke (Harpune, Bohrer) bleiben als Gruppen erhalten
export function wrackTauschen(g, art, groesse = 1, opt = {}) {
    if (!bereit('wracks')) return false; const w = [0, 32 * groesse, 110 * groesse], raus = o => [...o.children].forEach(c => { if (c.isMesh) o.remove(c); });
    if (art === 'funksat') g.userData.stuecke.forEach((s, k) => { raus(s); setze(s, ...FUNKSAT[k].concat([null, null, null].slice(FUNKSAT[k].length - 1)), w); });
    else if (art === 'brocken') g.userData.stuecke.forEach((s, k) => { const o = s.userData.ort; raus(s); if (!k) setze(s, 'bk_kern', null, null, [1.12, 0.84, 1], w); else { const t = setze(s, 'bk_ader', o.p, null, o.s, w); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...o.n)); t.rotateY(o.d); } });
    else { raus(g); setze(g, art, null, null, null, w); if (art === 'sonde' && !opt.ohneMast) setze(g, 'sonde_mast', null, null, null, w).name = 'mast'; }
    g.userData.werkstatt = true; return true;
}
// ---------- Segmente: Formen je Wrackart ----------
export const SEGMENTE = { stufe: ['seg_stufe', 'seg_rohr', 'seg_block'], sat: ['seg_sat', 'seg_block', 'seg_traeger'], kapsel: ['seg_kapsel', 'seg_block', 'seg_kapsel'], tank: ['seg_tank', 'seg_tank', 'seg_rohr'], modul: ['seg_modul', 'seg_modul', 'seg_traeger'],
    sonde: ['seg_sat', 'seg_traeger', 'seg_block'], lander: ['seg_sat', 'seg_block', 'seg_traeger'], kollision: ['seg_sat', 'seg_stufe', 'seg_modul', 'seg_traeger', 'seg_rohr'] };
export const segmentForm = typ => { const l = SEGMENTE[typ] || SEGMENTE.kollision; return l[Math.floor(Math.random() * l.length)]; };
