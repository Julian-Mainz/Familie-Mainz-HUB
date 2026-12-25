// Astro räumt auf – Oberflächen mit Struktur (Maßstab für das ganze Spiel): Lack mit Paneelfugen und Gebrauchsspuren, Gussmetall, Stoff, Leder, Gummi, Decks.
// Die Struktur wird im Shader aus der Lage im Modell berechnet (Würfelprojektion in Metern). Modelle brauchen dafür keine Texturkoordinaten und keine eigenen Bilder;
// welches Material welche Struktur bekommt, sagt allein der Materialname (WERKSTOFF). Bilder: tex/erzeugen_flaechen.py (Rot/Grün = Neigung, Blau = Zustand).
// Dazu zwei Dinge für Innenräume: raumlicht() = Lampen, die nur diese Materialien beleuchten (echte Glanzlichter ohne Lichtquellen in der Szene), und eigen = eingebackenes Licht.
import * as THREE from '../../three.module.min.js';
import { tex, KLARLACK } from '../gfx.js';

// Strukturen: [Datei, Meter je Kachel]
export const STRUKTUR = { platte: 4.8, lack: 0.75, gebrauch: 2, deck: 2.4, boden: 2.4, guss: 1.5, buerste: 1, stoff: 0.2, leder: 0.4, gummi: 0.32, zelle: 1.2 };
// Schicht = [Struktur, Tiefe der Neigung, Farbe, Rauheit]; m = große Schicht, o = dasselbe für Flächen, die nach oben zeigen, k = kleine Schicht für die Nähe
const LACK_AUSSEN = { m: ['platte', 1.1, 1.7, 0.9], k: ['lack', 0.4, 0.5, 0.5] }, LACK_INNEN = { m: ['gebrauch', 0.32, 0.8, 1], o: ['boden', 0.6, 0.9, 1], k: ['lack', 0.22, 0.5, 0.5] };
const GUSS = { m: ['gebrauch', 0.28, 1.1, 0.8], k: ['guss', 0.16, 0.5, 0.5] }, STOFF = { m: ['gebrauch', 0.5, 0.5, 0.2], k: ['stoff', 0.8, 1, 0.1] };
// Werkstoff je Materialname (Anfang des Namens genügt): außen und innen. Farbe, Rauheit, Metall und Klarlack stehen in js/ships.js (GLATT) oder in der Modelldatei
const WERKSTOFF = [
    ['haut_depotmetall', { m: ['gebrauch', 0.3, 0.7, 0.8], k: ['guss', 0.16, 0.5, 0.5] }], ['haut_depot', { m: ['platte', 0.9, 1.1, 0.7], k: ['lack', 0.35, 0.5, 0.5] }],
    ['depot_platte', { m: ['gebrauch', 0.22, 0.16, 0.8], o: ['boden', 0.5, 0.8, 1], k: ['lack', 0.22, 0.45, 0.6] }], ['depot_metall', { m: ['gebrauch', 0.18, 0.18, 0.6], k: ['buerste', 0.3, 0.45, 0.8] }],
    ['haut_dunkel', GUSS], ['haut_solar', { m: ['zelle', 0.6, 1, 0.6] }], ['haut_braun', LACK_INNEN], ['haut_', LACK_AUSSEN, LACK_INNEN], ['container_', LACK_AUSSEN, LACK_INNEN], ['innen', GUSS], ['metall_', null, { m: ['buerste', 0.5, 0.8, 0.8], k: ['lack', 0.2, 0.3, 0.4] }],
    ['boden_deck', { m: ['platte', 0.8, 0.7, 0.4], o: ['deck', 0.75, 1, 0.8], k: ['lack', 0.3, 0.4, 0.3] }], ['boden_', { m: ['boden', 0.6, 0.9, 0.9], k: ['lack', 0.2, 0.3, 0.3] }],
    ['stoff_holz', { m: ['gebrauch', 0.5, 0.6, 0.6], k: ['buerste', 0.8, 1.1, 0.3] }], ['stoff_gruen', null], ['stoff_moos', null], ['stoff_', STOFF], ['polster', { m: ['gebrauch', 0.5, 0.6, 0.5], k: ['leder', 0.9, 0.9, 0.5] }],
    ['gummi', { m: ['gebrauch', 0.4, 0.8, 0.4], k: ['gummi', 0.8, 0.9, 0.4] }], ['blech', { m: ['buerste', 0.5, 0.9, 0.7], k: ['lack', 0.2, 0.3, 0.4] }],
];
export function werkstoff(name, innen = false) { const w = WERKSTOFF.find(q => name.startsWith(q[0])); return w ? (innen && w[2]) || w[1] : null; }

