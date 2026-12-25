// Vorausberechnetes Licht von Depot-01: Gitter geladen, jeder Raum dabei, Materialien angeschlossen, Spiegelbild je Raum ohne Ruck
const {start}=require('./kopf.cjs');(async()=>{const {p,rein,b,fehler}=await start(process.argv[2]||'low');const F=[];const check=(ok,t)=>{console.log((ok?'OK - ':'FEHLT - ')+t);if(!ok)F.push(t);};await rein();
const r=await p.evaluate(async()=>{const G=ASTRO,I=G.interior,D=await import('./js/daten/raeume.js'),g=I.lichtgitter,a=I.lichtAussen;const im=g.raeume.map(q=>q[0]),falsch=[];
 for(const id of D.WELT_IDS){const q=g.raeume.find(r=>r[0]===id),w=D.weltBox(id),y=D.lage(id).y0||0;if(!q||Math.abs(q[1][0]-w[0])>.01||Math.abs(q[1][2]-w[1])>.01||Math.abs(q[2][0]-w[2])>.01||Math.abs(q[2][2]-w[3])>.01||(id!=='atrium'&&Math.abs(q[1][1]-y)>.01))falsch.push(id);}
 let ohne=0,mit=0;I.scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m.isMeshStandardMaterial)(g.dabei.has(m)?mit++:ohne++);});
 I.platz(0,300,0);const calls=[];const R=G.gfx.renderer;R.info.autoReset=false;for(let i=0;i<14;i++){R.info.reset();G.gfx.update(.1,5);calls.push(R.info.render.calls);}R.info.autoReset=true;const S=I.spiegel,raum=S.raum;
 for(const id of ['quartier','loungeA','werkstatt','atrium']){const P=I.startPunkt(id);I.platz(P.x,P.z,D.etageVon(id));for(let i=0;i<16;i++)G.gfx.update(.1,5);}
 (await import('./js/gfx.js')).vorhangWahl(I.scene);let vor=0,rueck=0;I.scene.traverse(o=>{if(o.isMesh&&o.layers.mask&8){vor++;if([].concat(o.material).some(m=>m.side===1||m.transparent))rueck++;}});
 return {vor,rueck,an:[g.fertig,a.fertig],falsch,mit,ohne,raum,max:Math.max(...calls),ende:S.raum,bilder:S.bilder.size};});
check(r.an[0]&&r.an[1],'Lichtgitter innen und außen geladen');check(!r.falsch.length,'Jeder Raum liegt richtig im Gitter (sonst werkstatt/licht neu rechnen) '+r.falsch);check(r.mit>300&&!r.ohne,'Alle Materialien angeschlossen '+r.mit+'/'+r.ohne);
check(r.raum==='atrium'&&r.ende==='atrium','Spiegelbild gehört zum Raum '+r.raum+' '+r.ende);check(r.bilder<=4,'Höchstens drei Spiegelbilder im Speicher '+r.bilder);check(r.max<500,'Aufnahme verteilt sich auf mehrere Bilder '+r.max);
check(r.vor>20&&!r.rueck,'Vordurchgang nimmt nur Teile, die von vorn sichtbar sind '+r.vor+'/'+r.rueck);
console.log(F.length?'FEHLER:\n - '+F.join('\n - '):'ALLES OK');await b.close();})();
