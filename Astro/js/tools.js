// Astro räumt auf – Werkzeuge: Kescher, Saugi 3000, Traktorstrahl, Netzgranate. Dazu das Werkzeug in der Hand und fliegende Teile.
import * as THREE from '../three.module.min.js';
import { KINDS, UP, TOOLS } from './data.js';
import { dotTexture } from './world.js';

const V = () => new THREE.Vector3();

export class Tools {
    constructor(G) {
        this.G = G; this.cur = G.state.tool || 'net'; this.cool = 0; this.nadeCool = 0; this.holding = false; this.swingT = 1; this.budget = 0;
        // Eigene Szene für das Werkzeug in der Hand (wird über die Welt gezeichnet)
        this.vs = new THREE.Scene(); this.vc = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
        this.vs.add(new THREE.HemisphereLight(0xc7d2fe, 0x1e1b4b, 1.4)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(2, 3, 1); this.vs.add(dl);
        this.models = { net: this.mkNet(), vac: this.mkVac(), beam: this.mkBeam(), nade: this.mkNade() };
        Object.values(this.models).forEach(m => { m.visible = false; m.scale.setScalar(0.85); this.vs.add(m); });
        this.models[this.cur].visible = true;
        // Fliegende Teile (Pool)
        this.FMAX = 600; this.flyGeo = new THREE.IcosahedronGeometry(0.22, 0);
        this.fly = new THREE.InstancedMesh(this.flyGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.45 }), this.FMAX); this.fly.frustumCulled = false; this.fly.count = 0;
        this.fly.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.fly.setColorAt(0, new THREE.Color()); G.scene.add(this.fly); this.flyers = [];
        // Strahl und Saugkegel
        this.beamLine = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.03, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        this.beamLine.visible = false; G.scene.add(this.beamLine);
        this.streaks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(240 * 3), 3)), new THREE.PointsMaterial({ map: dotTexture(), color: 0xa5f3fc, size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
        this.streaks.frustumCulled = false; this.streaks.visible = false; this.streakSeed = Array.from({ length: 240 }, () => [Math.random(), Math.random() * Math.PI * 2, Math.random()]); G.scene.add(this.streaks);
        // Netzgranate
        this.nades = []; this.nadeGeo = new THREE.IcosahedronGeometry(1, 1);
        this.tmp = new THREE.Object3D(); this.col = new THREE.Color();
    }
    // ---------- Modelle ----------
    mkNet() {
        const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 }), grip = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.6 });
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.0, 8), metal); h.rotation.x = Math.PI / 2 - 0.25; h.position.set(0, -0.05, -0.15); g.add(h);
        const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.25, 8), grip); gr.rotation.x = Math.PI / 2 - 0.25; gr.position.set(0, -0.17, 0.27); g.add(gr);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.015, 6, 28), new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 })); ring.position.set(0, 0.07, -0.72); ring.rotation.x = -0.25; g.add(ring);
        const net = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.36, 14, 3, true), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.6 })); net.position.set(0, 0.11, -0.9); net.rotation.x = Math.PI / 2 - 0.25; g.add(net);
        g.userData.tip = new THREE.Vector3(0.36, -0.24, -1.2); return g;
    }
    mkVac() {
        const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.3, roughness: 0.45 }), metal = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 });
        const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.26, 6, 14), body); b.rotation.x = Math.PI / 2; b.position.set(0, -0.02, 0); g.add(b);
        const n = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.42, 16, 1, true), metal); n.rotation.x = Math.PI / 2; n.position.z = -0.4; g.add(n);
        this.vacTip = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.012, 6, 24), new THREE.MeshBasicMaterial({ color: 0x67e8f9 })); this.vacTip.position.z = -0.61; g.add(this.vacTip);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 16, Math.PI), metal); handle.position.set(0, 0.12, 0.05); handle.rotation.y = Math.PI / 2; g.add(handle);
        const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.097, 0.097, 0.07, 14), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })); lab.rotation.x = Math.PI / 2; lab.position.set(0, -0.02, -0.06); g.add(lab);
        g.userData.tip = new THREE.Vector3(0.4, -0.34, -1.5); return g;
    }
    mkBeam() {
        const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0x8b95a7, metalness: 0.75, roughness: 0.3 }), glow = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x6366f1, emissive: 0x312e81, emissiveIntensity: 0.6 })); stripe.rotation.x = Math.PI / 2; stripe.position.z = 0.12; g.add(stripe);
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 12), body); b.rotation.x = Math.PI / 2; g.add(b);
        for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.22), body); const a = i / 3 * Math.PI * 2; p.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.33); p.rotation.set(Math.sin(a) * 0.3, -Math.cos(a) * 0.3, 0); g.add(p); }
        this.beamCore = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), glow); this.beamCore.position.z = -0.36; g.add(this.beamCore);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 6, 20), glow); ring.position.z = -0.05; g.add(ring);
        g.userData.tip = new THREE.Vector3(0.4, -0.33, -1.3); return g;
    }
    mkNade() {
        const g = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1), new THREE.MeshStandardMaterial({ color: 0x8b5cf6, metalness: 0.4, roughness: 0.4, emissive: 0x4c1d95, emissiveIntensity: 0.6 })); g.add(ball);
        const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), new THREE.MeshBasicMaterial({ color: 0xe9d5ff, wireframe: true })); g.add(wire);
        g.userData.tip = new THREE.Vector3(0.36, -0.3, -0.9); return g;
    }
    // ---------- Wechseln ----------
    has(id) { const t = TOOLS.find(x => x.id === id); return t && t.need(this.G.state); }
    select(id) { if (!this.has(id) || id === this.cur) return; this.models[this.cur].visible = false; this.cur = id; this.G.state.tool = id; this.models[id].visible = true; this.swapT = 0; this.G.ui.hotbar(); this.G.sound.tone(700, 0.05, 'square', 0.04, 1, 0); }
    cycle(d) { const list = TOOLS.filter(t => t.need(this.G.state)).map(t => t.id); const i = list.indexOf(this.cur); this.select(list[(i + d + list.length) % list.length]); }
    // Spitze des Werkzeugs in der Welt (dahin fliegen die Teile)
    tipWorld(out) { const cam = this.G.camera, t = this.models[this.cur].userData.tip; return out.copy(t).applyQuaternion(cam.quaternion).add(cam.position); }
    // ---------- Einfangen ----------
    room() { return this.G.cap() - this.G.state.bag.n; }
    grab(sector, list, speed) {
        const G = this.G, tip = this.tipWorld(V()); let got = 0;
        for (const i of list) {
            if (this.room() <= 0) break; if (!sector.take(i)) continue;
            const k = sector.kind[i], val = KINDS[k].value * sector.def.per; G.state.bag.n++; G.state.bag.value += val; G.state.stat.caught++; G.state.total += sector.def.per; got++;
            if (k === 4) { G.state.stat.gold++; G.radio('gold', 0.5); }
            if (this.flyers.length < this.FMAX) { const p = V().fromArray(sector.pos, i * 3); this.flyers.push({ p, from: p.clone(), t: 0, dur: Math.min(0.9, 0.12 + p.distanceTo(tip) / speed), k, s: sector.scl[i] / 0.22 * 0.6, gold: k === 4 }); }
            else G.sound.pop(k === 4);
        }
        if (got) G.onCatch(got);
        return got;
    }
    full() { const G = this.G; if (G.state.up.tele) { G.teleportBag(); return false; } if (performance.now() - (this.fullT || 0) > 2500) { this.fullT = performance.now(); G.sound.full(); G.radio('full', 1); G.ui.flash('Rucksack voll – ab zum Recycler!'); } return true; }
    use(dt, down, alt) {
        const G = this.G, st = G.state, cam = G.camera, dir = G.player.dir, sec = G.world.sectorAt(cam.position);
        this.cool -= dt; this.nadeCool -= dt; let active = false;
        // Sternsplitter in Reichweite?
        G.checkStar();
        const wantNade = (alt && st.up.nade) || (down && this.cur === 'nade');
        if (wantNade && this.nadeCool <= 0 && !this._nadeHeld) { this._nadeHeld = true; this.throwNade(); }
        if (!alt && !(down && this.cur === 'nade')) this._nadeHeld = false;
        if (down && this.cur === 'net' && this.cool <= 0) {
            this.cool = 0.38; this.swingT = 0; G.sound.swing();
            if (this.room() <= 0) this.full(); else if (sec) this.grab(sec, sec.cone(cam.position, dir, UP.net.vals[st.up.net], Math.cos(0.75), 40 + st.up.net * 20), 18);
        }
        if (down && (this.cur === 'vac' || this.cur === 'beam')) {
            active = true; const isVac = this.cur === 'vac', lvl = st.up[this.cur], rate = UP[this.cur].vals[lvl], range = UP[this.cur].range[lvl];
            this.budget = Math.min(this.budget + rate * dt, rate * 0.25 + 1);
            if (this.room() <= 0) { this.full(); this.budget = 0; }
            else if (sec && this.budget >= 1) {
                const n = Math.floor(this.budget), list = isVac ? sec.cone(cam.position, dir, range, Math.cos(0.42), n) : sec.ray(cam.position, dir, range, 1.8, n);
                this.budget -= Math.max(list.length, n * 0.5); this.grab(sec, list, isVac ? 16 : 45);
            }
        } else this.budget = 0;
        this.sucking = active;
        G.sound.level(G.sound.vac || { g: { gain: { setTargetAtTime() {} } } }, active && this.cur === 'vac' ? 0.22 : 0, 0.05);
        if (G.sound.beam) G.sound.level(G.sound.beam, active && this.cur === 'beam' ? 0.06 : 0, 0.05);
    }
    throwNade() {
        const G = this.G, cam = G.camera; this.nadeCool = 5; G.sound.swing();
        const m = new THREE.Mesh(this.nadeGeo, new THREE.MeshBasicMaterial({ color: 0xc4b5fd, wireframe: true, transparent: true, opacity: 0.9 })); m.scale.setScalar(0.15);
        m.position.copy(this.tipWorld(V())); G.scene.add(m);
        this.nades.push({ m, v: G.player.dir.clone().multiplyScalar(26).add(G.player.vel), t: 0, boom: -1 });
        G.ui.hotbar();
    }
    // ---------- Jedes Bild ----------
    update(dt, down, alt) {
        const G = this.G, st = G.state, cam = G.camera;
        this.use(dt, down, alt);
        // Werkzeug in der Hand: Schwung, Wackeln, Wechsel
        const m = this.models[this.cur], base = { net: [0.36, -0.3, -0.55], vac: [0.4, -0.34, -0.95], beam: [0.4, -0.33, -0.95], nade: [0.36, -0.3, -0.8] }[this.cur];
        this.swingT = Math.min(1, this.swingT + dt * 3.2); this.swapT = Math.min(1, (this.swapT ?? 1) + dt * 4);
        const sw = Math.sin(Math.min(1, this.swingT) * Math.PI), t = performance.now() / 1000, mv = G.player.moving ? 1 : 0.3;
        m.position.set(base[0] + Math.sin(t * 2.1) * 0.006 * mv - sw * 0.18, base[1] + Math.cos(t * 4.2) * 0.005 * mv - (1 - this.swapT) * 0.3 + sw * 0.08, base[2] - sw * 0.12);
        m.rotation.set(-sw * 0.9 + (this.sucking ? Math.sin(t * 40) * 0.01 : 0), sw * 0.5, sw * 0.6);
        if (this.cur === 'nade') m.visible = this.nadeCool <= 0;
        if (this.vacTip) this.vacTip.material.color.setHSL(0.52, 0.9, this.sucking && this.cur === 'vac' ? 0.55 + Math.sin(t * 30) * 0.15 : 0.45);
        if (this.beamCore) this.beamCore.scale.setScalar(this.sucking && this.cur === 'beam' ? 1.4 + Math.sin(t * 40) * 0.3 : 1);
        // Strahl / Saug-Effekt in der Welt
        const tip = this.tipWorld(V());
        if (this.sucking && this.cur === 'beam') {
            const range = UP.beam.range[st.up.beam], end = cam.position.clone().addScaledVector(G.player.dir, range);
            this.beamLine.visible = true; this.beamLine.position.copy(tip).lerp(end, 0.5); this.beamLine.scale.set(1, tip.distanceTo(end), 1); this.beamLine.lookAt(end); this.beamLine.rotateX(Math.PI / 2); this.beamLine.material.opacity = 0.25 + Math.sin(t * 25) * 0.08;
        } else this.beamLine.visible = false;
        if (this.sucking) {
            const range = this.cur === 'vac' ? UP.vac.range[st.up.vac] : UP.beam.range[st.up.beam], spread = this.cur === 'vac' ? 0.42 : 0.04, a = this.streaks.geometry.attributes.position, d = G.player.dir, r = G.player.right, up = V().crossVectors(r, d);
            this.streakSeed.forEach((s, i) => { s[0] -= dt * (this.cur === 'vac' ? 1.4 : 2.5); if (s[0] < 0) { s[0] = 1; s[1] = Math.random() * Math.PI * 2; s[2] = Math.random(); }
                const dist = s[0] * range, rad = Math.tan(spread) * dist * s[2]; const p = V().copy(tip).addScaledVector(d, dist).addScaledVector(r, Math.cos(s[1]) * rad).addScaledVector(up, Math.sin(s[1]) * rad); a.setXYZ(i, p.x, p.y, p.z); });
            a.needsUpdate = true; this.streaks.visible = true; this.streaks.material.color.setHex(this.cur === 'vac' ? 0xa5f3fc : 0x67e8f9);
        } else this.streaks.visible = false;
        // Netzgranaten
        for (let j = this.nades.length - 1; j >= 0; j--) {
            const n = this.nades[j]; n.t += dt;
            if (n.boom < 0) {
                n.m.position.addScaledVector(n.v, dt); n.m.rotation.x += dt * 5; n.m.rotation.y += dt * 3;
                const sec = G.world.sectorAt(n.m.position); let hit = false;
                if (sec && n.t > 0.1) { const R0 = UP.nade.vals[st.up.nade]; hit = sec.sphere(n.m.position, R0 * 0.45, 4).length >= 4; }
                if (n.t > 1.0 || hit) { n.boom = 0; G.sound.nade(); const R = UP.nade.vals[st.up.nade], s2 = G.world.sectorAt(n.m.position);
                    if (s2) { const room = this.room(); if (room <= 0) this.full(); else { const list = s2.sphere(n.m.position, R, Math.min(room, 60 * st.up.nade)); const got = this.grab(s2, list, 30); if (got > st.stat.bestNade) st.stat.bestNade = got; if (got) G.ui.flash(`Netzgranate: ${got.toLocaleString('de-DE')} Teile`, true); } }
                    n.R = R; }
            } else {
                n.boom += dt; const k = n.boom / 0.5; n.m.scale.setScalar(Math.max(0.01, n.R * (k < 0.5 ? k * 2 : 1 - (k - 0.5) * 2))); n.m.material.opacity = 0.9 * (1 - k);
                if (k >= 1) { G.scene.remove(n.m); n.m.material.dispose(); this.nades.splice(j, 1); }
            }
        }
        // Fliegende Teile
        const fl = this.flyers; let c = 0;
        for (let j = fl.length - 1; j >= 0; j--) {
            const f = fl[j]; f.t += dt / f.dur; if (f.t >= 1) { G.sound.pop(f.gold); fl.splice(j, 1); continue; }
            const e = f.t * f.t; f.p.copy(f.from).lerp(tip, e);
        }
        for (const f of fl) { if (c >= this.FMAX) break; const s = Math.max(0.05, f.s * (1 - f.t * 0.85)); this.tmp.position.copy(f.p); this.tmp.rotation.set(f.t * 9, f.t * 7, 0); this.tmp.scale.setScalar(s); this.tmp.updateMatrix(); this.fly.setMatrixAt(c, this.tmp.matrix);
            const cs = KINDS[f.k].colors; this.col.setHex(cs[0]); this.fly.setColorAt(c, this.col); c++; }
        this.fly.count = c; this.fly.instanceMatrix.needsUpdate = true; if (this.fly.instanceColor) this.fly.instanceColor.needsUpdate = true;
    }
    render(renderer, aspect, fov) { this.vc.aspect = aspect; this.vc.fov = Math.min(70, fov); this.vc.updateProjectionMatrix(); renderer.autoClear = false; renderer.clearDepth(); renderer.render(this.vs, this.vc); renderer.autoClear = true; }
}
