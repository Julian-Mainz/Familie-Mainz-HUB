// Astro räumt auf – Teil 14 (T14-2): die Sternkarte im Orbi. Ein Hologramm vom Planeten zum Drehen und Zoomen, darauf Stationen, Felder, das eigene Schiff und die Route.
// Der Planet kommt aus derselben Landschaft wie draußen (BODEN in js/planet.js) und wird nur neu gerechnet, wenn sich der Blick ändert. Zeichen und Schrift liegen als zweite Leinwand darüber.
import * as THREE from '../three.module.min.js';
import { PLANET } from './daten/planet.js';
import { BODEN } from './planet.js';
import { wegKarte as strecke, KARTE, ortZu, blickSauber, kamera, aufsBild, schieben, bogen, kreis, wegText } from './daten/karte.js';

const M = PLANET.mitte, HELL = '#e8fffa', TUERKIS = '#2ee6c5', ORANGE = '#ffa22e', SCHRIFT = '"Bahnschrift", "DIN Alternate", "Barlow Condensed", "Segoe UI", system-ui, sans-serif', RINGE = [1000, 2000, 5000, 10000, 20000, 40000];

const KUGEL = `uniform sampler2D tB; uniform vec3 uP, uR, uU, uF; uniform vec2 uT; varying vec2 vB;
${BODEN}
float linie(float x, float breit){ float f = abs(fract(x - .5) - .5), w = fwidth(x); return (1. - smoothstep(breit * .5, breit * .5 + 1., f / max(w, 1e-6))) * (1. - smoothstep(.12, .4, w)); }
void main(){
  const float R = ${(PLANET.r / 1000).toFixed(1)}; vec3 d = normalize(uF + uR * vB.x * uT.x + uU * vB.y * uT.y); float b = dot(uP, d), c = dot(uP, uP) - R * R, h = b * b - c;   // Kilometer, damit die Genauigkeit reicht
  float nah = sqrt(max(dot(uP, uP) - b * b, 0.)) - R, luft = b < 0. ? exp(-max(nah, 0.) / 1.1) : 0.;                        // Lichtsaum über dem Rand
  if (h <= 0. || b >= 0.) { gl_FragColor = vec4(vec3(.10, .62, .54) * luft * .55, luft * .6); return; }
  vec3 k = uP + d * (-b - sqrt(h)), n = normalize(k), vP = k * 1000., w = pow(abs(n), vec3(6.)); w /= w.x + w.y + w.z;
  vec4 A = lage(vP, w, 7300., .4), B = lage(vP, w, 1730., 2.1), C = lage(vP, w, 390., 4.4); float meer = smoothstep(-.10, .13, lage(vP, w, 31000., 1.2).w + A.w * .35);
  vec3 g = (A.xyz * .55 + B.xyz * .55 + C.xyz * .4) * mix(.7, 1.1, meer), N = normalize(n - (g - n * dot(g, n)) * 1.25); float hoch = A.w * .9 + B.w * .45;
  vec3 L = normalize(-uR * .75 + uU * .55 + n * .55); float l = max(dot(N, L), 0.), rand = 1. - max(dot(n, -d), 0.);         // Licht immer von oben links: so liest das Auge Krater als Krater
  vec3 col = mix(vec3(.010, .060, .066), vec3(.075, .420, .375), l * l * .92) * mix(.62, 1.12, meer);
  col += vec3(.10, .52, .46) * linie(hoch * 9., .7) * .22;                                                                  // Höhenlinien
  float lat = asin(clamp(-n.z, -1., 1.)) * 57.2958, lon = atan(n.x, n.y) * 57.2958; col += vec3(.18, .75, .66) * max(linie(lat / 10., .6), abs(lat) < 79. ? linie(lon / 10., .6) : 0.) * .2;
  col += vec3(.16, .80, .70) * pow(rand, 3.2) * .75; gl_FragColor = vec4(col, .97);
}`;

