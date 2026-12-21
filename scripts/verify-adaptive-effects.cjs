const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'effects-')));
app.commandLine.appendSwitch('mute-audio');
async function check(){
 await window.wildboundBoot.ready;
 const $=id=>document.getElementById(id);
 const deadline=performance.now()+15000;
 while(!$('loading').classList.contains('done')){
  if(performance.now()>deadline)throw Error('Lobby warmup did not finish');
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 $('settings-button').click();
 $('camp-tab-graphics').click();
 const toggle=$('adaptive-effects-toggle'),shadow=$('dynamic-shadows-toggle').checked;
 const cadence=await import('./src/simulation-cadence.mjs');
 if(toggle.checked||!toggle.parentElement.getClientRects().length)throw Error('Graphics control missing or enabled by default');
 toggle.click();
 if(!cadence.adaptiveEffectsEnabled()||localStorage.getItem('wildbound-adaptive-effects')!=='on')throw Error('Preference did not persist');
 toggle.click();
 if(cadence.adaptiveEffectsEnabled()||shadow!==$('dynamic-shadows-toggle').checked)throw Error('Shadow preference changed');
 toggle.parentElement.scrollIntoView({block:'nearest'});
 const help=$('adaptive-effects-help');
 if(help.offsetHeight>parseFloat(getComputedStyle(help).lineHeight)*1.5)throw Error('Adaptive help wraps');
 const {Animator}=await import('./src/animation.mjs');
 const a=new Animator({}),canvas=document.createElement('canvas'),c=canvas.getContext('2d');
 canvas.width=canvas.height=140;
 a.scenePass=true;
 const actor={id:1,sprite:'player',kind:'player',reedwatchResident:'test',hp:100,x:70,y:85,faceX:0,faceY:1,equipment:{}};
 const proto=CanvasRenderingContext2D.prototype,read=proto.getImageData;
 let reads=0;
 proto.getImageData=function(...args){reads++;return read.apply(this,args);};
 const draw=(size=48)=>{
  c.clearRect(0,0,140,140);
  a.drawCutoutCharacter(c,actor,1,size,null);
  return canvas.toDataURL();
 };
 try{
  const blank=canvas.toDataURL(),first=draw(),cold=reads;
  if(first===blank||!cold||draw()!==first||reads!==cold)throw Error('Repeated pose readback or pixel mismatch');
  actor.faceX=1;actor.faceY=0;
  if(draw()===first||reads===cold)throw Error('Stale facing');
  const turned=reads;
  draw(43);
  if(reads===turned)throw Error('Stale size');
  actor.faceX=0;actor.faceY=1;
  if(draw()!==first)throw Error('Repaint mismatch');
  actor.equipment={hand1:'sword'};
  if(draw()===first)throw Error('Stale equipment');
  actor.equipment={};
  if(draw()!==first)throw Error('Stale unequipped pose');
  return {cold,reads};
 }finally{proto.getImageData=read;}
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:900,height:600,useContentSize:true,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 console.log(await win.webContents.executeJavaScript('('+check.toString()+')()'));
 await new Promise(resolve=>setTimeout(resolve,1200));
 await win.webContents.capturePage();
 await new Promise(resolve=>setTimeout(resolve,300));
 const shot=await win.webContents.capturePage();
 fs.writeFileSync(path.join(out,'adaptive-settings.png'),shot.toPNG());
 app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});
