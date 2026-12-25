// Astro räumt auf – Grafik: Erde, Planet, Sternenhimmel mit Milchstraße, Sonne mit Blendung, Spiegelungen, Schatten, Nachbearbeitung (Glühen, Kantenglättung).
// Aufbau in vier Schichten: ferne Szene (Himmel, Erde, Sonne) → der große Planet (js/planet.js) → nahe Szene (Station, Schrott, Drohnen) → Werkzeug in der Hand.
import * as THREE from '../three.module.min.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from '../vendor/postprocessing/Pass.js';
import { rng } from './world.js';
import { Planet } from './planet.js';
import { PLANET, verdeckt } from './daten/planet.js';

export const SUN_DIR = new THREE.Vector3(0.62, 0.32, -0.71).normalize();
export const EARTH_R = 6000, EARTH_C = new THREE.Vector3(0, -8700, 0);
export const MANAGER = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(MANAGER), _s = new THREE.Vector3();
const BASE = new URL('../tex/', import.meta.url).href;
const cache = {}, QUELLEN = {}, WARTEN = new Map();
// Sind alle Bilder dieser Teile da?
export function texturenGeladen(...wurzeln) { const L = new Set(); for (const w of wurzeln) if (w) w.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) { const t = m[k], f = t && t.isTexture && WARTEN.get(t.source); if (f) L.add(f); } }); return Promise.all(L); }
export function tex(name, srgb = true, repeat = 1, versatz = 0) {
    const key = name + srgb + repeat + '@' + versatz; if (cache[key]) return cache[key];
    // T14-5: dieselbe Datei mit anderer Kachelgröße teilt sich das Bild und liegt nur einmal auf der Grafikkarte
    let t, q = QUELLEN[name]; if (!q) { q = QUELLEN[name] = { mit: [] }; q.fertig = new Promise(ok => { t = loader.load(BASE + name, () => { q.da = true; for (const m of q.mit) m.version++; ok(); }, undefined, ok); }); q.source = t.source; WARTEN.set(t.source, q.fertig); } else { t = new THREE.Texture(); t.source = q.source; if (q.da) t.version = 1; else q.mit.push(t); }
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.offset.set(versatz, versatz); t.anisotropy = 8;
    return (cache[key] = t);
}
// PBR-Material aus einer Textur-Familie (name.jpg, name-n.jpg, name-orm.jpg)
// T4-4: o.klarlack = [Stärke, Rauheit] → Lack mit glänzender Klarlack-Schicht (ab Grafikstufe „Mittel“)
export const KLARLACK = { an: true };
const NS = { metall: 0.25 };                                              // Bürststriche im Metall: volle Stärke gab grobe schwarz-weiße Streifen auf Türrahmen, Pfeilern und Scheiben
export function pbr(name, o = {}) {
    const rep = o.repeat || 1, off = o.offset || 0, orm = tex(name + '-orm.jpg', false, rep, off);
    const kl = o.klarlack && KLARLACK.an, Art = kl ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const m = new Art({ map: tex(name + '.jpg', true, rep, off), normalMap: tex(name + '-n.jpg', false, rep, off), roughnessMap: orm, metalnessMap: orm, aoMap: o.ao ? orm : null, aoMapIntensity: 0.8,
        roughness: o.rough ?? 1, metalness: o.metal ?? 1, color: o.color ?? 0xffffff, envMapIntensity: o.env ?? 1, normalScale: new THREE.Vector2(o.ns ?? NS[name] ?? 1, o.ns ?? NS[name] ?? 1), side: o.side ?? THREE.FrontSide });
    if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
    m.userData.textur = name;
    if (kl) { m.clearcoat = o.klarlack[0]; m.clearcoatRoughness = o.klarlack[1]; }
    return m;
}

// Deckel fürs Glühen: Sonnenglanz auf Lack und Platten ist hundertmal heller als eine Lampe und legte sonst einen weißen Schleier über die halbe Station
const BLOOM_DECKEL = 2.5;   // heller zählt fürs Glühen nichts (Lampen liegen bei 2 bis 5)
export function gluehDeckel(m) {
    m.uniforms.uDeckel = { value: BLOOM_DECKEL };
    m.fragmentShader = m.fragmentShader.replace('void main()', 'uniform float uDeckel;\nvoid main()').replace('gl_FragColor = mix( outputColor, texel, alpha );', 'gl_FragColor = mix( outputColor, vec4( texel.rgb * min( 1., uDeckel / max( v, 1e-4 ) ), texel.a ), alpha );');
}
const LOGV = ''; // (ferne Szene hat eine eigene Kamera mit großem Sichtbereich – keine logarithmische Tiefe nötig)

