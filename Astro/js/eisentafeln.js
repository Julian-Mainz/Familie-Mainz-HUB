// Astro räumt auf – Anzeigetafeln an der Raffinerie (Teil 13): Verkaufstafeln von Eisenhart Industrie (am Sockel und am Landeplatz mit Knöpfen für Kauf und Probeflug) und die Tafel der Schmelzmeisterei.
// Malt nur, alle Werte kommen von außen. Lage der Rahmen: TAFELN in werkstatt/raffinerie_innen.py, hier dieselben Zahlen: Mitte, Drehung um y, Größe in Metern.
export const TAFELN = {
    meissel: [[31.1, 4.0, 7.0], Math.PI / 2, [4.2, 2.5]], rammbock: [[31.1, 4.0, 1.0], Math.PI / 2, [4.2, 2.5]],
    sockel: [[46.2, 1.75, 8.4], 0.35, [1.9, 1.15]], stand: [[57, 1.75, 38.2], Math.PI, [1.9, 1.15]], stand_r40: [[35.8, 1.75, 37.2], Math.PI, [1.9, 1.15]],      // stand… = Aufsteller am Landeplatz EISENHART (standBauen in js/raffinerie.js)
    schmelze: [[23.55, 2.25, -14.72], 0, [3.4, 1.95]],
};
const A = '#ffb02e', M = '#a8782c', D = '#3a2a12', G = '#0b0805', W = '#ffe9c4', K = '#ff7a2a', OK = '#8fd14f';
const F = (g, h) => `${g} ${Math.max(8, Math.round(h))}px "Segoe UI", system-ui, sans-serif`;
const text = (c, t, x, y, h, farbe = W, g = 700, wo = 'left', breit) => { c.fillStyle = farbe; c.font = F(g, h); c.textAlign = wo; c.textBaseline = 'middle'; c.fillText(t, x, y, breit); c.textAlign = 'left'; };
function grund(c, w, h, titel, rechts) {
    c.fillStyle = G; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,176,46,.07)'; c.lineWidth = 1; for (let x = 0; x < w; x += h / 16) { c.beginPath(); c.moveTo(x, h * .13); c.lineTo(x, h); c.stroke(); } for (let y = h * .13; y < h; y += h / 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = A; c.fillRect(0, 0, w, h * .13); text(c, titel, w * .025, h * .07, h * .09, G, 800); if (rechts) text(c, rechts, w * .975, h * .072, h * .062, G, 700, 'right', w * .56);
}
// Umrisse in Metern aus den Modellen: [Farbe, Punkte …]; Seitenansicht, Bug rechts
const RISSE = {
    meissel: { mitte: [0, 3.6], breit: 27, teile: [
        ['r', [-6.2, 1.9], [5.6, 1.9], [6.4, 2.6], [6.4, 4.2], [5.2, 6.1], [-5, 6.1], [-6.2, 5]], ['r', [4.2, 2.7], [8.6, 2.7], [9.4, 3.4], [8.8, 5.8], [4.6, 5.8]], ['g', [6.4, 3.6], [9.1, 3.6], [8.6, 5.4], [6.2, 5.4]],
        ['r', [-11.6, 1.8], [-6.2, 1.8], [-6.2, 5.2], [-11.6, 5.2]], ...[0, 1, 2, 3, 4].map(i => ['k', [-11.3 + i, 2.1], [-10.45 + i, 2.1], [-10.45 + i, 3.2], [-11.3 + i, 3.2]]), ...[0, 1, 2, 3, 4].map(i => ['k', [-11.3 + i, 3.4], [-10.45 + i, 3.4], [-10.45 + i, 4.5], [-11.3 + i, 4.5]]),
        ['b', [5, 3.2], [8.2, 3.2], [12.2, 2.9], [8.2, 1.9], [5, 1.9]], ['r', [-10, 5.3], [-4.6, 5.3], [-4, 4.6], [-4, 3], [-10.8, 3], [-10.8, 4.6]], ['r', [-7.4, 1.8], [-7, 1.8], [-7, .3], [-6.4, 0], [-8, 0], [-7.4, .3]], ['r', [3.4, 1.8], [3.8, 1.8], [3.8, .3], [4.4, 0], [2.8, 0], [3.4, .3]]] },
    rammbock: { mitte: [0, 5.6], breit: 44, teile: [
        ['r', [-17.6, 2], [-4, 2], [-4, 6.9], [-17.6, 6.9]], ...Array.from({ length: 30 }, (_, i) => { const z = -5.6 - Math.floor(i / 3) * 1.18, y = 2.4 + (i % 3) * 1.45; return ['k', [z, y], [z + 1, y], [z + 1, y + 1.2], [z, y + 1.2]]; }),
        ['r', [-4, 1.9], [9.4, 1.9], [12.2, 1.4], [12.2, 7.1], [9.4, 6.9], [5.2, 9], [-4, 9]], ['r', [3.3, 7], [12, 7], [12.8, 9.7], [11.4, 10.3], [3.3, 10.3]], ['g', [6, 8], [12, 8], [12.5, 9.6], [6, 9.6]], ['g', [-3, 6.5], [-1.5, 6.5], [-1.5, 7.5], [-3, 7.5]], ['g', [-1.1, 6.5], [.4, 6.5], [.4, 7.5], [-1.1, 7.5]],
        ['b', [12.4, 1.3], [18, 1.3], [20, 2.8], [20, 5.6], [18.6, 7.4], [12.4, 7.4]], ['r', [-17.7, 7], [-5.9, 7], [-4.6, 7.6], [-4.6, 9.5], [-5.9, 10.2], [-17.7, 10.2]], ['r', [-19.7, 7.3], [-17.7, 7.5], [-17.7, 9.6], [-19.7, 9.8]],
        ...[-15.6, -8.3, 7].map(z => ['r', [z - .4, 1.9], [z + .4, 1.9], [z + .4, .4], [z + 1.1, 0], [z - 1.1, 0], [z - .4, .4]])] },
};
function riss(c, name, x, y, w, h, matt) {
    const R = RISSE[name], s = Math.min(w / R.breit, h / (R.breit * .34)), P = ([a, b]) => [x + w / 2 + (a - R.mitte[0]) * s, y + h / 2 - (b - R.mitte[1]) * s]; c.lineJoin = 'round';
    for (const [art, ...p] of R.teile) { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...P(q))); c.closePath(); c.fillStyle = { r: '#1c140a', k: matt ? '#1c140a' : '#4a3414', g: '#5b4a2a', b: matt ? '#1c140a' : '#6b2f10' }[art]; c.fill(); c.strokeStyle = matt ? M : art === 'b' ? K : A; c.lineWidth = Math.max(1.5, h * .008); if (matt) c.setLineDash([h * .03, h * .02]); c.stroke(); c.setLineDash([]); }
    const y1 = y + h * .97, a = P([-R.breit * .45, 0])[0], b = P([R.breit * .45, 0])[0]; c.strokeStyle = M; c.lineWidth = 2; c.beginPath(); c.moveTo(a, y1); c.lineTo(b, y1); c.moveTo(a, y1 - h * .04); c.lineTo(a, y1 + h * .04); c.moveTo(b, y1 - h * .04); c.lineTo(b, y1 + h * .04); c.stroke();
}
function knopf(c, k, h, ueber, druck) {
    const an = k.an !== false, voll = an && (k.voll || druck); c.fillStyle = voll ? ueber ? '#ffd080' : A : an && ueber ? '#4a3414' : '#171007'; c.fillRect(k.x, k.y, k.w, k.h); c.strokeStyle = an ? A : D; c.lineWidth = ueber && an ? 6 : 3; c.strokeRect(k.x, k.y, k.w, k.h);
    text(c, k.text, k.x + k.w / 2, k.y + k.h * .53, h * .07, voll ? G : an ? W : M, 800, 'center', k.w * .92);
}
const MALEN = {
    // v = { titel, zeile, laenge, werte: [[Name, Wert] …], preis, status, knoepfe: statt der Fußzeile [{ id, x, y, w, h, text, an, voll }], ueber und druck = id des Knopfs unter dem Blick }
    schiff(c, w, h, v, name) {
        const K = v.knoepfe, o = K ? .055 : 0; grund(c, w, h, v.titel, v.zeile); riss(c, name, w * .04, h * .17, w * .92, h * (.42 - o), v.matt); if (v.laenge) { c.fillStyle = G; c.fillRect(w * .44, h * (.54 - o), w * .12, h * .07); text(c, v.laenge, w * .5, h * (.577 - o), h * .055, W, 700, 'center'); }
        (v.werte || []).forEach(([n, t], i) => { const x = w * (.04 + (i % 3) * .32), y = h * (.67 - o + Math.floor(i / 3) * .125); text(c, n, x, y, h * .042, M, 600); text(c, t, x, y + h * .055, h * .062, W, 700, 'left', w * .3); });
        if (K) { for (const k of K) knopf(c, k, h, v.ueber === k.id, v.druck === k.id); return; }
        c.fillStyle = v.matt ? D : A; c.fillRect(0, h * .905, w, h * .095); text(c, v.status, w * .025, h * .955, h * .058, v.matt ? A : G, 800); text(c, v.preis || '', w * .975, h * .955, h * .068, v.matt ? A : G, 800, 'right');
    },
    // v = { auftraege: [{ name, farbe, menge, anteil 0..1, rest } …], frei }
    schmelze(c, w, h, v) {
        grund(c, w, h, 'SCHMELZAUFTRÄGE', `${v.auftraege.filter(Boolean).length} / ${v.oefen} Öfen`);
        for (let i = 0; i < v.oefen; i++) { const y = h * (.18 + i * .27), a = v.auftraege[i]; c.fillStyle = '#171007'; c.fillRect(w * .025, y, w * .95, h * .235); c.fillStyle = a ? a.farbe : D; c.fillRect(w * .025, y, w * .014, h * .235); text(c, `OFEN ${i + 1}`, w * .06, y + h * .055, h * .045, M, 700);
            if (!a) { text(c, 'FREI', w * .06, y + h * .15, h * .09, M, 800); continue; }
            text(c, a.name, w * .06, y + h * .135, h * .085, W, 800); text(c, a.menge, w * .4, y + h * .135, h * .06, W, 600); text(c, a.anteil >= 1 ? 'FERTIG' : a.rest, w * .955, y + h * .135, h * .08, a.anteil >= 1 ? OK : A, 800, 'right');
            const n = 40, s = w * .895 / n; for (let k = 0; k < n; k++) { c.fillStyle = k < a.anteil * n ? a.anteil >= 1 ? OK : K : D; c.fillRect(w * .06 + k * s, y + h * .19, s * .75, h * .025); } }
    },
};
export function maleTafel(canvas, name, v) { const c = canvas.getContext('2d'); if (name === 'schmelze') MALEN.schmelze(c, canvas.width, canvas.height, v); else MALEN.schiff(c, canvas.width, canvas.height, v, v.riss || 'meissel'); }
