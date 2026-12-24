// Astro räumt auf – Lackfarben der Tierschiffe (Teil 12, T12-6). Je Schiff vier Lacke ab Werft, im Preis enthalten; der erste ist die Farbe aus der Modell-Werkstatt.
// farben: Material aus der Werkstatt → Farbe. Fehlt ein Material, bleibt es wie im Modell. haut_dunkel trägt auch die Schriftzüge: bei dunklem Rumpf hell wählen.
// feld: zwei Farben für das Farbfeld auf der Tafel (oben Rumpf, unten Akzent)
const ERSTER = { id: 'nordstern', name: 'Nordstern', farben: null, feld: ['#c3cad1', '#e0691c'] };
export const LACKE = {
    l3: [ERSTER,
        { id: 'koenig', name: 'Königslibelle', feld: ['#1f5fae', '#4fd08a'], farben: { haut_hell: 0x163c70, haut_mittel: 0x0e2647, haut_signal: 0x37b878, container_petrol: 0x1b6a96, haut_dunkel: 0x1b222b } },
        { id: 'feuer', name: 'Feuerlibelle', feld: ['#b3261c', '#f0a52c'], farben: { haut_hell: 0x76170f, haut_mittel: 0x3f1010, haut_signal: 0xd98a16, container_petrol: 0xb5481a, haut_dunkel: 0x241c1c } },
        { id: 'smaragd', name: 'Smaragdlibelle', feld: ['#12805a', '#d9b45a'], farben: { haut_hell: 0x0c4f38, haut_mittel: 0x0a3026, haut_signal: 0xb98a35, container_petrol: 0x147a60, haut_dunkel: 0x1a2422 } }],
    s8: [ERSTER,
        { id: 'kaiser', name: 'Kaiserskorpion', feld: ['#22262c', '#cf9f4a'], farben: { haut_hell: 0x1d2126, haut_mittel: 0x12151a, haut_signal: 0xb07f2c, container_petrol: 0x6d5226, haut_dunkel: 0xa98a52 } },
        { id: 'feld', name: 'Feldskorpion', feld: ['#c8a468', '#6b4a26'], farben: { haut_hell: 0x8f6f3f, haut_mittel: 0x5e4727, haut_signal: 0x4a2f18, container_petrol: 0x7d8a4a, haut_dunkel: 0x2a2219 } },
        { id: 'rot', name: 'Rotskorpion', feld: ['#8f1f1c', '#dfe3e6'], farben: { haut_hell: 0x731411, haut_mittel: 0x360f10, haut_signal: 0xb6bcc2, container_petrol: 0x4d5a66, haut_dunkel: 0x211a1c } }],
    w56: [ERSTER,
        { id: 'blau', name: 'Blauwal', feld: ['#2f6f9f', '#9fd4ea'], farben: { haut_hell: 0x1f5178, haut_mittel: 0x173a5a, haut_signal: 0x7fbdd8, container_petrol: 0x1b7482, haut_dunkel: 0x18222c } },
        { id: 'schwert', name: 'Schwertwal', feld: ['#1a1d22', '#e8ecef'], farben: { haut_hell: 0x181b20, haut_mittel: 0xb4bbc1, haut_signal: 0xc4cad0, container_petrol: 0x3c454e, haut_dunkel: 0x59636d } },
        { id: 'buckel', name: 'Buckelwal', feld: ['#24474c', '#c9763f'], farben: { haut_hell: 0x1b4247, haut_mittel: 0x10272b, haut_signal: 0xa85a2a, container_petrol: 0x7e4a2c, haut_dunkel: 0x93a5a6 } }],
};
// Breite und Höhe des Rumpfs [m]: So weit außen und oben fliegen die Lackdrohnen
export const RUMPF = { l3: [6, 4.4], s8: [13, 8.4], w56: [16, 14.5] };
export const lackDef = (schiff, id) => (LACKE[schiff] || []).find(l => l.id === id) || (LACKE[schiff] || [])[0] || null;
// gespeicherter Lack eines Schiffs (st.shipLack); Unbekanntes gilt als Werkslack
export const lackVon = (st, schiff) => { const l = lackDef(schiff, ((st || {}).shipLack || {})[schiff]); return l ? l.id : null; };
