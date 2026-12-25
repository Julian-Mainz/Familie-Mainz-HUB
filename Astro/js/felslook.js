// Astro räumt auf – Aussehen von Asteroiden, Geröll und Erz (Teil 13, T13-3).
// Der Stein hat keine Texturkoordinaten: Die Kacheln (tex/ast-*.jpg) werden im Shader aus den zwei am besten passenden Richtungen aufgelegt, in Metern gemessen und in zwei Größen,
// damit er aus 2 km, aus 20 m und aus 1 m gut aussieht. Die große Form kommt aus Würfelbildern je Form (tex/ast-form*.jpg): Normalen, Verdeckung, Erzadern, Staub.
// Der eigene Schatten wird im Shader aus dem Höhenbild gerechnet, denn die Schattenkarte der Sonne reicht nur 55 m weit.
import * as THREE from '../three.module.min.js';
import { SUN_DIR } from './gfx.js';
import { ERZE } from './daten/erz.js';

const lader = new THREE.TextureLoader(), BASE = new URL('../tex/', import.meta.url).href, KACHEL = {};
const warten = [];
function kachel(name, srgb) {                                               // Zeilen von oben nach unten (flipY aus), dann stimmen die Neigungen ohne Vorzeichenwechsel
    if (KACHEL[name]) return KACHEL[name]; let fertig; warten.push(new Promise(ok => { fertig = ok; }));
    const t = lader.load(BASE + name + '.jpg', fertig, undefined, fertig); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return (KACHEL[name] = t);
}
// Streifen aus sechs Bildern untereinander → Würfelbild
function wuerfel(name) {
    const t = new THREE.CubeTexture(); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
    t.fertig = new Promise(ok => { const b = new Image(); b.onload = () => { const n = b.width; t.images = Array.from({ length: 6 }, (_, k) => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(b, 0, k * n, n, n, 0, 0, n, n); return c; }); t.needsUpdate = true; ok(true); }; b.onerror = () => ok(false); b.src = BASE + name + '.jpg'; });
    return t;
}

export const U = { uSonne: { value: SUN_DIR.clone() }, uZeit: { value: 0 }, uPuls: { value: new THREE.Vector4(0, 0, 0, -1) } };   // uPuls: Ort des Scanners und wie weit die Welle ist (−1 = aus)