// Bis das Bild geladen ist, gilt eine neutrale Fläche. Ohne sie wäre das Material so lange fast schwarz
const NEUTRAL = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); NEUTRAL.needsUpdate = true;
const bild = t => ({ get value() { return t.image ? t : NEUTRAL; } });
const schicht = s => ({ t: bild(tex(`s-${s[0]}.jpg`, false)), v: { value: new THREE.Vector4(1 / STRUKTUR[s[0]], s[1], s[2], s[3]) } });
const KOPF = `
varying vec3 vFp; varying vec3 vFn; uniform sampler2D tFm, tFo, tFk; uniform vec4 uFm, uFo, uFk; uniform float uMass; uniform float uEigen;
vec3 fD = vec3(0.); float fZ = 0., fR = 0.;
void fSchicht(sampler2D t, vec4 s, vec2 uv, vec2 gx, vec2 gy, vec3 ax, vec3 ay, float w) { vec3 q = textureGrad(t, uv * s.x, gx * s.x, gy * s.x).rgb; vec2 h = (q.rg * 2. - 1.) * s.y * w; fD += ax * h.x + ay * h.y; float z = (q.b - .5) * w; fZ += z * s.z; fR -= z * s.w; }
void fEbene(vec2 uv, vec2 gx, vec2 gy, vec3 ax, vec3 ay, float w, bool oben, float fern) { if (w < .06) return; if (oben) fSchicht(tFo, uFo, uv, gx, gy, ax, ay, w); else fSchicht(tFm, uFm, uv, gx, gy, ax, ay, w);
#ifdef FL_NAH
    if (fern < .85) fSchicht(tFk, uFk, uv, gx, gy, ax, ay, w * (1. - fern));
#endif
}
void fRechnen() { vec3 p = vFp * uMass, n = normalize(vFn), w = pow(abs(n), vec3(6.)); w /= w.x + w.y + w.z; w = max(w - .16, 0.); w /= w.x + w.y + w.z; vec3 gx = dFdx(p), gy = dFdy(p); float fern = smoothstep(.08, .3, max(length(gx), length(gy)) * uFk.x);
    fEbene(p.zy, gx.zy, gy.zy, vec3(0., 0., 1.), vec3(0., 1., 0.), w.x, false, fern); fEbene(p.xz, gx.xz, gy.xz, vec3(1., 0., 0.), vec3(0., 0., 1.), w.y, n.y > 0., fern); fEbene(p.xy, gx.xy, gy.xy, vec3(1., 0., 0.), vec3(0., 1., 0.), w.z, false, fern); }
`;
const LAMPEN = n => `
uniform vec3 uLp[${n}]; uniform vec3 uLf[${n}]; uniform float uLw[${n}];`;
const LAMPEN_LICHT = n => `
{ IncidentLight fl; for (int i = 0; i < ${n}; i++) { vec3 v = (viewMatrix * vec4(uLp[i], 1.)).xyz - geometryPosition; float a = length(v), k = clamp(1. - pow(a / uLw[i], 4.), 0., 1.); if (k <= 0.) continue; fl.direction = v / a; fl.color = uLf[i] * k * k / (a * a + .6); fl.visible = true;
    RE_Direct(fl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } }`;

