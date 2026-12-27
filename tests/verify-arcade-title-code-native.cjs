const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','arcade-title-code-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-arcade-title-code-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);let checks=[],errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error'&&!String(e.message).includes('Failed to load resource'))errors.push(e.message)});
 const js=code=>w.webContents.executeJavaScript(code),wait=async()=>{for(let i=0;i<240;i++){try{if(await js('!!window.qa'))return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('fixture unavailable')};
 try{
  await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));await wait();
  const r=await js(`(async()=>{localStorage.clear();const m=await import('./felix-arcade-title-code.browser.mjs');const checks=[];try{await m.checkArcadeTitles(qa,{checks});return {checks}}catch(e){return {checks,error:String(e.stack||e)}}})()`);checks=r.checks;if(r.error)throw Error(r.error);
  for(const [width,height] of [[1280,800],[390,844]]){w.setContentSize(width,height);for(const id of ['underhold','frog-crossing','ghost-maze','prize-claw','wilds-duel','sky-squadron']){
    const fit=await js(`(()=>{qa.close();qa.open('${id}');qa.advance(20);const d=qa.dialog(),r=d.getBoundingClientRect();if('${id}'==='prize-claw'&&(d.dataset.phase!=='playing'||!d.querySelector('.cab-screen-menu').hidden))return false;return [...d.querySelectorAll('${id}'==='prize-claw'?'.cab-start,.cab-exit':'.cab-front-choice')].every(b=>{const q=b.getBoundingClientRect();return q.top>=r.top&&q.bottom<=r.bottom&&q.width>('${id}'==='prize-claw'?24:42)})})()`);
    checks.push({name:width+' '+id+' start and continue fit',ok:fit});if(!fit)throw Error('title controls clipped');
    fs.writeFileSync(path.join(out,width+'-'+id+'.png'),(await w.webContents.capturePage()).toPNG());
  }}
  await js('qa.close()');await w.loadFile(path.join(root,'tests/felix-arcade-air-hockey.browser.html'));await wait();const hockey=await js(`(()=>{localStorage.clear();qa.open();qa.tick(2);let d=document.querySelector('#felix-arcade-cabinet'),c=d.querySelector('canvas'),first=c.toDataURL(),labels=[...d.querySelectorAll('.ah-choice strong')].map(b=>b.textContent);qa.tick(75);const animated=first!==c.toDataURL();d.querySelector('.ah-choice').click();qa.tick(20);const started=d.dataset.phase==='playing';qa.close();qa.open();qa.tick();d=document.querySelector('#felix-arcade-cabinet');const second=[...d.querySelectorAll('.ah-choice strong')].map(b=>b.textContent);d.querySelectorAll('.ah-choice')[1].click();const editor=!!d.querySelector('.cab-profile-editor');d.querySelector('.cab-profile-use')?.click();return {labels,animated,started,second,editor,resumed:d.dataset.phase==='playing'}})()`);
  const h=hockey.animated&&hockey.started&&hockey.labels[0]==='NEW GAME'&&hockey.second.slice(0,2).join(',')==='NEW GAME,CONTINUE'&&hockey.editor&&hockey.resumed;checks.push({name:'Hockey animated title and explicit free continuation',ok:h,detail:hockey});if(!h)throw Error(JSON.stringify(hockey));
 }catch(e){errors.push(String(e.stack||e));}finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks:checks.length,passed:checks.filter(v=>v.ok).length,errors}));app.exit(errors.length?1:0);}
});
