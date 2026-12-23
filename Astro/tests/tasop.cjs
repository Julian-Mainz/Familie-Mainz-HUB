// Teil 3 (T3-6): Landepads mit ASOP – Schiff rufen (Lift hoch), einlagern (Lift runter), Größe passt zum Pad, Pad B1 für den Frachter,
// am Pad einsteigen und senkrecht starten, mit Landehilfe auf einem Pad landen und daneben aussteigen – alles ohne Abblenden
// node Astro/tests/tasop.cjs low
const {start}=require('./kopf.cjs');
(async()=>{const {p,check,ende,rein,W}=await start(process.argv[2]||'low');await rein();
 // Lage der Pads und Texte der Terminals aus dem Spiel (nicht aus festen Zahlen)
 const P=await p.evaluate(async()=>{const R=await import('./js/daten/raeume.js'),I=ASTRO.interior;window.knopf=pad=>I.bedienTafeln.find(t=>t.name==='asop-'+pad).knoepfe();window.los=pad=>knopf(pad).find(k=>k.id==='los');window.taste=(pad,id)=>{const k=knopf(pad).find(k=>k.id===id);if(k.an!==false)k.act();};return Object.fromEntries(Object.entries(R.PADS).map(([k,v])=>[k,v.pos]));});
 const fade=()=>p.evaluate(()=>document.getElementById('fade').classList.contains('on'));
 const schritte=(n,dt=0.1)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)ASTRO.step(dt);},[n,dt]);
 // 1 Schiff haben: K1 steht auf Pad C2
 const s1=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.ships=['k1','mf40'];G.takeShip('k1');const I=G.interior,m=I.hangarShip.children[0];return {pad:st.shipPad,at:st.shipAt,x:m&&+m.position.x.toFixed(1),z:m&&+m.position.z.toFixed(1),labelC2:los('C2').text,labelA1:los('A1').text,b1:knopf('B1').find(k=>k.id==='pad:B1').an};});
 check(s1.pad==='C2'&&s1.x===P.C2[0]&&s1.z===P.C2[1]&&/EINLAGERN/.test(s1.labelC2)&&/UMPARKEN AUF PAD A1/.test(s1.labelA1)&&!s1.b1,'K1 steht auf Pad C2, Terminals zeigen einlagern/rufen, B1 reserviert '+JSON.stringify(s1));
 // 2 Am Terminal von Lounge A auf Pad A1 rufen: auf C2 hinunter (4 s), auf A1 hinauf
 await p.evaluate(()=>{taste('A1','los');});await schritte(60);
 const mitte=await p.evaluate(()=>{const I=ASTRO.interior;return {y:+I.hangarShip.position.y.toFixed(2),lift:!!I.lift,warn:ASTRO.station.padWarn.A1.visible};});
 await schritte(30);
 const s2=await p.evaluate(()=>{const G=ASTRO,I=G.interior,m=I.hangarShip.children[0];return {pad:G.state.shipPad,y:+I.hangarShip.position.y.toFixed(2),x:m&&+m.position.x.toFixed(1),z:m&&+m.position.z.toFixed(1),lift:!!I.lift,warn:G.station.padWarn.A1.visible};});
 check(mitte.lift&&mitte.y<-0.5&&mitte.y>-9&&mitte.warn&&s2.pad==='A1'&&s2.y===0&&s2.x===P.A1[0]&&s2.z===P.A1[1]&&!s2.lift&&!s2.warn,'Auf Pad A1 gerufen: Lift fährt hoch, Warnrahmen blinkt '+JSON.stringify({mitte,s2}));
 // 3 Einlagern
 await p.evaluate(()=>{taste('A1','los');});await schritte(50);
 const s3=await p.evaluate(()=>{const G=ASTRO,I=G.interior;return {pad:G.state.shipPad,at:G.state.shipAt,n:I.hangarShip.children.length,label:los('C2').text};});
 check(s3.pad===null&&s3.at==='hangar'&&s3.n===0&&/AUF PAD C2 RUFEN/.test(s3.label),'Eingelagert: Pad frei, Terminal bietet rufen an '+JSON.stringify(s3));
 // 4 Größe: MF-40 passt nicht auf kleine Pads
 const s4=await p.evaluate(()=>{const G=ASTRO,I=G.interior;G.takeShip('mf40');const r={pad:G.state.shipPad,a1:I.padPasst('A1','mf40'),c2:I.padPasst('C2','mf40'),a1an:knopf('A1').find(k=>k.id==='pad:A1').an,label:los('A1').text,k1a1:I.padPasst('A1','k1')};G.takeShip('k1');return r;});
 check((s4.pad==='C1'||s4.pad==='D1')&&!s4.a1&&!s4.c2&&s4.k1a1&&!s4.a1an&&!/PAD A1/.test(s4.label),'MF-40 kommt auf ein großes Pad, kleine Pads sind zu klein '+JSON.stringify(s4));
 // 5 Aufs Pad C2 gehen und einsteigen: Start ohne Abblenden
 await p.evaluate(([x,z])=>{const G=ASTRO,I=G.interior;I.platz(x+7.5,z,0);G.step(0.1);},P.C2);
 const lab=await p.evaluate(()=>ASTRO.interior.near&&ASTRO.interior.near.label);
 await p.keyboard.press('KeyE');await W(200);await schritte(10);
 const s5=await p.evaluate(()=>{const G=ASTRO,d=G.flight.holder.position.distanceTo(G.station.padPunkt('C2',0));return {flying:G.flying,inside:G.inside,at:G.state.shipAt,pad:G.state.shipPad,d:+d.toFixed(1),schiffInnen:G.interior.hangarShip.children.length};});
 check(/einsteigen/.test(lab||'')&&s5.flying&&!s5.inside&&s5.at==='space'&&s5.pad===null&&s5.d<12&&s5.schiffInnen===0&&!(await fade()),'Auf Pad C2 eingestiegen und gestartet (ohne Abblenden) '+JSON.stringify({lab,s5}));
 // 6 Mit Landehilfe auf Pad D1 landen und am Steg aussteigen
 const s6a=await p.evaluate(async()=>{const G=ASTRO,F=G.flight,T=await import('./three.module.min.js');F.place(G.station.padPunkt('D1',22).add(new T.Vector3(10,0,6)),0,0);G.player.vel.set(0,0,0);G.step(0.05);return F.canLand();});
 await p.keyboard.press('KeyE');await W(200);
 const unterwegs=await p.evaluate(()=>{for(let i=0;i<20;i++)ASTRO.step(0.1);return {flying:ASTRO.flying,landung:!!ASTRO.flight.landung};});
 await schritte(40);
 const s6=await p.evaluate(async()=>{const G=ASTRO,I=G.interior,R=await import('./js/daten/raeume.js'),m=I.hangarShip.children[0];return {flying:G.flying,inside:G.inside,at:G.state.shipAt,pad:G.state.shipPad,auf:I.draussen&&I.draussen.art+' '+I.draussen.pad,x:m&&+m.position.x.toFixed(1),z:m&&+m.position.z.toFixed(1),near:I.near&&I.near.label};});
 check(s6a==='D1'&&unterwegs.flying&&unterwegs.landung&&!s6.flying&&s6.inside&&s6.at==='hangar'&&s6.pad==='D1'&&s6.x===P.D1[0]&&s6.z===P.D1[1]&&/D1/.test(s6.auf||'')&&!(await fade()),'Mit Landehilfe auf Pad D1 gelandet, am Steg ausgestiegen '+JSON.stringify({s6a,unterwegs,s6}));
 const s7=await p.evaluate(()=>{const G=ASTRO;G.save();const raw=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/astro/i.test(k)))||'{}');return {pad:G.state.shipPad,gespeichert:raw.shipPad};});
 check(s7.pad==='D1','Pad im Spielstand '+JSON.stringify(s7));
 await ende();})();
