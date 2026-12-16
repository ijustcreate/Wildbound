// Review exterior and interior at the same camera scale across each town.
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
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs');
 const {HOLIDAY_DOORS,HOLIDAY_EXIT,holidayDoorArrival}=await import('./src/holiday-layout.mjs');
 const {holidayWorldPoint}=await import('./src/holiday-size.mjs');
 const {trainInteraction}=await import('./src/train-test.mjs');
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
 const at=({x,y})=>Object.assign(p,{x,y,consumeInput:false,ui:null,swimming:false});
 const interact=point=>{at(point);check(trainInteraction(g,p),'Interaction at '+JSON.stringify([p.x,p.y]));};

 const {drawHolidayRoom}=await import('./src/holiday-town-art.mjs');

 const {HALLOWEEN_HOUSES,halloweenBuildingAt}=await import('./src/halloween-town-layout.mjs');
 const {CHRISTMAS_BUILDINGS,christmasBuildingAt}=await import('./src/christmas-town-layout.mjs');
 const {THANKSGIVING_BUILDINGS,thanksgivingBuildingAt}=await import('./src/thanksgiving-town-art.mjs');
 const {EASTER_BUILDINGS,easterBuildingAt}=await import('./src/easter-wilds-interiors.mjs');
 const {holidayLayoutPoint}=await import('./src/holiday-size.mjs');
 const {holidayWorldBlocked}=await import('./src/holiday-layout.mjs');
 const captures={},issues=[];
 const sheet=document.createElement('canvas');sheet.width=4*300;sheet.height=4*2*240;
 const pen=sheet.getContext('2d');pen.imageSmoothingEnabled=false;
 renderer.canvas.width=600;renderer.canvas.height=480;renderer.ctx.imageSmoothingEnabled=false;
 const towns=[HALLOWEEN_HOUSES,CHRISTMAS_BUILDINGS,THANKSGIVING_BUILDINGS,EASTER_BUILDINGS];
 for(const [row,id] of ['pumpkin','evergreen','harvest','easter'].entries()){
  const door=HOLIDAY_DOORS.find(d=>d.id===id);
  interact(holidayDoorArrival(door));focusExpeditionLayer(g);
  t.time=g.time=17.8;
  for(const [index,house] of towns[row].entries()){
   const front=house.h?house.h/2:house.front;
   const pointAt=(dx,dy)=>holidayWorldPoint(door.room,{x:house.x+dx,y:house.y+dy});
   const solid=point=>holidayWorldBlocked(door.room,point.x,point.y,9);
   for(let dy=front+10;dy>=0;dy-=.5){
    if(solid(pointAt(0,dy))){issues.push(house.id+' door at '+dy);break;}
   }
   for(const fx of house.furniture||[]){
    if(!solid(pointAt(fx.x,fx.y-fx.d/2)))issues.push(house.id+' '+fx.kind);
   }
   const currentRoom=()=>{
    const {x,y}=holidayLayoutPoint(door.room,p);
    return [halloweenBuildingAt,christmasBuildingAt,thanksgivingBuildingAt,easterBuildingAt][row](x,y);
   };
   at(pointAt(0,front+12));
   for(let i=0;i<38&&p.y>pointAt(0,6).y;i++)g.update(.032,{keyboard:{x:0,y:-1}});
   if(currentRoom()?.id!==house.id||p.y>pointAt(0,9).y)issues.push(house.id+' walk in');
   for(let i=0;i<38&&p.y<pointAt(0,front+10).y;i++)g.update(.032,{keyboard:{x:0,y:1}});
   if(currentRoom()||p.y<pointAt(0,front+6).y)issues.push(house.id+' walk out');
   for(const inside of [false,true]){
    const z=inside?2.2:1.72,point=pointAt(0,inside?-14:-28);
    at(pointAt(0,inside?9:front+17));
    const {width:w,height:h}=renderer.canvas,c=renderer.ctx;
    Object.assign(renderer.camera,{...point,zoom:z});
    const bounds={left:point.x-w/2/z,right:point.x+w/2/z,top:point.y-h/2/z,bottom:point.y+h/2/z};
    c.setTransform(1,0,0,1,0,0);c.save();c.translate(w/2,h/2);c.scale(z,z);c.translate(-point.x,-point.y);
    drawHolidayRoom(renderer,g,w,h,bounds,[p],()=>null);
    captures[house.id+(inside?'-inside':'-outside')]=renderer.canvas.toDataURL().split(',')[1];
    pen.drawImage(renderer.canvas,index*300,(row*2+Number(inside))*240,300,240);
   }
  }
  interact(HOLIDAY_EXIT);focusExpeditionLayer(g);
 }
 captures.sheet=sheet.toDataURL().split(',')[1];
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
 const out=path.resolve(__dirname,'../test-output/holiday-houses',process.argv.at(-1)==='before'?'before':'after');
 require('fs').mkdirSync(out,{recursive:true});
 require('fs').writeFileSync(path.join(out,'report.json'),JSON.stringify({
  issues:result.issues,errors,muted:win.webContents.isAudioMuted(),views:Object.keys(result.captures)
 },null,2));
 for(const [name,data] of Object.entries(result.captures))require('fs').writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
 console.log(out, Object.keys(result.captures).length,result.issues,win.webContents.isAudioMuted());
 app.exit(result.issues.length&&process.argv.at(-1)!=='before'?1:0);
}).catch(error=>{console.error(error);app.exit(1);});
