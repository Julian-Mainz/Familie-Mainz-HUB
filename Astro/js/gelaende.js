// Astro räumt auf – Teil 15 (T15-1): das echte Gelände des Planeten, mit Bergen und Kratern.
// Gezeichnet wird ein Satz ineinander liegender Gitter rund um die Kamera: in der Nähe Maschen von 1 m, jedes weitere Gitter doppelt so grob und doppelt so groß, bis hinter den Horizont.
// Die Höhen rechnet die Grafikkarte selbst aus der Höhenkarte (js/daten/boden.js), der Rechner muss nur sagen, wo die Gitter liegen. Am Rand geht jedes Gitter nahtlos in das nächste über.
// Die Gitter liegen auf einer Ebene, die den Planeten unter der Kamera berührt (Anker), und werden von dort auf die Kugel geworfen. Gerechnet wird ab dem Anker, sonst reicht die Genauigkeit der Grafikkarte nicht.
import * as THREE from '../three.module.min.js';
import { PLANET, HIER } from './daten/planet.js';
import { LAGEN, VERSATZ, HOEHEN_N, hoehenSetzen, bodenHoehe, platte } from './daten/boden.js';
import { STELLE, GLSL as STELLE_GLSL } from './daten/absturz.js';
import { EBENE, GLSL as EBENE_GLSL } from './daten/ebene.js';
import { POSTEN, GLSL as POSTEN_GLSL, richtung as postenRichtung } from './daten/posten.js';
import { SCHEIN, SCHEIN_GLSL, scheinUniforms, scheinSetzen, scheinAus } from './roverlicht.js';
import { LICHT, LICHT_GLSL } from './absturzlicht.js';

const R = PLANET.r, FEIN = [[4.3, 3.3], [0.9, 0.7]], ALLE = [...LAGEN.map(([g, d]) => [g, d]), ...FEIN], WEIT = 32000, ANKER_WEG = 4000, BERG = 100, TAL = 85, _v = new THREE.Vector3();   // FEIN: Steinchen und Staub, nur im Bild; BERG, TAL: höchster und tiefster Punkt (m, gemessen +96 und −79)
const f1 = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; }, mat = d => `mat2(${f1(Math.cos(d))}, ${f1(Math.sin(d))}, ${f1(-Math.sin(d))}, ${f1(Math.cos(d))})`;

// Gitter mit n × n Maschen um die Mitte, einmal in vier Vierteln (am Boden: was hinter der Kamera liegt, fällt weg) und einmal ganz (aus der Höhe: weniger Zeichenaufrufe); loch: das mittlere Viertel fehlt bis auf einen schmalen Streifen, dort liegt das nächstfeinere
function gitter(n, loch) {
    const P = new Float32Array((n + 1) * (n + 1) * 3), I = [[], [], [], []], h = n / 2, frei = loch ? n / 4 - 1 : 0; let k = 0;
    for (let b = -h; b <= h; b++) for (let a = -h; a <= h; a++) { P[k++] = a; P[k++] = 0; P[k++] = b; }
    for (let b = -h; b < h; b++) for (let a = -h; a < h; a++) {
        if (loch && a >= -frei && a < frei && b >= -frei && b < frei) continue; const i = (b + h) * (n + 1) + a + h; I[(a < 0 ? 0 : 1) + (b < 0 ? 0 : 2)].push(i, i + n + 1, i + 1, i + 1, i + n + 1, i + n + 2);
    }
    const A = new THREE.BufferAttribute(P, 3); return [...I, I.flat()].map(i => { const g = new THREE.BufferGeometry(); g.setAttribute('position', A); g.setIndex(i); return g; });
}

const POSTEN_LICHT = [[0, 3, -10.8, 0], [-5, 2.2, -6, 0], [5, 2.2, 0, 0], [17, 3.4, -12.6, 1], [25.6, 3.4, -20, 1], [20, 3.4, -29.6, 1], [-6, 2.6, -28.6, 0]];       // Lampen des Außenpostens, die den Staub beleuchten: x, Höhe, z, Farbe

