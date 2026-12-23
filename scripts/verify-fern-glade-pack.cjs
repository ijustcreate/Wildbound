const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source';
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const q=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:210000});console.log(q.stdout||'',q.stderr||'',q.error||'');process.exit(q.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-fern-pack-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),200000);try{
 await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');const {images,...data}=await win.webContents.executeJavaScript('('+verify.toString()+')()');
 const dir=path.join(root,'test-output','fern-glade-pack',label);fs.mkdirSync(dir,{recursive:true});for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {stopRailwayStream}=await import('./src/railway-stream.mjs'),{wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs');
 const {fernGladeActors,fernGladePackReady}=await import('./src/fern-glade-pack.mjs'),{firstHunt}=await import('./src/final-expedition.mjs');
 const {beginBoardEncounter,tickBoardEncounters}=await import('./src/wild-board-encounters.mjs'),{wolfPack}=await import('./src/wolf-pack.mjs');
 const {damageEnemy}=await import('./src/enemy-damage.mjs'),{saveSession,restoreSession}=await import('./src/session.mjs'),{wildLandsSurfaceAt}=await import('./src/wild-lands-world.mjs');
 const {nearestTrainTrack}=await import('./src/train-track.mjs');
 const {directionVector}=await import('./src/player-motion.mjs');
 const images={},checks=[],sizes=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const assets=wildboundPolishTest.assets;
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','Rowan'),q=g.addPlayer('pad:0','Rook');g.persist=g.onSound=()=>{};g.spriteLibrary=assets.library;
 ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'actual opening board world');
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);
 const b=wildHomesteadBoardTable(t.design);Object.assign(p,{x:b.x+32,y:b.y+56,invuln:999});Object.assign(q,{x:b.x+106,y:b.y+56,invuln:999});g.eventDuration=1;
 const step=(n,input={})=>{for(let i=0;i<n;i++)g.update(.05,input)};
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=700;document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const shot=(name,x,y)=>{r.trainScene=null;r.cameraOverride={x,y,zoom:1.05};r.draw(g,.016,{sealCapture:true});images[name]=canvas.toDataURL('image/png')};
 ok(!g.enemies.some(e=>e.fernGladeEvent),'no special wolves before event');
 step(1,{keyboard:{interact:true}});step(1);step(1,{'pad:0':{interact:true}});
 const seed=[(2-.5)/6,(3-.5)/6,.2,.15,.1,.16,.1,.1];g.random=()=>seed.shift()??.1;
 step(1,{keyboard:{interact:true}});step(1);
 step(51);ok(t.homesteadBoard.portal.card.id===firstHunt.id&&t.homesteadBoard.portal.name==='Fern Glade','real 2+3 travel roll draws Fern Glade hunt');
 ok(!g.enemies.some(e=>e.fernGladeEvent),'revealing portal does not prematurely summon pack');
 step(66);const board=t.homesteadBoard,quest=board.quests.find(q=>q.card.id===firstHunt.id),pack=fernGladeActors(g,quest);
 ok(t.finalGame.opened&&fernGladePackReady(quest)&&pack.length===4,'real travel arrival opens shared mist and summons four wolves');
 const alpha=pack.find(a=>a.fernGladeAlpha),ordinary=pack.filter(a=>!a.fernGladeAlpha);
 ok(ordinary.length===3&&alpha.maxHp>ordinary[0].maxHp*2&&alpha.damage>ordinary[0].damage&&alpha.name==='Fern Glade Alpha','three ordinary wolves plus stronger named alpha');
 ok(wolfPack(g,ordinary[0]).alpha===alpha,'native wolf pack identifies event alpha');
 for(const slot of quest.fernPack.slots)ok(dist(slot,quest)>=125&&dist(slot,quest)<=430&&wildLandsSurfaceAt(t.design,slot.x,slot.y)==='grass'&&[t.route,...(t.otherRoutes||[])].filter(Boolean).every(route=>nearestTrainTrack(route,slot.x,slot.y).distance>=(t.design.gauge||24)*.5+34),'actual safe dry spawn slot off tracks '+slot.index);
 for(let i=0;i<4;i++)for(let j=0;j<i;j++)ok(dist(quest.fernPack.slots[i],quest.fernPack.slots[j])>=62,'distinct slots '+i+'/'+j);
 shot('fern-glade-arrival',quest.x,quest.y);
 step(20);shot('fern-glade-approaching',quest.x,quest.y);
 const sheet=document.createElement('canvas');sheet.width=8*120;sheet.height=3*120;const pen=sheet.getContext('2d');
 const natural={...ordinary[0],alpha:true,wildAlphaWolf:true,fernGladeAlpha:false};
 for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d);let pixels=[];
  for(const [row,e] of [ordinary[0],natural,alpha].entries()){
   const cell=document.createElement('canvas');cell.width=cell.height=120;const c=cell.getContext('2d');c.imageSmoothingEnabled=false;
   r.animator.draw(c,{...e,x:60,y:90,faceX,faceY,state:'idle',moving:false,animationAction:'idle',attack:0},0,58);
   const data=c.getImageData(0,0,120,120).data;let count=0,touch=false;
   for(let y=0;y<120;y++)for(let x=0;x<120;x++)if(data[(y*120+x)*4+3]){count++;if(!x||!y||x===119||y===119)touch=true;}
   ok(count>50&&!touch,'native uncut wolf '+row+' direction '+d);pixels.push(count);pen.drawImage(cell,d*120,row*120);
  }
  ok(pixels[2]>pixels[0]*1.4&&pixels[2]>pixels[1],'event alpha visibly larger than normal and ordinary wild alpha '+d);sizes.push({d,pixels});
 }
 images['wolf-eight-directions']=sheet.toDataURL('image/png');
 Object.assign(q,{x:b.x+b.w/2,y:b.y+b.h+24,invuln:999});step(1,{'pad:0':{portal:true}});step(17);
 ok(quest.travelers.includes(q.id)&&fernGladeActors(g,quest).length===4,'second actual player follows same pack, no duplicate');
 ok(beginBoardEncounter(g,board,firstHunt,quest,p.id,quest.home)===quest&&fernGladeActors(g,quest).length===4,'re-entry shares existing quest');
 damageEnemy(ordinary[0],9999,'physical',{g,p});damageEnemy(alpha,5,'physical',{g,p});step(2);
 const hp=alpha.hp,ids=fernGladeActors(g,quest).map(a=>a.id).sort();ok(ids.length===3,'real combat damage defeats one member and wounds alpha');
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));restored.persist=restored.onSound=()=>{};restored.trainTest.streamDisabled=true;stopRailwayStream(restored.trainTest);
 const rb=restored.trainTest.homesteadBoard,rq=rb.quests.find(q=>q.card.id===firstHunt.id);for(let i=0;i<2;i++)restored.update(.05,{});
 ok(JSON.stringify(fernGladeActors(restored,rq).map(a=>a.id).sort())===JSON.stringify(ids)&&fernGladeActors(restored,rq).find(a=>a.fernGladeAlpha).hp===hp,'checkpoint restored only living members and wounded HP');
 const wild={...ordinary[0],id:restored.nextId++,hp:90,maxHp:90,group:rq.group,fernGladeEvent:null,fromWildboundBoard:false};restored.enemies.push(wild);
 damageEnemy(wild,9999,'physical',{g:restored,p:restored.players[0]});tickBoardEncounters(restored,rb,.05,{});ok(!rq.done,'untagged wolf kill cannot finish pack');
 for(const e of fernGladeActors(restored,rq))damageEnemy(e,9999,'physical',{g:restored,p:restored.players[0]});
 tickBoardEncounters(restored,rb,.05,{});ok(rq.done&&fernGladeActors(restored,rq).length===0,'only defeating event wolves completes hunt');
 const open=new Game(()=>.2,{deferWorld:true}),explorer=open.addPlayer('keyboard');open.persist=open.onSound=()=>{};open.spriteLibrary=assets.library;
 ok(enterWildLands(open,{persistent:true}).ok,'ordinary Wilds mode');
 Object.assign(explorer,{x:6500,y:3650,invuln:999});open.trainTest.preparing=false;open.trainTest.streamDisabled=true;stopRailwayStream(open.trainTest);
 for(let i=0;i<10;i++)open.update(.05,{});
 ok(!open.enemies.some(e=>e.fernGladeAlpha||e.fernGladeEvent),'ordinary Fern Glade exploration never spawns event wolves');
 return {checks,sizes,images,alpha:{hp:alpha.maxHp,damage:alpha.damage},normal:{hp:ordinary[0].maxHp,damage:ordinary[0].damage}};
}