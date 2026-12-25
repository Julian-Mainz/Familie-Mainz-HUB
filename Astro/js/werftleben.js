// Astro räumt auf – Leben auf der Nordstern-Werft (Teil 12, T12-6): Bibers sechs Lehrlinge, die Laufkatzen der beiden Portalkräne, zwei Frachtdrohnen und die Fähre,
// die ab und zu Besuch bringt. Orte, Namen und Wege stehen in js/daten/werft.js, Modelle in modelle/werft-leben.glb (werkstatt/leben.py).
// Jedes Teil gibt es einmal als InstancedMesh für alle; Farben und Schatten stecken in den Eckfarben. Bewegt wird nur, solange jemand nah genug ist (js/werft.js ruft update).
import * as THREE from '../three.module.min.js';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';
import { ORT, armWinkel, FAEHRDOCK, LEHRLINGE, KRAENE, KRAN, FRACHT } from './daten/werft.js';
import { ladeModell } from './kern/asset.js';
import { flaeche } from './kern/oberflaeche.js';
import { spielMaterialien, eigenLicht } from './ships.js';
import { drohne, kiste, pendelschiff, Farben } from './padleben.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), EINS = V(1, 1, 1), _p = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = M4(), _s = V(), WEISS = new THREE.Color(1, 1, 1);
const weich = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), wrap = q => Math.atan2(Math.sin(q), Math.cos(q)), gegen = (a, b, k) => a + (b - a) * Math.min(1, k), klemm = (x, a, b) => Math.max(a, Math.min(b, x));
// Zerlegt eine Drehung um einen Arm in den Rahmen der Werft
const drehen = (i, x, z) => { const w = i == null ? 0 : armWinkel(i), s = Math.sin(w), c = Math.cos(w); return [x * c + z * s, -x * s + z * c]; };
const GEHT = 1.15, REICHWEITE = 1.9, SICHT = 230, FUNKEN = 60, GANG = 7.5, PODEST = 1.7;      // Schritte m/s, Abklatschen, sichtbar bis, Funken, Watscheln, Größe der Kiste unter den Füßen
const HALTUNG = {                                                                // Werkzeug, Arme [rechts, links] nach vorn (Bogenmaß), Neigung des Kopfs
    schweissen: { zeug: 'WZ_BRENNER', arme: [-1.8, -1.35], kopf: -0.18 }, haemmern: { zeug: 'WZ_HAMMER', arme: [-1.2, -0.7], kopf: 0.12 }, tragen: { zeug: null, arme: [-1.25, -1.25], kopf: 0 },
    polieren: { zeug: 'WZ_POLIERER', arme: [-1.35, -1.2], kopf: 0 }, giessen: { zeug: 'WZ_KANNE', arme: [-1.0, -0.3], kopf: 0.25 }, winken: { zeug: 'WZ_STAB', arme: [-0.3, -0.3], kopf: -0.05 },
};
const WER = l => ({ n: l.name, job: 'Lehrling bei Biber', id: 'biber' });

