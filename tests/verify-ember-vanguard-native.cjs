const {app,BrowserWindow}=require('electron'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
const root=process.cwd(),out=path.join(root,'test-output','ember-vanguard-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-ember-qa-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const js=s=>w.webContents.executeJavaScript(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
 try{
 for(const [width,height] of [[1280,800],[390,844]]){
  w.setContentSize(width,height);await w.loadFile(path.join(root,'tests/felix-arcade-checkpoints.browser.html'));
  for(let n=0;n<300&&!await js("typeof qa!=='undefined'");n++)await wait(40);
  await js('localStorage.clear()');assert.equal(await js("qa.open('ember-vanguard')"),true);await wait(100);
  assert.equal(await js('qa.mode()'),'title');await js('qa.advance(10)');
  assert.equal(await js("qa.dialog().querySelector('.cab-start-choice').textContent"),'New Game');
  assert.equal(await js("qa.dialog().querySelector('.cab-start-choice').dataset.selected ?? qa.dialog().querySelector('.cab-start-choice').getAttribute('aria-current')"),'true');
  const a=await js("qa.dialog().querySelector('canvas').toDataURL()");await js('qa.advance(90)');const b=await js("qa.dialog().querySelector('canvas').toDataURL()");assert.notEqual(a,b);
  fs.writeFileSync(path.join(out,'title-'+width+'.png'),(await w.webContents.capturePage()).toPNG());
  await js("qa.dialog().querySelector('.cab-start-choice').click()");assert.equal(await js('qa.mode()'),'playing');
  const input=(type,code)=>js("qa.dialog().dispatchEvent(new KeyboardEvent("+JSON.stringify(type)+",{code:"+JSON.stringify(code)+",bubbles:true,cancelable:true}))");
  await input('keydown','ArrowRight');await input('keydown','KeyZ');await js('qa.advance(110)');await input('keyup','ArrowRight');await input('keyup','KeyZ');
  await input('keydown','KeyP');await js('qa.advance(1)');assert.equal(await js('qa.mode()'),'paused');
  const save=await js("qa.save('ember-vanguard',qa.hero,'AAA')||qa.save('ember-vanguard')");assert.ok(save.score>0&&save.player.x>30);
  const score=await js("qa.best('ember-vanguard')");assert.equal(score,save.score);
  await js('qa.close()');assert.equal(await js('qa.isOpen()'),false);assert.equal(await js("qa.open('ember-vanguard')"),true);
  assert.equal(await js("qa.dialog().querySelector('.cab-start-choice').textContent"),'New Game');
  await js("[...qa.dialog().querySelectorAll('.cab-start-choice')].find(b=>b.textContent==='Continue').click()");
  if(await js("!!qa.dialog().querySelector('.cab-profile-editor')"))await js("(()=>{const r=qa.dialog().querySelector('.cab-profile-editor');const buttons=[...r.querySelectorAll('button')];const b=buttons.find(v=>/^Load AAA$/.test(v.textContent))||buttons.find(v=>/legacy/i.test(v.textContent))||r.querySelector('.cab-profile-use');b.click()})()");
  if(await js('qa.mode()')==='title')await js("[...qa.dialog().querySelectorAll('.cab-start-choice')].find(b=>b.textContent==='Continue').click()");
  assert.equal(await js('qa.mode()'),'playing');await js('qa.close()');
  const resumed=await js("qa.save('ember-vanguard',qa.hero,'AAA')||qa.save('ember-vanguard')");assert.equal(resumed.score,save.score);assert.equal(resumed.player.x,save.player.x);
  assert.equal(await js("qa.open('ember-vanguard',qa.guest)"),true);assert.equal(await js('qa.mode()'),'title');
  assert.ok(await js("![...qa.dialog().querySelectorAll('.cab-start-choice')].some(v=>v.textContent==='Continue'&&!v.disabled)"));
  await js(`(()=>{let prev=[];const f=(axes=[0,0],held=[])=>{const buttons=Array.from({length:18},(_,i)=>({pressed:held.includes(i),value:held.includes(i)?1:0}));qa.dialog().stepFelixArcadeController({index:1,axes,buttons},prev,{confirm:0,back:1});prev=buttons.map(b=>b.pressed);};f();f([0,0],[0]);f();for(let i=0;i<90;i++){f([1,0],[0]);qa.advance(1);}f();f([0,0],[9]);})()`);
  assert.equal(await js('qa.mode()'),'paused');
  const own=await js("qa.save('ember-vanguard',qa.guest,'AAA')||qa.save('ember-vanguard',qa.guest)");assert.ok(own.player.x>30&&own.score>0);
  await js('qa.close()');assert.equal(await js("qa.best('ember-vanguard')"),score);
  console.log('Verified native cabinet, keyboard/controller, save and ownership:',width,height);
 }
 assert.deepEqual(errors,[]);app.quit();
 }catch(e){console.error(e,errors);app.exit(1);}
});
