// Astro räumt auf – Teil 15 (T15-3): die Absturzstelle. Der alte Frachter „Kormoran“ ist in einen Krater gerutscht und in drei Teile zerbrochen. Ohne Grafik, läuft auch in Node.
// Hier steht, wo alles liegt: x und z in Metern ab der Mitte n der Stelle, y ist die Höhe über der glatten Kugel. Wie die Teile aussehen, baut werkstatt/absturz.py, ins Spiel bringt sie js/absturz.js.
// Der Boden gehört dazu: ein fester ebener Landeplatz, flach gedrückte Betten unter den Rumpfteilen und die Schleifspur. hoehe() rechnet das für js/daten/boden.js, GLSL dasselbe für js/gelaende.js. Beides kommt aus denselben Zahlen.
export const STELLE = {
    id: 'absturz', name: 'Absturzstelle', schiff: 'Kormoran', farbe: '#ff7a59',
    // Mitte der Stelle als Richtung vom Mittelpunkt des Planeten und die Achsen x und z dazu, alles im Rahmen des Depots
    n: [0.1848479480901747, 0.9275767395137625, 0.32470390881519995], a: [0.9827671321686617, -0.17446856553255707, -0.061069497869198124], c: [-0.000003979476548690575, -0.3303969006422873, 0.9438420885032275],
    weit: 260,                                                            // außerhalb davon ist der Boden unberührt (m)
    platz: { x: 12, z: 2, h: 2.4, r1: 32, r2: 45 },                       // Landeplatz: Mitte, Höhe, bis r1 eben, ab r2 wieder gewachsener Boden
    // Rumpfteile: Lage, Blick (Bug nach +z im Modell), Höhe des Betts, Anstieg längs und quer, das Bett reicht längs von l0 bis l1
    rumpf: [
        { id: 'heck', modell: 'kr_heck', x: -49.7, z: 52.2, gier: 3.0, h: 12.1, laengs: -0.02, quer: 0.12, l0: -21, l1: 1 },
        { id: 'mitte', modell: 'kr_mitte', x: -38, z: 12, gier: 2.65, h: 5.4, laengs: -0.04, quer: 0.08, l0: -14, l1: 14 },
        { id: 'bug', modell: 'kr_bug', x: -26, z: -34, gier: 3.25, h: 5.0, laengs: 0.07, quer: 0.07, l0: -5, l1: 8 },
    ],
    bett: { halb: 6.4, rand: 5 },                                         // halbe Breite der Betten und Übergang zum gewachsenen Boden
    spur: { P: [[-80, 176], [-50, 50], [-38, 12], [-27, -30]], tief: 1.7, breit: 8, wall: 0.85, wallAb: 10.5, wallBreit: 4.5, z0: 100, z1: 166 },   // Schleifspur: Verlauf, Tiefe, halbe Breite, aufgeworfener Rand; zwischen z0 und z1 fängt sie an
};
// Teile zum Zerlegen: Modell, Name, Lage und Blick, neigt = Neigung um x und z, lv = Stufe wie bei Wracks im All, hp = Zähigkeit, panzer = erst mit einer Sprengladung knacken, seg = Form der Segmente
export const TEILE = [
    { m: 'kr_t_triebwerk', name: 'Triebwerk der Kormoran', x: -62, z: 84, gier: 0.7, lv: 7, hp: 1.5, seg: 'stufe' },
    { m: 'kr_t_tank', name: 'Sauerstofftank', x: -29, z: 36, gier: 1.2, lv: 7, hp: 1.3, panzer: true, seg: 'tank' },
    { m: 'kr_t_tresor', name: 'Tresorcontainer', x: -52, z: -8, gier: 0.6, lv: 7, hp: 1.6, panzer: true, seg: 'modul' },
    { m: 'kr_t_container', name: 'Frachtcontainer', x: -22, z: 14, gier: 1.9, lv: 6, hp: 0.9, seg: 'modul' },
    { m: 'kr_t_blau', name: 'Frachtcontainer', x: -47.5, z: 30, gier: 0.3, lv: 6, hp: 0.9, seg: 'modul' },
    { m: 'kr_t_offen', name: 'Aufgeplatzter Container', x: -21, z: -12, gier: 2.5, lv: 6, hp: 0.7, seg: 'modul' },
    { m: 'kr_t_platte', name: 'Rumpfplatte', x: -31, z: 58, gier: 2.2, lv: 6, hp: 0.6, seg: 'kapsel' },
    { m: 'kr_t_platte', name: 'Rumpfplatte', x: -44, z: -30, gier: 0.4, lv: 6, hp: 0.6, seg: 'kapsel' },
    { m: 'kr_t_kran', name: 'Ladekran', x: -24, z: 25, gier: 4.4, lv: 6, hp: 1.1, seg: 'sonde' },
    { m: 'kr_t_mast', name: 'Funkmast', x: -10, z: -40, gier: 1.0, lv: 6, hp: 0.7, seg: 'sat' },
    { m: 'kr_t_container', name: 'Frachtcontainer', x: -64, z: 34, gier: 1.3, lv: 6, hp: 0.9, seg: 'modul' },
    { m: 'kr_t_offen', name: 'Aufgeplatzter Container', x: -37, z: 74, gier: 5.6, lv: 6, hp: 0.7, seg: 'modul' },
];
// Loser Schrott: lag schon da, der Kescher reicht. [x, z]
export const LOSE = [[-33, 30], [-41, 34], [-18, 2], [-26, 4], [-55, 14], [-51, 2], [-34, -14], [-41, -16], [-14, -22], [-22, -52], [-38, 45], [-57, 72], [-44, 88], [-60, 104], [-19, 34], [-12, -31]];
export const LOSE_WERT = [2200, 5200], NEU = 3600, RUHE = 350;            // Wert je Stück (★), nach so vielen Sekunden liegt Neues frei, aber nie näher als RUHE Meter vor Astros Augen
// Funde für den Schauraum (Texte in js/daten/gebiete.js): in welchem Rumpfteil sie liegen, Lage darin (x, y, z), Blick. teil = liegt erst frei, wenn dieses Teil zerlegt ist
export const FUNDORTE = {
    flugschreiber: { modell: 'kr_f_schreiber', rumpf: 'bug', p: [2.6, 0.42, 9.0], gier: 0.5, label: 'Flugschreiber ausbauen' },
    schiffsglocke: { modell: 'kr_f_glocke', rumpf: 'heck', p: [1.4, 0.02, -7.6], gier: 2.6, label: 'Schiffsglocke mitnehmen' },
    winkekatze: { modell: 'kr_f_katze', teil: 2, p: [0, 0.02, 0], gier: 0.8, label: 'Goldene Winkekatze mitnehmen' },
};