const KOPF = /* glsl */`
uniform sampler2D tFels, tFelsN, tStaub, tStaubN, tErz, tErzN; uniform vec3 uErzA, uErzB, uBelA, uBelB, uLichtA, uLichtB; uniform vec3 uWertA, uWertB;
uniform float uZeit; uniform vec4 uPuls; varying vec3 vOrt; varying vec3 vWelt; varying vec3 vObN; varying mat3 vNM;
// zwei Richtungen statt drei: die beiden, die am besten zur Fläche passen
struct Lage { vec2 a, b, ax, ay, bx, by; ivec3 ma, me; vec2 w; vec3 s; };
Lage lage(vec3 p, vec3 dx, vec3 dy, vec3 n) { Lage L; vec3 q = abs(n); L.s = sign(n);
  L.ma = q.x > q.y && q.x > q.z ? ivec3(0,1,2) : q.y > q.z ? ivec3(1,2,0) : ivec3(2,0,1);
  ivec3 mi = q.x < q.y && q.x < q.z ? ivec3(0,1,2) : q.y < q.z ? ivec3(1,2,0) : ivec3(2,0,1); L.me = ivec3(3) - mi - L.ma;
  L.a = vec2(p[L.ma.y], p[L.ma.z]); L.ax = vec2(dx[L.ma.y], dx[L.ma.z]); L.ay = vec2(dy[L.ma.y], dy[L.ma.z]);
  L.b = vec2(p[L.me.y], p[L.me.z]); L.bx = vec2(dx[L.me.y], dx[L.me.z]); L.by = vec2(dy[L.me.y], dy[L.me.z]);
  vec2 w = vec2(q[L.ma.x], q[L.me.x]); w = clamp((w - .5773) / (1. - .5773), 0., 1.); w = pow(w, vec2(.6)); L.w = w / max(w.x + w.y, 1e-4); return L; }
vec3 lies(sampler2D t, Lage L, float k, float v) { return textureGrad(t, L.a * k + v, L.ax * k, L.ay * k).rgb * L.w.x + textureGrad(t, L.b * k + v + .37, L.bx * k, L.by * k).rgb * L.w.y; }
// Neigung als Vektor im Stein, w = Höhe
vec4 neig(sampler2D t, Lage L, float k, float v) { vec3 a = textureGrad(t, L.a * k + v, L.ax * k, L.ay * k).rgb, b = textureGrad(t, L.b * k + v + .37, L.bx * k, L.by * k).rgb; vec3 g = vec3(0.);
  vec2 na = a.rg * 2. - 1., nb = b.rg * 2. - 1.; na /= sqrt(max(1. - dot(na, na), .08)); nb /= sqrt(max(1. - dot(nb, nb), .08));
  g[L.ma.y] += na.x * L.w.x; g[L.ma.z] += na.y * L.w.x; g[L.me.y] += nb.x * L.w.y; g[L.me.z] += nb.y * L.w.y; return vec4(g, a.b * L.w.x + b.b * L.w.y); }
`;
const STEIN = /* glsl */`
uniform float uTon, uWarm, uAder; float fRau, fMet, fVerd, fSchatten; vec3 fNorm, fGlut;
#ifdef FORM
uniform samplerCube tForm, tFormN, tHoehe; uniform vec3 uSonnO; uniform float uR; varying vec3 vRicht;
#endif
`;
const STEIN_FARBE = /* glsl */`
{ vec3 dpx = dFdx(vOrt), dpy = dFdy(vOrt); float fern = length(vViewPosition);
#ifdef FORM
  vec3 ri = normalize(vRicht), nG = normalize(vObN);
  // An steilen Wänden sind die Würfelbilder langgezogen: dort zählt die Fläche selbst, ganz nah auch etwas
  vec3 nO = normalize(mix(nG, textureCube(tFormN, ri).xyz * 2. - 1., smoothstep(.22, .60, dot(nG, ri)) * mix(.72, 1., smoothstep(4., 22., fern)))); vec3 fm = textureCube(tForm, ri).rgb; float verd = fm.r, staub = fm.b, ader = fm.g;
  // Eigenschatten: vom Punkt aus Richtung Sonne gehen und nachsehen, ob Stein im Weg ist
  float schatt = 1.; { vec3 q0 = vRicht + nO * .012; float t = .035; for (int i = 0; i < SCHRITTE; i++) { vec3 q = q0 + uSonnO * t; float l = length(q); schatt = min(schatt, 1. + (l - textureCube(tHoehe, q).r) / (.012 + .05 * t)); t *= 1.52; } }
  fSchatten = clamp(schatt, 0., 1.); fSchatten *= smoothstep(-.02, .10, dot(nO, uSonnO));
#else
  vec3 nG = normalize(vObN), nO = nG; float verd = 1., staub = .25, ader = 0.; fSchatten = 1.;
#ifdef USE_COLOR
  verd = vColor.r;
#endif
#endif
  Lage L = lage(vOrt, dpx, dpy, nG);                                        // die Kacheln richten sich nach dem Netz, nicht nach der Normalenkarte: sonst ziehen sie an Wänden Streifen
  float nahW = 1. - smoothstep(25., 90., fern);
  vec4 gr = neig(tFelsN, L, 1. / GROSS, .0), sn = neig(tStaubN, L, 1. / 4.6, .2); vec3 fa = lies(tFels, L, 1. / GROSS, .0);
  vec4 kl = neig(tFelsN, L, 1. / 1.55, .43); vec3 fk = lies(tFels, L, 1. / 1.55, .43), sa = lies(tStaub, L, 1. / 4.6, .2);
  // Staub liegt in den Vertiefungen des Felses, die Grenze folgt der Höhe
  float st = smoothstep(.38, .62, staub * 1.25 + (.5 - gr.w) * .55 + (sn.w - .3) * .25);
  vec3 fels = fa * mix(vec3(1.), clamp(fk / vec3(.165, .15, .135), .35, 2.2), .55 * nahW + .15);
  vec3 far = mix(fels, sa * 1.05, st);
  // große Flecken, damit sich die Kacheln in der Ferne nicht wiederholen
  float gf = textureGrad(tFels, L.a / 71. + .3, L.ax / 71., L.ay / 71.).g * L.w.x + textureGrad(tFels, L.b / 71. + .7, L.bx / 71., L.by / 71.).g * L.w.y; far *= clamp(.55 + gf * 3.0, .6, 1.5);
  far *= uTon * mix(vec3(.93, .98, 1.06), vec3(1.10, .99, .87), uWarm);
  far = mix(vec3(dot(far, vec3(.3, .55, .15))), far, .62);
  fRau = mix(.90 - .10 * kl.w, .97, st); fMet = 0.; fVerd = verd * mix(1., .62 + .5 * gr.w, .6); far *= .72 + .28 * fVerd;
  vec3 g = mix(gr.xyz * 1.05 + kl.xyz * (.55 * nahW), sn.xyz * .55, st); fGlut = vec3(0.);
#ifdef FORM
  { // Erzadern: im Fels eingewachsenes Erz, Rand folgt dem Korn. Welches der beiden Erze, entscheidet die Lage im Stein
    vec4 en = neig(tErzN, L, 1. / 1.9, .1); vec3 ek = lies(tErz, L, 1. / 1.9, .1); float m = smoothstep(.42, .62, ader * uAder + (en.w - .5) * .55 + (gr.w - .5) * .25) * step(.02, ader) * (1. - st * .85);
    float welch = smoothstep(-.08, .08, sin(ri.x * 5.1 + ri.y * 3.7) + sin(ri.z * 4.3 - ri.y * 2.9) - .35 + (gr.w - .5) * .4); vec3 me = mix(uErzA, uErzB, welch), be = mix(uBelA, uBelB, welch), we = mix(uWertA, uWertB, welch);
    float bel = ek.g * .8; far = mix(far, mix(me * (.35 + ek.r * 1.1), be * (.5 + ek.r * .7), bel), m); fMet = we.x * (1. - bel) * m; fRau = mix(fRau, mix(we.y + .22 * (1. - ek.b), .8, bel), m); g = mix(g, en.xyz * .8, m);
    // Scanner: Welle läuft über den Stein, dahinter leuchten die Adern nach
    float dp = distance(vWelt, uPuls.xyz), an = step(0., uPuls.w), dr = clamp((dp - uPuls.w) / 1.6, -9., 9.), ring = an * exp(-dr * dr) * smoothstep(300., 200., uPuls.w), nach = an * step(dp, uPuls.w) * exp(-max(0., uPuls.w - dp) / 260.);   // begrenzt: weit weg liefe exp() sonst über und das Bild würde schwarz
    vec3 li = mix(uLichtA, uLichtB, welch); fGlut += li * (smoothstep(.25, .7, ader) * nach * 1.1) + vec3(.18, .9, .8) * ring * (.25 + .6 * kl.w); }
#endif
  fNorm = normalize(nO + g * STEIL);
  // schwaches Streulicht vom Mond und von den Nachbarsteinen, damit die Schattenseite lesbar bleibt
  { float m = .55 - .45 * fNorm.y; fGlut += far * vec3(.060, .070, .088) * m * fVerd; }
  diffuseColor.rgb = far; }
`;
const ERZ_FARBE = /* glsl */`
{ vec3 dpx = dFdx(vOrt), dpy = dFdy(vOrt); vec3 nO = normalize(vObN); Lage L = lage(vOrt, dpx, dpy, nO);
  vec4 en = neig(tErzN, L, 1. / KORN, .1), kl = neig(tErzN, L, 1. / (KORN * .29), .6); vec3 ek = lies(tErz, L, 1. / KORN, .1), ef = lies(tErz, L, 1. / (KORN * .29), .6);
  float hoch = vColor.g, tief = 1. - vColor.r, bel = smoothstep(.35, .75, ek.g * BELAG + tief * .55 - hoch * .22 + (ef.g - .5) * .25);
  vec3 me = uErzA * (.42 + .75 * mix(ek.r, ef.r, .35) + .22 * (vColor.b - .5)), be = uBelA * (.55 + .7 * ef.r);
  fSchatten = 1.; fVerd = vColor.r; fMet = uWertA.x * (1. - bel); fRau = clamp(mix(uWertA.y + .20 * (1. - ek.b) - .06 * ef.b, .74, bel), .06, 1.);
  diffuseColor.rgb = mix(me, be, bel) * (.45 + .55 * vColor.r); fNorm = normalize(nO + (en.xyz * .55 + kl.xyz * .30) * KOERNIG);
#ifdef KRISTALL
  // Eis: von innen heraus hell, zur Spitze klarer, am Fuß milchig; Risse im Inneren
  { vec3 v = normalize(vViewPosition), nv = normalize(vNM * nO); float rand = pow(1. - abs(dot(v, nv)), 2.2), innen = lies(tErz, L, 1. / 1.4, .3).r; diffuseColor.rgb = mix(vec3(.62, .80, .88), uErzA * .55, smoothstep(.0, .6, hoch)) * (.5 + .7 * innen);
    fRau = mix(.42, .07, smoothstep(.05, .45, hoch)); fGlut = uLichtA * uWertA.z * (.10 + .55 * innen * innen + .5 * rand) * (.25 + .75 * smoothstep(.0, .5, hoch)) * (.75 + .25 * vColor.r); }
#else
  fGlut = vec3(0.);
#endif
  fGlut += diffuseColor.rgb * vec3(.045, .052, .064) * fVerd;
  // Bohren: der Brocken wird heiß. Scanner: Umriss in der Farbe des Erzes
  { vec3 v = normalize(vViewPosition); float rand = pow(1. - abs(dot(v, normalize(vNM * nO))), 1.6); fGlut += vec3(1., .32, .06) * vGlut.x * vGlut.x * (.25 + 1.6 * smoothstep(.45, .15, en.w)) * 1.6 + uLichtA * vGlut.y * (.12 + 1.1 * rand); } }
`;
// setzt den Kopf und die Farbe in das Standardmaterial ein; Licht, Schatten und Spiegelung bleiben die des Spiels
function einbau(m, kopf, farbe, konst, uni, kennung) {
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, U, uni);
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vOrt; varying vec3 vWelt; varying vec3 vObN; varying mat3 vNM;\n${konst.FORM ? 'varying vec3 vRicht; uniform float uR;' : ''}\n${konst.GLUT ? 'attribute vec2 aGlut; varying vec2 vGlut;' : ''}`)
            .replace('#include <project_vertex>', `#include <project_vertex>
