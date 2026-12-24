// Astro räumt auf – Bildschirme im Cockpit des Bergbauschiffs Rammbock R40 (Teil 13, T13-8). Radar, Erzprobe, Laser und Schwebeanzeige malt js/m5anzeigen.js,
// eigen ist nur die Tafel mit den 120 Erzkisten. Zahlen der Bildschirme (Mitte, Größe, Neigung, Drehung) wie in werkstatt/rammbock_cockpit.py.
import { maleM5 } from './m5anzeigen.js';
export const SCHIRME_R40 = { kisten: [[-0.93, -0.47, -0.86], [0.4, 0.3], -0.42, 0.66], radar: [[-0.485, -0.48, -1.05], [0.33, 0.27], -0.42, 0.26], erz: [[0, -0.475, -1.1], [0.5, 0.32], -0.42, 0], laser: [[0.485, -0.48, -1.05], [0.33, 0.27], -0.42, -0.26] };
export const KISTEN_R40 = 120;
const A = '#ffb02e', M = '#a8782c', D = '#3a2a12', G = '#0b0805', W = '#ffe9c4', R = '#ff4a2a';
const F = (g, h) => `${g} ${Math.max(8, Math.round(h))}px "Segoe UI", system-ui, sans-serif`, zahl = n => Math.round(n).toLocaleString('de-DE');

// Gestell von oben: der Gang in der Mitte, je Reihe sechs Kisten links und sechs rechts. Gefüllt wird von vorn (oben) nach hinten, wie im Schiff
function kisten(c, w, h, v) {
    const voll = v.teile / v.jeKiste; c.fillStyle = G; c.fillRect(0, 0, w, h); c.fillStyle = A; c.fillRect(0, 0, w, h * 0.15); c.fillStyle = G; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = F(800, h * 0.105); c.fillText('KISTEN', w * 0.035, h * 0.082); c.textAlign = 'right'; c.font = F(700, h * 0.09); c.fillText(`${Math.floor(voll + 1e-6)} / ${KISTEN_R40}`, w * 0.965, h * 0.082);
    const x0 = w * 0.045, bw = w * 0.034, bh = h * 0.05, luft = w * 0.008; c.strokeStyle = M; c.lineWidth = 1.5;
    for (let i = 0; i < KISTEN_R40; i++) { const reihe = Math.floor(i / 12), j = i % 12, links = j % 2 === 0, n = Math.floor(j / 2), x = links ? x0 + n * (bw + luft) : x0 + 6 * (bw + luft) + w * 0.03 + n * (bw + luft), y = h * 0.2 + reihe * (bh + h * 0.012), k = Math.max(0, Math.min(1, voll - i)); c.fillStyle = D; c.fillRect(x, y, bw, bh); if (k > 0) { c.fillStyle = k >= 1 ? A : M; c.fillRect(x, y + bh * (1 - k), bw, bh * k); } }
    c.textAlign = 'right'; c.fillStyle = W; c.font = F(800, h * 0.13); c.fillText(zahl(v.teile), w * 0.965, h * 0.29); c.fillStyle = M; c.font = F(700, h * 0.075); c.fillText('TEILE', w * 0.965, h * 0.39); c.fillText('TANK', w * 0.965, h * 0.56); c.fillStyle = v.tank < 0.2 ? R : W; c.font = F(800, h * 0.12); c.fillText(`${Math.round(v.tank * 100)} %`, w * 0.965, h * 0.67);
    for (let i = 0; i < 20; i++) { c.fillStyle = i < Math.round(v.tank * 20) ? v.tank < 0.2 ? R : A : D; c.fillRect(w * 0.045 + i * w * 0.046, h * 0.88, w * 0.036, h * 0.07); }
    c.textAlign = 'left';
}
export function maleR40(schirme, v) { const { kisten: t, ...rest } = schirme; maleM5(rest, v); if (t) { const b = t.image; kisten(b.getContext('2d'), b.width, b.height, v); t.needsUpdate = true; } }
