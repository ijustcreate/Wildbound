// Staged visual review. Use verify-holiday-stories.cjs to play the branches.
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
 renderer.canvas.width=1080;renderer.canvas.height=720;renderer.ctx.imageSmoothingEnabled=false;
 const captures={};
 for(const [id,theme,x,y,fx,fy,a,b] of [
  ['pumpkin','halloween',7900,5055,7980,5100,'steps','kitchen'],
  ['evergreen','christmas',7912,5040,8101,4847,'mice','elves'],
  ['harvest','thanksgiving',7890,5050,7767,5109,'toast','quiet'],
  ['easter','easter',7900,5005,7880,5005,'pears','wings']
 ]){
  const door=HOLIDAY_DOORS.find(d=>d.id===id);
  interact(holidayDoorArrival(door));focusExpeditionLayer(g);
  t.time=17.8;g.time=17.8;
  for(const [label,u,v,z,state] of [['',x,y,1.15,'start'],['-map',7900,4995,.31,'start'],['-a',fx,fy,1.55,a],['-b',fx,fy,1.55,b],['-end',x,y,1.15,b],['-view',x,y,1.15,a]]){
   p.field.holidayProgress={eggs:[],rewards:[],stories:{[theme]:state}};
   const point=holidayWorldPoint(door.room,{x:u,y:v});
   at({x:point.x-55,y:point.y+65});
   const {width:w,height:h}=renderer.canvas,c=renderer.ctx;
   Object.assign(renderer.camera,{...point,zoom:z});
   const bounds={left:point.x-w/2/z,right:point.x+w/2/z,top:point.y-h/2/z,bottom:point.y+h/2/z};
   c.setTransform(1,0,0,1,0,0);c.save();c.translate(w/2,h/2);c.scale(z,z);c.translate(-point.x,-point.y);
   drawHolidayRoom(renderer,g,w,h,bounds,[p],()=>null);
   captures[theme+label]=renderer.canvas.toDataURL().split(',')[1];
  }
  interact(HOLIDAY_EXIT);focusExpeditionLayer(g);
 }
 return captures;

}

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:640,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 await win.loadFile(path.resolve(__dirname,'../index.html'),{query:{tools:'1'}});
 const result=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({failure:e.stack}))');
 if(result.failure||errors.length)throw Error(JSON.stringify({result,errors}));
 const out=path.resolve(__dirname,'../test-output/festival',process.argv.at(-1)==='before'?'before':'after');
 require('fs').mkdirSync(out,{recursive:true});
 for(const [name,data] of Object.entries(result))require('fs').writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
 console.log(out, Object.keys(result).length,win.webContents.isAudioMuted());
 app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});
