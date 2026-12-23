// Geometrie der Station: Schilder nicht in Wänden, nichts ragt durch Wände, Kräne bleiben über dem Boden, Möbel haben Kollision
// node Astro/tests/tgeometrie.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,ende,rein,check}=await start(process.argv[2]||'low');await rein();
const r=await p.evaluate(async()=>{const G=ASTRO,I=G.interior,T=await import('./three.module.min.js'),R=(await import('./js/daten/raeume.js'));
  const BT=await import('./js/daten/betrieb.js'),voll={};BT.MODULE.forEach(m=>voll[m.id]=m.preise.length);G.state.betrieb=Object.assign(BT.neuerBetrieb(),{mod:voll});I.modulZeigen(voll);   // Teil 2: alle Module ausgebaut prüfen
  I.kulisse(1e5);const sc=I.scene;sc.updateMatrixWorld(true);   // Teil 3: für die Prüfung alles zeichnen
 const ray=new T.Raycaster(),out={schilder:[],moebel:[],ueberlapp:[]};
 const sichtbar=[];sc.traverse(o=>{if(o.isMesh&&o.visible&&!o.isSprite)sichtbar.push(o);});
 const istIn=(o,g)=>{while(o){if(o===g)return true;o=o.parent;}return false;};
 const name=o=>{let x=o;while(x){if(x.userData&&(x.userData.einrichtung||x.userData.schild))return x.userData.einrichtung?('moebel:'+x.userData.einrichtung.teil+'@'+x.userData.einrichtung.raum):('schild:'+x.userData.schild);x=x.parent;}return o.geometry&&o.geometry.type+(o.material&&o.material.name?':'+o.material.name:'');};
 // 1 Schilder
 sc.traverse(g=>{if(!g.userData.schild)return;const n=new T.Vector3(0,0,1).applyQuaternion(g.getWorldQuaternion(new T.Quaternion())),pl=g.children.find(c=>c.geometry&&c.geometry.type==='PlaneGeometry');if(!pl)return;const w=pl.geometry.parameters.width,h=pl.geometry.parameters.height;
  const probleme=[];for(const [u,v] of [[0,0],[-0.4,0.35],[0.4,0.35],[-0.4,-0.35],[0.4,-0.35]]){const pt=new T.Vector3(u*w,v*h,0.045).applyMatrix4(g.matrixWorld),von=pt.clone().addScaledVector(n,2.5);ray.set(von,n.clone().negate());const hits=ray.intersectObjects(sichtbar,false).filter(x=>x.distance>0.01);
   if(!hits.length){probleme.push('nichts');continue;}if(!istIn(hits[0].object,g))probleme.push('verdeckt von '+name(hits[0].object)+' ('+(2.5-hits[0].distance).toFixed(2)+' m davor)');
   else{const hinter=hits.find(x=>!istIn(x.object,g));if(hinter&&hinter.distance-hits[0].distance<0.06)probleme.push('steckt in '+name(hinter.object)+' (Abstand '+(hinter.distance-hits[0].distance).toFixed(3)+')');}}
  if(probleme.length)out.schilder.push({text:g.userData.schild,pos:g.position.toArray().map(v=>+v.toFixed(2)),probleme:[...new Set(probleme)]});});
 // 2 Möbel gegen Wände, Boden, Decke
 const boxen=[];sc.traverse(o=>{const e=o.userData.einrichtung;if(!e)return;const b=new T.Box3().setFromObject(o),raum=R.RAEUME[e.raum],[x0,z0,x1,z1]=R.weltBox(e.raum),H=raum.hoehe,Y=R.lage(e.raum).y0,f=[];b.min.y-=Y;b.max.y-=Y;
  if(b.min.x<x0+0.13)f.push('Wand x0 '+(x0+0.15-b.min.x).toFixed(2));if(b.max.x>x1-0.13)f.push('Wand x1 '+(b.max.x-x1+0.15).toFixed(2));if(b.min.z<z0+0.13)f.push('Wand z0 '+(z0+0.15-b.min.z).toFixed(2));if(b.max.z>z1-0.13)f.push('Wand z1 '+(b.max.z-z1+0.15).toFixed(2));
  if(b.min.y<-0.03)f.push('Boden '+(-b.min.y).toFixed(2));if(b.max.y>H+0.02)f.push('Decke '+(b.max.y-H).toFixed(2));if(f.length)out.moebel.push({teil:e.teil,raum:e.raum,f,box:[b.min.toArray(),b.max.toArray()].map(a=>a.map(v=>+v.toFixed(1)))});boxen.push({e,b});});
 // 3 Möbel gegeneinander
 for(let a=0;a<boxen.length;a++)for(let c=a+1;c<boxen.length;c++){const A=boxen[a],B=boxen[c];if(A.e.raum!==B.e.raum)continue;const i=A.b.clone().intersect(B.b);if(i.isEmpty())continue;const s=i.getSize(new T.Vector3());if(s.x>0.08&&s.y>0.08&&s.z>0.08)out.ueberlapp.push(A.e.raum+': '+A.e.teil+' × '+B.e.teil+' '+s.toArray().map(v=>v.toFixed(2)).join('×'));}
 // 4 Kräne über die Zeit
 out.kran=[];sc.traverse(o=>{const e=o.userData.einrichtung;if(!e||e.teil!=='laufkran')return;let minY=1e9,maxZ=-1e9,minZ=1e9;const Y=R.lage(e.raum).y0;const f=I.belebt.find(x=>x.raum===e.raum&&x.f);for(let t=0;t<400;t++){I.belebt.filter(x=>x.raum===e.raum).forEach(x=>x.f(1));o.updateMatrixWorld(true);const b=new T.Box3().setFromObject(o);minY=Math.min(minY,b.min.y-Y);minZ=Math.min(minZ,b.min.z);maxZ=Math.max(maxZ,b.max.z);}out.kran.push({raum:e.raum,minY:+minY.toFixed(2),z:[+minZ.toFixed(1),+maxZ.toFixed(1)],grund:R.weltBox(e.raum)});});
 // Teil 3: oberste Teile = Kinder der Raumgruppen und alles, was direkt in der Szene hängt
 const oben=[];for(const o of sc.children){if(o.userData.raumGruppe)oben.push(...o.children);else oben.push(o);}
 // 5 Alles, was durch eine Wand ragt (oberste Szenenteile, kleiner als 10 m)
 out.durch=[];for(const o of oben){if(!o.visible)continue;const b=new T.Box3().setFromObject(o);if(b.isEmpty())continue;const sz=b.getSize(new T.Vector3());if(Math.max(sz.x,sz.y,sz.z)>10)continue;
  for(const g of I.segs){const lo=(g.y0||0)+(g.basis||0),hi=g.H+(g.basis||0);if(b.max.y<lo+0.05||b.min.y>hi-0.05)continue;
   if(g.ax==='x'){if(b.min.x<g.at-0.17&&b.max.x>g.at+0.17&&b.max.z>g.a+0.05&&b.min.z<g.b-0.05)out.durch.push(name(o.isMesh?o:(o.children[0]||o))+' '+(o.userData.werkzeugAnzeige||'')+' x='+g.at+' z '+b.min.z.toFixed(1)+'..'+b.max.z.toFixed(1)+' y '+b.min.y.toFixed(1)+'..'+b.max.y.toFixed(1));}
   else{if(b.min.z<g.at-0.17&&b.max.z>g.at+0.17&&b.max.x>g.a+0.05&&b.min.x<g.b-0.05)out.durch.push(name(o.isMesh?o:(o.children[0]||o))+' '+(o.userData.werkzeugAnzeige||'')+' z='+g.at+' x '+b.min.x.toFixed(1)+'..'+b.max.x.toFixed(1)+' y '+b.min.y.toFixed(1)+'..'+b.max.y.toFixed(1));}}}
 // 6 Möbel ohne Kollision (man liefe hindurch)
 out.ohneKoll=[];sc.traverse(o=>{const e=o.userData.einrichtung;if(!e||['bodentext','laufkran','warnlampe','poster','infotafel','holotafel','pinnwand','bildschirmwand','lochwand','laserregal','griff'].includes(e.teil))return;const b=new T.Box3().setFromObject(o);if(b.min.y>1.6)return;const sz=b.getSize(new T.Vector3());if(sz.x<0.35&&sz.z<0.35)return;
  const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2,et=R.etageVon(e.raum);if(I.koll.frei(cx,cz,0.05,R.ETAGEN[et]+1)&&I.free(cx,cz,et))out.ohneKoll.push(e.raum+': '+e.teil+' bei '+cx.toFixed(1)+','+cz.toFixed(1));});
 // 7 große Teile (Schiffe, Kräne) innerhalb ihres Raums?
 out.gross=[];for(const o of oben){if(!o.visible)continue;const b=new T.Box3().setFromObject(o);if(b.isEmpty())continue;const sz=b.getSize(new T.Vector3());if(Math.max(sz.x,sz.z)<=10||Math.max(sz.x,sz.z)>200)continue;
  const c=b.getCenter(new T.Vector3()),rid=R.raumBei(c.x,c.z,b.min.y+0.1);if(!rid)continue;const [x0,z0,x1,z1]=R.weltBox(rid),H=R.RAEUME[rid].hoehe+R.lage(rid).y0;const f=[];if(b.min.x<x0+0.1)f.push('x0 '+(x0-b.min.x).toFixed(2));if(b.max.x>x1-0.1)f.push('x1 '+(b.max.x-x1).toFixed(2));if(b.min.z<z0+0.1)f.push('z0 '+(z0-b.min.z).toFixed(2));if(b.max.z>z1-0.1)f.push('z1 '+(b.max.z-z1).toFixed(2));if(b.max.y>H-0.1)f.push('decke '+(b.max.y-H).toFixed(2));
  if(f.length)out.gross.push(rid+' '+(o.userData.einrichtung?o.userData.einrichtung.teil:o.type+'/'+(o.children[0]&&o.children[0].type))+' '+sz.toArray().map(v=>v.toFixed(1)).join('×')+' '+f.join(', '));}
 return out;});
