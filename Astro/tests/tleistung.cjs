// Teil 3 (T3-8): Feinschliff – Zeichenaufrufe sparen (feste Teile gebündelt, nur sichtbare Räume), Lampen-Satz statt aller Lichter, Auflösung passt sich an,
// Belichtung gleitet auf den Grundwert, Klang an Schleuse, Pad-Rand und Lift
// node Astro/tests/tleistung.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein,walk}=await start(process.argv[2]||'low');await rein();
 await p.evaluate(async()=>{const I=ASTRO.interior;for(let i=0;i<120&&!I.moebelFertig;i++)await new Promise(r=>setTimeout(r,250));});   // T4-7: erst messen, wenn die Möbel-Modelle getauscht sind
 // 1 Gebündelt: Wände, Böden, Decken und feste Möbel als wenige Körper
 const b=await p.evaluate(()=>ASTRO.interior.buendelStat);
 check(b&&b.nachher>0&&b.vorher>=3*b.nachher,'Feste Teile gebündelt '+JSON.stringify(b));
 // 2 Zeichenaufrufe an drei Orten (Weltkoordinaten) und welche Räume gezeichnet werden
 const ort=(x,z,yaw,e=0)=>p.evaluate(([x,z,yaw,e])=>{const G=ASTRO,I=G.interior,R=G.gfx.renderer;I.platz(x,z,e);G.player.yaw=yaw;G.player.pitch=0;for(let i=0;i<4;i++)G.step(0.15);I.platz(x,z,e);G.step(0.01);for(let i=0;i<14;i++)G.gfx.update(0.1,5);   // das Spiegelbild des Raums entsteht einmalig in den ersten Bildern, gemessen wird danach
  R.info.autoReset=false;R.info.reset();G.gfx.update(0.016,5);G.rahmen.zeigen(G.camera.position);G.gfx.render();G.rahmen.zurueck();const calls=R.info.render.calls;R.info.autoReset=true;
  const S=I.sichtRaeume();return {calls,sicht:S?[...S].sort():null,an:Object.entries(I.raumGruppen).filter(([,g])=>g.visible).map(([k])=>k).sort(),lampen:I.lichterAn,gesehen:I.lichterGesehen,pool:I.lichtPool.length,daten:I.lichtDaten.length};},[x,z,yaw,e]);
 const atr=await ort(0,300,0),qu=await ort(-20,266,Math.PI,2),ws=await ort(8,334,Math.PI/2,3);
 check(atr.calls<460&&qu.calls<450&&ws.calls<350,'Zeichenaufrufe im Rahmen '+JSON.stringify({atrium:atr.calls,quartier:qu.calls,werkstatt:ws.calls}));
 check(qu.sicht&&qu.sicht.includes('quartier')&&qu.sicht.includes('wohnring')&&!qu.sicht.includes('werner')&&!qu.an.includes('werner')&&!qu.an.includes('leitstelle'),'Aus dem Quartier: Räume hinter Wänden werden nicht gezeichnet '+JSON.stringify({sicht:qu.sicht,an:qu.an}));
 check(atr.sicht&&['galerie','gangC','werner','treppenhaus'].every(r=>atr.sicht.includes(r)),'Aus dem Atrium: Galerie, Streben und Läden in Sicht '+JSON.stringify(atr.sicht));
 // 3 Lampen-Satz: feste Anzahl, auf die sichtbaren Lichter gesetzt
 const lichtSoll=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js');return R.WELT_IDS.reduce((n,id)=>n+(R.RAEUME[id].lichter||[]).length,0);});
 check(atr.pool===12&&atr.daten===lichtSoll&&atr.lampen>=4&&atr.lampen<=12&&qu.lampen>=2,'Lampen-Satz (12 auf Niedrig) übernimmt die sichtbaren Lichter '+JSON.stringify({pool:atr.pool,daten:atr.daten,soll:lichtSoll,atrium:[atr.lampen,atr.gesehen],quartier:[qu.lampen,qu.gesehen]}));
 const lz=await p.evaluate(()=>{const I=ASTRO.interior;let n=0;I.scene.traverse(o=>{if(o.isPointLight)n++;});return n;});
 check(lz<=13,'Die Szene hat nur den Lampen-Satz (+ Alarmlicht) '+lz);
 // 4 Auflösung passt sich an: langsam → sinkt bis 60 %, schnell → steigt wieder; aus → 100 %
 const au=await p.evaluate(()=>{const Gx=ASTRO.gfx,R=Gx.renderer;Gx.aufl=null;const basis=R.getPixelRatio();for(let i=0;i<400;i++)Gx.anpassen(1/25);const tief=Gx.aufl.k,prTief=R.getPixelRatio();
  for(let i=0;i<6000;i++)Gx.anpassen(1/60);const hoch=Gx.aufl.k;for(let i=0;i<100;i++)Gx.anpassen(1/25);Gx.anpassen(1/60,false);const aus=Gx.aufl.k,prAus=R.getPixelRatio();return {basis,tief,prTief:+prTief.toFixed(3),hoch,aus,prAus};});
 check(au.tief===0.6&&Math.abs(au.prTief-au.basis*0.6)<0.01&&au.hoch===1&&au.aus===1&&au.prAus===au.basis,'Auflösung sinkt bei wenig Bildern bis 60 % und steigt wieder '+JSON.stringify(au));
 // 5 Belichtung gleitet auf den Grundwert zurück und bleibt draußen wie drinnen gleich (am Mond gibt es keinen Erdschatten mehr)
 const be=await p.evaluate(()=>{const Gx=ASTRO.gfx,R=Gx.renderer;const b0=Gx.expBasis;R.toneMappingExposure=b0*0.55;Gx.imFreien=true;Gx.belichtung(0.05);const erst=R.toneMappingExposure;for(let i=0;i<60;i++)Gx.belichtung(0.05);const draussen=R.toneMappingExposure;
  Gx.imFreien=false;for(let i=0;i<60;i++)Gx.belichtung(0.05);const drin=R.toneMappingExposure;return {b0,erst:+erst.toFixed(3),draussen:+draussen.toFixed(3),drin:+drin.toFixed(3)};});
 check(be.erst>be.b0*0.55&&be.erst<be.b0*0.7&&Math.abs(be.draussen-be.b0)<0.01&&Math.abs(be.drin-be.b0)<0.01,'Belichtung gleitet auf den Grundwert '+JSON.stringify(be));
 // 6 Klang: Druckwechsel an der Pad-Schleuse (hinaus und zurück), Raumklang je Ort
 await p.evaluate(()=>{const S=ASTRO.sound;S.__log=[];const d=S.druck.bind(S);S.druck=raus=>{S.__log.push(raus?'raus':'rein');d(raus);};});
 await p.evaluate(()=>{ASTRO.interior.platz(-47,294,0);});await walk(-47,294,0,['KeyW'],2.6);await p.evaluate(()=>{const G=ASTRO;G.interior.tuerSchalten('C2');for(let i=0;i<8;i++)G.step(0.1);});await walk(-48.6,284,Math.PI/2,['KeyW'],2.5);
 const k1=await p.evaluate(()=>({log:[...ASTRO.sound.__log],draussen:!!ASTRO.interior.draussen}));
 await p.evaluate(()=>{const G=ASTRO;G.interior.platz(-52,284,0);if(!(G.interior.padOffen.C2>0))G.interior.tuerSchalten('C2');for(let i=0;i<8;i++)G.step(0.1);});await walk(-52,284,-Math.PI/2,['KeyW'],3);
 const k2=await p.evaluate(()=>({log:[...ASTRO.sound.__log],draussen:!!ASTRO.interior.draussen}));
 check(k1.draussen&&k1.log[0]==='raus'&&!k2.draussen&&k2.log.includes('rein'),'Druckwechsel hörbar: hinaus auf den Steg und zurück '+JSON.stringify({k1,k2}));
 const fn=await p.evaluate(()=>['raum','druck','duesen','aufsetzen','lift'].filter(f=>typeof ASTRO.sound[f]!=='function'));
 check(!fn.length,'Klänge für Raum, Druck, Düsen, Aufsetzen und Lift '+JSON.stringify(fn));
 // 7 Von draußen: nur Räume mit Fenstern und die Pad-Schleusen werden gezeichnet
 const dr=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js'),I=G.interior;I.inside=false;G.inside=false;document.body.classList.remove('inside');G.gfx.setInside(null);
  const g=G.station.group,P=g.localToWorld(new T.Vector3(20,-28,95)),Z=g.localToWorld(new T.Vector3(0,-30,0)),d=Z.clone().sub(P).normalize();G.player.pos.copy(P);G.player.vel.set(0,0,0);G.player.yaw=Math.atan2(-d.x,-d.z);G.player.pitch=Math.asin(d.y);
  for(let i=0;i<3;i++){G.step(0.02);G.player.pos.copy(P);G.player.vel.set(0,0,0);}G.camera.position.copy(P);G.camera.quaternion.setFromEuler(new T.Euler(G.player.pitch,G.player.yaw,0,'YXZ'));G.camera.updateMatrixWorld();G.station.letzteSicht=null;G.gfx.update(0.016,5);
  const A=G.station.aussenRaeume,an=Object.entries(I.raumGruppen).filter(([,g])=>g.visible).map(([k])=>k);return {zweit:G.gfx.zweitAn,an,fremd:an.filter(k=>A&&!A.has(k)),werner:A?A.has('werner'):null};});
 check(dr.zweit&&dr.an.length&&!dr.fremd.length,'Von draußen nur Räume mit Fenstern und Schleusen '+JSON.stringify(dr));
 await ende();})();
