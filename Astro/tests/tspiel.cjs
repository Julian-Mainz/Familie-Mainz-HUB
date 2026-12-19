// Spielablauf: Schrott fangen und abgeben, Wrack zerlegen, Schiff kaufen, starten, saugen, landen, Spielstand
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});
 // Fangen im Sektor 1
 const fang=await p.evaluate(async()=>{const G=ASTRO,s=G.world.sectors[0];G.player.pos.copy(s.center);G.player.vel.set(0,0,0);for(let i=0;i<20&&!s.built;i++)G.step(0.2);const list=s.sphere(G.player.pos,40,20);const got=G.tools.grab(s,list,40);return {built:s.built,got,bag:G.state.bag.n,total:G.state.total};});
 check(fang.got>0&&fang.bag===fang.got,'Schrott in Sektor 1 gefangen '+JSON.stringify(fang));
 const ab=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');const cr=G.state.credits;G.player.pos.copy(m.PORTS[0]);G.player.vel.set(0,0,0);for(let i=0;i<5;i++)G.step(0.05);return {bag:G.state.bag.n,plus:G.state.credits-cr};});
 check(ab.bag===0&&ab.plus>0,'Am Abgabeport verkauft '+JSON.stringify(ab));
 // Wrack zerlegen
 const wr=await p.evaluate(()=>{const G=ASTRO;G.wrecks.ensure();const w=G.wrecks.list.find(x=>x.sec===0);if(!w)return null;const cr=G.state.credits;G.wrecks.damage(w,w.hp+1);const seg=G.funde.list.filter(f=>f.art==='seg');seg.forEach(f=>G.funde.ziehen(f,0.2));for(let i=0;i<10;i++)G.step(0.05);return {id:w.id,weg:G.state.wrecks.includes(w.id),seg:seg.length,rest:G.funde.list.length,plus:G.state.credits-cr,soll:Math.floor(w.reward*1.3)};});
 check(wr&&wr.weg&&wr.seg>=4&&wr.rest===0&&wr.plus>=wr.soll-wr.seg,'Wrack zerlegt, Segmente geborgen, 130 % Prämie '+JSON.stringify(wr));
 // Schiff kaufen (über Luxx in der Station), starten, saugen, landen
 await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.state.credits+=300000;G.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 await p.evaluate(()=>{const I=ASTRO.interior;I.platz(...I.ausVorlage(28.4,48));ASTRO.step(0.1);});await p.keyboard.press('KeyE');await W(300);
 const kauf=await p.evaluate(async()=>{const b=document.querySelector('[data-shipbuy="k1"]');if(!b)return 'kein Knopf';b.click();await new Promise(r=>setTimeout(r,200));const G=ASTRO;return {ships:G.state.ships,sel:G.state.shipSel,at:G.state.shipAt,hs:G.interior.hangarShip.children.length};});
 check(kauf.ships&&kauf.ships.includes('k1')&&kauf.at==='hangar'&&kauf.hs===1,'K1 bei Luxx gekauft, steht im Hangar '+JSON.stringify(kauf));
 await p.keyboard.press('Escape');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.dialogOpen=false;document.querySelectorAll('#pause,#clicktip,#dialog,#radio').forEach(e=>e.hidden=true);const I=G.interior;I.platz(-144.5,296,0);G.step(0.1);});
 await p.keyboard.press('KeyE');await W(400);
 const st1=await p.evaluate(()=>({f:ASTRO.flying,i:ASTRO.inside,at:ASTRO.state.shipAt}));check(st1.f&&!st1.i&&st1.at==='space','Mit dem K1 gestartet '+JSON.stringify(st1));
 const saug=await p.evaluate(()=>{const G=ASTRO,F=G.flight,s=G.world.sectors[0];F.place(s.center.clone().add(new s.center.constructor(0,0,25)),0,0);G.player.yaw=0;G.player.pitch=0;G.player.vel.set(0,0,0);for(let i=0;i<20&&!s.built;i++)G.step(0.2);G.mouse.l=true;for(let i=0;i<60;i++)G.step(0.05);G.mouse.l=false;return {n:G.state.cargo.n,tank:+F.fuel.toFixed(3)};});
 check(saug.n>0&&saug.tank<1,'Saugdüse füllt den Laderaum, Tank sinkt '+JSON.stringify(saug));
 const land=await p.evaluate(async()=>{const G=ASTRO,F=G.flight,m=await import('./js/station.js');const cr=G.state.credits;F.place(m.DOCK.clone().add(new m.DOCK.constructor(0,0,0).copy(m.DOCK).setY(0).normalize().multiplyScalar(30)),0,0);G.player.vel.set(0,0,0);G.step(0.05);return {can:F.canLand(),cr};});
 await p.keyboard.press('KeyE');await p.evaluate(()=>{for(let i=0;i<80&&ASTRO.flying;i++)ASTRO.step(0.1);});await W(300);
 const nach=await p.evaluate(()=>({i:ASTRO.inside,f:ASTRO.flying,n:ASTRO.state.cargo.n,cr:ASTRO.state.credits,tank:ASTRO.flight.fuel,at:ASTRO.state.shipAt}));
 check(land.can&&nach.i&&!nach.f&&nach.n===0&&nach.cr>land.cr&&nach.tank===1&&nach.at==='hangar','Mit Landehilfe auf Pad C2 gelandet, Laderaum verkauft, vollgetankt '+JSON.stringify(nach));
 const sv=await p.evaluate(async()=>{const G=ASTRO,S=await import('./js/save.js');G.save&&G.save();S.store(G.state);const s=S.load();return {v:s.v,ships:s.ships,fuel:s.shipFuel};});
 check(sv.v===8&&sv.ships.includes('k1')&&sv.fuel.k1===1,'Spielstand mit Schiff und Tank '+JSON.stringify(sv));
 await ende();})();