const eingebaut=s=>s.probleme.some(x=>/steckt in/.test(x)),verdeckt=s=>s.probleme.some(x=>/verdeckt/.test(x)&&!/m davor\)/.test(x)||/\(0\.[0-4]\d m davor\)/.test(x));
 check(!r.schilder.some(eingebaut),'Kein Schild steckt in einer Wand '+JSON.stringify(r.schilder.filter(eingebaut)));
 check(!r.schilder.some(verdeckt),'Kein Schild hinter Pfeilern oder Brüstungen '+JSON.stringify(r.schilder.filter(verdeckt)));
 const erlaubt=d=>/ z=287 x | z=281 x | x=-8 z 331\.9\.\.340\.1 y 1\.0\.\.1\.0| x=(26|32) z 286\.8\.\.287\.2 | z=314 x -10\.3\.\.-6\.7 | x=24 z 315\.2\.\.318\.8 | x=1 z 276\.2\.\.279\.8 | z=282 x -3\.8\.\.-0\.2 | x=-38 z 283\.2\.\.286\.8 /.test(d);   // Schleusenrahmen, offene Schleusentür und Aufzugtüren (fahren in die Wandtasche) gehen gewollt durch die Wand
 check(!r.durch.filter(d=>!erlaubt(d)).length,'Nichts ragt durch eine Wand '+JSON.stringify(r.durch.filter(d=>!erlaubt(d))));
 check(r.kran.length===2&&r.kran.every(k=>k.minY>=(k.raum==='werkstatt'?4:5)&&k.z[0]>=k.grund[1]+0.15&&k.z[1]<=k.grund[3]-0.15),'Laufkräne bleiben über Boden, Möbeln und Schiffen und in ihrem Raum '+JSON.stringify(r.kran));
 check(!r.moebel.filter(m=>m.f.some(x=>/Boden|Decke/.test(x))&&m.teil!=='laufkran').length,'Keine Möbel im Boden oder in der Decke '+JSON.stringify(r.moebel.filter(m=>m.f.some(x=>/Boden|Decke/.test(x)))));
 check(!r.ohneKoll.length,'Alle Möbel haben Kollision '+JSON.stringify(r.ohneKoll));await ende();})();
