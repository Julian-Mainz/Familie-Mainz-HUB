// Astro räumt auf – Teil 14 (T14-1): der große Planet unter den Stationen und die Lage „oben“ für Schiffe, die um ihn herumfliegen.
// Der Planet liegt in einer eigenen Szene zwischen Himmel und Stationen (js/gfx.js) und teilt sich mit den Stationen die Tiefe: Was hinter dem Horizont liegt, verdeckt er.
// oben (Drehung): Wer um die Kugel fliegt, nimmt Himmel und Sonne mit. So steht die Sonne an jedem Ort gleich, und jede Station hat dasselbe Licht. An jedem Ort ist die Drehung null.
// Alles hier gilt in der Welt des nächsten Orts (HIER in js/daten/planet.js). Den Wechsel von einer Welt in die nächste macht js/rahmen.js, die Kugel dreht sich dabei passend mit.
import * as THREE from '../three.module.min.js';
import { PLANET, HIER, weich, rundung, hoeheUeber, strecke, verdeckt, ortsAbstand } from './daten/planet.js';
import { ORTE } from './daten/orte.js';
import { bodenHoehe } from './daten/boden.js';
import { Gelaende } from './gelaende.js';

const MITTE = new THREE.Vector3(PLANET.mitte.x, PLANET.mitte.y, PLANET.mitte.z), HOCH = new THREE.Vector3(0, 1, 0);
const _n = new THREE.Vector3(), _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _g = new THREE.Vector3(), _q3 = new THREE.Vector3(), _h = new THREE.Vector3(), _s = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- Spiegelungen: Das Umgebungsbild gilt für das Depot. Unterwegs dreht es sich mit dem Himmel mit (three.js r160 kann das nicht von Haus aus) ----------
class GeteilteMatrix extends THREE.Matrix3 { clone() { return this; } }     // alle Materialien teilen sich diese eine Matrix, auch nach dem Kopieren der Uniforms
const ENV_DREH = new GeteilteMatrix(), GERADE = new THREE.Matrix3(), _m4 = new THREE.Matrix4();
{ const k = 'envmap_physical_pars_fragment', C = THREE.ShaderChunk; C[k] = C[k].replace('#ifdef USE_ENVMAP', '#ifdef USE_ENVMAP\n\tuniform mat3 envDreh;').replace(/inverseTransformDirection\( (\w+), viewMatrix \)/g, '( envDreh * inverseTransformDirection( $1, viewMatrix ) )');
    for (const s of ['standard', 'physical']) THREE.ShaderLib[s].uniforms.envDreh = { value: ENV_DREH }; }

// Höhen und Steigung des Bodens, auch für die Sternkarte (js/sternkarte.js)
export const BODEN = `// eine Lage: Kachel aus drei Richtungen; liefert Steigung (xyz) und Helligkeit (w). dreh: jede Lage liegt anders, damit sich nichts sichtbar wiederholt
vec4 lage(vec3 p, vec3 w, float gr, float dreh){
  float c = cos(dreh), s = sin(dreh); mat2 D = mat2(c, s, -s, c); vec3 q = p / gr;
  vec3 a = texture2D(tB, D * q.zy + dreh).xyz, b = texture2D(tB, D * q.xz + dreh * 1.7).xyz, d = texture2D(tB, D * q.xy + dreh * 2.3).xyz;
  vec2 f = vec2(2., -2.), ga = ((a.xy - .5) * f) * D, gb = ((b.xy - .5) * f) * D, gd = ((d.xy - .5) * f) * D;   // Bildzeilen laufen nach unten, deshalb das Minus
  return vec4(vec3(0., ga.y, ga.x) * w.x + vec3(gb.x, 0., gb.y) * w.y + vec3(gd.x, gd.y, 0.) * w.z, dot(vec3(a.z, b.z, d.z), w) - .5);
}
`;

