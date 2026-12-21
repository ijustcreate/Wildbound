const {app,BrowserWindow,ipcMain}=require('electron');
const fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/whale-video');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'isolated-profile-')));
app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
const preview=process.argv.includes('--preview-frames'),limit=preview?70:1600;
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:600,useContentSize:true,webPreferences:{nodeIntegration:true,contextIsolation:false,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);let encoder,failed=false,stderr='';
 try{
  const ffmpeg=execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim();
  encoder=spawn(ffmpeg,['-y','-loglevel','error','-f','image2pipe','-vcodec','png','-framerate','20','-i','pipe:0','-an','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,preview?'preview.mp4':'whale-encounter.mp4')],{windowsHide:true,stdio:['pipe','ignore','pipe']});
  encoder.stderr.on('data',b=>stderr+=b);const done=new Promise((resolve,reject)=>{encoder.on('error',reject);encoder.on('close',code=>code===0?resolve():reject(Error(stderr)));});
  ipcMain.handle('whale-video-frame',async(_e,{png,index,stage})=>{
   const bytes=Buffer.from(png,'base64');if(!encoder.stdin.write(bytes))await new Promise(resolve=>encoder.stdin.once('drain',resolve));
   if(index%100===0||['swallowed','surge','climbing','aboard'].includes(stage)){
    fs.writeFileSync(path.join(out,stage+'.png'),bytes);
    if(index%100===0)console.log('Captured frame '+index+' · '+stage);
   }
  });
  await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'));
  await w.webContents.executeJavaScript('window.wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {ipcRenderer}=require('electron');
   const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const {tickWhaleOcean,whaleRoomStep,whaleTime,WHALE_ROOM}=await import('./src/whale.mjs');
   const {drawWhaleRoom}=await import('./src/whale-art.mjs');await (await import('./src/whale-generated-art.mjs')).loadWhaleArt();
   const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard');g.persist=()=>{};g.onSound=()=>{};
   enterWildLands(g,{persistent:true});g.trainTest.preparing=false;const p=g.players[0];
   Object.assign(p,{x:500,y:-2000,swimming:true,whaleShore:{x:1200,y:-800},hp:100,maxHp:100,faceX:1,faceY:0});
   g.sky.elapsed=110;
   const assets=new Assets();await assets.load();g.spriteLibrary=assets.library;
   const scene=document.createElement('canvas');scene.style.cssText='width:960px;height:600px';
   document.body.innerHTML='';document.body.style.cssText='margin:0;overflow:hidden';document.body.append(scene);
   const renderer=new Renderer(scene,assets);renderer.setDynamicShadows(false);renderer.cameraOverride={x:500,y:-2000,zoom:.65};renderer.camera={x:500,y:-2000,zoom:.65};renderer.minimap=()=>{};
   const canvas=document.createElement('canvas');canvas.width=960;canvas.height=600;const c=canvas.getContext('2d');
   let old={},route=0,jumped=false,climbAt=null,aboardAt=null,roomAt=null,stage='circling';
   const points=[[220,455],[665,470],[665,421]],events=[];
   const dt=.05;
   g.trainTest.notice='';g.trainTest.noticeUntil=0;
   for(let warm=0;warm<160;warm++){
    renderer.draw(g,.05);await new Promise(resolve=>setTimeout(resolve,75));
    if(warm>20&&g.trainTest.streamCoverage?.groundReady)break;
   }
   if(!g.trainTest.streamCoverage?.groundReady)throw Error('Ocean terrain did not finish loading');
   for(let frame=0;frame<${limit};frame++){
    g.time+=dt;g.trainTest.time+=dt;let input={};
    if(p.room!==WHALE_ROOM){
     const a=g.time*.35;p.x=500+Math.sin(a)*24;p.y=-2000+Math.cos(a)*14;p.faceX=Math.cos(a);p.faceY=-Math.sin(a);p.moving=true;p.step=g.time*5;
     tickWhaleOcean(g,p,dt);stage=(p.whaleHunt?.age||0)>13.5?'breaching':'circling';
     if(p.room===WHALE_ROOM){roomAt=frame;events.push({event:'swallowed',frame});}
    }else{
     const time=whaleTime(g);
     if(!p.whaleDeck&&!p.whaleClimb){
      const target=points[Math.min(route,2)],dx=target[0]-p.roomX,dy=target[1]-p.roomY,d=Math.hypot(dx,dy);
      if(d<7&&route<2)route++;
      input={x:d>3?dx/Math.max(1,d):-.15,y:d>3?dy/Math.max(1,d):0};
      if(route===2&&d<10&&!jumped){g.trainTest.time=g.trainTest.whaleStartedAt+26;jumped=true;events.push({event:'tide-time-cut',frame});}
      if(jumped&&time>=29&&Math.hypot(p.roomX-665,p.roomY-421)<44){input={interact:true};climbAt=frame;}
     }else if(p.whaleDeck&&!aboardAt){aboardAt=frame;events.push({event:'aboard',frame});}
     whaleRoomStep(g,p,input,old,dt);old=input;
     stage=p.whaleClimb?'climbing':p.whaleDeck?'aboard':jumped?'surge':frame-roomAt<45?'swallowed':'swimming';
    }
    c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
    if(p.room===WHALE_ROOM)drawWhaleRoom(c,g,p,renderer.animator,{width:960,height:600});
    else{renderer.draw(g,0);c.drawImage(scene,0,0,960,600);}
    c.save();c.fillStyle='#09191bd9';c.fillRect(12,558,505,28);c.font='13px system-ui';c.fillStyle='#ebd6a9';c.textAlign='left';
    const label=stage==='circling'?'Deep ocean · something is circling below…':stage==='breaching'?'The shadow rises…':stage==='swallowed'?'Swallowed · inside the whale':stage==='swimming'?'Swimming around the hull toward the boarding ladder':stage==='surge'?'A little later · the tide rushes toward the rear drop':stage==='climbing'?'Climbing aboard':'Safe on the Wayfarer';
    c.fillText(label,23,577);c.restore();
    await ipcRenderer.invoke('whale-video-frame',{png:canvas.toDataURL('image/png').split(',')[1],index:frame,stage});
    if(aboardAt&&frame-aboardAt>60)return {frames:frame+1,fps:20,events,climbAt,final:{room:p.room,deck:p.whaleDeck,x:p.roomX,y:p.roomY}};
   }
   if(!${preview})throw Error('Capture did not complete the swim and ladder route: '+JSON.stringify({route,jumped,x:p.roomX,y:p.roomY,deck:p.whaleDeck}));
   return {preview:true,fps:20};
  })()`);
  encoder.stdin.end();await done;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }catch(e){failed=true;console.error(e.stack);encoder?.kill();}
 finally{w.destroy();app.exit(failed?1:0);}
});
