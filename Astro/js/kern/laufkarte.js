// Astro räumt auf – Laufkarten: wo Astro zu Fuß nicht hinkann, Zelle für Zelle (10 cm) aus der sichtbaren Form der Modelle gemessen.
// Gemessen wird mit werkstatt/laufkarten.cjs (schreibt js/daten/laufkarten.js). Nach jeder Änderung an einem Schiff oder an einer Station außen neu messen, tests/tlaufkarten.cjs prüft das.
// Eine Karte gilt für den Mittelpunkt von Astro, sein Radius ist schon eingerechnet. Unter hohen Rümpfen und Flügeln ist Platz, durch Beine, Geländer und Wände geht nichts.
import { KARTEN } from '../daten/laufkarten.js';

export const ZELLE = 0.1;
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', WERT = {}; [...ABC].forEach((c, i) => { WERT[c] = i; });

// Bits → Text: jede Zeile gegen die Zeile davor (gerade Wände fallen weg), dann Lauflängen zu je 5 Bit
export function packen(bits, w, h) {
    let s = '', n = 0, an = 0; const raus = v => { do { const r = v & 31; v >>= 5; s += ABC[v ? r | 32 : r]; } while (v); };
    for (let i = 0; i < w * h; i++) { const b = bits[i] ^ (i >= w ? bits[i - w] : 0); if (b === an) n++; else { raus(n); an = b; n = 1; } } raus(n); return s;
}
export function auspacken(s, w, h) {
    const bits = new Uint8Array(w * h); let i = 0, an = 0, v = 0, k = 0;
    for (let q = 0; q < s.length; q++) { const c = WERT[s[q]]; v |= (c & 31) << k; k += 5; if (c & 32) continue; if (an) bits.fill(1, i, i + v); i += v; an ^= 1; v = k = 0; }
    for (let j = w; j < bits.length; j++) bits[j] ^= bits[j - w]; return bits;
}

export class Laufkarte {
    constructor({ x0, z0, w, h, d }) { this.x0 = x0; this.z0 = z0; this.w = w; this.h = h; this.d = d; this.bits = null; }
    zu(x, z) {
        const i = Math.floor((x - this.x0) / ZELLE), j = Math.floor((z - this.z0) / ZELLE); if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false;
        if (!this.bits) this.bits = auspacken(this.d, this.w, this.h); return this.bits[j * this.w + i] === 1;
    }
}
const fertig = {};
// Karte einer Station (raffinerie, handel, werft) oder eines Schiffs (schiff_<id>), sonst null
export function laufkarte(name) { return name in fertig ? fertig[name] : (fertig[name] = KARTEN[name] ? new Laufkarte(KARTEN[name]) : null); }
// Steht (x, z) an einem Schiff, dessen Mitte bei (sx, sz) liegt und das um gier gedreht ist? null = für dieses Schiff gibt es keine Karte (Eigenbau)
export function amSchiffZu(id, sx, sz, gier, x, z) { const K = laufkarte('schiff_' + id); if (!K) return null; const dx = x - sx, dz = z - sz, s = Math.sin(gier), c = Math.cos(gier); return K.zu(dx * c - dz * s, dx * s + dz * c); }
// Nächste freie Stelle rund um (x, z) bis 9 m weit, höchstens schritt Meter darauf zu. null = nirgends Platz
export function freierPlatz(frei, x, z, schritt) { for (let r = 0.1; r < 9; r += r < 1 ? 0.1 : 0.3) for (let i = 0; i < 24; i++) { const a = Math.cos(i * Math.PI / 12), b = Math.sin(i * Math.PI / 12), d = Math.min(r, schritt); if (frei(x + a * r, z + b * r)) return [x + a * d, z + b * d]; } return null; }
