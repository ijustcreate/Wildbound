const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wb-projects-'));
app.setPath('userData',tmp);
app.commandLine.appendSwitch('mute-audio');
const preload=path.join(tmp,'preload.cjs');
fs.writeFileSync(preload,`require('electron').contextBridge.exposeInMainWorld('desktop',{
  onRoom:()=>{},loadProfiles:async()=>null,saveProfiles:async()=>true,
  loadSession:async()=>null,saveSession:async()=>true,loadLiveEdits:async()=>null,saveLiveEdits:async()=>true
});`);
const delay=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(()=>{console.error('Timed out');app.exit(1);},240000);
app.whenReady().then(async()=>{
  const w=new BrowserWindow({width:1280,height:860,show:false,webPreferences:{preload,offscreen:true,backgroundThrottling:false}});
  const web=w.webContents,errors=[];
  web.setAudioMuted(true);
  web.on('console-message',(_e,level,msg,line,file)=>{if(level>=3){errors.push(msg);console.error(file,line,msg);}});
  const page=code=>web.executeJavaScript(code,true);
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await page('wildboundBoot.ready');
  await page(`(async()=>{
    const {StudioProjects}=await import('./src/studio-projects.mjs');
    const mount=StudioProjects.prototype.mount;
    StudioProjects.prototype.mount=function(root){window.workspace=this;return mount.call(this,root);};
    await document.querySelector('#lobby-studio').onclick();
    window.clickText=t=>{const b=[...document.querySelectorAll('.designer-dialog button')].find(el=>el.textContent===t);
      if(!b||b.disabled)throw Error('Unavailable '+t);b.click();};
    clickText('Projects');clickText('Open example copy');
    window.getDraft=()=>JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('wildbound-clearing-v1:'))));
    window.gameKey=k=>document.querySelector('.clearing canvas').dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
    window.check=(ok,what)=>{if(!ok)throw Error(what)};
    window.move=async(axis,value)=>{
      const h=workspace.run.hero,sign=Math.sign(value-h[axis]);
      const key=axis==='x'?(sign===1?'d':'a'):(sign===1?'s':'w');
      gameKey(key);const start=performance.now();
      while((value-h[axis])*sign>0){
        if(performance.now()-start>7500)throw Error('Blocked '+axis+' '+value+' at '+h.x+','+h.y);
        await new Promise(requestAnimationFrame);
      }
      workspace.canvas.dispatchEvent(new KeyboardEvent('keyup',{key,bubbles:true}));
    };
    return true;})()`);
  await delay(1000);
  const shot=async name=>{
    const dest=path.join(root,'test-output','studio-projects');fs.mkdirSync(dest,{recursive:true});
    fs.writeFileSync(path.join(dest,name+'.png'),(await web.capturePage()).resize({width:900}).toPNG());
  };
  await shot('edit');
  await page(`clickText('Crossing');
    const color=document.querySelector('[aria-label="Instance color"]');
    color.value='rose';color.dispatchEvent(new Event('change'));
    clickText('Undo');check(!getDraft().p.scene.objects[1].color,'undo');
    clickText('Redo');check(getDraft().p.scene.objects[1].color==='rose','redo');true`);
  await page("clickText('Test from start');true");
  await delay(500);
  await shot('play');
  await page(`(async()=>{
    const use=()=>gameKey('e');
    await move('y',255);await move('x',275);use();check(workspace.run.state.started,'accept');
    await move('y',147);await move('x',157);use();use();
    check(getDraft().progress.lit.length===1,'repeat');
    gameKey('Escape');clickText('Resume test');
    await move('y',145);use();
    await move('x',514);await move('y',165);use();
    check(getDraft().progress.lit.length===3,'three lights');
    await move('x',270);await move('y',255);
    const full=document.querySelector('.cp-play input');full.click();use();
    check(getDraft().progress.tokens===0,'failed delivery');
    full.click();use();use();check(getDraft().progress.tokens===1,'single reward');
    gameKey('Escape');clickText('Review');return true;
  })()`);
  await page(`for(const [i,input] of [...document.querySelectorAll('.cp-side input')].entries()){input.value=i?'Reviewer':'Designer';input.dispatchEvent(new Event('change'));}true`);
  const capture=(session,name)=>new Promise((resolve,reject)=>session.once('will-download',(_,item)=>{
    const file=path.join(tmp,name);item.setSavePath(file);
    item.once('done',(_,status)=>status==='completed'?resolve(fs.readFileSync(file,'utf8')):reject(Error(status)));
  }));
  const download=capture(web.session,'submission.json');
  await page("clickText('Submit & export');true");
  const pkg=await download;
  if(JSON.parse(pkg).status!=='Submitted'||pkg.includes('"progress"'))throw Error('Bad submission');
  const peer=new BrowserWindow({show:false,webPreferences:{partition:'reviewer',preload,offscreen:true,backgroundThrottling:false}});
  peer.webContents.setAudioMuted(true);
  const review=code=>peer.webContents.executeJavaScript(code,true);
  await peer.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await review('wildboundBoot.ready');
  const reply=capture(peer.webContents.session,'reply.json');
  await review(`(async()=>{
    const click=t=>{const b=[...document.querySelectorAll('.designer-dialog button')].find(el=>el.textContent===t);if(!b)throw Error(t);b.click();};
    await document.querySelector('#lobby-studio').onclick();click('Projects');
    if(Object.keys(localStorage).some(k=>k.startsWith('wildbound-clearing-v1:')))throw Error('Dirty reviewer profile');
    const input=document.querySelector('.clearing input[type=file]'),dt=new DataTransfer();
    dt.items.add(new File([${JSON.stringify(pkg)}],'submission.json',{type:'application/json'}));
    input.files=dt.files;await input.onchange();
    click('Test from start');
    if(!document.querySelector('.cp-play').innerText.includes('Meet the keeper'))throw Error('Missing quest');
    click('Return to edit');click('North trail');click('Review');
    document.querySelector('.cp-side textarea').value='Move the north lantern';
    click('Changes requested · export');return true;
  })()`);
  const reviewed=await reply;
  peer.destroy();
  w.setSize(850,680);
  await page(`(async()=>{
    const home=()=>document.querySelector('.cp-bar button').click();
    home();
    const input=document.querySelector('.clearing input[type=file]'),dt=new DataTransfer();
    dt.items.add(new File([${JSON.stringify(reviewed)}],'reply.json',{type:'application/json'}));
    input.files=dt.files;await input.onchange();
    check(workspace.p.status==='Changes requested'&&workspace.progress.tokens===1,'import and local progress');
    check(workspace.p.notes[0].target===workspace.p.scene.objects[2].id,'object note');
    clickText('Review');clickText('Start revision');
    check(workspace.p.base && workspace.p.status==='Draft','revision');
    clickText('Quest');const text=document.querySelector('.cp-side textarea');text.value='Hello!';
    text.dispatchEvent(new Event('input'));clickText('Review');
    check(document.querySelector('.cp-side').textContent.includes('Hello!'),'diff');
    return true;
  })()`);
  await delay(400);await shot('compact');
  const at=async(x,y)=>page(`(()=>{const r=workspace.canvas.getBoundingClientRect();
    return {x:Math.round(r.left+r.width*${x}/640),y:Math.round(r.top+r.height*${y}/360)};})()`);
  const from=await at(320,87),to=await at(350,87);
  w.focus();web.focus();
  web.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,...from});
  await delay(120);
  web.sendInputEvent({type:'mouseMove',button:'left',modifiers:['leftButtonDown'],...to});
  await delay(120);
  web.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,...to});
  await delay(200);
  await page(`check(Math.abs(workspace.p.scene.objects[2].x-350)<=2,'pointer move');
    check(workspace.p.scene.objects[2].id===workspace.p.base.objects[2].id,'stable id');
    clickText('Review');check(document.querySelectorAll('.cp-side h3:last-of-type ~ p').length===2,'two changes');
    clickText('Resume test');check(workspace.run.state.tokens===1,'revision progress');gameKey('Escape');true`);
  await page(`document.querySelector('.cp-bar button').click();clickText('Start assignment');
    clickText('+ Keeper');clickText('+ Lantern');clickText('+ Lantern');clickText('+ Lantern');
    clickText('Test from start');check(workspace.run,'new quest');gameKey('Escape');
    clickText('Rig studio');check(!workspace.canvas,'closed');true`);
  if(errors.length)throw Error(errors[0]);
  console.log('Studio projects OK');app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
