// Astro räumt auf – Teil 15 (T15-2): eine Landestelle auf dem Planeten suchen. Fliegt ein Schiff tief, liegt unter ihm ein Ring auf dem Boden: grün = eben genug, rot = zu steil.
// Ist es zu steil, zeigt ein Pfeil am Ring zur nächsten ebenen Stelle, dazu kommt eine Marke im Bild. E startet die Landehilfe wie über einem Pad. Gelandet wird in js/bodenort.js.
import * as THREE from '../three.module.min.js';
import { PLANET, HIER } from './daten/planet.js';
import { bodenHoehe, messen, hoehenDa } from './daten/boden.js';
import { BORD } from './daten/schiffsraeume.js';

export const LANDE = { sehen: 80, greifen: 60, tempo: 45, hang: 2.5, auf: 14, brocken: 1, suchen: 240, zuFuss: 1500 };   // Ring ab dieser Höhe, Landehilfe ab dieser Höhe und bis zu diesem Tempo; erlaubter Höhenunterschied (m) auf so viel Metern; größere Brocken liegen im Weg; so weit wird nach einer ebenen Stelle gesucht
const R = PLANET.r, GRUEN = new THREE.Color(0x4ade80), ROT = new THREE.Color(0xf87171), N = 72, _v = new THREE.Vector3(), _q = new THREE.Quaternion();