export class Gfx {
    constructor(canvas, settings) {
        const q = this.q = settings.quality; KLARLACK.an = q !== 'low'; this.envNutzer = new Set();
        const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q === 'low', powerPreference: 'high-performance', stencil: false });
        r.setPixelRatio(Math.min(devicePixelRatio, q === 'high' ? 2 : q === 'mid' ? 1.25 : 1));
        r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
        r.shadowMap.enabled = q !== 'low'; r.shadowMap.type = THREE.PCFSoftShadowMap;
        this.far = new THREE.Scene(); this.farCam = new THREE.PerspectiveCamera(settings.fov, 1, 5, 60000);
        this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 26000);
        this.planet = new Planet(SUN_DIR, tex, q); this.planet.spiegelt(this.scene); this.weltCam = this.camera;   // T14-1
        this.buildSky(); this.buildEarth(); this.buildSun(); this.buildLights(); this.buildEnv();
        if (q !== 'low') this.buildComposer();
        addEventListener('resize', () => this.resize()); this.resize();
    }
    // ---------- Sternenhimmel: einmal in eine Würfeltextur gezeichnet ----------
    buildSky() {
        const sky = new THREE.Scene(), R = 1000, r = rng(9001);
        const G = new THREE.Vector3(0.28, 0.86, -0.42).normalize();          // Achse der Milchstraße
        sky.add(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uG: { value: G } },
            vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: `uniform vec3 uG; varying vec3 vD;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n3(p); p*=2.07; a*=.5; } return s; }
void main(){
  vec3 d = normalize(vD); float b = dot(d, uG);
  float band = exp(-b*b*18.);
  vec3 core = normalize(cross(uG, vec3(0.,0.,1.))); float c = max(dot(d, core), 0.); float bulge = pow(c, 6.) * exp(-b*b*9.);
  float dust = fbm(d*6.5); float fine = fbm(d*22.);
  float lanes = smoothstep(.42,.7, fbm(d*9. + 3.)) * exp(-b*b*60.);
  float glow = band * (.35 + dust*.9) * (1. - lanes*.85) + bulge * 1.4;
  vec3 col = mix(vec3(.55,.6,.85), vec3(1.,.82,.62), clamp(bulge*2.+c*.3,0.,1.)) * glow * (.6 + fine*.6) * .085;
  col += vec3(.25,.12,.35) * smoothstep(.55,.85, fbm(d*3.1+7.)) * .03 + vec3(.05,.12,.2) * smoothstep(.6,.9, fbm(d*2.3+1.)) * .025;
  gl_FragColor = vec4(col, 1.); }` })));
        // Sterne: viele schwache, wenige helle, gehäuft entlang der Milchstraße
        const N = 26000, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), c = new THREE.Color(), v = new THREE.Vector3();
        for (let i = 0; i < N; i++) {
            v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); if (r() < 0.45) { v.addScaledVector(G, -v.dot(G) * (0.85 + r() * 0.15)).normalize(); }
            pos.set([v.x * R * 0.98, v.y * R * 0.98, v.z * R * 0.98], i * 3);
            const m = Math.pow(r(), 9); size[i] = 0.8 + m * 4.5; const t = r();
            c.setRGB(...(t < 0.15 ? [0.75, 0.82, 1] : t < 0.7 ? [1, 0.97, 0.92] : t < 0.9 ? [1, 0.88, 0.7] : [1, 0.72, 0.55])).multiplyScalar(0.35 + m * 2.2 + r() * 0.3); col.set([c.r, c.g, c.b], i * 3);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
        sky.add(new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
            vertexShader: 'attribute float size; varying vec3 vC; void main(){ vC = color; gl_PointSize = size; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'varying vec3 vC; void main(){ vec2 p = gl_PointCoord*2.-1.; float d = dot(p,p); float a = exp(-d*4.); gl_FragColor = vec4(vC*a, a); }' })));
        const size2 = this.q === 'high' ? 2048 : 1024;                       // Grafikspeicher sparen: nur „Hoch“ in voller Auflösung und Farbtiefe
        const rt = new THREE.WebGLCubeRenderTarget(size2, { type: this.q === 'high' ? THREE.HalfFloatType : THREE.UnsignedByteType, colorSpace: this.q === 'high' ? THREE.NoColorSpace : THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter });
        const cc = new THREE.CubeCamera(1, 2000, rt); this.renderer.toneMapping = THREE.NoToneMapping; cc.update(this.renderer, sky); this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.far.background = rt.texture; this.skyTex = rt.texture; this.skyScene = sky;
    }
    // ---------- Erde mit Wolken, Lichtern auf der Nachtseite, Meeresglanz und Atmosphäre ----------
    buildEarth() {
        const S = SUN_DIR, seg = this.q === 'low' ? 96 : 192;
        const common = { uSun: { value: S }, uTime: { value: 0 } }; this.earthU = common;
        const earth = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R, seg, seg / 2), new THREE.ShaderMaterial({
            uniforms: { ...common, tDay: { value: tex('erde-tag.jpg') }, tNight: { value: tex('erde-nacht.jpg') }, tNorm: { value: tex('erde-normal.jpg', false) }, tSpec: { value: tex('erde-wasser.jpg', false) }, tCloud: { value: tex('erde-wolken.jpg', false) } },
            vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
            fragmentShader: `uniform sampler2D tDay, tNight, tNorm, tSpec, tCloud; uniform vec3 uSun; uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 N = normalize(vN); vec3 T = normalize(cross(vec3(0.,1.,0.), N) + 1e-5); vec3 B = cross(N, T);
  vec3 tn = texture2D(tNorm, vUv).xyz*2.-1.; vec3 Np = normalize(T*tn.x*.8 + B*tn.y*.8 + N*tn.z);
  vec3 V = normalize(cameraPosition - vW); float sd = dot(N, uSun); float day = smoothstep(-.12, .22, sd);
  vec3 alb = texture2D(tDay, vUv).rgb; float water = texture2D(tSpec, vUv).r;
  float cs = texture2D(tCloud, vUv + vec2(uTime*.0000035 - .0015, .0008)).r;              // Wolkenschatten
  float lam = max(dot(Np, uSun), 0.);
  vec3 col = alb * lam * (1. - cs*.45) * 1.25;
  vec3 H = normalize(uSun + V); col += vec3(1.,.93,.82) * pow(max(dot(N,H),0.), 90.) * water * 1.6 * day;
  vec3 lights = texture2D(tNight, vUv).rgb; col += lights * vec3(1.,.8,.55) * 2.2 * (1.-day) * (1.-cs*.8);
  float rim = pow(1. - max(dot(N, V), 0.), 2.6); col = mix(col, vec3(.32,.55,1.)*(.1+day*1.1), rim*.75);
  col += vec3(1.,.45,.2) * smoothstep(.25,0.,abs(sd)) * rim * .25;                       // Dämmerungssaum
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
        earth.position.copy(EARTH_C); earth.rotation.y = 2.4; this.far.add(earth); this.earth = earth;
        const clouds = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R * 1.0045, seg, seg / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
            uniforms: { ...common, tCloud: { value: tex('erde-wolken.jpg', false) } },
            vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
            fragmentShader: `uniform sampler2D tCloud; uniform vec3 uSun; uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vec3 N = normalize(vN); float a = texture2D(tCloud, vUv + vec2(uTime*.0000035, 0.)).r; float sd = dot(N, uSun); float l = smoothstep(-.1,.35, sd);
  vec3 V = normalize(cameraPosition - vW); float rim = pow(1. - max(dot(N,V),0.), 3.);
  vec3 c = vec3(.92,.94,.97) * (.015 + l*.9) + vec3(1.,.5,.25)*smoothstep(.2,0.,abs(sd))*.3; gl_FragColor = vec4(c, smoothstep(.08,.9,a)*.85*(1.-rim*.5));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
        clouds.position.copy(EARTH_C); clouds.rotation.y = 2.4; this.far.add(clouds); this.clouds = clouds;
        const atm = new THREE.Mesh(new THREE.SphereGeometry(EARTH_R * 1.035, 128, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
            uniforms: { uSun: { value: S }, uC: { value: EARTH_C }, uR: { value: EARTH_R } },
            vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
            fragmentShader: `uniform vec3 uSun; uniform vec3 uC; uniform float uR; varying vec3 vW;
void main(){
  vec3 rd = normalize(vW - cameraPosition), ro = cameraPosition - uC;
  float b = dot(ro, rd), c = dot(ro, ro) - uR*uR*1.071, h = b*b - c;                       // Weg durch die Lufthülle
  float tca = -b; vec3 p = ro + rd*max(tca, 0.); float alt = (length(p) - uR) / (uR*.035);  // Höhe des nächsten Punktes über dem Boden (0..1)
  float hitEarth = step(0., b*b - (dot(ro,ro) - uR*uR)) * step(0., tca);
  float dens = exp(-max(alt,0.)*3.2) * (1. - hitEarth*.55);
  vec3 n = normalize(p); float sd = dot(n, uSun); float lit = smoothstep(-.25, .3, sd);
  vec3 col = mix(vec3(.25,.45,1.), vec3(1.,.55,.3), smoothstep(.35,0.,abs(sd))*.8) * dens * lit;
  float sunGlow = pow(max(dot(rd, uSun),0.), 12.) * dens * .8;
  gl_FragColor = vec4(col*1.35 + vec3(1.,.8,.6)*sunGlow, dens*lit);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
        atm.position.copy(EARTH_C); this.far.add(atm); this.atm = atm;
    }
    // ---------- Sonne: helle Scheibe, Strahlenkranz und Blendflecken ----------
    buildSun() {
        const glowTex = (inner, outer) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
            g.addColorStop(0, `rgba(255,255,255,${inner})`); g.addColorStop(0.08, `rgba(255,250,235,${inner * 0.85})`); g.addColorStop(0.3, `rgba(255,225,180,${outer})`); g.addColorStop(1, 'rgba(255,200,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
        const rays = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.translate(256, 256);
            for (let i = 0; i < 48; i++) { x.rotate(Math.PI * 2 / 48 + (Math.random() - .5) * 0.04); const l = 120 + Math.random() * 130, g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, 'rgba(255,245,225,.55)'); g.addColorStop(1, 'rgba(255,245,225,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -1.2); x.lineTo(l, 0); x.lineTo(0, 1.2); x.fill(); }
            const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
        const D = 40000, p = SUN_DIR.clone().multiplyScalar(D);
        const add = (map, s, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, opacity: op })); sp.position.copy(p); sp.scale.set(s, s, 1); this.far.add(sp); return sp; };
        this.sunCore = add(glowTex(1, 0.25), 2600); this.sunHalo = add(glowTex(0.25, 0.06), 16000, 0.7); this.sunRays = add(rays(), 9000, 0.5);
        this.sunCore.material.color.setScalar(6);   // sehr hell → Glühen
        // Blendflecken (Bildschirm)
        this.flareScene = new THREE.Scene(); this.flareCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.flares = [];
        const hex = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.translate(64, 64); x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; x.lineTo(Math.cos(a) * 60, Math.sin(a) * 60); } x.closePath();
            const g = x.createRadialGradient(0, 0, 10, 0, 0, 62); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(.85, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fill(); const t = new THREE.CanvasTexture(c); return t; };
        const ht = hex(), rt = glowTex(0.6, 0.1);
        [[0.25, 0.07, 0x88aaff, ht], [0.45, 0.04, 0xffcc88, rt], [0.62, 0.11, 0x99ffcc, ht], [0.85, 0.05, 0xff9966, ht], [1.15, 0.17, 0x7788ff, ht], [1.45, 0.09, 0xffddaa, rt]].forEach(([t, s, c, map]) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, color: c, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }));
            m.userData = { t, s }; this.flareScene.add(m); this.flares.push(m); });
    }
    buildLights() {
        const s = this.scene;
        this.sun = new THREE.DirectionalLight(0xfff1dc, 4.2); this.sun.position.copy(SUN_DIR).multiplyScalar(300); s.add(this.sun, this.sun.target);
        if (this.q !== 'low') { const sh = this.sun.shadow; sh.mapSize.set(this.q === 'high' ? 4096 : 2048, this.q === 'high' ? 4096 : 2048); sh.camera.left = -55; sh.camera.right = 55; sh.camera.top = 55; sh.camera.bottom = -55; sh.camera.near = 10; sh.camera.far = 700; sh.bias = -0.0004; sh.normalBias = 0.03; this.sun.castShadow = true; }
        // Erdschein: bläuliches Licht von unten, sehr schwaches Grundlicht
        this.earthshine = new THREE.DirectionalLight(0x4f7dcc, 0.55); this.earthshine.position.set(0, -1, 0.15).multiplyScalar(300); s.add(this.earthshine);
        s.add(new THREE.AmbientLight(0x1a2033, 0.35));
    }
    // Spiegelungen und Grundlicht: Umgebungsbild aus dem echten Sternenhimmel, der beleuchteten Erde (mit Nachtlichtern und Lufthülle), der Sonne und dem Boden darunter.
    // T4-4: vorher nur ein Farbverlauf. Wird beim Start für den Ort am Mond gerechnet.
    buildEnv() {
        const env = new THREE.Scene(), C = this.erdeC || EARTH_C, R = this.erdeR || EARTH_R, D = C.length(), A = 60, kipp = this.earth ? this.earth.rotation.x : 0;
        env.add(new THREE.Mesh(new THREE.SphereGeometry(90, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { tSky: { value: this.skyTex } },
            vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: 'uniform samplerCube tSky; varying vec3 vD; void main(){ vec3 d = normalize(vD); gl_FragColor = vec4(textureCube(tSky, d).rgb*1.4 + vec3(.002,.003,.006) + vec3(.05,.1,.22) * smoothstep(.05, -.5, d.y), 1.); }' })));
        const erde = new THREE.Mesh(new THREE.SphereGeometry(A * R / D, 96, 48), new THREE.ShaderMaterial({ uniforms: { uSun: { value: SUN_DIR }, tDay: { value: tex('erde-tag.jpg') }, tNight: { value: tex('erde-nacht.jpg') }, tCloud: { value: tex('erde-wolken.jpg', false) } },
            vertexShader: 'varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
            fragmentShader: `uniform sampler2D tDay, tNight, tCloud; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN;
void main(){ vec3 N = normalize(vN); float sd = dot(N, uSun), day = smoothstep(-.12, .22, sd), l = max(sd, 0.);
  float cl = texture2D(tCloud, vUv).r; vec3 alb = mix(texture2D(tDay, vUv).rgb, vec3(.9), smoothstep(.1,.9,cl)*.8);
  vec3 c = alb * l * 4. + vec3(.25,.45,1.) * .45 * day + vec3(.03,.06,.14) + texture2D(tNight, vUv).rgb * vec3(1.,.8,.55) * .6 * (1.-day);
  gl_FragColor = vec4(c, 1.); }` }));
        erde.position.copy(C).normalize().multiplyScalar(A); erde.rotation.set(kipp, 2.4, 0); env.add(erde);
        const sonne = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.95, 0.88).multiplyScalar(80) }));
        sonne.position.copy(SUN_DIR).multiplyScalar(80); env.add(sonne);
        if (this.spiegelBoden) {                                                   // der Boden unter der Station spiegelt sich mit
            const mp = new THREE.Vector3(...this.spiegelBoden.pos), mr = this.spiegelBoden.r, md = mp.length(), mond = new THREE.Mesh(new THREE.SphereGeometry(A * mr / md, 48, 24), new THREE.MeshLambertMaterial({ map: tex('mond.jpg') }));
            mond.position.copy(mp).normalize().multiplyScalar(A); env.add(mond); const l = new THREE.DirectionalLight(0xffffff, 3); l.position.copy(SUN_DIR); env.add(l); }
        const pm = new THREE.PMREMGenerator(this.renderer), alt = this.envTex; this.envTex = pm.fromScene(env, 0.02, 0.1, 100).texture; pm.dispose();
        env.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.scene.environment = this.envTex; this.envNutzer.forEach(sc => { sc.environment = this.envTex; }); if (alt) alt.dispose();
    }
    // Andere Szenen (Werkzeug, Cockpits, Werkstatt) bekommen dasselbe Umgebungsbild und werden bei einem Wechsel mitgezogen
    envSetzen(sc) { this.envNutzer.add(sc); sc.environment = this.envTex; }
    buildComposer() {
        const r = this.renderer, size = r.getDrawingBufferSize(new THREE.Vector2());
        const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
        const c = this.composer = new EffectComposer(r, rt);
        c.addPass(new RenderPass(this.far, this.farCam));
        const pl = this.planetPass = new RenderPass(this.planet.scene, this.camera); pl.clear = false; pl.clearDepth = true; c.addPass(pl);   // T14-1: gleiche Kamera und gleiche Tiefe wie die Stationen, damit der Planet verdeckt, was hinter ihm liegt
        this.vorhang = new VorhangPass(this); c.addPass(this.vorhang);   // T17: große Wände zuerst, dahinter wird draußen nichts ausgerechnet
        const zw = this.zweitPass = new RenderPass(this.scene, this.camera); zw.clear = false; zw.clearDepth = false; zw.enabled = false; c.addPass(zw);   // T3-3: die andere Welt (innen ↔ außen) mit derselben Tiefe
        const near = this.nearPass = new RenderPass(this.scene, this.camera); near.clear = false; near.clearDepth = false; c.addPass(near);
        if (this.q === 'high') { this.aoPass = new AOPass(this, size.x, size.y); c.addPass(this.aoPass); }   // T4-4: Umgebungsverdeckung nur auf „Hoch“
        if (this.q === 'high') { this.spiegelPass = new SpiegelPass(this, size.x, size.y); c.addPass(this.spiegelPass); }   // T17: Spiegelungen auf glatten Böden, nur auf „Hoch“
        this.vmPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); this.vmPass.clear = false; this.vmPass.clearDepth = true; c.addPass(this.vmPass);
        const fp = this.flarePass = new RenderPass(this.flareScene, this.flareCam); fp.clear = false; fp.clearDepth = true; c.addPass(fp);
        this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.3, 0.5, 1.15); c.addPass(this.bloom);   // Schwelle wechselt drinnen/draußen (update)
        gluehDeckel(this.bloom.materialHighPassFilter);
        c.addPass(new OutputPass());
    }
    // Drinnen: eigene Szene; durch die Fenster sieht man die echte Außenwelt (T3-3 „Eine Welt“)
    setInside(scene) { this.inside = scene || null; if (this.nearPass) this.nearPass.scene = scene || this.scene; if (this.flarePass) this.flarePass.enabled = !scene; }
    // T3-3: Innenwelt mit der Außenwelt verbinden. matrix: Innenkoordinaten → Welt; sichtbar(weltKamera): ob die Räume von außen gezeichnet werden; wechsel(an): Fenster durchsichtig oder leuchtend
    verbinden(innen, matrix, { sichtbar, wechsel } = {}) { this.innenScene = innen; this.innenMatrix = matrix.clone(); this.innenInv = matrix.clone().invert(); this.sichtbar = sichtbar; this.wechsel = wechsel; this.cam2 = this.cam2 || new THREE.PerspectiveCamera(); this.durch = null; }
    // Vordere Sichtgrenze: je weiter vorn sie liegt, desto gröber wird die Tiefe in der Ferne (Station flackert aus 200 m). Drinnen 0,1 m, im Anzug 0,2 m, im Schiff 1 m
    nahGrenze(n) { if (this.camera.near !== n) { this.camera.near = n; this.camera.updateProjectionMatrix(); } }
    // zweite Kamera: dieselbe Ansicht in den Koordinaten der anderen Welt (fahrtMatrix: Astro fährt im Panorama-Aufzug, die Kabine hängt dann außen am Turm)
    _zweit() {
        const cam = this.camera, c2 = this.cam2; cam.updateMatrixWorld(); const m = new THREE.Matrix4().multiplyMatrices(this.inside ? this.fahrtMatrix || this.innenMatrix : this.innenInv, cam.matrixWorld);
        m.decompose(c2.position, c2.quaternion, c2.scale); c2.scale.set(1, 1, 1); c2.projectionMatrix.copy(cam.projectionMatrix); c2.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c2.updateMatrixWorld(); return c2; }
    weltKamera() { return this.inside && this.innenScene ? this.cam2 : this.camera; }
    showViewModel(on) { if (this.vmPass) this.vmPass.enabled = on; this.vmOn = on; }
    setViewModel(scene, cam) { this.vmScene = scene; this.vmCam = cam; if (this.vmPass) { this.vmPass.scene = scene; this.vmPass.camera = cam; } }
    resize() {
        const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false);
        [this.camera, this.farCam].forEach(c => { c.aspect = w / h; c.updateProjectionMatrix(); });
        if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
        if (this.aoPass) { const z = this.renderer.getDrawingBufferSize(new THREE.Vector2()); this.aoPass.groesse(z.x, z.y); if (this.spiegelPass) this.spiegelPass.groesse(z.x, z.y); }
    }
    // T3-8: Auflösung passt sich an. Braucht ein Bild im Mittel länger als 1/40 s, sinkt sie in Stufen bis 60 %; läuft es eine Weile mit über 55 Bildern, steigt sie wieder –
    // aber für 30 s nicht über die Stufe, die zuletzt zu langsam war (sonst pendelt es).
    anpassen(sek, an = true) {
        const A = this.aufl || (this.aufl = { k: 1, mittel: 1 / 60, t: 0, basis: this.renderer.getPixelRatio(), grenze: 1, grenzeT: 0 });
        if (!(sek > 0) || sek > 0.5) return;                                  // Ladepausen, Fenster im Hintergrund
        A.mittel += (sek - A.mittel) * 0.05; A.t += sek; A.grenzeT -= sek; if (A.grenzeT <= 0) A.grenze = 1; this.fps = 1 / A.mittel;
        if (!an) { if (A.k !== 1) this.auflSetzen(1); return; }
        if (A.t < 2) return;
        if (A.mittel > 1 / 40 && A.k > 0.61) { A.grenze = A.k - 0.05; A.grenzeT = 30; this.auflSetzen(Math.max(0.6, A.k - 0.1)); }
        else if (A.mittel < 1 / 55 && A.k < 1 && A.t > 5 && A.k + 0.1 <= A.grenze + 1e-6) this.auflSetzen(Math.min(1, A.k + 0.1));
    }
    auflSetzen(k) { const A = this.aufl; A.k = Math.round(k * 100) / 100; A.t = 0; this.renderer.setPixelRatio(A.basis * A.k); this.resize(); }
    auflProzent() { return this.aufl ? this.aufl.k * 100 : 100; }
    setFov(f) { [this.camera, this.farCam].forEach(c => { c.fov = f; c.updateProjectionMatrix(); }); }
    // Ort am Himmel (daten/gebiete.js: MOND): wo die Erde steht und wie groß sie ist
    gebiet(g) { this.sonneBasis = this.sonneBasis || this.sun.intensity;
        // Erde klein und weit weg, weniger Erdlicht
        const e = g && g.erde, s = e ? e.r : 1, c = e && e.pos ? new THREE.Vector3(...e.pos) : EARTH_C.clone().multiplyScalar(e ? e.abstand : 1); this.erdeC = c; this.erdeR = EARTH_R * s;
        this.spiegelBoden = g && g.spiegelBoden;
        [this.earth, this.clouds, this.atm].forEach(m => { m.scale.setScalar(s); m.position.copy(c); }); this.atm.material.uniforms.uC.value = c; this.atm.material.uniforms.uR.value = this.erdeR;
        this.erdlichtBasis = this.erdlichtBasis || this.earthshine.intensity; this.earthshine.intensity = this.erdlichtBasis * (e ? 0.35 : 1);
        this.buildEnv(); }
    // T3-8: Belichtung gleitet beim Wechsel zwischen drinnen (Räume mit Luft) und draußen (All, Stege, Pads) – kein Sprung mehr an Schleuse und Pad-Rand.
    // imFreien: drinnen, aber auf einem Steg oder Pad (setzt main.js)
    belichtung(dt) {
        if (this.expBasis === undefined) this.expBasis = this.renderer.toneMappingExposure;
        const ziel = this.expBasis, e = this.renderer.toneMappingExposure;
        this.renderer.toneMappingExposure = Math.abs(ziel - e) < 1e-3 ? ziel : e + (ziel - e) * Math.min(1, dt * 2.2);
    }
    // Jedes Bild: ferne Kamera folgt der Drehung, Schattenbereich folgt dem Spieler, Blendflecken
    update(dt, t) {
        // T3-3: drinnen ist die Weltkamera die zweite Kamera (Blick durch die Fenster in die echte Welt); draußen werden die Räume mitgezeichnet, wenn sie zu sehen sind
        let zweitAn = false, cam = this.camera;
        if (this.innenScene) { const c2 = this._zweit();
            if (this.inside) { cam = c2; zweitAn = true; if (this.zweitPass) { this.zweitPass.scene = this.scene; this.zweitPass.camera = c2; } }
            else { zweitAn = !this.sichtbar || this.sichtbar(this.camera); if (this.zweitPass) { this.zweitPass.scene = this.innenScene; this.zweitPass.camera = c2; } }
            const durch = this.inside || zweitAn; if (durch !== this.durch) { this.durch = durch; if (this.wechsel) this.wechsel(durch); } }
        if (this.innenScene && this.lichtWahl && (this.inside || zweitAn)) this.lichtWahl(this.inside ? this.camera : this.cam2, dt);   // T3-8: Lampen drinnen auf die sichtbaren Lichter
        this.zweitAn = zweitAn; if (this.zweitPass) { this.zweitPass.enabled = zweitAn; this.planetPass.camera = cam; }
        this.weltCam = cam;
        // T4-4: drinnen glühen nur Lampen und Bildschirme; helle, beleuchtete Wände lagen über der Schwelle und verschleierten den ganzen Raum
        if (this.bloom) { const ziel = this.bord ? 1.15 : this.inside && !this.imFreien ? 2.0 : 1.15, b = this.bloom; const drin = !!(this.inside || this.bord), sprung = this.bloomDrin !== drin; this.bloomDrin = drin; b.threshold += (ziel - b.threshold) * (sprung ? 1 : Math.min(1, dt * 3)); }
        this.belichtung(dt); const pl = this.planet; this.farCam.quaternion.copy(pl.zurueck).multiply(cam.quaternion);   // der Himmel wandert mit, die ferne Kamera steht fest im Mittelpunkt
        this.earthU.uTime.value = t; this.earth.rotation.y += dt * 0.0006; this.clouds.rotation.y += dt * 0.00068;
        this.sun.position.copy(cam.position).addScaledVector(pl.sonne, 300); this.sun.target.position.copy(cam.position); this.earthshine.position.copy(pl.erdlicht).multiplyScalar(300);
        // Sonne hinter dem Planeten? → Blendung aus
        const hidden = verdeckt(cam.position, _s.copy(cam.position).addScaledVector(pl.sonne, 60000), PLANET.r - 90);
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.farCam.quaternion), sp = SUN_DIR.clone().multiplyScalar(40000).project(this.farCam), on = !this.inside && !this.bord && !hidden && fwd.dot(SUN_DIR) > 0.2 && Math.abs(sp.x) < 1.3 && Math.abs(sp.y) < 1.3;
        const fade = on ? Math.max(0, 1 - Math.hypot(sp.x, sp.y) / 1.6) : 0; this.sunVisible = !hidden;
        this.sunCore.visible = this.sunHalo.visible = this.sunRays.visible = !hidden; this.sunRays.material.rotation += dt * 0.01;
        const asp = this.camera.aspect;
        this.flares.forEach(m => { const u = m.userData; m.visible = fade > 0.01; m.position.set(sp.x * (1 - u.t * 2) , sp.y * (1 - u.t * 2), 0); m.scale.set(u.s * 2 / asp, u.s * 2, 1); m.material.opacity = 0.32 * fade; });
    }
    render() {
        if (this.composer) { this.composer.render(); return; }
        const r = this.renderer; r.autoClear = true; r.render(this.far, this.farCam); r.autoClear = false; r.clearDepth(); r.render(this.planet.scene, this.weltCam);
        if (this.zweitAn) r.render(this.inside ? this.scene : this.innenScene, this.cam2);
        r.render(this.inside || this.scene, this.camera);
        if (this.vmScene && this.vmOn) { r.clearDepth(); r.render(this.vmScene, this.vmCam); } r.autoClear = true;
    }
}

// T4-4: Umgebungsverdeckung (Ecken, Fugen und Spalten werden dunkler). Nur auf „Hoch“.
// Die nahe Szene wird ein zweites Mal in halber Auflösung nur als Tiefe gezeichnet (ohne Durchsichtiges, Punkte, Linien, ohne Schattenkarte),
// daraus rechnet ein Shader die Verdeckung, ein zweiter glättet sie kantenerhaltend und dunkelt das fertige Bild ab. Ferne Szene und Werkzeug bleiben unberührt.
class AOPass extends Pass {
    constructor(gfx, w, h) {
        super(); this.gfx = gfx; this.needsSwap = true; this.radius = 1.6; this.staerke = 1.15; this.weit = 260;
        this.tiefeMat = new THREE.MeshBasicMaterial({ colorWrite: false });
        this.tiefe = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        this.ao = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
        const proj = { uInv: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() } };
        this.aoMat = new THREE.ShaderMaterial({ uniforms: { ...proj, tTiefe: { value: this.tiefe.depthTexture }, uGr: { value: new THREE.Vector2() }, uR: { value: this.radius }, uK: { value: this.staerke }, uWeit: { value: this.weit } },
            vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
            fragmentShader: `uniform sampler2D tTiefe; uniform mat4 uInv, uP; uniform vec2 uGr; uniform float uR, uK, uWeit; varying vec2 vUv;
vec3 pos(vec2 uv){ float d = texture2D(tTiefe, uv).x; vec4 p = uInv * vec4(uv*2.-1., d*2.-1., 1.); return p.xyz / p.w; }
void main(){
  float d = texture2D(tTiefe, vUv).x; if (d >= .99999) { gl_FragColor = vec4(1.); return; }
  vec2 px = 1. / uGr; vec3 P = pos(vUv);
  vec3 r = pos(vUv + vec2(px.x,0.)) - P, l = P - pos(vUv - vec2(px.x,0.)), u = pos(vUv + vec2(0.,px.y)) - P, dn = P - pos(vUv - vec2(0.,px.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(dn.z) ? u : dn));
  float rp = uR * uP[1][1] * .5 * uGr.y / -P.z; rp = min(rp, 48.); if (rp < 1.) { gl_FragColor = vec4(1.); return; }
  float rot = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831853, sum = 0.;
  for (int i = 0; i < 14; i++) { float t = (float(i) + .5) / 14.; float a = rot + float(i) * 2.3999632; vec2 o = vec2(cos(a), sin(a)) * t * rp * px;
    vec3 v = pos(vUv + o) - P; float L = length(v); sum += min(max(dot(N, v) - .04 - .003 * -P.z, 0.) / max(L, .05), 1.) * (1. - smoothstep(uR * .6, uR * 1.4, L)); }   // kleine Stufen (unter 4 cm) zählen nicht
  float ao = clamp(1. - uK * sum / 14., 0., 1.); ao = mix(ao, 1., smoothstep(uWeit * .6, uWeit, -P.z));
  gl_FragColor = vec4(ao, ao, ao, 1.); }` });
        this.mischMat = new THREE.ShaderMaterial({ uniforms: { ...proj, tBild: { value: null }, tAO: { value: this.ao.texture }, tTiefe: { value: this.tiefe.depthTexture }, uGr: { value: new THREE.Vector2() } },
            vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
            fragmentShader: `uniform sampler2D tBild, tAO, tTiefe; uniform mat4 uInv; uniform vec2 uGr; varying vec2 vUv;
float lz(vec2 uv){ float d = texture2D(tTiefe, uv).x; vec4 p = uInv * vec4(uv*2.-1., d*2.-1., 1.); return p.z / p.w; }
void main(){
  vec4 c = texture2D(tBild, vUv); float z0 = lz(vUv), s = 0., w = 0.; vec2 px = 1. / uGr;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 uv = vUv + vec2(float(x), float(y)) * px; float k = 1. / (1. + abs(lz(uv) - z0) * 40. / max(-z0, .5)); s += texture2D(tAO, uv).r * k; w += k; }
  float ao = s / max(w, 1e-4); ao = mix(ao, 1., smoothstep(1., 3., dot(c.rgb, vec3(.2126, .7152, .0722))));   // Leuchtendes bleibt hell
  gl_FragColor = vec4(c.rgb * ao, c.a); }` });
        this.quadAO = new FullScreenQuad(this.aoMat); this.quadMisch = new FullScreenQuad(this.mischMat); this.listen = new Map();
        this.groesse(w, h);
    }
    groesse(w, h) { const a = Math.max(1, Math.round(w / 2)), b = Math.max(1, Math.round(h / 2)); this.tiefe.setSize(a, b); this.ao.setSize(a, b); this.aoMat.uniforms.uGr.value.set(a, b); this.mischMat.uniforms.uGr.value.set(a, b); }
    setSize(w, h) { this.groesse(w, h); }
    // Was nicht in die Tiefe darf: Durchsichtiges, Punkte, Linien, Sprites (alle 2 s neu gesammelt)
    liste(scene) {
        const now = performance.now(), alt = this.listen.get(scene); if (alt && now - alt.t < 2000) return alt.l;
        const l = []; scene.traverse(o => { if (!o.visible) return; const m = o.material; if (o.isPoints || o.isLine || o.isSprite || (m && (Array.isArray(m) ? m.some(x => x.transparent || !x.depthWrite) : m.transparent || !m.depthWrite))) l.push(o); });
        this.listen.set(scene, { l, t: now }); return l;
    }
    tiefeVon(renderer, scene, cam) {
        const weg = this.liste(scene).filter(o => o.visible), over = scene.overrideMaterial, bg = scene.background; weg.forEach(o => { o.visible = false; });
        scene.overrideMaterial = this.tiefeMat; scene.background = null; renderer.render(scene, cam); scene.overrideMaterial = over; scene.background = bg; weg.forEach(o => { o.visible = true; });
    }
    render(renderer, writeBuffer, readBuffer) {
        const g = this.gfx, cam = g.camera, altSchatten = renderer.shadowMap.autoUpdate, altClear = renderer.autoClear;
        renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; renderer.setRenderTarget(this.tiefe); renderer.clear();
        // beide Welten in dieselbe Tiefe: sonst schimmert ein Raum als Schatten durch die geschlossene Pad-Tür oder die Außenwand davor
        if (g.zweitAn) this.tiefeVon(renderer, g.zweitPass.scene, g.cam2); this.tiefeVon(renderer, g.nearPass.scene, cam);
        renderer.shadowMap.autoUpdate = altSchatten; renderer.autoClear = true;
        const u = this.aoMat.uniforms; u.uInv.value.copy(cam.projectionMatrixInverse); u.uP.value.copy(cam.projectionMatrix); this.mischMat.uniforms.uInv.value.copy(cam.projectionMatrixInverse);
        u.uR.value = this.radius; u.uK.value = this.staerke; u.uWeit.value = this.weit;
        renderer.setRenderTarget(this.ao); this.quadAO.render(renderer);
        this.mischMat.uniforms.tBild.value = readBuffer.texture; renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quadMisch.render(renderer);
        renderer.autoClear = altClear;
    }
}

// T17: Drinnen legen Wände, Böden und Decken zuerst nur ihre Tiefe ab. Die Außenhülle dahinter wird dann verworfen, statt sie fertig zu berechnen und danach zu übermalen.
const VORHANG = 3;
// Große, undurchsichtige Teile, die sich nicht bewegen (nur von hinten sichtbare nicht: ihre Vorderseite würde verdecken, was man sehen soll, z. B. den Laufschrift-Ring)
export function vorhangWahl(scene) {
    scene.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return; const M = [].concat(o.material), g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (o.layers.mask & 1 && g.boundingSphere.radius > 3 && M.every(m => m && !m.transparent && !m.alphaTest && m.depthWrite && m.colorWrite && m.side !== THREE.BackSide)) o.layers.enable(VORHANG); else o.layers.disable(VORHANG); });
}
class VorhangPass extends Pass {
    constructor(gfx) { super(); this.gfx = gfx; this.needsSwap = false; this.mat = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 }); this.t = -1e9; }
    render(renderer, writeBuffer, readBuffer) {
        const g = this.gfx, s = g.innenScene, cam = g.camera; if (!g.inside || g.inside !== s || !g.zweitAn) return; const now = performance.now(); if (now - this.t > 3000) { this.t = now; vorhangWahl(s); }
        const sh = renderer.shadowMap.autoUpdate, ac = renderer.autoClear, mask = cam.layers.mask, bg = s.background, ov = s.overrideMaterial; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; cam.layers.set(VORHANG); s.overrideMaterial = this.mat; s.background = null;
        renderer.setRenderTarget(readBuffer); renderer.render(s, cam); s.overrideMaterial = ov; s.background = bg; cam.layers.mask = mask; renderer.shadowMap.autoUpdate = sh; renderer.autoClear = ac;
    }
}

// T17: Spiegelungen auf glatten Böden. Nimmt das fertige Bild und die Tiefe aus der Umgebungsverdeckung und verfolgt je Bildpunkt den gespiegelten Blick im Bild (halbe Auflösung).
// Wie stark ein Boden spiegelt, steht im Deckkraft-Kanal des Bildes (js/lichtgitter.js). Was nicht im Bild ist, zeigt weiter das Umgebungsbild des Raums.
class SpiegelPass extends Pass {
    constructor(gfx, w, h) {
        super(); this.gfx = gfx; this.needsSwap = true; const tiefe = gfx.aoPass.tiefe.depthTexture, vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
        this.ziel = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); this.u = { tBild: { value: null }, tTiefe: { value: tiefe }, uInv: { value: new THREE.Matrix4() }, uP: { value: new THREE.Matrix4() }, uOben: { value: new THREE.Vector3() }, uGr: { value: new THREE.Vector2() } };
        const KOPF = `uniform sampler2D tBild, tTiefe; uniform mat4 uInv, uP; uniform vec3 uOben; uniform vec2 uGr; varying vec2 vUv;
vec3 pos(vec2 uv){ float d = texture2D(tTiefe, uv).x; vec4 p = uInv * vec4(uv*2.-1., d*2.-1., 1.); return p.xyz / p.w; }
`;
        this.sucht = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: vs, fragmentShader: KOPF + `
void main(){
  gl_FragColor = vec4(0.); float glanz = 1. - texture2D(tBild, vUv).a; if (glanz < .05 || texture2D(tTiefe, vUv).x >= .99999) return;
  vec2 px = 1. / uGr; vec3 P = pos(vUv), r = pos(vUv + vec2(px.x,0.)) - P, l = P - pos(vUv - vec2(px.x,0.)), u = pos(vUv + vec2(0.,px.y)) - P, dn = P - pos(vUv - vec2(0.,px.y));
  vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(dn.z) ? u : dn)); if (dot(N, uOben) < .96) return;   // nur ebene Böden
  N = uOben; vec3 V = normalize(P), R = reflect(V, N); float wuerfel = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float weit = .12 + .012 * -P.z, t = weit * (.4 + wuerfel), vor = 0.; bool da = false; vec2 uv = vUv;
  for (int i = 0; i < 26; i++) { vec3 Q = P + R * t; if (Q.z > -.06) break; vec4 q = uP * vec4(Q, 1.); uv = q.xy / q.w * .5 + .5; if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) break;
    float z = pos(uv).z, d = z - Q.z; if (d > .02 && d < (t - vor) * 1.6 + .25) { da = true; break; } vor = t; t *= 1.19; t += weit * .5; }
  if (!da) return; float a = vor, b = t; for (int i = 0; i < 7; i++) { float m = (a + b) * .5; vec3 Q = P + R * m; vec4 q = uP * vec4(Q, 1.); vec2 w = q.xy / q.w * .5 + .5; if (pos(w).z - Q.z > .02) { b = m; uv = w; } else a = m; }
  vec2 rand = smoothstep(vec2(0.), vec2(.12), uv) * smoothstep(vec2(0.), vec2(.12), 1. - uv); float f = .07 + .93 * pow(1. - max(dot(-V, N), 0.), 4.);
  vec3 c = min(texture2D(tBild, uv).rgb, vec3(4.)); gl_FragColor = vec4(c, glanz * f * rand.x * rand.y * (1. - smoothstep(18., 45., b)) * .85); }` });
        this.mischt = new THREE.ShaderMaterial({ uniforms: { ...this.u, tSpiegel: { value: this.ziel.texture } }, vertexShader: vs, fragmentShader: KOPF + `uniform sampler2D tSpiegel;
