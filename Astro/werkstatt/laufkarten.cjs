// Misst alle Laufkarten neu und schreibt js/daten/laufkarten.js. Aufruf im Ordner über Astro/: python3 -m http.server 8210, dann node Astro/werkstatt/laufkarten.cjs [name …]
// Namen: werft, raffinerie, handel, schiff_<id>. Ohne Namen alle. Muss laufen, wenn sich ein Außenmodell, eine Halle oder ein Aufsteller ändert.
const fs = require('fs'), path = require('path'), { start } = require('../tests/kopf.cjs'), ZIEL = path.join(__dirname, '../js/daten/laufkarten.js');
(async () => {
    const { p, b } = await start('high'); await p.click('#b-play'); await p.evaluate(() => { const G = ASTRO; G.player.locked = true; G.paused = false; G.state.intro = true; }); const nur = process.argv.slice(2), alt = fs.existsSync(ZIEL) ? JSON.parse((fs.readFileSync(ZIEL, 'utf8').match(/KARTEN = (\{[\s\S]*\});/) || [0, '{}'])[1]) : {};
    const namen = await p.evaluate(async () => { const { SHIPS } = await import('./js/ships.js'); return ['werft', 'raffinerie', 'handel', ...SHIPS.filter(s => s.id !== 'eigen').map(s => 'schiff_' + s.id)]; }), neu = {};
    for (const n of namen) {
        if (nur.length && !nur.includes(n)) { if (alt[n]) neu[n] = alt[n]; continue; } const t = Date.now();
        neu[n] = await p.evaluate(async n => { const V = await import('./werkstatt/vermessen.js'); return V.messen(ASTRO, n); }, n); console.log(n, neu[n].w + ' × ' + neu[n].h, Math.round(neu[n].d.length / 1024) + ' KB', Date.now() - t + ' ms');
    }
    fs.writeFileSync(ZIEL, `// Automatisch erzeugt von werkstatt/laufkarten.cjs, nicht von Hand ändern. Bedeutung: js/kern/laufkarte.js\nexport const KARTEN = {\n${Object.entries(neu).map(([n, k]) => `"${n}":${JSON.stringify(k)}`).join(',\n')}\n};\n`); console.log('geschrieben', Math.round(fs.statSync(ZIEL).size / 1024) + ' KB'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
