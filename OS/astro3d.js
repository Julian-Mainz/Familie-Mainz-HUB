// OS/astro3d.js – Astro als echte 3D-Figur (three.js, js/vendor/three-astro.min.js, wird erst bei Bedarf geladen).
// Gebaut aus einfachen Formen nach dem Entwurf: Helm mit Antenne, Ohrmuscheln mit Leuchten, Visier mit lachenden Augen,
// Planet auf der Brust, lila Handschuhe/Stiefel, Rucksack, Umlaufbahn. Schaut zur Maus, dreht sich in Flugrichtung,
// winkt, blinzelt, macht beim Anklicken einen Salto. Outfits gibt es auch in 3D.
// Ohne WebGL oder im Leistungsmodus bleibt der flache Astro (OS/live.js).
(function () {
    'use strict';
    let T = null, loading = null;
    const assetUrl = p => (window.assetUrl || (x => x))(p);
    function ready() {
        if (T) return Promise.resolve(T);
        if (!loading) loading = new Promise((res, rej) => {
            const s = document.createElement('script'); s.src = assetUrl('/js/vendor/three-astro.min.js');
            s.onload = () => { T = window.JMTHREE; T ? res(T) : rej(new Error('3D fehlt')); };
            s.onerror = () => { loading = null; rej(new Error('3D konnte nicht geladen werden')); }; document.head.appendChild(s);
        });
        return loading;
    }
    let glOk = null;
    function supported() {
        if (glOk !== null) return glOk;
        try { const c = document.createElement('canvas'); glOk = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { glOk = false; }
        return glOk;
    }

    // ---------- Figur ----------
    function materials() {
        const P = (c, o) => new T.MeshPhysicalMaterial({ color: c, roughness: .38, clearcoat: .55, clearcoatRoughness: .3, ...(o || {}) });
        const S = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .5, ...(o || {}) });
        return {
            white: P('#f4f1ff'), lav: S('#d9d2fb', { roughness: .45 }), purple: P('#7c3aed', { roughness: .42, clearcoat: .35 }), purpleL: P('#a78bfa', { roughness: .4 }),
            visor: new T.MeshPhysicalMaterial({ color: '#2c0e5e', roughness: .06, metalness: .15, clearcoat: 1, clearcoatRoughness: .05, emissive: '#46108a', emissiveIntensity: .32 }),
            glow: new T.MeshBasicMaterial({ color: '#8fdcff' }), glowCore: new T.MeshBasicMaterial({ color: '#e0f7ff' }),
            eye: new T.MeshBasicMaterial({ color: '#ffffff' }), blush: new T.MeshBasicMaterial({ color: '#f472b6' }), star: new T.MeshBasicMaterial({ color: '#ffffff' }),
            orbit: new T.MeshBasicMaterial({ color: '#c4b5fd', transparent: true, opacity: .55 }),
            red: P('#dc2626', { roughness: .6, clearcoat: .1 }), snow: S('#f8fafc', { roughness: .9 }), gold: P('#facc15', { metalness: .55, roughness: .25 }), yellow: S('#facc15'),
            witch: S('#581c87'), witchD: S('#3b0764'), amber: S('#f59e0b'), blue: P('#2563eb', { roughness: .5 }), blueD: S('#1e40af'), black: P('#0b1020', { roughness: .15, clearcoat: 1 }),
            pink: P('#ec4899'), gray: S('#334155'), gemR: P('#ef4444', { roughness: .1 }), gemB: P('#3b82f6', { roughness: .1 }), gemG: P('#22c55e', { roughness: .1 }), pinkL: S('#f9a8d4')
        };
    }
    const mesh = (g, m, pos, rot, scl) => { const o = new T.Mesh(g, m); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); if (scl) o.scale.set(...scl); return o; };
    function build(M) {
        const root = new T.Group(), fig = new T.Group(); root.add(fig);
        // Kopf (Mitte 0/0.55/0, Radius 1)
        const head = new T.Group(); head.position.y = .55; fig.add(head);
        head.add(mesh(new T.SphereGeometry(1, 48, 32), M.white, null, null, [1.04, 1, 1]));
        // Visier: gewölbte Scheibe vorne (Halbachsen VX/VY, Tiefe VD, Mitte VZ); vz() = Oberfläche für Augen & Co.
        const VX = .86, VY = .72, VZ = .55, VD = .5, vz = (x, y) => VZ + VD * Math.sqrt(Math.max(0, 1 - (x / VX) ** 2 - (y / VY) ** 2)) + .012;
        head.add(mesh(new T.TorusGeometry(.75, .075, 16, 64), M.lav, [0, -.02, VZ], null, [VX / .75 * 1.01, VY / .75 * 1.01, 1]));     // Visierrand
        head.add(mesh(new T.SphereGeometry(1, 48, 32), M.visor, [0, -.02, VZ], null, [VX, VY, VD]));                                      // Visier
        const eyes = new T.Group(); eyes.position.set(0, -.02, 0); head.add(eyes);
        const P3 = (x, y) => new T.Vector3(x, y, vz(x, y));
        const arc = x => new T.TubeGeometry(new T.QuadraticBezierCurve3(P3(x - .15, -.04), P3(x, .16), P3(x + .15, -.04)), 20, .042, 8);
        eyes.add(mesh(arc(-.28), M.eye), mesh(arc(.28), M.eye));
        [-.32, -.24, .24, .32].forEach(x => eyes.add(mesh(new T.CapsuleGeometry(.015, .055, 4, 8), M.blush, [x, -.21, vz(x, -.21)], [0, 0, -.55])));
        const sx = .42, sy = .3, sz = vz(sx, sy);
        head.add(mesh(new T.BoxGeometry(.2, .03, .02), M.star, [sx, sy, sz]), mesh(new T.BoxGeometry(.03, .2, .02), M.star, [sx, sy, sz]));   // Glitzer
        head.add(mesh(new T.SphereGeometry(.02, 8, 8), M.star, [-.42, -.36, vz(-.42, -.36)]), mesh(new T.SphereGeometry(.016, 8, 8), M.star, [.55, -.05, vz(.55, -.05)]));
        [-1, 1].forEach(s => {                                                                                                             // Ohrmuscheln
            const e = new T.Group(); e.position.set(s * 1.0, -.02, 0); e.rotation.z = Math.PI / 2; head.add(e);
            e.add(mesh(new T.CylinderGeometry(.3, .3, .2, 40), M.purple), mesh(new T.CylinderGeometry(.24, .24, .23, 40), M.purpleL, null, null, [1, 1, 1.25]));
            e.add(mesh(new T.CylinderGeometry(.15, .15, .26, 32), M.glow, null, null, [1, 1, 1.45]), mesh(new T.CylinderGeometry(.07, .07, .27, 24), M.glowCore, null, null, [1, 1, 1.5]));
        });
        const ant = new T.Group(); head.add(ant);
        ant.add(mesh(new T.CylinderGeometry(.035, .04, .38, 12), M.lav, [0, 1.12, 0]), mesh(new T.SphereGeometry(.14, 24, 16), M.purpleL, [0, 1.36, 0]));
        // Körper
        const body = new T.Group(); body.position.y = -.78; fig.add(body);
        body.add(mesh(new T.CapsuleGeometry(.46, .22, 8, 24), M.white, [0, 0, 0], null, [1.08, 1, .84]));
        body.add(mesh(new T.TorusGeometry(.47, .022, 8, 48), M.lav, [0, -.2, 0], [Math.PI / 2, 0, 0], [1.1, .86, 1]));
        body.add(mesh(new T.BoxGeometry(.44, .31, .08), M.lav, [0, .06, .38]), mesh(new T.BoxGeometry(.37, .24, .09), M.purple, [0, .06, .392]));
        body.add(mesh(new T.SphereGeometry(.055, 16, 12), M.eye, [0, .06, .44]), mesh(new T.TorusGeometry(.11, .011, 6, 32), M.eye, [0, .06, .44], [1.25, .25, -.25]));
        body.add(mesh(new T.CapsuleGeometry(.3, .3, 6, 16), M.purple, [0, .02, -.32], [0, 0, 0], [1.45, 1, .7]));                      // Rucksack
        const arm = s => { const g = new T.Group(); g.position.set(s * .44, .16, 0); body.add(g);
            g.add(mesh(new T.CapsuleGeometry(.12, .3, 6, 16), M.white, [s * .24, .06, 0], [0, 0, s * -1.2]));
            g.add(mesh(new T.SphereGeometry(.17, 24, 16), M.purple, [s * .5, .17, .02], null, [1, .92, .95])); return g; };
        const armL = arm(-1), armR = arm(1);
        [-1, 1].forEach(s => { body.add(mesh(new T.CapsuleGeometry(.15, .14, 6, 16), M.white, [s * .21, -.47, 0])); body.add(mesh(new T.SphereGeometry(.2, 24, 16), M.purple, [s * .22, -.68, .04], null, [1, .62, 1.18])); });
        // Umlaufbahn
        const orbit = mesh(new T.TorusGeometry(1.72, .014, 8, 160), M.orbit, [0, -.6, 0], [Math.PI / 2 - .2, .12, 0]); root.add(orbit);
        const hat = new T.Group(); head.add(hat);
        return { root, fig, head, body, eyes, armL, armR, ant, orbit, hat };
    }
    // Outfits (Kopf-Mitte 0/0/0, Radius 1); [Name, Hut?]
    const OUT = {
        santa: (M, g) => { const c = new T.Group(); c.position.set(.08, .82, 0); c.rotation.z = -.35; g.add(c);
            c.add(mesh(new T.ConeGeometry(.66, 1.05, 40), M.red, [0, .5, 0]), mesh(new T.SphereGeometry(.15, 20, 14), M.snow, [0, 1.05, 0]));
            g.add(mesh(new T.TorusGeometry(.68, .15, 16, 48), M.snow, [0, .78, 0], [Math.PI / 2 - .06, 0, -.12], [1.05, 1, 1])); return 1; },
        party: (M, g) => { const c = new T.Group(); c.position.set(.05, .9, 0); c.rotation.z = -.12; g.add(c);
            c.add(mesh(new T.ConeGeometry(.36, .85, 32), M.purpleL, [0, .42, 0]), mesh(new T.SphereGeometry(.1, 16, 12), M.yellow, [0, .88, 0]));
            [.2, .48].forEach((y, i) => c.add(mesh(new T.TorusGeometry(.3 - i * .14, .03, 8, 32), M.yellow, [0, y, 0], [Math.PI / 2, 0, 0]))); return 1; },
        bunny: (M, g) => { [-1, 1].forEach(s => { const e = new T.Group(); e.position.set(s * .35, .95, 0); e.rotation.z = s * -.28; g.add(e);
            e.add(mesh(new T.SphereGeometry(.2, 24, 16), M.snow, [0, .42, 0], null, [1, 2.6, .55]), mesh(new T.SphereGeometry(.1, 16, 12), M.pinkL, [0, .44, .07], null, [1, 4, .3])); }); return 1; },
        witch: (M, g) => { g.add(mesh(new T.CylinderGeometry(1.15, 1.15, .06, 48), M.witchD, [0, .86, 0], [0, 0, -.08]));
            const c = new T.Group(); c.position.set(.05, .88, 0); c.rotation.z = -.22; g.add(c); c.add(mesh(new T.ConeGeometry(.6, 1.35, 40), M.witch, [0, .68, 0]), mesh(new T.CylinderGeometry(.58, .62, .16, 40), M.amber, [0, .12, 0])); return 1; },
        crown: (M, g) => { const c = new T.Group(); c.position.y = .9; g.add(c);
            c.add(mesh(new T.CylinderGeometry(.56, .56, .28, 40, 1, true), Object.assign(M.gold.clone(), { side: T.DoubleSide })));
            for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.add(mesh(new T.ConeGeometry(.12, .3, 12), M.gold, [Math.sin(a) * .52, .28, Math.cos(a) * .52])); c.add(mesh(new T.SphereGeometry(.05, 12, 10), M.gold, [Math.sin(a) * .52, .45, Math.cos(a) * .52])); }
            c.add(mesh(new T.SphereGeometry(.075, 16, 12), M.gemR, [0, 0, .56]), mesh(new T.SphereGeometry(.06, 16, 12), M.gemB, [-.34, 0, .44]), mesh(new T.SphereGeometry(.06, 16, 12), M.gemG, [.34, 0, .44])); return 1; },
        cap: (M, g) => { g.add(mesh(new T.SphereGeometry(1.05, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2.6), M.blue, [0, .02, 0], null, [1.04, 1, 1]));
            g.add(mesh(new T.CylinderGeometry(.62, .62, .045, 40, 1, false, -Math.PI / 2, Math.PI), M.blueD, [0, .6, .62], [.25, 0, 0], [1.05, 1, 1.15]), mesh(new T.SphereGeometry(.07, 12, 10), M.blueD, [0, 1.05, 0])); return 1; },
        glasses: (M, g) => { [-1, 1].forEach(s => g.add(mesh(new T.CapsuleGeometry(.12, .17, 6, 16), M.black, [s * .29, .03, 1.05], [0, s * .28, Math.PI / 2], [1, 1, .3]))); g.add(mesh(new T.BoxGeometry(.2, .04, .03), M.black, [0, .07, 1.08])); return 0; },
        headphones: (M, g) => { g.add(mesh(new T.TorusGeometry(1.1, .065, 12, 48, Math.PI), M.gray, [0, .02, 0]));
            [-1, 1].forEach(s => g.add(mesh(new T.CylinderGeometry(.27, .27, .26, 32), M.pink, [s * 1.08, -.02, 0], [0, 0, Math.PI / 2]))); return 0; }
    };

    // ---------- Instanz ----------
    let pointer = { x: -1, y: -1, t: 0 };
    addEventListener('pointermove', e => { pointer = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
    async function create(host, opts) {
        opts = opts || {}; await ready();
        const W = host.clientWidth || 72, H = host.clientHeight || 84, M = materials(), A = build(M);
        const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power', premultipliedAlpha: true });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1) * (opts.scale || 1)); renderer.setSize(W, H, false);
        renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
        const cv = renderer.domElement; cv.className = 'pt-3d'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv);
        const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, W / H, .1, 50);
        cam.position.set(0, .25, 9.6); cam.lookAt(0, -.05, 0);
        scene.add(new T.HemisphereLight('#e9e3ff', '#2e1065', 1.6));
        const key = new T.DirectionalLight('#ffffff', 2.4); key.position.set(-3, 4, 5); scene.add(key);
        const rim = new T.DirectionalLight('#a78bfa', 2.2); rim.position.set(3.5, 1.5, -4); scene.add(rim);
        const fill = new T.PointLight('#7dd3fc', 6, 6); fill.position.set(2.2, -.5, 2.5); scene.add(fill);
        scene.add(A.root); A.root.position.y = -.12; A.root.scale.setScalar(opts.zoom || 1);
        const st = { flip: false, drag: false, spin: -1, wave: 2 + Math.random() * 3, blink: 3 + Math.random() * 3, yaw: .35, pitch: 0, roll: 0, manual: null, alive: true, last: 0, hat: '' };
        let raf = 0, t0 = performance.now();
        function frame(now) {
            raf = requestAnimationFrame(frame);
            if (!st.alive) return;
            if (document.hidden || !cv.isConnected) return;
            if (now - st.last < (opts.fps ? 1000 / opts.fps : 33)) return;             // ~30 Bilder pro Sekunde reichen
            const dt = Math.min(.1, (now - (st.last || now)) / 1000); st.last = now; const t = (now - t0) / 1000;
            // Blickrichtung: zur Maus, wenn sie sich zuletzt bewegt hat, sonst in Flugrichtung
            let ty = st.flip ? -.45 : .45, tp = 0;
            if (st.manual !== null) ty = st.manual;
            else if (now - pointer.t < 4000 && pointer.x >= 0) { const r = cv.getBoundingClientRect(), dx = pointer.x - (r.left + r.width / 2), dy = pointer.y - (r.top + r.height * .35);
                ty = Math.max(-.9, Math.min(.9, dx / 380)); tp = Math.max(-.35, Math.min(.35, dy / 600)); }
            ty += Math.sin(t * .7) * .07; st.yaw += (ty - st.yaw) * Math.min(1, dt * 3); st.pitch += (tp - st.pitch) * Math.min(1, dt * 3);
            st.roll += ((st.drag ? Math.sin(t * 9) * .18 : Math.sin(t * .9) * .05) - st.roll) * Math.min(1, dt * 4);
            let spinAdd = 0; if (st.spin >= 0) { st.spin += dt / .9; const k = Math.min(1, st.spin); spinAdd = (1 - Math.pow(1 - k, 3)) * Math.PI * 2; A.fig.position.y = Math.sin(k * Math.PI) * .35; if (k >= 1) { st.spin = -1; A.fig.position.y = 0; } }
            A.fig.rotation.set(st.pitch, st.yaw + spinAdd, st.roll);
            A.head.rotation.set(st.pitch * .6, Math.sin(t * .5) * .06, Math.sin(t * .8) * .04);
            A.orbit.rotation.z = t * .25;
            // Winken mit dem linken Arm
            st.wave -= dt; let w = 0; if (st.wave < 0) { const k = -st.wave / 1.4; w = Math.sin(k * Math.PI * 4) * .55 * Math.sin(Math.min(1, k) * Math.PI); if (k >= 1) st.wave = 4 + Math.random() * 5; }
            A.armL.rotation.z = -w - .05 + Math.sin(t * 1.3) * .05; A.armR.rotation.z = Math.sin(t * 1.3 + 1) * .05;
            // Blinzeln (die lachenden Augen kneifen kurz zu)
            st.blink -= dt; let b = 1; if (st.blink < 0) { b = .25; if (st.blink < -.12) st.blink = 2.5 + Math.random() * 4; } A.eyes.scale.y += (b - A.eyes.scale.y) * .6;
            renderer.render(scene, cam);
        }
        raf = requestAnimationFrame(frame);
        // Vorschau: mit der Maus drehen
        if (opts.interactive) {
            let sx = 0, base = 0, on = false;
            cv.style.cursor = 'grab'; cv.style.touchAction = 'none';
            cv.addEventListener('pointerdown', e => { on = true; sx = e.clientX; base = st.manual ?? st.yaw; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
            cv.addEventListener('pointermove', e => { if (on) st.manual = base + (e.clientX - sx) / 60; });
            const up = () => { on = false; cv.style.cursor = 'grab'; setTimeout(() => { if (!on) st.manual = null; }, 2500); };
            cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        }
        const inst = {
            canvas: cv,
            flip(v) { st.flip = !!v; }, drag(v) { st.drag = !!v; }, spin() { st.spin = 0; }, wave() { st.wave = 0; },
            outfit(k) {
                while (A.hat.children.length) A.hat.remove(A.hat.children[0]);
                const f = OUT[k]; const isHat = f ? f(M, A.hat) : 0; A.ant.visible = !isHat; st.hat = k || ''; return !!isHat;
            },
            resize() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); },
            destroy() { st.alive = false; cancelAnimationFrame(raf); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} cv.remove(); }
        };
        cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (opts.onLost) opts.onLost(); });
        return inst;
    }
    window.JMOS_A3D = { supported, ready, create, outfits: Object.keys(OUT) };
})();
