// T7-4: Leben an den Pads (Lotsen, Serviceplätze, Drohnen, Pendelschiff), Aussicht aus dem Aufzug, Technik auf dem Dach
// node Astro/tests/tpads.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein}=await start(process.argv[2]||'low');await rein();const E=(f,a)=>p.evaluate(f,a);
 await E(()=>{ASTRO.step(1);ASTRO.lauf=s=>{for(let i=0;i<s*10;i++)ASTRO.padleben.update(0.1);};});
 // 1 Serviceplätze: von jedem Pad aus begehbar, mit Geländer, und auf der Einstellfläche des Pads steht nichts im Weg
 const s1=await E(async()=>{const G=ASTRO,I=G.interior,D=await import('./js/daten/station.js'),[mx,mz]=D.DECK.mitte,schlecht=[];
  for(const q of D.SERVICEPLAETZE){const P=D.LANDEPADS.find(a=>a.id===q.id),geh=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/0.1);for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n+mx,z=a[1]+(b[1]-a[1])*i/n+mz;if(!I.free(x,z,0))return i/n;}return 1;};
   const mitte=P.mitte,w=q.platz(...D.SERVICE.lotse),d=[w[0]-q.o[0]*2.4,w[1]-q.o[1]*2.4];let weit=0;for(const s of [-3,-2,-1,0,1,2,3]){const e=[q.o[1]*s,q.o[0]*s],a=[d[0]-q.o[0]*4+e[0],d[1]-q.o[1]*4+e[1]],b=[w[0]+e[0],w[1]+e[1]];weit=Math.max(weit,geh(a,b));}
   const raus=geh(w,[w[0]+q.o[0]*9,w[1]+q.o[1]*9]);let voll=0;const r=P.s-6;for(let x=-r;x<=r;x+=2)for(let z=-r;z<=r;z+=2)if(!I.free(mitte[0]+x+mx,mitte[1]+z+mz,0))voll++;
   if(weit<0.9||raus>=1||voll)schlecht.push([q.id,+weit.toFixed(2),+raus.toFixed(2),voll]);}return {n:D.SERVICEPLAETZE.length,schlecht};});
 check(s1.n===8&&!s1.schlecht.length,'Serviceplätze begehbar, Geländer dicht, Padfläche frei '+JSON.stringify(s1));
 // 2 Lotsen: winken nur, wenn etwas ankommt
 const s2=await E(()=>{const G=ASTRO,L=G.padleben;L.gast.t=1e6;L.lotsen.forEach(q=>q.winkt=0);L.sichtbar=()=>true;G.lauf(2);const ruhig=L.lotsen.every(q=>q.winkt<0.05);const I=G.interior,alt=I.lift;I.lift={pad:'A2',t:0,hoch:true};G.lauf(3);const w=L.lotsen.filter(q=>q.winkt>0.9).map(q=>q.id),f=L.feuer.material.uniforms.an.value.filter(v=>v>0.9).length;I.lift=alt;G.lauf(4);const aus=L.lotsen.every(q=>q.winkt<0.05);delete L.sichtbar;return {ruhig,w,f,aus};});
 check(s2.ruhig&&s2.w.join()==='A2'&&s2.f===1&&s2.aus,'Lotse winkt und Landefeuer läuft nur am Pad mit Betrieb '+JSON.stringify(s2));
 // 3 Drohnen: fliegen Kisten zwischen Dach und Pads, tief unter der Pad- oder Dachebene ist keine
 const s3=await E(()=>{const G=ASTRO,L=G.padleben,vor=L.palette.join(),ph=new Set();let tief=9,nan=false,w=0,v=vor;for(let i=0;i<1800;i++){L.update(0.1);for(const d of L.drohnen){ph.add(d.phase);tief=Math.min(tief,d.p.y);if(!isFinite(d.p.x+d.p.y+d.p.z+d.yaw))nan=true;}const n=L.palette.join();if(n!==v){w++;v=n;}}return {ph:[...ph].sort(),tief:+tief.toFixed(2),nan,w,n:L.drohnen.length};});
 check(s3.ph.length===4&&s3.tief>1.4&&!s3.nan&&s3.w>=5&&s3.n===5,'Frachtdrohnen liefern und holen Kisten '+JSON.stringify(s3));
 // 4 Pendelschiff: landet auf einem freien kleinen Pad, ist fest, fliegt weiter
 const s4=await E(async()=>{const G=ASTRO,L=G.padleben,g=L.gast,I=G.interior,D=await import('./js/daten/station.js'),[mx,mz]=D.DECK.mitte;const q=I.startPunkt('atrium');I.platz(q.x,q.z,0);L.t=0;g.t=0;const ph=[];let pad=null,fest=null,caps=0;for(let i=0;i<1500;i++){L.update(0.1);if(ph[ph.length-1]!==g.phase)ph.push(g.phase);if(g.phase==='steht'&&!pad){pad=g.pad;fest=I.free(g.p.x+mx,g.p.z+mz,0);caps=G.station.gastCaps.length;}if(pad&&g.phase==='weg')break;}
  return {ph,pad,fest,caps,frei:G.state.shipPad!==pad};});
 check(s4.ph.join()==='anflug,landen,steht,abflug,weg'&&['A1','B2','D2'].includes(s4.pad)&&s4.fest===false&&s4.caps>=1&&s4.frei,'Pendelschiff landet, steht fest und fliegt weiter '+JSON.stringify(s4));
 // 5 Astro braucht das Pad: Pendelschiff räumt, der Lift wartet, nichts steckt ineinander
 const s5=await E(()=>{const G=ASTRO,L=G.padleben,g=L.gast,I=G.interior;g.t=0;g.letztes=null;for(let i=0;i<900&&g.phase!=='steht';i++)L.update(0.1);const pad=g.pad;I.liftStart(pad,true,()=>{});const t0=I.lift.t,ph=g.phase;let n=0;while(I.lift&&I.lift.t<0&&n++<100){I.update(0.05);L.update(0.05);}const hoehe=g.p.y;n=0;while(I.lift&&n++<200){I.update(0.05);L.update(0.05);}return {pad,t0,ph,hoehe:+hoehe.toFixed(1),fertig:!I.lift,ende:+g.p.y.toFixed(0)};});
 check(s5.t0===-3&&s5.ph==='abflug'&&s5.hoehe>8&&s5.fertig&&s5.ende>40,'Pendelschiff räumt das Pad, bevor der Lift fährt '+JSON.stringify(s5));
 // 5b Flugwege: weder Drohnen noch Pendelschiff fliegen durch die Station
 const s5b=await E(()=>{const G=ASTRO,L=G.padleben,S=G.station,g=L.gast,V=g.p.constructor,treffer={};let n=0;for(let i=0;i<4500;i++){L.update(0.1);S.gastCaps.length=0;const pr=(p,wer,pad)=>{n++;const w=S.group.localToWorld(p.clone()),v=new V(),a=w.clone();S.collide(w,v,pad);if(w.distanceTo(a)>0.05)treffer[wer]=(treffer[wer]||new Set()).add(p.toArray().map(v=>Math.round(v/4)*4).join('/'));};for(const d of L.drohnen)if(d.phase==='hin'||d.phase==='rueck')pr(d.p,'drohne',d.t>1.5&&d.dauer-d.t>1.5?0.8:0);if(['anflug','abflug'].includes(g.phase)&&g.p.y>5)pr(g.p.clone().setY(g.p.y+2),'gast'+g.pad,2);}return {n,treffer:Object.fromEntries(Object.entries(treffer).map(([k,v])=>[k,[...v].slice(0,8)]))};});
 check(s5b.n>2000&&!Object.keys(s5b.treffer).length,'Flugwege frei '+JSON.stringify(s5b));
 // 6 steht nie auf Astros Pad
 const s6=await E(()=>{const G=ASTRO,L=G.padleben,st=G.state,a=[st.shipAt,st.shipPad];st.shipAt='hangar';const r=['A1','B2','D2'].map(id=>{st.shipPad=id;return L.padFrei(id,null,null);});[st.shipAt,st.shipPad]=a;return r;});
 check(s6.every(v=>v===false),'kein Besuch auf Astros Pad '+s6);
 // 7 Aufzug: während der Fahrt offene Blenden und echte Außenwelt, danach alles wie vorher
 const s7=await E(async()=>{const G=ASTRO,I=G.interior,A=I.aufzug,k=A.kabinen[0];I.platz(k.cx,k.cz,0);G.step(0.05);const sicht=()=>{let n=0;I.scene.children.forEach(o=>n+=o.visible?1:0);return n;};const vorher=sicht();A.fahren(3);let auf=0,matrix=false,mitte=vorher,n=0,ys=new Set();while(A.fahrt&&n++<400){G.step(0.05);if(A.aussicht)auf++;if(G.gfx.fahrtMatrix)matrix=true;if(A.fahrtY!=null)ys.add(Math.round(A.fahrtY));mitte=Math.min(mitte,sicht());}for(let i=0;i<20;i++)G.step(0.05);return {auf,matrix,ys:ys.size,vorher,mitte,nach:!!A.aussicht,weg:!G.gfx.fahrtMatrix,y:+I.pos.y.toFixed(1)};});
 check(s7.auf>20&&s7.matrix&&s7.ys>10&&s7.mitte<s7.vorher&&!s7.nach&&s7.weg&&s7.y===-21.5,'Aufzug: Aussicht während der Fahrt '+JSON.stringify(s7));
 // 8 im Atrium und in Räumen ohne Fenster wird das Pad-Leben nicht gezeichnet, draußen auf den Pads schon
 const s8=await E(()=>{const G=ASTRO,I=G.interior,L=G.padleben,q=I.startPunkt('atrium');I.platz(q.x,q.z,0);G.step(0.1);const innen=L.sichtbar();I.platz(-26,375+0,0);const d=I.draussen;I.platz(-26,375,0);G.step(0.1);return {innen,aussen:L.sichtbar(),d:I.draussen};});
 check(!s8.innen&&s8.aussen,'nur gezeichnet, wenn man es sehen kann '+JSON.stringify(s8));
 // 9 Dach: Radar und Lüfter drehen sich, Pause hält alles an
 const s9=await E(()=>{const G=ASTRO,L=G.padleben;L.sichtbar=()=>true;const bild=()=>{const a=[];L.group.updateMatrixWorld(true);L.group.traverse(o=>{if(o.isInstancedMesh)a.push(...o.instanceMatrix.array);a.push(o.rotation.y);});return a.map(v=>v.toFixed(4)).join();};const a=bild();L.update(0);const b=bild();L.dreher.update(0.3);const c=bild();delete L.sichtbar;return {pause:a===b,dreht:b!==c};});
 check(s9.pause&&s9.dreht,'Dachtechnik dreht sich, Pause hält an '+JSON.stringify(s9));
 await ende();})();
