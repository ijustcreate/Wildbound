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
 const view=()=>npcDialogueView(g,p);

 const issues=[],captures={},sheet=document.createElement('canvas');
 sheet.width=910;sheet.height=725;
 const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;
 const {drawHolidayCast}=await import('./src/holiday-cast-art.mjs');
 const {drawHolidayRoom}=await import('./src/holiday-town-art.mjs');
 const sample=document.createElement('canvas');sample.width=120;sample.height=120;
 const pen=sample.getContext('2d',{willReadFrequently:true}),answers=new Set();
 const strip=document.createElement('canvas');strip.width=840;strip.height=35*102;
 const brush=strip.getContext('2d');brush.fillStyle='#465262';brush.fillRect(0,0,840,strip.height);
 let i=0;
 for(const id of ['pumpkin','evergreen','harvest','easter']){
  interact(holidayDoorArrival(HOLIDAY_DOORS.find(d=>d.id===id)));focusExpeditionLayer(g);
  for(const npc of holidayResidents(g)){
   interact(npc);
   check(view()?.npc.id===npc.id,'Talk to '+npc.id);
   const idx=view().choices.findIndex(item=>item.action==='confidence');
   check(idx>=0,npc.id+' question');
   npcDialogueAction(g,p,'choice:'+idx);
   check(view().notice&&!answers.has(view().notice),npc.id+' unique reply');
   answers.add(view().notice);
   p.ui.holidayReactionAt=performance.now()/1000-.72;
   ui.draw(g,renderer);
   const frames=new Set();
   for(let j=0;j<=12;j++){
    pen.clearRect(0,0,120,120);
    drawHolidayCast(pen,{...npc,moving:false,animationAction:'idle',faceX:0,faceY:1,x:60,y:104,reactionAge:j/8},1,renderer.animator);
    const pixels=new Uint32Array(pen.getImageData(0,0,120,120).data.buffer);
    const hash=pixels.reduce((sum,v)=>Math.imul(sum^v,31),0);
    if(j===12&&hash!==frames.values().next().value)issues.push(npc.id+' gesture seam');
    frames.add(hash);
    if(j%2===0)brush.drawImage(sample,0,4,120,102,j*60,i*102,120,102);
   }
   if(frames.size<3)issues.push(npc.id+' limited motion '+frames.size);
   if(['ember-keeper','snowcap','rosemary','easter-bunny'].includes(npc.id)){
    const {width:w,height:h}=renderer.canvas,ctx=renderer.ctx,z=2,x=npc.x,y=npc.y-30;
    Object.assign(renderer.camera,{x,y,zoom:z});
    ctx.setTransform(1,0,0,1,0,0);ctx.save();ctx.translate(w/2,h/2);ctx.scale(z,z);ctx.translate(-x,-y);
    drawHolidayRoom(renderer,g,w,h,{left:x-w/2/z,right:x+w/2/z,top:y-h/2/z,bottom:y+h/2/z},[],()=>null);
    captures[id]=renderer.canvas.toDataURL().split(',')[1];
   }
   const canvas=root.querySelector('.npc-dialogue-portrait[data-portrait="npc"]');
   const rgba=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   if(!rgba.some((v,j)=>j%4===3&&v>128))issues.push(npc.id+' empty');
   if(rgba.slice(0,canvas.width*4).some((v,j)=>j%4===3&&v>128))issues.push(npc.id+' clipped');
   const x=i%7*130,y=Math.floor(i/7)*145;i++;
   c.fillStyle=i%2?'#465262':'#374252';c.fillRect(x,y,130,145);
   c.drawImage(canvas,x+10,y,110,121);
   c.fillStyle='#fff5c9';c.font='12px sans-serif';c.textAlign='center';c.fillText(npc.name,x+65,y+136);
  }
  interact(HOLIDAY_EXIT);focusExpeditionLayer(g);
 }
 check(i===35,'Cast count');captures.motion=strip.toDataURL().split(',')[1];
 captures.cast=sheet.toDataURL().split(',')[1];
 return {captures,issues};
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:640,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 await win.loadFile(path.resolve(__dirname,'../index.html'),{query:{tools:'1'}});
 const result=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({failure:e.stack}))');
 if(result.failure||errors.length)throw Error(JSON.stringify({failure:result.failure,errors}));
 const out=path.resolve(__dirname,'../test-output/holiday-cast',process.argv.at(-1)==='before'?'before':'after');
 require('fs').mkdirSync(out,{recursive:true});
 require('fs').writeFileSync(path.join(out,'report.json'),JSON.stringify({
  issues:result.issues,errors,muted:win.webContents.isAudioMuted(),views:Object.keys(result.captures)
 },null,2));
 for(const [name,data] of Object.entries(result.captures))require('fs').writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
 console.log(out, Object.keys(result.captures).length,result.issues,win.webContents.isAudioMuted());
 app.exit(result.issues.length&&process.argv.at(-1)!=='before'?1:0);
}).catch(error=>{console.error(error);app.exit(1);});
