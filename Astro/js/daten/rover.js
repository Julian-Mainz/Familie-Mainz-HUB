// Astro räumt auf – Teil 15 (T15-5): der Geländerover „Steinbock G6“ von Eisenhart Industrie, alle Maße und Grenzwerte. Läuft auch in Node (tests/twirtschaft.mjs).
// Maße in Metern wie im Modell (werkstatt/rover.py): Bug zeigt nach +z, der Fahrer sitzt bei +x, also links.
import { sauber, stueckIn, KISTE } from './erz.js';

export const ROVER = {
    name: 'Steinbock G6', preis: 450000, kisten: 12,
    laderaum: 8000, laenge: 20,                                              // so groß muss der Laderaum (Teile) und das Schiff (m) sein, damit er hineinpasst
    weit: 3000, zuFuss: 400,                                                 // so weit fährt er vom Schiff weg, so weit darf Astro sich dort draußen von ihm entfernen
    tempo: 15, schnell: 23, zurueck: 6, zug: 6.5, bremse: 11, steil: 0.85,   // m/s, m/s², steiler (Höhe durch Weg) kommt er nicht hinauf
    laden: 7, umsteigen: 4.2,                                                // Abstand: Kisten vom Anzug auf die Pritsche; Einsteigen
};
export const ACHSEN = [2.1, -0.8, -2.4], SPUR = 1.38, RADIUS = 0.62, LAGER = [0.66, 0.9], NABE = [0.48, -0.28], SITZ = [0.5, 2.15, 0.7], LENKRAD = [0.5, 1.7, 1.36], PRITSCHE = { z: [-3.2, -0.32], y: 1.5 };
export const HAELFTE = [1.72, 3.35];                                         // halbe Breite und Länge mit Rädern

// Passt er in dieses Schiff? d = Eintrag aus SHIPS
export const passt = d => !!d && d.cargo >= ROVER.laderaum && !!d.kollision && d.kollision.laenge >= ROVER.laenge;
// Spielstand: { hat: gekauft, erz: { eisen: Stück, … } }. Zu viel Erz (veränderter Spielstand) wird gekürzt
export function roverSauber(r) {
    const o = r && typeof r === 'object' && !Array.isArray(r) ? r : {}, erz = sauber(o.erz), hat = o.hat === true || o.hat === 1; let zu = stueckIn(erz) - (hat ? ROVER.kisten * KISTE.stueck : 0); if (zu > 0) for (const id of Object.keys(erz)) { const k = Math.min(erz[id], zu); erz[id] -= k; zu -= k; } return { hat, erz };
}
// Wo er steht: { x, z, gier } in den Metern des Landeplatzes, sonst null
export function platzSauber(p) { if (!p || typeof p !== 'object') return null; const [x, z, gier] = [p.x, p.z, p.gier].map(Number); return [x, z, gier].every(Number.isFinite) && Math.hypot(x, z) <= ROVER.weit + 50 ? { x, z, gier } : null; }
