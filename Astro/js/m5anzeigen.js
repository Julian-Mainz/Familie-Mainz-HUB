// Astro räumt auf – Bildschirme im Cockpit des Bergbauschiffs Meißel M5 (Teil 13). Malt nur, die Werte kommen von außen.
// Zahlen der Bildschirme (Mitte, Größe, Neigung, Drehung) wie in werkstatt/meissel_cockpit.py. Look von Eisenhart Industrie: Bernstein auf Schwarz, dicke Balken.
export const SCHIRME_M5 = { kisten: [[-0.77, -0.405, -0.82], [0.35, 0.26], -0.42, 0.62], radar: [[-0.4, -0.415, -0.97], [0.29, 0.24], -0.42, 0.22], erz: [[0, -0.41, -1.0], [0.44, 0.29], -0.42, 0], laser: [[0.4, -0.415, -0.97], [0.29, 0.24], -0.42, -0.22] };
export const KISTEN_M5 = 20;
const A = '#ffb02e', M = '#a8782c', D = '#3a2a12', G = '#0b0805', W = '#ffe9c4', R = '#ff4a2a', OK = '#8fd14f';
const F = (g, h) => `${g} ${Math.max(8, Math.round(h))}px "Segoe UI", system-ui, sans-serif`, zahl = n => Math.round(n).toLocaleString('de-DE');

function grund(c, w, h, titel, rechts) {
    c.fillStyle = G; c.fillRect(0, 0, w, h); c.fillStyle = A; c.fillRect(0, 0, w, h * 0.17); c.fillStyle = G; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = F(800, h * 0.115); c.fillText(titel, w * 0.035, h * 0.093);
    if (rechts) { c.textAlign = 'right'; c.font = F(700, h * 0.09); c.fillText(rechts, w * 0.965, h * 0.093); c.textAlign = 'left'; }
    for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? G : M; c.beginPath(); const x = i * w / 14; c.moveTo(x, h * 0.2); c.lineTo(x + w / 14, h * 0.2); c.lineTo(x + w / 14 - h * 0.03, h * 0.225); c.lineTo(x - h * 0.03, h * 0.225); c.fill(); }
}
function balken(c, x, y, w, h, k, farbe, n = 16) { const s = w / n; for (let i = 0; i < n; i++) { c.fillStyle = i < Math.round(k * n) ? farbe : D; c.fillRect(x + i * s, y, s * 0.78, h); } }
function text(c, t, x, y, h, farbe = W, g = 700, wo = 'left', breit) { c.fillStyle = farbe; c.font = F(g, h); c.textAlign = wo; c.fillText(t, x, y, breit); c.textAlign = 'left'; }

