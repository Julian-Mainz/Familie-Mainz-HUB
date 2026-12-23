// Teil 3 (T3-3): Grundriss – Hub und vier Streben, fünf Decks (Teil 7), Treppe, Aufzug, Galerie, acht ASOP-Terminals, ferne Räume ausgeblendet
// node Astro/tests/tgrundriss.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein,walk}=await start(process.argv[2]||'low');await rein();
 const raum=()=>p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),I=ASTRO.interior;return [R.raumBei(I.pos.x,I.pos.z,I.pos.y),I.etage,+I.pos.y.toFixed(2)];});
 // 1 Jedes Deck: jeder öffentliche Raum ist vom Aufzug aus zu Fuß erreichbar
 const er=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),I=ASTRO.interior,{bx,bz}=ASTRO.interior.rasterGrenzen,C=0.2,out={};for(let e=0;e<R.ETAGEN.length;e++){const G=I.grids[e],K=I.aufzug.kabinen[e];
  const seen=new Uint8Array(G.W*G.H),q=[],cell=(x,z)=>[Math.floor((x-bx[0])/C),Math.floor((z-bz[0])/C)],[si,sj]=cell(K.cx,K.cz);q.push(sj*G.W+si);seen[sj*G.W+si]=1;
  while(q.length){const k=q.pop(),i=k%G.W,j=(k-i)/G.W;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=G.W||b>=G.H)continue;const n=b*G.W+a;if(seen[n]||!G.g[n])continue;seen[n]=1;q.push(n);}}
  for(const id of R.WELT_IDS){if(R.etageVon(id)!==e||R.RAEUME[id].nurPersonal)continue;const [x0,z0,x1,z1]=R.weltBox(id);let tot=0,ok=0;for(let x=x0+0.5;x<x1;x+=0.6)for(let z=z0+0.5;z<z1;z+=0.6){const [i,j]=cell(x,z);if(G.g[j*G.W+i]){tot++;if(seen[j*G.W+i])ok++;}}out[id]=tot?Math.round(ok/tot*100):-1;}}return out;});
 const zuwenig=Object.entries(er).filter(([,v])=>v<30);
 check(Object.keys(er).length>=38&&!zuwenig.length,'Alle Räume auf allen fünf Decks vom Aufzug aus zu Fuß erreichbar ('+Object.keys(er).length+') '+JSON.stringify(zuwenig));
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
 const ku=await p.evaluate(()=>{const G=ASTRO,I=G.interior;I.platz(-42,300,0);G.step(0.3);const an=Object.entries(I.raumGruppen).filter(([,g])=>g.visible).map(([k])=>k);I.platz(0,300,0);G.step(0.3);const hub=Object.entries(I.raumGruppen).filter(([,g])=>g.visible).length;return {an,hub,alle:Object.keys(I.raumGruppen).length,licht:I.scene.getObjectsByProperty('isLight',true).length};});
 check(ku.an.includes('loungeC')&&!ku.an.includes('schauraum')&&!ku.an.includes('werkstatt')&&!ku.an.includes('quartier')&&ku.hub>=ku.an.length&&ku.hub<ku.alle-8,'Ferne Räume ausgeblendet, nahe sichtbar '+JSON.stringify(ku));
 // 5 Aufzug: Tür geht erst nach dem Rufen auf, Fahrt zu jedem Deck, hinaus in den richtigen Raum; mit geschlossener Tür kommt niemand hinein oder hinaus
 const lift=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),G=ASTRO,I=G.interior,A=I.aufzug,out=[];const lauf=(yaw,n)=>{G.player.yaw=yaw;G.player.keys.add('KeyW');for(let i=0;i<n;i++)G.step(0.05);G.player.keys.delete('KeyW');};
  const k0=A.kabinen[0];I.platz(k0.cx+k0.nx*9,k0.cz+k0.nz*9,0);G.player.yaw=0;for(let i=0;i<20;i++)G.step(0.05);const zu=!I.free(k0.cx+k0.nx*2,k0.cz+k0.nz*2,0),draussen=A.fahren(1);I.platz(k0.cx+k0.nx*5,k0.cz+k0.nz*5,0);for(let i=0;i<20;i++)G.step(0.05);const vonSelbst=k0.auf>0,gerufen=A.rufen(0);for(let i=0;i<50;i++)G.step(0.05);lauf(Math.atan2(k0.nx,k0.nz),34);const drin=!!A.hier();
  for(const ziel of [1,3,2,4,0]){const ok=A.fahren(ziel),fest=(I.pos.x-A.kabinen[I.etage].cx);let t=0,auf=0;while(A.fahrt&&t<20){G.step(0.05);t+=0.05;auf=Math.max(auf,A.kabinen[I.etage].auf*(A.fahrt&&A.fahrt.t>0.1?1:0));}for(let i=0;i<20;i++)G.step(0.05);const k=A.kabinen[ziel];lauf(Math.atan2(-k.nx,-k.nz),26);out.push({ziel,ok,t:+t.toFixed(1),auf,raum:R.raumBei(I.pos.x,I.pos.z,I.pos.y),soll:k.tuer.zwischen[0],y:+I.pos.y.toFixed(1),sollY:R.ETAGEN[ziel]});I.platz(k.cx,k.cz,ziel);for(let i=0;i<10;i++)G.step(0.05);}
  return {zu,draussen,vonSelbst,gerufen,drin,out};});
 check(lift.zu&&!lift.draussen&&!lift.vonSelbst&&lift.gerufen&&lift.drin&&lift.out.every(o=>o.ok&&o.raum===o.soll&&o.y===o.sollY&&o.t<5.5&&o.auf===0),'Aufzug fährt zu allen fünf Decks '+JSON.stringify(lift));
 await ende();})();
