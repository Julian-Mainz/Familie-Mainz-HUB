// Teil 2: besondere Funde – Leuchtfeuer in Sektor 3, bergen, Ausstellung im Schauraum, Trinkgeld; dazu die neuen Preise in Teil 2 – node Astro/tests/tschaufunde.cjs low [shots]
const {start}=require('./kopf.cjs');const Q=process.argv[2]||'low',SHOTS=process.argv[3]==='shots';const W=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const {p,check,ende}=await start(Q);
 await p.click('#b-play');
 await p.evaluate(()=>{const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;st.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.finished=true;st.credits=3000000;G.step(0.5);const b=st.betrieb;b.mod={antrieb:1,solar:2};b.metT=1e9;G.save();});
 await Promise.all([p.waitForEvent('load',{timeout:120000}),p.evaluate(()=>ASTRO.ankunft('polar'))]);
 await p.waitForFunction(()=>window.__astroReady&&window.ASTRO&&ASTRO.playing,null,{timeout:300000});
 await p.evaluate(()=>{const d=document.getElementById('dialog'),b=d.querySelector('[data-act="ok"]');b&&b.click();});await W(600);
 await p.evaluate(()=>{window.requestAnimationFrame=()=>0;const G=ASTRO,st=G.state;G.player.locked=true;G.paused=false;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);st.betrieb.metT=1e9;st.schrott={nachT:1e9,ereignisT:1e9,letzte:''};if(G.inside)G.exitStation();});await W(1500);
 const vor=await p.evaluate(()=>{const G=ASTRO,st=G.state;G.paused=false;G.step(0.5);return {obj:!!G.schaufunde.obj,unlocked:st.unlocked};});
 check(!vor.obj,'Sektor 3 noch gesperrt: kein Fund zu sehen '+JSON.stringify(vor));
 const da=await p.evaluate(()=>{const G=ASTRO,st=G.state;st.unlocked=3;let funk='';const r0=G.radio;G.radio=(a,b,t)=>{funk=t||funk;return r0.call(G,a,b,t);};for(let i=0;i<10;i++){G.paused=false;G.step(0.2);}G.radio=r0;const o=G.schaufunde.obj,s=G.world.sectors[2];
  return {obj:!!o,fund:G.schaufunde.fund&&G.schaufunde.fund.id,abstand:o?Math.round(o.position.distanceTo(s.center)):0,r:s.def.r,funk};});
 check(da.obj&&da.fund==='wettersat'&&da.abstand<da.r*1.2&&/Leuchtfeuer/.test(da.funk),'Sektor 3 frei: Wettersatellit mit Leuchtfeuer, Kowalski gibt Bescheid '+JSON.stringify(da));
 if(SHOTS){await p.evaluate(async()=>{const G=ASTRO,T=await import('./three.module.min.js');const o=G.schaufunde.obj;G.player.pos.copy(o.position).add(new T.Vector3(30,9,24));const to=o.position.clone().sub(G.player.pos).normalize();G.player.yaw=Math.atan2(-to.x,-to.z);G.player.pitch=Math.asin(to.y);for(let i=0;i<3;i++){G.paused=false;G.step(0.05);G.player.vel.set(0,0,0);}G.ui.t=1;G.ui.hud(1);G.gfx.update(0.01,1);G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t30-draussen.png'});}
 const geb=await p.evaluate(()=>{const G=ASTRO,st=G.state,o=G.schaufunde.obj;G.player.pos.copy(o.position).add(new o.position.constructor(0,0,3));for(let i=0;i<3;i++){G.paused=false;G.step(0.1);G.player.vel.set(0,0,0);}return {funde:st.schauFunde,weg:!G.schaufunde.obj};});
 check(geb.weg&&geb.funde.join()==='wettersat','nah heran: Fund geborgen '+JSON.stringify(geb));
 const tg=await p.evaluate(()=>{const G=ASTRO,st=G.state,c0=st.credits;st.schauT=0.05;G.paused=false;G.step(0.1);return {plus:st.credits-c0,t:Math.round(st.schauT)};});
 check(tg.plus>=20000&&tg.plus<20100&&tg.t>=595,'Trinkgeld im Atrium alle 10 Minuten: 20.000 ★ '+JSON.stringify(tg));
 // Schauraum
 await p.evaluate(async()=>{const G=ASTRO,m=await import('./js/station.js');G.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));
 const innen=await p.evaluate(()=>{const G=ASTRO,I=G.interior;I.update(0.1);const a=I.ausstellungen||[];return {n:a.length,an:a.filter(x=>x.modell&&x.modell.visible).map(x=>x.fund.id),inside:G.inside};});
 check(innen.inside&&innen.n===4&&innen.an.join()==='wettersat','Schauraum: vier Sockel, der Wettersatellit steht auf seinem '+JSON.stringify(innen));
 if(SHOTS){await p.evaluate(()=>{const G=ASTRO,I=G.interior;for(let i=0;i<30;i++)G.step(0.15);document.getElementById('prompt').hidden=true;I.pos.set(88,I.ground(88,30),30);I.vy=0;G.player.yaw=-Math.PI/2-0.35;G.player.pitch=-0.1;for(let i=0;i<4;i++)G.step(0.15);document.getElementById('prompt').hidden=true;G.gfx.update(0.01,1);G.gfx.render();});await p.screenshot({path:'/home/claude/t/zst/t30-schauraum.png'});}
 // Preise Teil 2
 const preise=await p.evaluate(async()=>{const D=await import('./js/data.js'),B=await import('./js/daten/betrieb.js');const m=id=>B.MODULE.find(x=>x.id===id).preise;return {antrieb:m('antrieb'),schild:m('schild'),bohr:D.UP.bohr.costs,schuerf:D.UP.schuerf.costs};});
 check(preise.antrieb[3]===10000000&&preise.schild[2]===5000000&&preise.bohr[0]===1500000&&preise.schuerf[2]===18000000,'neue Preise in Teil 2 '+JSON.stringify(preise));
 await ende();})();