export class Werftleben {
    constructor(werft) {
        this.werft = werft; this.G = werft.G; this.t = 0; const g = this.group = new THREE.Group(); g.name = 'werft-leben'; werft.nahTeile.add(g); this.teile = {}; this.bereit = false;
        this.leute = LEHRLINGE.map((d, i) => { const o = { d, i, nr: 0, warte: 0, geht: 0, klatsch: 0, kopf: 0, laeuft: false, ton: 1 + i * 0.3, hieb: 0 }; if (d.weg) { o.weg = d.weg.map(([x, z, w, b]) => { const [a, c] = drehen(d.arm, x, z); return { x: a, z: c, w, b: b == null ? null : b + (d.arm == null ? 0 : armWinkel(d.arm)) }; }); o.x = o.weg[0].x; o.z = o.weg[0].z; o.yaw = o.soll = o.weg[0].b; o.warte = o.weg[0].w; o.richtung = 1; } else { const [a, c] = drehen(d.arm, d.x, d.z); o.x = a; o.z = c; o.yaw = o.soll = d.blick + (d.arm == null ? 0 : armWinkel(d.arm)); } return o; });
        this.kraene = KRAENE.map(k => ({ k, x: k.seite, y: KRAN.unten, t: k.t })); this.frachter = [0, 0.5].map(v => ({ v, p: V(), yaw: 0 })); this.faehre = { phase: 'weg', t: 25 };
        this.funkenBauen();
    }
    laden() { return ladeModell('werft-leben').then(m => { if (m) this.bauen(m); }); }
    // ---------- Modelle ----------
    bauen(m) {
        spielMaterialien(m, 'l3', true); const matt = this.matt = flaeche('haut_leben', { color: 0xffffff, roughness: 0.5, metalness: 0.15, innen: true }); eigenLicht(matt, 0.26); matt.lampen = this.werft.deckLicht; const licht = this.licht = new THREE.MeshBasicMaterial({ vertexColors: true });
        const anzahl = { KRAN: KRAENE.length, LEHR: LEHRLINGE.length, WZ_STAB: 2, WZ_KISTE: 3 };
        for (const o of [...m.children]) { const L = { matt: [], licht: [] }, bunt = /^LEHR_(HELM|LATZ)$/.test(o.name); o.updateMatrixWorld(true);
            o.traverse(q => { if (!q.isMesh) return; const mt = q.material, g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(), n = g.attributes.position.count, A = g.attributes.color, an = mt.name.startsWith('leucht_'), c = an ? mt.emissive.clone().multiplyScalar(Math.min(2.6, mt.emissiveIntensity)) : mt.name.startsWith('glas') ? new THREE.Color(0x16323c) : bunt && mt.name === 'container_hell' ? WEISS : mt.color, F = new Float32Array(n * 3), P = new Float32Array(n * 3), N = new Float32Array(n * 3);
                const B = g.attributes.position, Q = g.attributes.normal; for (let i = 0; i < n; i++) { P.set([B.getX(i), B.getY(i), B.getZ(i)], i * 3); N.set([Q.getX(i), Q.getY(i), Q.getZ(i)], i * 3); F.set(A && !an ? [c.r * A.getX(i), c.g * A.getY(i), c.b * A.getZ(i)] : [c.r, c.g, c.b], i * 3); }
                const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(F, 3)); L[an ? 'licht' : 'matt'].push(r); });
            const n = anzahl[o.name] || anzahl[o.name.split('_')[0]] || 1; this.teile[o.name] = this.viele(L, n, matt, licht); if (bunt) LEHRLINGE.forEach((d, i) => this.teile[o.name][0].setColorAt(i, new THREE.Color(d.farbe))); }
        const F = new Farben(), D = drohne(), K = kiste(), nimm = q => ({ matt: q.matt, licht: q.licht }); this.teile.DROHNE = this.viele(nimm(D), 2, matt, licht); this.teile.FRACHT = this.viele(nimm(K), 2, matt, licht); this.teile.FRACHT[0].setColorAt(0, new THREE.Color(0xd0692f)); this.teile.FRACHT[0].setColorAt(1, new THREE.Color(0x3f78a8));
        // kleine Lackdrohne zum Umlackieren (js/lack.js): Kugel mit Düse, zwei Ringen und Farbtank
        F.add(new THREE.SphereGeometry(0.42, 18, 12).scale(1, 0.72, 1), 0xc9ced4).add(new THREE.CylinderGeometry(0.2, 0.24, 0.5, 14).translate(0, 0.42, -0.12), 0xd9691e).add(new THREE.CylinderGeometry(0.05, 0.11, 0.4, 10).rotateX(Math.PI / 2).translate(0, -0.05, 0.52), 0x272d34).box(0.26, 0.07, 0.03, 0, 0.1, 0.4, 0x9ff5e6, 2.4);
        for (const s of [-1, 1]) F.add(new THREE.TorusGeometry(0.26, 0.05, 8, 20).rotateX(Math.PI / 2).translate(s * 0.68, 0.02, 0), 0x7b858f).add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16).translate(s * 0.68, 0, 0), 0x7fd8ff, 1.7);
        const g = [F.geo('matt'), F.geo('licht')]; this.werft.lackDrohne = () => { const o = new THREE.Group(); o.add(new THREE.Mesh(g[0], this.farbMatt), new THREE.Mesh(g[1], licht)); return o; }; this.farbMatt = this.G.padleben ? this.G.padleben.matt : matt;
        this.bereit = true; this.update(0);
    }
    viele(L, n, matt, licht) { return ['matt', 'licht'].filter(k => L[k].length).map(k => { const o = new THREE.InstancedMesh(mergeGeometries(L[k], false), k === 'matt' ? matt : licht, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = k === 'matt'; if (k === 'matt') for (let i = 0; i < n; i++) o.setColorAt(i, WEISS); this.group.add(o); return o; }); }
    setze(name, i, m) { const T = this.teile[name]; if (T) for (const o of T) o.setMatrixAt(i, m); }
    funkenBauen() {
        const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), v = x.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(0.2, 'rgba(190,225,255,.8)'); v.addColorStop(1, 'rgba(60,120,255,0)'); x.fillStyle = v; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c);
        const punkte = (n, o) => { const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(n * 3).fill(-999), 3), F = new THREE.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', P); g.setAttribute('color', F); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: t, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...o })); m.frustumCulled = false; this.group.add(m); return { P, F }; };
        this.blitz = punkte(3, { size: 1.0 }); this.spruehen = { ...punkte(FUNKEN, { size: 0.14 }), L: Array.from({ length: FUNKEN }, () => ({ l: 0, v: V() })), nr: 0 };      // Lichtbogen (Knabber, zwei Kräne) und fallende Funken
    }
    funke(p, stark = 1, wasser = false) { const S = this.spruehen, q = S.L[S.nr], w = Math.random() * 6.283; q.l = 0.35 + Math.random() * 0.45; q.w = wasser; q.v.set(Math.cos(w) * (0.6 + Math.random() * 1.4), Math.random() * 2.4, Math.sin(w) * (0.6 + Math.random() * 1.4)).multiplyScalar(stark); S.P.setXYZ(S.nr, p.x, p.y, p.z); S.nr = (S.nr + 1) % FUNKEN; }
    bogen(i, p, an) { const k = an ? 0.5 + Math.random() * 1.5 : 0; if (an) this.blitz.P.setXYZ(i, p.x, p.y, p.z); this.blitz.F.setXYZ(i, k, k, k); if (an && Math.random() < 0.7) this.funke(p); }
    // ---------- Jedes Bild ----------
    // da = Astro ist zu Fuß hier (Koordinaten der Werft), sonst null; auge = Kamera in Werftkoordinaten
    update(dt, da = null, auge = null) {
        if (!this.bereit) return; const nah = !auge || auge.length() < SICHT; this.group.visible = nah; if (!nah) { if (this.faehreM) this.faehreM.visible = false; return; } this.t += dt; const vol = p => da ? Math.max(0, 1 - Math.hypot(p.x - da.x, p.z - da.z) / 26) : 0;
        for (const o of this.leute) this.lehrling(o, dt, da, vol); this.kraene.forEach((k, i) => this.kran(k, i, dt, da, vol)); this.frachter.forEach((f, i) => this.fracht(f, i, dt)); this.faehreTick(dt);
        const S = this.spruehen; S.L.forEach((q, i) => { if (q.l <= 0) return; q.l -= dt; q.v.y -= 6 * dt; const a = Math.max(0, q.l) * 2.2; if (q.l <= 0) S.P.setXYZ(i, 0, -999, 0); else S.P.setXYZ(i, S.P.getX(i) + q.v.x * dt, Math.max(0.03, S.P.getY(i) + q.v.y * dt), S.P.getZ(i) + q.v.z * dt); if (q.w) S.F.setXYZ(i, a * 0.12, a * 0.3, a * 0.42); else S.F.setXYZ(i, a, a * 0.62, a * 0.25); }); for (const q of [S.P, S.F, this.blitz.P, this.blitz.F]) q.needsUpdate = true;
        for (const T of Object.values(this.teile)) for (const o of T) o.instanceMatrix.needsUpdate = true;
    }
    lehrling(o, dt, da, vol) {
        const { d, i } = o, G = this.G, H = HALTUNG[d.tut], t = this.t + i * 1.7, dx = da ? da.x - o.x : 0, dz = da ? da.z - o.z : 0, weit = da ? Math.hypot(dx, dz) : 1e9, zu = Math.atan2(dx, dz); o.weit = weit; if (o.klatsch > 0) { const vor = o.klatsch; o.klatsch -= dt; if (vor > 0.55 && o.klatsch <= 0.55) this.patsch(o); }
        // laufen: von Punkt zu Punkt, wartet auf Astro, wenn er im Weg steht
        let lauf = false, arbeit = !d.weg; if (o.weg) { const W = o.weg, n = W.length, im = weit < 1.35 || o.klatsch > 0;
            if (o.warte > 0) { arbeit = true; if (!im) o.warte -= dt; if (o.warte <= 0) { if (d.mit) { if (o.nr === 0) o.richtung = 1; if (o.nr === n - 1) o.richtung = -1; o.nr += o.richtung; } else o.nr = (o.nr + 1) % n; } else if (W[o.nr].b != null) o.soll = W[o.nr].b; }
            else if (!im) { const z = W[o.nr], ex = z.x - o.x, ez = z.z - o.z, l = Math.hypot(ex, ez), s = GEHT * dt; o.soll = Math.atan2(ex, ez); if (Math.abs(wrap(o.soll - o.yaw)) < 0.9) { lauf = true; if (l <= s) { o.x = z.x; o.z = z.z; if (z.w) { o.warte = z.w; if (d.mit && vol(o) > 0) G.sound.noise(0.1, 240, 0.12 * vol(o)); } else o.nr = (o.nr + (o.richtung || 1)) % n; } else { o.x += ex / l * s; o.z += ez / l * s; } } } }
        const soll = o.klatsch > 0 ? zu : o.soll; o.yaw += klemm(wrap(soll - o.yaw), -dt * 3.2, dt * 3.2); o.geht = gegen(o.geht, lauf ? 1 : 0, dt * 8);
        const podest = d.tut === 'schweissen' ? 0.5 * PODEST : 0, wackel = Math.sin(t * GANG) * 0.09 * o.geht, y = podest + Math.abs(Math.cos(t * GANG)) * 0.035 * o.geht + (o.klatsch > 0 ? Math.sin(Math.min(1, o.klatsch / 1.1) * Math.PI) * 0.22 : 0);
        const B = _m.compose(_p.set(o.x, y, o.z), _q.setFromEuler(_e.set(0, o.yaw, wackel, 'YXZ')), EINS), an = (m, x, y2, z, rx, ry, rz) => m.compose(_p.set(x, y2, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), EINS).premultiply(B);
        this.setze('LEHR_KOERPER', i, B); this.setze('LEHR_LATZ', i, B); const m = o.m || (o.m = M4());
        // Kopf: schaut zu Astro, wenn er da ist
        const ziel = weit < 5 ? klemm(wrap(zu - o.yaw), -1.15, 1.15) : Math.sin(t * 0.4) * 0.25 * (H.kopf > 0.1 ? 0.3 : 1), nick = weit < 5 ? -0.22 : H.kopf; o.kopf = gegen(o.kopf, ziel, dt * 5); o.nick = gegen(o.nick || 0, nick + Math.sin(t * 1.7) * 0.03, dt * 5);
        an(m, 0, 0.6, 0, o.nick, o.kopf, Math.sin(t * 0.8) * 0.05); this.setze('LEHR_KOPF', i, m); this.setze('LEHR_HELM', i, m); an(m, 0, 0.26, -0.2, 0.15 + Math.sin(t * 2.1) * 0.08 + o.geht * Math.sin(t * GANG * 2) * 0.08, Math.sin(t * 1.3) * 0.12, 0); this.setze('LEHR_SCHWANZ', i, m);
        // Arme und Werkzeug
        let [r, l] = H.arme, rz = 0, lz = 0, kipp = 0, beladen = false, werk = arbeit && o.klatsch <= 0;
        if (d.tut === 'haemmern') { const k = (t * 1.5) % 1, h = k < 0.7 ? weich(k / 0.7) : 1 - weich((k - 0.7) / 0.18); r = -1.05 - (werk ? h * 1.0 : 0); if (werk && k > 0.86 && !o.hieb) { o.hieb = 1; const v = vol(o); if (v > 0) { G.sound.tone(1450 + Math.random() * 200, 0.05, 'square', 0.035 * v, 0.6, 0.2); G.sound.noise(0.04, 2600, 0.09 * v); } } if (k < 0.5) o.hieb = 0; kipp = -h * 0.7; }
        else if (d.tut === 'polieren') { r += Math.sin(t * 5) * 0.16; l += Math.sin(t * 5) * 0.16; rz = Math.cos(t * 5) * 0.22; }
        else if (d.tut === 'schweissen') { kipp = -0.5; r += Math.sin(t * 1.1) * 0.06; rz = -0.25 + Math.sin(t * 0.5) * 0.12; }
        else if (d.tut === 'giessen') { kipp = arbeit ? 0.75 : 0; r = arbeit ? -1.35 : -0.75; rz = arbeit ? Math.sin(t * 0.9) * 0.3 : 0; l = arbeit ? -0.3 : Math.sin(t * GANG) * 0.4; }
        else if (d.tut === 'tragen') { beladen = !(o.richtung < 0 && o.warte <= 0) && !(o.nr === o.weg.length - 1 && o.warte > 0 && o.warte < o.weg[o.nr].w * 0.7) && !(o.nr === 0 && o.warte > o.weg[0].w * 0.4); if (!beladen) { r = Math.sin(t * GANG) * 0.5 * o.geht - 0.1; l = -Math.sin(t * GANG) * 0.5 * o.geht - 0.1; } }
        else { const F = G.flight, fliegt = G.flying && F.holder.position.distanceTo(this.werft.group.position) < 190; if (fliegt) { r = -2.3 + Math.sin(t * 4) * 0.55; l = r; rz = -0.35; lz = 0.35; kipp = 0.4; o.soll = Math.atan2(F.holder.position.x - ORT[0] - o.x, F.holder.position.z - ORT[2] - o.z); } else { const gruss = weit < 9; if (gruss) { r = -2.7; rz = -0.3 + Math.sin(t * 7) * 0.3; } else { r = -0.35 + Math.sin(t * 1.2) * 0.1; l = -0.35 - Math.sin(t * 1.2) * 0.1; } } }
        if (o.klatsch > 0) { const k = Math.sin(klemm((1.1 - o.klatsch) / 1.1, 0, 1) * Math.PI); l = gegen(l, -2.35, k * 1.6); lz *= 1 - k; }          // mit der freien linken Hand
        o.arm = o.arm || [r, l, rz, lz, kipp]; const q = d.tut === 'haemmern' ? 30 : 10; [r, l, rz, lz, kipp].forEach((v, j) => { o.arm[j] = gegen(o.arm[j], v, dt ? dt * q : 1); }); [r, l, rz, lz, kipp] = o.arm;
        const hand = (seite, rx, dreh, zeug, nr) => { const a = o['a' + seite] || (o['a' + seite] = M4()); an(a, seite * 0.25, 0.5, 0, rx, 0, dreh); this.setze(seite < 0 ? 'LEHR_ARM_R' : 'LEHR_ARM_L', i, a); if (!zeug) return; const w = o['w' + seite] || (o['w' + seite] = M4()); w.compose(_p.set(seite * 0.02, -0.3, 0.1), _q.setFromEuler(_e.set(-rx + kipp, 0, 0)), EINS).premultiply(a); this.setze(zeug, nr, w); return w; };
        const W = hand(-1, r, rz, H.zeug, 0); hand(1, l, lz, d.tut === 'winken' ? H.zeug : null, 1);
        if (d.tut === 'schweissen') { const zuend = werk && Math.sin(t * 0.9) > -0.35 && Math.random() > 0.2; _s.set(0, -0.03, 0.28).applyMatrix4(W); this.bogen(0, _s, zuend); const v = vol(o); if (zuend && v > 0 && (o.ton -= dt) <= 0) { o.ton = 0.09; G.sound.noise(0.1, 4200 + Math.random() * 1500, 0.035 * v, 'highpass'); } m.compose(_p.set(o.x, podest / 2, o.z), _q.setFromEuler(_e.set(0, o.soll, 0)), _s.setScalar(PODEST)); this.setze('WZ_KISTE', 1, m); }
        if (d.tut === 'giessen' && arbeit && o.klatsch <= 0 && Math.random() < 0.5) { /* Wassertropfen */ _s.set(0, 0.03, 0.36).applyMatrix4(W); this.funke(_s, 0.25, true); }
        if (d.tut === 'tragen') { const e = o.weg[o.weg.length - 1], unten = o.richtung < 0 || (o.nr === o.weg.length - 1 && !beladen); m.compose(_p.set(0, 0.43, 0.46), _q.identity(), beladen ? EINS : _s.setScalar(0.001)).premultiply(B); this.setze('WZ_KISTE', 0, m); const w = armWinkel(d.arm); m.compose(_p.set(e.x + Math.sin(w) * 0.75, 0.25, e.z + Math.cos(w) * 0.75), _q.setFromEuler(_e.set(0, w + 0.1, 0)), unten ? EINS : _s.setScalar(0.001)); this.setze('WZ_KISTE', 2, m); }
    }
    // Abklatschen: beim ersten Mal merkt sich der Spielstand den Lehrling (Erfolg „Alle sechs“)
    abklatschen(o) { if (o.klatsch > 0) return; o.klatsch = 1.1; }
    patsch(o) {
        const G = this.G, st = G.state, L = st.lehrlinge || (st.lehrlinge = []), neu = !L.includes(o.d.id), n = LEHRLINGE.length; G.sound.noise(0.07, 1900, 0.3, 'bandpass'); G.sound.tone(740, 0.12, 'triangle', 0.1, 1.5, 0.2); G.sound.voice(1.6, 3); if (neu) L.push(o.d.id); G.ui.radio(o.d.sagt[neu ? 0 : Math.floor(Math.random() * o.d.sagt.length)], WER(o.d));
        if (neu) G.ui.flash(L.length < n ? `${o.d.name} abgeklatscht (${L.length} von ${n} Lehrlingen)` : 'Alle sechs Lehrlinge abgeklatscht!', L.length === n); G.save();
    }
    orte() { return this.bereit && this.group.visible ? this.leute.map(o => ({ x: o.x, z: o.z, r: REICHWEITE, y: 1.25 + (o.d.tut === 'schweissen' ? 0.5 * PODEST : 0), label: `${o.d.name} abklatschen`, act: () => this.abklatschen(o) })) : []; }
    // Hindernisse beim Laufen: Lehrlinge und abgestellte Kranlasten
    sperrt(x, z, r) {
        if (!this.bereit || !this.group.visible) return false; for (const o of this.leute) if ((x - o.x) ** 2 + (z - o.z) ** 2 < (r + (o.d.tut === 'schweissen' ? 0.62 : 0.3)) ** 2) return true;
        for (const k of this.kraene) { if (k.y > KRAN.unten + 2.2) continue; const [a, b] = this.lastBei(k, x, z); if (Math.abs(a) < KRAN.last[0] + r && Math.abs(b) < KRAN.last[1] + r) return true; } return false;
    }
    lastBei(k, x, z) { const w = armWinkel(4), s = Math.sin(w), c = Math.cos(w); return [x * c - z * s - k.x, x * s + z * c - k.k.z]; }
    // Kran: hebt eine Rumpfplatte vom Deck über den Rohbau, hält sie zum Anpassen fest und stellt sie wieder hin. Steht Astro darunter, wartet er
    kran(q, i, dt, da, vol) {
        const T = q.t = (q.t + dt) % 62, S = q.k.seite, { unten, oben, rumpf } = KRAN; let x = S, y = unten;
        if (T < 12) y = unten; else if (T < 20) y = unten + (oben - unten) * weich((T - 12) / 8); else if (T < 27) { y = oben; x = S * (1 - weich((T - 20) / 7)); } else if (T < 30) { x = 0; y = oben + (rumpf - oben) * weich((T - 27) / 3); } else if (T < 42) { x = 0; y = rumpf; } else if (T < 45) { x = 0; y = rumpf + (oben - rumpf) * weich((T - 42) / 3); } else if (T < 52) { y = oben; x = S * weich((T - 45) / 7); } else y = oben + (unten - oben) * weich((T - 52) / 10);
        if (da && T >= 52 && y < q.y) { const [a, b] = this.lastBei({ x: S, k: q.k }, da.x, da.z); if (Math.abs(a) < KRAN.last[0] + 0.8 && Math.abs(b) < KRAN.last[1] + 0.8 && y < unten + 3) { q.t -= dt; y = q.y; if (!q.hupe) { q.hupe = 1; this.G.sound.tone(420, 0.25, 'square', 0.06, 1, 0.1); this.G.ui.flash('Vorsicht, Last kommt runter!'); } } } else q.hupe = 0;
        const faehrt = Math.abs(x - q.x) + Math.abs(y - q.y) > 1e-4; q.x = x; q.y = y; const w = armWinkel(4), pend = faehrt ? Math.sin(this.t * 1.6 + i) * 0.02 : 0, set = (name, yy, sy = 1, dreh = 0) => { const [a, b] = drehen(4, x, q.k.z); this.setze(name, i, _m.compose(_p.set(a, yy, b), _q.setFromEuler(_e.set(0, w + dreh, 0)), _s.set(1, sy, 1))); };
        set('KRAN_KATZE', KRAN.katze); set('KRAN_SEIL', KRAN.seil, KRAN.seil - y - 0.2); set('KRAN_HAKEN', y); set('KRAN_LAST', y - 0.9, 1, pend);
        const passt = T > 31 && T < 41 && Math.sin(this.t * 1.3 + i) > -0.2 && Math.random() > 0.3, [a, b] = drehen(4, i ? 1.9 : -1.9, q.k.z); _s.set(a, 7.7, b); this.bogen(1 + i, _s, passt); const v = vol(_s); if (faehrt && v > 0 && (q.ton = (q.ton || 0) - dt) <= 0) { q.ton = 0.3; this.G.sound.noise(0.34, 180, 0.05 * v); }
    }
    // Frachtdrohne: aufsteigen, hinüberfliegen, absetzen, zurück. Beladen nur in eine Richtung
    fracht(f, i, dt) {
        const T = ((this.t / FRACHT.takt + f.v) % 1) * 2, hin = T < 1, k = T % 1, A = hin ? FRACHT.a : FRACHT.b, Z = hin ? FRACHT.b : FRACHT.a, [ax, az] = drehen(A[0], A[1], A[2]), [zx, zz] = drehen(Z[0], Z[1], Z[2]), H = FRACHT.hoehe, y = k < 0.12 ? A[3] : k < 0.3 ? A[3] + (H - A[3]) * weich((k - 0.12) / 0.18) : k < 0.76 ? H : k < 0.94 ? H + (Z[3] - H) * weich((k - 0.76) / 0.18) : Z[3], s = weich((k - 0.22) / 0.6), x = ax + (zx - ax) * s, z = az + (zz - az) * s;
        const soll = Math.atan2(zx - ax, zz - az), vor = Math.min(1, dt * 1.5); f.yaw += wrap(soll - f.yaw) * vor; const neig = k > 0.22 && k < 0.82 ? Math.cos((k - 0.22) / 0.6 * Math.PI) * 0.16 : 0; f.p.set(x, y + Math.sin(this.t * 1.7 + i * 2) * 0.08, z); _m.compose(f.p, _q.setFromEuler(_e.set(neig, f.yaw, 0, 'YXZ')), EINS); this.setze('DROHNE', i, _m); const last = hin ? k > 0.07 : k < 0; _m.compose(_p.set(f.p.x, f.p.y - 1.0, f.p.z), _q, last ? EINS : _s.setScalar(0.001)); this.setze('FRACHT', i, _m);
    }
    // Fähre: kommt alle ein bis zwei Minuten vorbei, steht eine Weile am Dock und fliegt wieder. Fährt Astro selbst damit, übernimmt js/werft.js
    faehreTick(dt) {
        const F = this.faehre, W = this.werft, G = this.G; if (!this.faehreM) { if (!G.padleben || !G.padleben.gastM) return; this.faehreM = pendelschiff(G); this.group.add(this.faehreM); } const m = this.faehreM; if (W.fahrt) { m.visible = false; F.phase = 'weg'; F.t = 20; return; }
        F.t -= dt; if (F.t <= 0) { F.phase = { weg: 'an', an: 'steht', steht: 'ab', ab: 'weg' }[F.phase]; F.t = { an: 15, steht: 40, ab: 13, weg: 50 + Math.random() * 50 }[F.phase]; } m.visible = F.phase !== 'weg'; if (!m.visible) return;
        const w = FAEHRDOCK.winkel, raus = _s.set(Math.sin(w), 0, Math.cos(w)), k = F.phase === 'steht' ? 0 : F.phase === 'an' ? (F.t / 15) ** 2 : (1 - F.t / 13) ** 2, weg = k * 230; m.position.set(raus.x * FAEHRDOCK.schiff, -1, raus.z * FAEHRDOCK.schiff).addScaledVector(raus, weg); m.position.y += Math.sin(Math.min(1, weg / 230) * Math.PI) * 14 + (F.phase === 'steht' ? Math.sin(this.t * 0.8) * 0.05 : 0); m.rotation.set(0, w + (F.phase === 'ab' ? 0 : F.phase === 'an' ? Math.PI : Math.PI * (1 - weich((9 - F.t) / 7))), Math.sin(this.t) * 0.02 * Math.min(1, weg / 20));
    }
    get faehreDa() { return !!this.faehreM && this.faehreM.visible && this.faehreM.position.y < 1.5 && this.faehre.phase === 'steht'; }
}
