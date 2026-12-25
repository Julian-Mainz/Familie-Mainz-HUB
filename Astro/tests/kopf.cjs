// gemeinsamer Kopf für alle Tests
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
async function start(Q,{alt,laden=true}={}){const b=await chromium.launch({args:GL});const c=await b.newContext({viewport:{width:960,height:540}});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 const p=await c.newPage();p.setDefaultTimeout(300000);const ok=[],bad=[];let n404=0;p.on('pageerror',e=>bad.push('pageerror '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/net::|ERR_/.test(m.text())){if(/404/.test(m.text()))n404++;else bad.push(m.text());}});
 await p.addInitScript(q=>{localStorage.setItem('astro-aufraeumen-einstellungen',JSON.stringify({quality:q}));},Q);
 if(alt)await p.addInitScript(a=>{if(!sessionStorage.getItem('altGesetzt')){sessionStorage.setItem('altGesetzt','1');localStorage.setItem('astro-aufraeumen-v1',JSON.stringify(a));}},alt);
 await p.goto('http://localhost:8210/Astro/');if(!alt){await p.evaluate(()=>localStorage.removeItem('astro-aufraeumen-v1'));await p.reload();}
 await p.waitForFunction(()=>window.__astroReady,null,{timeout:300000});await p.evaluate(()=>{window.requestAnimationFrame=()=>0;});if(laden)await p.evaluate(()=>ASTRO.lader.alles());
 const check=(cnd,m)=>(cnd?ok:bad).push(m);
 const W=ms=>new Promise(r=>setTimeout(r,ms));
 const rein=async()=>{await p.click('#b-play');await p.evaluate(async()=>{const G=ASTRO;G.player.locked=true;G.paused=false;G.state.intro=true;document.querySelectorAll('#pause,#clicktip,#radio').forEach(e=>e.hidden=true);const m=await import('./js/station.js');G.player.pos.copy(m.AIRLOCK);});await p.keyboard.press('KeyE');await W(1500);await p.evaluate(()=>ASTRO.step(3.5));};
 const walk=(x,z,yaw,keys,t,e=0)=>p.evaluate(([x,z,yaw,keys,t,e])=>{const G=ASTRO,I=G.interior,[wx,wz,we]=I.ausVorlage(x,z,e);I.platz(wx,wz,we);G.player.yaw=yaw;G.player.pitch=0;keys.forEach(k=>G.player.keys.add(k));for(let i=0;i<t*20;i++)G.step(0.05);keys.forEach(k=>G.player.keys.delete(k));return I.inVorlage(I.pos.x,I.pos.y,I.pos.z).map(v=>+v.toFixed(2));},[x,z,yaw,keys,t,e]);
 const near=(x,z,e=0)=>p.evaluate(([x,z,e])=>{const G=ASTRO,I=G.interior,[wx,wz,we]=I.ausVorlage(x,z,e);I.platz(wx,wz,we);G.step(0.05);return I.near&&I.near.label;},[x,z,e]);
 const shot=async(name,x,z,yaw,pitch,e=0)=>{await p.evaluate(([x,z,yaw,pitch,e])=>{const G=ASTRO,I=G.interior,[wx,wz,we]=I.ausVorlage(x,z,e);I.platz(wx,wz,we);G.player.yaw=yaw;G.player.pitch=pitch;for(let i=0;i<4;i++)G.step(0.15);I.platz(wx,wz,we);G.step(0.01);document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility='hidden');G.gfx.update(0.016,5);G.gfx.showViewModel(false);G.gfx.render();},[x,z,yaw,pitch,e]);await p.screenshot({path:`/home/claude/t/zst/${name}.png`});await p.evaluate(()=>document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.visibility=''));};
 const ende=async()=>{console.log('OK:\n - '+ok.join('\n - '));if(bad.length)console.log('\nFEHLER:\n - '+bad.join('\n - '));else console.log('\nALLES OK');await b.close();};
 return {b,p,check,W,rein,walk,near,shot,ende,n404:()=>n404};
}
module.exports={start};
