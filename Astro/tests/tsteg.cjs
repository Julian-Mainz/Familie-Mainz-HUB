// Teil 3 (T3-5): Hinaus auf die Stege – Pad-Schleuse mit Außentür, Steg und Pad mit Schwerkraft, über den Rand ins All schweben, auf einem Pad wieder aufsetzen
// node Astro/tests/tsteg.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein,walk}=await start(process.argv[2]||'low');await rein();
 const zust=()=>p.evaluate(async()=>{const G=ASTRO,I=G.interior,R=await import('./js/daten/raeume.js');return {inside:G.inside,raum:G.inside?R.raumBei(I.pos.x,I.pos.z,I.pos.y):null,draussen:G.inside&&I.draussen?I.draussen.art+' '+I.draussen.pad:null,x:+I.pos.x.toFixed(1),y:+I.pos.y.toFixed(2),z:+I.pos.z.toFixed(1)};});
 // 1 Aus der Lounge C durch die Schleuse von Pad C2 auf den Steg (Knopf an der Tür, kein Abblenden)
 await p.evaluate(()=>{const I=ASTRO.interior;I.platz(-47,294,0);});
 await walk(-47,294,0,['KeyW'],2.6);await walk(-48.6,284,Math.PI/2,['KeyW'],1.6);const s0=await zust();
 check(s0.inside&&!s0.draussen,'Ohne Knopf bleibt die Außentür zu '+JSON.stringify(s0));
 await p.evaluate(()=>{const G=ASTRO;G.interior.tuerSchalten('C2');for(let i=0;i<8;i++)G.step(0.1);});await walk(-48.6,284,Math.PI/2,['KeyW'],1.6);const s1=await zust();
 const tuer=await p.evaluate(()=>{const G=ASTRO,I=G.interior;I.platz(-51.4,284,0);for(let i=0;i<10;i++)G.step(0.1);return {auf:+(I.padAuf.C2||0).toFixed(2),fluegel:+G.station.padTueren.C2.L.position.z.toFixed(2),fade:document.getElementById('fade').classList.contains('on')};});
 check(s1.inside&&s1.draussen==='steg C2'&&s1.x<-51&&tuer.auf>0.85&&!tuer.fade,'Durch die Außentür auf den Steg zu Pad C2 (ohne Abblenden) '+JSON.stringify({s1,tuer}));
 // 2 Geländer: seitlich nicht vom Steg
 await walk(-55,284,Math.PI/2,['KeyA'],2);const gel=await zust();check(gel.inside&&gel.draussen&&gel.draussen.startsWith('steg'),'Geländer am Steg hält '+JSON.stringify(gel));
 // 3 Auf das Pad und über den Rand ins All
 await walk(-55,284,Math.PI/2,['KeyW'],5);const s3=await zust();check(s3.inside&&s3.draussen==='pad C2'&&Math.abs(s3.y)<0.05,'Auf Pad C2 mit Schwerkraft '+JSON.stringify(s3));
 const o2=await p.evaluate(()=>{const G=ASTRO,a=G.state.o2;for(let i=0;i<40;i++)G.step(0.25);return {vorher:+a.toFixed(3),nachher:+G.state.o2.toFixed(3)};});
 check(o2.nachher<o2.vorher,'Draußen zählt der Anzug-Sauerstoff '+JSON.stringify(o2));
 await walk(-90,284,Math.PI/2,['KeyW','ShiftLeft'],4);
 const s4=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js'),l=G.station.group.worldToLocal(G.player.pos.clone());return {inside:G.inside,fade:document.getElementById('fade').classList.contains('on'),lx:+l.x.toFixed(1),ly:+l.y.toFixed(1),lz:+l.z.toFixed(1),v:+G.player.vel.length().toFixed(2)};});
 check(!s4.inside&&!s4.fade&&s4.lx<-99&&s4.lx>-240&&s4.ly>1&&s4.ly<3,'Über den Rand von Pad C2 ins All geschwebt (ohne Abblenden, gleich daneben) '+JSON.stringify(s4));
 // 4 Im All treiben, dann auf Pad D1 aufsetzen
 const s5=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js'),g=G.station.group;for(let i=0;i<10;i++)G.step(0.1);const draussenNochAll=!G.inside;
  G.player.pos.copy(g.localToWorld(new T.Vector3(70,3,34)));G.player.vel.set(0,-1.5,0);for(let i=0;i<20&&!G.inside;i++)G.step(0.05);const I=G.interior;return {draussenNochAll,inside:G.inside,pad:I.draussen&&I.draussen.pad,x:+I.pos.x.toFixed(1),y:+I.pos.y.toFixed(2),z:+I.pos.z.toFixed(1)};});
 check(s5.draussenNochAll&&s5.inside&&s5.pad==='D1'&&Math.abs(s5.x-70)<1.5&&Math.abs(s5.z-334)<1.5&&s5.y<0.05,'Auf Pad D1 aufgesetzt (Schwerkraft, drinnen weiter) '+JSON.stringify(s5));
 // 5 Vom Pad über den Steg zurück in die Schleuse und die Lounge D
 await walk(62,316,Math.PI/2,['KeyW'],5);const vor=await zust();check(vor.inside&&vor.draussen==='steg D1','Von außen hält die geschlossene Tür '+JSON.stringify(vor));
 const [vx,vz]=await p.evaluate(()=>{const G=ASTRO,I=G.interior;I.tuerSchalten('D1');for(let i=0;i<8;i++)G.step(0.1);return [I.pos.x,I.pos.z];});await walk(vx,vz,Math.PI/2,['KeyW'],3);const s6=await zust();
 check(s6.inside&&!s6.draussen&&(s6.raum==='loungeD'||s6.raum==='padD1'),'Über Steg D1 durch die Schleuse zurück hinein '+JSON.stringify(s6));
 const o3=await p.evaluate(()=>{const G=ASTRO;G.state.o2=0.5;const a=G.state.o2;for(let i=0;i<10;i++)G.step(0.25);return {vorher:+a.toFixed(3),nachher:+G.state.o2.toFixed(3)};});
 check(o3.nachher>o3.vorher,'Drinnen füllt sich der Sauerstoff wieder '+JSON.stringify(o3));
 const zu=await p.evaluate(()=>{const G=ASTRO;G.interior.platz(-42,300,0);for(let i=0;i<20;i++)G.step(0.1);return {c2:+(G.interior.padAuf.C2||0).toFixed(2),d1:+(G.interior.padAuf.D1||0).toFixed(2),fluegel:+G.station.padTueren.C2.L.position.z.toFixed(2)};});
 check(zu.c2<0.05&&zu.d1<0.05,'Außentüren schließen wieder, wenn niemand davorsteht '+JSON.stringify(zu));
 await ende();})();
