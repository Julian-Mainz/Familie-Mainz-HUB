// Astro räumt auf – Sammeldrohnen: fliegen ins Einsatzgebiet, sammeln, bringen den Schrott zum Recycler. Arbeiten auch offline weiter.
import * as THREE from '../three.module.min.js';
import { KINDS, UP } from './data.js';
import { dotTexture } from './world.js';

export class Drones {
    constructor(G) {
        this.G = G; this.list = [];
        const body = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.5 });
        const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 10), body); b.scale.set(1, 0.6, 1); g.add(b);
        for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.12), dark); arm.position.set(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7); arm.rotation.y = -a; g.add(arm);
            const rot = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 16), dark); rot.rotation.x = Math.PI / 2; rot.position.set(Math.cos(a) * 1.15, 0.05, Math.sin(a) * 1.15); g.add(rot); }
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfbbf24 })); eye.position.set(0, 0, 0.62); g.add(eye);
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(0.2), color: 0xfbbf24, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(3, 3, 1); g.add(glow);
        this.proto = g;
    }
    cap() { return UP.dcap.vals[this.G.state.up.dcap]; }
    speed() { return UP.dspd.vals[this.G.state.up.dspd]; }
    // Einsatzgebiet: gewählter Sektor, sonst der erste freigeschaltete mit Schrott
    target() {
        const st = this.G.state, W = this.G.world, t = st.droneTarget;
        if (t >= 0 && t < st.unlocked && W.sectors[t].built && W.sectors[t].left > 0) return W.sectors[t];
        for (let i = 0; i < st.unlocked; i++) if (W.sectors[i].built && W.sectors[i].left > 0) return W.sectors[i];
        return null;
    }
    sync() {
        const want = this.G.state.up.drones;
        while (this.list.length < want) { const m = this.proto.clone(); m.position.copy(this.G.station.dock); this.G.scene.add(m); this.list.push({ m, st: 'out', t: Math.random() * 2, load: 0, value: 0, to: new THREE.Vector3(), sec: null }); }
        while (this.list.length > want) { const d = this.list.pop(); this.G.scene.remove(d.m); }
    }
    update(dt) {
        const G = this.G, dock = G.station.dock, sp = this.speed();
        for (const d of this.list) {
            const m = d.m;
            if (d.st === 'out') {                                   // losfliegen
                const s = this.target(); if (!s) { d.st = 'idle'; continue; }
                d.sec = s; const i = s.cursor < s.n ? s.cursor : 0; d.to.fromArray(s.pos, Math.min(i, s.n - 1) * 3).add(new THREE.Vector3((Math.random() - .5) * 6, (Math.random() - .5) * 6, (Math.random() - .5) * 6)); d.st = 'go';
            }
            if (d.st === 'idle') { if (this.target()) d.st = 'out'; m.position.lerp(dock, 1 - Math.exp(-dt)); continue; }
            if (d.st === 'go' || d.st === 'back') {
                const to = d.st === 'go' ? d.to : dock, dir = to.clone().sub(m.position), l = dir.length(), step = sp * dt;
                if (l <= step) { m.position.copy(to);
                    if (d.st === 'go') { d.st = 'work'; d.t = 6; }
                    else { if (d.load) G.droneDeliver(d.load, d.value); d.load = 0; d.value = 0; d.st = 'out'; }
                } else { dir.multiplyScalar(1 / l); m.position.addScaledVector(dir, step); m.lookAt(m.position.clone().add(dir)); }
            } else if (d.st === 'work') {
                d.t -= dt; m.rotation.y += dt * 4; m.position.y += Math.sin(performance.now() / 150) * 0.02;
                if (d.t <= 0) { let v = 0; const got = d.sec.takeRun(this.cap(), i => { v += KINDS[d.sec.kind[i]].value * d.sec.def.per; }); d.load = got * d.sec.def.per; d.value = v; G.onDroneTake(d.sec, got); d.st = 'back'; }
            }
        }
    }
    // Was die Drohnen in der Zeit ohne Spiel geschafft hätten (höchstens 8 Stunden)
    offline(seconds) {
        const st = this.G.state; if (!st.up.drones) return null; const sec = Math.min(seconds, 8 * 3600); if (sec < 60) return null;
        let parts = 0, value = 0, left = sec * st.up.drones * 0.5;                       // Drohnen-Sekunden (ohne dich halb so schnell)
        while (left > 0) {
            const s = this.target(); if (!s) break;
            const trip = 2 * s.center.distanceTo(this.G.station.dock) / this.speed() + 6, trips = Math.floor(left / trip); if (trips < 1) break;
            const want = trips * this.cap(); let v = 0; const got = s.takeRun(want, i => { v += KINDS[s.kind[i]].value * s.def.per; });
            parts += got * s.def.per; value += v; left -= Math.ceil(got / this.cap()) * trip; this.G.onDroneTake(s, got, true); if (got < want && s.left > 0) break;
        }
        return parts ? { parts, value, sec } : null;
    }
}
