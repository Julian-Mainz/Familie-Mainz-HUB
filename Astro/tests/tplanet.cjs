// Teil 14, T14-1: der große Planet. Kugel und Himmel, Reiseflug mit Höhe halten und Abbremsen, Umrundung, Grenzen, Aussteigen, Marken, Spielstand
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,W,rein,ende}=await start(process.argv[2]||'low');await rein();
await p.evaluate(async()=>{const T=window.T=await import('./three.module.min.js'),D=window.D=await import('./js/daten/planet.js');window.OR=await import('./js/daten/orte.js');window.weg=(await import('./js/daten/karte.js')).wegKarte;const G=ASTRO,st=G.state;window.F=G.flight;window.P=G.player;window.O=G.gfx.planet;window.lauf=(t,dt=.05)=>G.step(t,dt);window.E=()=>G.rahmen.echt(P.pos);   // echte Lage, vom Depot aus gemessen (die Welt wechselt unterwegs, T14-3)
 
  window.raus=()=>{if(G.ort)G.ort.weg();G.inside=false;G.interior.inside=false;document.body.classList.remove('inside');G.gfx.setInside(null);};
  // Schiff an einen Ort setzen und ans Steuer
  window.flieg=(id,q,yaw=0,pitch=0)=>{raus();if(!st.ships.includes(id))st.ships.push(id);st.shipSel=id;st.shipAt='space';F.setShip(id);F.fuel=1;F.place(new T.Vector3(...q),yaw,pitch);F.board();P.vel.set(0,0,0);P.keys.clear();};
  // auf ein Ziel zuhalten, wie es ein Spieler mit der Marke tut
  window.ziele=z=>{const w=O.wegweiser(P.pos,G.rahmen.hier(z)).sub(P.pos).normalize().applyQuaternion(O.zurueck);P.yaw=Math.atan2(-w.x,-w.z);P.pitch=Math.asin(Math.max(-1,Math.min(1,w.y)));};
  window.taste=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c,key:c}));});
const A=await p.evaluate(()=>{const G=ASTRO,c=G.gfx.composer,Q=D.PLANET;return {r:O.boden.geometry.parameters.radius,lage:O.boden.position.y,ab:D.hoeheUeber({x:0,y:0,z:0}),kreis:D.strecke({x:0,y:0,z:0},{x:0,y:2*Q.mitte.y,z:0})/1000,
  vier:[[0,0],[600,0],[2600,1]].map(([x])=>D.verdeckt({x:0,y:0,z:0},{x,y:0,z:0})),
  weit:[8,14].map(k=>{const a=k*1000/(Q.r+Q.hoehe);return D.verdeckt({x:0,y:0,z:0},{x:Math.sin(a)*(Q.r+Q.hoehe),y:Math.cos(a)*(Q.r+Q.hoehe)+Q.mitte.y,z:0});}),
  env:!!G.scene.environment,mond:!!G.gfx.moon,pass:!c||[c.passes.indexOf(G.gfx.planetPass),c.passes.indexOf(G.gfx.nearPass)].join()};});
