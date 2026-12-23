// Teil 8: Bedienung – F tippen und halten, Mauszeiger, Schiffsterminal (Schiff und Pad wählen, rufen, umparken, einlagern), Pad-Türen, Luftschleuse, Aufzug
// node Astro/tests/tbedienung.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein}=await start(process.argv[2]||'low');await rein();
 const step=s=>p.evaluate(s=>ASTRO.step(s),s);
 await p.evaluate(()=>{ASTRO.step(4);const st=ASTRO.state;st.ships=['k1','b1','mf40'];ASTRO.takeShip('k1');
  // Astro vor eine Tafel stellen (Abstand in Metern) und hinschauen
  window.vor=(name,weit=1.6)=>{const G=ASTRO,I=G.interior,T=I.bedienTafeln.find(q=>q.name===name),V=G.camera.position.constructor,m=T.netze.reduce((a,b)=>b.getWorldPosition(new V()).distanceTo(I.pos)<a.getWorldPosition(new V()).distanceTo(I.pos)?b:a),o=m.getWorldPosition(new V()),n=new V(0,0,1).transformDirection(m.matrixWorld);G.bedienung.aus();
   const y=[0,6.6,-8.5,-21.5,-42.5],e=y.reduce((b,Y,i)=>Y<=o.y&&Y>y[b]?i:b,4);I.platz(o.x+n.x*weit,o.z+n.z*weit,e);G.player.yaw=Math.atan2(n.x,n.z);G.player.pitch=0;G.step(0.1);return I.pos.distanceTo(o);};
  // Blick oder Zeiger auf einen Knopf richten
  window.ziele=(name,id)=>{const G=ASTRO,B=G.bedienung,I=G.interior,T=I.bedienTafeln.find(q=>q.name===name),k=T.knoepfe().find(q=>q.id===id),V=G.camera.position.constructor,m=T.netze.reduce((a,b)=>b.getWorldPosition(new V()).distanceTo(G.camera.position)<a.getWorldPosition(new V()).distanceTo(G.camera.position)?b:a);
   const v=m.localToWorld(new V(((k.x+k.w/2)/T.W-.5)*T.breite,(.5-(k.y+k.h/2)/T.H)*T.hoehe,0));if(B.aktiv){v.project(G.camera);B.maus((v.x+1)/2*innerWidth-B.x,(1-v.y)/2*innerHeight-B.y);}else{v.sub(G.camera.position).normalize();G.player.yaw=Math.atan2(-v.x,-v.z);G.player.pitch=Math.asin(v.y);}G.step(0.05);return B.ueber&&B.ueber.knopf?B.ueber.knopf.id:null;};
  window.klick=()=>{document.getElementById('c').dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));ASTRO.step(0.05);};});
 const tippe=async()=>{await p.keyboard.down('KeyF');await step(0.05);await p.keyboard.up('KeyF');await step(0.1);};
 const E=(f,a)=>p.evaluate(f,a);
 // 1 Tafeln: je Pad innen und außen, je Pad ein Terminal, Schleuse, fünf Ruftasten, Decktafel
 const n=await E(()=>{const L=ASTRO.interior.bedienTafeln,z=a=>L.filter(t=>t.art===a).length;return {tuer:z('padtuer'),asop:z('landefeld'),schleuse:z('schleuse-raus'),ruf:z('aufzug'),deck:L.find(t=>t.name==='aufzug-decks').netze.length,doppelt:L.length-new Set(L.map(t=>t.name)).size};});
 check(n.tuer===16&&n.asop===8&&n.schleuse===1&&n.ruf===5&&n.deck===5&&!n.doppelt,'Bedientafeln stehen '+JSON.stringify(n));
 // 2 Pad-Tür: bleibt zu, bis man drückt; schließt von selbst
 await E(()=>vor('tuer-C2-innen'));await step(2);const zu=await E(()=>ASTRO.interior.padAuf.C2||0);const k2=await E(()=>ziele('tuer-C2-innen','los')),hin=await E(()=>ASTRO.bedienung.hinweis());await tippe();await step(1.5);const auf=await E(()=>ASTRO.interior.padAuf.C2);
 await E(()=>{const q=ASTRO.interior.startPunkt('atrium');ASTRO.interior.platz(q.x,q.z+9,0);});await step(7);const wieder=await E(()=>ASTRO.interior.padAuf.C2);
 check(zu<0.02&&k2==='los'&&/öffnen/.test(hin||'')&&auf>0.95&&wieder<0.05,'Pad-Tür: F tippen öffnet, schließt von selbst '+JSON.stringify({zu,k2,hin,auf,wieder}));
 // 3 außen: gleiche Tür mit gehaltenem F und Mausklick, dann hindurchgehen
 await E(()=>vor('tuer-C2-aussen',1));const a3=await E(()=>ASTRO.interior.padAuf.C2);await p.keyboard.down('KeyF');await step(0.6);const f3=await E(()=>({aktiv:ASTRO.bedienung.aktiv,zeiger:!document.getElementById('bed').hidden}));const k3=await E(()=>ziele('tuer-C2-aussen','los'));await E(()=>klick());await step(1.5);await p.keyboard.up('KeyF');await step(0.6);
 const s3=await E(()=>({auf:ASTRO.interior.padAuf.C2,aktiv:ASTRO.bedienung.aktiv,fov:ASTRO.camera.fov===ASTRO.settings.fov}));check(a3<0.05&&f3.aktiv&&f3.zeiger&&k3==='los'&&s3.auf>0.95&&!s3.aktiv&&s3.fov,'Pad-Tür außen: F halten, anklicken, loslassen '+JSON.stringify({a3,f3,k3,s3}));
 // 4 in der Tür stehen: geht nicht zu
 const s4=await E(async()=>{const G=ASTRO,I=G.interior,R=await import('./js/daten/raeume.js'),t=R.TUEREN.find(q=>q.aussen&&q.pad==='C2'),m=(t.von+t.bis)/2;I.platz(t.achse==='x'?t.bei:m,t.achse==='x'?m:t.bei,0);G.step(0.1);I.tuerSchalten('C2');G.step(3);return I.padAuf.C2;});check(s4>0.95,'Tür schließt nicht, solange jemand darin steht '+s4);
 // 5 Mausbewegung: ohne F dreht sich die Sicht, mit F wandert der Zeiger
 const s5=await E(()=>{const G=ASTRO,P=G.player,B=G.bedienung,m=(x,y)=>{const e=new MouseEvent('mousemove',{movementX:x,movementY:y});document.dispatchEvent(e);};P.locked=true;vor('asop-A1',2);const y0=P.yaw;m(50,0);const y1=P.yaw;B.fRunter();G.step(0.5);const x0=B.x,y2=P.yaw;m(50,0);const r={ohne:y1!==y0,zeiger:B.x-x0,still:P.yaw===y2};m(5000,0);r.rand=P.yaw<y2;B.fHoch(true);G.step(0.5);return r;});
 check(s5.ohne&&s5.zeiger===50&&s5.still&&s5.rand,'Maus: ohne F umsehen, mit F Zeiger, am Rand dreht die Sicht '+JSON.stringify(s5));
 // 6 Schiffsterminal: Ansicht, anderes Schiff wählen, rufen (altes fährt erst hinunter)
 await E(()=>vor('asop-A1',2));await tippe();await step(0.6);const s6=await E(()=>({ansicht:ASTRO.bedienung.ansicht&&ASTRO.bedienung.ansicht.name,weit:+ASTRO.camera.position.distanceTo(ASTRO.bedienung.ziel.p).toFixed(3)}));
 const w1=await E(()=>ziele('asop-A1','schiff:b1'));await E(()=>klick());const w2=await E(()=>{const T=ASTRO.interior.bedienTafeln.find(t=>t.name==='asop-A1'),K=T.knoepfe();return {schiff:T.wahl.schiff,pad:T.wahl.pad,a1:K.find(k=>k.id==='pad:A1').an,b1:K.find(k=>k.id==='pad:B1').an,text:K.find(k=>k.id==='los').text};});
 check(s6.ansicht==='asop-A1'&&s6.weit<0.01&&w1==='schiff:b1'&&w2.schiff==='b1'&&w2.pad==='A2'&&!w2.a1&&!w2.b1&&/RUFEN/.test(w2.text),'Terminal: Sicht fährt davor, B1 gewählt, passendes Pad vorgewählt '+JSON.stringify({s6,w1,w2}));
 await E(()=>ziele('asop-A1','pad:C1'));await E(()=>klick());await E(()=>ziele('asop-A1','los'));await E(()=>klick());await step(1);const r1=await E(()=>({lift:ASTRO.interior.lift&&[ASTRO.interior.lift.pad,ASTRO.interior.lift.hoch],sel:ASTRO.state.shipSel}));await step(4);const r2=await E(()=>({lift:ASTRO.interior.lift&&[ASTRO.interior.lift.pad,ASTRO.interior.lift.hoch],sel:ASTRO.state.shipSel}));await step(5);
 const r3=await E(()=>({lift:!!ASTRO.interior.lift,sel:ASTRO.state.shipSel,pad:ASTRO.state.shipPad,at:ASTRO.state.shipAt,y:ASTRO.interior.hangarShip.position.y,n:ASTRO.interior.hangarShip.children.length,text:ASTRO.interior.bedienTafeln.find(t=>t.name==='asop-A1').knoepfe().find(k=>k.id==='los').text}));
 check(r1.lift&&r1.lift[0]==='C2'&&!r1.lift[1]&&r1.sel==='k1'&&r2.lift&&r2.lift[0]==='C1'&&r2.lift[1]&&r2.sel==='b1'&&!r3.lift&&r3.sel==='b1'&&r3.pad==='C1'&&r3.at==='hangar'&&r3.y===0&&r3.n===1&&r3.text==='EINLAGERN','K1 fährt hinunter, B1 kommt auf C1 '+JSON.stringify({r1,r2,r3}));
 // 7 Umparken, Einlagern, draußen treibendes Schiff zurückholen
 await E(()=>ziele('asop-A1','pad:D1'));await E(()=>klick());await E(()=>ziele('asop-A1','los'));await E(()=>klick());await step(10);const u1=await E(()=>ASTRO.state.shipPad);await E(()=>ziele('asop-A1','los'));await E(()=>klick());await step(5);const u2=await E(()=>[ASTRO.state.shipPad,ASTRO.state.shipAt,ASTRO.interior.hangarShip.children.length]);
 const u3=await E(()=>{const G=ASTRO,st=G.state;st.shipAt='space';st.shipPos=[200,0,200,0,0];const T=G.interior.bedienTafeln.find(t=>t.name==='asop-A1'),t=T.knoepfe().find(k=>k.id==='los').text;T.knoepfe().find(k=>k.id==='los').act();G.step(5);return [t,st.shipAt,st.shipPad,st.shipPos];});
 check(u1==='D1'&&u2[0]===null&&u2[2]===0&&/ZURÜCKHOLEN/.test(u3[0])&&u3[1]==='hangar'&&u3[2]==='D1'&&u3[3]===null,'Umparken, Einlagern, Zurückholen '+JSON.stringify({u1,u2,u3}));
 // 8 Loslaufen beendet die Ansicht; ohne Schiff kein Fehler
 await p.keyboard.down('KeyW');await step(0.6);await p.keyboard.up('KeyW');const s8=await E(()=>{const G=ASTRO,r={ansicht:!!G.bedienung.ansicht,klasse:document.body.classList.contains('bedienen')},s=G.state.ships;G.state.ships=[];G.state.shipSel=null;G.interior.setHangarShip(null);const T=G.interior.bedienTafeln.find(t=>t.name==='asop-A1');T.zeichnen(true);r.knoepfe=T.knoepfe().length;G.state.ships=s;G.takeShip('k1');return r;});check(!s8.ansicht&&!s8.klasse&&s8.knoepfe===0,'Weggehen beendet die Ansicht, Terminal ohne Schiff geht '+JSON.stringify(s8));
 // 9 Aufzug: rufen, einsteigen, Deck anklicken
 await E(()=>{const q=ASTRO.interior.startPunkt('atrium');ASTRO.interior.platz(q.x,q.z,0);vor('aufzug-ruf-0',1.5);});await step(2);const l0=await E(()=>ASTRO.interior.aufzug.kabinen[0].auf);const l1=await E(()=>ziele('aufzug-ruf-0','los'));await tippe();await step(2.5);const l2=await E(()=>ASTRO.interior.aufzug.kabinen[0].auf);
 await E(()=>{const G=ASTRO,k=G.interior.aufzug.kabinen[0];G.interior.platz(k.cx,k.cz,0);G.player.yaw=Math.atan2(k.nx,k.nz);G.player.pitch=0;G.step(0.2);});const l3=await E(()=>ziele('aufzug-decks','deck:3'));await tippe();const l4=await E(()=>!!ASTRO.interior.aufzug.fahrt);await step(6);const l5=await E(()=>[ASTRO.interior.etage,ASTRO.interior.aufzug.kabinen[3].auf]);
 check(l0<0.02&&l1==='los'&&l2>0.95&&l3==='deck:3'&&l4&&l5[0]===3&&l5[1]>0.9,'Aufzug: Ruftaste, Tür auf, Betriebsdeck auf der Tafel gedrückt, angekommen '+JSON.stringify({l0,l1,l2,l3,l4,l5}));
 // 10 Schilder: Händler anklicken öffnet den Laden, Mauszeiger ist dann aus
 await E(()=>{const G=ASTRO,I=G.interior,z=I.inter.find(q=>q.aktion==='haendler:werner'),r=I.robots.werner.group.position;I.platz(z.x,z.z,0);G.player.yaw=Math.atan2(-(r.x-z.x),-(r.z-z.z));G.player.pitch=0;G.step(0.1);G.bedienung.fRunter();G.step(0.6);});
 const s10=await E(()=>{const G=ASTRO,B=G.bedienung,c=[...document.querySelectorAll('#bed .chip')].find(e=>/Werner/.test(e.textContent));if(!c)return {chip:null};const r=c.getBoundingClientRect();B.maus(r.x+r.width/2-B.x,r.y+r.height/2-B.y);G.step(0.05);const an=!!B.chipUeber;klick();return {chip:c.textContent,an,laden:G.shopOpen,aktiv:B.aktiv,fov:G.camera.fov===G.settings.fov};});
 check(s10.chip&&s10.an&&s10.laden&&!s10.aktiv&&s10.fov,'Schild über Werner anklicken öffnet den Laden '+JSON.stringify(s10));
 await p.keyboard.press('Escape');await E(()=>{const G=ASTRO;G.shopOpen=false;G.paused=false;G.player.locked=true;document.getElementById('shop').hidden=true;document.getElementById('clicktip').hidden=true;});
 // 11 Luftschleuse über das Pult
 await E(()=>vor('schleuse',1.4));const k11=await E(()=>ziele('schleuse','los'));await tippe();const s11=await E(()=>ASTRO.interior.airlock.state);await step(3.5);const s12=await E(()=>({inside:ASTRO.inside,aktiv:ASTRO.bedienung.aktiv}));await new Promise(r=>setTimeout(r,1500));const s13=await E(()=>ASTRO.inside);
 check(k11==='los'&&s11==='cycleOut'&&!s13&&!s12.aktiv,'Luftschleuse: Knopf am Pult, hinaus ins All '+JSON.stringify({k11,s11,s12,s13}));
 await ende();})();
