// Astro räumt auf – zentrale Materialien und Markenfarben (Fundament).
// Alle Oberflächen der Station kommen von hier: einmal angelegt, überall gleich, an einer Stelle änderbar.
// Leuchtteile (Streifen, Lampen, Bildschirme) haben eigene Materialien mit Leuchtstärke (Regel aus dem Konzept).
import * as THREE from '../../three.module.min.js';
import { pbr } from '../gfx.js';
import { flaeche } from './oberflaeche.js';

// Markenfarben laut Styleguide (Brand Book 1.2)
export const MARKE = {
    deepSpaceGray: 0x212529,     // Rahmen, Träger, Dunkelmetall
    offWhite: 0xd8dad3,          // Rümpfe, Panzerplatten
    hazardYellow: 0xeaa81b,      // Akzente, Warnstreifen, Kräne
    cargoBlue: 0x1c3d5a,         // Container, Spinde
    rustOrange: 0xb34d22,        // Container, Frachtbehälter
    emeraldGlow: 0x00ff66,       // Andockringe, Abgabeports
};

const leucht = (farbe, staerke) => () => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: farbe, emissiveIntensity: staerke });

// Bauplan je Material: Funktion, die es beim ersten Gebrauch anlegt
const BAUPLAN = {
    // Grundflächen
    wand: () => pbr('wand', { repeat: 1, ao: true, color: 0x95a0ad, env: 0.9 }),
    wandD: () => pbr('wand', { repeat: 1, ao: true, color: 0x5c6571, env: 0.9 }),
    boden: () => pbr('boden', { repeat: 1, ao: true, env: 0.9 }),
    bodenG: () => pbr('boden', { repeat: 1, ao: true, color: 0x9aa3ad, env: 1.4 }),
    decke: () => pbr('d-platten', { repeat: 1, ao: true, color: 0x4b525c, env: 0.5 }),
    metall: () => pbr('metall', { repeat: 1, env: 1.1 }),
    dunkel: () => pbr('metall', { repeat: 1, color: 0x30353c, env: 0.9 }),
    lack: () => pbr('moebellack', { repeat: 0.6, ao: true, color: 0xd9dcdf, env: 0.8 }),
    lackO: () => pbr('moebellack', { repeat: 0.6, ao: true, color: 0xd9822b }),
    lackB: () => pbr('moebellack', { repeat: 0.6, ao: true, color: 0x2f5fa8 }),
    warn: () => pbr('warn', { repeat: 1, env: 0.5 }),
    holz: () => pbr('holz', { repeat: 1, ao: true, env: 0.5 }),
    polster: () => pbr('stoff', { repeat: 2, ao: true, color: 0x3d4b60, env: 0.3 }),
    leder: () => pbr('leder', { repeat: 2, ao: true, color: 0x5a3a26, env: 0.6 }),
    gummi: () => pbr('gummi', { repeat: 2, ao: true, env: 0.3 }),
    glas: () => new THREE.MeshPhysicalMaterial({ color: 0x9fb8d8, metalness: 0, roughness: 0.04, transmission: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.5, depthWrite: false }),
    fensterglas: () => new THREE.MeshBasicMaterial({ color: 0x9fc0e8, transparent: true, opacity: 0.05, depthWrite: false }),   // ohne Spiegelung: Blick ins All bleibt klar
    // Ausstattung
    sockel: () => pbr('sockel', { ao: true, env: 0.8 }),
    pfeiler: () => pbr('metall', { color: 0x4a515b, env: 1 }),
    gesims: () => pbr('metall', { color: 0x3a4048, env: 0.9 }),
    rohrG: () => pbr('moebellack', { repeat: 2.5, color: 0xc9a227, env: 0.8 }),
    rohr: () => pbr('metall', { color: 0x8c949e, env: 1.1 }),
    traeger: () => pbr('metall', { color: 0x30353c, env: 0.8 }),
    rotLack: () => pbr('moebellack', { repeat: 2.5, color: 0xb91c1c, env: 0.8 }),
    weiss: () => pbr('moebellack', { repeat: 2.5, color: 0xe5e7eb, env: 0.8 }),
    blau: () => pbr('metall', { repeat: 1, color: 0x3b6fd6, env: 0.9 }),
    gelb: () => pbr('moebellack', { repeat: 2.5, color: 0xeab308, env: 0.8 }),
    grau: () => pbr('moebellack', { repeat: 2.5, color: 0x4b5563, env: 0.8 }),
    gold: () => pbr('metall', { color: 0xd4a84a, env: 1.3 }),
    // Marke
    rahmen: () => pbr('metall', { repeat: 1, color: MARKE.deepSpaceGray, env: 0.9 }),
    panzer: () => pbr('moebellack', { repeat: 0.6, ao: true, color: MARKE.offWhite, env: 0.8 }),
    container: () => pbr('container', { repeat: 0.5, ao: true, color: MARKE.cargoBlue, env: 0.7 }),
    containerO: () => pbr('container', { repeat: 0.5, ao: true, color: MARKE.rustOrange, env: 0.7 }),
    // Teil 5: glatte Oberflächen für den Look von Depot-01 (js/depot.js)
    depotRahmen: () => flaeche('depot_metall', { color: 0x3b444f, roughness: 0.38, metalness: 0.7, env: 1, innen: true, vertexColors: false }),
    depotStufe: () => flaeche('depot_metall', { color: 0x2b323b, roughness: 0.5, metalness: 0.5, env: 0.9, innen: true, vertexColors: false }),
    depotWand: () => flaeche('depot_platte', { color: 0x9aa2ab, roughness: 0.4, metalness: 0.12, env: 0.8, innen: true, vertexColors: false }),   // Wand hinter der Verkleidung, Brüstungen, Podeste
    depotBoden: () => flaeche('depot_platte', { color: 0x59636f, roughness: 0.5, metalness: 0.2, env: 0.8, innen: true, vertexColors: false }),
    depotKante: leucht(0x2ee6c5, 1.4),
    // Leuchtteile (eigene Materialien, keine Lichtquelle)
    strip: leucht(0x9fd8ff, 2.2), stripW: leucht(0xfff1da, 2.6), rot: leucht(0xef4444, 3), gruen: leucht(0x4ade80, 3),
    andock: leucht(MARKE.emeraldGlow, 2.4), warnLicht: leucht(MARKE.hazardYellow, 2.4),
};
const CACHE = new Map();

