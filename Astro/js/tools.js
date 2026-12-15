// Astro räumt auf – Werkzeuge: Kescher, Saugi 3000, Traktorstrahl, Netzgranate. Dazu das Werkzeug in der Hand und fliegende Teile.
import * as THREE from '../three.module.min.js';
import { KINDS, UP, TOOLS } from './data.js';
import { dotTexture } from './world.js';
import { pbr, tex, SUN_DIR } from './gfx.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';

const V = () => new THREE.Vector3();

export class Tools {
    constructor(G) {
        this.G = G; this.cur = G.state.tool || 'net'; this.cool = 0; this.nadeCool = 0; this.holding = false; this.swingT = 1; this.budget = 0;
        // Eigene Szene für das Werkzeug in der Hand (wird über die Welt gezeichnet)
        this.vs = new THREE.Scene(); this.vc = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
        this.vs.add(new THREE.AmbientLight(0x1a2033, 0.4)); this.vSun = new THREE.DirectionalLight(0xfff1dc, 3.6); this.vEarth = new THREE.DirectionalLight(0x4f7dcc, 0.6); this.vs.add(this.vSun, this.vEarth);
        if (G.gfx) this.vs.environment = G.gfx.envTex;
        this.models = { net: this.mkNet(), vac: this.mkVac(), beam: this.mkBeam(), nade: this.mkNade(), laser: this.mkLaser(), charge: this.mkCharge() };
        Object.values(this.models).forEach(m => { m.visible = false; m.scale.setScalar(0.85); this.vs.add(m); });
        this.models.net.scale.setScalar(0.62); this.models.nade.scale.setScalar(0.55); this.models.charge.scale.setScalar(0.6);
        if (G.gfx) G.gfx.setViewModel(this.vs, this.vc);
        this.models[this.cur].visible = true;
        // Fliegende Teile (Pool)
        this.FMAX = 600; this.flyGeo = new THREE.IcosahedronGeometry(0.22, 0);
        this.fly = new THREE.InstancedMesh(this.flyGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.35 }), this.FMAX); this.fly.frustumCulled = false; this.fly.count = 0;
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
    // ---------- Modelle (Werkzeuge in der Hand, mit echten Materialien) ----------
    mats() {
        if (this._m) return this._m;
        const netTex = tex('netz.png', false); netTex.repeat.set(3, 2);
        return (this._m = {
            metall: pbr('metall', { repeat: 0.5, env: 1.2 }), dunkel: pbr('metall', { repeat: 0.5, color: 0x3d4249, env: 1 }), kupfer: pbr('metall', { repeat: 0.5, color: 0xd08a52, env: 1.3 }),
            orange: pbr('lack', { repeat: 0.35, color: 0xe8742a, env: 0.7 }), gummi: pbr('kabel', { repeat: 2, color: 0x1c1f24, env: 0.3 }), weiss: pbr('lack', { repeat: 0.35, color: 0xe9eaec, env: 0.7 }),
            netz: new THREE.MeshStandardMaterial({ color: 0xe8e4d8, alphaMap: netTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, metalness: 0 }),
            glow: new THREE.MeshStandardMaterial({ color: 0x001018, emissive: 0x67e8f9, emissiveIntensity: 4 }),
            lampe: new THREE.MeshStandardMaterial({ color: 0x100500, emissive: 0xff7a1a, emissiveIntensity: 4 }),
        });
    }
    mkNet() {
        const M = this.mats(), g = new THREE.Group(), add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
        const tilt = Math.PI / 2 - 0.25;
        add(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 16), M.metall, [0, -0.07, -0.33], [tilt, 0, 0]);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 16), M.metall, [0, -0.15, 0.08], [tilt, 0, 0]);
        add(new THREE.CylinderGeometry(0.034, 0.034, 0.05, 16), M.dunkel, [0, -0.11, -0.12], [tilt, 0, 0]);
        add(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 16), M.gummi, [0, -0.2, 0.28], [tilt, 0, 0]);
        add(new THREE.TorusGeometry(0.24, 0.016, 10, 48), M.orange, [0, 0.08, -0.74], [-0.25, 0, 0]);
        add(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 10), M.dunkel, [0, -0.03, -0.62], [tilt, 0, 0]);
        add(new THREE.CylinderGeometry(0.235, 0.05, 0.34, 24, 4, true), M.netz, [0, 0.13, -0.88], [tilt, 0, 0]);
        g.userData.tip = new THREE.Vector3(0.36, -0.24, -1.2); return g;
    }
    mkVac() {
        const M = this.mats(), g = new THREE.Group(), add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
        add(new THREE.CapsuleGeometry(0.1, 0.3, 8, 24), M.orange, [0, -0.02, 0], [Math.PI / 2, 0, 0]);
        add(new THREE.CylinderGeometry(0.104, 0.104, 0.06, 24), M.dunkel, [0, -0.02, -0.08], [Math.PI / 2, 0, 0]);
        add(new THREE.CylinderGeometry(0.104, 0.104, 0.03, 24), M.dunkel, [0, -0.02, 0.1], [Math.PI / 2, 0, 0]);
        const noz = new THREE.LatheGeometry([new THREE.Vector2(0.06, 0), new THREE.Vector2(0.065, 0.2), new THREE.Vector2(0.09, 0.36), new THREE.Vector2(0.115, 0.42), new THREE.Vector2(0.1, 0.43)], 28);
        add(noz, M.metall, [0, -0.02, -0.2], [-Math.PI / 2, 0, 0]);
        this.vacTip = add(new THREE.TorusGeometry(0.104, 0.008, 8, 32), M.glow.clone(), [0, -0.02, -0.625]);
        add(new THREE.TorusGeometry(0.085, 0.02, 8, 20, Math.PI), M.gummi, [0, 0.1, 0.02], [0, Math.PI / 2, 0]);
        const hose = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.05, 0.2), new THREE.Vector3(0.05, -0.15, 0.35), new THREE.Vector3(0.12, -0.3, 0.4)]), 20, 0.035, 10); add(hose, M.gummi);
        const disp = add(new THREE.PlaneGeometry(0.07, 0.035), new THREE.MeshStandardMaterial({ color: 0x021006, emissive: 0x4ade80, emissiveIntensity: 1.5 }), [0, 0.085, 0.03], [-Math.PI / 2 + 0.3, 0, 0]);
        g.userData.tip = new THREE.Vector3(0.4, -0.34, -1.5); return g;
    }
    mkBeam() {
        const M = this.mats(), g = new THREE.Group(), add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
        add(new THREE.CylinderGeometry(0.075, 0.09, 0.46, 24), M.weiss, [0, 0, 0], [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.09, 0.012, 8, 28), M.kupfer, [0, 0, -0.04 - i * 0.045]);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(new THREE.BoxGeometry(0.008, 0.05, 0.16), M.dunkel, [Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.12], [0, 0, a + Math.PI / 2]); }
        for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; add(new THREE.BoxGeometry(0.016, 0.016, 0.2), M.metall, [Math.cos(a) * 0.07, Math.sin(a) * 0.07, -0.32], [Math.sin(a) * 0.25, -Math.cos(a) * 0.25, 0]); }
        this.beamCore = add(new THREE.SphereGeometry(0.035, 16, 12), M.glow, [0, 0, -0.36]);
        add(new THREE.BoxGeometry(0.05, 0.12, 0.08), M.gummi, [0, -0.1, 0.1], [0.3, 0, 0]);
        g.userData.tip = new THREE.Vector3(0.4, -0.33, -1.3); return g;
    }
    mkNade() {
        const M = this.mats(), g = new THREE.Group(), add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
        add(new THREE.SphereGeometry(0.075, 32, 20), M.dunkel);
        add(new THREE.TorusGeometry(0.076, 0.012, 8, 32), M.orange, [0, 0, 0], [Math.PI / 2, 0, 0]);
        add(new THREE.TorusGeometry(0.076, 0.008, 8, 32), M.metall, [0, 0, 0], [0, 0, 0]);
        add(new THREE.SphereGeometry(0.078, 24, 16), M.netz);
        add(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 12), M.metall, [0, 0.085, 0]);
        this.nadeLamp = add(new THREE.SphereGeometry(0.012, 10, 8), M.lampe, [0, 0.108, 0]);
        g.userData.tip = new THREE.Vector3(0.36, -0.3, -0.9); return g;
    }
    mkLaser() {
        const M = this.mats(), g = new THREE.Group(), add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
        add(new THREE.BoxGeometry(0.11, 0.12, 0.42), M.dunkel, [0, 0, 0]);
        add(new THREE.BoxGeometry(0.115, 0.03, 0.3), M.orange, [0, 0.07, -0.02]);
        add(new THREE.CylinderGeometry(0.035, 0.045, 0.3, 20), M.metall, [0, 0.01, -0.34], [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(0.048, 0.008, 8, 24), M.kupfer, [0, 0.01, -0.24 - i * 0.04]);
        add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 20), M.dunkel, [0, 0.01, -0.5], [Math.PI / 2, 0, 0]);
        this.laserCore = add(new THREE.SphereGeometry(0.022, 14, 10), M.lampe.clone(), [0, 0.01, -0.52]);
        add(new THREE.BoxGeometry(0.05, 0.13, 0.07), M.gummi, [0, -0.11, 0.1], [0.3, 0, 0]);
        add(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 16), M.weiss, [0.075, 0.0, 0.08], [Math.PI / 2, 0, 0]);
        this.laserBar = add(new THREE.PlaneGeometry(0.06, 0.012), new THREE.MeshStandardMaterial({ color: 0x100500, emissive: 0xff7a1a, emissiveIntensity: 2 }), [0, 0.086, 0.06], [-Math.PI / 2, 0, 0]);
        g.userData.tip = new THREE.Vector3(0.4, -0.31, -1.45); return g;
    }
    mkCharge() {
        const M = this.mats(), g = new THREE.Group(), add = (geo, m, p, r) => { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); g.add(o); return o; };
        add(new RoundedBoxGeometry(0.22, 0.12, 0.22, 3, 0.025), M.orange);
        add(new THREE.BoxGeometry(0.226, 0.03, 0.226), M.dunkel, [0, -0.03, 0]);
        for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.018, 0.022, 0.03, 10), M.metall, [i % 2 ? 0.08 : -0.08, -0.06, i < 2 ? 0.08 : -0.08]);
        add(new THREE.BoxGeometry(0.1, 0.012, 0.06), new THREE.MeshStandardMaterial({ color: 0x021006, emissive: 0xef4444, emissiveIntensity: 1.6 }), [0, 0.067, 0.03]);
        this.chargeLamp = add(new THREE.SphereGeometry(0.016, 10, 8), M.lampe.clone(), [0.06, 0.075, -0.06]);
        g.userData.tip = new THREE.Vector3(0.36, -0.3, -0.95); return g;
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
        if (down && this.cur === 'charge' && !this._chargeHeld && G.wrecks) { this._chargeHeld = true; G.wrecks.placeCharge(); }
        if (!down) this._chargeHeld = false;
        this.firing = down && this.cur === 'laser';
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
        const iq = cam.quaternion.clone().invert(); this.vSun.position.copy(SUN_DIR).applyQuaternion(iq).multiplyScalar(5); this.vEarth.position.set(0, -1, 0.15).applyQuaternion(iq).multiplyScalar(5);
        if (this.nadeLamp) this.nadeLamp.material.emissiveIntensity = (performance.now() % 900) < 120 ? 8 : 0.3;
        // Werkzeug in der Hand: Schwung, Wackeln, Wechsel
        const m = this.models[this.cur], base = { net: [0.34, -0.27, -0.62], vac: [0.4, -0.34, -0.95], beam: [0.4, -0.33, -0.95], nade: [0.42, -0.34, -0.85], laser: [0.38, -0.3, -0.8], charge: [0.36, -0.3, -0.7] }[this.cur];
        this.swingT = Math.min(1, this.swingT + dt * 3.2); this.swapT = Math.min(1, (this.swapT ?? 1) + dt * 4);
        const sw = Math.sin(Math.min(1, this.swingT) * Math.PI), t = performance.now() / 1000, mv = G.player.moving ? 1 : 0.3;
        m.position.set(base[0] + Math.sin(t * 2.1) * 0.006 * mv - sw * 0.18, base[1] + Math.cos(t * 4.2) * 0.005 * mv - (1 - this.swapT) * 0.3 + sw * 0.08, base[2] - sw * 0.12);
        m.rotation.set(-sw * 0.9 + (this.sucking ? Math.sin(t * 40) * 0.01 : 0), sw * 0.5, sw * 0.6);
        if (this.cur === 'nade') m.visible = this.nadeCool <= 0;
        if (this.cur === 'charge') m.visible = (st.charges || 0) > 0;
        if (this.laserCore) { const on = this.firing; this.laserCore.material.emissiveIntensity = on ? 9 + Math.sin(t * 60) * 3 : 1; if (on) m.position.x += (Math.random() - 0.5) * 0.004; }
        if (this.chargeLamp) this.chargeLamp.material.emissiveIntensity = (performance.now() % 700) < 100 ? 8 : 0.4;
        if (this.vacTip) this.vacTip.material.emissiveIntensity = this.sucking && this.cur === 'vac' ? 5 + Math.sin(t * 30) * 2 : 1.2;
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
    render(renderer, aspect, fov) { this.vc.aspect = aspect; this.vc.fov = Math.min(70, fov); this.vc.updateProjectionMatrix(); }
}
