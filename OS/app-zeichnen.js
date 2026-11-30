// OS/app-zeichnen.js – Zeichnen: Malprogramm im J.Mainz OS. Pinsel, Stift, Textmarker, Radierer, Linie, Pfeil, Rechteck, Ellipse, Text, Füllen,
// Farbe aufnehmen, Auswahl (verschieben, kopieren, ausschneiden, zuschneiden), Zoomen und Verschieben, Rückgängig/Wiederholen, Drehen, Spiegeln, Größe ändern.
// Bilder öffnen aus dem Explorer, vom PC, per Ziehen oder Einfügen; speichern als PNG/JPG/WebP im Explorer (wie andere Dateien, höchstens 3 MB) oder herunterladen.
(function () {
    'use strict';
    const { esc, modal, toast } = OAK;
    let API = null, U = null;
    const TOOLS = [['brush', 'Pinsel', 'fa-paintbrush', 'B'], ['pencil', 'Stift', 'fa-pencil', 'P'], ['marker', 'Textmarker', 'fa-highlighter', 'M'], ['eraser', 'Radierer', 'fa-eraser', 'E'], null,
        ['line', 'Linie', 'fa-minus', 'L'], ['arrow', 'Pfeil', 'fa-arrow-right-long', 'A'], ['rect', 'Rechteck', 'fa-square', 'R'], ['ellipse', 'Ellipse', 'fa-circle', 'O'], null,
        ['text', 'Text', 'fa-font', 'T'], ['fill', 'Füllen', 'fa-fill-drip', 'G'], ['picker', 'Farbe aufnehmen', 'fa-eye-dropper', 'I'], null,
        ['select', 'Auswahl', 'fa-object-group', 'S'], ['hand', 'Ansicht verschieben', 'fa-hand', 'H']];
    const KEYS = Object.fromEntries(TOOLS.filter(Boolean).map(t => [t[3].toLowerCase(), t[0]]));
    const FREE = ['brush', 'pencil', 'marker', 'eraser'], SHAPE = ['line', 'arrow', 'rect', 'ellipse'];
    const PAL = ['#111827', '#ffffff', '#64748b', '#cbd5e1', '#ef4444', '#f97316', '#facc15', '#22c55e', '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#7c2d12', '#fde68a', '#bfdbfe'];
    const FONTS = { sans: ['Standard', 'system-ui, "Segoe UI", Roboto, Arial, sans-serif'], serif: ['Serifen', 'Georgia, "Times New Roman", serif'], mono: ['Schreibmaschine', '"Cascadia Mono", Consolas, "Courier New", monospace'], hand: ['Handschrift', '"Segoe Print", "Comic Sans MS", "Bradley Hand", cursive'] };
    const SIZES = [['Bildschirm (1920 × 1080)', 1920, 1080], ['Querformat (1600 × 1000)', 1600, 1000], ['Quadrat (1080 × 1080)', 1080, 1080], ['A4 hoch (1240 × 1754)', 1240, 1754], ['A4 quer (1754 × 1240)', 1754, 1240], ['Vorschaubild (1200 × 630)', 1200, 630]];
    const MAXPX = 6000, HIST_BYTES = 160e6, MAXFILE = 3 * 1024 * 1024;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const hex2 = n => n.toString(16).padStart(2, '0');
    const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const canDocs = () => !!window.JMOS_FILES && (typeof can !== 'function' || can(U, 'dokumente'));
    const isImg = n => /\.(png|jpe?g|webp|gif|bmp)$/i.test(n || '');
    const extOf = n => (/\.(png|jpe?g|webp)$/i.exec(n || '') || [, 'png'])[1].toLowerCase().replace('jpeg', 'jpg');
    const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

    function ui(body, win) {
        const P = win.params || {};
        const st = { tool: 'brush', c1: '#111827', c2: '#ffffff', mode: 'stroke', font: 'sans', fsize: 36, bold: false, tol: 32, z: 1,
            sizes: { brush: 8, pencil: 2, marker: 22, eraser: 28, line: 4, arrow: 4, rect: 4, ellipse: 4 }, alphas: { brush: 100, pencil: 100, marker: 45, eraser: 100, line: 100, arrow: 100, rect: 100, ellipse: 100, text: 100 } };
        try { const o = JSON.parse(localStorage.getItem('zn_opts') || '{}'); ['c1', 'c2', 'mode', 'font', 'fsize', 'bold', 'tol'].forEach(k => { if (o[k] !== undefined) st[k] = o[k]; }); Object.assign(st.sizes, o.sizes || {}); Object.assign(st.alphas, o.alphas || {}); } catch (x) {}
        const keep = () => { try { localStorage.setItem('zn_opts', JSON.stringify({ c1: st.c1, c2: st.c2, mode: st.mode, font: st.font, fsize: st.fsize, bold: st.bold, tol: st.tol, sizes: st.sizes, alphas: st.alphas })); } catch (x) {} };
        const doc = { w: 1600, h: 1000, key: null, name: 'Unbenannt.png', folder: '', dirty: false, bg: 'white' };
        body.innerHTML = `<div class="oa oa-zn" style="--m:#fb7185;--mr:251,113,133" tabindex="-1"><div class="oa-h zn-h"><span class="oa-ico"><i class="fa-solid fa-paintbrush"></i></span><div class="zn-tt"><h2>Zeichnen</h2><small class="zn-name">Unbenannt.png</small></div>
                <button type="button" class="btn zn-mb" data-m="file"><i class="fa-solid fa-file"></i>Datei<i class="fa-solid fa-chevron-down zn-cd"></i></button><button type="button" class="btn zn-mb" data-m="image"><i class="fa-solid fa-image"></i>Bild<i class="fa-solid fa-chevron-down zn-cd"></i></button>
                <span class="oa-sp"></span><button type="button" class="mx-ib" data-a="undo" title="Rückgängig (Strg+Z)" aria-label="Rückgängig"><i class="fa-solid fa-rotate-left"></i></button><button type="button" class="mx-ib" data-a="redo" title="Wiederholen (Strg+Y)" aria-label="Wiederholen"><i class="fa-solid fa-rotate-right"></i></button>
                <button type="button" class="btn pri" data-a="save"><i class="fa-solid fa-floppy-disk"></i>Speichern</button></div>
            <div class="zn-opts"></div>
            <div class="zn-main"><div class="zn-tools" role="toolbar" aria-label="Werkzeuge">${TOOLS.map(t => t ? `<button type="button" data-t="${t[0]}" title="${t[1]} (${t[3]})" aria-label="${t[1]}"><i class="fa-solid ${t[2]}"></i></button>` : '<span></span>').join('')}</div>
                <div class="zn-stage"><div class="zn-pad"><div class="zn-paper"><canvas class="zn-cv"></canvas><canvas class="zn-ov"></canvas></div></div><div class="zn-drop" hidden><i class="fa-solid fa-image"></i>Bild hier ablegen</div></div></div>
            <div class="zn-status"><span class="zn-pos">–</span><span class="zn-size"></span><span class="zn-hint"></span><span class="oa-sp"></span><button type="button" data-z="-" title="Verkleinern (Strg −)" aria-label="Verkleinern"><i class="fa-solid fa-minus"></i></button><button type="button" class="zn-zv" data-z="fit" title="Einpassen / 100 %">100 %</button><button type="button" data-z="+" title="Vergrößern (Strg +)" aria-label="Vergrößern"><i class="fa-solid fa-plus"></i></button></div>
            <input type="file" accept="image/*" class="zn-file" hidden></div>`;
        const $ = s => body.querySelector(s), root = $('.oa'), stage = $('.zn-stage'), paper = $('.zn-paper'), cv = $('.zn-cv'), ov = $('.zn-ov'), optsEl = $('.zn-opts');
        const g = cv.getContext('2d', { willReadFrequently: true }), go = ov.getContext('2d');
        const tmp = document.createElement('canvas'), gt = tmp.getContext('2d'), base = document.createElement('canvas'), gb = base.getContext('2d');
        let hist = [], redo = [], sel = null, float = null, sdrag = null, cur = null, pan = null, textBox = null, space = false, raf = 0, clip = null, lastPt = null;

        // ---------- Leinwand ----------
        function setSize(w, h) { [cv, ov, tmp, base].forEach(c => { c.width = w; c.height = h; }); doc.w = w; doc.h = h; layout(); }
        function paintBg() { if (doc.bg === 'white') { g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, doc.w, doc.h); g.restore(); } }
        function clearArea(r) { g.save(); g.clearRect(r.x, r.y, r.w, r.h); if (doc.bg === 'white') { g.fillStyle = '#ffffff'; g.fillRect(r.x, r.y, r.w, r.h); } g.restore(); }
        function layout() {
            paper.style.width = doc.w * st.z + 'px'; paper.style.height = doc.h * st.z + 'px'; paper.classList.toggle('px', st.z >= 2);
            $('.zn-zv').textContent = Math.round(st.z * 100) + ' %'; $('.zn-size').textContent = `${doc.w} × ${doc.h} px`;
            if (textBox) placeText();
        }
        function setZoom(z, cx, cy) {
            z = clamp(z, .05, 16); const r = stage.getBoundingClientRect(), px = cx == null ? r.left + r.width / 2 : cx, py = cy == null ? r.top + r.height / 2 : cy;
            const pr = paper.getBoundingClientRect(), dx = (px - pr.left) / st.z, dy = (py - pr.top) / st.z;
            st.z = z; layout();
            const pr2 = paper.getBoundingClientRect(); stage.scrollLeft += pr2.left + dx * z - px; stage.scrollTop += pr2.top + dy * z - py;
        }
        function fit() { const r = stage.getBoundingClientRect(); if (!r.width) return; st.z = clamp(Math.min((r.width - 48) / doc.w, (r.height - 48) / doc.h, 1), .05, 1); layout(); }
        const title = () => { $('.zn-name').innerHTML = `${esc(doc.name)}${doc.dirty ? ' <i class="zn-dot" title="Nicht gespeichert"></i>' : ''}${doc.key ? '' : ' <span class="oa-mut">· noch nicht gespeichert</span>'}`; };
        const dirty = () => { if (!doc.dirty) { doc.dirty = true; title(); } };
        const btns = () => { $('[data-a="undo"]').disabled = !hist.length; $('[data-a="redo"]').disabled = !redo.length; };

        // ---------- Rückgängig ----------
        const snap = () => ({ d: g.getImageData(0, 0, doc.w, doc.h), w: doc.w, h: doc.h, bg: doc.bg });
        function push() { hist.push(snap()); redo = []; let b = hist.reduce((s, x) => s + x.d.data.length, 0); while (hist.length > 1 && (b > HIST_BYTES || hist.length > 60)) b -= hist.shift().d.data.length; btns(); }
        function restore(s) { if (s.w !== doc.w || s.h !== doc.h) setSize(s.w, s.h); g.putImageData(s.d, 0, 0); doc.bg = s.bg; }
        function undo() { if (textBox) return cancelText(); if (float) float = null; if (!hist.length) return; redo.push(snap()); restore(hist.pop()); sel = null; drawOv(); dirty(); btns(); opts(); }
        function redoIt() { if (!redo.length) return; commitFloat(); hist.push(snap()); restore(redo.pop()); sel = null; drawOv(); dirty(); btns(); opts(); }

        // ---------- Werkzeug-Leiste und Optionen ----------
        const sizeOf = () => st.sizes[st.tool] || 4, alphaOf = t => (st.alphas[t || st.tool] ?? 100) / 100;
        const slider = (k, label, min, max, v, unit) => `<label class="zn-sl" title="${label}"><span>${label}</span><input type="range" min="${min}" max="${max}" value="${v}" data-o="${k}"><b>${v}${unit || ''}</b></label>`;
        function opts() {
            const t = st.tool, hasSel = !!sel;
            const colors = `<div class="zn-cols"><label class="zn-sw" title="Hauptfarbe – Linksklick malt damit"><input type="color" data-c="c1" value="${st.c1}"><i style="background:${st.c1}"></i></label>
                <label class="zn-sw s2" title="Zweitfarbe – Rechtsklick malt damit, Füllung bei „Beides“"><input type="color" data-c="c2" value="${st.c2}"><i style="background:${st.c2}"></i></label>
                <button type="button" class="zn-swap" data-a="swap" title="Farben tauschen (X)" aria-label="Farben tauschen"><i class="fa-solid fa-right-left"></i></button>
                <div class="zn-pal">${PAL.map(c => `<button type="button" data-pal="${c}" style="background:${c}" title="${c} – Linksklick Hauptfarbe, Rechtsklick Zweitfarbe" aria-label="Farbe ${c}"></button>`).join('')}</div></div>`;
            let x = '';
            if (FREE.includes(t) || SHAPE.includes(t)) x += slider('size', 'Größe', 1, 120, sizeOf(), ' px') + (t !== 'pencil' ? slider('alpha', 'Deckkraft', 5, 100, Math.round(alphaOf() * 100), ' %') : '');
            if (t === 'rect' || t === 'ellipse') x += `<div class="oa-tabs zn-mode">${[['stroke', 'Kontur'], ['fill', 'Fläche'], ['both', 'Beides']].map(([k, n]) => `<button type="button" data-mode="${k}" class="${st.mode === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
            if (t === 'text') x += `<select class="oa-in zn-font" data-o="font" aria-label="Schrift">${Object.entries(FONTS).map(([k, f]) => `<option value="${k}"${st.font === k ? ' selected' : ''}>${f[0]}</option>`).join('')}</select>${slider('fsize', 'Größe', 8, 200, st.fsize, ' px')}<button type="button" class="zn-tg${st.bold ? ' on' : ''}" data-a="bold" title="Fett" aria-label="Fett"><i class="fa-solid fa-bold"></i></button>`;
            if (t === 'fill') x += slider('tol', 'Toleranz', 0, 100, st.tol, '');
            if (t === 'select') x += `<div class="zn-acts"><button type="button" class="btn" data-a="cut"${hasSel ? '' : ' disabled'}><i class="fa-solid fa-scissors"></i>Ausschneiden</button><button type="button" class="btn" data-a="copy"${hasSel ? '' : ' disabled'}><i class="fa-solid fa-copy"></i>Kopieren</button>
                <button type="button" class="btn" data-a="del"${hasSel ? '' : ' disabled'}><i class="fa-solid fa-trash-can"></i>Löschen</button><button type="button" class="btn" data-a="crop"${hasSel ? '' : ' disabled'}><i class="fa-solid fa-crop-simple"></i>Zuschneiden</button><button type="button" class="btn" data-a="all"><i class="fa-solid fa-expand"></i>Alles</button></div>`;
            const hint = { picker: 'Klick ins Bild übernimmt die Farbe (Rechtsklick: Zweitfarbe). Tipp: Alt + Klick geht mit jedem Werkzeug.', hand: 'Ziehen verschiebt die Ansicht. Tipp: Leertaste gedrückt halten geht mit jedem Werkzeug.', select: '', text: 'Ins Bild klicken und schreiben. Enter übernimmt, Umschalt + Enter = neue Zeile, Esc bricht ab.', fill: 'Füllt eine zusammenhängende Fläche mit der Hauptfarbe.' }[t] || (SHAPE.includes(t) ? 'Umschalt gedrückt halten: gerade Linien, Quadrat bzw. Kreis.' : '');
            optsEl.innerHTML = colors + `<div class="zn-ox">${x}</div>`;
            $('.zn-hint').textContent = hint;
            body.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t));
            stage.dataset.tool = t;
        }
        function setTool(t) { if (t === st.tool) return; if (textBox) commitText(); if (t !== 'select') { commitFloat(); sel = null; drawOv(); } st.tool = t; opts(); }

        // ---------- Koordinaten ----------
        const pt = ev => { const r = paper.getBoundingClientRect(); return { x: (ev.clientX - r.left) / st.z, y: (ev.clientY - r.top) / st.z, p: ev.pointerType === 'pen' ? (ev.pressure || .5) : 1 }; };
        const inDoc = p => p.x >= 0 && p.y >= 0 && p.x < doc.w && p.y < doc.h;
        const inRect = (p, r) => r && p.x >= r.x && p.y >= r.y && p.x <= r.x + r.w && p.y <= r.y + r.h;

        // ---------- Freihand ----------
        function renderStroke() {
            raf = 0; if (!cur) return; const c = cur, t = c.t, w = Math.max(1, st.sizes[t] || 4), pts = c.pts, pen = pts.some(q => q.p !== 1);
            gt.setTransform(1, 0, 0, 1, 0, 0); gt.clearRect(0, 0, doc.w, doc.h);
            gt.strokeStyle = gt.fillStyle = t === 'eraser' ? '#000' : c.color; gt.lineCap = gt.lineJoin = 'round';
            if (pts.length === 1) { gt.beginPath(); gt.arc(pts[0].x, pts[0].y, w * (pen ? .2 + .8 * pts[0].p : 1) / 2, 0, Math.PI * 2); gt.fill(); }
            else if (!pen) {
                gt.lineWidth = w; gt.beginPath(); gt.moveTo(pts[0].x, pts[0].y);
                if (t === 'pencil') pts.forEach(q => gt.lineTo(q.x, q.y));
                else { for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2; gt.quadraticCurveTo(pts[i].x, pts[i].y, mx, my); } gt.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y); }
                gt.stroke();
            } else for (let i = 1; i < pts.length; i++) { gt.lineWidth = Math.max(1, w * (.2 + .8 * pts[i].p)); gt.beginPath(); gt.moveTo(pts[i - 1].x, pts[i - 1].y); gt.lineTo(pts[i].x, pts[i].y); gt.stroke(); }
            g.save(); g.globalCompositeOperation = 'copy'; g.drawImage(base, 0, 0); g.restore();
            g.save(); g.globalAlpha = t === 'pencil' ? 1 : alphaOf(t); g.globalCompositeOperation = t === 'eraser' ? 'destination-out' : t === 'marker' ? 'multiply' : 'source-over'; g.drawImage(tmp, 0, 0); g.restore();
        }
        // ---------- Formen ----------
        function shapeEnd(a, b, t, shift) {
            let x2 = b.x, y2 = b.y; const dx = b.x - a.x, dy = b.y - a.y;
            if (shift) { if (t === 'line' || t === 'arrow') { const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), len = Math.hypot(dx, dy); x2 = a.x + Math.cos(ang) * len; y2 = a.y + Math.sin(ang) * len; }
                else { const d = Math.max(Math.abs(dx), Math.abs(dy)); x2 = a.x + Math.sign(dx || 1) * d; y2 = a.y + Math.sign(dy || 1) * d; } }
            return { x: x2, y: y2 };
        }
        function drawShape(ctx, a, b0, t, shift, color, color2) {
            const b = shapeEnd(a, b0, t, shift), w = Math.max(1, st.sizes[t] || 4);
            ctx.save(); ctx.globalAlpha = alphaOf(t); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            if (t === 'line') { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
            else if (t === 'arrow') {
                const ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y), hl = Math.min(len, Math.max(12, w * 3.2)), hw = hl * .62;
                const bx = b.x - Math.cos(ang) * hl * .8, by = b.y - Math.sin(ang) * hl * .8;
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(bx, by); ctx.stroke();
                ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(b.x, b.y);
                ctx.lineTo(b.x - Math.cos(ang) * hl + Math.sin(ang) * hw, b.y - Math.sin(ang) * hl - Math.cos(ang) * hw);
                ctx.lineTo(b.x - Math.cos(ang) * hl - Math.sin(ang) * hw, b.y - Math.sin(ang) * hl + Math.cos(ang) * hw); ctx.closePath(); ctx.fill();
            } else {
                const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), rw = Math.abs(b.x - a.x), rh = Math.abs(b.y - a.y);
                ctx.beginPath(); if (t === 'rect') ctx.rect(x, y, rw, rh); else ctx.ellipse(x + rw / 2, y + rh / 2, rw / 2, rh / 2, 0, 0, Math.PI * 2);
                if (st.mode !== 'stroke') { ctx.fillStyle = st.mode === 'both' ? color2 : color; ctx.fill(); }
                if (st.mode !== 'fill') ctx.stroke();
            }
            ctx.restore();
        }
        // ---------- Füllen und Farbe aufnehmen ----------
        function flood(x, y, hex) {
            const W = doc.w, H = doc.h; if (x < 0 || y < 0 || x >= W || y >= H) return false;
            const img = g.getImageData(0, 0, W, H), d = new Uint32Array(img.data.buffer), [r, gg, b] = rgb(hex), fill = ((255 << 24) | (b << 16) | (gg << 8) | r) >>> 0;
            const t0 = d[y * W + x], T = Math.round(st.tol * 2.55); if (t0 === fill) return false;
            const tr = t0 & 255, tg = (t0 >>> 8) & 255, tb = (t0 >>> 16) & 255, ta = t0 >>> 24;
            const ok = v => Math.abs((v & 255) - tr) <= T && Math.abs(((v >>> 8) & 255) - tg) <= T && Math.abs(((v >>> 16) & 255) - tb) <= T && Math.abs((v >>> 24) - ta) <= T;
            const seen = new Uint8Array(W * H), stack = [x, y];
            while (stack.length) {
                const yy = stack.pop(); let xx = stack.pop(), i = yy * W + xx;
                while (xx >= 0 && !seen[i] && ok(d[i])) { xx--; i--; } xx++; i++;
                let up = false, dn = false;
                while (xx < W && !seen[i] && ok(d[i])) {
                    d[i] = fill; seen[i] = 1;
                    if (yy > 0) { const j = i - W; if (!seen[j] && ok(d[j])) { if (!up) { stack.push(xx, yy - 1); up = true; } } else up = false; }
                    if (yy < H - 1) { const j = i + W; if (!seen[j] && ok(d[j])) { if (!dn) { stack.push(xx, yy + 1); dn = true; } } else dn = false; }
                    xx++; i++;
                }
            }
            g.putImageData(img, 0, 0); return true;
        }
        function pick(p, second) {
            if (!inDoc(p)) return; const d = g.getImageData(p.x | 0, p.y | 0, 1, 1).data; if (!d[3]) return toast(root, 'Hier ist das Bild durchsichtig.', true);
            st[second ? 'c2' : 'c1'] = '#' + hex2(d[0]) + hex2(d[1]) + hex2(d[2]); keep(); opts();
        }
        // ---------- Text ----------
        const fontCss = z => `${st.bold ? '700 ' : ''}${st.fsize * z}px ${FONTS[st.font][1]}`;
        function openText(p) {
            commitFloat(); sel = null; drawOv();
            const ta = document.createElement('textarea'); ta.className = 'zn-text'; ta.spellcheck = false; ta.setAttribute('aria-label', 'Text');
            paper.appendChild(ta); textBox = { ta, x: p.x, y: p.y }; placeText(); setTimeout(() => ta.focus(), 0);
            ta.addEventListener('input', placeText);
            ta.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Escape') { ev.preventDefault(); cancelText(); } else if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); commitText(); } });
            ta.addEventListener('blur', ev => { if (ev.relatedTarget && optsEl.contains(ev.relatedTarget)) return; setTimeout(() => { if (textBox && textBox.ta === ta && document.activeElement !== ta) commitText(); }, 120); });
        }
        function placeText() {
            const { ta, x, y } = textBox; Object.assign(ta.style, { left: x * st.z + 'px', top: y * st.z + 'px', font: fontCss(st.z), color: st.c1, lineHeight: '1.25' });
            ta.style.width = '10px'; ta.style.height = '10px'; ta.style.width = Math.max(40, ta.scrollWidth + 8) + 'px'; ta.style.height = ta.scrollHeight + 'px';
        }
        function cancelText() { if (!textBox) return; textBox.ta.remove(); textBox = null; root.focus(); }
        function commitText() {
            if (!textBox) return; const { ta, x, y } = textBox, v = ta.value.replace(/\s+$/, ''); textBox = null; ta.remove(); root.focus({ preventScroll: true });
            if (!v) return; push();
            g.save(); g.globalAlpha = alphaOf('text'); g.fillStyle = st.c1; g.font = fontCss(1); g.textBaseline = 'top';
            v.split('\n').forEach((l, i) => g.fillText(l, x, y + i * st.fsize * 1.25 + st.fsize * .08)); g.restore(); dirty();
        }
        // ---------- Auswahl ----------
        function drawOv() {
            go.setTransform(1, 0, 0, 1, 0, 0); go.clearRect(0, 0, doc.w, doc.h);
            if (float) go.drawImage(float.c, float.x, float.y);
            if (sel) { const k = 1 / st.z; go.save(); go.lineWidth = k; go.setLineDash([5 * k, 4 * k]); go.strokeStyle = '#ffffff'; go.strokeRect(sel.x + k / 2, sel.y + k / 2, sel.w - k, sel.h - k); go.strokeStyle = '#111827'; go.lineDashOffset = 4.5 * k; go.strokeRect(sel.x + k / 2, sel.y + k / 2, sel.w - k, sel.h - k); go.restore(); }
        }
        function lift() {
            push(); const c = document.createElement('canvas'); c.width = sel.w; c.height = sel.h; c.getContext('2d').drawImage(cv, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h);
            clearArea(sel); float = { c, x: sel.x, y: sel.y }; dirty();
        }
        function commitFloat() { if (!float) return; g.drawImage(float.c, float.x, float.y); float = null; dirty(); drawOv(); }
        const selCanvas = () => { if (float) return float.c; const c = document.createElement('canvas'); c.width = sel.w; c.height = sel.h; c.getContext('2d').drawImage(cv, sel.x, sel.y, sel.w, sel.h, 0, 0, sel.w, sel.h); return c; };
        async function copySel(cut) {
            if (!sel) return; clip = selCanvas();
            try { const blob = await new Promise(r => clip.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); } catch (x) { /* dann nur intern */ }
            if (cut) delSel(); toast(root, cut ? 'Ausgeschnitten' : 'Kopiert');
        }
        function delSel() { if (!sel) return; if (float) float = null; else { push(); clearArea(sel); } sel = null; drawOv(); dirty(); opts(); }
        function crop() { if (!sel) return; commitFloat(); push(); const c = selCanvas(), r = { ...sel }; setSize(r.w, r.h); g.clearRect(0, 0, r.w, r.h); g.drawImage(c, 0, 0); sel = null; drawOv(); dirty(); fit(); opts(); }
        function selectAll() { setTool('select'); commitFloat(); sel = { x: 0, y: 0, w: doc.w, h: doc.h }; drawOv(); opts(); }
        function pasteCanvas(src) {
            commitText(); commitFloat(); push();
            const c = document.createElement('canvas'), k = Math.min(1, MAXPX / Math.max(src.width, src.height)); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
            const r = stage.getBoundingClientRect(), pr = paper.getBoundingClientRect(), vx = Math.max(0, (r.left - pr.left) / st.z + 16), vy = Math.max(0, (r.top - pr.top) / st.z + 16);
            const x = Math.round(Math.min(vx, Math.max(0, doc.w - c.width))), y = Math.round(Math.min(vy, Math.max(0, doc.h - c.height)));
            float = { c, x, y }; sel = { x, y, w: c.width, h: c.height }; st.tool = 'select'; opts(); drawOv(); dirty();
            if (c.width > doc.w || c.height > doc.h) toast(root, 'Das eingefügte Bild ist größer als die Leinwand – „Bild → Leinwand an Auswahl anpassen“ oder Zuschneiden hilft.');
        }

        // ---------- Zeiger ----------
        stage.addEventListener('contextmenu', ev => ev.preventDefault());
        stage.addEventListener('pointerdown', ev => {
            if (ev.target.closest('.zn-text')) return;
            root.focus({ preventScroll: true });
            if (ev.button === 1 || space || st.tool === 'hand') { ev.preventDefault(); pan = { x: ev.clientX, y: ev.clientY, sl: stage.scrollLeft, st: stage.scrollTop }; stage.setPointerCapture(ev.pointerId); stage.classList.add('panning'); return; }
            if (ev.button !== 0 && ev.button !== 2) return;
            if (textBox) { commitText(); if (st.tool === 'text') return; }
            const p = pt(ev), t = st.tool, second = ev.button === 2, color = second ? st.c2 : st.c1;
            ev.preventDefault(); stage.setPointerCapture(ev.pointerId);
            if (t === 'picker' || (ev.altKey && t !== 'select' && t !== 'eraser')) return pick(p, second);
            if (t === 'fill') { commitFloat(); sel = null; drawOv(); if (!inDoc(p)) return; push(); if (flood(p.x | 0, p.y | 0, color)) dirty(); else { hist.pop(); btns(); } return; }
            if (t === 'text') { if (inDoc(p)) openText(p); return; }
            if (t === 'select') {
                if (sel && inRect(p, sel)) { if (!float) lift(); sdrag = { mode: 'move', dx: p.x - float.x, dy: p.y - float.y }; return; }
                commitFloat(); sel = null; sdrag = { mode: 'new', x0: clamp(p.x, 0, doc.w), y0: clamp(p.y, 0, doc.h) }; drawOv(); return;
            }
            commitFloat(); if (sel) { sel = null; drawOv(); }
            push(); gb.clearRect(0, 0, doc.w, doc.h); gb.drawImage(cv, 0, 0);
            cur = { t, color, color2: second ? st.c1 : st.c2, pts: [p], start: p, shift: ev.shiftKey };
            if (FREE.includes(t)) renderStroke(); else { go.clearRect(0, 0, doc.w, doc.h); }
        });
        stage.addEventListener('pointermove', ev => {
            const p = pt(ev); lastPt = p;
            $('.zn-pos').textContent = inDoc(p) ? `${p.x | 0}, ${p.y | 0}` : '–';
            if (pan) { stage.scrollLeft = pan.sl - (ev.clientX - pan.x); stage.scrollTop = pan.st - (ev.clientY - pan.y); return; }
            if (sdrag) {
                if (sdrag.mode === 'new') { const x1 = clamp(p.x, 0, doc.w), y1 = clamp(p.y, 0, doc.h); sel = { x: Math.round(Math.min(sdrag.x0, x1)), y: Math.round(Math.min(sdrag.y0, y1)), w: Math.round(Math.abs(x1 - sdrag.x0)), h: Math.round(Math.abs(y1 - sdrag.y0)) }; }
                else { float.x = Math.round(p.x - sdrag.dx); float.y = Math.round(p.y - sdrag.dy); sel.x = float.x; sel.y = float.y; }
                drawOv(); return;
            }
            if (!cur) { stage.classList.toggle('in-sel', st.tool === 'select' && !!sel && inRect(p, sel)); return; }
            if (FREE.includes(cur.t)) { const evs = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev]; (evs.length ? evs : [ev]).forEach(e => cur.pts.push(pt(e))); if (!raf) raf = requestAnimationFrame(renderStroke); }
            else { cur.shift = ev.shiftKey; cur.end = p; go.clearRect(0, 0, doc.w, doc.h); drawShape(go, cur.start, p, cur.t, cur.shift, cur.color, cur.color2); }
        });
        const up = ev => {
            if (pan) { pan = null; stage.classList.remove('panning'); return; }
            if (sdrag) { if (sdrag.mode === 'new' && sel && (sel.w < 2 || sel.h < 2)) sel = null; sdrag = null; drawOv(); opts(); return; }
            if (!cur) return; const c = cur; cur = null;
            if (FREE.includes(c.t)) { if (raf) cancelAnimationFrame(raf); cur = c; renderStroke(); cur = null; }
            else { go.clearRect(0, 0, doc.w, doc.h); const e = c.end || c.start; if (Math.hypot(e.x - c.start.x, e.y - c.start.y) < 1) { hist.pop(); btns(); return; } drawShape(g, c.start, e, c.t, c.shift, c.color, c.color2); }
            dirty();
        };
        stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
        stage.addEventListener('pointerleave', () => { $('.zn-pos').textContent = '–'; });
        stage.addEventListener('wheel', ev => { if (!ev.ctrlKey && !ev.metaKey) return; ev.preventDefault(); setZoom(st.z * (ev.deltaY < 0 ? 1.15 : 1 / 1.15), ev.clientX, ev.clientY); }, { passive: false });

        // ---------- Bild-Operationen ----------
        function transform(kind) {
            commitText(); commitFloat(); sel = null; push();
            const c = document.createElement('canvas'), w = doc.w, h = doc.h, rot = kind === 'left' || kind === 'right'; c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0);
            if (rot) setSize(h, w); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, doc.w, doc.h);
            if (kind === 'right') { g.translate(h, 0); g.rotate(Math.PI / 2); } else if (kind === 'left') { g.translate(0, w); g.rotate(-Math.PI / 2); }
            else if (kind === 'flipH') { g.translate(w, 0); g.scale(-1, 1); } else if (kind === 'flipV') { g.translate(0, h); g.scale(1, -1); }
            g.drawImage(c, 0, 0); g.restore(); drawOv(); dirty(); if (rot) fit(); opts();
        }
        function resizeDlg(canvasMode) {
            commitText(); commitFloat();
            const m = modal(root, `<h3><i class="fa-solid fa-${canvasMode ? 'expand' : 'up-right-and-down-left-from-center'}"></i>${canvasMode ? 'Leinwand ändern' : 'Bildgröße ändern'}</h3><form class="oa-form">
                <label class="oa-f">Breite (px)<input class="oa-in" name="w" type="number" min="1" max="${MAXPX}" value="${doc.w}" required></label><label class="oa-f">Höhe (px)<input class="oa-in" name="h" type="number" min="1" max="${MAXPX}" value="${doc.h}" required></label>
                ${canvasMode ? `<label class="oa-f w">Bild ausrichten<select class="oa-in" name="an"><option value="c">Mitte</option><option value="tl">Oben links</option><option value="t">Oben Mitte</option></select></label>` : '<label class="oa-f w zn-ck"><input type="checkbox" name="lk" checked> Seitenverhältnis beibehalten</label>'}
                <p class="oa-note w">${canvasMode ? 'Der Inhalt bleibt gleich groß; neue Flächen werden ' + (doc.bg === 'white' ? 'weiß.' : 'durchsichtig.') : 'Der Inhalt wird gestreckt oder gestaucht.'}</p>
                <div class="oa-acts w"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-check"></i>Übernehmen</button></div></form>`, { w: 420 });
            const f = m.box.querySelector('form'), ratio = doc.w / doc.h;
            if (!canvasMode) { f.w.addEventListener('input', () => { if (f.lk.checked) f.h.value = Math.max(1, Math.round(f.w.value / ratio)); }); f.h.addEventListener('input', () => { if (f.lk.checked) f.w.value = Math.max(1, Math.round(f.h.value * ratio)); }); }
            f.addEventListener('submit', ev => {
                ev.preventDefault(); const w = clamp(parseInt(f.w.value, 10) || doc.w, 1, MAXPX), h = clamp(parseInt(f.h.value, 10) || doc.h, 1, MAXPX); m.close(); if (w === doc.w && h === doc.h) return;
                sel = null; push(); const c = document.createElement('canvas'), ow = doc.w, oh = doc.h; c.width = ow; c.height = oh; c.getContext('2d').drawImage(cv, 0, 0);
                setSize(w, h); g.clearRect(0, 0, w, h); if (doc.bg === 'white') { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); }
                if (canvasMode) { const an = f.an.value, x = an === 'tl' ? 0 : Math.round((w - ow) / 2), y = an === 'c' ? Math.round((h - oh) / 2) : 0; g.drawImage(c, x, y); }
                else { g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, h); }
                drawOv(); dirty(); fit(); opts();
            });
        }
        // ---------- Neu, Öffnen, Speichern ----------
        const sure = async () => !doc.dirty || await uiConfirm(`„${doc.name}“ hat ungespeicherte Änderungen. Trotzdem verwerfen?`, { danger: true, ok: 'Verwerfen', title: 'Zeichnen' });
        function reset() { hist = []; redo = []; sel = null; float = null; if (textBox) cancelText(); btns(); }
        async function newDlg() {
            if (!(await sure())) return;
            const m = modal(root, `<h3><i class="fa-solid fa-file-circle-plus"></i>Neues Bild</h3><form class="oa-form">
                <label class="oa-f w">Größe<select class="oa-in" name="pre">${SIZES.map((s, i) => `<option value="${i}"${s[1] === doc.w && s[2] === doc.h ? ' selected' : ''}>${s[0]}</option>`).join('')}<option value="x">Eigene Größe</option></select></label>
                <label class="oa-f">Breite (px)<input class="oa-in" name="w" type="number" min="1" max="${MAXPX}" value="1600"></label><label class="oa-f">Höhe (px)<input class="oa-in" name="h" type="number" min="1" max="${MAXPX}" value="1000"></label>
                <label class="oa-f w">Hintergrund<select class="oa-in" name="bg"><option value="white">Weiß</option><option value="transparent">Durchsichtig</option></select></label>
                <div class="oa-acts w"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-check"></i>Anlegen</button></div></form>`, { w: 440 });
            const f = m.box.querySelector('form'), sync = () => { const s = SIZES[+f.pre.value]; if (s) { f.w.value = s[1]; f.h.value = s[2]; } f.w.disabled = f.h.disabled = f.pre.value !== 'x'; };
            f.pre.addEventListener('change', sync); if (!SIZES.some(s => s[1] === doc.w && s[2] === doc.h)) f.pre.value = '1'; sync();
            f.addEventListener('submit', ev => { ev.preventDefault(); const w = clamp(parseInt(f.w.value, 10) || 1600, 1, MAXPX), h = clamp(parseInt(f.h.value, 10) || 1000, 1, MAXPX); m.close();
                reset(); doc.bg = f.bg.value; setSize(w, h); g.clearRect(0, 0, w, h); paintBg(); drawOv(); Object.assign(doc, { key: null, name: 'Unbenannt.png', folder: '', dirty: false }); title(); fit(); opts(); });
        }
        async function loadBlob(blob, name, key, folder) {
            let bmp; try { bmp = await createImageBitmap(blob); } catch (x) { return toast(root, 'Dieses Bild kann der Browser nicht öffnen.', true); }
            let w = bmp.width, h = bmp.height; const k = Math.min(1, MAXPX / Math.max(w, h)); if (k < 1) { w = Math.round(w * k); h = Math.round(h * k); }
            reset(); setSize(w, h); g.clearRect(0, 0, w, h);
            doc.bg = /png|webp|gif/i.test(blob.type || '') || /\.(png|webp|gif)$/i.test(name || '') ? 'transparent' : 'white'; paintBg(); g.drawImage(bmp, 0, 0, w, h); drawOv();
            const nm = (name || 'Bild.png').replace(/\.(gif|bmp)$/i, '.png');
            Object.assign(doc, { key: key && /\.(png|jpe?g|webp)$/i.test(name || '') ? key : null, name: nm, folder: folder || '', dirty: false }); title(); fit(); opts();
            if (k < 1) toast(root, `Das Bild war sehr groß und wurde auf ${w} × ${h} Pixel verkleinert.`);
        }
        async function openKey(key) {
            try { const it = window.JMOS_FILES && JMOS_FILES.item(key); const r = await JMOS_FILES.blobOf(key); await loadBlob(r.blob, r.name, it && it.own && it.src === 'up' ? key : null, it ? it.folder : ''); }
            catch (x) { toast(root, 'Öffnen fehlgeschlagen: ' + x.message, true); }
        }
        async function openDlg() {
            if (!window.JMOS_FILES) return toast(root, 'Der Explorer ist nicht verfügbar.', true);
            const list = JMOS_FILES.all().filter(it => isImg(it.name)).sort((a, b) => (b.date || 0) - (a.date || 0));
            const m = modal(root, `<h3><i class="fa-solid fa-folder-open"></i>Bild aus dem Explorer öffnen</h3>${list.length ? `<input class="oa-in zn-q" type="search" placeholder="Suchen …" aria-label="Bilder durchsuchen" style="width:100%;margin-bottom:10px"><div class="zn-pick">${list.map(it => `<button type="button" data-k="${esc(it.key)}" title="${esc(it.name)}">${it.thumb ? `<img src="${esc(it.thumb)}" alt="">` : '<i class="fa-solid fa-image"></i>'}<span>${esc(it.name)}</span></button>`).join('')}</div>` : '<p class="oa-empty"><i class="fa-solid fa-image"></i>Im Explorer liegen noch keine Bilder.</p>'}
                <div class="oa-acts"><button type="button" class="btn" data-pc><i class="fa-solid fa-laptop"></i>Vom PC öffnen …</button><button type="button" class="btn" data-close>Abbrechen</button></div>`, { w: 640 });
            const q = m.box.querySelector('.zn-q'); if (q) q.addEventListener('input', () => { const v = q.value.toLowerCase(); m.box.querySelectorAll('[data-k]').forEach(b => { b.hidden = !b.title.toLowerCase().includes(v); }); });
            m.box.addEventListener('click', async ev => { const b = ev.target.closest('[data-k]'); if (b) { if (!(await sure())) return; m.close(); openKey(b.dataset.k); } if (ev.target.closest('[data-pc]')) { m.close(); pcOpen(); } });
        }
        async function pcOpen() { if (!(await sure())) return; const f = $('.zn-file'); f.value = ''; f.click(); }
        $('.zn-file').addEventListener('change', ev => { const f = ev.target.files[0]; if (f) loadBlob(f, f.name, null, ''); });
        async function encode(ext) {
            const type = MIME[ext] || 'image/png'; let c = cv;
            if (type === 'image/jpeg' && doc.bg !== 'white') { c = document.createElement('canvas'); c.width = doc.w; c.height = doc.h; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(cv, 0, 0); }
            const blob = await new Promise(r => c.toBlob(r, type, .92)); if (!blob) throw new Error('Das Bild konnte nicht erzeugt werden.'); return blob;
        }
        const tooBig = b => b.size > MAXFILE ? `Das Bild ist ${(b.size / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 })} MB groß – im Explorer sind höchstens 3 MB möglich. Tipp: als JPG speichern oder unter „Bild“ verkleinern.` : '';
        async function save(as) {
            if (textBox) commitText(); commitFloat(); drawOv();
            if (!canDocs()) { await download(extOf(doc.name)); return toast(root, 'Ohne Zugriff auf „Dokumente“ wird das Bild heruntergeladen.'); }
            const it = doc.key && JMOS_FILES.item(doc.key);
            if (as || !it || !it.own) return saveAs();
            const b = $('[data-a="save"]'); b.disabled = true;
            try { const blob = await encode(extOf(doc.name)), big = tooBig(blob); if (big) throw new Error(big); await JMOS_FILES.saveText(doc.key, new Uint8Array(await blob.arrayBuffer())); doc.dirty = false; title(); toast(root, 'Gespeichert'); if (window.JMOS_SOUND) JMOS_SOUND.play('done'); }
            catch (x) { toast(root, x.message || String(x), true); }
            b.disabled = false;
        }
        function saveAs() {
            const folders = (JMOS_FILES.folders() || []).filter(f => !f.desk), ext0 = extOf(doc.name);
            const m = modal(root, `<h3><i class="fa-solid fa-floppy-disk"></i>Speichern unter</h3><form class="oa-form">
                <label class="oa-f w">Name<input class="oa-in" name="n" value="${esc(doc.name.replace(/\.(png|jpe?g|webp)$/i, ''))}" maxlength="100" required autofocus></label>
                <label class="oa-f">Format<select class="oa-in" name="x"><option value="png"${ext0 === 'png' ? ' selected' : ''}>PNG – verlustfrei, mit Transparenz</option><option value="jpg"${ext0 === 'jpg' ? ' selected' : ''}>JPG – klein, für Fotos</option><option value="webp"${ext0 === 'webp' ? ' selected' : ''}>WebP – klein, mit Transparenz</option></select></label>
                <label class="oa-f">Ordner<select class="oa-in" name="f"><option value="">Eigene Dateien</option>${folders.map(f => `<option value="${esc(f.id)}"${f.id === doc.folder ? ' selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label>
                <p class="oa-note w zn-sz"></p>
                <div class="oa-acts w"><button type="button" class="btn" data-close>Abbrechen</button><button type="submit" class="btn pri"><i class="fa-solid fa-floppy-disk"></i>Speichern</button></div></form>`, { w: 460 });
            const f = m.box.querySelector('form'), info = async () => { try { const b = await encode(f.x.value); f.querySelector('.zn-sz').textContent = (tooBig(b) || `Dateigröße etwa ${(b.size / 1024 < 1024 ? Math.round(b.size / 1024) + ' KB' : (b.size / 1048576).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' MB')}.`); } catch (x) {} };
            f.x.addEventListener('change', info); info();
            f.addEventListener('submit', async ev => {
                ev.preventDefault(); const name = (f.n.value.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'Bild') + '.' + f.x.value, bt = f.querySelector('[type=submit]'); bt.disabled = true;
                try { const blob = await encode(f.x.value), big = tooBig(blob); if (big) throw new Error(big);
                    const key = await JMOS_FILES.createText(name, new Uint8Array(await blob.arrayBuffer()), f.f.value);
                    Object.assign(doc, { key, name, folder: f.f.value, dirty: false }); title(); m.close(); toast(root, `Gespeichert in „${f.f.value ? (folders.find(x => x.id === f.f.value) || {}).name || 'Ordner' : 'Eigene Dateien'}“`); if (window.JMOS_SOUND) JMOS_SOUND.play('done'); }
                catch (x) { toast(root, x.message || String(x), true); bt.disabled = false; }
            });
        }
        async function download(ext) {
            if (textBox) commitText(); commitFloat(); drawOv();
            const blob = await encode(ext), u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = doc.name.replace(/\.(png|jpe?g|webp)$/i, '') + '.' + ext; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000);
        }
        async function copyAll() { try { commitFloat(); const blob = await encode('png'); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast(root, 'Bild kopiert'); } catch (x) { toast(root, 'Kopieren ging nicht: ' + x.message, true); } }

        // ---------- Menüs, Knöpfe, Tastatur ----------
        function menu(kind, b) {
            const r = b.getBoundingClientRect();
            const items = kind === 'file' ? [['fa-file-circle-plus', 'Neu … (Strg+N)', newDlg], ['fa-folder-open', 'Aus dem Explorer öffnen … (Strg+O)', openDlg], ['fa-laptop', 'Vom PC öffnen …', pcOpen], null,
                ['fa-floppy-disk', 'Speichern (Strg+S)', () => save(false)], ['fa-file-export', 'Speichern unter … (Strg+Umschalt+S)', () => save(true)], null,
                ['fa-download', 'Als PNG herunterladen', () => download('png')], ['fa-download', 'Als JPG herunterladen', () => download('jpg')], ['fa-copy', 'Ganzes Bild kopieren', copyAll]]
                : [['fa-up-right-and-down-left-from-center', 'Bildgröße ändern …', () => resizeDlg(false)], ['fa-expand', 'Leinwand ändern …', () => resizeDlg(true)], null,
                    ['fa-rotate-left', '90° nach links drehen', () => transform('left')], ['fa-rotate-right', '90° nach rechts drehen', () => transform('right')], ['fa-left-right', 'Waagerecht spiegeln', () => transform('flipH')], ['fa-up-down', 'Senkrecht spiegeln', () => transform('flipV')], null,
                    ['fa-object-group', 'Alles auswählen (Strg+A)', selectAll], sel ? ['fa-crop-simple', 'Auf Auswahl zuschneiden', crop] : false, ['fa-broom', 'Bild leeren', () => { commitFloat(); push(); sel = null; g.clearRect(0, 0, doc.w, doc.h); paintBg(); drawOv(); dirty(); opts(); }],
                    ['fa-chess-board', doc.bg === 'white' ? 'Hintergrund: weiß (Radierer malt weiß)' : 'Hintergrund: durchsichtig', () => { doc.bg = doc.bg === 'white' ? 'transparent' : 'white'; toast(root, doc.bg === 'white' ? 'Gelöschte Flächen werden jetzt weiß.' : 'Gelöschte Flächen werden jetzt durchsichtig.'); }]];
            API.ctx(r.left, r.bottom + 4, items.filter(x => x !== false));
        }
        body.addEventListener('click', ev => {
            const t = ev.target;
            const tb = t.closest('[data-t]'); if (tb) return setTool(tb.dataset.t);
            const mb = t.closest('[data-m]'); if (mb) return menu(mb.dataset.m, mb);
            const pl = t.closest('[data-pal]'); if (pl) { st.c1 = pl.dataset.pal; keep(); opts(); if (textBox) placeText(); return; }
            const md = t.closest('[data-mode]'); if (md) { st.mode = md.dataset.mode; keep(); opts(); return; }
            const z = t.closest('[data-z]'); if (z) { const v = z.dataset.z; if (v === '+') setZoom(st.z * 1.25); else if (v === '-') setZoom(st.z / 1.25); else { const was = st.z; fit(); if (Math.abs(was - st.z) < .001 && st.z !== 1) setZoom(1); } return; }
            const a = t.closest('[data-a]'); if (!a || a.disabled) return;
            const k = a.dataset.a;
            if (k === 'undo') undo(); else if (k === 'redo') redoIt(); else if (k === 'save') save(false);
            else if (k === 'swap') { [st.c1, st.c2] = [st.c2, st.c1]; keep(); opts(); }
            else if (k === 'bold') { st.bold = !st.bold; keep(); opts(); if (textBox) { placeText(); textBox.ta.focus(); } }
            else if (k === 'cut') copySel(true); else if (k === 'copy') copySel(false); else if (k === 'del') delSel(); else if (k === 'crop') crop(); else if (k === 'all') selectAll();
        });
        optsEl.addEventListener('contextmenu', ev => { const pl = ev.target.closest('[data-pal]'); if (!pl) return; ev.preventDefault(); st.c2 = pl.dataset.pal; keep(); opts(); });
        optsEl.addEventListener('input', ev => {
            const c = ev.target.dataset.c; if (c) { st[c] = ev.target.value; ev.target.nextElementSibling.style.background = ev.target.value; keep(); if (textBox) placeText(); return; }
            const o = ev.target.dataset.o; if (!o) return; const v = o === 'font' ? ev.target.value : +ev.target.value;
            if (o === 'size') st.sizes[st.tool] = v; else if (o === 'alpha') st.alphas[st.tool] = v; else st[o] = v;
            const lb = ev.target.parentElement.querySelector('b'); if (lb) lb.textContent = v + (o === 'size' || o === 'fsize' ? ' px' : o === 'alpha' ? ' %' : '');
            keep(); if (textBox && (o === 'font' || o === 'fsize')) placeText();
        });
        optsEl.addEventListener('change', ev => { if (ev.target.dataset.c) opts(); if (textBox && ev.target.dataset.o) textBox.ta.focus(); });
        const onKey = ev => {
            if (!win.el.classList.contains('focus') || (ev.target.matches && ev.target.matches('input, textarea, select')) || (ev.target !== document.body && !win.el.contains(ev.target))) return;
            const k = ev.key.toLowerCase(), c = ev.ctrlKey || ev.metaKey;
            if (k === ' ' && !c) { if (!space) { space = true; stage.classList.add('space'); } ev.preventDefault(); return; }
            if (c && k === 'z') { ev.preventDefault(); return ev.shiftKey ? redoIt() : undo(); }
            if (c && k === 'y') { ev.preventDefault(); return redoIt(); }
            if (c && k === 's') { ev.preventDefault(); return save(ev.shiftKey); }
            if (c && k === 'o') { ev.preventDefault(); return openDlg(); }
            if (c && k === 'n') { ev.preventDefault(); return newDlg(); }
            if (c && k === 'a') { ev.preventDefault(); return selectAll(); }
            if (c && k === 'c' && sel) { ev.preventDefault(); return copySel(false); }
            if (c && k === 'x' && sel) { ev.preventDefault(); return copySel(true); }
            if (c && (k === '+' || k === '=')) { ev.preventDefault(); return setZoom(st.z * 1.25); }
            if (c && k === '-') { ev.preventDefault(); return setZoom(st.z / 1.25); }
            if (c && k === '0') { ev.preventDefault(); return fit(); }
            if (c && k === '1') { ev.preventDefault(); return setZoom(1); }
            if (c || ev.altKey) return;
            if ((k === 'delete' || k === 'backspace') && sel) { ev.preventDefault(); return delSel(); }
            if (k === 'escape') { if (float) commitFloat(); if (sel) { sel = null; drawOv(); opts(); } return; }
            if (k === 'enter' && float) { commitFloat(); sel = null; drawOv(); opts(); return; }
            if (k === 'x') { [st.c1, st.c2] = [st.c2, st.c1]; keep(); return opts(); }
            if (k === '[' || k === ']') { if (st.sizes[st.tool] !== undefined) { st.sizes[st.tool] = clamp(Math.round(st.sizes[st.tool] * (k === ']' ? 1.2 : 1 / 1.2)) + (k === ']' ? 1 : 0), 1, 120); keep(); opts(); } return; }
            if (KEYS[k]) { ev.preventDefault(); setTool(KEYS[k]); }
        };
        const onKeyUp = ev => { if (ev.key === ' ') { space = false; stage.classList.remove('space'); } };
        document.addEventListener('keydown', onKey); document.addEventListener('keyup', onKeyUp);
        // Einfügen (Strg+V): Bild aus der Zwischenablage, sonst das zuletzt kopierte
        const onPaste = ev => {
            if (!win.el.classList.contains('focus') || (ev.target && ev.target.matches && ev.target.matches('input, textarea'))) return;
            const it = [...((ev.clipboardData && ev.clipboardData.items) || [])].find(i => i.type.startsWith('image/'));
            if (it) { ev.preventDefault(); createImageBitmap(it.getAsFile()).then(pasteCanvas).catch(() => toast(root, 'Das Bild in der Zwischenablage ist nicht lesbar.', true)); }
            else if (clip) { ev.preventDefault(); pasteCanvas(clip); }
        };
        document.addEventListener('paste', onPaste);
        // Ziehen und Ablegen
        stage.addEventListener('dragover', ev => { if ([...(ev.dataTransfer.items || [])].some(i => i.kind === 'file')) { ev.preventDefault(); $('.zn-drop').hidden = false; } });
        stage.addEventListener('dragleave', ev => { if (!stage.contains(ev.relatedTarget)) $('.zn-drop').hidden = true; });
        stage.addEventListener('drop', async ev => { ev.preventDefault(); $('.zn-drop').hidden = true; const f = [...(ev.dataTransfer.files || [])].find(x => x.type.startsWith('image/')); if (!f) return;
            if (doc.dirty || hist.length) { createImageBitmap(f).then(pasteCanvas).catch(() => toast(root, 'Das Bild ist nicht lesbar.', true)); } else loadBlob(f, f.name, null, ''); });

        win.beforeClose = () => doc.dirty ? `„${doc.name}“ hat ungespeicherte Änderungen. Trotzdem schließen?` : '';
        win.onClose = () => { document.removeEventListener('paste', onPaste); document.removeEventListener('keydown', onKey); document.removeEventListener('keyup', onKeyUp); };
        win.onParams = p => { if (p && p.open) sure().then(ok => ok && openKey(p.open)); };

        // ---------- Start ----------
        setSize(doc.w, doc.h); paintBg(); opts(); btns(); title();
        requestAnimationFrame(() => fit());
        new ResizeObserver(() => { if (!doc.dirty && !hist.length && !P.open && !P.hand) fit(); }).observe(stage);
        if (P.open) openKey(P.open);
        else if (P.hand && window.JMOS_HAND && JMOS_HAND[P.hand]) { const h = JMOS_HAND[P.hand]; delete JMOS_HAND[P.hand]; loadBlob(h.blob, h.name || 'Bild.png', null, ''); setTimeout(() => { doc.dirty = true; title(); }, 50); }
        setTimeout(() => root.focus({ preventScroll: true }), 50);
    }
    JMOS_LAZY.register('zeichnen', { ui, init(api, user) { API = api; U = user; } });
})();