const RUHE = { alt: { value: new THREE.Color() }, z: { value: -1e4 }, glut: { value: new THREE.Color(0) } };
// Lampen (raumlicht) auch in andere Materialien einbauen: in onBeforeCompile aufrufen, L.n gehört in den customProgramCacheKey
export function lampenEinbauen(s, L) { Object.assign(s.uniforms, { uLp: L.p, uLf: L.f, uLw: L.w }); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>\n${LAMPEN_LICHT(L.n)}`).replace('#include <common>', `#include <common>\n${LAMPEN(L.n)}`); }

const mitStruktur = Basis => class extends Basis {
    constructor(p) { super(p); this.isFlaeche = true; this.lack = false; this.naht = null; this.struktur = null; this.mass = 1; this.eigen = 0; this.lampen = null; }
    copy(q) { super.copy(q); this.struktur = q.struktur || null; this.mass = q.mass || 1; this.eigen = q.eigen || 0; this.lampen = q.lampen || null; this.lack = q.lack || false; return this; }
    customProgramCacheKey() { return `fl${this.struktur ? 1 : 0}${KLARLACK.an ? 'n' : ''}${this.lack && this.struktur ? 'l' : ''}${this.lampen ? this.lampen.n : 0}`; }
    onBeforeCompile(s) {
        const S = this.struktur, L = this.lampen; let f = s.fragmentShader; const ein = (nach, code) => { f = f.replace(`#include <${nach}>`, `#include <${nach}>\n${code}`); };
        s.uniforms.uEigen = this.uEigen = { value: this.eigen };
        if (S) { const m = schicht(S.m), o = schicht(S.o || S.m), k = schicht(S.k || S.m); Object.assign(s.uniforms, { tFm: m.t, uFm: m.v, tFo: o.t, uFo: o.v, tFk: k.t, uFk: k.v, uMass: { value: this.mass } }); if (!S.k) k.v.value.set(k.v.value.x, 0, 0, 0);
            s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFp; varying vec3 vFn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFp = position; vFn = normal;');
            ein('color_fragment', 'fRechnen(); diffuseColor.rgb *= clamp(1. + fZ, .25, 1.7);'); ein('roughnessmap_fragment', 'roughnessFactor = clamp(roughnessFactor + fR, .08, 1.);'); ein('normal_fragment_maps', 'normal = normalize(normal + normalize(normalMatrix[0]) * fD.x * faceDirection + normalize(normalMatrix[1]) * fD.y * faceDirection + normalize(normalMatrix[2]) * fD.z * faceDirection);'); }
        // Umlackieren (js/lack.js): vor der Naht (kleineres z) steht noch die alte Farbe, an der Naht glüht der frische Lack. Ohne Umlackierung liegt die Naht weit hinter dem Heck.
        // Steckt in allen Schiffslacken, damit beim Umlackieren kein neuer Shader übersetzt werden muss.
        const naht = S && this.lack; if (naht) { const q = this.naht || RUHE; Object.assign(s.uniforms, { uNahtAlt: q.alt, uNahtZ: q.z, uNahtGlut: q.glut }); }
        ein('emissivemap_fragment', (naht ? 'float nz = vFp.z + .12 * sin(vFp.y * 5. + vFp.x * 3.) - uNahtZ; totalEmissiveRadiance += uNahtGlut * (exp(-abs(nz) * 7.) * 1.1);' : '') + 'totalEmissiveRadiance += diffuseColor.rgb * uEigen;');
        if (naht) f = f.replace('#include <color_fragment>', 'if (vFp.z + .12 * sin(vFp.y * 5. + vFp.x * 3.) < uNahtZ) diffuseColor.rgb = uNahtAlt;\n#include <color_fragment>');
        if (L) { Object.assign(s.uniforms, { uLp: L.p, uLf: L.f, uLw: L.w }); ein('lights_fragment_begin', LAMPEN_LICHT(L.n)); }
        // Glanzlichter von Sonne und Lampen weich begrenzen: glatte Böden sollen glänzen, aber nicht als weiße Fläche ausbrennen
        ein('lights_fragment_end', 'reflectedLight.directSpecular /= 1. + max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b)) / 0.9;');
        s.fragmentShader = f.replace('#include <common>', `#include <common>\n${KLARLACK.an ? '#define FL_NAH\n' : ''}${S ? 'uniform mat3 normalMatrix;' + KOPF : 'uniform float uEigen;'}${naht ? 'uniform vec3 uNahtAlt, uNahtGlut; uniform float uNahtZ;' : ''}${L ? LAMPEN(L.n) : ''}`);
    }
};
export const FlaecheEinfach = mitStruktur(THREE.MeshStandardMaterial), FlaecheLack = mitStruktur(THREE.MeshPhysicalMaterial);

// Material anlegen. o: color, roughness, metalness, env, klarlack; innen = Innenraum (Gebrauchsspuren statt Hüllplatten); mass = Meter je Einheit des Modells
export function flaeche(name, { color, roughness, metalness, env = 0.9, klarlack = 0, innen = false, mass = 1, vertexColors = true }) {
    const an = klarlack && KLARLACK.an, m = new (an ? FlaecheLack : FlaecheEinfach)({ name, color: color ?? 0xffffff, roughness, metalness, envMapIntensity: env, vertexColors }); if (an) { m.clearcoat = klarlack; m.clearcoatRoughness = 0.3; }
    m.struktur = werkstoff(name, innen); m.mass = mass; for (const q of Object.values(m.struktur || {})) tex(`s-${q[0]}.jpg`, false);         // Bilder gleich laden, nicht erst beim ersten Bild mit diesem Material
    return m;
}
// Lampen nur für die Materialien eines Raums: liste = [{ p: Vector3 in Weltkoordinaten, f: Farbe, s: Stärke, w: Reichweite }]. Lagen dürfen sich ändern (o.p.value)
export function raumlicht(liste) { return { n: liste.length, p: { value: liste.map(l => l.p) }, f: { value: liste.map(l => { const c = new THREE.Color(l.f); return new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(l.s); }) }, w: { value: liste.map(l => l.w) } }; }
// Aus einer langen Lampenliste zählen immer die n nächsten, die letzte blendet weich aus. licht gehört in Material.lampen, waehle(pos) läuft je Bild
export class LampenWahl {
    constructor(liste, n = 8) { this.n = Math.min(n, liste.length); this.alle = liste.map(l => { const c = new THREE.Color(l.f); return { p: l.p, w: l.w, v: new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(l.s), d: 0 }; }); this.licht = raumlicht(liste.slice(0, this.n).map(l => ({ ...l, p: l.p.clone() }))); }
    waehle(pos, weich = 6) {
        const L = this.alle, q = this.licht, n = this.n; for (const l of L) l.d = Math.max(0, l.p.distanceTo(pos) - l.w); L.sort((a, b) => a.d - b.d); const grenze = n < L.length ? L[n].d : 0;
        for (let i = 0; i < n; i++) { q.p.value[i].copy(L[i].p); q.f.value[i].copy(L[i].v).multiplyScalar(n < L.length && grenze ? Math.min(1, (grenze - L[i].d) / weich) : 1); q.w.value[i] = L[i].w; }
    }
}
// Lampen eines Innenraums aus dem Modell lesen: Leuchtflächen (leucht_raum, leucht_licht) in Klötzen von feld Metern zusammenfassen, je Klotz eine Lampe etwas unter der Fläche
export function lampenAus(wurzel, { feld = 1.6, namen = ['leucht_raum', 'leucht_licht'], farbe = 0xfff0dc, staerke = 7.5, weite = 7 } = {}) {
    const K = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3(); wurzel.updateMatrixWorld(true);
    wurzel.traverse(o => { if (!o.isMesh || !namen.includes(o.material.name)) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, i = k => ix ? ix.getX(k) : k;
        for (let k = 0; k < n; k += 3) { a.fromBufferAttribute(p, i(k)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, i(k + 1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, i(k + 2)).applyMatrix4(o.matrixWorld);
            m.copy(a).add(b).add(c).divideScalar(3); const f = b.sub(a).cross(c.sub(a)).length() / 4, id = [m.x, m.y, m.z].map(v => Math.floor(v / feld)).join(); const q = K.get(id) || { p: new THREE.Vector3(), f: 0 }; q.p.addScaledVector(m, f); q.f += f; K.set(id, q); } });
    return [...K.values()].filter(q => q.f > 0.004).map(q => ({ p: q.p.divideScalar(q.f).add(new THREE.Vector3(0, -0.22, 0)), f: farbe, s: staerke * Math.min(1.3, Math.max(0.25, Math.sqrt(q.f * 2.2))), w: weite }));
}
