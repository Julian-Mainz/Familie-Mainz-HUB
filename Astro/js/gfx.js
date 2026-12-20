// Astro räumt auf – Grafik: Erde, Mond, Sternenhimmel mit Milchstraße, Sonne mit Blendung, Spiegelungen, Schatten, Nachbearbeitung (Glühen, Kantenglättung).
// Aufbau in drei Schichten: ferne Szene (Himmel, Erde, Mond, Sonne) → nahe Szene (Station, Schrott, Drohnen) → Werkzeug in der Hand.
import * as THREE from '../three.module.min.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { rng } from './world.js';

export const SUN_DIR = new THREE.Vector3(0.62, 0.32, -0.71).normalize();
export const EARTH_R = 6000, EARTH_C = new THREE.Vector3(0, -8700, 0);
export const MANAGER = new THREE.LoadingManager();
const loader = new THREE.TextureLoader(MANAGER);
const BASE = new URL('../tex/', import.meta.url).href;
const cache = {};
export function tex(name, srgb = true, repeat = 1, versatz = 0) {
    const key = name + srgb + repeat + '@' + versatz; if (cache[key]) return cache[key];
    const t = loader.load(BASE + name); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.offset.set(versatz, versatz); t.anisotropy = 8;
    return (cache[key] = t);
}
// PBR-Material aus einer Textur-Familie (name.jpg, name-n.jpg, name-orm.jpg)
export function pbr(name, o = {}) {
    const rep = o.repeat || 1, off = o.offset || 0, orm = tex(name + '-orm.jpg', false, rep, off);
    const m = new THREE.MeshStandardMaterial({ map: tex(name + '.jpg', true, rep, off), normalMap: tex(name + '-n.jpg', false, rep, off), roughnessMap: orm, metalnessMap: orm, aoMap: o.ao ? orm : null, aoMapIntensity: 0.8,
        roughness: o.rough ?? 1, metalness: o.metal ?? 1, color: o.color ?? 0xffffff, envMapIntensity: o.env ?? 1, normalScale: new THREE.Vector2(o.ns ?? 1, o.ns ?? 1), side: o.side ?? THREE.FrontSide });
    if (o.emissive) { m.emissive = new THREE.Color(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
    return m;
}

const LOGV = ''; // (ferne Szene hat eine eigene Kamera mit großem Sichtbereich – keine logarithmische Tiefe nötig)

export class Gfx {
    constructor(canvas, settings) {
        const q = this.q = settings.quality;
        const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q === 'low', powerPreference: 'high-performance', stencil: false });
        r.setPixelRatio(Math.min(devicePixelRatio, q === 'high' ? 2 : q === 'mid' ? 1.25 : 1));
        r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
        r.shadowMap.enabled = q !== 'low'; r.shadowMap.type = THREE.PCFSoftShadowMap;
        this.far = new THREE.Scene(); this.farCam = new THREE.PerspectiveCamera(settings.fov, 1, 5, 60000);
        this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(settings.fov, 1, 0.05, 6000);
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
        const moon = new THREE.Mesh(new THREE.SphereGeometry(900, 96, 48), new THREE.MeshStandardMaterial({ map: tex('mond.jpg'), roughness: 1, metalness: 0 }));
        moon.position.set(-14000, 5200, -26000); this.far.add(moon); this.moon = moon; this.mondBasis = moon.position.clone();
        const ml = new THREE.DirectionalLight(0xffffff, 3); ml.position.copy(SUN_DIR).multiplyScalar(1000).add(moon.position); ml.target = moon; this.far.add(ml, ml.target); this.mondLicht = ml;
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
    // Spiegelungen: Umgebungsbild aus Erde (unten), Sonne und Himmel
    buildEnv() {
        const env = new THREE.Scene();
        env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uSun: { value: SUN_DIR } },
            vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
            fragmentShader: `uniform vec3 uSun; varying vec3 vD; void main(){ vec3 d = normalize(vD); float down = smoothstep(.05, -.55, d.y);
  vec3 earth = mix(vec3(.05,.12,.3), vec3(.18,.32,.6), smoothstep(-.4,-1.,d.y)) * 1.2; float sun = pow(max(dot(d,uSun),0.), 400.) * 60. + pow(max(dot(d,uSun),0.), 8.) * .4;
  vec3 c = mix(vec3(.004,.005,.012), earth, down) + vec3(1.,.95,.88)*sun; gl_FragColor = vec4(c,1.); }` })));
        const pm = new THREE.PMREMGenerator(this.renderer); this.envTex = pm.fromScene(env, 0.02).texture; pm.dispose();
        this.scene.environment = this.envTex;
    }
    buildComposer() {
        const r = this.renderer, size = r.getDrawingBufferSize(new THREE.Vector2());
        const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: this.q === 'high' ? 8 : 4 });
        const c = this.composer = new EffectComposer(r, rt);
        c.addPass(new RenderPass(this.far, this.farCam));
        const zw = this.zweitPass = new RenderPass(this.scene, this.camera); zw.clear = false; zw.clearDepth = true; zw.enabled = false; c.addPass(zw);   // T3-3: die andere Welt (innen ↔ außen) mit derselben Tiefe
        const near = this.nearPass = new RenderPass(this.scene, this.camera); near.clear = false; near.clearDepth = true; c.addPass(near);
        this.vmPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()); this.vmPass.clear = false; this.vmPass.clearDepth = true; c.addPass(this.vmPass);
        const fp = this.flarePass = new RenderPass(this.flareScene, this.flareCam); fp.clear = false; fp.clearDepth = true; c.addPass(fp);
        this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.38, 0.5, 0.95); c.addPass(this.bloom);
        c.addPass(new OutputPass());
    }
    // Drinnen: eigene Szene; durch die Fenster sieht man die echte Außenwelt (T3-3 „Eine Welt“)
    setInside(scene) { this.inside = scene || null; if (this.nearPass) this.nearPass.scene = scene || this.scene; if (this.flarePass) this.flarePass.enabled = !scene; }
    // T3-3: Innenwelt mit der Außenwelt verbinden. matrix: Innenkoordinaten → Welt; sichtbar(weltKamera): ob die Räume von außen gezeichnet werden; wechsel(an): Fenster durchsichtig oder leuchtend
    verbinden(innen, matrix, { sichtbar, wechsel } = {}) { this.innenScene = innen; this.innenMatrix = matrix.clone(); this.innenInv = matrix.clone().invert(); this.sichtbar = sichtbar; this.wechsel = wechsel; this.cam2 = this.cam2 || new THREE.PerspectiveCamera(); this.durch = null; }
    // zweite Kamera: dieselbe Ansicht in den Koordinaten der anderen Welt
    _zweit() {
        const cam = this.camera, c2 = this.cam2; cam.updateMatrixWorld(); const m = new THREE.Matrix4().multiplyMatrices(this.inside ? this.innenMatrix : this.innenInv, cam.matrixWorld);
        m.decompose(c2.position, c2.quaternion, c2.scale); c2.scale.set(1, 1, 1); c2.projectionMatrix.copy(cam.projectionMatrix); c2.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c2.updateMatrixWorld(); return c2; }
    weltKamera() { return this.inside && this.innenScene ? this.cam2 : this.camera; }
    showViewModel(on) { if (this.vmPass) this.vmPass.enabled = on; this.vmOn = on; }
    setViewModel(scene, cam) { this.vmScene = scene; this.vmCam = cam; if (this.vmPass) { this.vmPass.scene = scene; this.vmPass.camera = cam; } }
    resize() {
        const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false);
        [this.camera, this.farCam].forEach(c => { c.aspect = w / h; c.updateProjectionMatrix(); });
        if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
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
    // Teil 2: Gebiet (Polarbahn: Erde gekippt, Pole im Blick) und Erdschatten (k = 1 Sonne, 0 Schatten)
    gebiet(g) { const k = (g && g.erdeKippen) || 0; this.earth.rotation.x = k; this.clouds.rotation.x = k; this.sonneBasis = this.sonneBasis || this.sun.intensity;
        // weiter draußen (GEO-Friedhof): Erde kleiner und weiter weg, weniger Erdlicht
        const e = g && g.erde, s = e ? e.r : 1, c = e && e.pos ? new THREE.Vector3(...e.pos) : EARTH_C.clone().multiplyScalar(e ? e.abstand : 1); this.erdeC = c; this.erdeR = EARTH_R * s;
        // Mondorbit: der Mond rückt groß unter die Station
        const mo = g && g.mond; this.moon.position.copy(mo ? new THREE.Vector3(...mo.pos) : this.mondBasis); this.moon.scale.setScalar(mo ? mo.r / 900 : 1); this.mondLicht.position.copy(SUN_DIR).multiplyScalar(mo ? 8000 : 1000).add(this.moon.position);
        [this.earth, this.clouds, this.atm].forEach(m => { m.scale.setScalar(s); m.position.copy(c); }); this.atm.material.uniforms.uC.value = c; this.atm.material.uniforms.uR.value = this.erdeR;
        this.erdlichtBasis = this.erdlichtBasis || this.earthshine.intensity; this.earthshine.intensity = this.erdlichtBasis * (e ? 0.35 : 1); }
    schatten(k) { this.sonneK = k; this.sonneBasis = this.sonneBasis || this.sun.intensity; this.sun.intensity = this.sonneBasis * (0.12 + 0.88 * k);
        if (this.expBasis === undefined) this.expBasis = this.renderer.toneMappingExposure; }
    // T3-8: Belichtung gleitet beim Wechsel zwischen drinnen (Räume mit Luft) und draußen (All, Stege, Pads) – kein Sprung mehr an Schleuse und Pad-Rand.
    // imFreien: drinnen, aber auf einem Steg oder Pad (setzt main.js)
    belichtung(dt) {
        if (this.expBasis === undefined) this.expBasis = this.renderer.toneMappingExposure;
        const k = this.sonneK === undefined ? 1 : this.sonneK, ziel = this.expBasis * (!this.inside || this.imFreien ? 0.55 + 0.45 * k : 1), e = this.renderer.toneMappingExposure;
        this.renderer.toneMappingExposure = Math.abs(ziel - e) < 1e-3 ? ziel : e + (ziel - e) * Math.min(1, dt * 2.2);
    }
    // Jedes Bild: ferne Kamera folgt der Drehung (Position mit), Schattenbereich folgt dem Spieler, Blendflecken
    update(dt, t) {
        // T3-3: drinnen ist die Weltkamera die zweite Kamera (Blick durch die Fenster in die echte Welt); draußen werden die Räume mitgezeichnet, wenn sie zu sehen sind
        let zweitAn = false, cam = this.camera;
        if (this.innenScene) { const c2 = this._zweit();
            if (this.inside) { cam = c2; zweitAn = true; if (this.zweitPass) { this.zweitPass.scene = this.scene; this.zweitPass.camera = c2; } }
            else { zweitAn = !this.sichtbar || this.sichtbar(this.camera); if (this.zweitPass) { this.zweitPass.scene = this.innenScene; this.zweitPass.camera = c2; } }
            const durch = this.inside || zweitAn; if (durch !== this.durch) { this.durch = durch; if (this.wechsel) this.wechsel(durch); } }
        if (this.innenScene && this.lichtWahl && (this.inside || zweitAn)) this.lichtWahl(this.inside ? this.camera : this.cam2, dt);   // T3-8: Lampen drinnen auf die sichtbaren Lichter
        this.zweitAn = zweitAn; if (this.zweitPass) { this.zweitPass.enabled = zweitAn; this.nearPass.clearDepth = !zweitAn; }
        this.belichtung(dt); this.farCam.position.copy(cam.position); this.farCam.quaternion.copy(cam.quaternion);
        this.earthU.uTime.value = t; this.earth.rotation.y += dt * 0.0006; this.clouds.rotation.y += dt * 0.00068;
        this.sun.position.copy(cam.position).addScaledVector(SUN_DIR, 300); this.sun.target.position.copy(cam.position);
        // Sonne verdeckt (Erde)? → Blendung aus
        const ro = cam.position.clone().sub(this.erdeC || EARTH_C), b = ro.dot(SUN_DIR), c = ro.lengthSq() - (this.erdeR || EARTH_R) ** 2 * 1.02, hidden = b < 0 && b * b - c > 0;
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.farCam.quaternion), sp = SUN_DIR.clone().multiplyScalar(40000).add(this.farCam.position).project(this.farCam), on = !this.inside && !hidden && fwd.dot(SUN_DIR) > 0.2 && Math.abs(sp.x) < 1.3 && Math.abs(sp.y) < 1.3;
        const fade = on ? Math.max(0, 1 - Math.hypot(sp.x, sp.y) / 1.6) : 0; this.sunVisible = !hidden;
        const imSchatten = this.sonneK !== undefined && this.sonneK < 0.5;
        this.sunCore.visible = this.sunHalo.visible = this.sunRays.visible = !hidden && !imSchatten; this.sunRays.material.rotation += dt * 0.01; if (imSchatten) this.flares.forEach(m => { m.visible = false; });
        const asp = this.camera.aspect;
        if (!imSchatten) this.flares.forEach(m => { const u = m.userData; m.visible = fade > 0.01; m.position.set(sp.x * (1 - u.t * 2) , sp.y * (1 - u.t * 2), 0); m.scale.set(u.s * 2 / asp, u.s * 2, 1); m.material.opacity = 0.32 * fade; });
    }
    render() {
        if (this.composer) { this.composer.render(); return; }
        const r = this.renderer; r.autoClear = true; r.render(this.far, this.farCam); r.autoClear = false; r.clearDepth();
        if (this.zweitAn) r.render(this.inside ? this.scene : this.innenScene, this.cam2);
        r.render(this.inside || this.scene, this.camera);
        if (this.vmScene && this.vmOn) { r.clearDepth(); r.render(this.vmScene, this.vmCam); } r.autoClear = true;
    }
}
