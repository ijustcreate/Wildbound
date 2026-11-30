const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,readFileSync,writeFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..'),base=path.resolve(root,process.env.WILDBOUND_VERIFY_APP||'.');
const output=path.resolve(root,process.env.WILDBOUND_CAROL_OUTPUT||'test-output/diagon-carol');
const scope=process.env.WILDBOUND_DIALOGUE_SCOPE||'all';
const runtimeFiles=['src/mystery-inc.mjs','src/diagon-carol.mjs','src/diagon-resident-schedules.mjs',
 'src/diagon-residents.mjs','src/diagon-visitor-render.mjs','src/npc-dialogue-ui.mjs','src/player-motion.mjs',
 'src/diagon-carol-muppet-art.mjs','src/diagon-carol-spirit-art.mjs','src/diagon-carol-comedy.mjs'];
const fingerprint=()=>Object.fromEntries(runtimeFiles.map(file=>[file,createHash('sha256').update(readFileSync(path.join(base,file))).digest('hex')]));
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-diagon-carol-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1220,height:820,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  const runtimeHashes=fingerprint(),version=JSON.parse(readFileSync(path.join(base,'package.json'),'utf8')).version;
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const {images,checks,actors,cameras,social,failure}=await win.webContents.executeJavaScript(`(${verify})(${JSON.stringify(scope)})`);
  for(const [name,data]of Object.entries(images))writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
  const coherent=JSON.stringify(runtimeHashes)===JSON.stringify(fingerprint());
  const report={base,version,title:await win.webContents.getTitle(),muted:win.webContents.isAudioMuted(),runtimeHashes,errors,checks,actors,cameras,social,
   failure:failure||(!coherent?'Runtime modules changed during capture.':undefined)};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  app.exit(report.failure||errors.length?1:0);
 }catch(error){console.error(error.stack);app.exit(1);}
});