const weich = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, R = 24000, { n, a, c, spur: S, platz: P, bett: B, rumpf } = STELLE, buckel = x => { const k = Math.max(0, 1 - x * x); return k * k; };
// Richtung (Länge 1) → Meter auf der Stelle, null = zu weit weg
export function lage(x, y, z) { const d = x * n[0] + y * n[1] + z * n[2]; if (d < 0.9999) return null; return [(x * a[0] + y * a[1] + z * a[2]) * R, (x * c[0] + y * c[1] + z * c[2]) * R]; }
// Meter auf der Stelle → Richtung
export function richtung(x, z) { const X = x / R, Z = z / R, k = Math.sqrt(1 - X * X - Z * Z); return { x: n[0] * k + a[0] * X + c[0] * Z, y: n[1] * k + a[1] * X + c[1] * Z, z: n[2] * k + a[2] * X + c[2] * Z }; }
export function zurSpur(x, z) { let d = 1e9; for (let i = 0; i < S.P.length - 1; i++) { const [ax, az] = S.P[i], bx = S.P[i + 1][0] - ax, bz = S.P[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))); d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return d; }
// Stelle → Achsen eines Rumpfteils: [quer, längs]
export const imRumpf = (q, x, z) => { const s = Math.sin(q.gier), k = Math.cos(q.gier), dx = x - q.x, dz = z - q.z; return [dx * k - dz * s, dx * s + dz * k]; };
export const bettHoehe = (q, u, l) => q.h + q.laengs * l + q.quer * u;
// Höhe des Bodens an der Stelle, h = gewachsener Boden
export function hoehe(h, x, z) {
    if (x * x + z * z > STELLE.weit ** 2) return h; const d = zurSpur(x, z), an = 1 - weich(S.z0, S.z1, z); if (an > 0) h += an * (S.wall * buckel((d - S.wallAb) / S.wallBreit) - S.tief * buckel(d / S.breit));
    for (const q of rumpf) { const [u, l] = imRumpf(q, x, z), e = Math.hypot(Math.max(0, Math.abs(u) - B.halb), Math.max(0, q.l0 - l, l - q.l1)); if (e < B.rand) h += (bettHoehe(q, u, l) - h) * (1 - weich(0, B.rand, e)); }
    const w = Math.hypot(x - P.x, z - P.z); return w < P.r2 ? h + (P.h - h) * (1 - weich(P.r1, P.r2, w)) : h;
}
// Liegt hier etwas, das keine großen Steine verträgt? r = Radius des Steins
export function geraeumt(x, z, r) {
    if (Math.hypot(x - P.x, z - P.z) < P.r1 + 3 + r) return true; for (const q of rumpf) { const [u, l] = imRumpf(q, x, z); if (Math.abs(u) < B.halb + 1 + r && l > q.l0 - 2 - r && l < q.l1 + 9 + r) return true; }
    return zurSpur(x, z) < 8 && r > 0.25 || r > 0.5 && Math.hypot(x + 38, z - 20) < 85;
}
const f = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };
// Dasselbe für die Grafikkarte. stelleSpur = Tiefe der Schleifspur (auch für ihr Licht), stelleBoden = fertige Höhe, eb = so glatt ist es dort
export const GLSL = `float stBuckel(float x){ float k = max(0., 1. - x * x); return k * k; }
float stSeg(vec2 p, vec2 a, vec2 b){ b -= a; p -= a; return length(p - b * clamp(dot(p, b) / dot(b, b), 0., 1.)); }
float stSpurWeg(vec2 p){ return ${S.P.slice(1).reduce((s, q, i) => { const g = `stSeg(p, vec2(${f(S.P[i][0])}, ${f(S.P[i][1])}), vec2(${f(q[0])}, ${f(q[1])}))`; return s ? `min(${s}, ${g})` : g; }, '')}; }
float stelleSpur(vec2 p){ float d = stSpurWeg(p); return (1. - smoothstep(${f(S.z0)}, ${f(S.z1)}, p.y)) * (${f(S.wall)} * stBuckel((d - ${f(S.wallAb)}) / ${f(S.wallBreit)}) - ${f(S.tief)} * stBuckel(d / ${f(S.breit)})); }
float stelleBett(vec2 p, vec2 o, vec2 dreh, vec3 ebene, vec2 l01, inout float h){ p -= o; vec2 q = vec2(p.x * dreh.y - p.y * dreh.x, p.x * dreh.x + p.y * dreh.y);
  float w = 1. - smoothstep(0., ${f(B.rand)}, length(vec2(max(0., abs(q.x) - ${f(B.halb)}), max(0., max(l01.x - q.y, q.y - l01.y))))); h = mix(h, ebene.x + ebene.y * q.y + ebene.z * q.x, w); return w; }
float stelleBoden(float h, vec2 p, out float eb){ h += stelleSpur(p); eb = 0.;
${rumpf.map(q => `  eb = max(eb, .55 * stelleBett(p, vec2(${f(q.x)}, ${f(q.z)}), vec2(${f(Math.sin(q.gier))}, ${f(Math.cos(q.gier))}), vec3(${f(q.h)}, ${f(q.laengs)}, ${f(q.quer)}), vec2(${f(q.l0)}, ${f(q.l1)}), h));`).join('\n')}
  float w = 1. - smoothstep(${f(P.r1)}, ${f(P.r2)}, length(p - vec2(${f(P.x)}, ${f(P.z)}))); eb = max(eb, w * .8); return mix(h, ${f(P.h)}, w); }
`;
