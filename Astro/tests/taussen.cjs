// Station außen (Teil 3, T3-4; Teil 7: Turm): Teile laut Bauplan, Kollision (Turm, Räume, Pads, Stege, Tragring, Antrieb, Ausleger, Speichen, Module),
// Fenster durchsichtig nur von nahem (dann werden die Räume mitgezeichnet), Sektor 1 weit genug draußen, Schleuse rein und raus
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
(async()=>{const {p,check,W,ende}=await start(Q);
 await p.click('#b-play');await p.evaluate(()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);});
 const tl=await p.evaluate(async()=>{const D=await import('./js/daten/station.js'),n={};ASTRO.station.teile.forEach(t=>n[t.art]=(n[t.art]||0)+1);return {n,fehl:Object.entries(D.BAUPLAN).filter(([k,v])=>n[k]!==v).map(([k,v])=>k+':'+(n[k]||0)+'/'+v)};});
 check(tl.fehl.length===0,'Alle Teile laut Bauplan '+JSON.stringify(tl.n));
 const kol=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),D=await import('./js/daten/station.js'),S=ASTRO.station,g=S.group,v=new T.Vector3();const test=(x,y,z)=>{const w=g.localToWorld(new T.Vector3(x,y,z)),q=w.clone();S.collide(q,v.set(0,0,0),0.6);return +q.distanceTo(w).toFixed(2);};
  const R=D.STATION.ring,AZ=D.HUELLE.find(h=>h.id==='schleuse').box[2],pol=(r,w,y)=>[r*Math.cos(w*Math.PI/180),y,r*Math.sin(w*Math.PI/180)],P=D.LANDEPADS,C1=P.find(p=>p.id==='C1'),B2=P.find(p=>p.id==='B2');
  return {dach:test(20,14.8,-10),hauptdeck:test(...pol(42,200,4)),wohndeck:test(...pol(38.8,200,-6.5)),betriebsdeck:test(...pol(44,200,-13)),luxxdeck:test(...pol(50,200,-33)),glasfront:test(...pol(50,90,-33)),antrieb:test(...pol(18,10,-54)),duese:test(0,-65,0),strebeA:test(0,5.4,24),lounge:test(-49.5,2.5,0.5),pad:test(C1.mitte[0],-0.8,C1.mitte[1]),steg:test(16,-0.2,-56),
   ring:test(...pol(R.r+0.3,10,R.y)),knoten:test(...pol(R.r+2.6,22.5,R.y+2)),speiche:test(...pol(62,0,R.y+1.3)),stuetze:test(...pol(R.r,Math.atan2(C1.mitte[1],C1.mitte[0])*180/Math.PI,-4)),ausleger:test(...pol(60,45,-50)),solarfluegel:test(...(k=>[k.p.x,k.p.y+0.1,k.p.z])(S.kloetze.find(k=>k.h[1]===0.3))),kran:test(D.STATION.kraene[0][0]+0.3,20,D.STATION.kraene[0][1]),antenne:test(D.STATION.antenne[0]+0.3,25,D.STATION.antenne[1]),plattform:test(29,-0.8,AZ-6)};});
 check(Object.values(kol).every(d=>d>0.4),'Kollision an Turm (fünf Decks, Dach, Glasfront), Antrieb, Strebe, Lounge, Pad, Steg, Tragring, Speiche, Stütze, Ausleger, Solarflügel, Kran, Antenne, Plattform '+JSON.stringify(kol));
 // Module (alle Stufen): Kollision an jedem Schadenspunkt, Schadenspunkte liegen außen und frei
 const mod=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),BT=await import('./js/daten/betrieb.js'),S=ASTRO.station,g=S.group,voll={},fest={},frei={};BT.MODULE.forEach(m=>voll[m.id]=m.preise.length);const alt=S.ausbau.bind(S);alt(voll);g.updateMatrixWorld(true);
  const test=q=>{const w=g.localToWorld(q.clone()),z=w.clone();S.collide(z,new T.Vector3(),0.6);return z.distanceTo(w);};
  for(const [teil,L] of Object.entries(S.modPunkte).concat([['solar',S.solarPunkte],['rumpf',S.rumpfPunkte]])){fest[teil]=+Math.min(...L.map(e=>test(e.p.clone().addScaledVector(e.n,-0.3)))).toFixed(2);frei[teil]=+Math.max(...L.map(e=>test(e.p.clone().addScaledVector(e.n,2)))).toFixed(2);}
  const zahl=Object.fromEntries(Object.entries(S.modPunkte).map(([k,v])=>[k,v.length]));alt({});return {fest,frei,zahl};});
 check(Object.values(mod.fest).every(d=>d>0.1)&&Object.values(mod.frei).every(d=>d<0.01)&&['hydro','wohn','batterie','recycler','reaktor','raffinerie','antrieb','lager'].every(k=>mod.zahl[k]>0),'Module: fest und von außen erreichbar '+JSON.stringify(mod));
 // nichts von der Hülle ragt in einen Raum (Kästen der Hülle schneiden kein Rauminneres außer dem eigenen)
 const rein=await p.evaluate(async()=>{const D=await import('./js/daten/station.js'),f=[];for(const h of D.HUELLE)for(const o of D.HUELLE){if(o===h)continue;const a=h.innen,b=o.innen;if(Math.min(a[3],b[3])-Math.max(a[0],b[0])>0.01&&Math.min(a[4],b[4])-Math.max(a[1],b[1])>0.01&&Math.min(a[5],b[5])-Math.max(a[2],b[2])>0.01)f.push(h.id+'/'+o.id);}return f;});
 check(rein.length===0,'Räume überschneiden sich nicht '+JSON.stringify(rein));
 // nichts von der Außenhülle im Inneren eines Raums oder Treppenschachts (man sähe es von drinnen), kein Pad über einem Raum
 const eindr=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),D=await import('./js/daten/station.js'),R=await import('./js/daten/raeume.js');const S=ASTRO.station,g=S.group,je={};const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),m=new T.Vector3();g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert();
  const raum=D.HUELLE.map(h=>[h.id,h.innen]).concat(Object.entries(R.RAEUME).filter(([,r])=>r.deckenloch).map(([id,r])=>{const [x0,z0,x1,z1]=r.deckenloch;return [id+'-schacht',[x0-D.DECK.mitte[0],0,z0-D.DECK.mitte[1],x1-D.DECK.mitte[0],6.6,z1-D.DECK.mitte[1]]];}));
  g.traverse(o0=>{if(!o0.isMesh||!o0.visible)return;for(let k=0;k<(o0.isInstancedMesh?o0.count:1);k++){const o=o0;const mw=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);if(o.isInstancedMesh){const im=new T.Matrix4();o.getMatrixAt(k,im);if(Math.abs(im.determinant())<1e-9)continue;mw.multiply(im);}const pos=o.geometry.attributes.position,idx=o.geometry.index,n=idx?idx.count:pos.count;
   for(let i=0;i<n;i+=3){a.fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(mw);b.fromBufferAttribute(pos,idx?idx.getX(i+1):i+1).applyMatrix4(mw);c.fromBufferAttribute(pos,idx?idx.getX(i+2):i+2).applyMatrix4(mw);m.copy(a).add(b).add(c).multiplyScalar(1/3);
    for(const [id,q] of raum){const e=0.06;if(m.x>q[0]+e&&m.x<q[3]-e&&m.y>q[1]+e&&m.y<q[4]-e&&m.z>q[2]+e&&m.z<q[5]-e)je[id]=(je[id]||0)+1;}}}});
  const pads=[];for(const [id,P] of Object.entries(R.PADS)){const s=P.groesse/2;for(const rid of R.WELT_IDS){const [x0,z0,x1,z1]=R.weltBox(rid);if(Math.min(P.pos[0]+s,x1)-Math.max(P.pos[0]-s,x0)>0.01&&Math.min(P.pos[1]+s,z1)-Math.max(P.pos[1]-s,z0)>0.01)pads.push(id+'/'+rid);}}
  return {je,pads};});
 check(!Object.keys(eindr.je).length&&!eindr.pads.length,'Keine Außenteile in Räumen oder im Treppenschacht, kein Pad über einem Raum '+JSON.stringify(eindr));
 // geparkte Schiffe stoßen nirgends an (jedes Schiff auf jedem passenden Pad)
 const park=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),SH=await import('./js/ships.js'),D=await import('./js/daten/station.js');const I=ASTRO.interior,S=ASTRO.station,g=S.group,out=[];let n=0;
  for(const def of SH.SHIPS){const K=def.kollision;for(const P of D.LANDEPADS){if(!I.padPasst(P.id,def.id))continue;n++;const gier=I.padGier(P.id,def.id),pp=I.parkPunkt(P.id,def.id),fw=new T.Vector3(-Math.sin(gier),0,-Math.cos(gier)),hl=Math.max(0,K.laenge/2-K.radius);let max=0;
   for(let t=-hl;t<=hl+1e-6;t+=Math.max(0.5,hl/8))for(const y of [K.radius+0.2,K.radius+2]){const w=g.localToWorld(new T.Vector3(pp[0]-D.DECK.mitte[0],y,pp[1]-D.DECK.mitte[1]).addScaledVector(fw,t)),q=w.clone();S.collide(q,new T.Vector3(),K.radius*0.9);max=Math.max(max,q.distanceTo(w));}
   if(max>0.3)out.push(def.id+'@'+P.id+' '+max.toFixed(1));}}return {n,out};});
 check(park.n>=10&&!park.out.length,'Geparkte Schiffe stoßen nirgends an ('+park.n+' Schiff-Pad-Paare) '+JSON.stringify(park.out));
 // Fenster: von nahem durchsichtig (Räume dahinter werden gezeichnet), von weitem leuchtend
 const fe=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),G=ASTRO,S=G.station,g=S.group,cam=G.camera;const an=(x,y,z)=>{cam.position.copy(g.localToWorld(new T.Vector3(x,y,z)));cam.updateMatrixWorld();G.gfx.update(0.016,1);return {zweit:G.gfx.zweitAn,schau:S.fensterMesh.schauraum.material===S.glasDurch,lounge:S.fensterMesh.loungeA.material===S.glasDurch};};
  return {nah:an(10,-30,75),weit:an(-700,300,-700),fenster:Object.keys(S.fensterMesh).length};});
 check(fe.nah.zweit&&fe.nah.schau&&!fe.weit.zweit&&!fe.weit.schau&&fe.fenster>=12,'Fenster: nah durchsichtig mit Räumen dahinter, weit leuchtend '+JSON.stringify(fe));
 const sek=await p.evaluate(async()=>{const D=await import('./js/data.js');return D.SECTORS.map(s=>s.dist);});
 check(sek.every(d=>d>=260),'Kein Sektor in der Station '+JSON.stringify(sek.slice(0,3)));
 const al=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');const out=m.AIRLOCK_AUS.clone();G.player.pos.copy(m.AIRLOCK).addScaledVector(out,8);G.player.vel.copy(out).multiplyScalar(-4);for(let i=0;i<30;i++)G.step(0.05);return {at:G.station.atAirlock(G.player.pos)};});
 check(al.at,'Schleuse erreichbar');await p.keyboard.press('KeyE');await W(1500);check(await p.evaluate(()=>ASTRO.inside),'Durch die Schleuse hinein');
 const dr=await p.evaluate(()=>{const G=ASTRO;G.step(3.5);G.gfx.update(0.016,2);return {zweit:G.gfx.zweitAn,lounge:G.station.fensterMesh.loungeC.material===G.station.glasLeucht};});
 check(dr.zweit,'Drinnen: die Station außen wird mitgezeichnet (Blick durch die Fenster) '+JSON.stringify(dr));
 await p.evaluate(()=>{const G=ASTRO;G.interior.platz(...G.interior.ausVorlage(0,3));G.step(0.1);G.interior.startExit();for(let i=0;i<60&&G.inside;i++)G.step(0.1);});await W(1500);await p.evaluate(()=>{for(let i=0;i<10;i++)ASTRO.step(0.1);});
 const raus=await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');return {inside:G.inside,d:+G.player.pos.distanceTo(m.AIRLOCK).toFixed(1)};});check(!raus.inside&&raus.d<12,'Wieder hinaus vor die Schleuse '+JSON.stringify(raus));
 // 1.65.1: Glühen gedeckelt (Sonnenglanz) und im Sonnensturm nur wenig stärker – sonst liegt ein weißer Schleier über der Station
 const gl=await p.evaluate(async()=>{const {gluehDeckel}=await import('./js/gfx.js'),{LuminosityHighPassShader:L}=await import('./vendor/shaders/LuminosityHighPassShader.js');const m={uniforms:{},fragmentShader:L.fragmentShader};gluehDeckel(m);
  const G=ASTRO,S=G.sturm,alt=[G.gfx.bloom,S.bloomBasis,S.k];G.gfx.bloom={strength:0.3};S.bloomBasis=undefined;S.k=0;S.update(0);S.k=1;S.update(0);const st=G.gfx.bloom.strength/0.3;[G.gfx.bloom,S.bloomBasis,S.k]=alt;return {deckel:/uniform float uDeckel/.test(m.fragmentShader)&&/min\( 1\., uDeckel/.test(m.fragmentShader)&&m.uniforms.uDeckel.value<=3,sturm:+st.toFixed(2)};});
 check(gl.deckel&&gl.sturm>=1&&gl.sturm<=1.3,'Glühen gedeckelt, auch im Sonnensturm '+JSON.stringify(gl));
 await ende();})();
