// Station außen (Teil 3, T3-4/T3-9): Teile laut Bauplan, Kollision (Hauptzylinder, Räume, Pads, Stege, Ring, Triebwerk, Masten, Speichen, Dachdeck),
// Fenster durchsichtig nur von nahem (dann werden die Räume mitgezeichnet), Sektor 1 weit genug draußen, Schleuse rein und raus
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});
 const tl=await p.evaluate(async()=>{const D=await import('./js/daten/station.js'),n={};ASTRO.station.teile.forEach(t=>n[t.art]=(n[t.art]||0)+1);return {n,fehl:Object.entries(D.BAUPLAN).filter(([k,v])=>n[k]!==v).map(([k,v])=>k+':'+(n[k]||0)+'/'+v)};});
 check(tl.fehl.length===0,'Alle Teile laut Bauplan '+JSON.stringify(tl.n));
 const kol=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),D=await import('./js/daten/station.js'),S=ASTRO.station,g=S.group,v=new T.Vector3();const test=(x,y,z)=>{const w=g.localToWorld(new T.Vector3(x,y,z)),q=w.clone();S.collide(q,v.set(0,0,0),0.6);return +q.distanceTo(w).toFixed(2);};
  const R=D.STATION.ring,Z=D.ZYLINDER,TW=D.STATION.triebwerk.box,AZ=D.HUELLE.find(h=>h.id==='schleuse').box[2];
  return {zylinder:test(-40,Z.y+Z.r-0.4,Z.z),zylinderSeite:test(-80,Z.y,Z.z-Z.r+0.4),strebeA:test(21,2,60),lounge:test(-118,2.5,0.5),pad:test(-150,-0.8,-4),steg:test(-118,-0.2,25),ring:test(R.r+0.3,R.mitte[1],R.mitte[2]),
   triebwerk:test((TW[0]+TW[3])/2,(TW[1]+TW[4])/2,(TW[2]+TW[5])/2),mast:test(0.3,-60,0.3),speiche:test(-60.4,R.mitte[1]+0.3,60),dachdeck:test(-60,D.STATION.dachdeck.y-0.3,4),plattform:test(43,-0.8,AZ-9)};});
 check(Object.values(kol).every(d=>d>0.5),'Kollision an Hauptzylinder, Strebe, Lounge, Pad, Steg, Ring, Triebwerk, Mast, Speiche, Dachdeck, Schleusenplattform '+JSON.stringify(kol));
 // nichts von der Hülle ragt in einen Raum (Kästen der Hülle schneiden kein Rauminneres außer dem eigenen)
 const rein=await p.evaluate(async()=>{const D=await import('./js/daten/station.js'),f=[];for(const h of D.HUELLE)for(const o of D.HUELLE){if(o===h)continue;const a=h.innen,b=o.innen;if(Math.min(a[3],b[3])-Math.max(a[0],b[0])>0.01&&Math.min(a[4],b[4])-Math.max(a[1],b[1])>0.01&&Math.min(a[5],b[5])-Math.max(a[2],b[2])>0.01)f.push(h.id+'/'+o.id);}return f;});
 check(rein.length===0,'Räume überschneiden sich nicht '+JSON.stringify(rein));
 // Fenster: von nahem durchsichtig (Räume dahinter werden gezeichnet), von weitem leuchtend
 const fe=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),G=ASTRO,S=G.station,g=S.group,cam=G.camera;const an=(x,y,z)=>{cam.position.copy(g.localToWorld(new T.Vector3(x,y,z)));cam.updateMatrixWorld();G.gfx.update(0.016,1);return {zweit:G.gfx.zweitAn,schau:S.fensterMesh.schauraum.material===S.glasDurch,lounge:S.fensterMesh.loungeA.material===S.glasDurch};};
  return {nah:an(62,10,120),weit:an(-700,300,-700),fenster:Object.keys(S.fensterMesh).length};});
 check(fe.nah.zweit&&fe.nah.schau&&!fe.weit.zweit&&!fe.weit.schau&&fe.fenster>=12,'Fenster: nah durchsichtig mit Räumen dahinter, weit leuchtend '+JSON.stringify(fe));
 const sek=await p.evaluate(async()=>{const D=await import('./js/data.js');return D.SECTORS.map(s=>s.dist);});
 check(sek.every(d=>d>=260),'Kein Sektor in der Station '+JSON.stringify(sek.slice(0,3)));
 const al=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');const out=m.AIRLOCK_AUS.clone();G.player.pos.copy(m.AIRLOCK).addScaledVector(out,8);G.player.vel.copy(out).multiplyScalar(-4);for(let i=0;i<30;i++)G.step(0.05);return {at:G.station.atAirlock(G.player.pos)};});
 check(al.at,'Schleuse erreichbar');await p.keyboard.press('KeyE');await W(1500);check(await p.evaluate(()=>ASTRO.inside),'Durch die Schleuse hinein');
 const dr=await p.evaluate(()=>{const G=ASTRO;G.step(3.5);G.gfx.update(0.016,2);return {zweit:G.gfx.zweitAn,lounge:G.station.fensterMesh.loungeC.material===G.station.glasLeucht};});
 check(dr.zweit,'Drinnen: die Station außen wird mitgezeichnet (Blick durch die Fenster) '+JSON.stringify(dr));
 await p.evaluate(()=>{const G=ASTRO;G.interior.platz(...G.interior.ausVorlage(0,3));G.step(0.1);G.interior.startExit();for(let i=0;i<60&&G.inside;i++)G.step(0.1);});await W(1500);await p.evaluate(()=>{for(let i=0;i<10;i++)ASTRO.step(0.1);});
 const raus=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');return {inside:G.inside,d:+G.player.pos.distanceTo(m.AIRLOCK).toFixed(1)};});check(!raus.inside&&raus.d<12,'Wieder hinaus vor die Schleuse '+JSON.stringify(raus));
 await ende();})();