export class Landung {
    constructor(G) {
        this.G = G; this.an = false; this.hier = null; this.eben = null; this.t = 0; this.k = 0; this.innen = {};
        const g = new THREE.BufferGeometry(), P = this.P = new THREE.BufferAttribute(new Float32Array((N + 1) * 4 * 3), 3), U = new Float32Array((N + 1) * 4 * 2), I = []; P.setUsage(THREE.DynamicDrawUsage);
        for (let i = 0; i <= N; i++) for (let j = 0; j < 4; j++) { U[(i * 4 + j) * 2] = i / N; U[(i * 4 + j) * 2 + 1] = j / 3; if (i < N && j < 3) { const a = i * 4 + j, b = a + 4; I.push(a, b, a + 1, a + 1, b, b + 1); } } g.setAttribute('position', P); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
        const mat = f => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { uF: { value: GRUEN.clone() }, uT: { value: 0 }, uK: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uF; uniform float uT, uK; varying vec2 vU; void main(){ ' + f + ' }' });
        // Innen eine zarte Fläche, dann das Band mit laufenden Strichen
        this.ring = new THREE.Mesh(g, mat('float band = smoothstep(.62, .7, vU.y) * (1. - smoothstep(.94, 1., vU.y)), s = smoothstep(.0, .06, fract(vU.x * 24. - uT * .6) - .12); gl_FragColor = vec4(uF, uK * (band * mix(.35, .95, s) + .16 * vU.y * vU.y * step(vU.y, .7)));'));
        const pf = new THREE.BufferGeometry(); this.pfeilP = new THREE.BufferAttribute(new Float32Array(7 * 3), 3); pf.setAttribute('position', this.pfeilP); pf.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(14), 2)); pf.setIndex([0, 1, 2, 3, 4, 5, 4, 6, 5]);
        this.pfeil = new THREE.Mesh(pf, mat('gl_FragColor = vec4(uF, uK * (.7 + .3 * sin(uT * 5.)));')); this.pfeil.material.uniforms.uF.value.setHex(0xffd166); this.gruppe = new THREE.Group(); this.gruppe.name = 'landering'; this.gruppe.visible = false; for (const o of [this.ring, this.pfeil]) { o.frustumCulled = false; o.renderOrder = 4; this.gruppe.add(o); } G.scene.add(this.gruppe);
    }
    // Radius unter einem Schiff, der eben sein muss, und der Radius des fertigen Landeplatzes (Rampe und ein paar Schritte mit)
    radius(D) { return Math.max(LANDE.auf / 2, (D.kollision ? D.kollision.laenge : 12) / 2 + 1.5); }
    platz(D) { const B = BORD[D.id], r = this.radius(D); return B ? Math.max(r + 1, Math.hypot(...B.rampe.fuss) + 3.5) : r + 2; }
    grenze(r) { return LANDE.hang * r * 2 / LANDE.auf; }
    // Richtung vom Mittelpunkt (Rahmen des Depots) zu einem Punkt der Welt
    richtung(p, o = new THREE.Vector3()) { return o.copy(p).sub(HIER.mitte).applyQuaternion(this.G.gfx.planet.welt).normalize(); }
    pruefen(n, r) { const m = messen(n, r), steil = m.weit > this.grenze(r), wrack = !steil && this.G.absturz.imWeg(n, r), posten = !steil && this.G.posten.imWeg(n, r), fels = !steil && !wrack && !posten && (this.G.steine.imWeg(n, r) || this.G.asteroiden.boden.imWeg(n, r)); return { n, r, h: m.mittel, weit: m.weit, steil, fels, wrack, posten, ok: !steil && !fels && !wrack && !posten }; }
    // Nächste ebene Stelle rund um n: Kreise nach außen, die erste passende gewinnt
    suchen(n, r) {
        const x = new THREE.Vector3(1, 0, 0); if (Math.abs(n.x) > 0.8) x.set(0, 0, 1); x.addScaledVector(n, -x.dot(n)).normalize(); const z = new THREE.Vector3().crossVectors(x, n), st = Math.max(7, r * 0.6);
        for (let d = st; d <= Math.max(LANDE.suchen, r * 9); d += st) { const m = Math.max(8, Math.min(28, Math.round(d * 6.28 / (st * 1.3)))); for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2 + d, q = n.clone().multiplyScalar(R).addScaledVector(x, Math.cos(a) * d).addScaledVector(z, Math.sin(a) * d).normalize(); if (messen(q, r * 1.1).weit < this.grenze(r) * 0.85 && !this.G.steine.imWeg(q, r) && !this.G.asteroiden.boden.imWeg(q, r) && !this.G.absturz.imWeg(q, r) && !this.G.posten.imWeg(q, r)) return q; } } return null;
    }
    // Punkt auf dem Boden über der Richtung n, auf der echten Kugel (js/rahmen.js kennt solche Punkte am Merkmal echt)
    punkt(n, hoch = 0) { const r = R + bodenHoehe(n.x, n.y, n.z) + hoch, M = PLANET.mitte, p = new THREE.Vector3(n.x * r + M.x, n.y * r + M.y, n.z * r + M.z); p.echt = true; return p; }
    get hoehe() { const G = this.G; return G.gfx.planet.grund(G.player.pos) - G.flight.H / 2; }
    get bereit() { return this.an && this.hier && this.hoehe < LANDE.greifen; }
    // Marke zur nächsten ebenen Stelle (js/ui.js)
    get marke() { return this.an && !this.hier.ok && this.eben ? this.punkt(this.eben, 3) : null; }
    // Satz für den Hinweis in der Mitte
    get text() { const h = this.hier; if (h.ok) return null; const weg = this.eben ? ` Eben ist es ${Math.max(5, Math.round(this.eben.distanceTo(h.n) * R / 5) * 5)} m weiter, folge dem Pfeil` : ' Flieg ein Stück weiter'; return (h.wrack ? 'Das Wrack liegt im Weg.' : h.posten ? 'Hier steht der Außenposten.' : h.fels ? 'Ein Brocken liegt im Weg.' : 'Zu steil zum Landen.') + weg; }
    // E gedrückt. true = hier unten war das gemeint, auch wenn es nicht geht
    taste() {
        const G = this.G; if (!this.bereit) return false; if (G.player.vel.length() > LANDE.tempo) { G.ui.flash('Zu schnell zum Landen'); G.sound.deny(); return true; }
        this.messen(); if (!this.hier.ok) { G.ui.flash(this.hier.wrack ? 'Hier liegt das Wrack' : this.hier.posten ? 'Hier steht der Außenposten' : this.hier.fels ? 'Hier liegt ein großer Brocken' : 'Hier ist es zu steil'); G.sound.deny(); return true; } G.boden.landen(this.hier); return true;
    }
    messen() { const F = this.G.flight; this.hier = this.pruefen(this.richtung(this.G.player.pos), this.radius(F.def)); }
    update(dt) {
        const G = this.G, F = G.flight; let an = G.flying && !!F.def && !G.probe && hoehenDa() && G.gfx.planet.gelaende.da && HIER.id !== 'boden'; if (an) an = this.hoehe < LANDE.sehen + (this.an ? 8 : 0) && !F.canLand();
        this.an = an && !F.landung; this.k += ((this.an ? 1 : 0) - this.k) * Math.min(1, dt * 5); if (!this.an) { this.hier = this.eben = null; this.t = 0; this.gruppe.visible = this.k > 0.02 && G.flying && !F.landung; if (!this.gruppe.visible) this.k = 0; else for (const o of [this.ring, this.pfeil]) o.material.uniforms.uK.value = this.k; return; }
        if (BORD[F.id] && this.innen[F.id] === undefined) { const id = F.id; this.innen[id] = false; G.bord.laden(id).then(R => { this.innen[id] = !!R; }); }   // Innenraum schon im Anflug holen: Nach der Landung steht Astro auf der Brücke
        this.messen(); const h = this.hier; this.t -= dt; if (h.ok || (this.eben && this.eben.distanceTo(h.n) * R > 300)) { this.eben = null; if (!h.ok) this.t = 0; } if (!h.ok && this.t <= 0) { this.t = 0.6; const e = this.eben; if (!e || e.distanceTo(h.n) * R > 90 || !this.pruefen(e, h.r).ok) this.eben = this.suchen(h.n, h.r); }
        this.legen(h, dt);
    }
    // Ring und Pfeil dem Gelände nach auf den Boden legen, Punkte ab der Stelle unter dem Schiff
    legen(h, dt) {
        const G = this.G, n = h.n, x = new THREE.Vector3(1, 0, 0), z = new THREE.Vector3(), P = this.P, B = R + bodenHoehe(n.x, n.y, n.z), um = _q.copy(G.gfx.planet.welt).invert(); if (Math.abs(n.x) > 0.8) x.set(0, 0, 1); x.addScaledVector(n, -x.dot(n)).normalize(); z.crossVectors(x, n);
        const auf = (a, b, hoch) => { _v.copy(n).multiplyScalar(R).addScaledVector(x, a).addScaledVector(z, b).normalize(); return _v.multiplyScalar(R + bodenHoehe(_v.x, _v.y, _v.z) + hoch).addScaledVector(n, -B); };
        for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 4; j++) { const r = h.r * [0.55, 0.84, 0.94, 1.02][j]; auf(c * r, s * r, 0.12); P.setXYZ(i * 4 + j, _v.x, _v.y, _v.z); } } P.needsUpdate = true;
        const e = this.eben; this.pfeil.visible = !!e; if (e) { const dx = e.dot(x), dz = e.dot(z), l = Math.hypot(dx, dz) || 1, c = dx / l, s = dz / l, r = h.r + 1.5, w = h.r * 0.22, Q = this.pfeilP, pt = (i, v, q) => { auf(c * v - s * q, s * v + c * q, 0.2); Q.setXYZ(i, _v.x, _v.y, _v.z); }; pt(0, r + w * 2.6, 0); pt(1, r + w * 1.1, -w); pt(2, r + w * 1.1, w); pt(3, r, -w * 0.4); pt(4, r + w * 1.1, -w * 0.4); pt(5, r, w * 0.4); pt(6, r + w * 1.1, w * 0.4); Q.needsUpdate = true; }
        const g = this.gruppe; g.position.copy(n).multiplyScalar(B).applyQuaternion(um).add(HIER.mitte); g.quaternion.copy(um); g.visible = true;
        for (const o of [this.ring, this.pfeil]) { o.material.uniforms.uK.value = this.k; o.material.uniforms.uT.value += dt; } this.ring.material.uniforms.uF.value.lerp(h.ok ? GRUEN : ROT, Math.min(1, dt * 10));
    }
}
