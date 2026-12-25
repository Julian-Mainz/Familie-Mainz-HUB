// Astro räumt auf – vorausberechnetes Licht für Depot-01. Ein Strahlenverfolger (werkstatt/licht) hat einmal ausgerechnet, wie das Licht der Lampen, Leuchtstreifen und Fenster
// durch die Station läuft: weiche Schatten, Lichtschein der Leuchten an Wand und Boden, von Wand zu Wand zurückgeworfenes Licht. Das Ergebnis steckt in einem Gitter aus Punkten
// (alle 0,5 m), je Punkt Helligkeit, Farbe und Hauptrichtung. Im Spiel kostet das je Bildpunkt nur ein paar Texturabfragen, auch Figuren und Kisten bekommen das richtige Licht.
import * as THREE from '../three.module.min.js';

const BASE = new URL('../licht/', import.meta.url).href;
// Umgebungsbild: gleiche Rechnung wie in three.js, nur mit Kasten
const SPIEGEL = THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', 'reflectVec = lgKasten( reflectVec ); vec4 envMapColor = textureCubeUV( envMap, normalize( reflectVec ), roughness );');
// Deckkraft-Kanal undurchsichtiger Teile: 1 = matt, darunter = wie stark ein Boden spiegelt (liest SpiegelPass in gfx.js)
const GLANZ = '#include <dithering_fragment>\n#ifdef OPAQUE\n gl_FragColor.a = 1. - .9 * ( 1. - smoothstep( .22, .72, roughnessFactor ) );\n#endif';
const leer3 = (typ, werte) => { const t = new THREE.Data3DTexture(werte, 1, 1, 1); t.format = werte.length === 4 ? THREE.RGBAFormat : THREE.RedFormat; t.type = typ; t.unpackAlignment = 1; t.needsUpdate = true; return t; };

