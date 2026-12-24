// Astro räumt auf – die Station außen als Daten (Teil 3, T3-4 „Neue Außenhülle“).
// Die Hülle entsteht aus dem Grundriss (raeume.js): jeder Raum bekommt außen eine Hülle genau um seine Wände, Fenster sitzen an denselben Stellen
// und sind echte Öffnungen (von außen sieht man in die Räume). Hub in der Mitte, vier Streben mit Lounges, acht offene Landepads mit Stegen,
// seit T3-9 der Hauptzylinder mit den vier Abgabeports. Kein Wohnring, kein Hangar mehr; überall künstliche Schwerkraft.
// Lokale Achsen = Stationskoordinaten von innen, nur verschoben: +x zeigt zu Sektor 1 (Strebe D), +z nach Norden (Strebe A), y nach oben.
import { RAEUME, WELT_IDS, weltBox, lage, PADS } from './raeume.js';

export const DECK = {
    mitte: [0, 300],                 // Stationskoordinaten (x, z), die außen zum Ursprung werden (Mitte des Hubs)
    wand: 0.8,                       // Wandstärke der Hülle
    dach: 1.2,                       // Dachstärke über der Raumhöhe
    boden: 1.5,                      // Bodenplatte unter den Räumen
    dunkel: ['maschinen', 'lager', 'werkstatt', 'rumms', 'werner', 'drohnenbucht', 'frachtlager', 'annahme', 'schleuse', 'gang'],   // Betriebsräume in dunklem Blech
};
export const innenNachAussen = (x, y, z) => [x - DECK.mitte[0], y, z - DECK.mitte[1]];
export const aussenNachInnen = (x, y, z) => [x + DECK.mitte[0], y, z + DECK.mitte[1]];

// Räume als Hüllblöcke (lokal): [x0, y0, z0, x1, y1, z1] außen gemessen, dazu die Art (für Rippen, Leuchtbänder, Material)
const art = id => /^gang[A-D]$/.test(id) ? 'strebe' : /^lounge/.test(id) ? 'lounge' : /^pad[A-D][12]$/.test(id) ? 'padschleuse' : 'raum';
export const HUELLE = WELT_IDS.map(id => { const r = RAEUME[id], [x0, z0, x1, z1] = weltBox(id), y0 = lage(id).y0, W = DECK.wand, a = innenNachAussen(x0, 0, z0), b = innenNachAussen(x1, 0, z1);
    return { id, art: art(id), y0, hoehe: r.hoehe, innen: [a[0], y0, a[2], b[0], y0 + r.hoehe, b[2]], box: [a[0] - W, y0 - DECK.boden, a[2] - W, b[0] + W, y0 + r.hoehe + DECK.dach, b[2] + W], dunkel: DECK.dunkel.includes(id), tuer: r.tuerSeite, pad: r.pad }; });

// Landepads (lokal): Mitte, Kantenlänge, Steg von der Schleusentür zur Padkante (Punkte), Oberkante y = 0 wie der Boden drinnen
export const LANDEPADS = Object.entries(PADS).map(([id, P]) => {
    const h = HUELLE.find(x => x.id === 'pad' + id), [cx, , cz] = innenNachAussen(P.pos[0], 0, P.pos[1]), s = P.groesse / 2, [ix0, , iz0, ix1, , iz1] = h.innen, mx = (ix0 + ix1) / 2, mz = (iz0 + iz1) / 2;
    const tuer = { x0: [ix0, mz], x1: [ix1, mz], z0: [mx, iz0], z1: [mx, iz1] }[h.tuer], dir = { x0: [-1, 0], x1: [1, 0], z0: [0, -1], z1: [0, 1] }[h.tuer];
    const weg = [tuer], inX = x => x > cx - s + 1.5 && x < cx + s - 1.5, inZ = z => z > cz - s + 1.5 && z < cz + s - 1.5;
    if (dir[0]) { if (inZ(tuer[1])) weg.push([cx - dir[0] * s, tuer[1]]); else { const p = [tuer[0] + dir[0] * 2.4, tuer[1]]; weg.push(p, [p[0], cz - Math.sign(cz - p[1]) * s]); } }
    else { if (inX(tuer[0])) weg.push([tuer[0], cz - dir[1] * s]); else { const p = [tuer[0], tuer[1] + dir[1] * 2.4]; weg.push(p, [cx - Math.sign(cx - p[0]) * s, p[1]]); } }
    // Stege: Stücke als Kasten (lokal) – das erste beginnt an der Außenwand, das letzte endet an der Padkante, an Knicken überlappen sie
    const stege = []; for (let i = 0; i < weg.length - 1; i++) { const [a, b] = [weg[i], weg[i + 1]], ux = Math.sign(b[0] - a[0]), uz = Math.sign(b[1] - a[1]), s0 = i === 0 ? -DECK.wand : 1.4, s1 = i === weg.length - 2 ? 0 : 1.4;
        const A0 = [a[0] - ux * s0, a[1] - uz * s0], B0 = [b[0] + ux * s1, b[1] + uz * s1];
        stege.push({ x0: ux ? Math.min(A0[0], B0[0]) : a[0] - 1.4, x1: ux ? Math.max(A0[0], B0[0]) : a[0] + 1.4, z0: uz ? Math.min(A0[1], B0[1]) : a[1] - 1.4, z1: uz ? Math.max(A0[1], B0[1]) : a[1] + 1.4, lang: !!ux, erstes: i === 0, ux, uz }); }
    // Flutlichtmasten an den Ecken weg vom Steg (Ankunftsrichtung = letztes Stück des Stegs)
    const [p, q] = weg.slice(-2), ax = Math.sign(q[0] - p[0]), az = Math.sign(q[1] - p[1]), masten = [[-1, -1], [1, -1], [-1, 1], [1, 1]].filter(([a, b]) => !(ax && a === -ax) && !(az && b === -az)).map(([a, b]) => [cx + a * (s - 1.6), cz + b * (s - 1.6)]);
    return { id, mitte: [cx, cz], s, weg, dir, stege, masten, klein: P.groesse <= 24 };
});
// T7-4: Serviceplatz an jedem Pad: Balkon an der Kante quer zum Steg, auf der Seite, die von der Station weg zeigt.
// e = Mitte an der Padkante, o = Richtung hinaus, a = entlang der Kante (a × oben = o); halb = halbe Länge, tief = Tiefe. Platz(a, b) → [x, z]
export const SERVICE = { halb: 3.9, tief: 5.2, kabine: [-3.5, 2.0, -0.9, 4.6], technik: [1.0, 2.5, 3.5, 4.7], palette: [0.05, 3.9], lotse: [2.0, 0.9] };
export const SERVICEPLAETZE = LANDEPADS.map((P, i) => { const [cx, cz] = P.mitte, n = P.weg.length, dx = Math.sign(P.weg[n - 1][0] - P.weg[n - 2][0]), dz = Math.sign(P.weg[n - 1][1] - P.weg[n - 2][1]), quer = Math.abs(P.weg[1][0] - P.weg[0][0]) > 0.1;   // quer: Steg läuft in x
    const o = quer ? [0, Math.sign(cz)] : [Math.sign(cx), 0], a = [o[1], -o[0]], hin = quer ? [dx, 0] : [0, dz], v = P.s * 0.3, e = [cx + o[0] * P.s + hin[0] * v, cz + o[1] * P.s + hin[1] * v];
    return { id: P.id, art: i % 3, e, o, a, platz: (u, w) => [e[0] + a[0] * u + o[0] * w, e[1] + a[1] * u + o[1] * w] }; });
