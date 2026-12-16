// Station außen (Schritt 3): Teile laut Bauplan, Kollision, Schleuse am Schleusenmodul
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});
 const tl=await p.evaluate(async()=>{const D=await import('./js/daten/station.js'),n={};ASTRO.station.teile.forEach(t=>n[t.art]=(n[t.art]||0)+1);return {n,fehl:Object.entries(D.BAUPLAN).filter(([k,v])=>n[k]!==v).map(([k,v])=>k+':'+(n[k]||0)+'/'+v)};});
 check(tl.fehl.length===0,'Alle Teile laut Bauplan '+JSON.stringify(tl.n));
 const kol=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),S=ASTRO.station,g=S.group,v=new T.Vector3();const test=(x,y,z)=>{const w=g.localToWorld(new T.Vector3(x,y,z)),q=w.clone();S.collide(q,v.set(0,0,0),0.6);return +q.distanceTo(w).toFixed(2);};
  const a=30*Math.PI/180;return {speiche30:test(0,Math.sin(a)*45,Math.cos(a)*45),speiche270:test(0.5,-40,0),schleusenmodul:test(22,0.5,0),antennenmodul:test(-22,0.5,0),ring:test(0.5,71,0),solar:test(40,24.5,-36)};});
 check(Object.values(kol).every(d=>d>1),'Kollision an Speichen, Modulen, Ring, Solar '+JSON.stringify(kol));
 const al=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');const out=m.AIRLOCK.clone().setY(0).normalize();G.player.pos.copy(m.AIRLOCK).addScaledVector(out,8);G.player.vel.copy(out).multiplyScalar(-4);for(let i=0;i<30;i++)G.step(0.05);return {at:G.station.atAirlock(G.player.pos)};});
 check(al.at,'Schleuse erreichbar');await p.keyboard.press('KeyE');await W(1500);check(await p.evaluate(()=>ASTRO.inside),'Durch die Schleuse hinein');
 await p.evaluate(()=>{const G=ASTRO;G.step(3.5);G.interior.pos.set(0,0,3);G.step(0.1);G.interior.startExit();for(let i=0;i<60&&G.inside;i++)G.step(0.1);});await W(1500);await p.evaluate(()=>{for(let i=0;i<10;i++)ASTRO.step(0.1);});
 const raus=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');return {inside:G.inside,d:+G.player.pos.distanceTo(m.AIRLOCK).toFixed(1)};});check(!raus.inside&&raus.d<12,'Wieder hinaus vor die Schleuse '+JSON.stringify(raus));
 await ende();})();
