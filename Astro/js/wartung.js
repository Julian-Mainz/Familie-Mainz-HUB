// Teil 2, Schritt T2-5: Schäden außen sichtbar machen (Funken, austretende Luft, rotes Blinklicht) und Reparaturdrohnen fliegen lassen.
// Was kaputt ist und wie weit die Reparatur ist, steht im Stationsbetrieb (daten/betrieb.js) – hier wird nur gezeigt.
import * as THREE from '../three.module.min.js';
import { dotTexture } from './world.js';
import { stufe } from './daten/betrieb.js';
import { DOCK } from './station.js';

const V = () => new THREE.Vector3();

export function drohnenModell() {
    const g = new THREE.Group(), weiss = new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.4, metalness: 0.2 }), dunkel = new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.5, metalness: 0.6 });
    const cyan = new THREE.MeshStandardMaterial({ color: 0x041218, emissive: 0x22d3ee, emissiveIntensity: 2.5 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.9), weiss));
    for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 6, 16), dunkel); r.rotation.x = Math.PI / 2; r.position.set(x, 0.1, z); g.add(r); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.9), dunkel); arm.position.set(x / 2, 0.05, z / 2); arm.rotation.y = Math.atan2(x, z); g.add(arm); }
    const auge = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), cyan); auge.position.set(0, -0.25, 0.35); g.add(auge);
    g.scale.setScalar(1.6); g.traverse(o => { o.castShadow = true; }); return g;
}

export class Wartung {
    constructor(G) {
        this.G = G; this.dot = dotTexture(); this.marken = new Map(); this.drohnen = []; this.t = 0;
        // Funken (geteilt für alle Schäden)
        const N = 160; this.fk = { p: new Float32Array(N * 3), v: new Float32Array(N * 3), l: new Float32Array(N), n: N, i: 0 };
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(this.fk.p, 3));
        this.funken = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.35, map: this.dot, color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.funken.frustumCulled = false; G.scene.add(this.funken);
        this.strahl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    }
    marke(sc) {
        const g = new THREE.Group(), licht = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xff3030, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); licht.scale.setScalar(2.4); g.add(licht);
        const leck = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: 0xdfe8ff, transparent: true, opacity: 0.35, depthWrite: false })); leck.scale.setScalar(3); g.add(leck);
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.3, 32), new THREE.MeshBasicMaterial({ color: 0xff5050, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })); g.add(ring);
        g.userData = { licht, leck, ring }; this.G.scene.add(g); return g;
    }
    funke(p, n) { const F = this.fk, i = F.i = (F.i + 1) % F.n; F.p.set([p.x, p.y, p.z], i * 3); const v = n.clone().multiplyScalar(2 + Math.random() * 3).add(V().set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(4)); F.v.set([v.x, v.y, v.z], i * 3); F.l[i] = 1; }
    update(dt) {
        const G = this.G, b = G.state.betrieb; this.t += dt; const liste = (b && b.schaeden) || [], aussen = !G.inside;
        // Schadensmarken anlegen / entfernen
        const ids = new Set(liste.map(x => x.id));
        for (const [id, g] of this.marken) if (!ids.has(id)) { G.scene.remove(g); this.marken.delete(id); }
        for (const sc of liste) {
            let g = this.marken.get(sc.id); if (!g) { g = this.marke(sc); this.marken.set(sc.id, g); }
            const { p, n } = G.station.schadenPunkt(sc); g.position.copy(p).addScaledVector(n, 0.4); g.userData.n = n; g.visible = aussen;
            const u = g.userData, blink = (this.t * 2 + sc.s % 7) % 1 < 0.5; u.licht.material.opacity = blink ? 1 : 0.25; u.ring.lookAt(p.clone().add(n)); u.ring.material.opacity = 0.3 + 0.4 * (1 - sc.rep);
            u.leck.position.copy(n).multiplyScalar(1 + (this.t * 1.7 + sc.s) % 2); u.leck.material.opacity = 0.3 * (1 - ((this.t * 1.7 + sc.s) % 2) / 2) * (1 - sc.rep);
            if (aussen && Math.random() < dt * 14 * (1 - sc.rep * 0.7)) this.funke(g.position, n);
        }
        // Funken fliegen
        const F = this.fk; for (let i = 0; i < F.n; i++) { if (F.l[i] <= 0) { F.p[i * 3 + 1] = 1e7; continue; } F.l[i] -= dt * 1.4; F.p[i * 3] += F.v[i * 3] * dt; F.p[i * 3 + 1] += F.v[i * 3 + 1] * dt; F.p[i * 3 + 2] += F.v[i * 3 + 2] * dt; }
        this.funken.geometry.attributes.position.needsUpdate = true; this.funken.visible = aussen;
        // Reparaturdrohnen: fliegen vom Hangartor zu den Schäden, sonst warten sie am Tor
        const n = stufe(b, 'repdrohne');
        while (this.drohnen.length < n) { const m = drohnenModell(), s = this.strahl.clone(); s.material = this.strahl.material; G.scene.add(m, s); m.position.copy(DOCK); this.drohnen.push({ m, s }); }
        while (this.drohnen.length > n) { const d = this.drohnen.pop(); G.scene.remove(d.m, d.s); }
        this.drohnen.forEach((d, k) => {
            const sc = liste[k], g = sc && this.marken.get(sc.id);
            const ziel = g ? g.position.clone().addScaledVector(g.userData.n, 2.2) : DOCK.clone().add(V().set(-8 + k * 4, 6 + Math.sin(this.t + k) * 0.4, 0));
            const weg = ziel.clone().sub(d.m.position), l = weg.length(), schritt = Math.min(l, 22 * dt); if (l > 0.01) d.m.position.addScaledVector(weg, schritt / l);
            if (g) d.m.lookAt(g.position); d.m.visible = aussen;
            const dran = g && l < 1;
            d.s.visible = aussen && dran; if (dran) { const a = d.m.position, e = g.position; d.s.position.copy(a).lerp(e, 0.5); d.s.scale.set(1, a.distanceTo(e), 1); d.s.lookAt(e); d.s.rotateX(Math.PI / 2); d.s.material.opacity = 0.55 + Math.random() * 0.4; if (Math.random() < dt * 20) this.funke(e, g.userData.n); }
        });
    }
}
