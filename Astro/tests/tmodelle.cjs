// Teil 4: Schiffe aus der Modell-Werkstatt (T4-1 K1, T4-2 B1, T4-3 MF-40). Lädt die .glb, prüft Detailstufen, Maße, Materialien, Größe und den Tausch im Spiel.
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
const SOLL={k1:{mass:[8.2,4.1,12.9],tri:[15000,50000],mb:3.5},b1:{mass:[18.5,7.8,28],tri:[20000,60000],mb:4},mf40:{mass:[16.4,11.2,56],tri:[25000,70000],mb:4.5},l3:{mass:[17,5.26,16.88],tri:[15000,50000],mb:3.5},s8:{mass:[19.14,15.97,37.81],tri:[25000,60000],mb:3.5},w56:{mass:[27.3,17.85,56],tri:[40000,80000],mb:4.5},m5:{mass:[11.38,7.26,24.12],tri:[20000,80000],mb:4.5},r40:{mass:[15.48,11.81,39.72],tri:[40000,80000],mb:6.2}};
(async()=>{const {p,check,ende,rein}=await start(Q);
 for(const id of Object.keys(SOLL)){const S0=SOLL[id];
 const r=await p.evaluate(async(id)=>{const T=await import('./three.module.min.js'),S=await import('./js/ships.js');
  const t0=performance.now();let w=S.buildShip(id);while(w.userData.quelle!=='glb'&&performance.now()-t0<60000){await new Promise(r=>setTimeout(r,200));w=S.buildShip(id);}
  const lod=[];w.traverse(o=>{if(o.isLOD)lod.push(o);});const L=lod[0];
  const tri=o=>{let n=0;o.traverse(m=>{if(m.isMesh){const g=m.geometry;n+=(g.index?g.index.count:g.attributes.position.count)/3;}});return Math.round(n);};
  const mass=new T.Box3().setFromObject(w).getSize(new T.Vector3());
  const mats=new Set();w.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(m=>mats.add(m));});const M=[...mats];
  const haut=M.filter(m=>/^(rumpf|lack|metall|container|warn|haut)/.test(m.name||'')||m.map);
  const res=await fetch('modelle/'+id+'.glb');const bytes=(await res.arrayBuffer()).byteLength;
  const G=ASTRO;G.flight.setShip(id);const flug=G.flight.model&&G.flight.model.userData.quelle;G.flight.setShip(null);
  const schau=[];G.interior&&G.interior.scene.traverse(o=>{if(o.userData&&o.userData.schiff===id)schau.push(o.userData.quelle);});
  return {quelle:w.userData.quelle,stufen:L?L.levels.length:0,abst:L?L.levels.map(l=>l.distance):[],tri:L?L.levels.map(l=>tri(l.object)):[],mass:[mass.x,mass.y,mass.z].map(v=>+v.toFixed(2)),
   farben:M.filter(m=>!(m.name||'').startsWith('leucht')&&!m.transparent).every(m=>m.vertexColors),haut:haut.length,glas:M.some(m=>m.transparent),leucht:M.filter(m=>m.emissiveIntensity>=1.5&&m.emissive&&m.emissive.getHex()).length,
   bytes,schau,flug};},id);
 console.log(id,JSON.stringify(r));const N=id.toUpperCase();
 check(r.quelle==='glb',N+' kommt aus modelle/'+id+'.glb');
 check(r.stufen===3&&r.abst[1]>20&&r.abst[2]>r.abst[1],N+': drei Detailstufen ('+r.abst.join(' / ')+' m)');
 check(r.tri[0]>S0.tri[0]&&r.tri[0]<S0.tri[1]&&r.tri[1]<r.tri[0]*0.45&&r.tri[2]<r.tri[1]*0.45,N+': Flächen je Stufe '+r.tri.join(' / '));
 check(r.mass.every((v,i)=>Math.abs(v-S0.mass[i])<0.05),N+': Maße wie Bauplan '+r.mass.join(' × '));
 check(r.farben,N+': gebackene Schatten (Eckfarben) an allen festen Materialien');
 check(r.haut>=6,N+': Spiel-Materialien auf Rumpf, Lack, Metall ('+r.haut+')');
 check(r.glas&&r.leucht>=4,N+': Glas und Leuchtteile ('+r.leucht+')');
 check(r.bytes<S0.mb*1e6,N+': Datei klein genug ('+(r.bytes/1e6).toFixed(2)+' MB)');
 check(r.flug==='glb',N+' im Flug aus der Datei');
 check((['l3','s8','w56','m5','r40'].includes(id)?!r.schau.length:r.schau.length>0)&&r.schau.every(q=>q==='glb'),N+(['l3','s8','w56','m5','r40'].includes(id)?' steht nicht bei Luxx, nur bei seinem Händler (':' im Schauraum getauscht (')+r.schau.join(',')+')');}
  // T4-5: Bauteile der Station aus der Werkstatt
 const st=await p.evaluate(async()=>{const S=ASTRO.station;for(let i=0;i<80&&Object.keys(S.teileGeladen||{}).length<9;i++)await new Promise(r=>setTimeout(r,250));
  const T=await import('./three.module.min.js'),out={};for(const [art,l] of Object.entries(S.teileGeladen||{})){let tri=[0,0,0],farben=true,leer=0;l.levels.forEach((lv,i)=>lv.object.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;tri[i]+=(g.index?g.index.count:g.attributes.position.count)/3;if(!o.material)leer++;if(o.material&&o.material.vertexColors&&!g.attributes.color)farben=false;const ca=g.attributes.color;if(ca&&!(ca.array instanceof Float32Array)&&!ca.normalized)farben=false;}));
   out[art]={tri:tri.map(Math.round),farben,leer,ersatzAus:!S.ersatz[art]||!S.ersatz[art].visible,abst:l.levels.map(v=>v.distance)};}
  const fehlt=Object.entries(S.M).filter(([,m])=>!m).map(([k])=>k);return {arten:Object.keys(out).sort(),out,fehlt,rumpfD:!!S.M.rumpfD,fensterZ:!!S.M.fensterZ,teile:S.teile.length};});
 console.log('station',JSON.stringify(st));
 check(st.arten.join()==='antenne,container,knoten,kran,luke,pad,port,ring,speiche','Station: 9 Bauteile (Kräne, Antenne, Ringknoten, Ring, Speichen, Ports, Pads, Lukenringe, Container) aus der Werkstatt '+st.arten.join(','));
 check(Object.values(st.out).every(o=>o.ersatzAus&&o.farben&&!o.leer&&o.tri[1]<o.tri[0]&&o.tri[2]<o.tri[1]&&o.abst[1]>100),'Station: drei Detailstufen, Code-Modell ausgeblendet, Eckfarben (normiert, kein Leuchtfleck) '+JSON.stringify(Object.fromEntries(Object.entries(st.out).map(([k,o])=>[k,o.tri]))));
 check(st.rumpfD&&st.fensterZ,'Station: Materialien rumpfD und fensterZ vorhanden (bis 1.40 fehlten sie)');
 // T4-7: Geräte und Möbel innen aus der Werkstatt (modelle/m-*.glb): getauscht, drei Detailstufen, wenige Materialien, Eckfarben, Bildschirme bleiben
 await rein();
 const mo=await p.evaluate(async()=>{const I=ASTRO.interior;for(let i=0;i<120&&!I.moebelFertig;i++)await new Promise(r=>setTimeout(r,250));
  const je={};let ohneLod=0,codeReste=0,farben=true,mats=0,schirme=0;I.scene.traverse(o=>{if(!o.userData.modell)return;const t=o.userData.einrichtung.teil;je[t]=(je[t]||0)+1;
   const L=o.children.find(c=>c.isLOD);if(!L||L.levels.length!==3){ohneLod++;return;}mats=Math.max(mats,L.levels[0].object.children.length);
   L.levels.forEach(lv=>lv.object.children.forEach(m=>{const A=m.geometry.attributes.color;if(!m.material.emissive||m.material.emissive.getHex()===0){if(!A||!(A.normalized||A.array instanceof Float32Array))farben=false;}}));
   o.traverse(c=>{if(!c.isMesh)return;let q=c;while(q&&q!==o&&!q.isLOD)q=q.parent;if(q&&q.isLOD)return;if(c.material.emissiveMap)schirme++;else codeReste++;});});
  const bytes={};for(const id of ['m-terminal','m-konsole','m-theke','m-werkbank','m-reaktor','m-akku','m-tank','m-ofen']){const r=await fetch('modelle/'+id+'.glb');bytes[id]=(await r.arrayBuffer()).byteLength;}
  return {stat:I.moebelStat,je,ohneLod,codeReste,farben,mats,schirme,bytes};});
 const summe=Object.values(mo.bytes).reduce((a,b)=>a+b,0);
 check(mo.stat&&mo.stat.getauscht>=32&&Object.keys(mo.je).sort().join()==='batterieschrank,konsole,reaktor,schmelzofen,terminal,theke,wassertank,werkbank','Innen: Terminals, Konsolen, Theken, Werkbank, Reaktor, Akkuschränke, Wassertanks und Schmelzofen aus der Werkstatt '+JSON.stringify(mo.je));
 check(mo.ohneLod===0&&mo.codeReste===0,'Innen: drei Detailstufen je Möbel, Code-Körper ausgeblendet (Reste '+mo.codeReste+')');
 check(mo.schirme>=30,'Innen: Bildschirme mit Text bleiben aus dem Code ('+mo.schirme+')');
 check(mo.farben,'Innen: gebackene Schatten (Eckfarben, normiert) an allen festen Materialien');
 check(mo.mats<=6,'Innen: höchstens 6 Materialien je Möbel = wenige Zeichenaufrufe ('+mo.mats+')');
 check(summe<3.5e6,'Innen: Dateien zusammen klein genug ('+(summe/1e6).toFixed(2)+' MB)');
 // T6-4: Versorgungsfrachter „Pelikan“ und Bauteile der Werkstatt
 const t64=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),S=await import('./js/ships.js'),B=await import('./js/daten/bauteile.js'),G=ASTRO;
  const tri=o=>{let n=0;o.traverse(m=>{if(m.isMesh){const g=m.geometry;n+=(g.index?g.index.count:g.attributes.position.count)/3;}});return Math.round(n);},lodVon=w=>{let l=null;w.traverse(o=>{if(o.isLOD&&!l)l=o;});return l;},gr=o=>{const v=new T.Box3().setFromObject(o).getSize(new T.Vector3());return [v.x,v.y,v.z].map(x=>+x.toFixed(2));};
  const groesse=async f=>(await (await fetch('modelle/'+f+'.glb')).arrayBuffer()).byteLength;
  let w=S.frachterModell();for(let i=0;i<120&&w.userData.quelle!=='glb';i++)await new Promise(r=>setTimeout(r,250));const L=lodVon(w);
  const vf2={quelle:w.userData.quelle,spiel:G.frachter.aussen.userData.quelle,stufen:L?L.levels.map(l=>tri(l.object)):[],mass:gr(w),bytes:await groesse('vf2'),duesen:S.DUESEN.vf2.length};
  const vorher=S.eigenesModell(B.VORLAGEN.sammler.teile),erst=vorher.userData.quelle,da=await S.bauteileBereit(),teile={};
  for(const t of B.BAUTEILE){const o=S.teilModell(t.id,0,0,0),b=new T.Box3().setFromObject(o);let farben=true,mats=0;o.traverse(m=>{if(m.isMesh){mats++;if(!m.material||(!/^(leucht|glas)/.test(m.material.name)&&!m.material.vertexColors))farben=false;}});teile[t.id]={tri:tri(o),max:+Math.max(...b.min.toArray().map(Math.abs),...b.max.toArray().map(Math.abs)).toFixed(3),mats,farben};}
  const TL=[['cockpit',0,0,-1,0],['rumpf',0,0,0,0],['rumpf',0,0,1,0],['rumpf',1,0,0,0],['rumpf',-1,0,0,0],['triebwerk',0,0,2,0],['duese',1,0,-1,0],['solar',2,0,0,1]],m=S.eigenesModell(TL),E=lodVon(m),einzeln=TL.reduce((a,t)=>a+tri(S.teilModell(...t)),0);
  const eigen={quelle:m.userData.quelle,stufen:E?E.levels.map(l=>tri(l.object)):[],einzeln,mass:gr(m),duesen:m.userData.duesen.length};
  S.setzeEigenesSchiff({name:'Probe',teile:TL});G.flight.setShip(null);G.flight.setShip('eigen');const strahlen=G.flight.strahlen.length,gluehen=G.flight.glows.length;G.flight.setShip(null);S.setzeEigenesSchiff(null);
  return {vf2,da,erst,nachher:vorher.userData.quelle,teile,eigen,strahlen,gluehen,bytes:await groesse('bauteile')};});
 console.log('t64',JSON.stringify(t64));{const v=t64.vf2,e=t64.eigen;
 check(v.quelle==='glb'&&v.spiel==='glb'&&v.stufen.length===3&&v.stufen[0]>15000&&v.stufen[0]<50000&&v.stufen[1]<v.stufen[0]*.45&&v.stufen[2]<v.stufen[1]*.45&&v.bytes<3.5e6&&v.duesen===4,'Pelikan aus der Werkstatt, auch im Spiel getauscht ('+v.stufen.join(' / ')+', '+(v.bytes/1e6).toFixed(2)+' MB)');
 check([9,7,25].every((x,i)=>Math.abs(v.mass[i]-x)<.05),'Pelikan: Maße '+v.mass.join(' × '));
 check(t64.da&&t64.erst==='code'&&t64.nachher==='glb'&&t64.bytes<3e6&&Object.values(t64.teile).every(t=>t.farben&&t.mats&&t.tri>100&&t.tri<5000&&t.max<1.01),'Eigenbau: 12 Bauteile aus der Werkstatt, alle bleiben in ihrer Zelle ('+(t64.bytes/1e6).toFixed(2)+' MB), wartendes Schiff getauscht (vorher '+t64.erst+')');
 check(e.quelle==='glb'&&e.stufen.length===3&&e.stufen[0]<e.einzeln&&e.stufen[1]<e.stufen[0]*.45&&e.stufen[2]<e.stufen[1]&&Math.abs(e.mass[0]-8)<.1&&t64.strahlen===2*e.duesen&&t64.gluehen>0,'Eigenbau: drei Detailstufen, verdeckte Flächen weg, Strahl je Triebwerk '+JSON.stringify(e));}
 // Teil 11: Wracks, Segmente und Kleinteile aus der Werkstatt
 const tr=await p.evaluate(async()=>{const T=await import('./three.module.min.js'),K=await import('./js/truemmer.js'),A=await import('./js/kern/asset.js'),D=await import('./js/data.js'),G=ASTRO,W=G.world,V=G.player.pos.constructor;
  await new Promise(r=>K.wennDa('wracks',r));await new Promise(r=>K.wennDa('schrott',r));
  const groesse=async f=>(await (await fetch('modelle/'+f+'.glb')).arrayBuffer()).byteLength,tri=v=>v?v.map(t=>Math.round(t.reduce((a,[g])=>a+(g.index?g.index.count:g.attributes.position.count)/3,0))):[],farben=v=>v.every(t=>t.every(([g,m])=>m.startsWith('leucht')||(g.attributes.color&&g.attributes.color.normalized)));
  const wracks={};for(const t of [...D.WRECK_TYPES,D.RIESE,D.SONDE,D.LANDER]){const w=G.wrecks.trudler(new V(0,900,0),new V(0,900,1),1e9,0,t),m=w.mesh;m.updateMatrixWorld(true);let weit=0;const q=new V();m.traverse(o=>{if(!o.isMesh)return;const P=o.geometry.attributes.position;for(let i=0;i<P.count;i++)weit=Math.max(weit,q.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).distanceTo(w.c));});let koerper=0,lod=0,alt=0;m.traverse(o=>{if(o.isLOD)lod++;});m.traverse(o=>{if(o.isMesh&&!o.geometry.userData.fest)alt++;});if(!m.userData.stuecke)koerper=m.children[0].levels[0].object.children.length;
   wracks[t.id]={werk:!!m.userData.werkstatt,lod,alt,koerper,stuecke:m.userData.stuecke?m.userData.stuecke.length:0,passt:+(weit/(w.r/.85)).toFixed(2)};G.scene.remove(m);G.wrecks.list.splice(G.wrecks.list.indexOf(w),1);}
  const formen={};let fOk=true;for(const v of [...W.shapes.flat(),...W.lumps]){const f=K.vorlage(v.form);formen[v.form]=tri(f);if(!f||!farben(f)||f.some(t=>t.length!==1)||v.hi!==f[0][0][0]||typeof v.mat!=='string'||!W.mats[v.mat])fOk=false;}
  const s=W.sectors[0];const gebaut=s.keys.every(k=>k.hi.geometry.userData.fest&&k.lo.geometry.userData.fest&&k.mini.geometry.userData.fest&&!Array.isArray(k.hi.material));
  const seg={};for(const typ of Object.keys(K.SEGMENTE)){const f=G.funde.segment(new V(0,900,0),1,typ,1);seg[typ]=!!f.bake&&f.mesh.children[0].isLOD;G.funde.weg(f);}const pk=G.funde.paket(new V(0,900,0),50,50,10,0),paket=pk.mesh.children.length;G.funde.weg(pk);
  const pz=G.wrecks.list.find(w=>w.panzer);return {bytes:[await groesse('wracks'),await groesse('schrott')],stand:[W.formen],wracks,formen,fOk,gebaut,seg,paket,platten:pz?pz.platten&&pz.platten.children.length:-1,farben:['stufe','sat','kapsel','tank','modul','sonde','lander'].every(n=>farben(K.vorlage(n))),tri:Object.fromEntries(['stufe','sat','kapsel','tank','modul','sonde','lander','bk_kern'].map(n=>[n,tri(K.vorlage(n))]))};});
 console.log('truemmer',JSON.stringify(tr));
 check(Object.values(tr.wracks).every(w=>w.werk&&w.lod>=1&&!w.alt&&w.koerper<=5)&&tr.wracks.funksat.stuecke===9,'Wracks: alle 8 Arten aus der Werkstatt, höchstens 5 Materialien, Stücke für die Harpune bleiben '+JSON.stringify(tr.wracks));
 check(Object.values(tr.wracks).every(w=>w.passt>.5&&w.passt<1.05),'Wracks: neues Modell bleibt in der alten Trefferkugel und füllt sie mindestens halb '+Object.values(tr.wracks).map(w=>w.passt).join(' / '));
 check(tr.farben&&Object.values(tr.tri).every(t=>t.length===3&&t[0]<40000&&t[1]<t[0]*.45&&t[2]<t[1]*.45),'Wracks: drei Detailstufen, Schatten und Ruß in den Eckfarben '+JSON.stringify(tr.tri));
 check(tr.fOk&&tr.stand[0]===21&&tr.gebaut&&Object.values(tr.formen).every(t=>t[0]<=950&&t[1]<=150&&t[2]<=30),'Kleinteile: alle Formen aus der Werkstatt, ein Material je Form, sparsam in der Ferne '+JSON.stringify(tr.formen));
 check(Object.values(tr.seg).every(x=>x)&&tr.paket===9&&(tr.platten===-1||tr.platten>=6),'Segmente mit Bergungsbake, Netzpaket gefüllt, Panzerplatten ('+tr.platten+')');
 check(tr.bytes[0]<9e6&&tr.bytes[1]<1e6,'Schrott-Dateien klein genug ('+tr.bytes.map(b=>(b/1e6).toFixed(2)).join(' + ')+' MB)');
 // Teil 6: Cockpit von innen aus der Werkstatt (die Saugdüse der Libelle liegt unter dem Fenster, im Cockpit nicht zu sehen), Bug vor der Scheibe (beim Eigenbau ausgeblendet), Triebwerksstrahl
 const cp=await p.evaluate(async()=>{const G=ASTRO,F=G.flight,C=await import('./js/cockpit.js'),S=await import('./js/ships.js'),B=await import('./js/daten/bauteile.js'),aus={};
  for(const id of Object.keys(C.SCHIRME)){F.setShip(id);for(let i=0;i<120&&!F.ck.modell;i++)await new Promise(r=>setTimeout(r,250));const m=F.ck.modell;let tri=0,farben=true;const mats=new Set();m&&m.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;tri+=(g.index?g.index.count:g.attributes.position.count)/3;mats.add(o.material.name);if(o.material.vertexColors&&!g.attributes.color)farben=false;});
   F.thrust=1;const bytes=m?(await(await fetch('modelle/cp-'+id+'.glb')).arrayBuffer()).byteLength:0;aus[id]={da:!!m,tri:Math.round(tri),mats:mats.size,farben,schirme:Object.keys(F.ck.schirme),duese:!!F.ck.teile.duese,strahlen:F.strahlen.length,gluehen:F.glows.length,bytes};}
  S.setzeEigenesSchiff({name:'Probe',teile:[['cockpit',0,0,0],['triebwerk',0,0,1]]});F.setShip('eigen');for(let i=0;i<120&&!F.ck.modell;i++)await new Promise(r=>setTimeout(r,250));const bug=F.ck.modell&&F.ck.modell.getObjectByName('BUG');aus.eigen={da:!!F.ck.modell,bugAus:!!bug&&!bug.visible,plan:!!F.ck.schirme.bauplan};F.setShip(null);S.setzeEigenesSchiff(null);return aus;});
 console.log('cockpit',JSON.stringify(cp));
 for(const [id,c] of Object.entries(cp))if(id!=='eigen'){check(c.da&&c.farben&&c.tri>15000&&c.tri<45000&&c.mats<=22&&c.bytes<2.6e6&&c.schirme.includes('holo')&&(c.duese||['l3','s8','w56','m5','r40'].includes(id)),id+': Cockpit aus der Werkstatt ('+c.tri+' Flächen, '+(c.bytes/1e6).toFixed(2)+' MB)');check(c.strahlen>=2&&c.gluehen>0,id+': Triebwerke glühen und haben einen Strahl');}
 check(cp.eigen.da&&cp.eigen.bugAus&&cp.eigen.plan,'Eigenbau: neues Cockpit mit Bauplan, ohne K1-Bug '+JSON.stringify(cp.eigen));
 await ende();})();
