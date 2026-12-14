// Astro räumt auf – Sammeldrohnen: fliegen ins Einsatzgebiet, sammeln, bringen den Schrott zum Recycler. Arbeiten auch offline weiter.
import * as THREE from '../three.module.min.js';
import { KINDS, UP } from './data.js';
import { pbr } from './gfx.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';

export class Drones {
    constructor(G) {
        this.G = G; this.list = [];
        // Sammeldrohne: Gehäuse mit Goldfolie, vier Triebwerke, Kamera-Auge, kleines Solarpaneel, Positionslichter
        const M = { lack: pbr('lack', { repeat: 0.5, ao: true, color: 0xe6e7ea, env: 0.9 }), folie: pbr('folie', { repeat: 1, color: 0xdcae55, env: 1.4 }), metall: pbr('metall', { repeat: 0.5, env: 1.1 }), dunkel: pbr('metall', { repeat: 0.5, color: 0x3a3f46 }), solar: pbr('solar', { repeat: 0.5 }) };
        const g = new THREE.Group(), add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
        add(new RoundedBoxGeometry(1.1, 0.55, 1.3, 3, 0.12), M.lack);
        add(new RoundedBoxGeometry(1.12, 0.3, 0.9, 2, 0.08), M.folie, [0, -0.08, -0.05]);
        add(new THREE.BoxGeometry(0.9, 0.03, 0.7), M.solar, [0, 0.3, -0.05]);
        this.jets = [];
        for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4, x = Math.cos(a) * 0.78, z = Math.sin(a) * 0.86;
            add(new THREE.BoxGeometry(0.42, 0.08, 0.1), M.dunkel, [x * 0.65, 0, z * 0.65], [0, -a, 0]);
            add(new THREE.CylinderGeometry(0.13, 0.16, 0.3, 16), M.metall, [x, 0, z]);
            const j = add(new THREE.CircleGeometry(0.1, 16), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x8fd3ff, emissiveIntensity: 0 }), [x, -0.16, z], [Math.PI / 2, 0, 0]); this.jets.push(j); }
        add(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 20), M.dunkel, [0, 0, 0.68], [Math.PI / 2, 0, 0]);
        add(new THREE.SphereGeometry(0.09, 16, 10), new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: 0xffb020, emissiveIntensity: 3, roughness: 0.1 }), [0, 0, 0.73]);
        add(new THREE.CylinderGeometry(0.01, 0.01, 0.4, 5), M.metall, [0.35, 0.45, -0.4]);
        [[0.56, 0x22c55e], [-0.56, 0xef4444]].forEach(([x, c]) => add(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 5 }), [x, 0.05, 0.55]));
        g.scale.setScalar(1.1);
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
        while (this.list.length < want) { const m = this.proto.clone(); m.userData.jets = []; m.traverse(o => { if (o.isMesh && this.jets.some(j => j.geometry === o.geometry && j.position.equals(o.position))) { o.material = o.material.clone(); m.userData.jets.push(o); } }); m.position.copy(this.G.station.dock); this.G.scene.add(m); this.list.push({ m, st: 'out', t: Math.random() * 2, load: 0, value: 0, to: new THREE.Vector3(), sec: null }); }
        while (this.list.length > want) { const d = this.list.pop(); this.G.scene.remove(d.m); }
    }
    update(dt) {
        const G = this.G, dock = G.station.dock, sp = this.speed();
        for (const d of this.list) {
            const m = d.m; d.glowS = (d.glowS || 0) + ((d.glow || 0) - (d.glowS || 0)) * Math.min(1, dt * 4); d.glow = 0; m.userData.jets.forEach(j => j.material.emissiveIntensity = d.glowS * 4);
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
                d.glow = 1;
            } else if (d.st === 'work') { d.glow = 0.3;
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