export class Planet {
    constructor(sonne, tex, guete) {
        this.himmelSonne = sonne; this.sonne = sonne.clone(); this.erdlicht = new THREE.Vector3(0, -1, 0.15).normalize(); this.oben = new THREE.Quaternion(); this.zurueck = new THREE.Quaternion(); this.ort = new THREE.Vector3(); this.mitte = MITTE; this.welt = new THREE.Quaternion(); this.sonneEcht = sonne.clone();   // welt = Drehung aus dieser Welt in die des Depots, dort liegt die Landschaft fest
        this.scene = new THREE.Scene(); const seg = guete === 'low' ? 160 : 256;
        this.boden = new THREE.Mesh(new THREE.SphereGeometry(PLANET.r, seg, seg / 2), new THREE.ShaderMaterial({
            defines: { LAGEN: guete === 'low' ? 3 : 4 }, uniforms: { tB: { value: tex('planet-boden.jpg', false) }, uSonne: { value: this.sonneEcht }, uMitte: { value: MITTE }, uWelt: { value: new THREE.Matrix3() } },
            vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }',
            fragmentShader: `uniform sampler2D tB; uniform vec3 uSonne, uMitte; uniform mat3 uWelt; varying vec3 vP;
${BODEN}void main(){
  vec3 n = normalize(vP), w = pow(abs(n), vec3(6.)); w /= w.x + w.y + w.z; vec3 V = uWelt * (cameraPosition - uMitte) - vP; float weit = length(V); V /= weit;
  vec4 A = lage(vP, w, 7300., .4), B = lage(vP, w, 1730., 2.1), C = lage(vP, w, 390., 4.4);
  vec3 g = A.xyz * .55 + B.xyz * .55 + C.xyz * .48; float h = A.w * .75 + B.w * .5 + C.w * .4;
  #if LAGEN > 3
  vec4 E = lage(vP, w, 83., 5.3); g += E.xyz * .42; h += E.w * .35;
  #endif
  float meer = smoothstep(-.10, .13, lage(vP, w, 31000., 1.2).w + A.w * .35);                     // große dunkle Ebenen und helles Hochland
  g *= mix(.62, 1.08, meer); vec3 N = normalize(n - (g - n * dot(g, n)));
  float tag = dot(n, uSonne), s = dot(N, uSonne), l = (s + sqrt(s * s + .012)) * .5 * smoothstep(-.06, .10, tag), v = max(dot(N, V), .0);
  vec3 farbe = mix(vec3(.118, .119, .128), vec3(.300, .287, .268), meer) * (1. + h * 1.5);
  float mond = l * mix(1., 2. / max(l + v, .28) * .62, .55);                                       // Staub wirft Licht zurück: am Rand kaum dunkler als in der Mitte
  vec3 col = farbe * (mond * vec3(1., .955, .885) * 1.75 + vec3(.022, .026, .036));
  gl_FragColor = vec4(max(col, 0.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
        this.boden.position.copy(MITTE); this.scene.add(this.boden);
        this.gelaende = new Gelaende(this, tex, guete); this.scene.add(this.gelaende.gruppe); this.scene.onBeforeRender = (r, s, cam) => this.gelaende.richten(cam);   // T15-1: echte Berge und Krater, die glatte Kugel ist nur noch Ersatz
    }
    // Höhe über dem Gelände an dieser Stelle (m); steil = Richtung, in die der Boden dort zeigt
    grund(p) { _g.copy(p).sub(MITTE).applyQuaternion(this.welt); return _g.length() - PLANET.r - bodenHoehe(_g.x, _g.y, _g.z); }
    steil(p, o = new THREE.Vector3()) {
        const n = this.senkrecht(p, _s), x = _x.set(1, 0, 0); if (Math.abs(n.x) > 0.8) x.set(0, 0, 1); x.addScaledVector(n, -x.dot(n)).normalize(); const z = _z.crossVectors(x, n), h = a => this.grund(_h.copy(p).add(a)), w = 3;
        const dx = (h(_a.copy(x).multiplyScalar(-w)) - h(_a.copy(x).multiplyScalar(w))) / (2 * w), dz = (h(_a.copy(z).multiplyScalar(-w)) - h(_a.copy(z).multiplyScalar(w))) / (2 * w); return o.copy(n).addScaledVector(x, -dx).addScaledVector(z, -dz).normalize();
    }
    // In die Welt eines Orts wechseln: Mittelpunkt und Landschaft stimmen danach dort. „oben“ dreht js/rahmen.js mit
    wechsel(id) {
        const L = ORTE[id]; HIER.id = id; Object.assign(HIER.mitte, L.mitte); [HIER.ort.x, HIER.ort.y, HIER.ort.z] = L.p; MITTE.copy(HIER.mitte);
        this.welt.fromArray(L.q); this.boden.position.copy(MITTE); this.boden.quaternion.copy(this.welt).invert(); this.boden.material.uniforms.uWelt.value.setFromMatrix4(_m4.makeRotationFromQuaternion(this.welt)); this.fertig();
    }
    // Das Umgebungsbild dreht sich nur in dieser Szene mit (Stationen und Schiffe draußen), nicht in Räumen, Cockpit und Hand
    spiegelt(szene) { szene.onBeforeRender = () => { ENV_DREH.setFromMatrix4(_m4.makeRotationFromQuaternion(this.zurueck)); }; szene.onAfterRender = () => { ENV_DREH.copy(GERADE); }; }
    // „oben“ an einem Punkt: an einer Station +y, weiter draußen geneigt bis zur Senkrechten über dem Boden
    richtung(p, o = new THREE.Vector3()) {
        const w = rundung(p); o.set(0, 1, 0); if (w <= 0) return o; const n = this.senkrecht(p, _a); if (w >= 1) return o.copy(n);
        const t = Math.acos(Math.max(-1, Math.min(1, n.y))), s = Math.sin(t); return s < 1e-6 ? o : o.multiplyScalar(Math.sin((1 - w) * t) / s).addScaledVector(n, Math.sin(w * t) / s).normalize();
    }
    senkrecht(p, o = new THREE.Vector3()) { return o.copy(p).sub(MITTE).normalize(); }
    // Sprung oder Laden: kürzeste Drehung vom Ort hierher
    setze(p) { this.ort.copy(p); this.oben.setFromUnitVectors(HOCH, this.richtung(p, _n)); this.fertig(); }
    // Drehung um die eigene Hochachse gegenüber setze(): So viel hat man sich durch einen Rundweg um die Kugel verdreht
    get dreh() { _q.setFromUnitVectors(HOCH, this.richtung(this.ort, _n)).invert().multiply(this.oben); return wrap(2 * Math.atan2(_q.y, _q.w)); }
    // Jedes Bild: „oben“ wandert mit dem Schiff mit, die Geschwindigkeit auch. Auf dem Weg zu einem Ort dreht sich der Himmel nach und nach in seine Grundstellung zurück.
    // Rückgabe: so viel muss der Kurs (yaw) ausgleichen, damit das Schiff in dieselbe Richtung zeigt
    folge(p, vel) {
        if (this.ort.distanceToSquared(p) > 1e6) { this.setze(p); return 0; }
        const alt = ortsAbstand(this.ort), neu = ortsAbstand(p); if (neu < PLANET.flach && alt < PLANET.flach) { this.ort.copy(p); return 0; }
        const n = this.richtung(p, _n).clone(); _q.setFromUnitVectors(_a.copy(HOCH).applyQuaternion(this.oben).normalize(), n); this.oben.premultiply(_q); if (vel) vel.applyQuaternion(_q); this.ort.copy(p); let aus = 0;
        const g = d => weich(PLANET.flach, PLANET.ausdrehen, d); if (neu < alt && neu < PLANET.ausdrehen) { const d = this.dreh, soll = d * (g(neu) / Math.max(1e-9, g(alt))); aus = d - soll; this.oben.setFromUnitVectors(HOCH, n).multiply(_p.setFromAxisAngle(HOCH, soll)); }
        this.fertig(); return aus;
    }
    fertig() { this.oben.normalize(); this.zurueck.copy(this.oben).invert(); this.sonne.copy(this.himmelSonne).applyQuaternion(this.oben); this.sonneEcht.copy(this.sonne).applyQuaternion(this.welt); this.erdlicht.set(0, -1, 0.15).applyQuaternion(this.oben).normalize(); }
    // Nicht in den Boden und nicht ins Leere. frei = so viel Platz bleibt zum Boden, tiefer = so weit liegt p gerade schon darunter (Schiffe prüfen Bug und Heck, js/shipfly.js).
    // Gibt 'tief', 'hoch' oder null zurück. Am Boden bleibt nur das Tempo, das am Hang entlangführt; aufprall = so schnell ging es hinein (m/s)
    grenze(p, vel, frei = PLANET.anzug, tiefer = frei - this.grund(p)) {
        this.aufprall = 0; const n = this.senkrecht(p, _n);
        if (tiefer > 0) { p.addScaledVector(n, tiefer); const N = this.steil(p, _q3), vn = vel.dot(N); if (vn < 0) { this.aufprall = -vn; vel.addScaledVector(N, -vn); } return 'tief'; }
        const h = hoeheUeber(p); if (h <= PLANET.hoch) return null; const vn = vel.dot(n); p.addScaledVector(n, PLANET.hoch - h); if (vn > 0) vel.addScaledVector(n, -vn); return 'hoch';
    }
    // Wohin eine Marke zeigt: ein sichtbares Ziel dort, wo es steht; ein Ziel hinter dem Horizont in Flugrichtung um die Kugel herum
    wegweiser(von, ziel, o = new THREE.Vector3()) {
        const weit = strecke(von, ziel); o.copy(ziel); if (weit < 9500) return o; const t = verdeckt(von, ziel) ? 1 : weich(9500, 11300, weit), n = this.senkrecht(von, _n);
        const r = _a.copy(ziel).sub(von), d = r.length(); r.divideScalar(d); const flach = r.clone().addScaledVector(n, -r.dot(n)); if (flach.lengthSq() < 1e-8) return o; return o.copy(r.lerp(flach.normalize(), t).normalize()).multiplyScalar(Math.min(d, 5000)).add(von);
    }
}