#ifdef USE_INSTANCING
\tmat3 fim = mat3(instanceMatrix); float ig = length(fim[0]); vOrt = position * ig + fract(instanceMatrix[3].xyz * .137) * 13.; vNM = normalMatrix * (fim / ig); vWelt = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
#else
\tvNM = normalMatrix; vWelt = (modelMatrix * vec4(position, 1.)).xyz; vOrt = position${konst.FORM ? ' * uR' : ''};
#endif
\tvObN = normal; ${konst.FORM ? 'vRicht = position; vNM = mat3(modelViewMatrix) / uR;' : ''} ${konst.GLUT ? 'vGlut = aGlut;' : ''}`);
        const def = Object.entries(konst).map(([a, b]) => `#define ${a} ${b}`).join('\n');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${def}\n${KOPF}\n${kopf}`)
            .replace('#include <map_fragment>', farbe).replace('#include <color_fragment>', '')
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRau;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMet;')
            .replace('#include <normal_fragment_maps>', 'normal = normalize(vNM * fNorm);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fGlut;')
            .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tif (UNROLLED_LOOP_INDEX == 0) directLight.color *= fSchatten;'))
            .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fVerd; reflectedLight.indirectSpecular *= fVerd * fVerd;');
    };
    m.customProgramCacheKey = () => 'fels-' + kennung; return m;
}
const F = c => new THREE.Color(c), tafeln = () => ({ tFels: { value: kachel('ast-fels', true) }, tFelsN: { value: kachel('ast-fels-n') }, tStaub: { value: kachel('ast-staub', true) }, tStaubN: { value: kachel('ast-staub-n') }, tErz: { value: kachel('ast-erz') }, tErzN: { value: kachel('ast-erz-n') } });
const erzU = (a, b = a) => ({ uErzA: { value: F(a.look.metall) }, uErzB: { value: F(b.look.metall) }, uBelA: { value: F(a.look.belag) }, uBelB: { value: F(b.look.belag) }, uLichtA: { value: F(a.farbe) }, uLichtB: { value: F(b.farbe) }, uWertA: { value: new THREE.Vector3(...a.look.werte) }, uWertB: { value: new THREE.Vector3(...b.look.werte) } });