async function verify(scope){
 const images={},checks=[],actors=[],cameras={};
 try{
  await wildboundBoot.ready;
  const nextFrame=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=()=>0;
  await new Promise(resolve=>nextFrame(resolve));
  const {Game}=await import('./src/core.mjs');
  const {Renderer}=await import('./src/render.mjs');
  const {HeroUI}=await import('./src/hero-ui.mjs');
  const {enterWildLands}=await import('./src/wild-lands.mjs');
  const {ALLEY,alleyGate,alleyBlocked,alleyPrompt,tickAlley}=await import('./src/diagon-alley.mjs');
  const {alleyResidentsFor}=await import('./src/diagon-residents.mjs');
  const {trainPrompt}=await import('./src/train-test.mjs');
  const {npcDialogueView,npcDialogueAction}=await import('./src/npc-quests.mjs');
  const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label);};
  const game=new Game(()=>.483,{deferWorld:true});
  const player=game.addPlayer('keyboard','Carol visitor');
  game.persist=()=>{};game.openingBoard=false;
  const tools=wildboundPolishTest;
  game.spriteLibrary=tools.assets.library;
  check(enterWildLands(game,{persistent:true}).ok&&/^Wildbound\b/.test(document.title),'Opened the native Wild Lands title.');
  const t=game.trainTest;
  t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
  tools.game=game;tools.show('play');game.sky.elapsed=120;
  const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);
  tools.renderer=renderer;renderer.cameraZoomFloor=.25;
  const uiRoot=document.createElement('div');document.body.append(uiRoot);
  const ui=new HeroUI(uiRoot);
  const place=(x,y)=>Object.assign(player,{x,y,faceX:0,faceY:-1,swimming:false,jumpHeight:0,jumpVelocity:0,ui:null});
  const step=(input={})=>game.update(.05,{keyboard:input});
  const shot=(name,x,y,zoom)=>{
   renderer.camera={x,y,zoom};renderer.cameraOverride={x,y,zoom};renderer.trainScene=null;
   if(game.portalTransition)game.portalTransition.at=performance.now()-1000;
   renderer.draw(game,.032,{sealCapture:true});
   images[name]=renderer.canvas.toDataURL().split(',')[1];
   cameras[name]={x,y,zoom};
  };
  const pulse=key=>{step();step({[key]:true});};
  if(scope!=='carol'){
   const {mysteryVisitors}=await import('./src/mystery-inc.mjs');
   const {ownsScooby}=await import('./src/scooby-pet.mjs');
   const {give}=await import('./src/items.mjs');
   const gang=mysteryVisitors(game);
   check(gang.length===5,'All five Mystery Inc. explorers are present at the cave mouth.');
   shot('mystery-inc-cave',gang[1].x,gang[3].y-36,1.33);
   for(const person of gang){
    place(person.x,person.y);
    check(trainPrompt(game,player).includes(person.name.toUpperCase()),'The normal approach identifies '+person.name+'.');
    pulse('interact');
    const opening=npcDialogueView(game,player);
    check(opening.npc?.id===person.id&&opening.text===person.greeting,person.name+' opens with the character’s actual greeting.');
    npcDialogueAction(game,player,'clue');
    const clue=npcDialogueView(game,player);
    check(clue.text===person.clue,person.name+' has a distinct, accessible clue branch.');
    if(person.dog){
     check(/Rirate.*Raggy/.test(opening.text)&&/Right below deck.*rait/.test(clue.text),'Scooby’s opening and clue use readable R sounds.');
     player.x+=160;
     const fallback=npcDialogueView(game,player);
     check(/Rook.*raiting/.test(fallback.text),'Scooby’s unavailable branch speaks in the same voice.');
     place(person.x,person.y);give(player.inventory,'scooby_snack');pulse('interact');
     npcDialogueAction(game,player,'give-scooby-snack');
     const accepted=npcDialogueView(game,player);
     check(ownsScooby(player)&&/Ranks.*Rokay.*whistle/.test(accepted.text),'The native snack action grants Scooby and opens his thank-you dialogue.');
     actors.push({id:person.id,name:person.name,greeting:opening.text,clue:clue.text,fallback:fallback.text,recruited:accepted.text});
     ui.draw(game,renderer);
     const portrait=uiRoot.querySelector('.npc-dialogue-portrait[data-portrait="npc"]');
     check(portrait?.getContext('2d').getImageData(0,0,portrait.width,portrait.height).data.some((value,index)=>index%4===3&&value>=128),
      'Scooby still uses his native portrait when recruiting.');
    }
    pulse('close');step();
    check(!player.ui,'Native Close returns control after '+person.name+'’s branch.');
   }
   if(scope==='mystery')return {images,checks,actors,cameras};
  }
  const {DIAGON_CAROL_EXCHANGES,DIAGON_CAROL_RESIDENTS,DIAGON_CAROL_STOPS}=await import('./src/diagon-carol.mjs');
  const diagonCarolActors=()=>t.design.activeRoom==='diagon'?alleyResidentsFor(game).filter(actor=>actor.carolKind):[];
  check(diagonCarolActors(game).length===0,'The Carol cast stays within Diagon Alley.');
  const gate=alleyGate(game);
  place(gate.x,gate.y+65);player.equipment.hand1='starter_wand';
  step({interact:true});step();
  check(t.alleyOpened,'The actual Interact input opens the enchanted brick wall.');
  t.time+=1;step({interact:true});step();
  check(t.design.activeRoom==='diagon','Entered Diagon Alley through its normal gate.');
  t.noticeUntil=0;
  shot('00-arrival',player.x,player.y-20,1.04);
  const arrivalY=player.y;
  for(let i=0;i<14;i++)step({y:-1});
  check(arrivalY-player.y>50&&!alleyBlocked(game,player.x,player.y,5),'The alley can still be walked from its normal arrival.');

  const cast=diagonCarolActors(game);
  const definitions=new Map(DIAGON_CAROL_RESIDENTS.map(person=>[person.id,person]));
  const roles=['bob','tiny-tim','emily','dickens','rizzo','fozziwig','jacob-marley','robert-marley','scrooge',
   'christmas-past','christmas-present','christmas-yet-to-come','fred','belle'];
  check(DIAGON_CAROL_RESIDENTS.length===roles.length&&cast.length===roles.length&&
   roles.every(role=>cast.filter(actor=>actor.carolKind===role&&actor.residentId==='carol-'+role).length===1),
   'All fourteen Carol roles are registered once in the native street cast.');
  const approaches=[[0,28],[0,-26],[-27,0],[27,0],[-21,20],[21,20],[-20,-19],[20,-19],[0,14],[0,0]];
  const portraits=document.createElement('canvas');
  const cardWidth=174,cardHeight=188,columns=7;
  portraits.width=columns*cardWidth;portraits.height=42+Math.ceil(cast.length/columns)*cardHeight;
  const ink=portraits.getContext('2d');
  ink.fillStyle='#172724';ink.fillRect(0,0,portraits.width,portraits.height);
  ink.fillStyle='#ebd9ac';ink.textAlign='center';ink.font='600 22px Georgia';
  ink.fillText('Diagon Alley Christmas Carol cast',portraits.width/2,29);
  ink.imageSmoothingEnabled=false;
  for(const [i,person]of cast.entries()){
   const normalName=person.name.toUpperCase();
   const where=approaches.map(([x,y])=>({x:person.x+x,y:person.y+y})).find(point=>{
    if(alleyBlocked(game,point.x,point.y,8))return false;
    place(point.x,point.y);
    return [alleyPrompt(game,player),trainPrompt(game,player)].some(prompt=>prompt?.toUpperCase().includes(normalName));
   });
   check(where,'There is a clear public approach to '+person.name+'.');
   place(where.x,where.y);step();step({interact:true});
   const dialogue=npcDialogueView(game,player);
   check(dialogue?.npc?.id===person.id&&dialogue.text?.trim(),'Native Interact opens '+person.name+'’s real dialogue.');
   ui.draw(game,renderer);
   const panel=uiRoot.querySelector('.npc-dialogue');
   check(panel?.querySelector('h2')?.textContent===person.name,'The native dialogue panel shows '+person.name+'.');
   const portrait=panel.querySelector('.npc-dialogue-portrait[data-portrait="npc"]');
   check(portrait?.getContext('2d').getImageData(0,0,portrait.width,portrait.height).data.some((value,index)=>index%4===3&&value>=128),
    person.name+' renders a portrait.');
   const x=(i%columns)*cardWidth,y=42+Math.floor(i/columns)*cardHeight;
   ink.fillStyle='#263933';ink.fillRect(x+5,y+5,cardWidth-10,cardHeight-10);
   ink.drawImage(portrait,x+16,y+2,cardWidth-32,156);
   ink.fillStyle='#ebd9ac';ink.font='600 13px Georgia';
   ink.fillText(person.name,x+cardWidth/2,y+168,cardWidth-28);
   const definition=definitions.get(person.residentId);
   check(panel.querySelector('.npc-dialogue-text')?.textContent===definition.greeting,
    'The dialogue panel shows the authored greeting for '+person.name+'.');
   actors.push({id:person.id,name:person.name,x:person.x,y:person.y,entrance:where,greeting:dialogue.text,choices:dialogue.choices?.length||0});
   const file=String(i+1).padStart(2,'0')+'-'+person.carolKind;
   const press=index=>{uiRoot.querySelector('.npc-dialogue-choice[data-index="'+index+'"]').click();ui.draw(game,renderer);};
   const text=()=>uiRoot.querySelector('.npc-dialogue-text')?.textContent;
   const italic=()=>uiRoot.querySelector('.npc-dialogue-text em')?.textContent===text();
   const silentGreeting=italic();
   press(0);
   check(text()===definition.story,'The native story choice opens the authored reply from '+person.name+'.');
   const silentStory=italic();
   press(0);press(1);
   check(text()?.includes(DIAGON_CAROL_STOPS[person.targetPlace].name),
    'The route choice tells the player where '+person.name+' is headed.');
   if(person.carolKind==='christmas-yet-to-come')check(silentGreeting&&silentStory&&italic(),
    'The future spirit uses italicized physical narration in all three branches.');
   press(0);press(2);
   check(text()===definition.topic.text,person.name+' opens the new conversation topic.');
   press(0);
   check(text()===definition.topic.replies[0].text,person.name+' gives the first new reply.');
   press(0);press(1);
   check(text()===definition.topic.replies[1].text,person.name+' gives the alternate reply.');
   if(person.carolKind==='christmas-yet-to-come')check(italic(),'The future spirit remains silent in the new replies.');
   step();step({close:true});step();
   check(!player.ui,'Native Close returns control after speaking with '+person.name+'.');
   shot(file,(person.x+player.x)/2,person.y-14,1.48);
  }
  images['15-native-dialogue-portraits']=portraits.toDataURL().split(',')[1];
  const areas=new Map();
  for(const person of cast){
   const label=DIAGON_CAROL_STOPS[person.place]?.name||person.area||String(Math.floor(person.y/450));
   const key=label.toLowerCase().replace(/[^a-z0-9]+/g,'-');
   if(!areas.has(key))areas.set(key,person);
  }
  for(const [id,person]of areas){
   place(person.x,person.y+40);
   shot('district-'+id,person.x,person.y,.94);
  }
  const arrivalStops=cast.map(person=>person.place);
  place(8000,5450);game.sky.elapsed=360;
  const walked=new Set();
  for(let i=0;i<300;i++){
   t.time+=.25;tickAlley(game,.25);
   for(const person of cast)if(person.moving&&person.targetPlace===definitions.get(person.residentId).stops[0])walked.add(person.id);
   if(cast.every((person,index)=>person.place!==arrivalStops[index]&&!person.moving))break;
  }
  const missed=cast.filter(person=>!walked.has(person.id)||person.place!==definitions.get(person.residentId).stops[0]);
  check(!missed.length,'Every Carol resident walks between both scheduled stops.'+(missed.length?' Missing: '+missed.map(person=>person.name).join(', '):''));
  const social={};
  const nightScenes=new Map([
   ['carol-bob|carol-emily','night-cratchits'],['carol-dickens|carol-rizzo','night-narrators'],
   ['carol-jacob-marley|carol-robert-marley','night-marley-brothers'],
  ]);
  for(let i=0;i<160;i++){
   t.time+=.25;tickAlley(game,.25);
   for(const [pair,lines]of Object.entries(DIAGON_CAROL_EXCHANGES)){
    const [a,b]=pair.split('|').map(id=>cast.find(person=>person.residentId===id));
    if(social[pair]||a.activity!==lines[0]||b.activity!==lines[1]||a.activityFrom>t.time||b.activityUntil<t.time)continue;
    social[pair]=lines;
    if(nightScenes.has(pair)){
     const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
     place(x,y+40);
     shot(nightScenes.get(pair),x,y-12,1.38);
    }
   }
  }
  check(Object.keys(social).length>=3,'Scheduled Carol neighbours perform authored street exchanges.');
  place(ALLEY.entry.x,ALLEY.entry.y-30);step();
  check(alleyPrompt(game,player)==='RETURN TO STATION','The south arch has the standard return prompt.');
  step({interact:true});step();
  check(!t.design.activeRoom&&diagonCarolActors(game).length===0,'The south arch returns the explorer to Jungle Ruins with no Carol actors outside.');
  return {images,checks,actors,cameras,social};
 }catch(error){return {images,checks,actors,cameras,failure:error.stack};}
}