export class Gelaende {
    constructor(planet, tex, guete) {
        this.planet = planet; this.da = false; this.n = guete === 'low' ? 64 : 128; this.gruppe = new THREE.Group(); this.gruppe.visible = false; this.gruppe.matrixAutoUpdate = false; this.gruppe.name = 'gelaende'; this.stufen = [];
        this.anker = null; this.achsen = new THREE.Matrix3(); this.basis = new THREE.Matrix4(); this.c = new THREE.Vector3(); const U = planet.boden.material.uniforms, lagen = LAGEN.length, n = this.n;
        this.hoehen = new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RedFormat, THREE.FloatType);
        this.gemeinsam = { tB: U.tB, uSonne: U.uSonne, uAchsen: { value: this.achsen }, tH: { value: this.hoehen }, uKam: { value: new THREE.Vector2() }, uAuge: { value: new THREE.Vector3() }, uV: { value: ALLE.flatMap(() => [0, 1, 2].map(() => new THREE.Vector2())) }, uPlatteO: { value: new THREE.Vector3() }, uPlatte: { value: new THREE.Vector4(0, 1, 2, 0) },
            uStelleO: { value: new THREE.Vector4(0, 0, 0, 0) }, uStelleA: { value: new THREE.Vector3(1, 0, 0) }, uStelleC: { value: new THREE.Vector3(0, 0, 1) },
            uEbene: { value: new THREE.Vector4(0, 0, 0, 0) }, uPosten: { value: new THREE.Vector4(0, 0, 0, 0) }, uPostenL: { value: POSTEN_LICHT.map(() => new THREE.Vector4()) }, ...scheinUniforms() };   // Absturzstelle (js/daten/absturz.js): Mitte ab dem Anker, w = in der Nähe; ihre Achsen x und z. uEbene ist dasselbe für die Helium-Ebene (js/daten/ebene.js), uPosten für den Außenposten (js/daten/posten.js), uPostenL sind seine Lampen am Boden (Lage, Farbe 0 = warm, 1 = violett)
        // Ecke des Gitters → Punkt auf dem Boden, Achsen des Ankers. Braucht auch das zweite Netz für die Schatten
        const kopf = `uniform sampler2D tH; uniform mat3 uAchsen; uniform vec2 uKam, uV[${ALLE.length * 3}]; uniform vec3 uStufe, uPlatteO, uStelleA, uStelleC; uniform vec4 uPlatte, uStelleO, uEbene, uPosten;   // uStufe = Mitte des Gitters (m) und Maschenweite; Landeplatz: Lage, dann Höhe, Radien und wie weit er fertig ist
const float R = ${f1(R)};
${STELLE_GLSL}${EBENE_GLSL}${POSTEN_GLSL}float hol(vec2 q){ q = vec2(q.x, 1. - q.y) * ${f1(HOEHEN_N)} - .5; vec2 i = floor(q), f = q - i; ivec2 a = ivec2(i) & ${HOEHEN_N - 1}, b = (ivec2(i) + 1) & ${HOEHEN_N - 1};
  return mix(mix(texelFetch(tH, a, 0).r, texelFetch(tH, ivec2(b.x, a.y), 0).r, f.x), mix(texelFetch(tH, ivec2(a.x, b.y), 0).r, texelFetch(tH, b, 0).r, f.x), f.y); }
float hoehe(vec3 r, vec3 w, float gr, mat2 D, vec2 a, vec2 b, vec2 c){ vec3 q = r / gr; return dot(w, vec3(w.x > 1e-5 ? hol(a + D * q.zy) : 0., w.y > 1e-5 ? hol(b + D * q.xz) : 0., w.z > 1e-5 ? hol(c + D * q.xy) : 0.)); }
vec3 punkt(vec2 g, out vec3 n, out vec3 r, out float eben){
  vec2 p = uStufe.xy + g * uStufe.z, d = abs(p - uKam) / uStufe.z;
  p -= mod(g, 2.) * uStufe.z * clamp((max(d.x, d.y) - ${f1(n * .3)}) / ${f1(n * .11)}, 0., 1.);          // zum Rand hin rücken die Ecken auf die Maschen des nächsten Gitters
  float q = dot(p, p), len = sqrt(R * R + q), weit = length(p - uKam), h = 0.; n = vec3(p.x, R, p.y) / len; vec3 e = vec3(p.x * R / len, -q * R / (len * (len + R)), p.y * R / len);
  r = uAchsen * e; vec3 w = pow(abs(uAchsen * n), vec3(6.)); w /= w.x + w.y + w.z; float s;
${LAGEN.map(([gr, dr, st], i) => `  s = ${i ? `1. - smoothstep(${f1(gr * n * .039)}, ${f1(gr * n * .078)}, weit)` : '1.'}; if (s > 0.) h += s * ${f1(gr * st)} * hoehe(r, w, ${f1(gr)}, ${mat(dr)}, uV[${i * 3}], uV[${i * 3 + 1}], uV[${i * 3 + 2}]);`).join('\n')}
  float st = 0.; if (uStelleO.w > 0.) { vec3 o = e - uStelleO.xyz; if (dot(o, o) < ${f1(STELLE.weit ** 2)}) h = stelleBoden(h, vec2(dot(o, uStelleA), dot(o, uStelleC)), st); }
  if (uEbene.w > 0.) { float k = ebeneAnteil(e - uEbene.xyz); h = ebeneHoehe(h, k); st = max(st, k * .45); }
  if (uPosten.w > 0.) { float k = postenAnteil(e - uPosten.xyz); h = mix(h, ${f1(POSTEN.h)}, k); st = max(st, k * .6); }
  eben = uPlatte.w * (1. - smoothstep(uPlatte.y, uPlatte.z, length(e - uPlatteO))); h = mix(h, uPlatte.x, eben); eben = max(eben, st); return e + n * h;
}
`, vertexShader = `precision highp float; precision highp sampler2D; varying vec3 vR, vN, vH; varying float vEben;
${kopf}void main(){ vec3 n; vH = punkt(position.xz, n, vR, vEben); vN = uAchsen * n; gl_Position = projectionMatrix * modelViewMatrix * vec4(vH, 1.); }`;
        this.kopf = kopf;
        const L = (i, st) => `lage(vR, w, ${f1(ALLE[i][0])}, ${mat(ALLE[i][1])}, uV[${i * 3}], uV[${i * 3 + 1}], uV[${i * 3 + 2}])`;
        // Farbe und Licht wie die glatte Kugel in js/planet.js, dazu aus der Nähe Fels und Staub
        const fragmentShader = `precision highp float; uniform sampler2D tB, tF; uniform vec3 uSonne, uAuge, uStelleA, uStelleC; uniform vec4 uStelleO, uEbene, uPosten, uPostenL[${POSTEN_LICHT.length}]; uniform mat3 uAchsen; uniform vec2 uV[${ALLE.length * 3}]; varying vec3 vR, vN, vH; varying float vEben;
${STELLE_GLSL}${EBENE_GLSL}${SCHEIN_GLSL}vec4 lage(vec3 r, vec3 w, float gr, mat2 D, vec2 va, vec2 vb, vec2 vd){
  vec3 q = r / gr, a = texture2D(tB, va + D * q.zy).xyz, b = texture2D(tB, vb + D * q.xz).xyz, d = texture2D(tB, vd + D * q.xy).xyz;
  vec2 f = vec2(2., -2.), ga = ((a.xy - .5) * f) * D, gb = ((b.xy - .5) * f) * D, gd = ((d.xy - .5) * f) * D;
  return vec4(vec3(0., ga.y, ga.x) * w.x + vec3(gb.x, 0., gb.y) * w.y + vec3(gd.x, gd.y, 0.) * w.z, dot(vec3(a.z, b.z, d.z), w) - .5);
}
void main(){
  vec3 n = normalize(vN), w = pow(abs(n), vec3(6.)); w /= w.x + w.y + w.z; vec3 V = uAchsen * (uAuge - vH); float weit = length(V); V /= weit;
  vec4 A = ${L(0)}, B = ${L(1)}, C = ${L(2)};
  vec3 g = A.xyz * .55 + B.xyz * .55 + C.xyz * .48; float h = A.w * .75 + B.w * .5 + C.w * .4;
  #if LAGEN > 3
  vec4 E = ${L(3)}; g += E.xyz * .42; h += E.w * .35;
  #endif
  vec3 mn = vR + ${'uMitteR'}; float meer = smoothstep(-.10, .13, gross(mn, w) + A.w * .35);
  g *= mix(.62, 1.08, meer); float k1 = 1. - smoothstep(250., 1100., weit), k2 = 1. - smoothstep(45., 240., weit), k3 = 1. - smoothstep(7., 40., weit), fl = 0.;
  if (k1 > 0.) { vec4 F = ${L(4)}; g += F.xyz * .30 * k1; h += F.w * .35 * k1; }
  g *= 1. - vEben * .85; h *= 1. - vEben * .5;                                                              // auf dem Landeplatz ist der Boden glatt gedrückt
  if (k2 > 0.) { vec4 D = ${L(5)}; g += D.xyz * .30 * k2; h += D.w * .4 * k2; vec3 q = vR / 2.6; fl = dot(texture2D(tF, q.zy).rgb * w.x + texture2D(tF, q.xz).rgb * w.y + texture2D(tF, q.xy).rgb * w.z, vec3(.33)); }
  if (k3 > 0.) { vec4 Q = ${L(6)}; g += Q.xyz * .30 * k3; h += Q.w * .45 * k3; }
  // Schleifspur an der Absturzstelle: ihre Wände fangen eigenes Licht, in der Rinne liegt Ruß und frischer, dunkler Boden
  float russ = 0.; if (uStelleO.w > 0.) { vec3 o = vH - uStelleO.xyz; if (dot(o, o) < ${f1(STELLE.weit ** 2)}) { vec2 p = vec2(dot(o, uStelleA), dot(o, uStelleC)); float t = stelleSpur(p), sr = h * 3.;
    vec2 dt = vec2(stelleSpur(p + vec2(.4, 0.)) - t, stelleSpur(p + vec2(0., .4)) - t) / .4; g += uAchsen * (uStelleA * dt.x + uStelleC * dt.y); russ = clamp(-t / ${f1(STELLE.spur.tief)}, 0., 1.) * (.62 + .3 * clamp(sr, -1., 1.)); } }
  vec3 N = normalize(n - (g - n * dot(g, n)));
  float tag = dot(n, uSonne), s = dot(N, uSonne), l = (s + sqrt(s * s + .012)) * .5 * smoothstep(-.06, .10, tag), v = max(dot(N, V), .0);
  vec3 farbe = mix(vec3(.118, .119, .128), vec3(.300, .287, .268), meer) * (1. + h * 1.5) * mix(1., .55 + fl * 1.5, .35 * k2) * (1. - russ * .72);
  // Helium-Ebene: feiner heller Staub in Schlieren, darin glitzern Eiskörnchen, wenn man nah ist
  if (uEbene.w > 0.) { float k = ebeneAnteil(vH - uEbene.xyz); if (k > 0.) { float sl = smoothstep(-.25, .3, B.w * .8 + C.w * 1.1 + h * .25); farbe = mix(farbe, mix(vec3(.150, .172, .196), vec3(.262, .312, .352), sl) * (1. + h * .8) * mix(1., .6 + fl * 1.3, .3 * k2), k * .92);
    if (k3 > 0.) { vec3 z = floor(vR * 38.); float gl = fract(sin(dot(z, vec3(12.9898, 78.233, 37.719))) * 43758.5453); farbe += vec3(.5, .85, 1.) * step(.9965, gl) * k * k3 * k3 * (.25 + .75 * step(.5, fract(gl * 917. + dot(V, vec3(3.1, 5.3, 4.7))))) * 1.6; } } }
  float mond = l * mix(1., 2. / max(l + v, .28) * .62, .55);
  vec3 col = farbe * (mond * vec3(1., .955, .885) * 1.75 + vec3(.022, .026, .036) + vec3(1., .93, .80) * 2.1 * schein(vH, n) * (1. - .75 * min(1., l * 1.6)) * max(.35, 1. + dot(N - n, normalize(uScheinP.xyz - vH)) * 1.6));
  if (uPosten.w > 0. && weit < 700.) for (int i = 0; i < ${POSTEN_LICHT.length}; i++) { vec3 d = uPostenL[i].xyz - vH; float q = dot(d, d); if (q < 400.) col += farbe * mix(vec3(1., .62, .28), vec3(.62, .36, 1.), uPostenL[i].w) * 1.5 * max(0., dot(n, d) / sqrt(q) + .15) / (1. + q * .07) * (1. - q / 400.); }   // Lampen des Außenpostens
  gl_FragColor = vec4(max(col, 0.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
        // Die ganz große Lage (31 km, dunkle Ebenen) braucht keine Genauigkeit, sie rechnet mit der Lage ab Mittelpunkt
        const FS = fragmentShader.replace('void main(){', `uniform vec3 uMitteR;
float gross(vec3 p, vec3 w){ mat2 D = ${mat(1.2)}; vec3 q = p / 31000.; return dot(vec3(texture2D(tB, D * q.zy + 1.2).z, texture2D(tB, D * q.xz + 1.2 * 1.7).z, texture2D(tB, D * q.xy + 1.2 * 2.3).z), w) - .5; }
void main(){`);
        Object.assign(this.gemeinsam, { uMitteR: { value: new THREE.Vector3() }, tF: { value: tex('ast-fels.jpg', false) } });
        const voll = gitter(n, false), ring = gitter(n, true); this.formen = { voll, ring };
        for (let c = 1; ; c *= 2) {
            const mat = new THREE.ShaderMaterial({ defines: { LAGEN: guete === 'low' ? 3 : 4 }, uniforms: { ...this.gemeinsam, uStufe: { value: new THREE.Vector3(0, 0, c) } }, vertexShader, fragmentShader: FS });
            const teile = ring.map(g => { const m = new THREE.Mesh(g, mat); m.boundingSphere = new THREE.Sphere(); m.matrixAutoUpdate = false; this.gruppe.add(m); return m; }); this.stufen.push({ c, mat, teile }); if (c * n / 2 >= WEIT) break;
        }
    }
    // Zweites Netz genau auf dem Boden, das nur Schatten zeigt: Der Planet liegt in einer eigenen Szene, Schiff, Steine und Astro werfen ihren Schatten in der Welt der Stationen
    schattenNetz() {
        const m = new THREE.ShadowMaterial({ color: 0x030409, opacity: 0.84, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), kopf = this.kopf, U = this.gemeinsam, st = this.stufen[0].mat.uniforms.uStufe;
        m.onBeforeCompile = s => { for (const k of ['tH', 'uAchsen', 'uKam', 'uV', 'uPlatteO', 'uPlatte', 'uStelleO', 'uStelleA', 'uStelleC', 'uEbene', 'uPosten', 'uScheinP', 'uScheinR']) s.uniforms[k] = U[k]; s.uniforms.uStufe = st; Object.assign(s.uniforms, LICHT); s.fragmentShader = 'varying vec3 vLp, vLn, vSp, vSn;\n' + s.fragmentShader.replace('void main() {', SCHEIN_GLSL + LICHT_GLSL + 'void main() {').replace('vec4( color,', 'vec4( color + wrackLicht(vLp, normalize(vLn)) * vec3(.2, .192, .18) + schein(vSp, normalize(vSn)) * vec3(.42, .39, .335),');   // im Schatten leuchten Helmlampe und Notlichter
            s.vertexShader = 'precision highp sampler2D; varying vec3 vLp, vLn, vSp, vSn;\n' + s.vertexShader.replace('void main() {', kopf + 'void main() {\nvec3 bn, br; float be; vec3 bp = punkt(position.xz, bn, br, be);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = bn;').replace('#include <begin_vertex>', 'vec3 transformed = bp; vSp = bp; vSn = bn; vLp = (modelViewMatrix * vec4(bp, 1.)).xyz; vLn = normalMatrix * bn;'); };
        const o = this.schatten = new THREE.Mesh(this.formen.voll[4], m); o.name = 'bodenschatten'; o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = -5; o.visible = false; return o;
    }
    // Höhenkarte holen. Bis sie da ist (oder wenn sie fehlt), bleibt der Planet die glatte Kugel
    laden() {
        return this.geladen || (this.geladen = fetch(new URL('../modelle/planet-hoehe.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('Höhenkarte ' + r.status); return r.arrayBuffer(); }).then(b => {
            const H = hoehenSetzen(b), t = new THREE.DataTexture(H, HOEHEN_N, HOEHEN_N, THREE.RedFormat, THREE.FloatType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; this.gemeinsam.tH.value = t; this.hoehen.dispose(); this.hoehen = t; this.da = true; this.gruppe.visible = true; this.planet.boden.visible = false;
        }).catch(e => console.warn('Gelände fehlt, der Planet bleibt glatt', e)));
    }
    // Neuer Anker: Ebene, die den Planeten in Richtung a berührt (Rahmen des Depots)
    ankern(a) {
        const n = this.anker = a.clone().normalize(), x = new THREE.Vector3(1, 0, 0), z = new THREE.Vector3(); if (Math.abs(n.x) > 0.8) x.set(0, 0, 1); x.addScaledVector(n, -x.dot(n)).normalize(); z.crossVectors(x, n); this.achsen.set(x.x, n.x, z.x, x.y, n.y, z.y, x.z, n.z, z.z); this.basis.makeBasis(x, n, z); this.x = x; this.z = z;
        const V = this.gemeinsam.uV.value, P = n.clone().multiplyScalar(R), bruch = v => v - Math.floor(v); this.gemeinsam.uMitteR.value.copy(P);
        ALLE.forEach(([g, d], i) => { const c = Math.cos(d), s = Math.sin(d); [[P.z, P.y], [P.x, P.z], [P.x, P.y]].forEach(([a, b], k) => V[i * 3 + k].set(bruch((c * a - s * b) / g + d * VERSATZ[k]), bruch((s * a + c * b) / g + d * VERSATZ[k]))); });
    }
    // Vor jedem Bild des Planeten: Gitter unter die Kamera legen
    richten(cam) {
        if (!this.da) return; const pl = this.planet, c = this.c.setFromMatrixPosition(cam.matrixWorld).sub(HIER.mitte).applyQuaternion(pl.welt), weit = c.length(); let t = this.anker ? c.dot(this.anker) : 0, u = 0, v = 0;   // c = Kamera ab Mittelpunkt, Rahmen des Depots
        if (t > 0) { u = R * c.dot(this.x) / t; v = R * c.dot(this.z) / t; } if (t <= 0 || Math.hypot(u, v) > ANKER_WEG) { this.ankern(c); t = weit; u = v = 0; }
        const G = this.gemeinsam; G.uKam.value.set(u, v); G.uAuge.value.set(c.dot(this.x), t - R, c.dot(this.z));
        const P = platte(), O = G.uPlatteO.value; if (P && P.k > 0) { _v.set(P.x, P.y, P.z).multiplyScalar(R); O.set(_v.dot(this.x), _v.dot(this.anker) - R, _v.dot(this.z)); G.uPlatte.value.set(P.h, P.r1, P.r2, P.k); } else G.uPlatte.value.w = 0;
        const S = STELLE, um = (v, o) => { _v.fromArray(v); return o.set(_v.dot(this.x), _v.dot(this.anker), _v.dot(this.z)); }; if (_v.fromArray(S.n).dot(c) / weit > 0.985) { um(S.a, G.uStelleA.value); um(S.c, G.uStelleC.value); _v.fromArray(S.n).multiplyScalar(R); G.uStelleO.value.set(_v.dot(this.x), _v.dot(this.anker) - R, _v.dot(this.z), 1); } else G.uStelleO.value.w = 0;   // näher als rund 4 km
        if (_v.fromArray(EBENE.n).dot(c) / weit > 0.94) { _v.multiplyScalar(R); G.uEbene.value.set(_v.dot(this.x), _v.dot(this.anker) - R, _v.dot(this.z), 1); } else G.uEbene.value.w = 0;   // näher als rund 8 km
        if (_v.fromArray(POSTEN.n).dot(c) / weit > 0.94) { const lege = (o, w) => o.set(_v.dot(this.x), _v.dot(this.anker) - R, _v.dot(this.z), w); _v.multiplyScalar(R); lege(G.uPosten.value, 1); POSTEN_LICHT.forEach(([x, y, z, w], i) => { const q = postenRichtung(x, z); _v.set(q.x, q.y, q.z).multiplyScalar(R + POSTEN.h + y); lege(G.uPostenL.value[i], w); }); } else G.uPosten.value.w = 0;
        const hoch = Math.max(1, weit - R - bodenHoehe(c.x, c.y, c.z)), erste = Math.min(this.stufen.length - 3, Math.max(0, Math.floor(Math.log2(hoch / 60)))); this.erste = erste;
        // Weiter als bis hierher sieht man nicht einmal einen Berg über den Horizont ragen
        const sicht = Math.sqrt(2 * R * Math.max(0, weit - R + TAL)) + Math.sqrt(2 * R * (BERG + TAL)), n = this.n, e = (x, z, o) => { const q = x * x + z * z, l = Math.sqrt(R * R + q); return o.set(x * R / l, -q * R / (l * (l + R)), z * R / l); };
        this.stufen.forEach(({ c: w, mat, teile }, i) => {
            const nah = hoch < 300, an = i >= erste && (i === erste || w * (n / 4 - 2) < sicht), x = Math.round(u / (2 * w)) * 2 * w, z = Math.round(v / (2 * w)) * 2 * w, k = n * w / 2; mat.uniforms.uStufe.value.set(x, z, w);
            teile.forEach((m, j) => { m.visible = an && nah === j < 4; if (!m.visible) return; m.geometry = (i === erste ? this.formen.voll : this.formen.ring)[j]; if (j > 3) { e(x, z, m.boundingSphere.center); m.boundingSphere.radius = BERG + 10 + e(x + k, z + k, _v).distanceTo(m.boundingSphere.center); return; } const a = j & 1 ? 1 : -1, b = j & 2 ? 1 : -1, S = m.boundingSphere; e(x + a * k / 2, z + b * k / 2, S.center); S.radius = BERG + 10 + Math.max(e(x, z, _v).distanceTo(S.center), e(x + a * k, z + b * k, _v).distanceTo(S.center), e(x + a * k, z, _v).distanceTo(S.center), e(x, z + b * k, _v).distanceTo(S.center)); });
        });
        const M = this.gruppe.matrix.makeRotationFromQuaternion(pl.boden.quaternion).multiply(this.basis), a = c.copy(this.anker).multiplyScalar(R).applyQuaternion(pl.boden.quaternion).add(HIER.mitte); M.setPosition(a); this.gruppe.updateMatrixWorld(true); this.hoch = hoch; scheinSetzen(G, SCHEIN.an ? scheinAus(M) : M);
        if (this.schatten) { const o = this.schatten; o.visible = hoch < 60; if (o.visible) { o.matrix.copy(M); o.matrixWorld.copy(M); } }
    }
}
