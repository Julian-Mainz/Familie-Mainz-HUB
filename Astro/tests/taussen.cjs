// Station außen (Teil 3, T3-2): Teile laut Bauplan, Kollision (Deck, Annahme, Stützen, drehende Speichen, Wohnring, Lager), Schleuse im Hof, Ring dreht in 26 s
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});
 const tl=await p.evaluate(async()=>{const D=await import('./js/daten/station.js'),n={};ASTRO.station.teile.forEach(t=>n[t.art]=(n[t.art]||0)+1);return {n,fehl:Object.entries(D.BAUPLAN).filter(([k,v])=>n[k]!==v).map(([k,v])=>k+':'+(n[k]||0)+'/'+v)};});
 check(tl.fehl.length===0,'Alle Teile laut Bauplan '+JSON.stringify(tl.n));
 const kol=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),S=ASTRO.station,g=S.group,v=new T.Vector3();const test=(x,y,z)=>{const w=g.localToWorld(new T.Vector3(x,y,z)),q=w.clone();S.collide(q,v.set(0,0,0),0.6);return +q.distanceTo(w).toFixed(2);};
  const sp=S.dynCaps[0],mid=sp[0].clone().add(sp[1]).multiplyScalar(0.5);
  return {speiche:test(mid.x,mid.y,mid.z+0.3),stuetze:test(-3.4,50,40.3),annahme:test(85,5,-30),hangardach:test(-30,21,30),schleuse:test(16,2,8),ring:test(0.5,178,0),lagerring:test(-3.4,98,0.2),solar:test(-40,-4,90.3),unterdeck:test(20,-4,-20)};});
 check(Object.values(kol).every(d=>d>1),'Kollision an Speichen, Stützen, Annahme, Räumen, Ring, Lager, Solar, Unterdeck '+JSON.stringify(kol));
 const dr=await p.evaluate(async()=>{const S=ASTRO.station,w0=S.winkel;S.update(6.5,ASTRO.state);const w1=S.winkel,d=((w1-w0)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);const sp=S.dynCaps[0][1].clone();S.update(19.5,ASTRO.state);return {d:+d.toFixed(3),zurueck:+S.dynCaps[0][1].distanceTo(sp).toFixed(2)};});
 check(Math.abs(dr.d-Math.PI/2)<0.01&&dr.zurueck>50,'Wohnring dreht sich: Viertelrunde in 6,5 s '+JSON.stringify(dr));
 const al=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');const out=m.AIRLOCK_AUS.clone();G.player.pos.copy(m.AIRLOCK).addScaledVector(out,8);G.player.vel.copy(out).multiplyScalar(-4);for(let i=0;i<30;i++)G.step(0.05);return {at:G.station.atAirlock(G.player.pos)};});
 check(al.at,'Schleuse erreichbar');await p.keyboard.press('KeyE');await W(1500);check(await p.evaluate(()=>ASTRO.inside),'Durch die Schleuse hinein');
 await p.evaluate(()=>{const G=ASTRO;G.step(3.5);G.interior.platz(...G.interior.ausVorlage(0,3));G.step(0.1);G.interior.startExit();for(let i=0;i<60&&G.inside;i++)G.step(0.1);});await W(1500);await p.evaluate(()=>{for(let i=0;i<10;i++)ASTRO.step(0.1);});
 const raus=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');return {inside:G.inside,d:+G.player.pos.distanceTo(m.AIRLOCK).toFixed(1)};});check(!raus.inside&&raus.d<12,'Wieder hinaus vor die Schleuse '+JSON.stringify(raus));
 await ende();})();