check(A.r===24000&&A.lage===-24650&&A.ab===650&&!A.mond&&A.env,'Planet: Halbmesser 24 km, Depot 650 m über dem Boden, der alte Mond ist weg '+JSON.stringify(A));
check(A.kreis>76&&A.kreis<79&&A.vier.every(v=>!v)&&!A.weit[0]&&A.weit[1],'Rundherum 155 km; Stationen sehen sich in 8 km noch, in 14 km steht der Planet dazwischen '+JSON.stringify([A.kreis,A.weit]));
// Flache Welt am Depot: nichts dreht sich
const B=await p.evaluate(()=>{flieg('k1',[-100,40,220],Math.PI);const r={q:O.oben.toArray(),s:O.sonne.toArray()};P.keys.add('KeyW');lauf(10);r.q2=O.oben.toArray();r.v=P.vel.length();r.y=P.pos.y;P.keys.clear();return r;});
check(B.q.join()==='0,0,0,1'&&B.q2.join()==='0,0,0,1'&&Math.abs(B.y-40)<.5&&Math.abs(B.v-70)<3,'Am Depot ist alles wie bisher: gerade Flugbahn, Himmel steht '+JSON.stringify(B));
// Reiseflug
await p.keyboard.press('KeyT');
const C=await p.evaluate(()=>{const r={an:F.reise};lauf(25);r.h=[];r.v=0;const t0=F.fuel;for(let i=0;i<40;i++){lauf(2.5);r.h.push(Math.round(D.hoeheUeber(P.pos)));r.v=Math.max(r.v,P.vel.length());}r.t=(t0-F.fuel)*F.tankSek/100;r.weit=weg({x:0,y:0,z:0},E());r.sonne=O.sonne.angleTo(O.senkrecht(P.pos,new T.Vector3()))*180/Math.PI;r.oben=O.richtung(P.pos).angleTo(O.senkrecht(P.pos,new T.Vector3()));r.txt=document.querySelector('#h-speed').textContent;ASTRO.ui.hud(.5);r.txt=document.querySelector('#h-speed').textContent;return r;});
check(C.an&&Math.abs(C.v-210)<4&&C.weit>20000&&C.weit<28000,'Reiseflug (T): dreifaches Tempo, 20 km in rund zwei Minuten '+JSON.stringify([C.v,C.weit]));
check(Math.max(...C.h)-Math.min(...C.h)<60&&Math.abs(C.t-1)<.05,'Er hält die Höhe über dem Boden und braucht je Sekunde nur so viel wie sonst '+JSON.stringify([Math.min(...C.h),Math.max(...C.h),C.t]));
check(Math.abs(C.sonne-71.3)<.5&&C.oben<1e-3&&/Reiseflug/.test(C.txt)&&/Höhe/.test(C.txt),'Die Sonne steht dort genauso hoch wie am Depot, die Anzeige nennt Reiseflug und Höhe '+JSON.stringify([C.sonne,C.txt]));
// Weit draußen: kein Aussteigen, Marke zeigt um die Kugel, Spielstand
const E=await p.evaluate(()=>{const r={};taste('KeyE');r.fly=ASTRO.flying;const G0=ASTRO,st=G0.state,w=O.wegweiser(P.pos,G0.rahmen.hier(new T.Vector3())).sub(P.pos).normalize();r.w=w.dot(O.senkrecht(P.pos,new T.Vector3()));ASTRO.camera.updateMatrixWorld();ASTRO.ui.drawMarkers();const m=ASTRO.ui.markers.get('dock');r.m=[m.label,m.sub,m.always];r.s0=ASTRO.ui.markers.has('s0');
  const a=P.yaw+=1.1;lauf(1.5);const blick=()=>new T.Vector3(0,0,-1).applyQuaternion(F.holder.quaternion),v=blick(),p0=P.pos.clone();ASTRO.save();const L=st.shipPos.slice();F.place(new T.Vector3(L[0],L[1],L[2]),L[3],L[4],L[5]);r.gleich=blick().angleTo(v);r.pos=p0.distanceTo(new T.Vector3(L[0],L[1],L[2]));F.board();return r;});
