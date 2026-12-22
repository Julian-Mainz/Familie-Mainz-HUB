// Teil 3 (T3-3): neuer Grundriss – Hub und vier Streben, zwei Etagen, Treppe, Galerie, acht ASOP-Terminals, ferne Räume ausgeblendet
// node Astro/tests/tgrundriss.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein,walk}=await start(process.argv[2]||'low');await rein();
 const raum=()=>p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),I=ASTRO.interior;return [R.raumBei(I.pos.x,I.pos.z,I.pos.y),I.etage,+I.pos.y.toFixed(2)];});
 // 1 Erdgeschoss: jeder öffentliche Raum ist vom Atrium aus zu Fuß erreichbar
 const er=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),I=ASTRO.interior,G=I.grids[0],{bx,bz}=ASTRO.interior.rasterGrenzen,C=0.2;
  const seen=new Uint8Array(G.W*G.H),q=[],cell=(x,z)=>[Math.floor((x-bx[0])/C),Math.floor((z-bz[0])/C)],[si,sj]=cell(8,300);q.push(sj*G.W+si);seen[sj*G.W+si]=1;
  while(q.length){const k=q.pop(),i=k%G.W,j=(k-i)/G.W;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=G.W||b>=G.H)continue;const n=b*G.W+a;if(seen[n]||!G.g[n])continue;seen[n]=1;q.push(n);}}
  const out={};for(const id of R.WELT_IDS){if(R.etageVon(id)!==0||R.RAEUME[id].nurPersonal)continue;const [x0,z0,x1,z1]=R.weltBox(id);let tot=0,ok=0;for(let x=x0+0.5;x<x1;x+=0.6)for(let z=z0+0.5;z<z1;z+=0.6){const [i,j]=cell(x,z);if(G.g[j*G.W+i]){tot++;if(seen[j*G.W+i])ok++;}}out[id]=tot?Math.round(ok/tot*100):-1;}return out;});
 const zuwenig=Object.entries(er).filter(([,v])=>v<30);
 check(Object.keys(er).length>=28&&!zuwenig.length,'Alle Räume im Erdgeschoss zu Fuß erreichbar ('+Object.keys(er).length+') '+JSON.stringify(zuwenig));
 // 2 Treppe hoch, Galerie, Leitstelle, Aussichtsdeck, Treppe runter
 await walk(-12.9,319.2,Math.PI/2,['KeyW'],7);const hoch=await raum();
 check(hoch[1]===1&&Math.abs(hoch[2]-6.6)<0.05,'Treppe hoch auf die Galerie '+JSON.stringify(hoch));
 const gel=await walk(-20,316.2,Math.PI,['KeyW'],3,1);check(gel[2]<317.2&&gel[1]>6.5,'Geländer hält am Treppenloch '+JSON.stringify(gel));
 await walk(-12,317,Math.PI,['KeyW'],4,1);const ls=await raum();check(ls[0]==='leitstelle'&&ls[1]===1,'Leitstelle oben über die Galerie erreichbar '+JSON.stringify(ls));
 await walk(14,317,Math.PI,['KeyW'],6,1);const ad=await raum();check(ad[0]==='aussichtsdeck'&&ad[1]===1,'Aussichtsdeck oben über die Galerie erreichbar '+JSON.stringify(ad));
 await walk(-23.6,319.2,-Math.PI/2,['KeyW'],6,1);const runter=await raum();check(runter[1]===0&&runter[2]<0.35,'Treppe wieder runter (unten an der Wand: unterste Stufe) '+JSON.stringify(runter));
 // 3 Acht Landepads, jedes mit ASOP-Terminal in seiner Lounge
 const pads=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),I=ASTRO.interior;return {daten:Object.keys(R.PADS).sort().join(),asop:[...new Set(I.inter.filter(e=>e.aktion==='landefeld').map(e=>e.raum))].sort().join(),label:I.padLabel('C2')};});
 check(pads.daten==='A1,A2,B1,B2,C1,C2,D1,D2'&&pads.asop==='loungeA,loungeB,loungeC,loungeD','8 Landepads, ASOP-Terminals in allen vier Lounges '+JSON.stringify(pads));
 // 4 Ferne Räume werden nicht gezeichnet, nahe schon
 const ku=await p.evaluate(()=>{const G=ASTRO,I=G.interior;I.platz(-118,300,0);G.step(0.3);const an=Object.entries(I.raumGruppen).filter(([,g])=>g.visible).map(([k])=>k);I.platz(0,300,0);G.step(0.3);const hub=Object.entries(I.raumGruppen).filter(([,g])=>g.visible).length;return {an,hub,alle:Object.keys(I.raumGruppen).length,licht:I.scene.getObjectsByProperty('isLight',true).length};});
 check(ku.an.includes('loungeC')&&!ku.an.includes('atrium')&&ku.an.length<6&&ku.hub>ku.an.length,'Ferne Räume ausgeblendet, nahe sichtbar '+JSON.stringify(ku));
 await ende();})();
