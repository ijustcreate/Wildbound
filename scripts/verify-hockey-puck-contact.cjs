const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source';
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const q=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:240000});console.log(q.stdout||'',q.stderr||'',q.error||'');process.exit(q.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-puck-qa-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),230000);try{
 await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');const {images,...data}=await win.webContents.executeJavaScript('('+verify.toString()+')()');
 const dir=path.join(root,'test-output','hockey-puck-contact',label);fs.mkdirSync(dir,{recursive:true});for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeIceAt,hitNativeWildIce}=await import('./src/wild-native-biomes.mjs'),{trainInteraction,trainWorldBlocked}=await import('./src/train-test.mjs'),{give}=await import('./src/items.mjs');
 const {HOCKEY_CENTER,HOCKEY_BOUNDS,HOCKEY_COACH,HOCKEY_GOALS,hockeyState,hockeyDrawables,hockeyNetBlocked,tickHockeyRink,drawHockeyPuck}=await import('./src/hockey-rink.mjs');
 const {LobbyFireplaceBall}=await import('./src/lobby-fireplace-ball.mjs'),{drawLobbyPlayBall}=await import('./src/lobby-prop-art.mjs'),{mountainHeight}=await import('./src/wild-mountain-layout.mjs'),{CUES}=await import('./src/sound-bank.mjs');
 const images={},checks=[],metrics=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Puck QA');g.start();g.persist=()=>{};g.spriteLibrary=assets.library;const cues=[];g.onSound=(cue,at)=>cues.push({cue,x:at?.x,y:at?.y});
 ok(enterWildLands(g,{persistent:true}).ok,'actual Wilds entry');const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=700;document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 function put(x,y,fx=1,fy=0){const lift=mountainHeight(t.design,x,y);Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:lift,trainVisualLift:lift,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,consumeInput:false,stun:0,faceX:fx,faceY:fy,invuln:999});}
 function frame(n,input={}){for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}}
 function puckStep(n){for(let i=0;i<n;i++){t.time+=.025;tickHockeyRink(g,.025);}}
 function shot(name,x,y,zoom=2.3){r.trainScene=null;r.cameraOverride={x,y,zoom};r.draw(g,.016,{sealCapture:true});images[name]=canvas.toDataURL('image/png');}
 give(p.inventory,'puck_summoner',1);give(p.inventory,'hockey_puck',1);
 const charm=p.inventory.findIndex(i=>i?.type==='puck_summoner'),item=p.inventory.findIndex(i=>i?.type==='hockey_puck');
 function clickUse(index){
  p.ui={panel:'pack',index,ownerDevice:p.device};wildboundPolishTest.heroUI.draw(g,r);
  const button=[...document.querySelectorAll('[aria-label]')].find(b=>b.tagName==='BUTTON'&&b.getAttribute('aria-label').startsWith(index===charm?'Summon puck':'Place puck'));
  ok(button&&!button.disabled,'native inventory "+Use+" button enabled for item '+index);button.click();
 }
 put(HOCKEY_COACH.x,HOCKEY_COACH.y);ok(trainInteraction(g,p)&&p.ui?.hockeyCoach,'actual Coach dialogue');g.inventoryAction(p,'use');
 const s=hockeyState(g),until=s.rink.until;ok(s.puck&&s.rink&&s.puck.x===HOCKEY_CENTER.x,'coach spawns centre puck');
 let outside;
 for(let y=2050;y<3400&&!outside;y+=24)for(let x=7700;x<10100;x+=24){
  if(x>HOCKEY_BOUNDS.left-100&&x<HOCKEY_BOUNDS.right+100&&y>HOCKEY_BOUNDS.top-100&&y<HOCKEY_BOUNDS.bottom+100)continue;
  if(nativeIceAt(t,x,y)&&nativeIceAt(t,x+34,y)&&!g.blocked(x,y,12)&&!g.blocked(x+34,y,10)){outside={x,y};break;}
 }
 ok(outside,'found genuine intact off-rink ice');
 put(outside.x,outside.y);frame(1);clickUse(charm);
 ok(!p.ui&&s.puck&&dist(p,s.puck)<92&&dist(s.puck,HOCKEY_CENTER)>100&&s.rink.until===until&&s.puck.rinkOwned===false,'actual UI charm summons visible puck near player while rink active');
 ok(hockeyDrawables(g,()=>true).filter(o=>o.hockeyPuck).length===1&&p.inventory[charm].type==='puck_summoner','charm retained and exactly one puck');shot('01-off-rink-charm',p.x,p.y);
 const prior=s.puck;put(6500,3650);clickUse(charm);ok(p.ui?.notice?.includes('No clear solid ice')&&s.puck===prior,'genuine dry area clear feedback without losing existing puck');
 p.ui=null;put(HOCKEY_CENTER.x-90,HOCKEY_CENTER.y-70);clickUse(item);
 ok(!p.ui&&s.puck!==prior&&dist(p,s.puck)<92&&s.puck.rinkOwned&&s.rink.until===until,'actual UI puck item repositions locally within active rink without restarting it');
 shot('02-rink-item',p.x,p.y);
 p.equipment.hand1='hockey_stick_wood';p.equipment.hand2='occupied';p.equipment.feet='hockey_skates_pink';
 const setPuck=(x,y,vx=0,vy=0)=>Object.assign(s.puck,{x,y,vx,vy,trail:[],trailSample:-Infinity,lastTouch:null,strikeAt:-Infinity});
 for(let d=0;d<8;d++){
  const a=d*Math.PI/4,fx=Math.cos(a),fy=Math.sin(a);
  put(HOCKEY_CENTER.x-fx*32,HOCKEY_CENTER.y-fy*32,fx,fy);setPuck(HOCKEY_CENTER.x,HOCKEY_CENTER.y);p.attack=0;p.comboId=null;p.comboUntil=0;
  const at={x:s.puck.x,y:s.puck.y};ok(g.attack(p,0),'actual hockey stick attack '+d);
  let speed=Math.hypot(s.puck.vx,s.puck.vy),dot=(s.puck.vx*fx+s.puck.vy*fy)/speed;
  ok(speed>=155&&speed<=175&&dot>.995,'centered hit follows facing '+d+' '+JSON.stringify({speed,dot}));ok(dist(at,s.puck)===0,'velocity-based strike, no teleport '+d);
  puckStep(5);ok(dist(at,s.puck)>8&&s.puck.trail.length>0&&s.puck.trail.length<=7,'physical momentum and bounded trail '+d);
  // Offset contact on alternating sides, like the lobby ball's contact offset.
  put(HOCKEY_CENTER.x-fx*32+fy*12,HOCKEY_CENTER.y-fy*32-fx*12,fx,fy);setPuck(HOCKEY_CENTER.x,HOCKEY_CENTER.y);
  p.attack=0;p.comboId=null;p.comboUntil=0;ok(g.attack(p,0),'actual off-axis attack '+d);
  speed=Math.hypot(s.puck.vx,s.puck.vy);dot=(s.puck.vx*fx+s.puck.vy*fy)/speed;ok(dot>.95,'off-centre hit respects intended facing '+d);metrics.push({d,speed,dot});
 }
 put(HOCKEY_CENTER.x-32,HOCKEY_CENTER.y);setPuck(HOCKEY_CENTER.x,HOCKEY_CENTER.y);p.attack=0;p.comboId=null;p.comboUntil=0;g.attack(p,0);
 const ball=new LobbyFireplaceBall();Object.assign(ball,{x:100,y:100,fireplaceGoal:false});ball.onPracticeHit(10,{id:1,x:68,y:100,faceX:1,faceY:0});
 const init=s.puck.vx,ballInit=ball.vx;puckStep(8);ball.step(.2,()=>false);
 ok(s.puck.vx>0&&s.puck.vx<init&&ball.vx>0&&ball.vx<ballInit&&s.puck.x>HOCKEY_CENTER.x&&ball.x>100,'puck and lobby ball both carry momentum then damp progressively');shot('03-puck-sliding',s.puck.x,s.puck.y,3);
 const sheet=document.createElement('canvas');sheet.width=360;sheet.height=120;const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#c7dfe8';c.fillRect(0,0,360,120);c.save();c.translate(80,65);c.scale(5,5);drawHockeyPuck(c,{x:0,y:0,trail:[],now:0});c.restore();c.save();c.translate(270,65);c.scale(5,5);drawLobbyPlayBall(c,{x:0,y:0,roll:0,goalTime:0});c.restore();images['04-puck-ball-perspective']=sheet.toDataURL('image/png');
 for(const goal of HOCKEY_GOALS){
  const back=goal.x+goal.side*goal.depth;
  put(back+goal.side*36,goal.y,-goal.side,0);p.slideX=-goal.side*190;frame(42,{x:-goal.side});
  ok((p.x-back)*goal.side>5,'actual hockey-skated approach stops at net back '+goal.side+' '+p.x);shot('05-net-back-'+goal.side,goal.x,goal.y);
  ok(hockeyNetBlocked(g,back-goal.side*18,goal.y,8,0,{x:back+goal.side*18,y:goal.y}),'swept rear collision cannot tunnel '+goal.side);
  put(HOCKEY_CENTER.x,HOCKEY_CENTER.y-80);const score=s.rink.goals.slice(),soundCount=cues.filter(q=>q.cue==='hockeyGoal').length;setPuck(back+18*goal.side,goal.y,-goal.side*160,0);puckStep(17);
  ok(s.puck&&s.puck.vx*goal.side>0&&s.rink.goals.every((v,i)=>v===score[i]),'puck rebounds from back without scoring '+goal.side);
  ok(cues.filter(q=>q.cue==='hockeyGoal').length===soundCount,'no goal cue on back contact '+goal.side);
  setPuck(goal.x-20*goal.side,goal.y,goal.side*165,0);shot('06-net-before-'+goal.side,goal.x,goal.y,3);puckStep(6);
  const net=s.rink.nets.find(n=>n.side===goal.side);ok(!s.puck&&net.scoredAt!=null&&s.rink.goals[goal.side>0?0:1]===score[goal.side>0?0:1]+1,'front goal scored once '+goal.side);
  ok(cues.filter(q=>q.cue==='hockeyGoal').length===soundCount+1,'one native scoring cue '+goal.side);shot('07-net-goal-effect-'+goal.side,goal.x,goal.y,3);
  puckStep(55);ok(s.puck&&t.time-net.scoredAt>1.2,'puck respawns, localized glow expires '+goal.side);shot('08-net-effect-expired-'+goal.side,goal.x,goal.y,3);
 }
 const cue=CUES.hockeyGoal,bytes=await (await fetch(cue.files[0])).arrayBuffer(),offline=new OfflineAudioContext(1,44100,22050),clip=await offline.decodeAudioData(bytes);ok(clip.duration>0&&clip.getChannelData(0).some(v=>Math.abs(v)>.03),'real named goal SFX decodes non-silent waveform');
 const goal=HOCKEY_GOALS[1];for(let i=0;i<10;i++)hitNativeWildIce(t,goal.x,goal.y+goal.halfMouth);puckStep(1);
 ok(!hockeyNetBlocked(g,goal.x+goal.depth,goal.y,8,0,{x:goal.x+goal.depth+24,y:goal.y}),'sunken net stops blocking immediately');
 put(outside.x,outside.y);clickUse(charm);const off=s.puck;t.time=s.rink.until;puckStep(1);
 ok(!s.rink&&s.puck===off&&s.puck.rinkOwned===false,'standalone off-rink puck survives rink expiry');
 return {checks,images,metrics,outside,cues:cues.filter(q=>q.cue==='hockeyGoal')};
}