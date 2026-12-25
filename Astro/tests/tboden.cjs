// Teil 15, T15-1: das echte Gelände. Höhen gleich gerechnet auf Grafikkarte und Rechner, Tiefflug, Stoßen am Boden, Höhe über Grund, Reiseflug, Anzug, Spielstand
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,rein,ende}=await start(process.argv[2]||'low',{laden:false});await rein();
await p.evaluate(async()=>{const T=window.T=await import('./three.module.min.js');window.D=await import('./js/daten/planet.js');window.B=await import('./js/daten/boden.js');window.OR=await import('./js/daten/orte.js');const G=ASTRO,st=G.state;window.F=G.flight;window.P=G.player;window.O=G.gfx.planet;window.lauf=(t,dt=.05)=>G.step(t,dt);
  window.raus=()=>{if(G.ort)G.ort.weg();G.inside=false;G.interior.inside=false;document.body.classList.remove('inside');G.gfx.setInside(null);};
  window.flieg=(id,q,yaw=0,pitch=0)=>{raus();if(!st.ships.includes(id))st.ships.push(id);st.shipSel=id;st.shipAt='space';F.setShip(id);F.fuel=1;F.place(new T.Vector3(...q),yaw,pitch);F.board();P.vel.set(0,0,0);P.keys.clear();};
  // Punkt so hoch über dem Gelände
  window.ueber=(x,z,h,y=-600)=>{const v=new T.Vector3(x,y,z);for(let i=0;i<4;i++)v.addScaledVector(O.senkrecht(v,new T.Vector3()),h-O.grund(v));return v;};});
const A=await p.evaluate(()=>{let a=1e9,b=-1e9;for(let i=0;i<20000;i++){const u=Math.random()*2-1,f=Math.random()*6.283,r=Math.sqrt(1-u*u),h=B.bodenHoehe(r*Math.cos(f),u,r*Math.sin(f));a=Math.min(a,h);b=Math.max(b,h);}return {a,b,da:O.gelaende.da,glatt:O.boden.visible};});
check(A.da&&!A.glatt&&A.a>-85&&A.a<-40&&A.b<100&&A.b>50,'Höhenkarte ist da, Berge und Täler liegen zwischen −85 und +100 m '+JSON.stringify(A));
// Grafikkarte gegen Rechner: kleine Kugeln knapp über und knapp unter dem gerechneten Boden, senkrecht von oben gesehen. An drei Orten in drei Welten
const C=await p.evaluate(()=>{const G=ASTRO,r=G.renderer,pl=O,w=64,rt=new T.WebGLRenderTarget(w,w),cam=new T.PerspectiveCamera(20,1,.5,26000),aus=[],alt=r.toneMapping,px=new Uint8Array(4),n=new T.Vector3();r.toneMapping=T.NoToneMapping;
  for(const [id,x,z] of [['depot',300,-400],['depot',-1900,1200],['raffinerie',500,200],['handel',-700,900],['fernfeld',100,-300]])for(const v of [1,-1]){G.rahmen.setze(id);const o=OR.ORTE[id].p,q=ueber(o[0]+x,o[2]+z,.12*v);pl.senkrecht(q,n);const s=new T.Mesh(new T.CircleGeometry(3,24),new T.MeshBasicMaterial({color:0xff0000,side:T.DoubleSide})),N=pl.steil(q,new T.Vector3());s.position.copy(q);s.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),N);s.scale.setScalar(.06);pl.scene.add(s);
    cam.position.copy(q).addScaledVector(n,3);cam.up.set(0,0,1);cam.lookAt(q);cam.updateMatrixWorld();r.setRenderTarget(rt);r.autoClear=true;r.render(pl.scene,cam);r.readRenderTargetPixels(rt,32,32,1,1,px);aus.push([id,v,px[0]>150&&px[1]<60]);pl.scene.remove(s);}
  r.setRenderTarget(null);r.toneMapping=alt;G.rahmen.setze('depot');return aus;});
check(C.every(([,v,rot])=>rot===(v>0)),'Bild und Rechnung stimmen auf 12 cm überein, in allen Welten '+JSON.stringify(C));
// Tiefflug: Nase nach unten, das Schiff fängt sich am Boden und gleitet über Berge
for(const id of ['k1','r40']){const S=await p.evaluate(id=>{const r={min:1e9,max:0};flieg(id,[2600,-200,900],.6,-.9);P.pitch=-.9;P.keys.add('KeyW');lauf(14);ASTRO.ui.hud(.5);r.txt=document.querySelector('#h-speed').textContent;P.pitch=-.12;r.weg=0;const vor=P.pos.clone();for(let i=0;i<300;i++){F.fuel=1;lauf(.1);const K=F.def.kollision;for(const v of [.5,0,-.5]){const g=O.grund(P.pos.clone().addScaledVector(F.fwd,v*K.laenge));r.min=Math.min(r.min,g-F.H/2);}r.max=Math.max(r.max,O.grund(P.pos));}r.weg=vor.distanceTo(P.pos);r.v=P.vel.length();P.keys.clear();return r;},id);
 check(S.min>.3&&S.max<160&&S.weg>300&&/Höhe/.test(S.txt),`Tiefflug mit ${id}: kommt bis an den Boden, taucht nie ein und gleitet weiter `+JSON.stringify(S));}
