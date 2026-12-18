const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-handoff-')));
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,opacity:0,skipTaskbar:true,width:1280,height:720,
    useContentSize:true,webPreferences:{backgroundThrottling:false}});
  win.webContents.setAudioMuted(true);
  win.showInactive();
  await win.loadFile(path.resolve(__dirname,'../index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript(`(async()=>{
    await wildboundBoot.ready;
    const c=wildboundPolishTest, covered=()=>!document.querySelector('#loading').classList.contains('done');
    async function handoff(){
      if(!covered()) throw Error('Missing initial cover');
      const start=performance.now();
      while(covered()) await new Promise(requestAnimationFrame);
      return Math.round(performance.now()-start);
    }
    const lobbyMs=await handoff();
    const {enterWildLands}=await import('./src/wild-lands.mjs'),{Renderer}=await import('./src/render.mjs');
    c.game.addPlayer('keyboard','Test');
    c.game.start();
    c.game.spriteLibrary=c.assets.library;
    if(!enterWildLands(c.game,{homeStart:true,persistent:true}).ok) throw Error('Entry failed');
    c.renderer=new Renderer(document.querySelector('#game-canvas'),c.assets);
    c.show('play');
    const p=c.game.players[0],x=p.x;
    const move=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',key:'d',cancelable:true}));
    if(move()) throw Error('Early movement key passed through');
    const worldMs=await handoff();
    if(c.game.trainTest.preparing || p.x!==x) throw Error('Premature control');
    move();
    for(let i=0;i<24;i++) await new Promise(requestAnimationFrame);
    if(p.x<=x) throw Error('Movement failed after handoff');
    c.show('lobby');c.show('play');
    if(covered()) throw Error('Repeat cover');
    return {lobbyMs,worldMs,movement:p.x-x};
  })()`);
  console.log(JSON.stringify(result));
  app.exit(0);
}).catch(error=>{console.error(error);app.exit(1)});
setTimeout(()=>app.exit(2),60000);
