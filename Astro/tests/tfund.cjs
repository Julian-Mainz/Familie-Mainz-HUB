// Fundament (Schritt 0+1): Vertrag, Spielstand-Umwandlung, Station aus Daten, Baukasten, Kollision, .glb
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
const ALT={v:1,credits:4321,total:777,unlocked:2,up:{bag:2},sec:[{a:'',done:500,cur:0}],found:[0],mission:3,ach:['first'],stat:{caught:777},ships:['k1','b7'],shipSel:'b7',shipAt:'hangar',inside:null,tool:'net',intro:true,altesFeld:'bleibt'};
(async()=>{const {p,check,W,rein,walk,ende,n404}=await start(Q,{alt:ALT});
 const conv=await p.evaluate(async()=>{const S=await import('./js/save.js');const von=S.umgewandelt;const s=S.load();return {v:s.v,ships:s.ships,sel:s.shipSel,cr:s.credits,up:s.up.bag,alt:s.altesFeld,von,shipUp:s.shipUp,shipFuel:s.shipFuel,funde:s.funde,akku:s.akku};});
 check(conv.v===10&&Array.isArray(conv.funde)&&conv.akku==null&&conv.ships.join()==='k1,b1'&&conv.sel==='b1'&&conv.cr===4321&&conv.up===2&&conv.alt==='bleibt'&&conv.von===1&&conv.shipUp&&conv.shipFuel,'Alter Spielstand (v1) über v2 bis v8 nach v10 umgewandelt '+JSON.stringify(conv));
 const vt=await p.evaluate(async()=>{const V=await import('./js/kern/vertrag.js'),D=await import('./js/data.js'),Sh=await import('./js/ships.js'),R=await import('./js/daten/raeume.js');return V.pruefe({sectors:D.SECTORS,ships:Sh.SHIPS,tools:D.TOOLS,kinds:D.KINDS,raeume:R.RAEUME,tueren:R.TUEREN});});
 check(vt.length===0,'Alle Daten halten sich an den Vertrag '+JSON.stringify(vt));
 await rein();check(await p.evaluate(()=>ASTRO.inside&&ASTRO.interior.innerOpen),'In der Station, Schleuse offen');
 check(await p.evaluate(()=>ASTRO.state.shipSel==='b1'),'Spiel läuft mit umgewandeltem Schiff B1');
 const sd=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),I=ASTRO.interior,ids=Object.keys(R.RAEUME).filter(id=>!R.RAEUME[id].entfernt),RR=ids.map(id=>R.RAEUME[id]);
  const fig=RR.flatMap(r=>(r.figuren||[]).map(f=>f.id)),zon=RR.flatMap(r=>(r.zonen||[]).map(z=>z.aktion));
  const licht=RR.flatMap(r=>r.lichter||[]).length;const pl=I.lichtDaten.length;
  const {bx,bz}=ASTRO.interior.rasterGrenzen,C=0.2,Wd=I.GW,H=I.GH,g=I.grid,seen=new Uint8Array(Wd*H),q=[];const cell=(x,z)=>[Math.floor((x-bx[0])/C),Math.floor((z-bz[0])/C)];
  const [si,sj]=cell(0,273);q.push(sj*Wd+si);seen[sj*Wd+si]=1;while(q.length){const k=q.pop(),i=k%Wd,j=(k-i)/Wd;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b2=j+dj;if(a<0||b2<0||a>=Wd||b2>=H)continue;const n=b2*Wd+a;if(!seen[n]&&g[n]){seen[n]=1;q.push(n);}}}
  const reach={};for(const id of ids){if(R.RAEUME[id].nurPersonal)continue;if(R.RAEUME[id].entfernt||R.etageVon(id))continue;const [x0,z0,x1,z1]=R.weltBox(id);let n=0,all=0;for(let x=x0+0.1;x<x1;x+=0.2)for(let z=z0+0.1;z<z1;z+=0.2){const [i,j]=cell(x,z);if(g[j*Wd+i]){all++;if(seen[j*Wd+i])n++;}}reach[id]=all?Math.round(n/all*100):0;}
  return {rooms:ids.length,robots:Object.keys(I.robots).sort().join(),figs:fig.sort().join(),zones:zon.every(a=>I.inter.some(e=>e.aktion===a)),nz:I.inter.length,licht,pl,reach,arten:[...new Set(I.koll.formen.map(f=>f.art))].sort().join()};});
 check(sd.rooms===42,sd.rooms+" Räume aus den Daten (Hub, vier Streben, acht Pads, fünf Decks mit Aufzug)");check(sd.robots===sd.figs,'Figuren laut Raumdaten ('+sd.robots+')');check(sd.zones,'Interaktionszonen aus den Daten ('+sd.nz+')');
 check(sd.pl===sd.licht,'Lichter laut Raumdaten ('+sd.pl+')');check(Object.values(sd.reach).every(v=>v>=30),'Alle Räume begehbar '+JSON.stringify(sd.reach));check(sd.arten==='box,kapsel,kreis','Kollisionsformen Box, Kreis, Kapsel');
 const kit=await p.evaluate(async()=>{const B=await import('./js/kern/baukasten.js'),V=await import('./js/kern/vertrag.js');const r={};for(const id of V.TEILE){const t=B.teil(id,{});let m=0;t.objekt.traverse(o=>{if(o.isMesh)m++;});r[id]=m;}const tr=B.teil('treppe',{stufen:4});return {r,tr:[tr.objekt.userData.hoehe(1,0.2),tr.objekt.userData.hoehe(1,1.5),tr.objekt.userData.hoehe(-1,1)]};});
 check(Object.values(kit.r).every(m=>m>0)&&Object.keys(kit.r).length===10,'Alle 10 Baukasten-Teile '+JSON.stringify(kit.r));check(kit.tr.join()==='0.3,1.2,','Treppenhöhe '+JSON.stringify(kit.tr));
 await p.waitForFunction(()=>ASTRO.interior.modelle['test-kiste'],null,{timeout:60000});
 const glb=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),I=ASTRO.interior,s=I.slots[0];s.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(s),sz=bb.getSize(new T.Vector3());let lz=null;s.traverse(o=>{if(o.isMesh&&o.material.name==='leucht_gruen'){lz=new T.Box3().setFromObject(o).getCenter(new T.Vector3()).z-s.position.z;}});return {q:I.modelle['test-kiste'],sz:[sz.x,sz.y,sz.z].map(v=>+v.toFixed(2)),lz,frei:I.free(19,291,3),neben:I.free(19,294,3),oben:I.koll.formen.filter(f=>f.tag==='modell:test-kiste').every(f=>f.y1<0)};});
 check(glb.q==='glb'&&glb.sz.join()==='1.6,1.2,2.4'&&glb.lz>1&&!glb.frei&&glb.neben&&glb.oben,'Test-.glb: Größe, Richtung, Kollision '+JSON.stringify(glb));
 const miss=await p.evaluate(async()=>{const A=await import('./js/kern/asset.js');A.MODELLE['fehlt']={datei:'modelle/gibt-es-nicht.glb',groesse:[1,2,1]};return await new Promise(r=>A.platzhalter('fehlt',null,(s,q)=>r([q,s.children.length])));});await W(300);
 check(miss[0]==='code'&&miss[1]===1&&n404()===1,'Fehlende .glb: Platzhalter bleibt');
 const pod=await walk(0,20,Math.PI,['KeyW'],3);check(pod[1]===-1.2,'Stufen hinunter in die Holo-Mitte '+JSON.stringify(pod));
 const sv=await p.evaluate(async()=>{const G=ASTRO,S=await import('./js/save.js');G.state.credits=98765;G.state.inside=G.interior.save();S.store(G.state);const s=S.load();return {v:s.v,cr:s.credits,raum:s.inside&&s.inside.raum};});
 check(sv.v===10&&sv.cr===98765&&sv.raum==='atrium','Speichern und Laden '+JSON.stringify(sv));
 // Teil 7: Spielstand aus dem alten Grundriss → im Quartier aufwachen, neuer Stand bleibt an seiner Stelle; Punkte im Turm werden ins Freie gesetzt
 const alt=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),G=ASTRO,I=G.interior,wo=()=>[R.raumBei(I.pos.x,I.pos.z,I.pos.y),I.etage,I.free(I.pos.x,I.pos.z)],o={};
  I.enter({x:-48,z:315,y:0,yaw:0,raum:'werkstatt'});G.step(0.1);o.werkstatt=wo();I.enter({x:3,z:300,y:0,yaw:0,raum:'atrium'});G.step(0.1);o.atrium=wo();I.platz(6,330,3);const s=I.save();I.platz(0,300,0);I.enter(s);G.step(0.1);o.neu=wo();
  const g=G.station.group,t=(x,y,z)=>{const p=g.localToWorld(g.position.clone().set(x,y,z)),v=G.station.freistellen(p),l=g.worldToLocal(p.clone()),q=p.clone();G.station.collide(q,p.clone().set(0,0,0),2);return [v,+q.distanceTo(p).toFixed(2),l.toArray().map(Math.round).join()];};o.punkte=[t(20,8,30),t(30,-33,10),t(0,-55,2),t(120,20,0)];return o;});
 check(alt.werkstatt.join()==='quartier,2,true'&&alt.atrium.join()==='quartier,2,true'&&alt.neu.join()==='werkstatt,3,true'&&alt.punkte.map(q=>q[0]).join()==='true,true,true,false'&&alt.punkte.every(q=>q[1]===0),'Alter Spielstand: Aufwachen im Quartier, Ausrüstung draußen neben dem Turm '+JSON.stringify(alt));
 await ende();})();
