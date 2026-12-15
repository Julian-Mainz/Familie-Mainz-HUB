// Astro räumt auf – das Innere der Station: Luftschleuse, Gang, Promenade, Läden (Werner, Rumms), Schauraum (Luxx),
// Leitstelle (Kowalski), Aussichtsdeck mit Glasboden, Quartier, Hangar (Hank). Laufen mit künstlicher Schwerkraft,
// Zusammenstöße über ein Raster, Gespräche mit den Robotern, Schleusen-Ablauf.
// Raumkoordinaten: Boden y = 0, Norden = +Z (Aussichtsdeck), Osten = +X (Schauraum, Hangar).
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr, tex, SUN_DIR } from './gfx.js';
import { Robot } from './robots.js';
import { buildShip, SHIPS } from './ships.js';
import { VENDORS, SECTORS } from './data.js';

// Räume: [x0, z0, x1, z1, Höhe]
const ROOMS = {
    A: [-3, 0, 3, 6, 4.2], C: [-2.5, 6, 2.5, 16, 4.2], P: [-24, 16, 24, 44, 9], W: [-34, 18, -24, 29, 6], R: [-34, 31, -24, 42, 6],
    S: [24, 16, 52, 46, 12], L: [-20, 44, -4, 56, 6], O: [4, 44, 24, 60, 8], Q: [-20, 5, -6, 16, 4.2], H: [6, -14, 30, 16, 12],
};
// Durchgänge: [Achse ('z' = Wand bei z = at, läuft in x), at, von, bis, Höhe]
const OPEN = [['z', 6, -1.6, 1.6, 3.4], ['z', 16, -2.5, 2.5, 4.2], ['x', -24, 19, 28, 5.5], ['x', -24, 32, 41, 5.5], ['x', 24, 21, 41, 8], ['z', 44, -18, -6, 4.5], ['z', 44, 6, 22, 6], ['z', 16, -15, -11, 3.2], ['z', 16, 10, 16, 4]];
const MAP_ROT = Math.atan2(new THREE.Vector2(SUN_DIR.x, SUN_DIR.z).normalize().x, new THREE.Vector2(SUN_DIR.x, SUN_DIR.z).normalize().y);   // Norden (Aussichtsdeck) schaut zur Sonnenseite der Erde
const BX = [-37, 55], BZ = [-17, 63], CELL = 0.2;

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.canvas = c; return t; }
function neon(text, color, w = 1024, h = 200, size = 120) {
    return canvasTex(w, h, (x) => { x.clearRect(0, 0, w, h); const F = sz => `700 ${sz}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`; x.font = F(size); const mw = x.measureText(text).width; if (mw > w * 0.92) x.font = F(Math.floor(size * w * 0.92 / mw)); x.textAlign = 'center'; x.textBaseline = 'middle';
        x.shadowColor = color; x.shadowBlur = 30; x.fillStyle = color; x.fillText(text, w / 2, h / 2); x.shadowBlur = 8; x.fillStyle = '#ffffff'; x.globalAlpha = 0.65; x.fillText(text, w / 2, h / 2); });
}