export class Sternkarte {
    constructor(G, tex) {
        this.G = G; this.el = document.createElement('div'); this.el.className = 'o-karte'; this.gl = document.createElement('canvas'); this.zeichen = document.createElement('canvas'); this.el.append(this.gl, this.zeichen);
        this.blick = { lat: 0, lon: 0, d: 9000 }; this.ziel = null; this.t = 0; this.punkte = []; this.key = '';
        try {
            this.r = new THREE.WebGLRenderer({ canvas: this.gl, alpha: true, antialias: false, powerPreference: 'low-power' }); this.r.setClearColor(0, 0); const V = () => ({ value: new THREE.Vector3() });
            this.mat = new THREE.ShaderMaterial({ uniforms: { tB: { value: tex }, uP: V(), uR: V(), uU: V(), uF: V(), uT: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vB; void main(){ vB = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: KUGEL, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
            this.szene = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.szene.add(q); this.cam = new THREE.Camera();
        } catch (e) { this.r = null; }                                          // ohne zweites Bild bleibt eine einfache Scheibe
    }
    // ---------- Bedienung ----------
    get rect() { return this.zeichen.getBoundingClientRect(); }
    zieh(dx, dy) { this.ziel = null; schieben(this.blick, dx, dy, this.rect.height || 1); }
    zoom(f) { const z = this.ziel || { ...this.blick }; z.d *= f; this.ziel = blickSauber(z); }
    // sanft zu einem Ort gleiten; d = Abstand, sonst bleibt er
    zu(p, d) { this.ziel = blickSauber({ ...ortZu(p), d: d || (this.ziel || this.blick).d }); }
    sofort(p, d) { this.blick = blickSauber({ ...ortZu(p), d }); this.ziel = null; }
    ganz() { this.ziel = blickSauber({ ...(this.ziel || this.blick), d: KARTE.fern }); }
    // Blick so, dass zwei Orte zusammen ins Bild passen
    beide(a, b) { const B = bogen(a, b, 2)[1], w = strecke(a, b); this.zu(B, Math.max(5200, w * 2.1)); }
    // Zeichen unter dem Mauszeiger (Bildschirmpunkte)
    treffer(x, y) { const r = this.rect; let best = null, e = 24; for (const p of this.punkte) { const d = Math.hypot(p.x - (x - r.left), p.y - (y - r.top)) + (p.hinten ? 8 : 0); if (d < e) { e = d; best = p.o; } } if (!best) for (const p of this.punkte) if (p.kasten && x - r.left > p.kasten[0] && x - r.left < p.kasten[2] && y - r.top > p.kasten[1] && y - r.top < p.kasten[3]) return p.o; return best; }
    // ---------- Zeichnen ----------
    // S = { ich: { p, kurs: Weltrichtung }, orte, wahl, ziel (Kennungen), unter (Ort unter dem Zeiger), steine: [Vector3], zonen: [{ p, r, farbe }] }
    update(dt, S) {
        this.t += dt; const b = this.blick, w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
        if (this.ziel) { const z = this.ziel, k = 1 - Math.exp(-dt * 6), dl = Math.atan2(Math.sin(z.lon - b.lon), Math.cos(z.lon - b.lon)); b.lat += (z.lat - b.lat) * k; b.lon += dl * k; b.d *= Math.pow(z.d / b.d, k); if (Math.abs(z.lat - b.lat) + Math.abs(dl) < 1e-5 && Math.abs(z.d / b.d - 1) < 1e-3) { Object.assign(b, z); this.ziel = null; } }
        const px = Math.min(1.5, devicePixelRatio || 1), W = Math.round(w * px), H = Math.round(h * px); if (this.zeichen.width !== W || this.zeichen.height !== H) { this.zeichen.width = W; this.zeichen.height = H; if (this.r) this.r.setSize(W, H, false); this.key = ''; }
        const K = this.k = kamera(b, w / h), key = [b.lat.toFixed(6), b.lon.toFixed(6), Math.round(b.d)].join();
        if (this.r && key !== this.key && (!this.mat.uniforms.tB.value || this.mat.uniforms.tB.value.image)) { this.key = key; const u = this.mat.uniforms, s = (v, q) => v.value.set(q.x, q.y, q.z); s(u.uR, K.rechts); s(u.uU, K.hoch); s(u.uF, K.vor); u.uP.value.set((K.p.x - M.x) / 1000, (K.p.y - M.y) / 1000, (K.p.z - M.z) / 1000); u.uT.value.set(K.tan * K.seite, K.tan); this.r.render(this.szene, this.cam); }
        const c = this.zeichen.getContext('2d'); c.setTransform(px, 0, 0, px, 0, 0); c.clearRect(0, 0, w, h); c.lineJoin = 'round'; this.malen(c, w, h, S);
    }
    auf(q, w, h) { const a = aufsBild(this.k, q); return a && { x: (a.x + 1) / 2 * w, y: (1 - a.y) / 2 * h, hinten: a.hinten }; }
    zug(c, L, w, h, farbe, breit, alpha = 1, strich = [], versatz = 0) {        // Linie über die Kugel; was hinten liegt, ist blass
        c.strokeStyle = farbe; c.lineWidth = breit; c.setLineDash(strich); c.lineDashOffset = versatz; const P = L.map(q => this.auf(q, w, h));
        for (const hinten of [true, false]) { c.globalAlpha = hinten ? alpha * 0.2 : alpha; c.beginPath(); let an = false; for (const q of P) { if (!q || q.hinten !== hinten) { an = false; continue; } if (an) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); an = true; } c.stroke(); } c.globalAlpha = 1; c.setLineDash([]);
    }
    malen(c, w, h, S) {
        const hz = Math.max(0.8, Math.min(1.5, h / 560)), proPx = 2 * this.blick.d * this.k.tan / h, f = (g, n) => `${g} ${Math.round(n * hz)}px ${SCHRIFT}`, belegt = [];
        if (!this.r) { const m = this.auf(M, w, h); if (m) { c.fillStyle = 'rgba(20,110,98,.35)'; c.beginPath(); c.arc(m.x, m.y, PLANET.r / (Math.hypot(this.k.p.x - M.x, this.k.p.y - M.y, this.k.p.z - M.z) * this.k.tan) * h / 2, 0, 7); c.fill(); } }
        const passt = k => !belegt.some(q => k[0] < q[2] && k[2] > q[0] && k[1] < q[3] && k[3] > q[1]) && k[0] > 4 && k[2] < w - 4 && k[1] > 4 && k[3] < h - 4;
        // Entfernungsringe um Astro
        for (const r of RINGE) { const gross = r / proPx; if (gross < 60 || gross > w * 1.1) continue; const L = kreis(S.ich.p, r); this.zug(c, L, w, h, TUERKIS, 1, 0.42, [3, 5]); const q = this.auf(L[0], w, h); if (q && !q.hinten && q.y > 12 && q.y < h - 8 && q.x > 20 && q.x < w - 20) { c.font = f(600, 11.5); c.textAlign = 'center'; c.fillStyle = 'rgba(160,240,226,.85)'; c.fillText(`${r / 1000} km`, q.x, q.y - 4); belegt.push([q.x - 20, q.y - 16, q.x + 20, q.y]); } }
        // Schrottfeld und Asteroiden: Flächen und Brocken
        for (const z of S.zonen) { if (z.r / proPx < 3) continue; const L = kreis(z.p, z.r, 40).map(q => this.auf(q, w, h)); if (L.some(q => !q || q.hinten)) continue; c.beginPath(); L.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q.x, q.y)); c.closePath(); c.fillStyle = z.farbe; c.globalAlpha = 0.13; c.fill(); c.globalAlpha = 0.6; c.strokeStyle = z.farbe; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1; }
        if (proPx < 60) { c.fillStyle = ORANGE; for (const s of S.steine) { const q = this.auf(s.p, w, h); if (!q || q.hinten) continue; const g = Math.max(0.9, Math.min(7, s.r / proPx)); c.globalAlpha = 0.75; c.beginPath(); c.arc(q.x, q.y, g, 0, 7); c.fill(); } c.globalAlpha = 1; }
        // Route: gesetztes Ziel kräftig, nur angeschautes dünn
        const nach = (id, farbe, breit, laeuft) => { const o = id && S.orte.find(x => x.id === id); if (o && strecke(S.ich.p, o.p) > 60) this.zug(c, bogen(S.ich.p, o.p), w, h, farbe, breit, 1, laeuft ? [11, 7] : [3, 6], laeuft ? -this.t * 26 : 0); };
        if (S.wahl !== S.ziel) nach(S.wahl, HELL, 1.3, false); nach(S.ziel, ORANGE, 2.6, true);
        // Orte: Fuß auf dem Boden, Stiel, Zeichen, Name
        this.punkte = []; const rang = o => (o.id === S.wahl ? 0 : o.id === S.ziel ? 1 : o.id === S.unter ? 2 : o.art === 'station' ? 3 : o.art === 'schiff' ? 5 : 4);
        const P = S.orte.map(o => ({ o, ...this.auf(o.p, w, h) })).filter(q => q.x != null).sort((a, b) => rang(a.o) - rang(b.o)); this.punkte = P;
        for (const q of [...P].reverse()) {
            const { o, x, y } = q, an = o.id === S.wahl || o.id === S.unter, g = (o.art === 'station' ? 6.5 : 5) * hz * (an ? 1.25 : 1); c.globalAlpha = q.hinten ? 0.4 : 1; const fuss = this.auf(o.fuss, w, h);
            if (fuss && Math.hypot(fuss.x - x, fuss.y - y) > 5) { c.strokeStyle = o.farbe; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(fuss.x, fuss.y); c.stroke(); c.beginPath(); c.ellipse(fuss.x, fuss.y, 4 * hz, 2 * hz, 0, 0, 7); c.stroke(); }
            if (o.id === S.ziel) { c.strokeStyle = ORANGE; c.lineWidth = 2; c.beginPath(); c.arc(x, y, g + 6 + Math.sin(this.t * 4) * 1.6, 0, 7); c.stroke(); } else if (an) { c.strokeStyle = HELL; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, g + 5, 0, 7); c.stroke(); }
            c.beginPath(); if (o.art === 'station') { c.moveTo(x, y - g - 1); c.lineTo(x + g + 1, y); c.lineTo(x, y + g + 1); c.lineTo(x - g - 1, y); } else if (o.art === 'schiff') { c.moveTo(x, y - g - 1); c.lineTo(x + g, y + g); c.lineTo(x, y + g * 0.4); c.lineTo(x - g, y + g); } else c.arc(x, y, g * 0.8, 0, 7); c.closePath(); c.fillStyle = q.hinten ? 'rgba(6,20,22,.9)' : o.farbe; c.fill(); c.strokeStyle = q.hinten ? o.farbe : 'rgba(4,16,18,.9)'; c.lineWidth = 1.5; c.stroke(); c.globalAlpha = 1;
        }
        const ich = this.auf(S.ich.p, w, h); if (ich) belegt.push([ich.x - 11, ich.y - 11, ich.x + 11, ich.y + 11]); for (const q of P) if (!q.hinten) belegt.push([q.x - 7, q.y - 7, q.x + 7, q.y + 7]);
        for (const q of P) {
            const { o, x, y } = q; c.font = f(700, 14.5); const weit = strecke(S.ich.p, o.p), km = weit < 60 ? 'hier' : wegText(weit), br = Math.max(c.measureText(o.name).width, 46 * hz) + 6, ho = 33 * hz, A = 13 * hz;
            const da = [[x + A, y - ho * 0.55], [x - A - br, y - ho * 0.55], [x - br / 2, y - A - ho], [x - br / 2, y + A]].map(([a, d]) => [a, d, a + br, d + ho]).find(passt); q.kasten = da; if (!da) continue; belegt.push(da); const links = da[2] <= x, mitte = !links && da[0] < x; c.textAlign = links ? 'right' : mitte ? 'center' : 'left'; const tx = links ? da[2] : mitte ? x : da[0];
            c.globalAlpha = q.hinten ? 0.5 : 1; c.lineWidth = 3.5; c.strokeStyle = 'rgba(3,14,16,.85)'; const z = (t, d, farbe) => { c.strokeText(t, tx, d); c.fillStyle = farbe; c.fillText(t, tx, d); }; z(o.name, da[1] + 13.5 * hz, o.id === S.ziel ? ORANGE : HELL); c.font = f(600, 12); z(km, da[1] + 27.5 * hz, 'rgba(170,214,208,.95)'); c.globalAlpha = 1;
        }
        // Gegenden mit ihrem Bodenerz, blass und nur, wo noch Platz ist
        if (this.blick.d < 46000) for (const g of S.gegenden || []) { const q = this.auf(g.p, w, h); if (!q || q.hinten) continue; c.font = f(700, 12); const br = Math.max(c.measureText(g.name).width, c.measureText(g.erze).width) + 4, k = [q.x - br / 2, q.y - 14 * hz, q.x + br / 2, q.y + 15 * hz]; if (!passt(k)) continue; belegt.push(k);
            c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(3,14,16,.7)'; c.strokeText(g.name, q.x, q.y - 2 * hz); c.fillStyle = 'rgba(150,226,212,.85)'; c.fillText(g.name, q.x, q.y - 2 * hz); c.font = f(600, 10.5); c.strokeText(g.erze, q.x, q.y + 11 * hz); c.fillStyle = 'rgba(255,190,120,.85)'; c.fillText(g.erze, q.x, q.y + 11 * hz); }
        // Astro selbst mit Blickrichtung
        if (ich) { const v = this.auf({ x: S.ich.p.x + S.ich.kurs.x * 300, y: S.ich.p.y + S.ich.kurs.y * 300, z: S.ich.p.z + S.ich.kurs.z * 300 }, w, h), a = v ? Math.atan2(v.y - ich.y, v.x - ich.x) : -Math.PI / 2, g = 9 * hz; c.globalAlpha = ich.hinten ? 0.45 : 1;
            c.fillStyle = 'rgba(46,230,197,.22)'; c.beginPath(); c.arc(ich.x, ich.y, g * (1.5 + (this.t * 0.7 % 1) * 1.6), 0, 7); c.globalAlpha *= 1 - this.t * 0.7 % 1; c.fill(); c.globalAlpha = ich.hinten ? 0.45 : 1;
            c.save(); c.translate(ich.x, ich.y); c.rotate(a); c.beginPath(); c.moveTo(g * 1.25, 0); c.lineTo(-g * 0.8, g * 0.8); c.lineTo(-g * 0.35, 0); c.lineTo(-g * 0.8, -g * 0.8); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#06201d'; c.lineWidth = 1.6; c.stroke(); c.restore(); c.globalAlpha = 1; }
        // Norden, Maßstab
        const m = RINGE.concat(500, 200).sort((a, b) => a - b).filter(r => r / proPx < w * 0.22).pop() || 200, l = m / proPx; if (this.blick.d < 40000) { c.strokeStyle = 'rgba(160,240,226,.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(16, h - 20); c.lineTo(16, h - 14); c.lineTo(16 + l, h - 14); c.lineTo(16 + l, h - 20); c.stroke(); c.font = f(600, 12); c.textAlign = 'left'; c.fillStyle = 'rgba(200,244,236,.9)'; c.fillText(wegText(m).replace(',0', ''), 22, h - 20); }
        c.textAlign = 'center'; c.font = f(700, 13); c.fillStyle = 'rgba(200,244,236,.9)'; c.fillText('N', 22, 34); c.beginPath(); c.moveTo(22, 8); c.lineTo(27, 19); c.lineTo(17, 19); c.closePath(); c.fill();
    }
}
