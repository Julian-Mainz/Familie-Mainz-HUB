// Luke und Schleuse der begehbaren Schiffe: Bild für Bild (60 je Sekunde) darf Astro beim Öffnen und Schließen nie durch den Boden sinken und die
// Augenhöhe nie springen – an Pad C1 von Depot-01 und auf der Nordstern-Werft, im Stehen, im Weiterlaufen und am Rand der Kammer
// node Astro/tests/tluke.cjs low [b1|mf40|l3|s8|w56|m5|r40]
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein}=await start(process.argv[2]||'low');await rein();
 const ids=await p.evaluate(async nur=>{const G=window.G=ASTRO,T=window.T=await import('./three.module.min.js');window.BORD=(await import('./js/daten/schiffsraeume.js')).BORD;
  window.warte=async f=>{for(let i=0;i<150&&!f();i++)await new Promise(r=>setTimeout(r,200));return !!f();};window.F=()=>G.werft.an?G.werft:G.interior;
  // Schiffskoordinaten → Laufkoordinaten (Station oder Werft)
  window.lok=(x,z)=>{const m=G.bord.geparkt();m.updateWorldMatrix(true,false);const v=new T.Vector3(x,0,z).applyMatrix4(m.matrixWorld);if(G.werft.an)v.sub(G.werft.group.position);return v;};
  window.blick=(x,z)=>{const I=F(),q=lok(x,z);G.player.yaw=Math.atan2(-(q.x-I.pos.x),-(q.z-I.pos.z));G.player.pitch=0;};
  window.blickBord=(x,z)=>{const B=G.bord;G.player.yaw=Math.atan2(-(x-B.pos.x),-(z-B.pos.z));G.player.pitch=0;};
  // läuft t Sekunden in Bildern von 1/60 s; merkt sich je Bild Ort und Augenhöhe über dem Schiffsboden
  window.film=(t,taste,ende)=>{const k=G.player.keys,L=[];G.settings.bob=false;if(taste)k.add(taste);for(let i=0;i<t*60;i++){G.paused=false;G.player.locked=true;G.step(1/60,1/60);const B=G.bord,I=F(),m=B.matrix(),e=m.elements[13]*1,y0=G.werft.an?G.werft.group.position.y:0;let q;if(B.an){q=[B.pos.x,B.pos.z,B.pos.y,G.camera.position.y-e];}else{const l=B.lokal(I.pos.x,I.pos.z);q=l?[l.x,l.z,I.pos.y+y0-e,G.camera.position.y-e]:null;}L.push({an:B.an,auf:+B.auf.toFixed(2),rein:!!B.rein,q});if(ende&&ende())break;}if(taste)k.delete(taste);return L;};
  window.urteil=(L,D)=>{const K=D.kammer;let tief=0,sprung=0,wo=null;for(let i=0;i<L.length;i++){const a=L[i],b=L[i-1];if(!a.q)continue;if(a.q[2]<K.y-.03){const t=K.y-a.q[2];if(t>tief){tief=t;wo=[a.auf,a.q[0],a.q[1]].map(v=>+v.toFixed(2));}}if(b&&b.q){const s=Math.abs(a.q[3]-b.q[3]);sprung=Math.max(sprung,s);}}return {tief:+tief.toFixed(2),sprung:+sprung.toFixed(3),wo,an:L[L.length-1].an};};
  return Object.keys(BORD).filter(i=>!nur||i===nur);},process.argv[3]);
 for(const ort of ['Depot','Werft'])for(const id of ids){const D=`${id.toUpperCase()} ${ort}: `;
  const da=await p.evaluate(async([id,ort])=>{const I=G.interior,st=G.state,W=G.werft;if(G.bord.an)G.bord.verlassen();if(st.shipAt==='space')G.flight.setShip(null);st.ships=['k1','b1','mf40','l3','s8','w56','m5','r40'];
   if(ort==='Depot'){st.shipSel=id;st.shipAt='hangar';st.shipPad='C1';I.setHangarShip(id,'C1');const [x,z]=G.stegEnde('C1');G.inside=true;I.betreten(x,z);const a=await warte(()=>G.bord.geparkt());I.setHangarShip(id,'C1');await G.bord.laden(id);G.step(.1);return a;}
   W.bereitstellen(id);if(!W.an)W.betreten(0,40);W.eigenesZeigen();const [x,z]=W.amSchiff(W.schiffe[0]);W.pos.set(x,0,z);const a=await warte(()=>W.lod&&G.bord.geparkt());await G.bord.laden(id);G.step(.1);return a&&G.bord.parkId===id;},[id,ort]);
  check(da,D+'steht bereit');
  // Einstieg: die Rampe hinauf; in der Kammer stehen bleiben, weiterlaufen oder umdrehen
  for(const art of ['stehen','weiter','zurück','seite'])for(const quer of [0,.35]){const r=await p.evaluate(([id,art,quer])=>{const B=G.bord,D=BORD[id],K=D.kammer,f=D.rampe.fuss,I=F();if(B.an)B.hinaus();B.auf=B.aufWill=0;B.rein=B.warten=false;G.step(.05);const q=lok(f[0]-1,f[1]+quer);I.pos.set(q.x,0,q.z);I.vel.set(0,0,0);I.vy=0;I.etage=0;I.stufe=0;blick(K.mitte[0],f[1]+quer);G.step(.05);B.klappe(true);film(2.4);
    const L=film(6,'KeyW',()=>B.rein);if(!B.rein)return {ohne:true,x:B.lokal(I.pos.x,I.pos.z).toArray()};if(art==='zurück')blick(f[0]-3,f[1]+quer);if(art==='seite')G.player.yaw+=Math.PI/2;const M=film(4,art==='stehen'?null:'KeyW',()=>B.an);M.push(...film(.3));const M2=[...L.slice(-2),...M];window.LETZT=M2;return urteil(M2,D);},[id,art,quer]);
   check(!r.ohne&&r.tief<.02&&r.sprung<.06&&r.an,D+`Luke schließt, ${art}${quer?' am Rand':''} `+JSON.stringify(r));
   // Ausstieg: Luke öffnet, sofort loslaufen (oder warten), Rampe hinunter – solange man über Kammer oder Rampe ist, trägt der Boden
   const a=await p.evaluate(([id,art,quer])=>{const B=G.bord,D=BORD[id],K=D.kammer,f=D.rampe.fuss;if(!B.an)B.anBord(id,...K.mitte,false);const p=D.punkte.find(q=>q.tun==='luke');B.pos.set(K.mitte[0],K.y,K.mitte[1]+quer);B.vel.set(0,0,0);film(.4);blickBord(f[0]-3,K.mitte[1]+quer);const V=film(.05),r={};B.near&&(r.l=B.near.label);B.TUN.luke.f();const I=F();blick(f[0]-3,f[1]+quer);if(art==='zurück')G.player.yaw+=Math.PI;if(art==='seite')G.player.yaw+=Math.PI/2;
    const L=[...V,...film(art==='stehen'?2.4:1.2,art==='stehen'?null:'KeyW')];blick(f[0]-3,f[1]+quer);if(B.an)return {wiederDrin:1};L.push(...film(4,'KeyW',()=>I.pos.y<.02));let tief=0,sprung=0,wo=null,wo2;const R=D.rampe;for(let i=1;i<L.length;i++){const q=L[i].q,o=L[i-1].q;if(!q)continue;const h=B.hoch,soll=q[0]>K.r[0]?K.y:q[0]>R.r[0]?(R.oben+h)*(1-(R.r[2]-q[0])/(R.r[2]-R.r[0]))-h:null;if(soll!=null&&soll-q[2]>tief){tief=soll-q[2];wo=[L[i].auf,q[0],q[1],q[2]].map(v=>+v.toFixed(2));}const d=Math.abs(q[3]-o[3]);if(d>sprung){sprung=d;wo2=[L[i].auf,...q].map(v=>+v.toFixed(2));}}window.LETZT=L;return {...r,tief:+tief.toFixed(2),sprung:+sprung.toFixed(3),wo,wo2,unten:+I.pos.y.toFixed(2),an:B.an};},[id,art,quer]);
   check(a.tief<.02&&a.sprung<.06&&!a.an&&a.unten<.05,D+`Luke öffnet, ${art}${quer?' am Rand':''} `+JSON.stringify(a));
  }
  // Luke öffnen, während Astro unter der ausfahrenden Rampe steht: Er wird sanft davor geschoben, nichts hebt ihn an
  const u=await p.evaluate(id=>{const B=G.bord,D=BORD[id],R=D.rampe,I=F();if(B.an){B.verlassen();}B.auf=B.aufWill=0;B.rein=B.warten=false;G.step(.05);const m=(R.r[1]+R.r[3])/2,q=lok(R.r[2]-.75,m);I.pos.set(q.x,0,q.z);I.vel.set(0,0,0);I.vy=0;I.etage=0;I.stufe=0;blick(R.r[2],m);G.step(.05);const da=B.hinweisAussen();B.klappe(true);const L=film(2.6);let sprung=0,weit=0;for(let i=1;i<L.length;i++){const a=L[i].q,b=L[i-1].q;sprung=Math.max(sprung,Math.abs(a[3]-b[3]));weit=Math.max(weit,Math.hypot(a[0]-b[0],a[1]-b[1]));}const e=L[L.length-1].q;return {da:!!da,sprung:+sprung.toFixed(3),weit:+weit.toFixed(3),davor:e[0]<R.r[0],y:+I.pos.y.toFixed(2)};},id);
  check(u.sprung<.03&&u.weit<.08&&u.davor&&u.y===0,D+'unter der Rampe wird Astro davor geschoben '+JSON.stringify(u));
 }
 await ende();})();
