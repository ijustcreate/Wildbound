const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(out,'lobby-wall-profile-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:900,webPreferences:{offscreen:true}}),errors=[];win.webContents.setAudioMuted(true);
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const run=async code=>{const value=await win.webContents.executeJavaScript(`(async()=>{try{return await (${code});}catch(e){return {qaFailure:e.stack};}})()`);if(value?.qaFailure)throw Error(value.qaFailure);return value;},shot=async name=>{await new Promise(r=>setTimeout(r,100));fs.writeFileSync(path.join(out,name),(await win.webContents.capturePage()).toPNG());};
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await run('window.wildboundBoot.ready');for(let i=0;i<60&&!(await run("typeof window.previewCharacterSelect==='function'"));i++)await new Promise(r=>setTimeout(r,100));
  await run(`(()=>{const v=window.previewCharacterSelect();window.roomQA=v;v.lobby.profiles.assign(v.first,v.hero);const s=v.lobby.state.members.get(v.first.id);Object.assign(s,{spawned:true,panel:null,x:370,y:370});v.lobby.close(v.first);v.lobby.sync();v.lobby.update(.02,{});v.tick=v.lobby.update.bind(v.lobby);v.lobby.update=()=>{};v.lobby.draw();})()`);
  const result=await run(`(async()=>{
    const {lobby}=window.roomQA;
    const {drawLobbyActorShadow}=await import('./src/lobby-lighting.mjs');
    const {LOBBY_FLOOR:f}=await import('./src/lobby-geometry.mjs');
    const {LOBBY_PLAYER_SIZE:size}=await import('./src/render-settings.mjs');
    const canvas=document.createElement('canvas');canvas.width=1100;canvas.height=700;
    const c=canvas.getContext('2d');
    const actor={...lobby.practice.players[0],x:f.right-16,y:360,faceX:0,faceY:1};
    const counts=[];
    for(const [x,y,jumpHeight] of [[actor.x,360,0],[actor.x,360,28],[actor.x,610,0],[24,610,0],[400,360,0]]){
      c.clearRect(0,0,1100,700);
      drawLobbyActorShadow(c,{...actor,x,y,jumpHeight},lobby.animator,0,size);
      const data=c.getImageData(0,0,1100,700).data;
      let floor=0,wall=0,above=0;
      for(let i=3;i<data.length;i+=4)if(data[i]){
        const px=(i>>2)%1100,py=Math.floor(i/4400);
        if(px<f.left||px>=f.right+12||py<f.top||py>=f.bottom)throw Error('Shadow outside room');
        if(px>=f.right){wall++;if(py<y)above++;}else floor++;
      }
      counts.push({floor,wall,above});
    }
    if(!counts[0].floor||!counts[0].above||counts[4].wall||!counts[4].floor)throw Error(JSON.stringify(counts));
    lobby.drawBackdrop(c);
    drawLobbyActorShadow(c,actor,lobby.animator,0,size);
    lobby.animator.draw(c,actor,0,size);
    const crop=document.createElement('canvas');crop.width=420;crop.height=480;
    const pen=crop.getContext('2d');pen.imageSmoothingEnabled=false;
    pen.drawImage(canvas,930,250,140,160,0,0,420,480);
    return {counts,png:crop.toDataURL()};
  })()`);
  fs.writeFileSync(path.join(out,'lobby-wall.png'),Buffer.from(result.png.split(',')[1],'base64'));
  console.log(result.counts);app.exit(0);
 }catch(e){console.error(e);app.exit(1);}
});
