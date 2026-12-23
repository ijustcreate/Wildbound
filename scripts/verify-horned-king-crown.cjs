
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-crown-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),125000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','horned-king-crown',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'regalia.png'),Buffer.from(data.image.split(',')[1],'base64'));delete data.image;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length||data.pixelFailures.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game,EVENTS}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {give,equip,unequip,ITEMS}=await import('./src/items.mjs');
 const {tickGhosts}=await import('./src/temple.mjs');
 const {saveSession,restoreSession}=await import('./src/session.mjs');
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 const checks=[],pixelFailures=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 g.spawnEvent(EVENTS.findIndex(e=>e.kind==='skeleton_boss'));
 const boss=g.enemies.find(e=>e.kind==='skeleton_boss');
 ok(boss?.equipment.head==='horned_king_crown'&&boss?.equipment.cape==='nightcourt_cloak','actual Horned King spawn wears full regalia');
 g.enemies=[];g.loot=[];g.random=()=>0;g.enemyLoot({...boss,hp:0,x:300,y:300});
 ok(g.loot.some(x=>x.type==='horned_king_crown'),'signature crown appears in actual loot');
 ok(ITEMS.horned_king_crown.rarity==='legendary','legendary item rarity');
 give(p.inventory,'horned_king_crown');ok(equip(p,p.inventory.findIndex(x=>x?.type==='horned_king_crown')),'normal equip flow');
 Object.assign(p,{x:300,y:300,faceX:1,faceY:0,attack:0});p.equipment.hand1='sword';
 g.enemies=[{id:900,kind:'skeleton',x:320,y:300,hp:1,maxHp:20,damage:2,speed:20,state:'idle',cooldown:1,faceX:-1,faceY:0}];
 ok(g.attack(p),'actual sword starts');
 for(let frame=0;frame<24&&!g.ghosts?.some(x=>x.crownSkeleton);frame++)g.update(.05,{});
 const pet=g.ghosts?.find(x=>x.crownSkeleton&&x.hp>0);ok(pet&&pet.life===Infinity,'actual kill raises one permanent Royal Skeleton');
 g.hurt(pet,19,{kind:'skeleton'});ok(pet.hp===101&&p.npcQuests.hornedKingSkeleton.hp===101,'real damage updates durable HP');
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));tickGhosts(restored,.05);
 ok(restored.ghosts.filter(x=>x.crownSkeleton&&x.hp>0).length===1&&restored.ghosts.find(x=>x.crownSkeleton).life===Infinity&&restored.ghosts.find(x=>x.crownSkeleton).hp===101,'checkpoint restores one wounded indefinitely living skeleton');
 const c=document.createElement('canvas');c.width=960;c.height=700;
 const r=new Renderer(c,assets);
 const sheet=document.createElement('canvas');sheet.width=8*96;sheet.height=4*112;const out=sheet.getContext('2d');out.imageSmoothingEnabled=false;
 const samples=[];
 for(let d=0;d<8;d++){
  const fx=Math.sin(d*Math.PI/4),fy=Math.cos(d*Math.PI/4);
  for(const [i,actor] of [boss,p,pet,{...p,equipment:{...p.equipment,head:null}}].entries()){
   const s=document.createElement('canvas');s.width=96;s.height=112;const ctx=s.getContext('2d');ctx.imageSmoothingEnabled=false;
   r.animator.draw(ctx,{...actor,x:48,y:95,faceX:fx,faceY:fy,moving:false,animationAction:'idle',attack:0},0,i===0?76:50);
   const pix=ctx.getImageData(0,0,96,112).data;let red=0,black=0,nonempty=0;
   for(let j=0;j<pix.length;j+=4){if(!pix[j+3])continue;nonempty++;if((Math.abs(pix[j]-246)<28&&Math.abs(pix[j+1]-66)<22&&Math.abs(pix[j+2]-86)<22)||(Math.abs(pix[j]-191)<12&&Math.abs(pix[j+1]-41)<12&&Math.abs(pix[j+2]-68)<12))red++;if(Math.abs(pix[j]-48)<8&&Math.abs(pix[j+1]-44)<8&&Math.abs(pix[j+2]-55)<8)black++;}
   ok(nonempty>0,'native rendered actor '+i+' direction '+d);
   if(d<3||d>5){
    if(i===0||i===1||i===2){if(red>0)checks.push('native curse red eye pixels '+i+' direction '+d);else if(i===0&&d===6){
      // The raised shield occludes this profile's socket in actual idle pose.
      // Verify the same rig without the occluding shield (not gameplay equipment).
      const eyeCanvas=document.createElement('canvas');eyeCanvas.width=96;eyeCanvas.height=112;const eyeCtx=eyeCanvas.getContext('2d');eyeCtx.imageSmoothingEnabled=false;
      r.animator.draw(eyeCtx,{...actor,equipment:{...actor.equipment,hand2:null},x:48,y:95,faceX:fx,faceY:fy,moving:false,animationAction:'idle',attack:0},0,76);
      const eyePix=eyeCtx.getImageData(0,0,96,112).data;let found=false;for(let k=0;k<eyePix.length;k+=4)if(eyePix[k+3]&&Math.abs(eyePix[k]-246)<28&&Math.abs(eyePix[k+1]-66)<22&&Math.abs(eyePix[k+2]-86)<22)found=true;
      if(found)checks.push('boss mirrored profile red socket visible when shield not occluding');else pixelFailures.push('boss mirrored profile red missing without shield');
    }else pixelFailures.push('red missing '+i+' direction '+d);}
    else ok(red===0,'unequipped hero eyes return to normal '+d);
   }
   if(i===0){if(black>0)checks.push('native black crown pixels '+d);else pixelFailures.push('black missing '+d);}
   out.drawImage(s,d*96,i*112);samples.push({d,i,red,black,nonempty});
  }
 }
 pet.invuln=0;g.hurt(pet,200,{kind:'skeleton'});ok(pet.hp===0&&!p.npcQuests.hornedKingSkeleton,'real death clears permanent record');
 ok(unequip(p,'head'),'normal unequip flow');
 return {checks,pixelFailures,samples,image:sheet.toDataURL('image/png')};
}

