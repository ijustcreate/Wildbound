const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
app.commandLine.appendSwitch('mute-audio');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-exit-appearance-')));
const out=path.join(process.cwd(),'test-output','arcade-exit-confirm-native');fs.mkdirSync(out,{recursive:true});
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1000,height:720,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 try{
  await w.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));
  const results=[];
  for(const [width,height] of [[1000,720],[390,844],[360,640]]){
   w.setSize(width,height);
   const r=await w.webContents.executeJavaScript("(async()=>{while(!window.qa)await new Promise(r=>setTimeout(r,50));const q=window.qa;if(q.isOpen())q.close();q.open('midnight-hunt');document.querySelector('.cab-front-choice').click();q.advance(80);document.querySelector('dialog[open]').dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,100));const box=document.querySelector('.cab-exit-question'),card=box.querySelector('.cab-question-card'),c=card.getBoundingClientRect(),buttons=[...card.querySelectorAll('button')],canvases=[...card.querySelectorAll('img')];if(!box||!c.width||c.left<0||c.right>innerWidth||c.top<0||c.bottom>innerHeight||buttons.length!==2||buttons[0].getAttribute('aria-current')!=='true'||canvases.length!==3||canvases.some(x=>getComputedStyle(x).imageRendering!=='pixelated'||!x.complete||!x.naturalWidth||!x.src.startsWith('data:image/png')))throw Error('bad pixel modal layout');return {innerWidth,innerHeight,card:[c.x,c.y,c.width,c.height],buttonWidths:buttons.map(b=>b.getBoundingClientRect().width),glyphCanvases:canvases.map(c=>[c.width,c.height])}})()");
   results.push(r);const screenshot=await w.webContents.capturePage();fs.writeFileSync(path.join(out,'pixel-exit-'+width+'.png'),screenshot.toPNG());
  }
  console.log(JSON.stringify(results));app.exit(0)
 }catch(e){console.error(e);app.exit(1)}
});