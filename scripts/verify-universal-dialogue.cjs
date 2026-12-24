const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','universal-dialogue-'+Date.now()),base=process.env.WILDBOUND_VERIFY_APP||root;fs.mkdirSync(out,{recursive:true});
app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(out,'audit-profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:850,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),report=[];
 try{
 await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
 await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready; window.requestAnimationFrame=()=>0;const {HeroUI}=await import('./src/hero-ui.mjs');
 const {Game,EVENTS}=await import('./src/core.mjs'),{Animator}=await import('./src/animation.mjs'),{npcDialogueView,openNpcDialogue,npcDialogueAction}=await import('./src/npc-quests.mjs'),{npcDialoguePanel,drawNpcDialoguePortraits}=await import('./src/npc-dialogue-ui.mjs'),{give}=await import('./src/items.mjs');
 const g=new Game(()=>.31,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');g.persist=()=>{};g.environment='forest';g.start();g.openingBoard=false;
 const animator=new Animator(),host=document.createElement('div');host.id='hero-overlays';
 document.body.replaceChildren(host);document.body.style.background='#1a2825';host.style.cssText='position:fixed;inset:0;background:radial-gradient(ellipse at 50% 30%,#314339,#14241f);';
 const button=(_,id,fn)=>{const b=document.createElement('button');b.onclick=fn;b.dataset.action=id;return b};
 const baseUI=(extra)=>({shop:'npc-dialogue',ownerDevice:p.device,index:0,node:'greeting',...extra});
 const hero=new HeroUI(host);
 const render=(name,extra)=>{if(extra)p.ui=baseUI(extra);const view=npcDialogueView(g,p);if(!view)throw Error('view absent');const panel=document.createElement('section');panel.className='hero-panel npc-dialogue-session npc-dialogue-compact';const header=document.createElement('header'),close=button('','close',()=>{});panel.append(header,close);host.replaceChildren(panel);npcDialoguePanel(panel,g,p,button);drawNpcDialoguePortraits(panel,g,p,animator);window.audit.panel=panel;
 const assert=(v,m)=>{if(!v)throw Error(name+': '+m)};
 const bounds={width:innerWidth,height:innerHeight},layout=new Map([[p.id,{x:8,y:8,width:Math.min(520,innerWidth-16),height:innerHeight-16,side:'left'}]]);
 const box=hero.panelBox(panel,p,g,bounds,layout);hero.applyPanelBox(panel,p,g,box,false,false);
 const actual=[...panel.querySelectorAll('.npc-dialogue-choice')];assert(panel.classList.contains('universal-dialogue-panel'),'not shared shell');
 assert(actual.length===(view.choices||[]).length,'choice count changed');
 assert(actual.every((b,i)=>b.textContent.includes(view.choices[i].label)&&b.disabled===!!view.choices[i].disabled),'choice label or disabled state changed');
 const r=panel.getBoundingClientRect(),body=panel.querySelector('.ud-content'),speaker=panel.querySelector('.ud-speaker'),copy=panel.querySelector('.ud-copy');
 assert(copy.scrollHeight<=copy.clientHeight+2||view.text?.length>220,'ordinary speaker line clipped: '+copy.scrollHeight+'/'+copy.clientHeight);
 assert(r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,'panel escaped viewport');
 assert(body.clientHeight>0&&body.scrollWidth<=body.clientWidth+2,'body collapsed/overflow');
 for(const b of actual){b.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});const br=b.getBoundingClientRect(),cr=body.getBoundingClientRect();assert(br.bottom<=cr.bottom+3&&br.top>=cr.top-3,'unreachable: '+b.textContent);}
 body.scrollTop=0;
 const portrait=panel.querySelector('.ud-portrait');
 if(portrait&&panel.classList.contains('ud-narrow')){assert(actual.every(b=>b.getBoundingClientRect().height>=44),'tiny touch targets');if(actual.length)assert(actual[0].getBoundingClientRect().left<portrait.getBoundingClientRect().right,'choices not full-width');}
 return {name,title:view.title||view.npc?.name||'',text:view.text,choices:view.choices,quest:view.quest,box:r.toJSON(),phone:panel.classList.contains('ud-narrow'),visible:actual.length};
 };
 window.audit={g,p,render,baseUI,openNpcDialogue,npcDialogueAction,give,EVENTS};
 })()`);
 const fixtures=[
 ["keeper-greeting",`(()=>{const {g,p,EVENTS,openNpcDialogue,render}=audit;g.spawnEvent(EVENTS.findIndex(e=>e.type==='friendly_npc'));const n=g.questNpcs.find(n=>n.npcId!=='alan');if(!n)throw Error('no keeper');Object.assign(p,{x:n.x,y:n.y+24});openNpcDialogue(g,p);return render('Keeper greeting')})()`],
 ["keeper-branches",`(()=>{audit.p.ui.node='quests';return audit.render('Keeper job branches')})()`],
 ["keeper-offer",`(()=>{audit.p.ui.node='offer';audit.p.ui.offerBranch=0;return audit.render('Keeper quest offer')})()`],
 ["keeper-active",`(()=>{const {g,p,npcDialogueAction,render}=audit;npcDialogueAction(g,p,'accept');return render('Keeper quest progress')})()`],
 ["marlow",`audit.render('Marlow Wick',{whale:true,npcId:'whale-resident'})`],
 ["whale-stove",`audit.render('Whale stove',{whale:true,hearth:true,npcId:'whale-resident'})`],
 ["floo-invite",`audit.render('Floo invitation',{flooInvite:{travelerName:'Explorer 2',destinationName:'The Three Broomsticks'},npcId:'floo-invite'})`],
 ["twilight",`audit.render('Twilight reply',{twilightMumble:{name:'A familiar voice',sprite:'player',kind:'player',hp:1,faceY:1,appearance:audit.p.appearance,equipment:{}}})`],
 ["tumnus",`(async()=>{const {WARDROBE_TUMNUS}=await import('./src/wardrobe-wilds-site.mjs');audit.g.trainTest={design:{wildLands:true},time:100};Object.assign(audit.p,{x:WARDROBE_TUMNUS.x,y:WARDROBE_TUMNUS.y+15,room:null,swimming:false});return audit.render('Mr Tumnus',{wardrobeTumnus:true,npcId:'wardrobe-tumnus'})})()`],
 ["griphook",`(()=>{audit.g.trainTest={design:{activeRoom:'diagon'}};return audit.render('Griphook',{gringotts:{name:'Griphook',title:'Banker',sprite:'alley_goblin',kind:'alley_goblin',goblinRole:'banker',faceY:1,hp:1},npcId:'griphook'})})()`],
 ["rescue",`(()=>{audit.g.trainTest=null;const g=audit.g;g.questNpcs.push({npcId:'rescue:audit',name:'Lost Explorer',sprite:'player',kind:'player',appearance:audit.p.appearance,equipment:{},hp:1,faceY:1});return audit.render('Lost explorer',{npcId:'rescue:audit'})})()`],
 ["hockey",`(async()=>{const {HOCKEY_COACH}=await import('./src/hockey-rink.mjs');audit.g.trainTest={design:{wildLands:true},time:100};Object.assign(audit.p,{x:HOCKEY_COACH.x,y:HOCKEY_COACH.y+20,room:null,swimming:false});return audit.render('Coach Finn',{hockeyCoach:true,npcId:HOCKEY_COACH.id})})()`],
 ["lucy",`(async()=>{const {WARDROBE_LUCY_ROOM,wardrobeLucyLocation}=await import('./src/wardrobe-lucy.mjs');audit.g.trainTest={design:{activeRoom:WARDROBE_LUCY_ROOM},wardrobeRoom:{lucyRevealed:true},time:100};Object.assign(audit.p,wardrobeLucyLocation(audit.g),{room:null,swimming:false});audit.p.y+=20;return audit.render('Lucy',{wardrobeLucy:true,npcId:'wardrobe-lucy'})})()`],
 ["alien",`(async()=>{const {ALIEN_CAVE_ROOM,ALIEN_CAVE_ALIEN}=await import('./src/frozen-alien-cave.mjs');audit.g.trainTest={design:{activeRoom:ALIEN_CAVE_ROOM},alienCave:{thawed:true,thaw:1},time:100};Object.assign(audit.p,ALIEN_CAVE_ALIEN,{room:null,swimming:false});audit.p.y+=20;return audit.render('Little visitor',{alienCaveVisitor:true,npcId:'frozen-alien'})})()`],
 ["museum",`audit.render('Museum exhibit',{museumExhibit:0,npcId:'museum-exhibit'})`],
 ["crystal",`audit.render('Crystal reading',{hogwartsCrystal:true,npcId:'crystal'})`],
 ["alan",`audit.render('Alan',{npcId:'alan',node:'story'})`]
 ];
 for(const [id,expr] of fixtures){
  try{const r=await w.webContents.executeJavaScript(expr);await wait(160);fs.writeFileSync(path.join(out,'desktop-'+id+'.png'),(await w.webContents.capturePage()).toPNG());report.push({id,...r})}
  catch(e){report.push({id,error:String(e),console:errors.slice(-2)})}
 }
 w.setContentSize(390,700);await wait(180);
 const mobileFixtures=['keeper-offer','tumnus','hockey','lucy','alien','floo-invite','twilight','griphook','whale-stove'];
 for(const [id,expr] of fixtures.filter(([id])=>mobileFixtures.includes(id))){
  try{let r;
  // Keeper offer needs its original state restored explicitly because previous fixtures use a different node.
  if(id==='keeper-offer')r=await w.webContents.executeJavaScript("(()=>{audit.g.trainTest=null;audit.p.ui=audit.baseUI({npcId:'rowan',node:'quests'});return audit.render('Keeper active quest phone')})()");
  else r=await w.webContents.executeJavaScript(expr);
  if(!r.phone)throw Error('not portrait layout');await wait(160);fs.writeFileSync(path.join(out,'phone-'+id+'.png'),(await w.webContents.capturePage()).toPNG());report.push({id:'phone-'+id,...r})
  }catch(e){report.push({id:'phone-'+id,error:String(e),console:errors.slice(-2)})}
 }
 const mouse=await w.webContents.executeJavaScript(`(async()=>{const {drawWizardMouse}=await import('./src/wizard-mouse-motion.mjs');const canvas=document.createElement('canvas');canvas.width=40;canvas.height=40;const c=canvas.getContext('2d');c.translate(22,33);drawWizardMouse(c,{faceX:1,faceY:1,animationAction:'talk',playerFrame:5,hp:1,equipment:{head:'witch_hat_slate'}},0);return canvas.toDataURL()})()`);fs.writeFileSync(path.join(out,'portrait-ashwick.png'),Buffer.from(mouse.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({report,errors},null,2));console.log(JSON.stringify({out,checks:report.length,failures:report.filter(r=>r.error),errors}));app.exit(report.some(r=>r.error)||errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'capture-error.txt'),String(e.stack));app.exit(1)}
});
