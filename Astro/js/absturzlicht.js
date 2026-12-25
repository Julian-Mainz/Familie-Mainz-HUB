// Astro räumt auf – Teil 15 (T15-3): Licht im Wrack. Im Inneren der Kormoran ist es stockdunkel, echte Lampen würden aber alle Materialien des Spiels neu übersetzen und ruckeln.
// Deshalb rechnen die Materialien der Absturzstelle ihr Zusatzlicht selbst: die alten Notlichter an der Decke und Astros Helmlampe. Auf dem Boden leuchten beide nur im Schatten (js/gelaende.js, schattenNetz), in der Sonne sähe man sie nicht.
import * as THREE from '../three.module.min.js';
import { truemmerMats } from './truemmer.js';

// Lampen: Rumpfteil, Lage darin, Stärke, f = flackert mit den Leuchten
export const LAMPEN = [[1, 0, 7.2, 9.6, 1, 1], [1, 0, 7.2, 3, 0.8, 0], [1, -1.6, 7.1, -8.4, 1, 1], [0, 0, 7.1, -4.6, 1, 0], [0, -2.5, 6.4, -13, 1, 1], [2, 0, 7.1, 0.8, 1, 1], [2, 1.8, 6.7, 6.6, 0.8, 0]];
export const LICHT = { uLampen: { value: LAMPEN.map(() => new THREE.Vector4(0, -1e6, 0, 0)) }, uHelm: { value: 0 } };
// p = Punkt, n = Normale, beides im Raum der Kamera
export const LICHT_GLSL = `uniform vec4 uLampen[${LAMPEN.length}]; uniform float uHelm;
vec3 wrackLicht(vec3 p, vec3 n){ vec3 s = vec3(0.); for (int i = 0; i < ${LAMPEN.length}; i++) { if (uLampen[i].w <= 0.) continue; vec3 d = (viewMatrix * vec4(uLampen[i].xyz, 1.)).xyz - p; float q = dot(d, d); if (q < 260.) s += vec3(1., .56, .2) * uLampen[i].w * max(0., dot(n, d) / sqrt(q) * .9 + .1) / (1. + q * .11) * (1. - q / 260.); }
  if (uHelm > 0.) { float l = length(p); s += vec3(.86, .95, 1.) * uHelm * (smoothstep(.72, .985, -p.z / l) + .08) * max(.12, dot(n, -p) / l) / (1. + l * l * .012); } return s; }
`;
let M = null;
// Materialien wie bei allen Wracks (js/truemmer.js), nur mit dem Zusatzlicht
export function wrackMats() {
    if (M) return M; M = {}; for (const [n, m] of Object.entries(truemmerMats())) {
        if (n.startsWith('leucht')) { M[n] = m; continue; } const k = M[n] = m.clone(); k.name = n; const alt = m.onBeforeCompile;
        k.onBeforeCompile = (s, r) => { if (alt) alt.call(k, s, r); Object.assign(s.uniforms, LICHT); s.fragmentShader = s.fragmentShader.replace('void main() {', LICHT_GLSL + 'void main() {').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += wrackLicht(-vViewPosition, normal) * mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))), .15);'); };
        const key = m.customProgramCacheKey; k.customProgramCacheKey = () => 'wracklicht' + (key ? key.call(m) : '');
    } return M;
}
// Jedes Bild: rumpf = Gruppen der drei Teile, an = Helmlampe
export function lichtUpdate(rumpf, helm, dt) {
    const flackern = Math.min(1, truemmerMats().leucht_bernstein.emissiveIntensity / 4); LICHT.uHelm.value += ((helm ? 1.15 : 0) - LICHT.uHelm.value) * Math.min(1, dt * 4);
    LAMPEN.forEach(([k, x, y, z, st, f], i) => { const L = LICHT.uLampen.value[i], q = rumpf[k]; if (!q) return; const e = q.g.matrixWorld.elements; L.set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], st * (f ? flackern : 0.7) * 1.5); });
}