// Material holen (immer dasselbe Objekt für denselben Namen)
export function material(name) {
    if (!CACHE.has(name)) { const b = BAUPLAN[name]; if (!b) throw new Error(`Material „${name}“ gibt es nicht`); const m = b(); m.name = name; CACHE.set(name, m); }
    return CACHE.get(name);
}
export const MATERIAL_NAMEN = Object.keys(BAUPLAN);

// Alle Grundmaterialien auf einmal (für die Station)
export function stationsMaterial() {
    const M = {}; for (const k of ['wand', 'wandD', 'boden', 'bodenG', 'decke', 'metall', 'dunkel', 'lack', 'lackO', 'lackB', 'warn', 'holz', 'polster', 'glas', 'strip', 'stripW']) M[k] = material(k);
    M.rot = material('rot').clone(); M.gruen = material('gruen').clone();               // Lampen, die umschalten, bekommen eine eigene Kopie
    return M;
}
// Raumwand in Raumfarbe, Leitfarbe als Leuchtstreifen – je Farbe einmal
export function wandMaterial(farbe, textur = 'paneel') { const k = `wand#${textur}#${farbe}`; if (!CACHE.has(k)) CACHE.set(k, pbr(textur, { ao: true, color: farbe, env: 0.8 })); return CACHE.get(k); }
export function leuchtMaterial(farbe, staerke = 0.9, grund = 0x111111) { const k = `leucht#${farbe}#${staerke}#${grund}`; if (!CACHE.has(k)) CACHE.set(k, new THREE.MeshStandardMaterial({ color: grund, emissive: farbe, emissiveIntensity: staerke, roughness: 0.4 })); return CACHE.get(k); }