export class Interior {
    constructor(G) {
        this.G = G; this.scene = new THREE.Scene(); this.inside = false; this.farRot = MAP_ROT;
        this.pos = new THREE.Vector3(0, 0, 3); this.vel = new THREE.Vector3(); this.onGround = true; this.bob = 0; this.vy = 0;
        this.robots = {}; this.inter = []; this.greeted = {}; this.screens = []; this.shipObjs = [];
        this.M = {
            wand: pbr('wand', { repeat: 1, ao: true, color: 0x95a0ad, env: 0.9 }), wandD: pbr('wand', { repeat: 1, ao: true, color: 0x5c6571, env: 0.9 }),
            boden: pbr('boden', { repeat: 1, ao: true, env: 0.9 }), bodenG: pbr('boden', { repeat: 1, ao: true, color: 0x9aa3ad, env: 1.4 }),
            decke: pbr('wand', { repeat: 1, ao: true, color: 0x2b3038, env: 0.5 }), metall: pbr('metall', { repeat: 1, env: 1.1 }), dunkel: pbr('metall', { repeat: 1, color: 0x30353c, env: 0.9 }),
            lack: pbr('lack', { repeat: 0.6, ao: true, color: 0xd9dcdf, env: 0.8 }), lackO: pbr('lack', { repeat: 0.6, ao: true, color: 0xd9822b }), lackB: pbr('lack', { repeat: 0.6, ao: true, color: 0x2f5fa8 }),
            warn: pbr('warn', { repeat: 1, env: 0.5 }), holz: pbr('lack', { repeat: 0.5, color: 0x8a5a3a }), polster: pbr('kabel', { repeat: 1, color: 0x334155, env: 0.3 }),
            glas: new THREE.MeshPhysicalMaterial({ color: 0x9fb8d8, metalness: 0, roughness: 0.04, transmission: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.5, depthWrite: false }),
            strip: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x9fd8ff, emissiveIntensity: 2.2 }), stripW: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xfff1da, emissiveIntensity: 2.6 }),
            rot: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xef4444, emissiveIntensity: 3 }), gruen: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0x4ade80, emissiveIntensity: 3 }),
        };
        this.buildRooms(); this.buildProps(); this.buildLights(); this.buildGrid();
        this.airlock = { state: 'idle', t: 0, inner: 0, innerWant: 0 };
    }
    add(geo, m, p, r, parent = this.scene, cast = false) { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
    box(w, h, d, m, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); const u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const sx = ax > 0.5 ? d : w, sy = ay > 0.5 ? d : h; u.setXY(i, u.getX(i) * sx / 4, u.getY(i) * sy / 4); } return this.add(g, m, [x, y, z], [0, ry, 0]); }
    sign(text, color, x, y, z, ry, w = 6, h = 1.2, size = 120) { const t = neon(text, color, 1024, Math.round(1024 * h / w), size); return this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff }), [x, y, z], [0, ry, 0]); }
    // ---------- Räume: Böden, Decken, Wände mit Durchgängen, Lichtleisten ----------
    buildRooms() {
        this.walls = [];
        const T = 0.3;
        Object.entries(ROOMS).forEach(([k, [x0, z0, x1, z1, h]]) => {
            const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
            // Boden (Aussichtsdeck: vordere Hälfte aus Glas)
            if (k === 'O') { const fz = z0 + d * 0.45; this.floor(x0, z0, x1, fz); this.add(new THREE.PlaneGeometry(w, z1 - fz), this.M.glas, [cx, 0.01, (fz + z1) / 2], [-Math.PI / 2, 0, 0]); this.glassFloor = [x0, fz, x1, z1];
                for (let x = x0 + 2; x < x1; x += 4) this.box(0.12, 0.1, z1 - fz, this.M.dunkel, x, 0.05, (fz + z1) / 2); }
            else this.floor(x0, z0, x1, z1);
            // Decke mit Lichtleisten
            const ceil = new THREE.PlaneGeometry(w, d); const cu = ceil.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, cu.getX(i) * w / 4, cu.getY(i) * d / 4);
            if (k !== 'O' || true) this.add(ceil, this.M.decke, [cx, h, cz], [Math.PI / 2, 0, 0]);
            const strips = Math.max(1, Math.round(w / 5)); for (let i = 0; i < strips; i++) this.box(0.35, 0.06, d - 1.2, k === 'P' || k === 'S' ? this.M.stripW : this.M.strip, x0 + (i + 0.5) * w / strips, h - 0.04, cz);
            // Wände (4 Kanten, Durchgänge ausgespart)
            const edges = [['z', z0, x0, x1, -1], ['z', z1, x0, x1, 1], ['x', x0, z0, z1, -1], ['x', x1, z0, z1, 1]];
            edges.forEach(([ax, at, a, b, side]) => {
                if (k === 'O' && ax === 'z' && at === z1) { this.glassWall = true; this.add(new THREE.PlaneGeometry(b - a, h), this.M.glas, [cx, h / 2, at], [0, Math.PI, 0]); for (let x = a + 2; x < b; x += 4) this.box(0.2, h, 0.25, this.M.dunkel, x, h / 2, at); this.walls.push([ax, at, a, b]); return; }
                if (k === 'H' && ax === 'x' && at === x1) { this.add(new THREE.PlaneGeometry(b - a - 4, h - 3), new THREE.MeshStandardMaterial({ color: 0x0a1428, emissive: 0x3b82f6, emissiveIntensity: 0.25, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), [at, (h - 3) / 2 + 1.5, (a + b) / 2], [0, -Math.PI / 2, 0]);
                    this.box(0.4, 1.5, b - a, this.M.wandD, at + 0.2, 0.75, (a + b) / 2); this.box(0.4, 1.5, b - a, this.M.wandD, at + 0.2, h - 0.75, (a + b) / 2); this.box(0.6, 0.5, b - a - 4, this.M.warn, at - 0.1, 1.75, (a + b) / 2); this.walls.push([ax, at, a, b]); return; }
                const holes = OPEN.filter(o => o[0] === ax && Math.abs(o[1] - at) < 0.01 && o[3] > a && o[2] < b).sort((p, q) => p[2] - q[2]);
                let cur = a; const segs = [];
                holes.forEach(o => { if (o[2] > cur) segs.push([cur, o[2]]); if (h > o[4]) this.wallPiece(ax, at, side, Math.max(o[2], a), Math.min(o[3], b), o[4], h, k); this.doorFrame(ax, at, side, o[2], o[3], o[4]); cur = o[3]; });
                if (cur < b) segs.push([cur, b]);
                segs.forEach(([s0, s1]) => { this.wallPiece(ax, at, side, s0, s1, 0, h, k); this.walls.push([ax, at, s0, s1]); });
            });
        });
    }
    floor(x0, z0, x1, z1) { const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 4, u.getY(i) * d / 4); this.add(g, this.M.boden, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [-Math.PI / 2, 0, 0]); }
    wallPiece(ax, at, side, a, b, y0, y1, room) {
        const T = 0.3, len = b - a, hh = y1 - y0, off = side * T / 2, mat = room === 'P' || room === 'S' ? this.M.wand : this.M.wandD;
        if (len <= 0.01 || hh <= 0.01) return;
        if (ax === 'z') { this.box(len, hh, T, mat, (a + b) / 2, (y0 + y1) / 2, at + off); if (y0 === 0) { this.box(len, 0.25, 0.08, this.M.dunkel, (a + b) / 2, 0.125, at - side * 0.04); this.box(len, 0.05, 0.05, this.M.strip, (a + b) / 2, 0.27, at - side * 0.05); } }
        else { this.box(T, hh, len, mat, at + off, (y0 + y1) / 2, (a + b) / 2); if (y0 === 0) { this.box(0.08, 0.25, len, this.M.dunkel, at - side * 0.04, 0.125, (a + b) / 2); this.box(0.05, 0.05, len, this.M.strip, at - side * 0.05, 0.27, (a + b) / 2); } }
    }
    doorFrame(ax, at, side, a, b, h) {
        const f = (w, hh, d, x, y, z) => this.box(w, hh, d, this.M.dunkel, x, y, z);
        if (ax === 'z') { f(0.25, h, 0.5, a, h / 2, at); f(0.25, h, 0.5, b, h / 2, at); f(b - a + 0.25, 0.25, 0.5, (a + b) / 2, h, at); }
        else { f(0.5, h, 0.25, at, h / 2, a); f(0.5, h, 0.25, at, h / 2, b); f(0.5, 0.25, b - a + 0.25, at, h, (a + b) / 2); }
    }
    // ---------- Einrichtung ----------
    buildProps() {
        const M = this.M, add = this.add.bind(this), box = this.box.bind(this);
        this.blocks = [];                                                     // Hindernisse [x0, z0, x1, z1]
        const block = (x0, z0, x1, z1) => this.blocks.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
        // --- Luftschleuse ---
        box(6, 0.3, 0.3, M.warn, 0, 0.15, 0.2); box(3.4, 3.6, 0.3, M.lack, 0, 1.8, 0.05);                         // äußere Tür (geschlossen)
        this.alLamp = add(new THREE.BoxGeometry(3.2, 0.12, 0.1), M.gruen.clone(), [0, 3.75, 0.25]);
        this.innerL = box(1.6, 3.4, 0.2, M.lack, -0.8, 1.7, 6); this.innerR = box(1.6, 3.4, 0.2, M.lack, 0.8, 1.7, 6);
        this.alLamp2 = add(new THREE.BoxGeometry(3.2, 0.12, 0.1), M.gruen.clone(), [0, 3.6, 5.75]);
        box(0.2, 1, 0.7, M.dunkel, 2.85, 1.4, 3); this.alScreen = this.screen(0.6, 0.45, [2.74, 1.5, 3], [0, -Math.PI / 2, 0], (x, w, h) => { x.fillStyle = '#04120a'; x.fillRect(0, 0, w, h); x.fillStyle = '#4ade80'; x.font = '700 44px Bahnschrift, Arial'; x.textAlign = 'center'; x.fillText('SCHLEUSE', w / 2, h * 0.42); x.font = '32px Bahnschrift, Arial'; x.fillText('E = nach draußen', w / 2, h * 0.75); });
        for (let i = 0; i < 4; i++) box(0.1, 0.1, 5, M.metall, i < 2 ? -2.7 : 2.7, 1.1 + (i % 2) * 0.6, 3);
        this.inter.push({ x: 0, z: 3, r: 2.6, label: 'Luftschleuse: nach draußen', act: () => this.startExit() });
        // --- Gang ---
        this.sign('PROMENADE ▲', '#9fd8ff', 0, 3.6, 15.7, Math.PI, 4, 0.7, 110);
        // --- Promenade ---
        const holo = this.holo = new THREE.Group(); holo.position.set(0, 0, 30); this.scene.add(holo);
        add(new THREE.CylinderGeometry(3, 3.4, 0.8, 48), M.dunkel, [0, 0.4, 0], null, holo); add(new THREE.TorusGeometry(3.05, 0.06, 8, 64), M.strip, [0, 0.82, 0], [Math.PI / 2, 0, 0], holo);
        const earth = this.holoEarth = add(new THREE.SphereGeometry(2.2, 64, 32), new THREE.MeshStandardMaterial({ map: tex('erde-tag.jpg'), emissive: 0xffffff, emissiveMap: tex('erde-tag.jpg'), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }), [0, 4.2, 0], null, holo);
        add(new THREE.SphereGeometry(2.35, 48, 24), new THREE.MeshBasicMaterial({ color: 0x4f8fff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 4.2, 0], null, holo);
        add(new THREE.CylinderGeometry(0.05, 2.6, 3, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), [0, 2.4, 0], [Math.PI, 0, 0], holo);
        block(-3.4, 26.6, 3.4, 33.4);
        // Bänke und Pflanzkübel
        [[-9, 24], [9, 24], [-9, 36], [9, 36]].forEach(([x, z]) => { box(3, 0.45, 0.9, M.polster, x, 0.5, z); box(3, 0.08, 0.95, M.metall, x, 0.25, z); block(x - 1.6, z - 0.6, x + 1.6, z + 0.6); });
        [[-18, 20], [18, 20], [-18, 40], [18, 40]].forEach(([x, z]) => { add(new THREE.CylinderGeometry(1, 0.8, 1, 24), M.lack, [x, 0.5, z]); const pl = new THREE.Group(); pl.position.set(x, 1, z); this.scene.add(pl);
            for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(new THREE.ConeGeometry(0.16, 1.6 + (i % 3) * 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x2f7d3a + (i % 3) * 0x050a05, roughness: 0.7 }), [Math.cos(a) * 0.45, 0.8, Math.sin(a) * 0.45], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], pl); }
            block(x - 1.1, z - 1.1, x + 1.1, z + 1.1); });
        // Werbebildschirme
        const ad = (lines, bg, fg, x, y, z, ry) => this.screen(5, 2.8, [x, y, z], [0, ry, 0], (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
            c.fillStyle = fg; c.textAlign = 'left'; lines.forEach(([t, s, yy]) => { c.font = `700 ${s}px Bahnschrift, Arial`; c.fillText(t, 40, h * yy); }); });
        ad([['SAUGI 3000', 110, 0.32], ['Jetzt mit 25 % mehr Saugkraft.', 46, 0.55], ['Bei Werner. Gleich links.', 40, 0.8]], ['#7c2d12', '#ea580c'], '#fff7ed', -6, 6, 43.8, Math.PI);
        ad([['KEHRFIX K1', 110, 0.32], ['Nie wieder Rucksack.', 46, 0.55], ['Bald bei Luxx – rechts.', 40, 0.8]], ['#1e1b4b', '#6d28d9'], '#ede9fe', 6, 6, 16.2, 0);
        ad([['RUMMS!', 130, 0.36], ['Wracks zerlegen wie ein Profi.', 46, 0.6], ['Schrottbrecher – links hinten.', 40, 0.82]], ['#450a0a', '#b91c1c'], '#fee2e2', -23.8, 6.2, 30, Math.PI / 2);
        // Schilder über den Läden
        this.sign("WERNERS WERKZEUG", '#fbbf24', -24.05, 6.3, 23.5, Math.PI / 2, 8.5, 1.1, 110);
        this.sign('RUMMS · SCHROTTBRECHER', '#f87171', -24.05, 6.3, 36.5, Math.PI / 2, 8.5, 1.1, 96);
        this.sign('LUXX · SCHIFFE', '#c4b5fd', 24.05, 8.6, 31, -Math.PI / 2, 12, 1.6, 130);
        this.sign('LEITSTELLE', '#93c5fd', -12, 5, 44.05, Math.PI, 7, 1, 120);
        this.sign('AUSSICHTSDECK', '#a5f3fc', 14, 6.6, 44.05, Math.PI, 9, 1.1, 120);
        this.sign('QUARTIER', '#e2e8f0', -13, 3.6, 16.05, 0, 4, 0.6, 110);
        this.sign('HANGAR', '#86efac', 13, 4.4, 16.05, 0, 4, 0.7, 120);
        // --- Werner: Theke, Regale, Werkzeugwand ---
        this.counter(-29.6, 23.5, 7, 'lackO'); block(-30.3, 19.8, -28.9, 27.2);
        this.shelf(-33.6, 23.5, 9, Math.PI / 2, ['net', 'vac', 'beam', 'nade']);
        this.robot('werner', -32, 23.5, Math.PI / 2); this.inter.push({ x: -28.6, z: 23.5, r: 2.4, label: 'Mit Werner sprechen (Werkzeug & Ausrüstung)', act: () => this.G.openVendor('werner') });
        // --- Rumms: Theke mit Warnstreifen, Kisten mit Sprengladungen, Laser an der Wand ---
        this.counter(-29.6, 36.5, 7, 'warn'); block(-30.3, 32.8, -28.9, 40.2);
        for (let i = 0; i < 5; i++) { box(1.2, 0.9, 1, i % 2 ? M.lackO : M.warn, -33 + (i % 2) * 1.3, 0.45 + Math.floor(i / 2) * 0.9, 32.5 + (i % 3) * 0.1); }
        for (let i = 0; i < 3; i++) { const l = new THREE.Group(); l.position.set(-33.8, 3 + i * 0.9, 38.5); l.rotation.y = Math.PI / 2; this.scene.add(l); add(new THREE.CylinderGeometry(0.09, 0.11, 1.4, 16), M.dunkel, [0, 0, 0], [0, 0, Math.PI / 2], l); add(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12), M.rot, [0.8, 0, 0], [0, 0, Math.PI / 2], l); }
        this.robot('rumms', -32, 36.5, Math.PI / 2); this.inter.push({ x: -28.6, z: 36.5, r: 2.4, label: 'Mit Rumms sprechen (Schrott-Waffen)', act: () => this.G.openVendor('rumms') });
        // --- Schauraum: glänzender Boden, Drehscheiben mit Schiffen, Luxx ---
        const shine = new THREE.Mesh(new THREE.PlaneGeometry(27.6, 29.6), new THREE.MeshStandardMaterial({ color: 0x0b0f17, metalness: 0.6, roughness: 0.12, envMapIntensity: 1.4 })); shine.rotation.x = -Math.PI / 2; shine.position.set(38, 0.012, 31); this.scene.add(shine);
        [['k1', 33, 22.5, 0.6, 7], ['b7', 45, 26, -0.7, 8], ['mf40', 39, 39.5, Math.PI / 2 + 0.25, 11]].forEach(([id, x, z, ry, r], k) => {
            add(new THREE.CylinderGeometry(r, r + 0.3, 0.4, 64), M.dunkel, [x, 0.2, z]); add(new THREE.TorusGeometry(r + 0.05, 0.05, 8, 96), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xc4b5fd, emissiveIntensity: 3 }), [x, 0.41, z], [Math.PI / 2, 0, 0]);
            const ship = buildShip(id); ship.position.set(x, 0.45 + (id === 'mf40' ? 0.2 : 0.8), z); ship.rotation.y = ry; this.scene.add(ship); this.shipObjs.push(ship);
            const S = SHIPS[k]; this.sign(S.name.toUpperCase(), '#ddd6fe', x, id === 'mf40' ? 7.6 : 6, z, -Math.PI / 2, 7, 0.8, 100);
            block(x - r, z - r, x + r, z + r); this.inter.push({ x, z, r: r + 1.8, label: `${S.name} ansehen`, act: () => this.G.showShips(k) });
        });
        this.robot('luxx', 27.5, 31, -Math.PI / 2); this.inter.push({ x: 26, z: 31, r: 2.4, label: 'Mit Luxx sprechen (Schiffe)', act: () => this.G.showShips(-1) });
        // --- Leitstelle: Schreibtisch mit Bildschirmen, große Lagekarte ---
        box(8, 1, 1.4, M.dunkel, -12, 0.5, 51.5); box(8.2, 0.08, 1.6, M.metall, -12, 1.04, 51.5); block(-16.1, 50.7, -7.9, 52.3);
        for (let i = 0; i < 3; i++) this.screen(1.6, 0.9, [-14.5 + i * 2.5, 1.65, 51.2], [-0.15, 0, 0], (c, w, h) => { c.fillStyle = '#020617'; c.fillRect(0, 0, w, h); c.strokeStyle = '#60a5fa'; c.lineWidth = 3; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, h * (0.3 + k * 0.1)); for (let x = 0; x < w; x += 20) c.lineTo(x, h * (0.3 + k * 0.1) + Math.sin(x * 0.05 + i + k) * 8); c.stroke(); } });
        this.mapScreen = this.screen(10, 4.6, [-12, 3.3, 55.8], [0, Math.PI, 0], () => {}); this.drawMap();
        this.robot('kowalski', -12, 53.3, Math.PI); this.inter.push({ x: -12, z: 49.6, r: 2.8, label: 'Mit Kowalski sprechen (Sektoren & Station)', act: () => this.G.openVendor('kowalski') });
        // --- Aussichtsdeck: Geländer, Bänke ---
        box(20, 0.08, 0.08, M.metall, 14, 1.05, 50.5); for (let x = 5; x < 24; x += 2) box(0.06, 1.05, 0.06, M.metall, x, 0.52, 50.5);
        [[9, 47.5], [19, 47.5]].forEach(([x, z]) => { box(3, 0.45, 0.9, M.polster, x, 0.5, z); block(x - 1.6, z - 0.6, x + 1.6, z + 0.6); });
        this.sign('BLICK AUF DIE ERDE', '#a5f3fc', 14, 1.3, 50.45, Math.PI, 1.8, 0.28, 78);
        // --- Quartier: Bett, Schreibtisch, Sternsplitter-Vitrine, Erfolgstafel ---
        box(2.2, 0.5, 4, M.lackB, -18.6, 0.25, 8); box(2.2, 0.2, 4, M.polster, -18.6, 0.6, 8); box(2.2, 0.3, 0.8, new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.9 }), -18.6, 0.85, 6.4); block(-19.8, 5.9, -17.4, 10.1);
        box(2.6, 0.08, 1, M.holz, -9, 0.95, 6); box(0.08, 0.95, 0.9, M.dunkel, -10.2, 0.47, 6); box(0.08, 0.95, 0.9, M.dunkel, -7.8, 0.47, 6); block(-10.4, 5.4, -7.6, 6.6);
        this.screen(1.2, 0.7, [-9, 1.4, 5.65], [0, 0, 0], (c, w, h) => { c.fillStyle = '#0f172a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fde68a'; c.font = '700 40px Bahnschrift, Arial'; c.textAlign = 'center'; c.fillText('ASTROS ERFOLGE', w / 2, h * 0.45); c.font = '30px Bahnschrift, Arial'; c.fillText('E = ansehen', w / 2, h * 0.75); });
        this.inter.push({ x: -9, z: 7.2, r: 2, label: 'Erfolge und Statistik ansehen', act: () => this.G.openVendor('quartier') });
        box(4.4, 0.9, 0.8, M.dunkel, -13, 0.45, 15.3); this.starSlots = [];
        for (let i = 0; i < 8; i++) { const x = -15 + (i % 4) * 1.3, y = 1.15 + Math.floor(i / 4) * 0.01, z = 15.3 - 0 + (i < 4 ? -0.15 : 0.15) * 0;
            const ped = add(new THREE.CylinderGeometry(0.15, 0.18, 0.2, 16), M.metall, [x, 1, 15.3 + (i < 4 ? -0.2 : 0.2)]); const st = add(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd27a, emissiveIntensity: 0 }), [x, 1.25, 15.3 + (i < 4 ? -0.2 : 0.2)]); this.starSlots.push(st); }
        block(-15.3, 14.8, -10.7, 15.8);
        this.add(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#111827'; c.fillRect(0, 0, w, h); c.fillStyle = '#fbbf24'; c.font = '700 64px Bahnschrift, Arial'; c.textAlign = 'center'; c.fillText('ORBIT SAUBER', w / 2, h * 0.45); c.font = '36px Bahnschrift, Arial'; c.fillStyle = '#e5e7eb'; c.fillText('– irgendwann –', w / 2, h * 0.75); }), roughness: 0.8 }), [-19.85, 2.4, 11], [0, Math.PI / 2, 0]);
        // --- Hangar: Landefelder, Drohnen, Kisten, Kran, Hank ---
        this.dronePads = [];
        for (let i = 0; i < 12; i++) { const x = 11 + (i % 4) * 4.5, z = -9 + Math.floor(i / 4) * 5.5; add(new THREE.CylinderGeometry(1.4, 1.4, 0.06, 32), M.dunkel, [x, 0.03, z]); add(new THREE.TorusGeometry(1.35, 0.04, 6, 40), M.strip, [x, 0.07, z], [Math.PI / 2, 0, 0]); this.dronePads.push([x, z]); }
        for (let i = 0; i < 6; i++) box(1.6, 1.4, 1.6, i % 3 ? M.lack : M.lackO, 27.5 - (i % 2) * 1.7, 0.7 + Math.floor(i / 4) * 1.4, 12 - (i % 3) * 1.8);
        block(25.8, 7.5, 29.6, 13);
        box(24, 0.6, 0.6, M.warn, 18, 10.5, -2); box(1.2, 1, 1.2, M.dunkel, 16, 10, -2); add(new THREE.CylinderGeometry(0.03, 0.03, 6, 6), M.metall, [16, 7, -2]);
        this.robot('hank', 12, 8.5, Math.PI); this.inter.push({ x: 12, z: 7, r: 2.6, label: 'Mit Hank sprechen (Drohnen)', act: () => this.G.openVendor('hank') });
        this.droneGroup = new THREE.Group(); this.scene.add(this.droneGroup);
    }
    counter(x, z, len, mat) { const M = this.M; this.box(1.2, 1.1, len, M[mat] || M.lack, x, 0.55, z); this.box(1.4, 0.08, len + 0.2, M.metall, x, 1.14, z); this.box(0.06, 0.06, len, M.strip, x + 0.62, 0.3, z); }
    shelf(x, z, len, ry, tools) {
        const M = this.M; for (let k = 0; k < 3; k++) this.box(0.6, 0.06, len, M.metall, x + 0.2, 1 + k * 1.1, z);
        this.box(0.06, 3.6, len, M.dunkel, x - 0.1, 1.8, z);
        const T = this.G.tools; if (!T) return;
        tools.forEach((id, i) => { const m = T.models[id].clone(); m.visible = true; m.scale.setScalar(id === 'net' ? 1.6 : 2.2); m.position.set(x + 0.25, 1.35 + (i % 2) * 1.1, z - len / 2 + 1.5 + i * 2); m.rotation.set(0, Math.PI / 2, 0); this.scene.add(m); });
    }
    robot(id, x, z, ry) { const r = new Robot(id); r.group.position.set(x, 0, z); r.group.rotation.y = ry; this.scene.add(r.group); this.robots[id] = r; }
    screen(w, h, p, r, draw) { const t = canvasTex(Math.round(w * 160), Math.round(h * 160), draw); const m = this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1, roughness: 0.75, metalness: 0, envMapIntensity: 0.15 }), p, r); m.userData.tex = t; this.screens.push(m); return m; }
    drawMap() {
        const t = this.mapScreen.material.emissiveMap, c = t.userData.canvas, x = c.getContext('2d'), w = c.width, h = c.height, st = this.G.state;
        x.fillStyle = '#020617'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(96,165,250,.15)'; x.lineWidth = 1; for (let i = 0; i < w; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i < h; i += 40) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
        x.font = '700 40px Bahnschrift, Arial'; x.fillStyle = '#93c5fd'; x.fillText('LAGEKARTE ORBIT', 30, 56);
        const cx = w * 0.42, cy = h * 0.55, sc = h * 0.42 / 1500;
        x.fillStyle = '#fde68a'; x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill(); x.font = '24px Bahnschrift, Arial'; x.fillText('Station', cx + 14, cy + 8);
        SECTORS.forEach((d, i) => { const sx = cx + d.cx * sc, sy = cy + d.cz * sc, open = st && i < st.unlocked, pct = st ? Math.min(1, (st.sec[i].done || 0) / d.count) : 0;
            x.strokeStyle = open ? '#' + d.tint.toString(16).padStart(6, '0') : '#475569'; x.lineWidth = 4; x.beginPath(); x.arc(sx, sy, 14 + d.r * sc * 2, 0, Math.PI * 2); x.stroke();
            if (open) { x.fillStyle = x.strokeStyle; x.beginPath(); x.moveTo(sx, sy); x.arc(sx, sy, 14 + d.r * sc * 2, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); x.fill(); }
            x.fillStyle = open ? '#e2e8f0' : '#64748b'; x.fillText(`${i + 1} ${open ? Math.floor(pct * 100) + ' %' : '🔒'}`, sx + 20 + d.r * sc * 2, sy + 8); });
        if (st) { x.fillStyle = '#e2e8f0'; x.font = '700 34px Bahnschrift, Arial'; x.fillText(`${Math.floor(st.total).toLocaleString('de-DE')} / 1.000.000`, w * 0.7, h * 0.25); x.font = '26px Bahnschrift, Arial'; x.fillStyle = '#94a3b8'; x.fillText('Teile aus dem Orbit', w * 0.7, h * 0.33); x.fillText(`Drohnen: ${st.up.drones}`, w * 0.7, h * 0.45); x.fillText(`Sternsplitter: ${st.found.length} / 8`, w * 0.7, h * 0.53); }
        t.needsUpdate = true;
    }
    buildLights() {
        const s = this.scene;
        s.add(new THREE.HemisphereLight(0xc8d4ec, 0x2a2c32, 1.2)); s.add(new THREE.AmbientLight(0x505868, 0.6));
        [[0, 3.6, 3, 0x9fd8ff, 14, 10], [0, 3.8, 11, 0xfff1da, 14, 10], [-12, 8, 24, 0xfff1da, 40, 26], [12, 8, 24, 0xfff1da, 40, 26], [-12, 8, 38, 0xfff1da, 40, 26], [12, 8, 38, 0xfff1da, 40, 26], [0, 6, 30, 0x60a5fa, 18, 14],
            [-29, 5, 23.5, 0xffd59a, 28, 12], [-29, 5, 36.5, 0xffb0a0, 28, 12], [33, 10, 22, 0xe9e2ff, 70, 22], [45, 10, 27, 0xe9e2ff, 70, 22], [39, 10, 40, 0xe9e2ff, 70, 24], [-12, 5, 50, 0xbfdcff, 25, 12], [14, 7, 50, 0xbff6ff, 18, 14], [-13, 3.8, 10, 0xffe4c4, 14, 10], [18, 10, 0, 0xe0ffe6, 60, 26]]
            .forEach(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, i * 2.8, d * 1.4, 1.4); l.position.set(x, y, z); s.add(l); });
    }
    // Umgebungsbild für Spiegelungen (einmal, nach dem Aufbau)
    bakeEnv(renderer) { const pm = new THREE.PMREMGenerator(renderer); this.scene.environment = pm.fromScene(this.scene, 0.04, 0.1, 200).texture; pm.dispose(); }
    // ---------- Laufraster ----------
    buildGrid() {
        const W = Math.ceil((BX[1] - BX[0]) / CELL), H = Math.ceil((BZ[1] - BZ[0]) / CELL), g = this.grid = new Uint8Array(W * H); this.GW = W; this.GH = H;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = BX[0] + (i + 0.5) * CELL, z = BZ[0] + (j + 0.5) * CELL; let ok = false; for (const [x0, z0, x1, z1] of Object.values(ROOMS)) if (x > x0 && x < x1 && z > z0 && z < z1) { ok = true; break; } g[j * W + i] = ok ? 1 : 0; }
        const R = 0.38, mark = (x0, z0, x1, z1) => { for (let j = Math.max(0, Math.floor((z0 - R - BZ[0]) / CELL)); j <= Math.min(H - 1, Math.floor((z1 + R - BZ[0]) / CELL)); j++) for (let i = Math.max(0, Math.floor((x0 - R - BX[0]) / CELL)); i <= Math.min(W - 1, Math.floor((x1 + R - BX[0]) / CELL)); i++) g[j * W + i] = 0; };
        this.walls.forEach(([ax, at, a, b]) => ax === 'z' ? mark(a, at, b, at) : mark(at, a, at, b));
        this.blocks.forEach(b => mark(...b));
    }
    free(x, z) {
        if (!this.innerOpen && Math.abs(z - 6) < 0.5 && Math.abs(x) < 1.8) return false;          // innere Schleusentür zu
        const i = Math.floor((x - BX[0]) / CELL), j = Math.floor((z - BZ[0]) / CELL); if (i < 0 || j < 0 || i >= this.GW || j >= this.GH) return false; return this.grid[j * this.GW + i] === 1;
    }
    get innerOpen() { return this.airlock.inner > 0.85; }
    // ---------- Betreten / Verlassen ----------
    enter(saved) {
        this.inside = true; this.greeted = {}; const G = this.G;
        if (saved) { this.pos.set(saved.x, 0, saved.z); G.player.yaw = saved.yaw; G.player.pitch = 0; this.airlock.inner = this.airlock.innerWant = 1; this.airlock.state = 'idle'; }
        else { this.pos.set(0, 0, 2.2); G.player.yaw = Math.PI; G.player.pitch = 0; this.airlock.inner = 0; this.airlock.innerWant = 0; this.airlock.state = 'cycleIn'; this.airlock.t = 2.6; G.sound.hiss && G.sound.hiss(2.4); }
        this.vel.set(0, 0, 0); this.vy = 0; this.syncDrones(); this.drawMap(); this.updateStars();
    }
    startExit() { if (this.airlock.state !== 'idle') return; if (this.pos.z > 6.2) { this.G.ui.flash('Erst in die Schleuse gehen'); return; } this.airlock.state = 'cycleOut'; this.airlock.innerWant = 0; this.airlock.t = 3; this.G.sound.hiss && this.G.sound.hiss(2.6); }
    syncDrones() {
        this.droneGroup.clear(); const n = Math.min(12, this.G.state.up.drones), proto = this.G.drones && this.G.drones.proto;
        if (!proto) return; for (let i = 0; i < n; i++) { const d = proto.clone(); const [x, z] = this.dronePads[i]; d.position.set(x, 0.75, z); d.rotation.y = Math.PI; this.droneGroup.add(d); }
    }
    updateStars() { (this.starSlots || []).forEach((s, i) => { s.material.emissiveIntensity = this.G.state.found.includes(i) ? 4 : 0; }); }
    // ---------- Jedes Bild ----------
    update(dt) {
        const G = this.G, P = G.player, k = P.keys, cam = G.camera;
        // Schleuse
        const al = this.airlock; al.inner += (al.innerWant - al.inner) * Math.min(1, dt * 3);
        this.innerL.position.x = -0.8 - al.inner * 1.6; this.innerR.position.x = 0.8 + al.inner * 1.6;
        if (al.state === 'cycleIn') { al.t -= dt; this.lamp(al.t > 0.6 ? 'rot' : 'gruen'); if (al.t <= 0) { al.state = 'idle'; al.innerWant = 1; G.sound.tone(880, 0.15, 'sine', 0.1, 1, 0.3); } }
        else if (al.state === 'cycleOut') { al.t -= dt; this.lamp('rot'); if (al.t <= 0) { al.state = 'idle'; G.exitStation(); return; } }
        else this.lamp('gruen');
        // Laufen
        P.look();
        const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
        const sprint = k.has('ShiftLeft') || k.has('ShiftRight'), sp = (sprint ? 6.5 : 3.8) * (al.state === 'cycleOut' ? 0 : 1);
        const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
        let wx = fx * f + rx * r, wz = fz * f + rz * r; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
        const a = 1 - Math.exp(-dt * 10); this.vel.x += (wx * sp - this.vel.x) * a; this.vel.z += (wz * sp - this.vel.z) * a;
        const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
        if (this.free(nx, this.pos.z)) this.pos.x = nx; else this.vel.x = 0;
        if (this.free(this.pos.x, nz)) this.pos.z = nz; else this.vel.z = 0;
        if (k.has('Space') && this.onGround) { this.vy = 4.2; this.onGround = false; }
        this.vy -= 9.81 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= 0) { this.pos.y = 0; this.vy = 0; if (!this.onGround) G.sound.noise(0.08, 400, 0.12); this.onGround = true; }
        const moving = Math.hypot(this.vel.x, this.vel.z) > 0.5 && this.onGround; this.bob += dt * (moving ? (sprint ? 11 : 8) : 0);
        if (moving && Math.floor(this.bob / Math.PI) !== this.step) { this.step = Math.floor(this.bob / Math.PI); G.sound.noise(0.05, 900 + Math.random() * 300, 0.05); }
        cam.position.set(this.pos.x, this.pos.y + 1.65 + (G.settings.bob ? Math.sin(this.bob) * 0.035 : 0), this.pos.z);
        // Roboter, Holo-Erde, Schiffe
        for (const [id, rb] of Object.entries(this.robots)) { rb.update(dt, cam.position); const d = rb.group.position.distanceTo(this.pos); if (d < 4.8 && !this.greeted[id]) { this.greeted[id] = true; rb.talk(2.6); G.vendorHello(id); } }
        this.holoEarth.rotation.y += dt * 0.15; this.shipObjs.forEach((s, i) => { s.rotation.y += dt * 0.05 * (i % 2 ? -1 : 1); });
        this.mapT = (this.mapT || 0) - dt; if (this.mapT <= 0) { this.mapT = 2; this.drawMap(); }
        // Was ist in der Nähe?
        this.near = null; let best = 1e9;
        for (const it of this.inter) { const d = Math.hypot(this.pos.x - it.x, this.pos.z - it.z); if (d < it.r && d < best) { best = d; this.near = it; } }
        if (this.pos.x > 24 && this.pos.z > 16 && this.pos.z < 46) G.state.stat.showroom = (G.state.stat.showroom || 0) + (this.inShow ? 0 : 1), this.inShow = true; else this.inShow = false;
    }
    lamp(c) { const m = c === 'rot' ? 0xef4444 : 0x4ade80; this.alLamp.material.emissive.setHex(m); this.alLamp2.material.emissive.setHex(m); }
    interact() { if (this.near) this.near.act(); }
    // Ferne Szene (Fenster): Richtung im Raum → Richtung in der Welt
    farQuat(out, camQuat) { return out.setFromAxisAngle(new THREE.Vector3(0, 1, 0), MAP_ROT).multiply(camQuat); }
    save() { return { x: Math.round(this.pos.x * 100) / 100, z: Math.round(this.pos.z * 100) / 100, yaw: this.G.player.yaw }; }
}
