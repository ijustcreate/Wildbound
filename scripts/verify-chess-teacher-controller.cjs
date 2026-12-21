const fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
  const env={...process.env}; delete env.ELECTRON_RUN_AS_NODE;
  const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:120000});
  process.stdout.write(result.stdout||''); process.stderr.write(result.stderr||'');
  process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron');
const out=path.join(root,'test-output','chess-teacher-controller');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:1100,height:850,webPreferences:{backgroundThrottling:false}});
  win.webContents.setAudioMuted(true);
  const page=path.join(out,'test.html');
  fs.writeFileSync(page,'<base href="'+require('node:url').pathToFileURL(root+path.sep).href+'"><link rel="stylesheet" href="src/wildbound-chess.css">');
  await win.loadFile(page);
  await win.webContents.executeJavaScript(`(async()=>{
    const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
    const hero={inventory:[],device:'pad:0',hp:10,id:1,field:{}};
    openWildboundChess({players:[hero]},hero);
    const dialog=document.querySelector('#wildboundbound-chess')||document.querySelector('.wb-chess-popup');
    const ok=(v,msg)=>{if(!v)throw Error(msg)};
    ok(dialog,'dialog');
    const press=i=>{
      const pad={index:0,axes:[0,0],buttons:Array.from({length:17},(_,j)=>({pressed:i===j}))};
      dialog.stepWildboundChessController(pad,[],{confirm:0,back:1});
      dialog.stepWildboundChessController({...pad,buttons:pad.buttons.map(()=>({pressed:false}))},[],{confirm:0,back:1});
      // Reset directional repeat between discrete presses.
    };
    const find=text=>[...dialog.querySelectorAll('button')].find(b=>b.textContent===text);
    const focus=target=>{
      for(let i=0;i<80&&document.activeElement!==target;i++){
        if(document.activeElement.tagName==='CANVAS')press(5);
        else press(15);
      }
      ok(document.activeElement===target,'focus '+target.textContent);
    };
    press(5);
    focus(find('Options')); press(0);
    focus(find('Teacher mode')); press(0);
    ok(hero.field.wildboundChessTeacher.enabled,'teacher enabled');
    focus(find('Think out loud')); press(0);
    ok(hero.field.wildboundChessTeacher.aloud,'aloud enabled');
    const lesson=dialog.querySelector('.wb-teacher-options button:last-child');
    focus(lesson); press(0);
    ok(hero.field.wildboundChessTeacher.lesson!=='free','lesson changed');
    // Vertical movement within the floating panel reaches the other control.
    focus(dialog.querySelector('.wb-teacher-options button'));
    await new Promise(r=>setTimeout(r,320));
    press(13);
    ok(document.activeElement===lesson,'vertical teacher navigation');
    press(1);
    ok(dialog.querySelector('.wb-chess-settings').hidden,'back closes options');
    ok(dialog.open,'back keeps chess open');
  })()`);
  fs.writeFileSync(path.join(out,'passed.txt'),'Teacher toggle, speech, lesson, vertical focus and back passed.');
  console.log('Chess teacher controller checks passed');
  app.exit(0);
}).catch(e=>{fs.writeFileSync(path.join(out,'failure.txt'),String(e.stack||e));console.error(e);app.exit(1)});
