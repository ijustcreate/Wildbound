const {app,BrowserWindow}=require('electron');
const {mkdtempSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-stories-')));
app.commandLine.appendSwitch('mute-audio');

async function verify(){
 await wildboundBoot.ready;
 const frame=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>frame(resolve));
 const {Game}=await import('./src/core.mjs');
 const {Profiles}=await import('./src/profiles.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {HeroUI}=await import('./src/hero-ui.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs');
 const {HOLIDAY_DOORS,HOLIDAY_EXIT,holidayDoorArrival,holidayWorldBlocked}=await import('./src/holiday-layout.mjs');
 const {holidayResidents,holidayPrompt}=await import('./src/holiday-world.mjs');
 const {holidayWorldPoint}=await import('./src/holiday-size.mjs');
 const {trainInteraction}=await import('./src/train-test.mjs');
 const {npcDialogueAction,npcDialogueView}=await import('./src/npc-quests.mjs');
 const {give}=await import('./src/items.mjs');
 const check=(ok,msg)=>{if(!ok)throw Error(msg);};
 const tools=wildboundPolishTest,g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','Reader');
 const profiles=new Profiles();
 profiles.save=()=>{};
 profiles.assign(p,profiles.create('Reader'));
 g.openingBoard=false;
 check(enterWildLands(g,{persistent:true}).ok,'Wild Lands');
 const t=g.trainTest;
 t.terrainStream?.worker.terminate();delete t.terrainStream;
 t.streamDisabled=true;t.preparing=false;
 tools.game=g;tools.show('play');g.persist=()=>profiles.capture(g);
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);
 tools.renderer=renderer;
 const root=document.createElement('div');document.body.append(root);
 const ui=new HeroUI(root);
 const at=({x,y})=>Object.assign(p,{x,y,consumeInput:false,ui:null,swimming:false});
 const interact=point=>{at(point);check(trainInteraction(g,p),'Interaction at '+JSON.stringify([p.x,p.y]));};
 const view=()=>npcDialogueView(g,p);
 const talk=id=>{
  interact(holidayResidents(g).find(a=>a.id===id));
  check(view()?.npc?.id===id,'Talk to '+id);
  return view().text;
 };
 const choose=key=>{
  const index=view().choices.findIndex(c=>c.action===key);
  check(index>=0,'Missing '+key+' in '+JSON.stringify(view().choices));
  npcDialogueAction(g,p,'choice:'+index);
 };
 const endings=[];
 for(const [doorId,theme,first,last,friend,branches] of [
  ['pumpkin','halloween','ember-keeper','ember-keeper','cobweb-baker',['steps','kitchen']],
  ['evergreen','christmas','ribbon-elf','ribbon-elf','snowcap',['mice','elves']],
  ['harvest','thanksgiving','rosemary','rosemary','scout',['toast','quiet']],
  ['easter','easter','easter-butterfly-ranger','easter-bunny','easter-orchard-keeper',['pears','wings']],
 ]){
  const door=HOLIDAY_DOORS.find(d=>d.id===doorId);
  interact(holidayDoorArrival(door));focusExpeditionLayer(g);
  check(t.design.activeRoom===door.room,'Enter '+theme);
  const clue=(x,y,word)=>{
   const point=holidayWorldPoint(door.room,{x,y});
   check(!holidayWorldBlocked(door.room,point.x,point.y,9),'Blocked '+word);
   at(point);check(holidayPrompt(g,p).includes(word),'Prompt '+word);
   interact(point);
  };
  talk(friend);choose('story-hint');
  const rumor=view().notice;
  check(rumor&&!p.field.holidayProgress.stories?.[theme],'Optional opening rumor');
  talk(first);
  npcDialogueAction(g,p,'story-'+branches[0]);
  check(!p.field.holidayProgress.stories?.[theme],'Cannot skip to ending');
  if(theme==='halloween'){
   choose('story-lantern');clue(7683,4870,'lantern');talk(friend);choose('story-supper');
  }else if(theme==='christmas'){
   choose('story-ice');clue(8101,4847,'ice');talk(friend);choose('story-route');
  }else if(theme==='thanksgiving'){
   choose('story-watch');talk(friend);choose('story-runner');talk('tailor');
   check(!view().choices.some(c=>c.action==='story-welcome'),'Flock still needs help');
   choose('help');give(p.inventory,'thanksgiving_wolf_pelt',2);
   const coins=p.coins;choose('flock');check(p.coins===coins+24,'Flock reward');choose('story-welcome');
  }else{
   choose('story-bell');clue(7971,4885,'bell');talk(friend);choose('story-hunt');
  }
  talk(friend);choose('story-hint');
  check(view().notice&&view().notice!==rumor,'The town has new gossip in '+theme);
  const before=structuredClone(p.field);
  const reactions=new Set();
  for(const branch of branches){
   p.field=structuredClone(before);talk(last);
   ui.draw(g,renderer);
   check(root.textContent.includes(view().text)&&branches.every(key=>root.textContent.includes(view().choices.find(c=>c.action==='story-'+key).label)),'Both endings visible in '+theme);
   choose('story-'+branch);
   const ending=view().text;
   const saved=JSON.parse(JSON.stringify(profiles.data.heroes[0]));
   const restored={};profiles.assign(restored,saved);
   check(restored.field.holidayProgress.stories[theme]===branch,'Saved '+branch);
   p.field=restored.field;
   check(talk(last)===ending&&!view().choices.some(c=>c.action.startsWith('story-')),'Remember '+branch);
   reactions.add(talk(friend));endings.push(branch);
  }
  check(reactions.size===2,'Different follow-up dialogue in '+theme);
  interact(HOLIDAY_EXIT);focusExpeditionLayer(g);
 }
 check(Object.keys(p.field.holidayProgress.stories).length===4,'Independent stories');
 return endings;
}

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:640,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 await win.loadFile(path.resolve(__dirname,'../index.html'),{query:{tools:'1'}});
 const result=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({failure:e.stack}))');
 if(result.failure||errors.length)throw Error(JSON.stringify({result,errors}));
 console.log(JSON.stringify({endings:result,muted:win.webContents.isAudioMuted()}));
 app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});
