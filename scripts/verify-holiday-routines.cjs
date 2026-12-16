const {app,BrowserWindow}=require('electron');
const {mkdtempSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-cast-')));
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
 tools.renderer=renderer;renderer.canvas.width=600;renderer.canvas.height=480;renderer.ctx.imageSmoothingEnabled=false;
 const root=document.createElement('div');document.body.append(root);
 const ui=new HeroUI(root);
 const at=({x,y})=>Object.assign(p,{x,y,consumeInput:false,ui:null,swimming:false});
 const interact=point=>{at(point);check(trainInteraction(g,p),'Interaction at '+JSON.stringify([p.x,p.y]));};

 const {tickHolidayRoom}=await import('./src/holiday-world.mjs');
 const {drawHolidayRoom}=await import('./src/holiday-town-art.mjs');
 const {drawHolidayCast}=await import('./src/holiday-cast-art.mjs');
 const {DAY_LENGTH}=await import('./src/night-cycle.mjs');
 const issues=[],captures={};
 const faces=document.createElement('canvas');faces.width=1000;
 const ctx=faces.getContext('2d');
 for(const id of ['pumpkin','evergreen','harvest','easter']){
  interact(holidayDoorArrival(HOLIDAY_DOORS.find(d=>d.id===id)));focusExpeditionLayer(g);
  const actors=holidayResidents(g),talk=new Set(),work=new Set(),walking=new Set();
  if(id==='pumpkin'||id==='evergreen'){
   faces.height=160*Math.ceil(actors.length/4);
   ctx.fillStyle='#465262';ctx.fillRect(0,0,1000,faces.height);ctx.imageSmoothingEnabled=false;
   const turns=document.createElement('canvas');turns.width=8*112;turns.height=actors.length*114;
   const pen=turns.getContext('2d',{willReadFrequently:true});
   pen.imageSmoothingEnabled=false;
   for(const [index,npc] of actors.entries()){
    for(let side=-1;side<=1;side++){
     const a={...npc,faceX:side,faceY:1,moving:side!==0,animationAction:side?'walk':'idle',step:4,x:0,y:0};
     ctx.save();ctx.translate(index%4*250+125+side*74,Math.floor(index/4)*160+132);
     ctx.scale(1.4,1.4);drawHolidayCast(ctx,a,1.6,renderer.animator);ctx.restore();
    }
    ctx.fillStyle='#fff4d2';ctx.font='14px sans-serif';ctx.textAlign='center';ctx.fillText(npc.name,index%4*250+125,Math.floor(index/4)*160+150);
    if(id!=='evergreen')continue;
    for(let d=0;d<8;d++){
     const angle=d*Math.PI/4,x=d*112,y=index*114;
     drawHolidayCast(pen,{...npc,x:x+56,y:y+101,faceX:-Math.sin(angle),faceY:Math.cos(angle),
      moving:true,animationAction:'walk',step:d+1},1.6+d/8,renderer.animator);
     const pixels=pen.getImageData(x,y,112,114).data;
     if(!pixels.some((v,j)=>j%4===3&&v>128))issues.push(npc.id+' empty direction '+d);
     if(pixels.some((v,j)=>j%4===3&&v>128&&(j<448||j>=pixels.length-448||j%448===3||j%448===447)))issues.push(npc.id+' clipped direction '+d);
    }
   }
   if(id==='evergreen')captures.turns=turns.toDataURL().split(',')[1];
   captures[id==='pumpkin'?'faces':'christmas']=faces.toDataURL().split(',')[1];
  }
  const capture=(subject,name)=>{
   const {width:w,height:h}=renderer.canvas,c=renderer.ctx,z=1.8,x=subject.x,y=subject.y-40;
   Object.assign(renderer.camera,{x,y,zoom:z});
   c.setTransform(1,0,0,1,0,0);c.save();c.translate(w/2,h/2);c.scale(z,z);c.translate(-x,-y);
   drawHolidayRoom(renderer,g,w,h,{left:x-w/2/z,right:x+w/2/z,top:y-h/2/z,bottom:y+h/2/z},[],()=>null);
   captures[id+name]=renderer.canvas.toDataURL().split(',')[1];
  };
  for(let sec=0;sec<DAY_LENGTH;sec+=.5){
   g.time=g.sky.elapsed=t.time=sec;
   tickHolidayRoom(g,.5);
   for(const a of holidayResidents(g)){
    if(a.caroling&&!captures['evergreen-choir'])capture(a,'-choir');
    if(a.moving)walking.add(a.id);
    if(a.say){
     if(!talk.size)capture(a,'-meeting');
     talk.add(a.id);
    }
    if(a.holidayActivity&&!['rest','visit','patrol'].includes(a.holidayActivity)){
     if(!work.size)capture(a,'-work');
     work.add(a.id);
    }
   }
  }
  for(const a of actors)if(!talk.has(a.id)||!work.has(a.id)||!walking.has(a.id))issues.push(a.id);
  const lead=holidayResidents(g)[0];
  interact(lead);check(p.ui?.holidayNpc===lead.id,'dialogue '+id);
  for(let i=0;i<8;i++){g.sky.elapsed=DAY_LENGTH+i;tickHolidayRoom(g,1);}
  const paused=holidayResidents(g)[0];check(paused.x===lead.x&&paused.y===lead.y,'talk lock '+id);
  interact(HOLIDAY_EXIT);focusExpeditionLayer(g);
 }
 check(captures['evergreen-choir'],'Christmas carolers');
 return {issues,captures};
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:640,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 await win.loadFile(path.resolve(__dirname,'../index.html'),{query:{tools:'1'}});
 const result=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({failure:e.stack}))');
 if(result.failure||errors.length)throw Error(JSON.stringify({failure:result.failure,errors}));
 const out=path.resolve(__dirname,'../test-output/holiday-routines',process.argv.at(-1)==='before'?'before':'after');
 require('fs').mkdirSync(out,{recursive:true});
 require('fs').writeFileSync(path.join(out,'report.json'),JSON.stringify({
  issues:result.issues,errors,muted:win.webContents.isAudioMuted(),views:Object.keys(result.captures)
 },null,2));
 for(const [name,data] of Object.entries(result.captures))require('fs').writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
 console.log(out, Object.keys(result.captures).length,result.issues,win.webContents.isAudioMuted());
 app.exit(result.issues.length&&process.argv.at(-1)!=='before'?1:0);
}).catch(error=>{console.error(error);app.exit(1);});