async function lies(name) {
    const [kopf, dat] = await Promise.all([fetch(BASE + name + '.json').then(r => r.json()), fetch(BASE + name + '.dat').then(r => r.body)]);
    const roh = new Uint8Array(await new Response(dat.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), [W, H, T] = kopf.g, n = W * H * T, A = new Uint16Array(n * 4), B = new Uint8Array(n * 4);
    for (let k = 0; k < 3; k++) { const lo = k * 2 * n, hi = lo + n, r = (6 + k) * n; for (let i = 0; i < n; i++) { A[i * 4 + k] = roh[lo + i] | roh[hi + i] << 8; B[i * 4 + k] = roh[r + i]; } }
    const t3 = (d, typ) => { const t = new THREE.Data3DTexture(d, W, H, T); t.format = THREE.RGBAFormat; t.type = typ; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    return { kopf, hell: t3(A, THREE.HalfFloatType), richtung: t3(B, THREE.UnsignedByteType) };
}

const KOPF_V = 'varying vec3 vLg; uniform highp mat4 uLgWelt;\n', PLATZ_V = '#include <project_vertex>\n{ vec4 lgP = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\n lgP = instanceMatrix * lgP;\n#endif\n vLg = ( uLgWelt * ( modelMatrix * lgP ) ).xyz; }';
const KOPF_F = `
varying vec3 vLg; uniform highp mat4 uLgWelt; uniform highp sampler3D tLgHell, tLgRicht; uniform highp usampler3D tLgRaum; uniform highp sampler2D tLgDaten; uniform vec4 uLgAb; uniform vec3 uLgMass; uniform float uLgAn, uLgLampen, uLgBlende; uniform vec3 uLgKa, uLgKb, uLgKm;
vec3 lgHell = vec3( 0. ), lgR = vec3( 0. ); float lgDa = 0., lgOrt = 1.;
void lgLesen( vec3 n ) {
    vec3 p = vLg + n * uLgAb.w; ivec3 i = ivec3( floor( ( p - uLgAb.xyz ) * uLgMass ) ), g = textureSize( tLgRaum, 0 ); if ( uLgAn < .5 || any( lessThan( i, ivec3( 0 ) ) ) || any( greaterThanEqual( i, g ) ) ) return;
    int r = int( texelFetch( tLgRaum, i, 0 ).r ); if ( r == 0 ) return; vec4 a = texelFetch( tLgDaten, ivec2( 0, r - 1 ), 0 ), b = texelFetch( tLgDaten, ivec2( 1, r - 1 ), 0 ), o = texelFetch( tLgDaten, ivec2( 2, r - 1 ), 0 );   // a = Ecke und mittlere Helligkeit, b = Punkte je Meter, o = Platz im Quader
    vec3 z = vec3( floor( b.w ), floor( o.w ), floor( fract( b.w ) * 1024. + .5 ) ), q = ( clamp( ( p - a.xyz ) * b.xyz, vec3( .5 ), z - .5 ) + o.xyz ) / vec3( textureSize( tLgHell, 0 ) );
    lgHell = textureLod( tLgHell, q, 0. ).rgb; lgR = ( textureLod( tLgRicht, q, 0. ).rgb * 255. - 128. ) / 127.; lgDa = 1.; lgOrt = clamp( pow( dot( lgHell, vec3( .2126, .7152, .0722 ) ) / a.w, .75 ), .12, 1.4 );
}
// Spiegelbild des Raums: Strahl bis zur Wand des Kastens verfolgen, damit Fenster und Leuchten an der richtigen Stelle gespiegelt werden
vec3 lgKasten( vec3 r ) { if ( uLgKb.x <= uLgKa.x || any( lessThan( vLg, uLgKa - .3 ) ) || any( greaterThan( vLg, uLgKb + .3 ) ) ) return r; vec3 t = ( mix( uLgKa, uLgKb, step( 0., r ) ) - vLg ) / ( abs( r ) + 1e-4 ) * sign( r + 1e-9 ); float d = max( min( t.x, min( t.y, t.z ) ), 0. ); return vLg + r * d - uLgKm; }
vec3 lgLicht( vec3 n ) { float m = min( length( lgR ), .98 ), w = .5 * ( 1. + dot( lgR, n ) / max( m, 1e-3 ) ), e = 1. + 2. * m, a = ( 1. - m ) / ( 1. + m ); return lgHell * ( 3.14159265 * ( a + ( 1. - a ) * ( e + 1. ) * pow( max( w, 1e-3 ), e ) ) ); }
`;
// nach dem Licht der Lampen: deren Streulicht steckt zu 70 % schon im Gitter; Grundlicht und Umgebungsbild werden durch das Gitter ersetzt
const PLATZ_F = `
{ mat3 lgM = mat3( uLgWelt ); vec3 lgN = lgM * inverseTransformDirection( geometryNormal, viewMatrix ); lgLesen( lgM * inverseTransformDirection( nonPerturbedNormal, viewMatrix ) );
if ( lgDa > .5 ) { reflectedLight.directDiffuse *= uLgLampen; irradiance = lgLicht( lgN );
#if defined( USE_ENVMAP )
    iblIrradiance = vec3( 0. );
#endif
} }
#include <lights_fragment_maps>
#if defined( USE_ENVMAP )
if ( lgDa > .5 ) { iblIrradiance = vec3( 0. ); radiance *= lgOrt * uLgBlende;
#ifdef USE_CLEARCOAT
    clearcoatRadiance *= lgOrt * uLgBlende;
#endif
}
#endif`;

export class Lichtgitter {
    constructor(name, { lampen = 0.3, welt = null, vor = 0.3 } = {}) {   // welt: Matrix Welt → Gitter, vor: so weit vor der Fläche wird gelesen (m)
        this.name = name; this.fertig = false; this.dabei = new WeakSet();
        const v = this.u = { tLgHell: { value: leer3(THREE.UnsignedByteType, new Uint8Array(4)) }, tLgRicht: { value: leer3(THREE.UnsignedByteType, new Uint8Array(4)) }, tLgRaum: { value: null }, tLgDaten: { value: new THREE.DataTexture(new Float32Array(4), 1, 1, THREE.RGBAFormat, THREE.FloatType) },
            uLgAb: { value: new THREE.Vector4(0, 0, 0, vor) }, uLgMass: { value: new THREE.Vector3(1, 1, 1) }, uLgAn: { value: 0 }, uLgLampen: { value: lampen },
            uLgBlende: { value: 1 }, uLgWelt: { value: welt || new THREE.Matrix4() }, uLgKa: { value: new THREE.Vector3() }, uLgKb: { value: new THREE.Vector3() }, uLgKm: { value: new THREE.Vector3() } };
        v.tLgDaten.value.needsUpdate = true; v.tLgRaum.value = this.nummern(new Uint8Array(1), 1, 1, 1);
    }
    nummern(d, w, h, t) { const q = new THREE.Data3DTexture(d, w, h, t); q.format = THREE.RedIntegerFormat; q.type = THREE.UnsignedByteType; q.internalFormat = 'R8UI'; q.minFilter = q.magFilter = THREE.NearestFilter; q.unpackAlignment = 1; q.needsUpdate = true; return q; }
    async laden() {
        const { kopf, hell, richtung } = await lies(this.name), v = this.u, R = this.raeume = kopf.r; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const [, a, b] of R) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a[k] - 1); hi[k] = Math.max(hi[k], b[k] + 1); }
        const M = R.length > 1 ? [1, 2, 1] : [0, 1, 2].map(k => 1 / (hi[k] - lo[k])), g = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) * M[k] - 1e-6)), N = new Uint8Array(g[0] * g[1] * g[2]), daten = new Float32Array(R.length * 12);
        // welcher Raum liegt wo (1 m × 0,5 m × 1 m); erst mit Rand (Wände, Türlaibungen), dann die Räume selbst darüber
        for (const rand of [1, 0]) R.forEach(([, a, b], i) => { const von = a.map((q, k) => Math.max(0, Math.round((q - lo[k]) * M[k]) - rand)), bis = b.map((q, k) => Math.min(g[k], Math.round((q - lo[k]) * M[k]) + rand)); for (let z = von[2]; z < bis[2]; z++) for (let y = von[1]; y < bis[1]; y++) for (let x = von[0]; x < bis[0]; x++) N[x + g[0] * (y + g[1] * z)] = i + 1; });
        R.forEach(([, a, b, n, o, mittel], i) => daten.set([...a, Math.max(mittel, 0.05), ...n.map((q, k) => q / (b[k] - a[k])), n[0] + n[2] / 1024, ...o, n[1]], i * 12));
        for (const t of [v.tLgHell, v.tLgRicht, v.tLgRaum, v.tLgDaten]) t.value.dispose();
        v.tLgHell.value = hell; v.tLgRicht.value = richtung; v.tLgRaum.value = this.nummern(N, ...g); const d = v.tLgDaten.value = new THREE.DataTexture(daten, 3, R.length, THREE.RGBAFormat, THREE.FloatType); d.needsUpdate = true;
        v.uLgAb.value.set(...lo, v.uLgAb.value.w); v.uLgMass.value.set(...M); v.uLgAn.value = 1; this.fertig = true; return this;
    }
    // Material ans Gitter hängen (einmal je Material; vorhandene Änderungen am Shader bleiben)
    material(m) {
        if (!m || !m.isMeshStandardMaterial || this.dabei.has(m)) return false; this.dabei.add(m); m.lgHell = this.u.tLgHell.value; m.lgRichtung = this.u.tLgRicht.value;   // damit js/ortlader.js die Bilder mit der Station freigibt
        const alt = m.onBeforeCompile, key = m.customProgramCacheKey, u = this.u, eigen = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') || m.isFlaeche;
        m.onBeforeCompile = function (s, r) { if (eigen) alt.call(this, s, r); Object.assign(s.uniforms, u); s.vertexShader = KOPF_V + s.vertexShader.replace('#include <project_vertex>', PLATZ_V); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF_F).replace('#include <lights_fragment_maps>', PLATZ_F).replace('#include <envmap_physical_pars_fragment>', SPIEGEL).replace('#include <dithering_fragment>', GLANZ); };
        m.customProgramCacheKey = function () { return 'lg' + (eigen ? key.call(this) : ''); }; m.needsUpdate = true; return true;
    }
    // alle Materialien einer Szene; läuft alle paar Sekunden, damit auch später Hinzugekommenes das Licht bekommt
    szene(wurzel) { let n = 0; wurzel.traverse(o => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (this.material(m)) n++; }); return n; }
}

