// Astro räumt auf – Oberflächen von Eisenhart Industrie (Teil 13): Raffinerie, Meißel und Händler Amboss bekommen hier ihre Texturen.
// Bilder: tex/eisen-*.jpg (tex/erzeugen_eisen.py), 2 m je Kachel. Läuft nach spielMaterialien (js/ships.js). Neue Fläche = eine Zeile in FLAECHEN.
import * as THREE from '../three.module.min.js';
import { tex, pbr } from './gfx.js';
import { lampenEinbauen } from './kern/oberflaeche.js';

// Name in der Werkstatt → [Farbbild, Familie für Normalen und ORM, Tönung, Stärke der Normalen, Spiegelung, mal Kachelgröße]
const FLAECHEN = {
    eisen_stahl: ['eisen-stahl', 'eisen-lack', 0xffffff, 0.9, 0.75], eisen_ocker: ['eisen-ocker', 'eisen-lack', 0xffffff, 0.9, 0.7], eisen_rost: ['eisen-rost', 'eisen-lack', 0xffffff, 0.9, 0.7], eisen_innen: ['eisen-innen', 'eisen-lack', 0xffffff, 0.8, 0.65],
    eisen_dunkel: ['eisen-guss', 'eisen-guss', 0xffffff, 0.8, 0.8], eisen_kante: ['eisen-blank', 'eisen-blank', 0xffffff, 0.6, 1.0], eisen_silber: ['eisen-blank', 'eisen-blank', 0xe4eaf0, 0.6, 1.0], eisen_kupfer: ['eisen-blank', 'eisen-blank', 0xf08a5a, 0.6, 1.0], eisen_gold: ['eisen-blank', 'eisen-blank', 0xffc860, 0.6, 1.0], eisen_boden: ['eisen-boden', 'eisen-boden', 0xffffff, 1.0, 0.7], eisen_boden2: ['eisen-platte', 'eisen-platte', 0xffffff, 0.9, 0.7],
    eisen_fels: ['eisen-fels', 'eisen-fels', 0xffffff, 1.0, 0.3], eisen_erz: ['eisen-erz', 'eisen-erz', 0xffffff, 1.0, 0.8],
};
const ANDERE = { stoff_leder: ['leder', 0x7a4a2c, 2, 0.5], stoff_grau: ['stoff', 0x8b9096, 2, 0.35], stoff_sand: ['stoff', 0xc9b697, 2, 0.35], polster: ['stoff', 0x34373b, 2, 0.35], gummi: ['gummi', 0x55585c, 1, 0.4] };

// Große Flächen: ein zweiter, stark vergrößerter Blick auf dieselbe Textur macht Platten fleckig heller und dunkler, damit sich die Kacheln nicht sichtbar wiederholen; dazu eine feine Schicht für die Nähe
// eigen = eingebackenes Licht: so viel der Farbe leuchtet von selbst (Räume 1, Deck im Schatten 0,1)
function zusatz(m, k, eigen, licht) {
    m.onBeforeCompile = s => {
        if (licht) lampenEinbauen(s, licht);
        if (eigen) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * ${eigen.toFixed(2)};`);
        if (k) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
\tvec3 gf1 = texture2D(map, vMapUv * .137 + .37).rgb, gf2 = texture2D(map, vMapUv.yx * .041 + .11).rgb, gfm = texture2D(map, vMapUv, 14.).rgb;
\tdiffuseColor.rgb *= clamp(1. + ${k.toFixed(2)} * (dot(gf1 + gf2, vec3(1.)) / max(dot(gfm, vec3(2.)), .01) - 1.), .45, 1.5);
#ifdef USE_ROUGHNESSMAP
\tdiffuseColor.rgb *= 1. + .5 * (texture2D(roughnessMap, vRoughnessMapUv.yx * 5.3).g - texture2D(roughnessMap, vRoughnessMapUv, 14.).g);
#endif`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
\troughnessFactor = clamp(roughnessFactor + .5 * (texture2D(roughnessMap, vRoughnessMapUv.yx * 5.3).g - texture2D(roughnessMap, vRoughnessMapUv, 14.).g), .12, 1.);`); };
    m.customProgramCacheKey = () => `eisen${k}/${eigen}/${licht ? licht.n : 0}`;
}

// Station und Halle speichern ihre Texturkoordinaten mit 16 Bit (packen in werkstatt/eisenhart.py): hier wieder in echte Werte umrechnen
function auspacken(geo) {
    const k = geo.userData.uvMass, uv = geo.attributes.uv; if (!k || !uv) return; const a = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { a[i * 2] = uv.getX(i) * k; a[i * 2 + 1] = uv.getY(i) * k; }
    geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); delete geo.userData.uvMass;
}

// kachel = Meter je UV-Einheit im Modell (außen 2, innen 1, Cockpit 0,5); fels = Kachelgröße des Gesteins in Metern (großer Asteroid: 24); nah = Kachelgröße aller anderen Flächen; fleck = Stärke der großen Flecken;
// licht = Lampen aus raumlicht oder LampenWahl (js/kern/oberflaeche.js), beleuchten nur diese Teile
export function eisenMaterialien(g, { kachel = 2, fels = 2, nah = 2, fleck = 0, eigen = 0, licht = null, innen = kachel < 2 } = {}) {
    const fertig = new Map();
    g.traverse(o => { if (!o.isMesh) return; auspacken(o.geometry); const alle = [].concat(o.material).map(m => {
        if (fertig.has(m)) return fertig.get(m); let n = m; const F = FLAECHEN[m.name], A = ANDERE[m.name];
        if (F && o.geometry.attributes.uv) {
            const [bild, familie, farbe, ns, env] = F, stein = m.name === 'eisen_fels' || m.name === 'eisen_erz', r = kachel / (stein ? fels : nah), fein = stein && fels > 4 ? r * 5 : r, orm = tex(familie + '-orm.jpg', false, fein);
            n = new THREE.MeshStandardMaterial({ name: m.name, map: tex(bild + '.jpg', true, r), normalMap: tex(familie + '-n.jpg', false, fein), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, color: farbe, normalScale: new THREE.Vector2(ns, ns), envMapIntensity: env * (innen ? 0.8 : 1.2), vertexColors: true });
        } else if (A && o.geometry.attributes.uv) { n = pbr(A[0], { repeat: A[2] * kachel / 2, color: A[1], env: A[3] }); n.name = m.name; n.vertexColors = true; }
        if (m.name === 'leucht_bernstein') m.emissiveIntensity = Math.min(m.emissiveIntensity, 1.5);          // Lichtlinien schmal und ruhig, sonst überstrahlen sie die Flächen
        if (n.isFlaeche) { n = m.clone(); n.eigen = eigen; n.lampen = licht; }                              // Metall und Glasrahmen behalten ihre Struktur aus js/kern/oberflaeche.js
        else if ((fleck || eigen || licht) && n.vertexColors) { if (n === m) n = m.clone(); zusatz(n, n.map && F ? fleck : 0, eigen, licht); }
        fertig.set(m, n); return n; }); o.material = alle.length === 1 ? alle[0] : alle; });
    return g;
}
