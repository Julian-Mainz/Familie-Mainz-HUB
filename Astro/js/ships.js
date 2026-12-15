// Astro räumt auf – Schiffe im Schauraum von Luxx (noch nicht kaufbar): Kehrfix K1, Bergungsschlepper B7, Müllfrachter MF-40.
import * as THREE from '../three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/geometries/RoundedBoxGeometry.js';
import { pbr } from './gfx.js';

export const SHIPS = [
    { id: 'k1', name: 'Kehrfix K1', price: 250000, specs: [['Laderaum', '2.500 Teile'], ['Tempo', '45 m/s'], ['Saugdüse', 'eingebaut'], ['Besatzung', '1']], text: 'Der kleine Flitzer für Einsteiger. Vorne eine Saugdüse, unten ein Laderaum – nie wieder mit dem Rucksack zurückfliegen.' },
    { id: 'b7', name: 'Bergungsschlepper B7', price: 1200000, specs: [['Laderaum', '8.000 Teile'], ['Tempo', '35 m/s'], ['Greifarme', '2'], ['Schneidlaser', 'eingebaut']], text: 'Zwei Greifarme, ein dicker Laser, Scheinwerfer: zerlegt Wracks, bevor du „Rumms“ sagen kannst.' },
    { id: 'mf40', name: 'Müllfrachter MF-40', price: 5000000, specs: [['Laderaum', '40.000 Teile'], ['Tempo', '28 m/s'], ['Container', '3'], ['Andockklammern', '4']], text: 'Das Arbeitstier für die großen Sektoren. Drei Container, vier Triebwerke, null Kompromisse.' },
];