void main(){ vec4 c = texture2D(tBild, vUv); if (c.a > .95) { gl_FragColor = vec4(c.rgb, 1.); return; } vec2 px = 1. / uGr; vec4 s = vec4(0.); float w = 0.;
  for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec4 q = texture2D(tSpiegel, vUv + vec2(float(x), float(y)) * px * 1.3); float k = exp(-float(x*x + y*y) * .28); s += vec4(q.rgb * q.a, q.a) * k; w += k; }
  s /= w; gl_FragColor = vec4(c.rgb * (1. - s.a) + s.rgb, 1.); }` });
        this.quadS = new FullScreenQuad(this.sucht); this.quadM = new FullScreenQuad(this.mischt); this.groesse(w, h);
    }
    groesse(w, h) { const a = Math.max(1, Math.round(w / 2)), b = Math.max(1, Math.round(h / 2)); this.ziel.setSize(a, b); this.u.uGr.value.set(a, b); }
    setSize(w, h) { this.groesse(w, h); }
    render(renderer, writeBuffer, readBuffer) {
        const cam = this.gfx.camera, u = this.u; u.tBild.value = readBuffer.texture; u.uInv.value.copy(cam.projectionMatrixInverse); u.uP.value.copy(cam.projectionMatrix); u.uOben.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse);
        renderer.setRenderTarget(this.ziel); this.quadS.render(renderer); renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quadM.render(renderer);
    }
}