const serviceKasten = (S, [a0, b0, a1, b1]) => { const p = S.platz(a0, b0), q = S.platz(a1, b1); return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]; };
export const serviceFeld = serviceKasten;
// Begehbare Flächen draußen (Innenkoordinaten, Schwerkraft wie drinnen): Pads ganz, Stege zwischen den Geländern; das erste Stück reicht durch die Wand bis zur Tür
export const FLAECHEN = LANDEPADS.flatMap(P => {
    const [mx, mz] = DECK.mitte, [cx, cz] = P.mitte, out = [{ art: 'pad', pad: P.id, r: [cx - P.s + mx, cz - P.s + mz, cx + P.s + mx, cz + P.s + mz] }];
    for (const S of P.stege) { const q = 1.05, w = DECK.wand; let [x0, z0, x1, z1] = [S.x0, S.z0, S.x1, S.z1];
        if (S.lang) { const m = (z0 + z1) / 2; z0 = m - q; z1 = m + q; if (S.erstes) { if (S.ux > 0) x0 -= w; else x1 += w; } }
        else { const m = (x0 + x1) / 2; x0 = m - q; x1 = m + q; if (S.erstes) { if (S.uz > 0) z0 -= w; else z1 += w; } }
        out.push({ art: 'steg', pad: P.id, r: [x0 + mx, z0 + mz, x1 + mx, z1 + mz] }); }
    { const S = SERVICEPLAETZE.find(q => q.id === P.id), [x0, z0, x1, z1] = serviceKasten(S, [-SERVICE.halb + 0.45, -0.3, SERVICE.halb - 0.45, SERVICE.tief - 0.45]); out.push({ art: 'service', pad: P.id, r: [x0 + mx, z0 + mz, x1 + mx, z1 + mz] }); }
    return out;
});

export const ZYLINDER = { x: [-109, 109], y: 6, z: 4, r: 30 };   // nur noch für aussenhuelle.js (Platten-Werkzeug)
// Teil 7: stehender Turm (Profil in js/turmhuelle.js). Abgabeports: Winkel um die Hochachse (−90 = Süden), Höhe; schrift = Winkel des Schriftzugs
export const HALLE = { winkel: [256, 272, 288, 304], portY: -33.4, portR: 0.82, schrift: [170, 238] };
export const STATION = {
    ring: { r: 86, y: -8, quer: [8, 6] },                                    // Tragring unter den Pads, 8 Knoten (je Pad einer), 4 Speichen
    antenne: [-16, -24], kraene: [[25, -14, 2.3], [-27, -5, -1.9]], dach: 14.6,
};
// Teile, die gebaut sein müssen (Prüfung im Test: alle vorhanden, Anzahl stimmt)
export const BAUPLAN = {
    turm: 1, hub: 1, ring: 1, ringknoten: 8, speiche: 4, antrieb: 1, strebe: 4, lounge: 4, padschleuse: 8, steg: 8, landepad: 8, oberlicht: 1, luxxfront: 1,
    abgabeport: 4, luftschleuse: 1, solararm: 4, kran: 2, schriftzug: 1, antenne: 1, panoramaaufzug: 1, dachtechnik: 1, serviceplatz: 8,
};
