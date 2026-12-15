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
import { dress, Life, STYLE, wboxGeo } from './deko.js';

// Räume: [x0, z0, x1, z1, Höhe]
const ROOMS = {
    A: [-3, 0, 3, 6, 4.5], C: [-3, 6, 3, 16, 4.5], P: [-24, 16, 24, 44, 13], W: [-34, 18, -24, 29, 6], R: [-34, 31, -24, 42, 6],
    S: [24, 16, 100, 76, 18], L: [-20, 44, -4, 56, 6], O: [4, 44, 24, 60, 8], Q: [-20, 5, -6, 16, 4.2], H: [6, -56, 80, 16, 22],
};
// Durchgänge: [Achse ('z' = Wand bei z = at, läuft in x), at, von, bis, Höhe]
const OPEN = [['z', 6, -1.9, 1.9, 3.6], ['z', 16, -3, 3, 4.5], ['x', -24, 19, 28, 5.5], ['x', -24, 32, 41, 5.5], ['x', 24, 21, 41, 8], ['z', 44, -18, -6, 4.5], ['z', 44, 6, 22, 6], ['z', 16, -15, -11, 3.2], ['z', 16, 10, 16, 4]];
const MAP_ROT = Math.atan2(new THREE.Vector2(SUN_DIR.x, SUN_DIR.z).normalize().x, new THREE.Vector2(SUN_DIR.x, SUN_DIR.z).normalize().y);   // Norden (Aussichtsdeck) schaut zur Sonnenseite der Erde
const BX = [-37, 103], BZ = [-59, 79], CELL = 0.2;

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.canvas = c; return t; }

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
        this.buildRooms(); this.buildProps(); dress(this, ROOMS); this.buildLights(); this.buildGrid(); this.life = new Life(this);
        this.airlock = { state: 'idle', t: 0, inner: 0, innerWant: 0 };
    }
    wallMat(k) { this._wm = this._wm || {}; return this._wm[k] || (this._wm[k] = pbr('paneel', { ao: true, color: STYLE[k].wall, env: 0.8 })); }
    add(geo, m, p, r, parent = this.scene, cast = false) { const o = new THREE.Mesh(geo, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o; }
    box(w, h, d, m, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); const u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const sx = ax > 0.5 ? d : w, sy = ay > 0.5 ? d : h; u.setXY(i, u.getX(i) * sx / 4, u.getY(i) * sy / 4); } return this.add(g, m, [x, y, z], [0, ry, 0]); }
    // ---------- Räume: Böden, Decken, Lichtleisten; Wände je Linie nur einmal (gemeinsame Wände mittig, je Seite eigenes Material) ----------
    buildRooms() {
        this.walls = []; const T = 0.3, M = this.M, R = Object.entries(ROOMS), edges = [];
        R.forEach(([k, [x0, z0, x1, z1, h]]) => {
            const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
            const st = STYLE[k], fm = pbr(st.floor, { ao: true, color: st.fcol, env: 0.9 });
            if (k === 'O') { const fz = z0 + d * 0.45; this.floor(x0, z0, x1, fz, fm, st.ftile); this.add(new THREE.PlaneGeometry(w, z1 - fz), M.glas, [cx, 0.01, (fz + z1) / 2], [-Math.PI / 2, 0, 0]); this.glassFloor = [x0, fz, x1, z1];
                for (let x = x0 + 2; x < x1; x += 4) this.box(0.12, 0.1, z1 - fz, M.dunkel, x, 0.05, (fz + z1) / 2); }
            else this.floor(x0, z0, x1, z1, fm, st.ftile);
            const ceil = new THREE.PlaneGeometry(w, d); const cu = ceil.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, cu.getX(i) * w / 4, cu.getY(i) * d / 4);
            const cm = pbr('rippen', { ao: true, color: st.ceil, env: 0.6 });
            if (k === 'P') { const S = this.sky = [-12, 22, 12, 38];                         // Glasdach über dem Atrium
                const part = (a0, b0, a1, b1) => { const pw = a1 - a0, pd = b1 - b0, gq = new THREE.PlaneGeometry(pw, pd), qu = gq.attributes.uv; for (let i = 0; i < qu.count; i++) qu.setXY(i, qu.getX(i) * pw / 4, qu.getY(i) * pd / 4); this.add(gq, cm, [(a0 + a1) / 2, h, (b0 + b1) / 2], [Math.PI / 2, 0, 0]); };
                part(x0, z0, x1, S[1]); part(x0, S[3], x1, z1); part(x0, S[1], S[0], S[3]); part(S[2], S[1], x1, S[3]);
                this.add(new THREE.PlaneGeometry(S[2] - S[0], S[3] - S[1]), new THREE.MeshPhysicalMaterial({ color: 0x9fb8d8, roughness: 0.05, transparent: true, opacity: 0.1, envMapIntensity: 0.25, depthWrite: false }), [0, h + 0.5, 30], [Math.PI / 2, 0, 0]);
                for (let x = S[0]; x <= S[2] + 0.01; x += 4) this.box(0.4, 0.7, S[3] - S[1], M.dunkel, x, h + 0.15, 30); for (let z = S[1]; z <= S[3] + 0.01; z += 4) this.box(S[2] - S[0], 0.7, 0.4, M.dunkel, 0, h + 0.15, z);
                for (let x = S[0] + 2; x < S[2]; x += 4) this.box(0.25, 0.4, S[3] - S[1], M.dunkel, x, h + 0.3, 30);
                [[S[0] - 0.2, 0], [S[2] + 0.2, 0]].forEach(([x]) => this.box(0.4, 1.2, S[3] - S[1] + 0.4, M.dunkel, x, h + 0.4, 30)); [S[1] - 0.2, S[3] + 0.2].forEach(z => this.box(S[2] - S[0] + 0.4, 1.2, 0.4, M.dunkel, 0, h + 0.4, z));
                this.add(new THREE.PlaneGeometry(S[2] - S[0] + 1, S[3] - S[1] + 1), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide }), [0, h + 1.05, 30], [Math.PI / 2, 0, 0]).visible = false;
            } else this.add(ceil, cm, [cx, h, cz], [Math.PI / 2, 0, 0]);
            const strips = Math.max(1, Math.round(w / 5)); for (let i = 0; i < strips; i++) { const sx = x0 + (i + 0.5) * w / strips; if (k === 'P' && Math.abs(sx) < 12.5) { for (const [za, zb] of [[z0 + 0.6, 22], [38, z1 - 0.6]]) this.box(0.35, 0.06, zb - za, M.stripW, sx, h - 0.04, (za + zb) / 2); continue; } this.box(0.35, 0.06, d - 1.2, k === 'P' || k === 'S' ? M.stripW : M.strip, sx, h - 0.04, cz); }
            // dir: auf welcher Seite der Linie der Raum liegt
            edges.push({ ax: 'z', at: z0, a: x0, b: x1, k, h, dir: 1 }, { ax: 'z', at: z1, a: x0, b: x1, k, h, dir: -1 }, { ax: 'x', at: x0, a: z0, b: z1, k, h, dir: 1 }, { ax: 'x', at: x1, a: z0, b: z1, k, h, dir: -1 });
        });
        // Sonderwände: Glaswand am Aussichtsdeck, Kraftfeld im Hangar
        const GLASS = [['O', 'z', 1], ['S', 'z', 1], ['S', 'x', 1]];             // Glaswände: Raum, Achse, obere Kante
        const glassEdge = (k, ax) => { const [x0, z0, x1, z1, h] = ROOMS[k]; return ax === 'z' ? { at: z1, a: x0, b: x1, h } : { at: x1, a: z0, b: z1, h }; };
        for (const [k, ax] of GLASS) { const { at, a, b, h } = glassEdge(k, ax), mid = (a + b) / 2, L = b - a, sill = k === 'S' ? 1.2 : 0;
            const pane = this.add(new THREE.PlaneGeometry(L, h - sill), M.glas); if (ax === 'z') { pane.position.set(mid, sill + (h - sill) / 2, at); pane.rotation.y = Math.PI; } else { pane.position.set(at, sill + (h - sill) / 2, mid); pane.rotation.y = -Math.PI / 2; }
            const step = k === 'S' ? 6 : 4; for (let t = a + step / 2; t < b; t += step) { if (ax === 'z') this.box(0.35, h, 0.4, M.dunkel, t, h / 2, at); else this.box(0.4, h, 0.35, M.dunkel, at, h / 2, t); }
            if (ax === 'z') { this.box(L, 0.5, T, M.dunkel, mid, h - 0.25, at); if (sill) this.box(L, sill, 0.5, M.dunkel, mid, sill / 2, at); if (k === 'S') this.box(L, 0.3, 0.4, M.dunkel, mid, h * 0.55, at); }
            else { this.box(T, 0.5, L, M.dunkel, at, h - 0.25, mid); if (sill) this.box(0.5, sill, L, M.dunkel, at, sill / 2, mid); if (k === 'S') this.box(0.4, 0.3, L, M.dunkel, at, h * 0.55, mid); }
            this.walls.push([ax, at, a, b]); }
        const [, hz0, hx1, hz1, hh] = ROOMS.H, hcz = (hz0 + hz1) / 2;
        this.add(new THREE.PlaneGeometry(hz1 - hz0 - 4, hh - 3), new THREE.MeshStandardMaterial({ color: 0x0a1428, emissive: 0x3b82f6, emissiveIntensity: 0.25, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }), [hx1, (hh - 3) / 2 + 1.5, hcz], [0, -Math.PI / 2, 0]);
        this.box(T, 1.5, hz1 - hz0, M.wandD, hx1, 0.75, hcz); this.box(T, 1.5, hz1 - hz0, M.wandD, hx1, hh - 0.75, hcz); this.box(T, hh, 2, M.wandD, hx1, hh / 2, hz0 + 1); this.box(T, hh, 2, M.wandD, hx1, hh / 2, hz1 - 1);
        this.box(0.5, 0.5, hz1 - hz0 - 4, M.warn, hx1 - 0.1, 1.75, hcz); this.walls.push(['x', hx1, hz0, hz1]);
        const special = e => GLASS.some(([k, ax]) => e.k === k && e.ax === ax && e.at === glassEdge(k, ax).at) || (e.k === 'H' && e.ax === 'x' && e.at === hx1);
        // Linien sammeln
        const lines = new Map(); edges.filter(e => !special(e)).forEach(e => { const key = e.ax + e.at; if (!lines.has(key)) lines.set(key, []); lines.get(key).push(e); });
        const mat = k => !k ? M.dunkel : this.wallMat(k); this.segs = [];
        for (const list of lines.values()) {
            const { ax, at } = list[0], ops = OPEN.filter(o => o[0] === ax && Math.abs(o[1] - at) < 1e-6);
            const pts = [...new Set(list.flatMap(e => [e.a, e.b]).concat(ops.flatMap(o => [o[2], o[3]])))].sort((p, q) => p - q);
            const segs = [];
            for (let i = 0; i < pts.length - 1; i++) {
                const p0 = pts[i], p1 = pts[i + 1], m = (p0 + p1) / 2; if (p1 - p0 < 1e-3) continue;
                const cov = list.filter(e => e.a < m && e.b > m); if (!cov.length) continue;
                const plus = cov.find(e => e.dir > 0), minus = cov.find(e => e.dir < 0), H = Math.max(...cov.map(e => e.h)), op = ops.find(o => o[2] < m && o[3] > m), y0 = op ? op[4] : 0;
                if (y0 >= H) continue;
                const key = `${plus && plus.k}|${minus && minus.k}|${y0}|${H}`, last = segs[segs.length - 1];
                if (last && last.key === key && Math.abs(last.b - p0) < 1e-6) last.b = p1; else segs.push({ key, a: p0, b: p1, y0, H, plus, minus });
            }
            segs.forEach(g => {
                const len = g.b - g.a, mid = (g.a + g.b) / 2, hh = g.H - g.y0, yc = (g.y0 + g.H) / 2, mp = mat(g.plus && g.plus.k), mm = mat(g.minus && g.minus.k), d = M.dunkel;
                // Materialreihenfolge der Box: +x, -x, +y, -y, +z, -z
                const geo = ax === 'x' ? wboxGeo(T, hh, len, at, yc, mid) : wboxGeo(len, hh, T, mid, yc, at);
                this.add(geo, ax === 'x' ? [mp, mm, d, d, d, d] : [d, d, d, d, mp, mm]);
                this.segs.push({ ax, at, a: g.a, b: g.b, y0: g.y0, H: g.H, plus: g.plus, minus: g.minus });
                if (g.y0 === 0) this.walls.push([ax, at, g.a, g.b]);
            });
            ops.forEach(o => this.doorFrame(ax, at, o[2], o[3], o[4]));
        }
    }
    floor(x0, z0, x1, z1, m = this.M.boden, tile = 4) { const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / tile, u.getY(i) * d / tile); this.add(g, m, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [-Math.PI / 2, 0, 0]); }
    doorFrame(ax, at, a, b, h) {
        const m = this.M.metall, f = (w, hh, d, x, y, z) => this.box(w, hh, d, m, x, y, z), W = 0.22, D = 0.42;
        if (ax === 'z') { f(W, h, D, a + W / 2, h / 2, at); f(W, h, D, b - W / 2, h / 2, at); f(b - a, W, D, (a + b) / 2, h - W / 2, at); }
        else { f(D, h, W, at, h / 2, a + W / 2); f(D, h, W, at, h / 2, b - W / 2); f(D, W, b - a, at, h - W / 2, (a + b) / 2); }
    }
    // Schild: dunkle Platte mit hinterleuchteter Schrift (ry: Blickrichtung der Schrift)
    plate(text, color, x, y, z, ry, w, h, opt = {}) {
        const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; this.scene.add(g);
        const px = 220, cw = Math.min(2048, Math.round(w * px)), ch = Math.round(cw * h / w);
        const t = canvasTex(cw, ch, (c, W, H) => {
            const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#141a26'); gr.addColorStop(1, '#0a0e16'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
            c.fillStyle = color; c.fillRect(0, H - Math.max(4, H * 0.06), W, Math.max(4, H * 0.06));
            const F = sz => `700 ${sz}px "Bahnschrift", "DIN Alternate", "Arial Narrow", Arial, sans-serif`; let sz = Math.round(H * (opt.sub ? 0.5 : 0.62)); c.font = F(sz); const mw = c.measureText(text).width; if (mw > W * 0.88) { sz = Math.floor(sz * W * 0.88 / mw); c.font = F(sz); }
            c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.shadowColor = color; c.shadowBlur = sz * 0.25; c.fillText(text, W / 2, H * (opt.sub ? 0.4 : 0.47));
            if (opt.sub) { c.shadowBlur = 0; c.fillStyle = '#cbd5e1'; c.font = `500 ${Math.round(H * 0.2)}px Bahnschrift, Arial, sans-serif`; c.fillText(opt.sub, W / 2, H * 0.76); }
        });
        this.add(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.08), this.M.dunkel, [0, 0, 0], null, g);
        this.add(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.55, metalness: 0 }), [0, 0, 0.042], null, g);
        if (opt.hang) { for (const sx of [-w / 2 + 0.2, w / 2 - 0.2]) this.add(new THREE.CylinderGeometry(0.012, 0.012, opt.hang, 6), this.M.metall, [sx, h / 2 + opt.hang / 2, 0], null, g); }
        return g;
    }
    // ---------- Einrichtung ----------
    buildProps() {
        const I = this;
        const M = this.M, add = this.add.bind(this), box = this.box.bind(this);
        this.blocks = [];                                                     // Hindernisse [x0, z0, x1, z1]
        const block = (x0, z0, x1, z1) => this.blocks.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
        // --- Luftschleuse ---
        // äußere Tür mit Bullauge (geschlossen)
        { const dm = pbr('paneel', { ao: true, color: 0xb4bac2, env: 0.8 }); box(3.6, 3.8, 0.35, dm, 0, 1.9, 0.33); box(4.2, 0.4, 0.5, M.dunkel, 0, 3.95, 0.3); for (const sx of [-1, 1]) box(0.4, 4.1, 0.5, M.dunkel, sx * 2.0, 2.05, 0.3);
            box(3.6, 0.28, 0.05, M.warn, 0, 0.45, 0.53); add(new THREE.TorusGeometry(0.42, 0.09, 10, 32), M.metall, [0, 2.2, 0.53]); add(new THREE.CircleGeometry(0.36, 32), new THREE.MeshStandardMaterial({ color: 0x0b1626, emissive: 0xbfdcff, emissiveIntensity: 1.3 }), [0, 2.2, 0.52]);
            for (const sy of [-1, 1]) box(1.4, 0.12, 0.08, M.dunkel, 0, 2.2 + sy * 0.7, 0.53); }
        this.alLamp = add(new THREE.BoxGeometry(3.2, 0.12, 0.1), M.gruen.clone(), [0, 4.25, 0.6]);
        { const dt = canvasTex(1024, 512, (c, W, H) => { c.fillStyle = '#c9ccd0'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(40,44,50,.5)'; c.lineWidth = 4; for (const y of [H * 0.18, H * 0.62]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
                c.fillStyle = '#f97316'; c.fillRect(0, H * 0.66, W, H * 0.05); c.fillStyle = '#2b3036'; c.font = '700 120px Bahnschrift, "Arial Narrow", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHLEUSE 1', W / 2, H * 0.4);
                for (let x = -40; x < W; x += 60) { c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(x, H); c.lineTo(x + 30, H * 0.86); c.lineTo(x + 60, H * 0.86); c.lineTo(x + 30, H); c.fill(); } c.fillStyle = '#111'; c.fillRect(0, H * 0.84, W, 6); });
            const dmat = new THREE.MeshStandardMaterial({ map: dt, roughness: 0.55, metalness: 0.4 }), half = (u0) => { const g = new THREE.BoxGeometry(1.9, 3.6, 0.35), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * 0.5); return g; };
            this.innerL = add(half(0), [dmat, dmat, M.dunkel, M.dunkel, dmat, dmat], [-0.95, 1.8, 6]); this.innerR = add(half(0.5), [dmat, dmat, M.dunkel, M.dunkel, dmat, dmat], [0.95, 1.8, 6]);
            for (const sx of [-1, 1]) { box(0.5, 4.5, 0.7, M.dunkel, sx * 2.15, 2.25, 6); box(0.08, 3.6, 0.72, M.warn, sx * 1.92, 1.8, 6); } box(4.8, 0.6, 0.7, M.dunkel, 0, 4.2, 6);
            [[0x22c55e, 2.6], [0xf59e0b, 2.3], [0xef4444, 2.0]].forEach(([c, y]) => add(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 3 }), [2.42, y, 6.36])); }
        this.alLamp2 = add(new THREE.BoxGeometry(3.2, 0.12, 0.1), M.gruen.clone(), [0, 3.95, 5.6]);
        box(0.16, 1, 0.7, M.dunkel, 2.77, 1.4, 3); this.alScreen = this.screen(0.6, 0.45, [2.68, 1.5, 3], [0, -Math.PI / 2, 0], (x, w, h) => { x.fillStyle = '#04120a'; x.fillRect(0, 0, w, h); x.fillStyle = '#4ade80'; x.font = '700 44px Bahnschrift, Arial'; x.textAlign = 'center'; x.fillText('SCHLEUSE', w / 2, h * 0.42); x.font = '32px Bahnschrift, Arial'; x.fillText('E = nach draußen', w / 2, h * 0.75); });
        for (let i = 0; i < 4; i++) box(0.1, 0.1, 4.6, M.metall, i < 2 ? -2.55 : 2.55, 1.1 + (i % 2) * 0.6, 3.2);
        this.inter.push({ x: 0, z: 3, r: 2.6, label: 'Luftschleuse: nach draußen', act: () => this.startExit() });
        // --- Gang ---
        
        // --- Promenade ---
        const holo = this.holo = new THREE.Group(); holo.position.set(0, 0.9, 30); this.scene.add(holo);
        { const pm = pbr('boden', { ao: true, color: 0x8a919a, env: 0.9 }), em = new THREE.MeshStandardMaterial({ color: 0, emissive: 0x2dd4bf, emissiveIntensity: 1.4 });
            [[7.2, 0.3], [6.4, 0.6], [5.6, 0.9]].forEach(([r, h]) => { const g = new THREE.CylinderGeometry(r, r, h, 8); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3, p.getZ(i) / 3); this.add(g, [M.dunkel, pm, M.dunkel], [0, h / 2, 30], [0, Math.PI / 8, 0]);
                add(new THREE.TorusGeometry(r * 0.924, 0.03, 4, 8), em, [0, h + 0.01, 30], [Math.PI / 2, 0, Math.PI / 8]); });
            for (let i = 0; i < 8; i++) { if (i % 2 === 1) continue; const a0 = i / 8 * Math.PI * 2 + Math.PI / 8, a1 = a0 + Math.PI / 4, R = 5.35, p0 = [Math.cos(a0) * R, Math.sin(a0) * R], p1 = [Math.cos(a1) * R, Math.sin(a1) * R];
                for (const [px, pz] of [p0, p1]) box(0.08, 1.05, 0.08, M.metall, px, 0.9 + 0.52, 30 + pz);
                const mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ry = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
                for (const y of [1.4, 1.95]) box(L, 0.06, 0.06, M.metall, mx, y, 30 + mz, ry); } }
        add(new THREE.CylinderGeometry(3, 3.4, 0.8, 48), M.dunkel, [0, 0.4, 0], null, holo); add(new THREE.TorusGeometry(3.05, 0.06, 8, 64), M.strip, [0, 0.82, 0], [Math.PI / 2, 0, 0], holo);
        const earth = this.holoEarth = add(new THREE.SphereGeometry(2.2, 64, 32), new THREE.MeshStandardMaterial({ map: tex('erde-tag.jpg'), emissive: 0xffffff, emissiveMap: tex('erde-tag.jpg'), emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }), [0, 4.2, 0], null, holo);
        add(new THREE.SphereGeometry(2.35, 48, 24), new THREE.MeshBasicMaterial({ color: 0x4f8fff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }), [0, 4.2, 0], null, holo);
        add(new THREE.CylinderGeometry(0.05, 2.6, 3, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), [0, 2.4, 0], [Math.PI, 0, 0], holo);
        block(-3.4, 26.6, 3.4, 33.4); [0, 2, 4, 6].forEach(i => { const a0 = i / 8 * Math.PI * 2 + Math.PI / 8; for (let k = 0; k <= 6; k++) { const a = a0 + k / 6 * Math.PI / 4, x = Math.cos(a) * 5.3, z = 30 + Math.sin(a) * 5.3; block(x - 0.12, z - 0.12, x + 0.12, z + 0.12); } });
        // Bänke und Pflanzkübel
        [[-9, 24], [9, 24], [-9, 36], [9, 36]].forEach(([x, z]) => { box(3, 0.45, 0.9, M.polster, x, 0.5, z); box(3, 0.08, 0.95, M.metall, x, 0.25, z); block(x - 1.6, z - 0.6, x + 1.6, z + 0.6); });
        [[-18, 20], [18, 20], [-18, 40], [18, 40]].forEach(([x, z]) => { add(new THREE.CylinderGeometry(1, 0.8, 1, 24), M.lack, [x, 0.5, z]); const pl = new THREE.Group(); pl.position.set(x, 1, z); this.scene.add(pl);
            for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(new THREE.ConeGeometry(0.16, 1.6 + (i % 3) * 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x2f7d3a + (i % 3) * 0x050a05, roughness: 0.7 }), [Math.cos(a) * 0.45, 0.8, Math.sin(a) * 0.45], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3], pl); }
            block(x - 1.1, z - 1.1, x + 1.1, z + 1.1); });
        // Werbebildschirme
        // Schilder über den Läden
        const F = 0.15 + 0.05;                                                   // Wandoberfläche + Abstand
        this.plate('WERNERS WERKZEUG', '#fbbf24', -24 + F, 7.1, 23.5, Math.PI / 2, 7.4, 1.25, { sub: 'Werkzeug · Ausrüstung' });
        this.plate('RUMMS', '#f87171', -24 + F, 7.1, 36.5, Math.PI / 2, 7.4, 1.25, { sub: 'Schrottbrecher · Schrott-Waffen' });
        this.plate('LUXX · SCHIFFE', '#c4b5fd', 24 - F, 8.5, 31, -Math.PI / 2, 9, 0.75);
        this.plate('LEITSTELLE', '#93c5fd', -12, 5.6, 44 - F, Math.PI, 6, 1, { sub: 'Kowalski · Sektoren & Station' });
        this.plate('AUSSICHTSDECK', '#a5f3fc', 14, 7.1, 44 - F, Math.PI, 7, 1, { sub: 'Blick auf die Erde' });
        this.plate('QUARTIER', '#e2e8f0', -13, 3.75, 16 + F, 0, 3.4, 0.6);
        this.plate('HANGAR', '#86efac', 13, 4.75, 16 + F, 0, 4.4, 0.85, { sub: 'Hank · Drohnen' });
        // --- Werner: Theke, Regale, Werkzeugwand ---
        this.counter(-29.6, 23.5, 10.7, 'lackO'); block(-30.3, 18, -28.9, 29); block(-34, 18, -33, 29);
        this.shelf(-33.6, 23.5, 9, Math.PI / 2, ['net', 'vac', 'beam', 'nade']);
        this.robot('werner', -32, 23.5, Math.PI / 2); this.inter.push({ x: -28.6, z: 23.5, r: 2.4, label: 'Mit Werner sprechen (Werkzeug & Ausrüstung)', act: () => this.G.openVendor('werner') });
        // --- Rumms: Theke mit Warnstreifen, Kisten mit Sprengladungen, Laser an der Wand ---
        this.counter(-29.6, 36.5, 10.7, 'warn'); block(-30.3, 31, -28.9, 42);
        for (let i = 0; i < 5; i++) { box(1.2, 0.9, 1, i % 2 ? M.lackO : M.warn, -33 + (i % 2) * 1.3, 0.45 + Math.floor(i / 2) * 0.9, 32.5 + (i % 3) * 0.1); }
        for (let i = 0; i < 3; i++) { const l = new THREE.Group(); l.position.set(-33.8, 3 + i * 0.9, 38.5); l.rotation.y = Math.PI / 2; this.scene.add(l); add(new THREE.CylinderGeometry(0.09, 0.11, 1.4, 16), M.dunkel, [0, 0, 0], [0, 0, Math.PI / 2], l); add(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12), M.rot, [0.8, 0, 0], [0, 0, Math.PI / 2], l); }
        this.robot('rumms', -32, 36.5, Math.PI / 2); this.inter.push({ x: -28.6, z: 36.5, r: 2.4, label: 'Mit Rumms sprechen (Schrott-Waffen)', act: () => this.G.openVendor('rumms') });
        // --- Schauraum: glänzender Boden, Drehscheiben mit Schiffen, Luxx ---
        const shine = new THREE.Mesh(new THREE.PlaneGeometry(75.6, 59.6), new THREE.MeshStandardMaterial({ color: 0x0b0f17, metalness: 0.5, roughness: 0.32, envMapIntensity: 1.1 })); shine.rotation.x = -Math.PI / 2; shine.position.set(62, 0.012, 46); this.scene.add(shine);
        this.shipSpots = []; const ringMat = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xe9e2ff, emissiveIntensity: 2.2 });
        [['k1', 40, 32, 0.65, 8.5], ['b7', 70, 35, -0.55, 18], ['mf40', 62, 63.5, -Math.PI / 2, 0, 62, 18]].forEach(([id, x, z, ry, r, w, d], k) => {
            const platM = new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.55, metalness: 0.4 });
            if (r) { this.shipSpots.push({ x, z, r }); add(new THREE.CylinderGeometry(r, r + 0.3, 0.4, 96), platM, [x, 0.2, z]); add(new THREE.TorusGeometry(r - 0.3, 0.07, 8, 160), ringMat, [x, 0.41, z], [Math.PI / 2, 0, 0]); block(x - r, z - r, x + r, z + r); }
            else { this.shipSpots.push({ x, z, w, d }); box(w, 0.4, d, platM, x, 0.2, z); box(w - 1, 0.06, 0.12, ringMat, x, 0.42, z - d / 2 + 0.6); box(w - 1, 0.06, 0.12, ringMat, x, 0.42, z + d / 2 - 0.6); block(x - w / 2, z - d / 2, x + w / 2, z + d / 2); }
            const ship = buildShip(id); ship.position.set(x, 0.42, z); ship.rotation.y = ry; this.scene.add(ship); this.shipObjs.push(ship);
            const S = SHIPS[k], sy = 12.5; this.plate(`${S.name.toUpperCase()} – ${S.sub.toUpperCase()}`, '#facc15', r ? x : x, sy, r ? z - r * 0.3 : z - 2, -Math.PI / 2 + (r ? 0.5 : 0) * 0, 9, 1.4, { sub: 'Luxx Schiffe · ' + S.price.toLocaleString('de-DE') + ' ★', hang: 18 - sy - 0.7 });
            this.inter.push(r ? { x, z, r: r + 2, label: `${S.name} ansehen`, act: () => this.G.showShips(k) } : { x, z: z - d / 2 - 3, r: 9, label: `${S.name} ansehen`, act: () => this.G.showShips(k) });
        });
        this.robot('luxx', 27.5, 36, -Math.PI / 2); this.inter.push({ x: 26, z: 36, r: 2.4, label: 'Mit Luxx sprechen (Schiffe)', act: () => this.G.showShips(-1) });
        // --- Leitstelle: Schreibtisch mit Bildschirmen, große Lagekarte ---
        box(8, 1, 1.4, M.dunkel, -12, 0.5, 51.5); box(8.2, 0.08, 1.6, M.metall, -12, 1.04, 51.5); block(-16.1, 50.7, -7.9, 52.3);
        for (let i = 0; i < 3; i++) this.screen(1.6, 0.9, [-14.5 + i * 2.5, 1.65, 51.2], [-0.15, 0, 0], (c, w, h) => { c.fillStyle = '#020617'; c.fillRect(0, 0, w, h); c.strokeStyle = '#60a5fa'; c.lineWidth = 3; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, h * (0.3 + k * 0.1)); for (let x = 0; x < w; x += 20) c.lineTo(x, h * (0.3 + k * 0.1) + Math.sin(x * 0.05 + i + k) * 8); c.stroke(); } });
        this.mapScreen = this.screen(10, 4.6, [-12, 3.3, 55.8], [0, Math.PI, 0], () => {}); this.drawMap();
        this.robot('kowalski', -12, 53.3, Math.PI); this.inter.push({ x: -12, z: 49.6, r: 2.8, label: 'Mit Kowalski sprechen (Sektoren & Station)', act: () => this.G.openVendor('kowalski') });
        // --- Aussichtsdeck: Geländer, Bänke ---
        box(20, 0.08, 0.08, M.metall, 14, 1.05, 50.5); for (let x = 5; x < 24; x += 2) box(0.06, 1.05, 0.06, M.metall, x, 0.52, 50.5);
        [[9, 47.5], [19, 47.5]].forEach(([x, z]) => { box(3, 0.45, 0.9, M.polster, x, 0.5, z); block(x - 1.6, z - 0.6, x + 1.6, z + 0.6); });
        this.plate('BLICK AUF DIE ERDE', '#a5f3fc', 14, 0.75, 50.42, Math.PI, 1.6, 0.26); block(4, 50.25, 24, 50.75);
        // --- Quartier: Bett, Schreibtisch, Sternsplitter-Vitrine, Erfolgstafel ---
        box(2.2, 0.5, 4, M.lackB, -18.6, 0.25, 8); box(2.2, 0.2, 4, M.polster, -18.6, 0.6, 8); box(2.2, 0.3, 0.8, new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.9 }), -18.6, 0.85, 6.4); block(-19.8, 5.9, -17.4, 10.1);
        box(2.6, 0.08, 1, M.holz, -9, 0.95, 6); box(0.08, 0.95, 0.9, M.dunkel, -10.2, 0.47, 6); box(0.08, 0.95, 0.9, M.dunkel, -7.8, 0.47, 6); block(-10.4, 5.4, -7.6, 6.6);
        this.screen(1.2, 0.7, [-9, 1.4, 5.65], [0, 0, 0], (c, w, h) => { c.fillStyle = '#0f172a'; c.fillRect(0, 0, w, h); c.fillStyle = '#fde68a'; c.font = '700 40px Bahnschrift, Arial'; c.textAlign = 'center'; c.fillText('ASTROS ERFOLGE', w / 2, h * 0.45); c.font = '30px Bahnschrift, Arial'; c.fillText('E = ansehen', w / 2, h * 0.75); });
        this.inter.push({ x: -9, z: 7.2, r: 2, label: 'Erfolge und Statistik ansehen', act: () => this.G.openVendor('quartier') });
        box(4.4, 0.9, 0.8, M.dunkel, -13, 0.45, 15.3); this.starSlots = [];
        for (let i = 0; i < 8; i++) { const x = -15 + (i % 4) * 1.3, y = 1.15 + Math.floor(i / 4) * 0.01, z = 15.3 - 0 + (i < 4 ? -0.15 : 0.15) * 0;
            const ped = add(new THREE.CylinderGeometry(0.15, 0.18, 0.2, 16), M.metall, [x, 1, 15.3 + (i < 4 ? -0.2 : 0.2)]); const st = add(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd27a, emissiveIntensity: 0 }), [x, 1.25, 15.3 + (i < 4 ? -0.2 : 0.2)]); this.starSlots.push(st); }
        block(-15.3, 14.8, -10.7, 15.8);
        this.add(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshStandardMaterial({ map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#111827'; c.fillRect(0, 0, w, h); c.fillStyle = '#fbbf24'; c.font = '700 64px Bahnschrift, Arial'; c.textAlign = 'center'; c.fillText('ORBIT SAUBER', w / 2, h * 0.45); c.font = '36px Bahnschrift, Arial'; c.fillStyle = '#e5e7eb'; c.fillText('– irgendwann –', w / 2, h * 0.75); }), roughness: 0.8 }), [-19.8, 2.4, 11], [0, Math.PI / 2, 0]);
        // --- Hangar: Landefelder, Drohnen, Kisten, Kran, Hank ---
        this.dronePads = [];
        for (let i = 0; i < 12; i++) { const x = 10 + (i % 2) * 4.5, z = 12 - Math.floor(i / 2) * 5.5; add(new THREE.CylinderGeometry(1.4, 1.4, 0.06, 32), M.dunkel, [x, 0.03, z]); add(new THREE.TorusGeometry(1.35, 0.04, 6, 40), M.strip, [x, 0.07, z], [Math.PI / 2, 0, 0]); this.dronePads.push([x, z]); }
        for (let i = 0; i < 6; i++) box(1.6, 1.4, 1.6, i % 3 ? M.lack : M.lackO, 27.5 - (i % 2) * 1.7, 0.7 + Math.floor(i / 4) * 1.4, 12 - (i % 3) * 1.8);
        block(25.8, 7.5, 29.6, 13);
        
        this.robot('hank', 19, 9, 0); this.inter.push({ x: 19, z: 10.6, r: 2.6, label: 'Mit Hank sprechen (Drohnen)', act: () => this.G.openVendor('hank') });
        this.droneGroup = new THREE.Group(); this.scene.add(this.droneGroup);
        // Großes Landefeld für das eigene Schiff
        const PAD = this.shipPad = { x: 48, z: -20, r: 30 };
        add(new THREE.TorusGeometry(PAD.r - 0.2, 0.06, 8, 160), new THREE.MeshStandardMaterial({ color: 0, emissive: 0x4ade80, emissiveIntensity: 1.2 }), [PAD.x, 0.13, PAD.z], [Math.PI / 2, 0, 0]);
        this.hangarShip = new THREE.Group(); this.scene.add(this.hangarShip);
        this.inter.push({ x: PAD.x, z: PAD.z, get r() { return I.padR || 12; }, get label() { return I.padLabel(); }, act: () => this.padAct() });
    }
    counter(x, z, len, mat) { const M = this.M; this.box(1.2, 1.1, len, M[mat] || M.lack, x, 0.55, z); this.box(1.4, 0.08, len + 0.2, M.metall, x, 1.14, z); this.box(0.06, 0.06, len, M.strip, x + 0.62, 0.3, z); }
    shelf(x, z, len, ry, tools) {
        const M = this.M; for (let k = 0; k < 3; k++) this.box(0.6, 0.06, len, M.metall, x + 0.2, 1 + k * 1.1, z);
        this.box(0.06, 3.6, len, M.dunkel, x - 0.1, 1.8, z);
        const T = this.G.tools; if (!T) return;
        tools.forEach((id, i) => { const m = T.models[id].clone(); m.visible = true; m.scale.setScalar(id === 'net' ? 1.6 : 2.2); m.position.set(x + 0.25, 1.35 + (i % 2) * 1.1, z - len / 2 + 1.5 + i * 2); m.rotation.set(0, Math.PI / 2, 0); this.scene.add(m); });
    }
    robot(id, x, z, ry) { this.blocks.push([x - 0.45, z - 0.45, x + 0.45, z + 0.45]); const r = new Robot(id); r.group.position.set(x, 0, z); r.group.rotation.y = ry; this.scene.add(r.group); this.robots[id] = r; }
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
        [[0, 3.9, 3, 0x9fd8ff, 14, 10], [0, 4.0, 9, 0xfff1da, 12, 9], [0, 4.0, 14, 0xffd8a8, 12, 9], [-12, 11.5, 24, 0xfff1da, 55, 30], [12, 11.5, 24, 0xfff1da, 55, 30], [-12, 11.5, 38, 0xfff1da, 55, 30], [12, 11.5, 38, 0xfff1da, 55, 30], [0, 7.5, 30, 0x60a5fa, 22, 16], [-18, 8, 30, 0xffe4c4, 20, 14], [18, 8, 30, 0xffe4c4, 20, 14],
            [-29, 5, 23.5, 0xffd59a, 28, 12], [-29, 5, 36.5, 0xffb0a0, 28, 12], [40, 15, 32, 0xe9e2ff, 60, 26], [70, 15, 35, 0xe9e2ff, 80, 32], [62, 15, 63, 0xe9e2ff, 90, 36], [90, 15, 50, 0xe9e2ff, 50, 30], [-12, 5, 50, 0xbfdcff, 25, 12], [14, 7, 50, 0xbff6ff, 18, 14], [-13, 3.8, 10, 0xffe4c4, 14, 10], [14, 14, 4, 0xe0ffe6, 70, 28], [48, 20, -20, 0xf0fff4, 220, 46], [14, 14, -30, 0xe0ffe6, 70, 28], [40, 18, 8, 0xe0ffe6, 80, 30], [70, 18, -45, 0xe0ffe6, 90, 34]]
            .forEach(([x, y, z, c, i, d]) => { const l = new THREE.PointLight(c, i * 2.8, d * 1.4, 1.4); l.position.set(x, y, z); s.add(l); });
    }
    // Umgebungsbild für Spiegelungen (einmal, nach dem Aufbau)
    bakeEnv(renderer) { const pm = new THREE.PMREMGenerator(renderer); this.scene.environment = pm.fromScene(this.scene, 0.04, 0.1, 200).texture; pm.dispose(); }
    // ---------- Laufraster ----------
    buildGrid() {
        const W = Math.ceil((BX[1] - BX[0]) / CELL), H = Math.ceil((BZ[1] - BZ[0]) / CELL), g = this.grid = new Uint8Array(W * H); this.GW = W; this.GH = H;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = BX[0] + (i + 0.5) * CELL, z = BZ[0] + (j + 0.5) * CELL; let ok = false; for (const [x0, z0, x1, z1] of Object.values(ROOMS)) if (x > x0 && x < x1 && z > z0 && z < z1) { ok = true; break; } g[j * W + i] = ok ? 1 : 0; }
        const R = 0.45, mark = (x0, z0, x1, z1) => { for (let j = Math.max(0, Math.floor((z0 - R - BZ[0]) / CELL)); j <= Math.min(H - 1, Math.floor((z1 + R - BZ[0]) / CELL)); j++) for (let i = Math.max(0, Math.floor((x0 - R - BX[0]) / CELL)); i <= Math.min(W - 1, Math.floor((x1 + R - BX[0]) / CELL)); i++) g[j * W + i] = 0; };
        this.walls.forEach(([ax, at, a, b]) => ax === 'z' ? mark(a, at, b, at) : mark(at, a, at, b));
        this.blocks.forEach(b => mark(...b));
    }
    // Bodenhöhe (Stufen am Holo-Podest)
    ground(x, z) { const d = Math.hypot(x, z - 30); return d < 5.5 ? 0.9 : d < 6.3 ? 0.6 : d < 7.1 ? 0.3 : 0; }
    free(x, z) {
        if (!this.innerOpen && Math.abs(z - 6) < 0.5 && Math.abs(x) < 2.1) return false;          // innere Schleusentür zu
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
        this.innerL.position.x = -0.95 - al.inner * 1.9; this.innerR.position.x = 0.95 + al.inner * 1.9;
        if (al.state === 'cycleIn') { al.t -= dt; this.lamp(al.t > 0.6 ? 'rot' : 'gruen'); if (al.t <= 0) { al.state = 'idle'; al.innerWant = 1; G.sound.tone(880, 0.15, 'sine', 0.1, 1, 0.3); } }
        else if (al.state === 'cycleOut') { al.t -= dt; this.lamp('rot'); if (al.t <= 0) { al.state = 'idle'; G.exitStation(); return; } }
        else this.lamp('gruen');
        // Laufen
        P.look(); this.life.update(dt);
        const f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), r = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
        const sprint = k.has('ShiftLeft') || k.has('ShiftRight'), sp = (sprint ? 6.5 : 3.8) * (al.state === 'cycleOut' ? 0 : 1);
        const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
        let wx = fx * f + rx * r, wz = fz * f + rz * r; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
        const a = 1 - Math.exp(-dt * 10); this.vel.x += (wx * sp - this.vel.x) * a; this.vel.z += (wz * sp - this.vel.z) * a;
        const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
        const can = (x, z) => this.free(x, z) && this.ground(x, z) - this.pos.y <= 0.45;
        if (can(nx, this.pos.z)) this.pos.x = nx; else this.vel.x = 0;
        if (can(this.pos.x, nz)) this.pos.z = nz; else this.vel.z = 0;
        const gy = this.ground(this.pos.x, this.pos.z); if (this.pos.y < gy) { this.pos.y = gy; this.vy = Math.max(0, this.vy); }
        if (k.has('Space') && this.onGround) { this.vy = 4.2; this.onGround = false; }
        this.vy -= 9.81 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= gy) { this.pos.y = gy; this.vy = 0; if (!this.onGround) G.sound.noise(0.08, 400, 0.12); this.onGround = true; }
        const moving = Math.hypot(this.vel.x, this.vel.z) > 0.5 && this.onGround; this.bob += dt * (moving ? (sprint ? 11 : 8) : 0);
        if (moving && Math.floor(this.bob / Math.PI) !== this.step) { this.step = Math.floor(this.bob / Math.PI); G.sound.noise(0.05, 900 + Math.random() * 300, 0.05); }
        cam.position.set(this.pos.x, this.pos.y + 1.65 + (G.settings.bob ? Math.sin(this.bob) * 0.035 : 0), this.pos.z);
        // Roboter, Holo-Erde, Schiffe
        for (const [id, rb] of Object.entries(this.robots)) { rb.update(dt, cam.position); const d = rb.group.position.distanceTo(this.pos); if (d < 4.8 && !this.greeted[id]) { this.greeted[id] = true; rb.talk(2.6); G.vendorHello(id); } }
        this.holoEarth.rotation.y += dt * 0.15; 
        this.mapT = (this.mapT || 0) - dt; if (this.mapT <= 0) { this.mapT = 2; this.drawMap(); }
        // Was ist in der Nähe?
        this.near = null; let best = 1e9;
        for (const it of this.inter) { const d = Math.hypot(this.pos.x - it.x, this.pos.z - it.z); if (d < it.r && d < best && it.label) { best = d; this.near = it; } }
        if (this.pos.x > 24 && this.pos.z > 16 && this.pos.z < 46) G.state.stat.showroom = (G.state.stat.showroom || 0) + (this.inShow ? 0 : 1), this.inShow = true; else this.inShow = false;
    }
    padLabel() {
        const st = this.G.state; if (!st.shipSel) return null; const d = this.G.shipDef(st.shipSel);
        return st.shipAt === 'hangar' ? `Mit ${d.name} starten` : `${d.name} zurückholen lassen (treibt draußen)`;
    }
    padAct() { const st = this.G.state; if (!st.shipSel) return; if (st.shipAt === 'hangar') this.G.launchShip(); else { st.shipAt = 'hangar'; st.shipPos = null; this.G.flight.setShip(null); this.setHangarShip(st.shipSel); this.G.vendorHello && this.G.ui.radio('Mach ich! Dein Schiff steht gleich wieder auf dem Landefeld.', { n: 'Hank', job: 'Hangar', id: 'hank' }); this.G.save(); } }
    setHangarShip(id) {
        this.hangarShip.clear(); this.blocks = this.blocks.filter(b => !b.ship);
        if (id) { const P = this.shipPad, m = buildShip(id); m.position.set(P.x, 0.13, P.z); m.rotation.y = Math.PI / 2; this.hangarShip.add(m); m.updateMatrixWorld(true);
            const bb = new THREE.Box3().setFromObject(m), b = [bb.min.x - 0.5, bb.min.z - 0.5, bb.max.x + 0.5, bb.max.z + 0.5]; b.ship = true; this.blocks.push(b);
            this.padR = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2 + 4; }
        else this.padR = 12;
        this.buildGrid();
    }
    lamp(c) { const m = c === 'rot' ? 0xef4444 : 0x4ade80; this.alLamp.material.emissive.setHex(m); this.alLamp2.material.emissive.setHex(m); }
    interact() { if (this.near) this.near.act(); }
    // Ferne Szene (Fenster): Richtung im Raum → Richtung in der Welt
    farQuat(out, camQuat) { return out.setFromAxisAngle(new THREE.Vector3(0, 1, 0), MAP_ROT).multiply(camQuat); }
    save() { return { x: Math.round(this.pos.x * 100) / 100, z: Math.round(this.pos.z * 100) / 100, yaw: this.G.player.yaw }; }
}