function mats() {
    return { weiss: pbr('lack', { repeat: 0.6, ao: true, color: 0xeef0f2 }), orange: pbr('lack', { repeat: 0.6, ao: true, color: 0xe07a2a }), grau: pbr('lack', { repeat: 0.6, ao: true, color: 0x4b5563 }), gelb: pbr('lack', { repeat: 0.6, ao: true, color: 0xe0b43a }),
        blau: pbr('lack', { repeat: 0.6, ao: true, color: 0x2f5fa8 }), metall: pbr('metall', { repeat: 1, env: 1.2 }), dunkel: pbr('metall', { repeat: 1, color: 0x2f343b }), warn: pbr('warn', { repeat: 1 }), folie: pbr('folie', { repeat: 1, color: 0xdcae55 }),
        glas: new THREE.MeshStandardMaterial({ color: 0x0b1626, metalness: 0.9, roughness: 0.05, envMapIntensity: 2, emissive: 0x16324f, emissiveIntensity: 0.4 }),
        duese: new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0x7cc4ff, emissiveIntensity: 3 }), licht: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff4dd, emissiveIntensity: 4 }) };
}
function engine(M, r, len) {
    const g = new THREE.Group(), o = (geo, m, p, rot) => { const x = new THREE.Mesh(geo, m); if (p) x.position.set(...p); if (rot) x.rotation.set(...rot); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
    o(new THREE.CylinderGeometry(r, r * 0.95, len, 24), M.grau, [0, 0, 0], [Math.PI / 2, 0, 0]);
    o(new THREE.LatheGeometry([new THREE.Vector2(r * 0.6, 0), new THREE.Vector2(r * 0.8, -r * 0.6), new THREE.Vector2(r * 1.05, -r * 1.3)], 24), M.dunkel, [0, 0, -len / 2], [-Math.PI / 2, 0, 0]);
    o(new THREE.CircleGeometry(r * 0.75, 24), M.duese, [0, 0, -len / 2 - r * 0.2], [0, Math.PI, 0]);
    o(new THREE.TorusGeometry(r * 1.01, r * 0.06, 8, 24), M.metall, [0, 0, len * 0.3]);
    return g;
}
export function buildShip(id) {
    const M = mats(), g = new THREE.Group(), o = (geo, m, p, rot, s) => { const x = new THREE.Mesh(geo, m); if (p) x.position.set(...p); if (rot) x.rotation.set(...rot); if (s) x.scale.set(...s); x.castShadow = x.receiveShadow = true; g.add(x); return x; };
    if (id === 'k1') {
        const prof = [[0, 4.6], [0.6, 4.3], [1.15, 3.4], [1.4, 2], [1.45, 0], [1.35, -2.2], [1.0, -3.2], [0, -3.4]].map(([r, y]) => new THREE.Vector2(r, y));
        o(new THREE.LatheGeometry(prof, 40), M.weiss, [0, 1.6, 0], [Math.PI / 2, 0, 0], [1, 1, 0.85]);
        o(new THREE.SphereGeometry(1.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.2), M.glas, [0, 2.3, 2.4], [-0.3, 0, 0], [1, 0.7, 1.4]);
        o(new RoundedBoxGeometry(2.2, 1.1, 3.6, 3, 0.25), M.orange, [0, 0.55, -0.4]);
        o(new THREE.BoxGeometry(2.3, 0.15, 3.7), M.warn, [0, 0.05, -0.4]);
        const noz = o(new THREE.LatheGeometry([new THREE.Vector2(0.35, 0), new THREE.Vector2(0.45, 0.4), new THREE.Vector2(0.8, 0.9)], 24), M.metall, [0, 1.2, 5.3], [Math.PI / 2, 0, 0]);
        o(new THREE.TorusGeometry(0.8, 0.05, 8, 32), M.duese, [0, 1.2, 6.2]);
        [-1, 1].forEach(s => { o(new THREE.BoxGeometry(2.2, 0.12, 1.6), M.weiss, [s * 2.1, 1.5, -1.6], [0, 0, s * -0.08]); const e = engine(M, 0.42, 2); e.position.set(s * 3.2, 1.5, -2); g.add(e);
            o(new THREE.BoxGeometry(0.12, 0.9, 0.12), M.dunkel, [s * 0.9, -0.3, 1.2]); o(new THREE.BoxGeometry(0.12, 0.9, 0.12), M.dunkel, [s * 0.9, -0.3, -2]); o(new THREE.BoxGeometry(0.25, 0.08, 4), M.dunkel, [s * 0.9, -0.75, -0.4]); });
        o(new THREE.BoxGeometry(0.1, 1.2, 1.2), M.orange, [0, 2.7, -2.6]);
    }
    if (id === 'b7') {
        o(new RoundedBoxGeometry(4.2, 3, 7, 4, 0.5), M.grau, [0, 1.9, 0]);
        o(new RoundedBoxGeometry(3.4, 1.4, 2.6, 3, 0.4), M.gelb, [0, 3.6, 1.6]);
        o(new RoundedBoxGeometry(3.0, 0.9, 0.2, 2, 0.1), M.glas, [0, 3.7, 2.92]);
        o(new THREE.BoxGeometry(4.3, 0.5, 0.3), M.warn, [0, 0.7, 3.5]); o(new THREE.BoxGeometry(4.3, 0.5, 0.3), M.warn, [0, 0.7, -3.5]);
        [-1, 1].forEach(s => {
            const arm = new THREE.Group(); arm.position.set(s * 1.5, 1.6, 3.6); g.add(arm);
            const a = (geo, m, p, r) => { const x = new THREE.Mesh(geo, m); if (p) x.position.set(...p); if (r) x.rotation.set(...r); x.castShadow = true; arm.add(x); return x; };
            a(new THREE.SphereGeometry(0.45, 20, 14), M.dunkel); a(new THREE.BoxGeometry(0.45, 0.45, 2.6), M.gelb, [0, 0, 1.3]); a(new THREE.SphereGeometry(0.35, 16, 12), M.dunkel, [0, 0, 2.6]);
            a(new THREE.BoxGeometry(0.35, 0.35, 2), M.gelb, [-s * 0.4, 0, 3.4], [0, -s * 0.5, 0]);
            for (let f = 0; f < 2; f++) a(new THREE.BoxGeometry(0.12, 0.6, 0.9), M.metall, [-s * 0.9, (f ? 0.25 : -0.25), 4.3], [0, -s * 0.9, 0]);
            const e = engine(M, 0.7, 2.6); e.position.set(s * 1.4, 1.9, -4.6); g.add(e);
            o(new THREE.CylinderGeometry(0.22, 0.28, 0.4, 20), M.dunkel, [s * 1.7, 3.3, 3.55], [Math.PI / 2, 0, 0]); o(new THREE.CircleGeometry(0.2, 20), M.licht, [s * 1.7, 3.3, 3.76]);
        });
        o(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), M.metall, [1.2, 4.9, 0.6]); o(new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, 1), M.weiss, [-1, 4.4, 0.4]);
    }
    if (id === 'mf40') {
        o(new RoundedBoxGeometry(4.4, 3.6, 4, 4, 0.6), M.weiss, [0, 2.4, 7.6]);
        o(new RoundedBoxGeometry(3.8, 1.2, 0.2, 2, 0.1), M.glas, [0, 3.1, 9.62]);
        o(new THREE.BoxGeometry(1.2, 1.2, 18), M.dunkel, [0, 1.6, -1]);
        [['blau', 3.6], ['orange', -1.2], ['weiss', -6]].forEach(([c, z]) => { o(new RoundedBoxGeometry(4.6, 3.8, 4.4, 2, 0.15), M[c], [0, 2.4, z]); o(new THREE.BoxGeometry(4.7, 0.3, 4.5), M.dunkel, [0, 4.35, z]); });
        [[-1.4, 1.2], [1.4, 1.2], [-1.4, 3.6], [1.4, 3.6]].forEach(([x, y]) => { const e = engine(M, 0.75, 2.4); e.position.set(x, y, -10); g.add(e); });
        [-1, 1].forEach(s => { o(new THREE.BoxGeometry(0.3, 0.3, 1), M.dunkel, [s * 2.4, 3.8, 8]); o(new THREE.CircleGeometry(0.15, 16), M.licht, [s * 2.0, 3.9, 9.63]); });
        o(new THREE.BoxGeometry(4.5, 0.35, 0.3), M.warn, [0, 0.62, 9.5]);
    }
    g.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
    return g;
}
