const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','vehicle-pushing');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 try{
  await win.loadURL('about:blank');
  const debuggerApi=win.webContents.debugger;debuggerApi.attach('1.3');
  await debuggerApi.sendCommand('Debugger.enable');
  await debuggerApi.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.qaContext=ctx,false)'});
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript(`(async()=>{
   const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(raf);
   const {Game}=qaContext, g=new Game(()=>.5);
   const v={id:'qa-car',kind:'car',x:1200,y:1000,w:80,h:128,heading:0,speed:0,seats:{},engineOn:true};
   const wall={kind:'wall',x:1000,y:800,w:400,h:40};
   Object.assign(g,{house:{walls:[wall],doors:[],furniture:[],floors:[],pools:[],vehicles:[v]},environment:'house',generatedEnvironment:'house',scenery:[],enemies:[],portals:[],phase:'play',openingBoard:false});
   g.terrain.fill('grass');const p=g.addPlayer('pad:0');v.seats.driver=p.id;
   Object.assign(p,{x:v.x,y:v.y,vehicleId:v.id,vehicleSeat:'driver',hp:100});
   let slow=false;for(let i=0;i<840;i++){g.update(1/60,{'pad:0':{vehicleGas:1}});if(wall.sectionDamage&&Math.abs(v.speed)<=12.51)slow=true;}
   if(!slow||p.y>=750)throw Error('Wall pushing failed: '+JSON.stringify({slow,y:p.y}));
   const wallPosition=p.y,truck={id:'maple-sundae',iceCream:true,x:1200,y:820,w:96,h:208,heading:0,seats:{}};
   g.house.walls=[];g.house.vehicles.push(truck);
   Object.assign(v,{x:1200,y:1000,speed:0,heading:0});Object.assign(p,{x:v.x,y:v.y});
   for(let i=0;i<240;i++)g.update(1/60,{'pad:0':{vehicleGas:1}});
   if(p.y<=truck.y||v.speed!==0)throw Error('Truck collision failed: '+JSON.stringify({y:p.y,speed:v.speed}));
   const contactY=p.y;for(let i=0;i<600;i++)g.update(1/60,{'pad:0':{vehicleBrake:1}});
   if(v.speed!==-65||p.y<=contactY)throw Error('Reverse failed: '+JSON.stringify({y:p.y,speed:v.speed}));
   return {slowPush:slow,wallPosition,truckContactY:contactY,reverseSpeed:v.speed};
  })()`);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));app.exit(0);
 }catch(error){fs.writeFileSync(path.join(out,'failure.txt'),String(error.stack||error));console.error(error);app.exit(1);}
});
