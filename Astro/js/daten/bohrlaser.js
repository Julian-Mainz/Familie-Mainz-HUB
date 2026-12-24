// Astro räumt auf – Bohrlaser der Bergbauschiffe als Daten und Rechnung, ohne three.js (Teil 13, T13-5; läuft auch in Node).
// Der Laser heizt eine ganze Erzader auf (alle Brocken eines Vorkommens). Im grünen Bereich reißt das Gestein sauber, zu kalt passiert wenig, zu heiß platzt die Ader und ein Teil der Ladung ist weg.
// Die Leistung regelt das Mausrad. Näher dran kommt mehr Hitze an, und je weiter der Riss ist, desto leichter wird das Gestein heiß: Man muss also nachregeln.
// Ein Schiff mit Bohrlaser hat in js/ships.js das Feld „bohrlaser“: { gelenk: Drehlager in Schiffskoordinaten, spitze: Meter bis zum Austritt, weite: Reichweite, kraft: Hitze, tempo: wie schnell es reißt, ausbeute: Erz je sauber gebrochener Ader gegenüber dem Handbohrer }

export const LASER = { stufe: 0.04, traege: 1.5, zeit: 6, jeBrocken: 0.6, kalt: 0.55, weich: 0.35, ferne: 0.4, geduld: 1.7, geplatzt: 0.4, saugWeit: 90, saugKegel: 0.55, treiben: 240 };
// Hitze von 0 bis 1 (1 = 1.600 °C). mitte und halb = grüner Bereich, haerte = so viel Leistung schluckt das Gestein
export const GESTEIN = {
    eisen: { mitte: 0.62, halb: 0.15, haerte: 0.85 }, kupfer: { mitte: 0.56, halb: 0.13, haerte: 0.75 }, titan: { mitte: 0.72, halb: 0.11, haerte: 1.1 },
    platin: { mitte: 0.66, halb: 0.09, haerte: 1.0 }, helium: { mitte: 0.46, halb: 0.075, haerte: 0.7 },
};
export const HITZE_GRAD = 1600;
export const gruen = erz => [GESTEIN[erz].mitte - GESTEIN[erz].halb, GESTEIN[erz].mitte + GESTEIN[erz].halb];
export const neueAder = (erz, brocken) => ({ erz, brocken, hitze: 0, riss: 0, ueber: 0 });
// Hitze, auf die sich das Gestein bei dieser Leistung (0 bis 1) und Entfernung (m) einpendelt
export const zielHitze = (a, leistung, d, S) => leistung * S.kraft * (1 - LASER.ferne * Math.min(1, d / S.weite)) * (1 + LASER.weich * a.riss) / GESTEIN[a.erz].haerte;
// Leistung, die das Gestein jetzt genau in der Mitte des grünen Bereichs hält
export const besteLeistung = (a, d, S) => Math.min(1, GESTEIN[a.erz].mitte / zielHitze(a, 1, d, S));
export const aderZeit = (brocken, S) => (LASER.zeit + LASER.jeBrocken * brocken) / S.tempo;
// Ein Schritt. leistung = 0: Laser aus. Gibt null, 'bruch' oder 'geplatzt' zurück
export function schritt(a, leistung, d, S, dt) {
    a.hitze += (zielHitze(a, leistung, d, S) - a.hitze) * (1 - Math.exp(-dt / LASER.traege)); const [u, o] = gruen(a.erz);
    if (leistung > 0) { const k = a.hitze > o ? 1 : a.hitze >= u ? 1 : a.hitze > u * LASER.kalt ? 0.2 : 0; a.riss = Math.min(1, a.riss + k * dt / aderZeit(a.brocken, S)); }
    a.ueber = a.hitze > o ? a.ueber + dt * (1 + 5 * (a.hitze - o)) : Math.max(0, a.ueber - dt);
    return a.ueber >= LASER.geduld ? 'geplatzt' : a.riss >= 1 ? 'bruch' : null;
}
export const bereich = a => { const [u, o] = gruen(a.erz); return a.hitze > o ? 'heiss' : a.hitze >= u ? 'gruen' : 'kalt'; };
// Wie viele Stück eine Ader bringt (stueck = Inhalt wie beim Handbohrer)
export const ausbeute = (stueck, art, S) => Math.round(stueck * (art === 'bruch' ? S.ausbeute : LASER.geplatzt));
// In lose Brocken aufteilen: fünf bis zwölf, zusammen genau n Stück
export function aufteilen(n) { const z = Math.max(1, Math.min(12, Math.max(5, Math.round(n / 8)), n)); return Array.from({ length: z }, (_, i) => Math.floor(n * (i + 1) / z) - Math.floor(n * i / z)); }
