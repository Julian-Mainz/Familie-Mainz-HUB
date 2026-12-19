// Astro räumt auf – Kollisionsformen, getrennt vom Aussehen (Fundament).
// Jedes Objekt meldet einfache Formen an: Boxen, Kreise (stehende Zylinder) und Kapseln (Linie mit Radius).
// Daraus wird das Laufraster gebaut; so bleibt man nicht an Kleinteilen hängen, und ein neues Modell
// ändert nichts am Laufen, solange seine Kollisionsform gleich bleibt.

// Teil 3: Jede Form hat eine Höhenlage (y0–y1, Etagen); abbild(f) kann eine Form beim Anmelden verschieben oder verwerfen (false).
export class Kollision {
    constructor() { this.formen = []; this.abbild = null; }
    _neu(f) { f.y0 = f.y0 ?? -Infinity; f.y1 = f.y1 ?? Infinity; if (this.abbild && this.abbild(f) === false) return f; this.formen.push(f); return f; }
    // Box im Grundriss [x0, z0] – [x1, z1]
    box(x0, z0, x1, z1, tag = '', hoehe = null) { return this._neu({ art: 'box', x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), tag, ...(hoehe ? { y0: hoehe[0], y1: hoehe[1], fest: true } : {}) }); }
    // stehender Kreis (Roboter, Säulen, Kübel)
    kreis(x, z, r, tag = '') { return this._neu({ art: 'kreis', x, z, r, tag }); }
    // Kapsel: Strecke a–b mit Radius (Geländer, Rohre, schräge Kanten)
    kapsel(ax, az, bx, bz, r, tag = '') { return this._neu({ art: 'kapsel', ax, az, bx, bz, r, tag }); }
    // Formen eines Modells übernehmen (lokal → Welt: Lage und Drehung um Y)
    uebernehmen(formen, x = 0, z = 0, ry = 0, tag = '') {
        const c = Math.cos(ry), s = Math.sin(ry), W = (px, pz) => [x + px * c + pz * s, z - px * s + pz * c];
        for (const f of formen || []) {
            if (f.art === 'kreis') { const [wx, wz] = W(f.x, f.z); this.kreis(wx, wz, f.r, tag || f.tag); }
            else if (f.art === 'kapsel') { const [a, b] = W(f.ax, f.az), [cc, d] = W(f.bx, f.bz); this.kapsel(a, b, cc, d, f.r, tag || f.tag); }
            else { const ecken = [W(f.x0, f.z0), W(f.x1, f.z0), W(f.x0, f.z1), W(f.x1, f.z1)];      // gedrehte Box → umschließende Box
                this.box(Math.min(...ecken.map(e => e[0])), Math.min(...ecken.map(e => e[1])), Math.max(...ecken.map(e => e[0])), Math.max(...ecken.map(e => e[1])), tag || f.tag); }
        }
    }
    entfernen(tag) { this.formen = this.formen.filter(f => f.tag !== tag); }
    // Abstand eines Punkts zur Form (≤ 0 = innen)
    static abstand(f, x, z) {
        if (f.art === 'kreis') return Math.hypot(x - f.x, z - f.z) - f.r;
        if (f.art === 'kapsel') { const dx = f.bx - f.ax, dz = f.bz - f.az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - f.ax) * dx + (z - f.az) * dz) / L)) : 0; return Math.hypot(x - f.ax - dx * t, z - f.az - dz * t) - f.r; }
        const ex = Math.max(f.x0 - x, 0, x - f.x1), ez = Math.max(f.z0 - z, 0, z - f.z1); return ex || ez ? Math.hypot(ex, ez) : -Math.min(x - f.x0, f.x1 - x, z - f.z0, f.z1 - z);
    }
    frei(x, z, radius = 0, y = null) { for (const f of this.formen) if ((y == null || (y >= f.y0 && y <= f.y1)) && Kollision.abstand(f, x, z) < radius) return false; return true; }
    // Form um (dx, dz) verschieben
    static schieben(f, dx, dz) { if (f.art === 'kreis') { f.x += dx; f.z += dz; } else if (f.art === 'kapsel') { f.ax += dx; f.bx += dx; f.az += dz; f.bz += dz; } else { f.x0 += dx; f.x1 += dx; f.z0 += dz; f.z1 += dz; } }
    // Laufraster: 1 = begehbar. innen(x, z) sagt, ob die Stelle überhaupt im Raum liegt
    raster(bx, bz, zelle, radius, innen, y = null) {
        const W = Math.ceil((bx[1] - bx[0]) / zelle), H = Math.ceil((bz[1] - bz[0]) / zelle), g = new Uint8Array(W * H);
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) g[j * W + i] = innen(bx[0] + (i + 0.5) * zelle, bz[0] + (j + 0.5) * zelle) ? 1 : 0;
        for (const f of this.formen) {                                       // nur die Zellen rund um jede Form prüfen
            if (y != null && (y < f.y0 || y > f.y1)) continue;               // andere Etage
            const r = (f.r || 0) + radius, [x0, z0, x1, z1] = f.art === 'box' ? [f.x0, f.z0, f.x1, f.z1] : f.art === 'kreis' ? [f.x, f.z, f.x, f.z] : [Math.min(f.ax, f.bx), Math.min(f.az, f.bz), Math.max(f.ax, f.bx), Math.max(f.az, f.bz)];
            const pad = f.art === 'box' ? radius : r;
            for (let j = Math.max(0, Math.floor((z0 - pad - bz[0]) / zelle)); j <= Math.min(H - 1, Math.floor((z1 + pad - bz[0]) / zelle)); j++)
                for (let i = Math.max(0, Math.floor((x0 - pad - bx[0]) / zelle)); i <= Math.min(W - 1, Math.floor((x1 + pad - bx[0]) / zelle)); i++) {
                    if (f.art === 'box') { g[j * W + i] = 0; continue; }       // Boxen wie bisher: Rechteck plus Rand
                    if (Kollision.abstand(f, bx[0] + (i + 0.5) * zelle, bz[0] + (j + 0.5) * zelle) < radius) g[j * W + i] = 0;
                }
        }
        return { g, W, H };
    }
}
