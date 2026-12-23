const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(run.stdout||'');console.error(run.stderr||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-control-scale-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;window.Worker=undefined;
   const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const {befriendCreature}=await import('./src/friendly-creatures.mjs');
   const {cycleFollowerControl}=await import('./src/follower-control.mjs');
   const {drawTrainTest}=await import('./src/train-world-art.mjs');
   const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Native scale');
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
   if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wild Lands entry');
   g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
   const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(canvas);
   const renderer=new Renderer(canvas,assets);renderer.dynamicShadows=false;renderer.trainScene=null;
   const sample=document.createElement('canvas');sample.width=sample.height=180;const pen=sample.getContext('2d');
   const sheet=document.createElement('canvas');sheet.width=8*180;sheet.height=9*180;const out=sheet.getContext('2d');
   const draw=renderer.animator.draw.bind(renderer.animator),bbox=()=>{
    const data=pen.getImageData(0,0,180,180).data;
    let left=180,right=-1,top=180,bottom=-1;
    for(let y=0;y<180;y++)for(let x=0;x<180;x++)if(data[(y*180+x)*4+3]>10){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
    return {w:right-left+1,h:bottom-top+1};
   };
   const all=[],errors=[];
   for(const [index,kind] of ['elephant','zebra','forest_fox'].entries()){
    const row=[];
    Object.assign(p,{x:7660,y:7870,faceX:1,faceY:0,room:null,trainRide:null,swimming:false});
    const actor={id:g.nextId++,kind,hp:100,maxHp:100,x:7700,y:7870,faceX:1,faceY:0,speed:100,damage:10,cooldown:0,state:'idle',moving:false,step:0};
    g.enemies=[actor];if(!befriendCreature(actor,p.id,'debug'))throw Error('Charm '+kind);
    renderer.cameraOverride={x:actor.x,y:actor.y,zoom:1};
    for(let stage=0;stage<3;stage++){
     if(stage===1&&cycleFollowerControl(g,p)!==actor)throw Error('Control '+kind);
     if(stage===2&&cycleFollowerControl(g,p)!==null)throw Error('Release '+kind);
     const observed=[];
     renderer.animator.draw=(context,pose,time,size,...rest)=>{
      if(pose.kind===kind&&Math.abs(pose.x-actor.x)<1&&Math.abs(pose.y-actor.y)<30&&(!rest[0]))observed.push({pose:{...pose},size});
      return draw(context,pose,time,size,...rest);
     };
     drawTrainTest(renderer,g,.016);
     renderer.animator.draw=draw;
     const native=observed.find(o=>stage===1?o.pose.controlledBy===p.id:o.pose.controlledBy==null);
     if(!native)throw Error('Actual renderer did not paint '+kind+' stage '+stage+' count '+observed.length);
     // Directly measure the native rig at the actual world-renderer supplied size.
     const directions=[];
     for(let i=0;i<8;i++){
      const pose={...native.pose,x:90,y:120,faceX:Math.sin(i*Math.PI/4),faceY:Math.cos(i*Math.PI/4),moving:false,animationAction:null,step:0,attack:0,hit:0,flash:0};
      pen.clearRect(0,0,180,180);draw(pen,pose,g.time,native.size);
      const box=bbox();if(box.w<=0||box.h<=0)throw Error('Empty rig '+kind+' '+stage+' '+i);
      directions.push(box);out.drawImage(sample,i*180,(index*3+stage)*180);
     }
     row.push({size:native.size,directions});
    }
    for(let stage=1;stage<3;stage++){
     if(row[stage].size!==row[0].size)errors.push(kind+' stage '+stage+' draw size '+row[stage].size+' versus '+row[0].size);
     for(let i=0;i<8;i++)if(Math.abs(row[stage].directions[i].w-row[0].directions[i].w)>2||Math.abs(row[stage].directions[i].h-row[0].directions[i].h)>2)errors.push(kind+' stage '+stage+' facing '+i+' bounding box changed');
    }
    all.push({kind,row});
   }
   return {all,errors,sheet:sheet.toDataURL('image/png')};
  })()`);
  const out=path.join(root,'test-output','charmed-native-scale');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'all-directions.png'),Buffer.from(result.sheet.split(',')[1],'base64'));
  console.log(JSON.stringify({all:result.all,errors:[...result.errors,...errors]}));
  app.exit(result.errors.length||errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}
});