// Spiegelbilder je Raum: Beim ersten Betreten wird der Raum einmal rundum aufgenommen. Behalten werden die letzten drei, der Wechsel blendet kurz über.
export class Raumspiegel {
    constructor(scene, gitter, q) { this.scene = scene; this.gitter = gitter; this.bilder = new Map(); this.raum = null; this.arbeit = null; this.grund = null; this.gr = q === 'low' ? 128 : 256; }
    // Aufnahme in sieben Schritten, je Bild einer (sechs Richtungen, dann die Unschärfestufen), damit beim Betreten nichts ruckt. zeigen(Mitte) stellt die Lampen des Raums an und liefert den Rückweg
    beginnen(id) {
        const r = this.gitter.raeume.find(q => q[0] === id); if (!r) return null; const [, a, b] = r, h = b[1] - a[1], m = new THREE.Vector3((a[0] + b[0]) / 2, a[1] + Math.min(h * 0.45, 4), (a[2] + b[2]) / 2);
        const rt = new THREE.WebGLCubeRenderTarget(this.gr, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.1, 150, rt); cc.position.copy(m);
        return { id, rt, cc, schritt: 0, a: new THREE.Vector3(a[0], a[1] === -1.4 ? 0 : a[1], a[2]), b: new THREE.Vector3(...b), m };   // Atrium: der Boden zählt, nicht die Grube
    }
    schritt(renderer, A, zeigen) {
        const alt = this.scene.environment, ziel = renderer.getRenderTarget(), tm = renderer.toneMapping, sh = renderer.shadowMap.autoUpdate; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.autoUpdate = false;
        if (A.schritt < 6) { const { cc } = A; if (cc.coordinateSystem !== renderer.coordinateSystem) { cc.coordinateSystem = renderer.coordinateSystem; cc.updateCoordinateSystem(); } cc.updateMatrixWorld(true); this.scene.environment = this.grund || alt; const ende = zeigen && zeigen(A.m); renderer.setRenderTarget(A.rt, A.schritt); renderer.clear(); renderer.render(this.scene, cc.children[A.schritt]); if (ende) ende(); this.scene.environment = alt; }
        else { const pm = new THREE.PMREMGenerator(renderer); A.env = pm.fromCubemap(A.rt.texture); pm.dispose(); A.rt.dispose(); this.bilder.set(A.id, A); this.arbeit = null; for (const [k, w] of this.bilder) { if (this.bilder.size <= 3) break; if (k === this.raum) continue; w.env.dispose(); this.bilder.delete(k); } }
        A.schritt++; renderer.toneMapping = tm; renderer.shadowMap.autoUpdate = sh; renderer.setRenderTarget(ziel);
    }
    setzen(id) { const q = this.bilder.get(id), u = this.gitter.u; this.bilder.delete(id); this.bilder.set(id, q); this.scene.environment = q.env.texture; u.uLgKa.value.copy(q.a); u.uLgKb.value.copy(q.b); u.uLgKm.value.copy(q.m); this.raum = id; }
    // jedes Bild: id = Raum, in dem Astro steht
    update(renderer, id, dt, zeigen) {
        if (!this.gitter.fertig || !id) return; const u = this.gitter.u.uLgBlende;
        if (!this.bilder.has(id)) { if (this.arbeit && this.arbeit.id !== id) { this.arbeit.rt.dispose(); this.arbeit = null; } if (!this.arbeit) this.arbeit = this.beginnen(id); if (this.arbeit) this.schritt(renderer, this.arbeit, zeigen); }
        if (id !== this.raum && this.bilder.has(id)) { u.value = Math.max(0, u.value - dt * 7); if (u.value <= 0) this.setzen(id); } else if (u.value < 1) u.value = Math.min(1, u.value + dt * 5);
    }
}