const FELS_MITTEL = new THREE.Vector3(.115, .098, .083), STAUB_MITTEL = new THREE.Vector3(.171, .145, .119);   // mittlere Farbe von Fels und Staub nach allen Mischungen (linear), für weit weg
const FORMEN = [];
export function form(k) { return FORMEN[k] || (FORMEN[k] = { n: wuerfel(`ast-form${k}-n`), m: wuerfel(`ast-form${k}-m`), h: null }); }
// Asteroid: eigene Werte je Stein, gemeinsames Programm. Schatten im Shader: auf „Niedrig“ mit weniger Schritten
export function asteroidMaterial(a, hoehe, guete) {
    const f = form(a.form), m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.55 });
    const sonne = SUN_DIR.clone().applyQuaternion(new THREE.Quaternion(...a.q).invert());
    m.userData.u = { ...tafeln(), ...erzU(ERZE.find(e => e.id === a.erze[0]), ERZE.find(e => e.id === a.erze[1])), tForm: { value: f.m }, tFormN: { value: f.n }, tHoehe: { value: hoehe }, uSonnO: { value: sonne }, uR: { value: a.r }, uTon: { value: a.ton }, uWarm: { value: a.warm }, uAder: { value: 1 } };
    return einbau(m, STEIN, STEIN_FARBE, { FORM: 1, GROSS: '9.', STEIL: '.95', SCHRITTE: guete === 'low' ? 5 : 9 }, m.userData.u, 'stein' + (guete === 'low' ? 1 : 0));
}
// Asteroiden weit weg: alle einer Form in einem InstancedMesh (spart je Stein einen Zeichenaufruf). Gleiche Karten, gleiches Licht, nur ohne die feinen Kacheln; der Farbton steht in instanceColor
export const fernFarbe = (a, o = new THREE.Color()) => { const w = a.warm, r = .93 + .17 * w, g = .98 + .01 * w, b = 1.06 - .19 * w; return o.setRGB(r, g, b, THREE.LinearSRGBColorSpace).multiplyScalar(a.ton); };
export function fernMaterial(k, hoehe) {
    const f = form(k), m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, envMapIntensity: 0.55 });
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, { tForm: { value: f.m }, tFormN: { value: f.n }, tHoehe: { value: hoehe }, uSonnW: { value: SUN_DIR.clone().normalize() }, uFels: { value: FELS_MITTEL }, uStaub: { value: STAUB_MITTEL } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uSonnW; varying vec3 vRicht, vSonn; varying mat3 vNM, vNW;')
            .replace('#include <project_vertex>', '#include <project_vertex>\n\tmat3 fim = mat3(instanceMatrix) / length(instanceMatrix[0].xyz); vRicht = position; vNW = fim; vNM = normalMatrix * fim; vSonn = uSonnW * fim;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform samplerCube tForm, tFormN, tHoehe; uniform vec3 uFels, uStaub; varying vec3 vRicht, vSonn; varying mat3 vNM, vNW; float fSchatten; vec3 fNorm, fGlut;')
            .replace('#include <color_fragment>', `{ vec3 ri = normalize(vRicht), nO = normalize(textureCube(tFormN, ri).xyz * 2. - 1.), fm = textureCube(tForm, ri).rgb; float schatt = 1., t = .05;
  for (int i = 0; i < 5; i++) { vec3 q = vRicht + nO * .012 + vSonn * t; float l = length(q); schatt = min(schatt, 1. + (l - textureCube(tHoehe, q).r) / (.012 + .05 * t)); t *= 1.9; }
  fSchatten = clamp(schatt, 0., 1.) * smoothstep(-.02, .10, dot(nO, vSonn)); vec3 far = mix(uFels, uStaub, smoothstep(.30, .70, fm.b)) * vColor; far = mix(vec3(dot(far, vec3(.3, .55, .15))), far, .62) * (.72 + .28 * fm.r * .93) * (1. - .5 * smoothstep(.30, .65, fm.g));
  fNorm = nO; fGlut = far * vec3(.060, .070, .088) * (.55 - .45 * (vNW * nO).y) * fm.r; diffuseColor.rgb = far; }`)
            .replace('#include <normal_fragment_maps>', 'normal = normalize(vNM * fNorm);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fGlut;')
            .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n\t\tif (UNROLLED_LOOP_INDEX == 0) directLight.color *= fSchatten;'));
    };
    m.customProgramCacheKey = () => 'fels-fern'; return m;
}
// loses Geröll (InstancedMesh), eck = Verdeckung steht in den Eckfarben
export function geroellMaterial(eck = false) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: 0.55, vertexColors: eck }), u = { ...tafeln(), ...erzU(ERZE[0]), uTon: { value: 1 }, uWarm: { value: 0.5 }, uAder: { value: 0 } };
    return einbau(m, STEIN, STEIN_FARBE, { GROSS: '3.4', STEIL: '.8' }, u, 'geroell' + (eck ? 1 : 0));
}
const KORN = { eisen: ['1.1', '.9', '.8'], kupfer: ['.8', '1.0', '.9'], titan: ['1.6', '.55', '.35'], platin: ['1.5', '.45', '.3'], helium: ['1.8', '.0', '.25'] };
export function erzMaterial(id) {
    const e = ERZE.find(x => x.id === id), [korn, belag, koernig] = KORN[id], m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, envMapIntensity: id === 'helium' ? 1.3 : 1.15, vertexColors: true });
    return einbau(m, 'float fRau, fMet, fVerd, fSchatten; vec3 fNorm, fGlut; varying vec2 vGlut;', ERZ_FARBE, { GLUT: 1, KORN: korn, BELAG: belag, KOERNIG: koernig, ...(id === 'helium' ? { KRISTALL: 1 } : {}) }, { ...tafeln(), ...erzU(e) }, 'erz-' + id);
}
export const texturenDa = () => Promise.all([...warten, ...FORMEN.filter(Boolean).flatMap(f => [f.n.fertig, f.m.fertig])]);
