const{app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');
const out=path.join(process.cwd(),'test-output','sky-mount-elite-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-sky-mount-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});try{
 await w.loadFile(path.join(process.cwd(),'tests/felix-arcade-checkpoints.browser.html'));for(let i=0;i<200&&!await w.webContents.executeJavaScript('!!window.qa');i++)await new Promise(r=>setTimeout(r,50));
 const report=await w.webContents.executeJavaScript(`(async()=>{
  const {drawSkyAircraft}=await import('../src/felix-arcade-sky-art.mjs'),{createSkySquadronGame}=await import('../src/felix-arcade-sky-squadron.mjs');
  const images={},checks=[],check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
  for(const skin of ['dragons','planes']){
   const c=document.createElement('canvas');c.width=720;c.height=480;const ctx=c.getContext('2d');ctx.fillStyle='#243847';ctx.fillRect(0,0,720,480);const types=['player','scout','ace','boss'];
   for(let row=0;row<3;row++)for(let i=0;i<4;i++){const type=types[i],t=[1.4,.14,.55][row];drawSkyAircraft(ctx,type,90+i*180,68+row*152,t,false,false,1,2.5,[0,.7,-.6][row],0,skin,0,row===2?.06:-1,3);ctx.fillStyle='#e4dfbd';ctx.font='14px monospace';ctx.fillText(type.toUpperCase(),55+i*180,142+row*152);}
   images[skin+'-mounts']=c.toDataURL();
  }
  for(const skin of ['dragons','planes']){
   const c=document.createElement('canvas'),g=createSkySquadronGame({canvas:c,seed:43,visualTheme:skin});g.start();g.update(1/60,{});let s=g.exportSave();
   s.stage=4;s.phase='boss';s.shieldBasesRemaining=5;s.player.inv=0;s.player.x=192;s.player.y=174;s.enemies=[{uid:110,type:'boss',x:192,y:58,base:192,age:1.6,dir:1,hp:60,maxHp:60,shot:5,phase:0,flash:0,bank:0,variant:4,bossTier:1},{uid:111,type:'elite',x:250,y:115,base:250,age:1.6,dir:-1,hp:12,maxHp:12,shot:4,phase:0,flash:0,bank:0,variant:3}];s.hostiles=[];s.shots=[];check(g.importSave(s),'native '+skin+' shield/elite fixture accepted');g.setPaused(false);g.draw();images[skin+'-shield-and-elite']=c.toDataURL();
  }
  const states=[];
  for(const skin of ['dragons','planes']){
   const c=document.createElement('canvas'),sounds=[],g=createSkySquadronGame({canvas:c,seed:43,visualTheme:skin,onSound:id=>sounds.push(id)});g.start();const seen=new Set(),bosses=new Map(),elites=new Map();let targetX=192;
   const snap=(n)=>{if(seen.has(n))return;seen.add(n);g.draw();images[skin+'-'+n]=c.toDataURL();};
   for(let i=0;i<60*450&&g.getState().mode==='playing';i++){
    const d=g.inspect(),p=d.player,targets=d.enemies.filter(e=>e.age>0&&e.y<p.y-8),boss=targets.find(e=>e.type==='boss'),target=boss||targets.sort((a,b)=>Math.abs(a.x-p.x)+a.y*.15-(Math.abs(b.x-p.x)+b.y*.15))[0];
    let desired=target?.x||192;const pickup=d.pickups.filter(a=>a.y>135).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];if(pickup&&!boss)desired=pickup.x;
    let best=Infinity;for(let x=95;x<=287;x+=4){let cost=Math.abs(x-desired)*.55+Math.abs(x-targetX)*.18+Math.abs(x-p.x)*.10;for(const b of d.hostiles){if(b.vy<=0||b.y>p.y+10||b.y<p.y-80)continue;const eta=(p.y-b.y)/b.vy,px=b.x+b.vx*eta;if(eta<0||eta>1.7)continue;let forecast=p.x+Math.sign(x-p.x)*Math.min(Math.abs(x-p.x),Math.max(0,eta)*94),delta=Math.abs(px-forecast);if(delta<15)cost+=(15-delta)*15/(.3+eta);}for(const e of d.enemies)if(e.y>p.y-40&&e.y<p.y+10&&Math.abs(e.x-x)<18)cost+=(18-Math.abs(e.x-x))*20;if(cost<best){best=cost;targetX=x;}}
    for(const e of d.enemies)if(e.type==='elite'){elites.set(d.stage,e.variant);if(e.y>10&&e.y<130)snap('elite-'+d.stage);}
    if(boss&&boss.y>45){bosses.set(d.stage,boss.variant);snap('boss-'+d.stage+'-phase-'+(boss.bossTier??1));}
    if(d.shots.some(b=>b.weapon==='secondary'))snap('secondary-projectile');
    if(d.hostiles.some(b=>b.weapon==='wing'))snap('wing-projectile');
    const danger=d.hostiles.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<11),secondary=danger&&p.rollStock>0&&p.rollCd===0;
    g.update(1/60,{x:Math.max(-1,Math.min(1,(targetX-p.x)/5)),y:Math.max(-1,Math.min(1,(195-p.y)/5)),fire:true,secondary});
   }
   const state=g.getState();check(state.mode==='won'&&bosses.size===5,skin+' won all five sorties');check([...elites].every(([stage,variant])=>stage===variant+1)&&elites.size===4,skin+' one previous boss in each later sortie '+JSON.stringify([...elites]));check(sounds.filter(x=>x==='sky-boss-phase').length===2&&seen.has('boss-4-phase-2')&&seen.has('boss-5-phase-2'),skin+' two genuine phase transitions');check(seen.has('secondary-projectile')&&seen.has('wing-projectile'),skin+' both secondary origins rendered');states.push({score:state.score,kills:state.kills,lives:state.lives,groundKills:state.groundKills,time:state.time});
  }
  check(JSON.stringify(states[0])===JSON.stringify(states[1]),'both visually distinct skins have identical complete pilot outcome');
  check(qa.open('sky-squadron'),'real cabinet opens');qa.advance(3);qa.click('.cab-start-choice');qa.advance(100);check(qa.mode()==='playing','real cabinet starts');images['actual-cabinet']=qa.dialog().querySelector('canvas').toDataURL();qa.close();
  return {images,checks,states};
 })()`);
 for(const [n,u]of Object.entries(report.images))fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(u.split(',')[1],'base64'));delete report.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors},null,2));console.log(JSON.stringify(report));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}});
