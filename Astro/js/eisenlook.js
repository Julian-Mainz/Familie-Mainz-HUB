// Astro räumt auf – Oberflächen von Eisenhart Industrie (Teil 13): Raffinerie, Meißel und Händler Amboss bekommen hier ihre Texturen.
// Bilder: tex/eisen-*.jpg (tex/erzeugen_eisen.py), 2 m je Kachel. Läuft nach spielMaterialien (js/ships.js). Neue Fläche = eine Zeile in FLAECHEN.
import * as THREE from '../three.module.min.js';
import { tex, pbr } from './gfx.js';

// Name in der Werkstatt → [Farbbild, Familie für Normalen und ORM, Tönung, Stärke der Normalen, Spiegelung, mal Kachelgröße]
const FLAECHEN = {
    eisen_stahl: ['eisen-stahl', 'eisen-lack', 0xffffff, 0.9, 0.75], eisen_ocker: ['eisen-ocker', 'eisen-lack', 0xffffff, 0.9, 0.7], eisen_rost: ['eisen-rost', 'eisen-lack', 0xffffff, 0.9, 0.7], eisen_innen: ['eisen-innen', 'eisen-lack', 0xffffff, 0.8, 0.65],
    eisen_dunkel: ['eisen-guss', 'eisen-guss', 0xffffff, 0.8, 0.8], eisen_kante: ['eisen-blank', 'eisen-blank', 0xffffff, 0.6, 1.0], eisen_boden: ['eisen-boden', 'eisen-boden', 0xffffff, 1.0, 0.7], eisen_boden2: ['eisen-platte', 'eisen-platte', 0xffffff, 0.9, 0.7],
    eisen_fels: ['eisen-fels', 'eisen-fels', 0xffffff, 1.0, 0.3], eisen_erz: ['eisen-erz', 'eisen-erz', 0xffffff, 1.0, 0.8],
};
const ANDERE = { stoff_leder: ['leder', 0x7a4a2c, 2, 0.5], stoff_grau: ['stoff', 0x8b9096, 2, 0.35], stoff_sand: ['stoff', 0xc9b697, 2, 0.35], polster: ['stoff', 0x34373b, 2, 0.35], gummi: ['gummi', 0x55585c, 1, 0.4] };

// kachel = Meter je UV-Einheit im Modell (außen 2, innen 1, Cockpit 0,5); fels = Kachelgröße des Gesteins in Metern (großer Asteroid: 24)
export function eisenMaterialien(g, { kachel = 2, fels = 2, nah = 2 } = {}) {
    const fertig = new Map();
    g.traverse(o => { if (!o.isMesh) return; const alle = [].concat(o.material).map(m => {
        if (fertig.has(m)) return fertig.get(m); let n = m; const F = FLAECHEN[m.name], A = ANDERE[m.name];
        if (F && o.geometry.attributes.uv) {
            const [bild, familie, farbe, ns, env] = F, stein = m.name === 'eisen_fels' || m.name === 'eisen_erz', r = kachel / (stein ? fels : nah), fein = stein && fels > 4 ? r * 5 : r, orm = tex(familie + '-orm.jpg', false, fein);
            n = new THREE.MeshStandardMaterial({ name: m.name, map: tex(bild + '.jpg', true, r), normalMap: tex(familie + '-n.jpg', false, fein), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, color: farbe, normalScale: new THREE.Vector2(ns, ns), envMapIntensity: env, vertexColors: true });
        } else if (A && o.geometry.attributes.uv) { n = pbr(A[0], { repeat: A[2] * kachel / 2, color: A[1], env: A[3] }); n.name = m.name; n.vertexColors = true; }
        fertig.set(m, n); return n; }); o.material = alle.length === 1 ? alle[0] : alle; });
    return g;
}