const MALEN = {
    // 20 Kisten im Gestell von der Seite: zwei Lagen, vorn ist rechts
    kisten(c, w, h, v) {
        const voll = v.teile / v.jeKiste; grund(c, w, h, 'KISTEN', `${Math.floor(voll + 1e-6)} / ${KISTEN_M5}`);
        for (let i = 0; i < KISTEN_M5; i++) { const x = w * 0.045 + (i % 10) * w * 0.092, y = h * (i < 10 ? 0.47 : 0.28), k = Math.max(0, Math.min(1, voll - i)); c.fillStyle = D; c.fillRect(x, y, w * 0.08, h * 0.16); c.fillStyle = k >= 1 ? A : M; c.fillRect(x, y + h * 0.16 * (1 - k), w * 0.08, h * 0.16 * k); c.strokeStyle = M; c.lineWidth = 2; c.strokeRect(x, y, w * 0.08, h * 0.16); }
        text(c, `${zahl(v.teile)} TEILE`, w * 0.045, h * 0.71, h * 0.095); text(c, 'TANK', w * 0.12, h * 0.83, h * 0.085, M); balken(c, w * 0.31, h * 0.79, w * 0.43, h * 0.08, v.tank, v.tank < 0.2 ? R : A); text(c, `${Math.round(v.tank * 100)} %`, w * 0.955, h * 0.83, h * 0.095, W, 700, 'right');
    },
    // Ziele von oben, das Schiff steht in der Mitte und schaut nach oben
    radar(c, w, h, v) {
        grund(c, w, h, 'RADAR', `${zahl(v.radar.weit)} m`); const x = w / 2, y = h * 0.6, r = h * 0.34; c.strokeStyle = D; c.lineWidth = 3; for (const k of [1, 0.66, 0.33]) { c.beginPath(); c.arc(x, y, r * k, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
        for (const z of v.radar.ziele) { const k = Math.min(1, Math.hypot(z.x, z.z) / v.radar.weit), a = Math.atan2(z.z, z.x), X = x + Math.cos(a) * r * k, Y = y + Math.sin(a) * r * k; c.fillStyle = z.farbe || A; if (z.art === 'fels') { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(X + Math.cos(i * 1.05) * h * (0.028 + (i % 2) * 0.01), Y + Math.sin(i * 1.05) * h * 0.028); c.fill(); } else c.fillRect(X - h * 0.018, Y - h * 0.018, h * 0.036, h * 0.036); if (z.name) text(c, z.name, X + h * 0.05, Y, h * 0.062, W, 600); }
        c.fillStyle = W; c.beginPath(); c.moveTo(x, y - h * 0.045); c.lineTo(x + h * 0.03, y + h * 0.035); c.lineTo(x - h * 0.03, y + h * 0.035); c.fill();
    },
    // Erzprobe des angepeilten Asteroiden: Umriss mit Adern, daneben die Anteile
    erz(c, w, h, v) {
        const z = v.ziel; grund(c, w, h, 'ERZPROBE', z ? `${zahl(z.abstand)} m` : ''); if (!z) { text(c, 'KEIN GESTEIN IM VISIER', w / 2, h * 0.58, h * 0.09, M, 700, 'center'); return; }
        const x = w * 0.25, y = h * 0.56, r = h * 0.27, ecke = i => { const a = i / 13 * Math.PI * 2; return [x + Math.cos(a) * r * (0.82 + 0.2 * Math.sin(i * 2.3 + z.nr)), y + Math.sin(a) * r * (0.82 + 0.2 * Math.cos(i * 1.7 + z.nr))]; };
        c.strokeStyle = A; c.fillStyle = '#1d140a'; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 13; i++) c.lineTo(...ecke(i)); c.closePath(); c.fill(); c.stroke(); c.save(); c.clip(); z.anteile.forEach(([, , f], k) => { c.strokeStyle = f; c.lineWidth = h * 0.026; c.beginPath(); for (let i = -4; i < 5; i++) c.lineTo(x + i * r * 0.28, y + (k - 1) * r * 0.5 + Math.sin(i * 1.4 + k * 2 + z.nr) * r * 0.2); c.stroke(); }); c.restore();
        z.anteile.forEach(([n, k, f], i) => { const Y = h * (0.325 + i * 0.165); text(c, n, w * 0.5, Y, h * 0.078, W, 700, 'left', w * 0.3); text(c, `${Math.round(k * 100)} %`, w * 0.965, Y, h * 0.078, f, 700, 'right'); balken(c, w * 0.5, Y + h * 0.045, w * 0.465, h * 0.045, k, f, 20); });
        if (!z.anteile.length) { text(c, z.kisten == null ? 'UNBEKANNT' : 'LEER', w * 0.5, h * 0.42, h * 0.1, M, 800); if (z.kisten == null) text(c, 'TASTE F: SCANNEN', w * 0.5, h * 0.58, h * 0.066, W, 600, 'left', w * 0.46); }
        text(c, z.name, w * 0.035, h * 0.93, h * 0.08, A, 800, 'left', w * 0.42); if (z.kisten != null) text(c, `${z.kisten.toLocaleString('de-DE', { maximumFractionDigits: 1 })} Kisten`, w * 0.965, h * 0.93, h * 0.08, W, 700, 'right');
    },
    // Bohrlaser: Leistung, Hitze, Reichweite
    laser(c, w, h, v) {
        const l = v.laser; grund(c, w, h, 'LASER', l.heiss ? 'ZU HEISS' : l.an ? 'AN' : 'BEREIT'); text(c, 'LEISTUNG', w * 0.045, h * 0.33, h * 0.078, M); text(c, `${Math.round(l.leistung * 100)} %`, w * 0.955, h * 0.33, h * 0.11, W, 800, 'right'); balken(c, w * 0.045, h * 0.4, w * 0.91, h * 0.1, l.leistung, A);
        text(c, 'HITZE', w * 0.045, h * 0.6, h * 0.078, M); text(c, `${zahl(l.grad)} °C`, w * 0.955, h * 0.6, h * 0.09, l.heiss ? R : W, 800, 'right'); balken(c, w * 0.045, h * 0.665, w * 0.91, h * 0.1, Math.min(1, l.hitze), l.heiss ? R : '#ff7a1f');
        if (l.gruen) { const [u, o] = l.gruen, x = w * (0.045 + 0.91 * u), b = w * 0.91 * (o - u); c.fillStyle = 'rgba(143,209,79,.28)'; c.fillRect(x, h * 0.65, b, h * 0.13); c.strokeStyle = OK; c.lineWidth = 4; c.strokeRect(x, h * 0.65, b, h * 0.13); }          // grüner Bereich dieses Erzes
        const [zeile, art] = l.zeile, f = [D, OK, R][art]; c.fillStyle = f; c.fillRect(w * 0.045, h * 0.83, w * 0.91, h * 0.12); text(c, zeile, w / 2, h * 0.893, h * 0.085, art ? G : M, 800, 'center', w * 0.88);
    },
    // Schwebeanzeige: Tempo, Kurs, Tank
    holo(c, w, h, v) {
        c.clearRect(0, 0, w, h); const x = w / 2, kurs = ((v.kurs % 360) + 360) % 360; c.strokeStyle = A; c.lineWidth = 4; c.textBaseline = 'alphabetic'; c.beginPath(); for (let a = Math.ceil((kurs - 40) / 10) * 10; a <= kurs + 40; a += 10) { const X = x + (a - kurs) / 40 * w * 0.27; c.moveTo(X, h * 0.62); c.lineTo(X, h * (a % 30 ? 0.52 : 0.42)); if (a % 30 === 0) text(c, String((a + 360) % 360).padStart(3, '0'), X, h * 0.34, h * 0.18, A, 700, 'center'); } c.stroke();
        c.fillStyle = A; c.fillRect(x - 4, h * 0.68, 8, h * 0.16); text(c, String(Math.round(v.tempo)), w * 0.17, h * 0.68, h * 0.38, A, 800, 'right'); text(c, 'm/s', w * 0.02, h * 0.94, h * 0.16, A, 600); text(c, String(Math.round(v.tank * 100)), w * 0.83, h * 0.68, h * 0.38, A, 800); text(c, 'TANK %', w * 0.83, h * 0.94, h * 0.16, A, 600); c.textBaseline = 'middle';
    },
};
// schirme = { name: CanvasTexture }, v = { teile, jeKiste, tank, tempo, kurs, radar: { weit, ziele: [{ x, z, art, name, farbe }] }, ziel: null | { nr, name, abstand, kisten, anteile: [[Name, 0..1, Farbe]] }, laser: { an, heiss, leistung und hitze 0..1, grad, gruen: [von, bis] | null, zeile: [Text, 0 matt | 1 grün | 2 rot] } }. ziel.kisten = null: noch nicht gescannt
export function maleM5(schirme, v) { for (const [n, f] of Object.entries(MALEN)) { const t = schirme[n]; if (!t) continue; const b = t.image; f(b.getContext('2d'), b.width, b.height, v); t.needsUpdate = true; } }
// Winkel der drei Zeigeruhren (k = 0..1), Objekte ZEIGER_0..2 aus cp-m5.glb: rotation.z
export const zeigerWinkel = k => (225 - 270 * Math.max(0, Math.min(1, k))) * Math.PI / 180;
