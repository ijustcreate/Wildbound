const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source';
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:160000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-king-phase-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),145000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','horned-king-phase',label);fs.mkdirSync(out,{recursive:true});
  for(const image of data.images)fs.writeFileSync(path.join(out,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  data.images=data.images.map(i=>i.name);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game,EVENTS}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {damageEnemy}=await import('./src/enemy-damage.mjs'),{clearShot}=await import('./src/navigation.mjs');
 const {saveSession,restoreSession}=await import('./src/session.mjs');
 let g=new Game(()=>.5),p=g.addPlayer('keyboard','Royal guard tester');g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 const checks=[],images=[],metrics={},ok=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify({bossHp:boss?.hp,phase:boss?.hornedKingPhase,priest:pri?.speciesCombat,charges:pri?.priestHealCharges}));checks.push(m)};
 g.spawnEvent(EVENTS.findIndex(e=>e.kind==='skeleton_boss'));
 let boss=g.enemies.find(e=>e.kind==='skeleton_boss'),pri;const summons=()=>g.enemies.filter(a=>a.hornedKingOwner===boss.id);
 p.hp=p.maxHp=5000;p.invuln=60;boss.spawnReadyAt=g.time;
 const c=document.createElement('canvas');c.width=960;c.height=700;c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);
 const r=new Renderer(c,assets);r.dynamicShadows=false;
 const capture=name=>{r.cameraOverride={x:boss.x,y:boss.y,zoom:1.8};Object.assign(r.camera,r.cameraOverride);r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});};
 const originalHP=boss.maxHp;
 // The real sword windup/contact hits the royal encounter, not a mocked HP
 // callback. Choose a clear close flank for the disposable test character.
 let point;
 for(let i=0;i<16&&!point;i++){const a=i*Math.PI/8,x=boss.x+Math.cos(a)*39,y=boss.y+Math.sin(a)*39;
  if(!g.blocked(x,y,8,false,false,false,0)&&clearShot(g,{x,y},boss))point={x,y};}
 ok(point,'actual royal arena has a valid sword flank');
 Object.assign(p,point,{faceX:(boss.x-point.x)/39,faceY:(boss.y-point.y)/39,attack:0});p.equipment.hand1='sword';
 boss.hp=Math.round(originalHP*.51);boss.faceX=(boss.x-point.x)/39;boss.faceY=(boss.y-point.y)/39;boss.cooldown=10;
 capture('01-before-half');
 ok(g.attack(p),'actual player sword initiates attack');
 for(let f=0;f<32&&!boss.hornedKingPhase;f++)g.update(.05,{});
 ok(boss.hp>0&&boss.hp<=originalHP/2&&boss.hornedKingPhase,'real melee damage crosses half health and triggers boss event');
 ok(summons().length===3&&summons().filter(a=>a.kind==='skeleton').length===2,'exactly two native royal skeletons and a priest');
 pri=summons().find(a=>a.hornedKingPriest);
 ok(pri?.kind==='skeleton_wizard'&&pri.hornedKingRole==='priest'&&pri.equipment.hand1==='keeper_staff','native skull staff priest distinct from guards');
 ok(boss.summonPulse>0&&boss.animationAction==='cast'&&g.effects.some(a=>a.text==='RISE, MY GUARD!'),'native cast telegraph and rally emote');
 capture('02-phase-summon');
 const sheet=document.createElement('canvas');sheet.width=8*96;sheet.height=112;const out=sheet.getContext('2d');out.imageSmoothingEnabled=false;
 for(let d=0;d<8;d++){
  const s=document.createElement('canvas');s.width=96;s.height=112;const ctx=s.getContext('2d');ctx.imageSmoothingEnabled=false;
  r.animator.draw(ctx,{...pri,x:48,y:95,faceX:Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),moving:false,animationAction:'idle',attack:0},0,58);
  ok(ctx.getImageData(0,0,96,112).data.some((v,i)=>i%4===3&&v>0),'native priest rendered facing '+d);out.drawImage(s,d*96,0);
 }images.push({name:'03-priest-eight-directions',data:sheet.toDataURL('image/png')});
 const ids=summons().map(a=>a.id);
 g=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;p=g.players[0];boss=g.enemies.find(a=>a.kind==='skeleton_boss');pri=summons().find(a=>a.hornedKingPriest);
 ok(JSON.stringify(summons().map(a=>a.id))===JSON.stringify(ids),'real checkpoint reload restores exactly three and phase ledger');
 for(const a of [boss,...summons().filter(a=>a!==pri)])a.frozen=60;
 const oldHP=boss.hp;
 for(let i=0;i<380&&pri.priestHealCharges===3;i++)g.update(.05,{});
 ok(pri.priestHealCharges===2&&boss.hp>oldHP&&boss.hp-oldHP<=38,'actual encounter priest completed a limited healing cast');metrics.firstHeal=boss.hp-oldHP;capture('04-priest-heals');
 boss.hp=Math.min(boss.hp,oldHP);
 for(let i=0;i<600&&pri.priestHealCharges>0;i++)g.update(.05,{});
 ok(pri.priestHealCharges===0,'priest runs out of finite heals');
 boss.hp=oldHP;let bolt=false;
 for(let i=0;i<300;i++){g.update(.05,{});if(g.arrows.some(a=>a.hostile&&a.ice))bolt=true;}
 ok(boss.hp===oldHP&&bolt,'exhausted priest fights with hostile bolts but cannot continue healing');
 boss.hp=originalHP;g.update(.05,{});boss.hp=originalHP*.3;for(let i=0;i<20;i++)g.update(.05,{});
 ok(JSON.stringify(summons().map(a=>a.id))===JSON.stringify(ids),'healing above threshold and injuring again cannot summon extra units');
 g.random=()=>0;damageEnemy(boss,boss.hp+100,'magic',{g,p,secondary:true});g.update(.05,{});
 ok(boss.hp===0&&g.loot.some(o=>o.type==='horned_king_crown'),'actual boss defeat still awards rare crown loot');capture('05-defeated');
 return {checks,metrics,images};
}