check(E.fly&&Math.abs(E.w)<.02&&E.m[0]==='Depot-01'&&E.m[2]&&!E.s0&&parseFloat(E.m[1])>20,'Weit draußen: Aussteigen gesperrt, Marke Depot-01 zeigt waagerecht um den Planeten herum '+JSON.stringify(E));
check(E.gleich<.12&&E.pos<1,'Spielstand: gleicher Ort und gleiche Blickrichtung nach dem Laden '+JSON.stringify([E.gleich,E.pos]));
// Rückflug: bremst selbst und endet vor dem Depot
const H=await p.evaluate(()=>{const r={};F.fuel=1;const n=new T.Vector3(0,8000,0);const a=9000/24650;flieg('k1',[Math.sin(a)*24650,Math.cos(a)*24650-24650,300],0);const z=new T.Vector3(0,20,0);ziele(z);F.yaw=P.yaw;F.reiseTaste();r.v=0;let t=0;while(F.reise&&t<150){ziele(z);lauf(.5);t+=.5;r.v=Math.max(r.v,P.vel.length());}r.t=t;r.ende=P.vel.length();r.d=E().length();lauf(3);r.steht=P.vel.length();r.q=O.oben.angleTo(new T.Quaternion());r.d2=E().length();return r;});
check(H.v>200&&H.ende<90&&H.d>330&&H.d<600&&H.steht<6&&H.q<1e-6,'Rückflug: bremst vor dem Ziel ab und hört von selbst auf, Himmel wieder in Grundstellung '+JSON.stringify(H));
// Einmal ganz herum
const U=await p.evaluate(()=>{const Q=D.PLANET,r={h:[1e9,0]};flieg('k1',[900,30,0],-Math.PI/2);F.reiseTaste();let s=0,vor=E(),weit=0;for(let i=0;i<9000&&!(weit&&E().x<0&&E().length()<3300);i++){F.fuel=1;ASTRO.gfx.planet;F.update(.1,{});{const e=E();s+=e.distanceTo(vor);vor.copy(e);};if(E().length()>30000)weit=1;const h=D.hoeheUeber(P.pos);if(E().length()>7000){r.h[0]=Math.min(r.h[0],h);r.h[1]=Math.max(r.h[1],h);}}r.s=s;r.d=E().length();r.x=E().x;r.z=E().z;return r;});
check(U.s>140000&&U.s<165000&&U.x<0&&U.h[1]-U.h[0]<120,'Einmal rund um den Planeten: man kommt von der anderen Seite wieder an '+JSON.stringify(U));
// Rundweg mit Ecken: der Kurs in der Welt bleibt beim Heimflug stetig
const K=await p.evaluate(()=>{flieg('k1',[0,30,5000],Math.PI);const r={max:0,dreh:0};F.reiseTaste();const b=new T.Vector3(),a=new T.Vector3();const st=(n,yaw)=>{for(let i=0;i<n;i++){F.fuel=1;const y0=P.yaw;OR.richtungInsEchte(a.set(0,0,-1).applyQuaternion(F.holder.quaternion),D.HIER.id,a);F.update(.1,{});OR.richtungInsEchte(b.set(0,0,-1).applyQuaternion(F.holder.quaternion),D.HIER.id,b);r.max=Math.max(r.max,a.angleTo(b));r.dreh=Math.max(r.dreh,Math.abs(O.dreh));}};
  st(900);P.yaw+=Math.PI/2;st(900);const z=new T.Vector3(0,20,0);let n=0;while(F.reise&&n<2500){ziele(z);st(1);n++;}r.n=n;r.d=E().length();r.rest=O.dreh;return r;});
check(K.dreh>.1&&K.max<.3&&K.d<700&&Math.abs(K.rest)<1e-6,'Dreieck um den Planeten: der Himmel dreht sich mit und kommt ohne Ruck zurück '+JSON.stringify(K));
// Grenzen nach unten und oben
const N=await p.evaluate(()=>{const r={};flieg('k1',[5000,200,0],0,-1.2);P.pitch=-1.2;P.keys.add('KeyW');lauf(25);r.tief=D.hoeheUeber(P.pos);P.pitch=1.5;P.keys.add('ShiftLeft');lauf(90);r.hoch=D.hoeheUeber(P.pos);P.keys.clear();F.fuel=0;F.reiseTaste();r.leer=F.reise;F.fuel=1;F.reiseTaste();r.an=F.reise;P.keys.add('KeyS');lauf(.1);r.s=F.reise;P.keys.clear();return r;});
check(Math.abs(N.tief-220)<1&&Math.abs(N.hoch-7200)<1&&!N.leer&&N.an&&!N.s,'Grenzen: 220 m über dem Boden und 7.200 m; ohne Treibstoff kein Reiseflug, S beendet ihn '+JSON.stringify(N));
// Zu Fuß bleibt alles beim Alten, Sprung nach Hause stellt den Himmel zurück
const X=await p.evaluate(()=>{const r={};flieg('k1',[60,30,1000],0);lauf(.1);taste('KeyE');r.raus=!ASTRO.flying;P.pos.set(-6000,0,0);lauf(.1);r.rand=Math.round(E().length());r.q=O.oben.angleTo(new T.Quaternion());flieg('k1',[20000,-9000,0]);lauf(.2);r.q2=O.oben.angleTo(new T.Quaternion());ASTRO.state.up.gate=1;flieg('k1',[60,30,1000],0);lauf(.1);taste('KeyE');taste('KeyH');lauf(.2);r.q3=O.oben.angleTo(new T.Quaternion());r.heim=E().length();return r;});
check(X.raus&&X.rand===2500&&X.q<1e-6&&X.q2>.3&&X.q3<1e-6&&X.heim<300,'Zu Fuß ist bei 2.500 m Schluss; nach dem Sprung steht der Himmel wieder wie am Depot '+JSON.stringify(X));
await ende();})();
