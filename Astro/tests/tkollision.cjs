// Kollision und Oberflächen (1.45): Treppe in jeder Spur, Wände im Obergeschoss, Station außen, eigenes Schiff, Normalen und Fugen
// node Astro/tests/tkollision.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein}=await start(process.argv[2]||'low');await rein();
 const lauf=(x,z,etage,yaw,sek,taste='KeyW')=>p.evaluate(([x,z,etage,yaw,sek,taste])=>{const G=ASTRO,I=G.interior;I.platz(x,z,etage);G.player.yaw=yaw;G.player.pitch=0;G.player.keys.add(taste);let sprung=0,y=I.pos.y;
  for(let i=0;i<sek*30;i++){G.step(1/30);sprung=Math.max(sprung,Math.abs(I.pos.y-y));y=I.pos.y;}G.player.keys.delete(taste);return {x:+I.pos.x.toFixed(2),y:+I.pos.y.toFixed(2),z:+I.pos.z.toFixed(2),sprung:+sprung.toFixed(2)};},[x,z,etage,yaw,sek,taste]);
 const W=Math.PI/2;
 // 1 Treppe hoch in jeder Spur, auch am Handlauf entlang, ohne Hängenbleiben
 for(const z of [317.5,318,318.5,319,319.4,319.6]){const s=await lauf(-13,z,0,W,5);check(s.y===6.6&&s.x<-23.4&&s.sprung<=0.31,`Treppe hoch, Spur z ${z} `+JSON.stringify(s));}
 const ab=await lauf(-25,318.5,1,-W,5);check(ab.y===0&&ab.x>-13.5&&ab.sprung<=0.31,'Treppe hinunter, Stufe für Stufe '+JSON.stringify(ab));
 const seite=await lauf(-18,316,0,Math.PI,2);check(seite.z<317.1&&seite.y===0,'Von der Seite nicht in die Treppe '+JSON.stringify(seite));
 const loch=await lauf(-19,316,1,Math.PI,2);check(loch.z<317.1&&loch.y===6.6,'Oben hält das Geländer am Treppenloch '+JSON.stringify(loch));
 // 2 Wände im Obergeschoss, auch dort, wo unten eine Tür ist
 const gal=await lauf(-14,316,1,0,2);check(gal.z>314.4,'Wand der Galerie über der Tür hält '+JSON.stringify(gal));
 const aus=await lauf(22,330,1,-W,2);check(aus.x<23.6,'Wand im Aussichtsdeck hält '+JSON.stringify(aus));
 // Durchgänge sind nicht zugestellt (Ladentheken ausgenommen)
 const eng=await p.evaluate(async()=>{const I=ASTRO.interior,R=await import('./js/daten/raeume.js'),o=[];for(const t of R.TUEREN)if(t.pad)I.padAuf[t.pad]=1;/* offene Außentüren, zu halten sie auch draußen auf (tlaufkarten) */for(const t of R.TUEREN){if(/werner|rumms/.test(t.id))continue;const e=R.etageVon(t.zwischen[0]);for(const d of [-1.5,-1,1,1.5]){let frei=0,n=0;for(let q=t.von+0.5;q<=t.bis-0.49;q+=0.1){n++;if(t.achse==='x'?I.free(t.bei+d,q,e):I.free(q,t.bei+d,e))frei++;}if(frei/n<0.65)o.push([t.id,d,+(frei/n).toFixed(2)]);}}return o;});
 check(!eng.length,'Alle Durchgänge sind frei '+JSON.stringify(eng));
 // 3 Station außen: jeder Punkt liegt in einem Bauteil und wird hinausgeschoben
 const aussen=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js'),S=G.station,o={};
  const probe=(n,l)=>{const a=S.group.localToWorld(l.clone()),q=a.clone();S.collide(q,new T.Vector3(),0.45);o[n]=+q.distanceTo(a).toFixed(2);};
  S.kloetze.forEach((k,i)=>probe('klotz'+i,k.p.clone().addScaledVector(k.a[1],0.05)));for(const w of [45,135,225,315])for(const r of [30,60,90])probe('ausleger'+w+'-'+r,new T.Vector3(r*Math.cos(w*Math.PI/180),-53+(r-19)*6/81,r*Math.sin(w*Math.PI/180)).add(new T.Vector3(0,0.3,0)));
  // Turm: rundum in jeder Höhe hinaus, nie hinein
  let schlecht=0;for(let w=0;w<360;w+=20)for(let y=-60;y<=14;y+=2){const l=new T.Vector3(16*Math.cos(w*Math.PI/180),y,16*Math.sin(w*Math.PI/180)),a=S.group.localToWorld(l.clone()),q=a.clone();for(let i=0;i<6;i++)S.collide(q,new T.Vector3(),0.45);if(S._turm(S.group.worldToLocal(q.clone()))<0.4)schlecht++;}o.turmHinaus=schlecht?0:1;return o;});
 check(Object.values(aussen).every(d=>d>0.3),'Turm, Solarflügel und Ausleger halten Astro auf ('+Object.keys(aussen).length+' Stellen) '+JSON.stringify(Object.entries(aussen).filter(([,d])=>d<=0.3)));
 // 4 Eigenes Schiff im All ist fest
 const schiff=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js'),F=G.flight;F.setShip('k1');F.place(new T.Vector3(0,400,0),0,0);F.holder.visible=true;const v=new T.Vector3(0,0,-2),q=F.holder.position.clone().add(new T.Vector3(0.1,0.1,0.1)),a=q.clone();F.anstossen(q,v,0.45);const weit=F.holder.position.clone().add(new T.Vector3(60,0,0)),w=weit.clone();F.anstossen(weit,v,0.45);return {innen:+q.distanceTo(a).toFixed(2),weit:+weit.distanceTo(w).toFixed(2)};});
 check(schiff.innen>0.5&&schiff.weit===0,'Eigenes Schiff ist von außen fest '+JSON.stringify(schiff));
 // 5a Nichts von der Außenhülle ragt in einen Raum, auch nicht mit einem Teil eines großen Dreiecks (1.51: schwarzer Keil vor Lounge D)
 const keile=await p.evaluate(async()=>{const S=ASTRO.station,T=await import('./three.module.min.js'),{HUELLE}=await import('./js/daten/station.js'),{ohneKaesten}=await import('./js/kern/schneiden.js'),R=HUELLE.map(h=>[h.id,h.innen.map((v,i)=>i<3?v+0.1:v-0.1)]),o={};S.group.updateMatrixWorld(true);const inv=S.group.matrixWorld.clone().invert();
  const flaeche=g=>{const P=g.attributes.position,a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();let A=0;for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1).sub(a);c.fromBufferAttribute(P,i+2).sub(a);A+=b.cross(c).length()/2;}return A;};
  S.group.traverse(m=>{if(!m.isMesh||!m.visible||m.isInstancedMesh)return;const g=new T.BufferGeometry(),q=m.geometry.index?m.geometry.toNonIndexed():m.geometry;g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(q.attributes.position.array),3));g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));g.computeBoundingBox();const B=g.boundingBox;
   for(const [id,b] of R){if(B.max.x<b[0]||B.min.x>b[3]||B.max.y<b[1]||B.min.y>b[4]||B.max.z<b[2]||B.min.z>b[5])continue;const h=ohneKaesten(g,[b]);if(h===g)continue;const d=flaeche(g)-flaeche(h);if(d>0.05)o[(m.name||m.parent.name||'huelle')+' in '+id]=+d.toFixed(2);}});return o;});
 check(!Object.keys(keile).length,'Außenhülle ragt in keinen Raum '+JSON.stringify(keile));
 // 5 Oberflächen: Normalen passen zur Dreiecksrichtung, Tiefenrang der Außenhülle liegt hinter dem Innenraum
 const fl=await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');let falsch=0,alle=0;const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3();
  G.station.group.traverse(m=>{if(!m.isMesh||!m.geometry.attributes.normal)return;const P=m.geometry.attributes.position,N=m.geometry.attributes.normal,I=m.geometry.index,z=(I?I.count:P.count);if(z>400000)return;for(let i=0;i<z;i+=3){const [x,y,w]=[0,1,2].map(k=>I?I.getX(i+k):i+k);a.fromBufferAttribute(P,x);b.fromBufferAttribute(P,y);c.fromBufferAttribute(P,w);b.sub(a);c.sub(a);b.cross(c);const f=b.length();if(f<0.02)continue;n.fromBufferAttribute(N,x);alle++;if(b.dot(n)/f< -0.2)falsch++;}});
  const E=await import('./js/kern/flaechen.js'),h=new T.MeshStandardMaterial(),i=new T.MeshStandardMaterial();E.tiefenRang(h,'rumpf',true);E.tiefenRang(i,'wand');return {alle,falsch,hinten:h.polygonOffsetUnits>i.polygonOffsetUnits};});
 check(fl.alle>5000&&fl.falsch===0&&fl.hinten,'Außenflächen richtig beleuchtet, Hülle hinter dem Innenraum '+JSON.stringify(fl));
 await ende();})();
