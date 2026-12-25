// Astro räumt auf – Teil 15 (T15-5): Scheinwerfer des Rovers. Echte Lampen würden alle Materialien des Spiels neu übersetzen, deshalb rechnen Gelände (js/gelaende.js) und Steine (js/steine.js) den Lichtkegel selbst.
// js/rover.js setzt Lage und Richtung in der Welt, die Shader bekommen beides in ihren eigenen Achsen.
import * as THREE from '../three.module.min.js';

export const SCHEIN = { p: new THREE.Vector3(), r: new THREE.Vector3(0, 0, 1), an: 0 };
export const scheinUniforms = () => ({ uScheinP: { value: new THREE.Vector4(0, 0, 0, 0) }, uScheinR: { value: new THREE.Vector3(0, 0, 1) } });
// p = Punkt am Boden, n = Normale, beides in den Achsen der Uniforms. Flach treffendes Licht zählt mehr als in echt, sonst bliebe der Boden vor dem Rover dunkel
export const SCHEIN_GLSL = `uniform vec4 uScheinP; uniform vec3 uScheinR;
float schein(vec3 p, vec3 n){ if (uScheinP.w <= 0.) return 0.; vec3 d = p - uScheinP.xyz; float l = length(d); if (l > 95.) return 0.; d /= max(l, .01);
  return uScheinP.w * smoothstep(.80, .975, dot(d, uScheinR)) * (.22 + .78 * sqrt(max(dot(n, -d), 0.))) / (1. + l * l * .0045) * (1. - smoothstep(55., 95., l)); }
`;
// um = Abbildung Welt → Achsen des Shaders
const _m = new THREE.Matrix4();
export function scheinSetzen(U, um) { const P = U.uScheinP.value; if (!SCHEIN.an) { P.w = 0; return; } const v = U.uScheinR.value.copy(SCHEIN.p).applyMatrix4(um); P.set(v.x, v.y, v.z, SCHEIN.an); U.uScheinR.value.copy(SCHEIN.r).transformDirection(um); }
export const scheinAus = M => _m.copy(M).invert();