// Hinauf geht es sofort wieder
const H=await p.evaluate(()=>{const v=ueber(400,300,6);flieg('k1',v.toArray(),0,.8);P.pitch=.8;P.keys.add('KeyW');lauf(6);P.keys.clear();return O.grund(P.pos);});check(H>120,'Vom Boden weg steigt das Schiff normal '+H);
// Reiseflug: hält von selbst Abstand, steil nach unten endet er von allein
const R=await p.evaluate(()=>{const r={};flieg('k1',[6000,-100,0],-1.57,0);F.reiseTaste();r.an=F.reise;let m=1e9;for(let i=0;i<200;i++){F.fuel=1;P.pitch=-.1;lauf(.2);m=Math.min(m,O.grund(P.pos));}r.min=m;r.noch=F.reise;P.pitch=-1.1;let t=0;while(F.reise&&t<40){lauf(.2);t+=.2;}r.t=t;r.aus=!F.reise;r.h=D.hoeheUeber(P.pos);lauf(4);r.g=O.grund(P.pos);return r;});
check(R.an&&R.noch&&R.min>300,'Reiseflug hält Abstand zum Boden '+JSON.stringify(R));check(R.aus&&R.h<260&&R.g>1,'Steil nach unten: Der Reiseflug endet von selbst vor dem Boden');
// Im Anzug bis zum Boden, nicht hindurch
const E=await p.evaluate(()=>{raus();ASTRO.flying=false;ASTRO.state.flying=false;F.holder.visible=false;ASTRO.rahmen.setze('depot');P.pos.copy(ueber(500,500,30));P.vel.set(0,0,0);P.pitch=-1.4;P.keys.add('KeyW');lauf(8);ASTRO.ui.hud(.5);const r={g:O.grund(P.pos),txt:document.querySelector('#h-speed').textContent};P.pitch=0;lauf(5);r.g2=O.grund(P.pos);P.keys.clear();P.keys.add('Space');lauf(3);r.g3=O.grund(P.pos);P.keys.clear();return r;});
check(E.g>1.5&&E.g<3&&E.g2>1.5&&E.g3>5&&/Höhe/.test(E.txt),'Im Anzug kommt Astro bis knapp über den Boden und wieder hoch '+JSON.stringify(E));
// Tief geparkt, gespeichert, geladen: Das Schiff schwebt danach am selben Fleck
const L=await p.evaluate(()=>{const v=ueber(3500,200,8);flieg('k1',v.toArray(),1,0);lauf(.2);ASTRO.save();const q=ASTRO.state.shipPos;const a=P.pos.clone();F.place(new T.Vector3(q[0],q[1],q[2]),q[3],q[4],q[5]);F.board();lauf(.2);return [a.distanceTo(P.pos),O.grund(P.pos)];});check(L[0]<1&&L[1]>3,'Spielstand knapp über dem Boden '+JSON.stringify(L));
// Gitter: nichts Unnötiges zeichnen
const N=await p.evaluate(()=>{const G=ASTRO,c=G.camera,pl=O,I=G.renderer.info,z=h=>{c.position.copy(ueber(300,300,h));c.rotation.set(0,0,0);c.updateMatrixWorld();G.renderer.render(pl.scene,c);return [pl.gelaende.erste,I.render.triangles];};return {tief:z(2),mittel:z(650),hoch:z(5000)};});
check(N.tief[0]===0&&N.mittel[0]>=3&&N.hoch[0]>=5&&Math.max(N.tief[1],N.mittel[1],N.hoch[1])<230000,'Je höher, desto gröbere Gitter, nie mehr als 230.000 Dreiecke '+JSON.stringify(N));
// Dicht: zwischen den Gittern darf nirgends der Himmel durchscheinen
const Z=await p.evaluate(()=>{const G=ASTRO,r=G.renderer,w=240,h=160,rt=new T.WebGLRenderTarget(w,h),cam=new T.PerspectiveCamera(70,1.5,.5,26000),px=new Uint8Array(w*h*4),alt=r.getClearColor(new T.Color()).clone(),aa=r.getClearAlpha(),aus=[];r.setClearColor(0xff00ff,1);
  for(const [x,z,hoch,yaw,pi] of [[300,300,2,0,-.1],[300,300,2,2,-.3],[-900,1400,40,1,-.4],[2100,-700,180,4,-.5],[800,800,650,5,-.7],[800,900,3000,3,-.9],[-300,100,6900,3,-1.2]]){cam.position.copy(ueber(x,z,hoch));cam.rotation.set(pi,yaw,0,'YXZ');cam.updateMatrixWorld();r.setRenderTarget(rt);r.autoClear=true;r.render(O.scene,cam);r.readRenderTargetPixels(rt,0,0,w,h,px);let n=0;for(let i=0;i<w;i++){let boden=false;for(let j=h-1;j>=0;j--){const k=(j*w+i)*4,lila=px[k]>200&&px[k+1]<40&&px[k+2]>200;if(!lila)boden=true;else if(boden)n++;}}aus.push(n);}
  r.setRenderTarget(null);r.setClearColor(alt,aa);return aus;});
check(Z.every(n=>n===0),'Keine Risse zwischen den Gittern, aus sieben Höhen '+JSON.stringify(Z));
await ende();})().catch(e=>{console.log('FEHLER',e);process.exit(1);});
