// Teil 10: die neun Werkzeuge und die Handschuhe aus der Modell-Werkstatt (modelle/werkzeuge.glb, modelle/hand.glb), bewegliche Teile, Bildschirme, Ersatz ohne Datei
// node Astro/tests/twerkzeugmodelle.cjs low
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low';
const HAENDE={net:1,vac:2,beam:2,nade:1,laser:2,charge:1,rep:1,harp:2,bohr:2};
(async()=>{const {p,check,ende}=await start(Q);await p.click('#b-play');
 const r=await p.evaluate(async()=>{const G=ASTRO,st=G.state,T=await import('./three.module.min.js');G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);
  Object.assign(st.up,{vac:1,beam:1,nade:1,laser:1,boom:1,bag:3,rep:1,harp:1,bohr:1});st.charges=5;const da=await G.tools.fertig,aus={};
  for(const [id,m] of Object.entries(G.tools.models)){let tri=0,farben=true,haende=0;const mats=new Set();m.traverse(o=>{if(o.name==='hand')haende++;if(!o.isMesh)return;const g=o.geometry;tri+=(g.index?g.index.count:g.attributes.position.count)/3;mats.add(o.material.name||o.material.uuid);
    if(o.material.vertexColors&&!g.attributes.color)farben=false;});m.updateMatrixWorld(true);const s=new T.Box3().setFromObject(m.children[0]).getSize(new T.Vector3());aus[id]={glb:!!m.userData.glb,tri:Math.round(tri),haende,farben,schirm:!!m.userData.anzeige,tip:m.userData.tip.toArray(),gross:Math.max(s.x,s.y,s.z)/m.scale.x};}
  const bytes=async f=>(await(await fetch('modelle/'+f+'.glb')).arrayBuffer()).byteLength;return {da,aus,mb:[await bytes('werkzeuge'),await bytes('hand')].map(b=>+(b/1e6).toFixed(2))};});
 console.log(JSON.stringify(r));const A=Object.entries(r.aus);
 check(r.da&&A.length===9&&A.every(([,m])=>m.glb),'Alle neun Werkzeuge kommen aus modelle/werkzeuge.glb');
 check(A.every(([id,m])=>m.haende===HAENDE[id]),'Handschuhe an jedem Werkzeug, bei großen beide '+A.map(([id,m])=>id+' '+m.haende).join(', '));
 check(A.every(([,m])=>m.tri>8000&&m.tri<60000&&m.farben),'Flächen je Werkzeug mit Händen, gebackene Schatten: '+A.map(([id,m])=>id+' '+m.tri).join(', '));
 check(A.every(([id,m])=>m.schirm===(id!=='nade')),'Bildschirm an jedem Werkzeug außer der Netzgranate');
 check(r.mb[0]<6&&r.mb[1]<2,'Dateien klein genug ('+r.mb.join(' + ')+' MB)');
 // Bewegung und Anzeige im Einsatz
 const b=await p.evaluate(()=>{const G=ASTRO,st=G.state,t=G.tools,V=G.player.pos.constructor;G.player.pos.add(new V(0,300,0));const lauf=(id,sek,an=true)=>{t.select(id);G.mouse.l=an;for(let i=0;i<sek*20;i++){G.player.vel.set(0,0,0);G.step(.05);}const m=t.models[id];return m;},aus={};st.akku=G.akkuMax();
  let m=lauf('vac',1);const z0=m.userData.teile.rotor.rotation.z;for(let i=0;i<4;i++)G.step(.05);aus.rotor=Math.abs(m.userData.teile.rotor.rotation.z-z0);G.mouse.l=false;G.step(.05);
  m=lauf('beam',.8);aus.zange=m.userData.zangen[0].rotation.x;G.mouse.l=false;for(let i=0;i<30;i++)G.step(.05);aus.zangeZu=m.userData.zangen[0].rotation.x;
  m=lauf('laser',2);aus.hitze=m.userData.anzeige.alt;aus.glut=m.userData.hitze.material.emissive.r;G.mouse.l=false;for(let i=0;i<120;i++)G.step(.05);aus.kalt=m.userData.hitze.material.emissive.r;
  m=lauf('rep',.6);aus.rep=m.userData.anzeige.alt;const s0=m.userData.teile.spule.rotation.x;G.step(.05);aus.spule=m.userData.teile.spule.rotation.x!==s0;G.mouse.l=false;G.step(.05);
  m=lauf('harp',.1);aus.speerWeg=!m.userData.speer.visible;aus.trommel=m.userData.teile.trommel.rotation.x;aus.flug=G.harpune.speer.visible&&G.harpune.speer.children.length>0;G.mouse.l=false;for(let i=0;i<60;i++)G.step(.05);aus.speerDa=m.userData.speer.visible;
  st.akku=G.akkuMax()*.1;t.select('laser');G.step(.05);aus.leer=t.models.laser.userData.anzeige.alt;st.akku=G.akkuMax();
  // Strahl beginnt an der Mündung: Punkt der Spitze im Bild der Welt = im Bild des Werkzeugs
  t.select('beam');G.step(.05);const w=t.tipWorld(new V()).project(G.camera),mo=t.models.beam;t.render(G.renderer,G.camera.aspect,G.camera.fov);mo.updateMatrixWorld(true);const h=mo.userData.tip.clone().applyMatrix4(mo.matrixWorld).project(t.vc);aus.muendung=Math.hypot(w.x-h.x,w.y-h.y);aus.fov=G.camera.fov;
  t.nadeCool=0;t.throwNade();aus.nade=!!t.nades[0].m.userData.glb;return aus;});
 console.log(JSON.stringify(b));
 check(b.rotor>1&&b.zange>.15&&b.zangeZu<.03,'Turbine dreht beim Saugen, Greiffinger gehen auf und wieder zu');
 check(/^HITZE\|[5-9]\d %/.test(b.hitze)&&b.glut>.8&&b.kalt<.3,'Kühlrippen des Schneidlasers glühen und kühlen ab ('+b.hitze+')');
 check(/AN/.test(b.rep)&&b.spule&&b.speerWeg&&b.trommel>0&&b.flug&&b.speerDa,'Drahtspule und Seiltrommel laufen, Speer fliegt und kommt zurück');
 check(/^AKKU\|10 %/.test(b.leer),'Bildschirm warnt bei wenig Akku ('+b.leer+')');
 check(b.muendung<.002&&b.nade,'Strahl beginnt genau an der Mündung (Bildwinkel '+b.fov+'°), Netzgranate fliegt als neues Modell');
 // Sprengladung am Wrack: neues Modell, Countdown auf dem Bildschirm
 const c=await p.evaluate(()=>{const G=ASTRO;G.wrecks.ensure();const w=G.wrecks.list.find(x=>x.sec===0),V=G.player.pos.constructor;G.player.pos.copy(w.c).add(new V(0,0,w.r+6));G.player.yaw=0;G.player.pitch=0;G.player.vel.set(0,0,0);G.step(.02);G.wrecks.placeCharge();const l=G.wrecks.charges[0];if(!l)return null;for(let i=0;i<20;i++)G.step(.05);const s=l.schirm&&l.schirm.alt;for(let i=0;i<60;i++)G.step(.05);return {glb:!!l.mesh.userData.glb,s,weg:!G.wrecks.charges.length};});
 check(c&&c.glb&&/^ZÜNDER\|0[12]\.\d/.test(c.s)&&c.weg,'Sprengladung am Wrack zählt auf ihrem Bildschirm herunter '+JSON.stringify(c));
 // ohne Dateien: Code-Modelle bleiben, nichts bricht
 await p.route('**/modelle/werkzeuge.glb',x=>x.abort());await p.reload();await p.waitForFunction(()=>window.__astroReady,null,{timeout:300000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;});await p.click('#b-play');
 const e=await p.evaluate(async()=>{const G=ASTRO,da=await G.tools.fertig;G.player.locked=true;G.paused=false;Object.assign(G.state.up,{vac:1,laser:1});G.tools.select('laser');G.mouse.l=true;for(let i=0;i<5;i++)G.step(.05);G.mouse.l=false;return {da,code:!G.tools.models.laser.userData.glb&&G.tools.models.laser.children.length>5};});
 check(!e.da&&e.code,'Fehlt die Datei, bleiben die einfachen Modelle '+JSON.stringify(e));
 await ende();})();
