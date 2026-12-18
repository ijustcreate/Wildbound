const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
const out=path.join(root,'test-output','endless-preview');
fs.mkdirSync(out,{recursive:true});
if(!process.versions.electron){
  const env={...process.env,ENDLESS_PROFILE:fs.mkdtempSync(path.join(out,'profile-'))};
  delete env.ELECTRON_RUN_AS_NODE;
  for(const phase of ['write','resume']){
    const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio',phase],{cwd:root,env,stdio:'inherit',timeout:120000});
    if(result.status!==0)process.exit(result.status??1);
  }
  process.exit(0);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',process.env.ENDLESS_PROFILE);
const resume=process.argv.includes('resume');
app.commandLine.appendSwitch('force-device-scale-factor','1');
app.whenReady().then(async()=>{
  const w=new BrowserWindow({show:false,useContentSize:true,width:900,height:750,webPreferences:{backgroundThrottling:false}});
  w.webContents.setAudioMuted(true);
  const errors=[];
  w.webContents.on('console-message',e=>{if(e.level==='error'){console.error(e.message);errors.push(e.message);}});
  const page=path.join(out,'preview.html');
  const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
  fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#101e1b">');
  await w.loadFile(page);
  const run=code=>w.webContents.executeJavaScript(code);
  await run(`(async()=>{
    const {Profiles}=await import('./src/profiles.mjs');
    const {EndlessChess}=await import('./src/wildbound-chess-endless.mjs');
    const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
    const profiles=await new Profiles().load(),hero={device:'keyboard',hp:10,id:1};
    profiles.assign(hero,${resume}?profiles.data.heroes[0]:profiles.create('Meadow'));
    hero.equipment.hand1='starter_wand';
    const world={players:[hero],sharedStash:[],persist(){profiles.capture(world)}};
    if(!${resume})hero.field.endlessChess={...new EndlessChess(13).save(),view:{origin:{x:4,y:4},focus:{x:4,y:6},stop:0}};
    const check=(v,msg)=>{if(!v)throw Error(msg)};
    if(${resume})check(hero.field.endlessChess.turn==='b'&&hero.field.endlessChess.view.stop===1,'pending turn and orientation');
    openWildboundChess(world,hero);
    const b=name=>[...document.querySelectorAll('dialog button')].find(el=>el.textContent===name);
    if(${!!process.env.RECORD_ENDLESS&&!resume}){
      // Step the real renderer at fixed capture times independent of PNG encoding speed.
      const raf=requestAnimationFrame.bind(window);
      let now=performance.now(),pending=new Map(),id=0;
      performance.now=()=>now;
      window.requestAnimationFrame=fn=>{pending.set(++id,fn);return id;};
      window.cancelAnimationFrame=id=>pending.delete(id);
      window.tick=()=>{
        now+=50;
        const batch=pending;pending=new Map();
        for(const fn of batch.values())fn(now);
        return new Promise(done=>raf(()=>raf(done)));
      };
    }
    b('Options').click();b('Wizard Chess Endless').click();
    const field=document.querySelector('.wb-endless canvas');
    const key=k=>field.dispatchEvent(new KeyboardEvent('keydown',{key:k,code:k,bubbles:true}));
    const pointer=(type,x,y)=>{
      const rect=field.parentElement.getBoundingClientRect();
      field.dispatchEvent(new PointerEvent('pointer'+type,{button:0,pointerId:1,clientX:rect.left+rect.width*x,clientY:rect.top+rect.height*y}));
    };
    const wheel=(deltaY,x=.5,y=.5)=>{
      const r=field.parentElement.getBoundingClientRect();
      check(!field.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY,
        clientX:r.left+r.width*x,clientY:r.top+r.height*y})),'wheel consumed');
    };
    const stick=(x,y)=>field.closest('dialog').stepWildboundChessController(
      {index:0,buttons:[],axes:[0,0,x,y]},[],{confirm:0,back:1});
    Object.assign(window,{profiles,hero,b,field,key,pointer,check,wheel,stick});
  })()`);
  const wait=ms=>run('new Promise(done=>setTimeout(done,'+ms+'))');
  const painted=()=>run('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))))');
  if(!resume){
    if(!process.env.RECORD_ENDLESS){
      await painted();
      await run(`(async()=>{
        const {EndlessChess}=await import('./src/wildbound-chess-endless.mjs');
        const {openEndless}=await import('./src/wildbound-chess-endless-ui.mjs');
        const dialog=field.closest('dialog');
        field.closest('section').hidden=true;
        const g=new EndlessChess(13);
        g.terrain=(x,y)=>y===-2&&[2,4,5].includes(x)||y===8&&x===3?'tree':y===4&&x===-2?'rock':'';
        const fixture={field:{endlessChess:{view:{origin:{x:4,y:4},focus:{x:4,y:6},stop:0}}}};
        window.treeTest=openEndless({dialog,hero:fixture,endlessWorld:g,dynamicShadows:true,
          teams:{w:{color:'Azure',undead:false},b:{color:'Crimson',undead:true}}},()=>{});
      })()`);
      await painted();
      fs.writeFileSync(path.join(out,'tree-rim.png'),(await w.webContents.capturePage()).toPNG());
      await run(`(()=>{
        const tree=document.querySelector('.wb-endless:not([hidden]) canvas');
        const pixels=tree.getContext('2d').getImageData(0,0,tree.width,tree.height-784).data;
        check(pixels.some((v,i)=>i%4===3&&v>200),'crown projects above board');
        treeTest.destroy();field.closest('section').hidden=false;field.focus({preventScroll:true});
      })()`);
      await painted();
    }
    fs.writeFileSync(path.join(out,'opening.png'),(await w.webContents.capturePage()).toPNG());
    await run("pointer('down',.04,.04);pointer('up',.04,.04);check(document.querySelector('.wb-endless [role=status]').textContent.includes('(4, 6)'),'ignore tabletop corners')");
    if(process.env.RECORD_ENDLESS){
      const shot=async i=>{
        await run('tick()');
        fs.writeFileSync(path.join(out,'frame'+String(i).padStart(3,'0')+'.png'),(await w.webContents.capturePage()).toPNG());
      };
      for(let i=0;i<106;i++){
        if(i===10||i===26)await run("key('KeyE')");
        if(i===40)await run("pointer('down',.75,.6)");
        if(i>=40&&i<=62)await run('pointer("move",'+(.75-.55*(1-Math.cos(Math.PI*(i-40)/22))/2)+',.6)');
        if(i>=66&&i<=88)await run('pointer("move",'+(.2+.55*(1-Math.cos(Math.PI*(i-66)/22))/2)+',.6)');
        if(i===88)await run("pointer('up',.75,.6)");
        if(i===89||i===97)await run("key('KeyQ')");
        await shot(i);
      }
      await run("pointer('down',.53333,.67857);pointer('up',.53333,.67857);key('Enter')");
    }
    await run("check(document.querySelector('.wb-endless .wb-unit-line strong').textContent==='Dash','starting identity');wheel(-100);key('Enter');key('ArrowUp');key('ArrowUp');key('Enter');key('KeyE');b('Back to chess').click();check(hero.field.endlessChess.turn==='b','move committed');profiles.savePromise");
    w.webContents.session.flushStorageData();
  }else{
    await wait(2100);
    await painted();
    await run("check(document.querySelector('.wb-endless .wb-unit-line strong').textContent==='Dash','reloaded identity');check(document.querySelector('.wb-endless .wb-unit-quote').textContent.includes('One lap'),'personal cooldown quote')");
    await run("check(document.querySelector('.wb-endless-info').textContent.includes('116%'),'zoom restored')");
    await run("check(hero.field.endlessChess.round===2&&hero.field.endlessChess.turn==='w','one reply');check(hero.field.endlessChess.units.some(u=>u.x===4&&u.y===4&&u.ready===5),'sprint saved')");
    for(let i=0;i<8;i++){
      await run("b('My king').click();key('KeyE')");
      await wait(340);await painted();
      await run("pointer('down',.5,.5);pointer('up',.5,.5);check(document.querySelector('.wb-endless [role=status]').textContent.includes('King'),'king hit');key('Enter')");
    }
    await painted();
    await run(`(()=>{
      // At 45 degrees the adjacent bishop is one diagonal step to the right and down on screen.
      const x=.5+Math.SQRT1_2*1.16/15,y=.5+Math.SQRT1_2*1.16/14;
      for(let i=0;i<4;i++)wheel(-300,x,y);
      pointer('down',x,y);pointer('up',x,y);
      check(document.querySelector('.wb-endless [role=status]').textContent.includes('Bishop'),'pointer anchor '+document.querySelector('.wb-endless [role=status]').textContent+JSON.stringify(hero.field.endlessChess.view));
      check(document.querySelector('.wb-endless-info').textContent.includes('250%'),'max zoom');
    })()`);
    await wait(450);
    await painted();
    fs.writeFileSync(path.join(out,'zoom-in.png'),(await w.webContents.capturePage()).toPNG());
    await run("window.before=hero.field.endlessChess.view;stick(.12,.09)");
    await wait(460);
    await run("check(hero.field.endlessChess.view===before,'dead zone');stick(1,0)");
    for(let i=0;i<8;i++){await wait(28);await run('stick(1,0)');}
    await run('stick(0,0)');
    await wait(500);
    await run(`(()=>{
      const v=hero.field.endlessChess.view;
      check(v.origin.x>before.origin.x&&v.origin.y<before.origin.y,'rotated right pan');
      check(v.selected.x===5&&v.selected.y===7&&v.focus.x===5&&v.focus.y===7,'selection preserved');
      for(let i=0;i<5;i++)wheel(300);
      check(document.querySelector('.wb-endless-info').textContent.includes('55%'),'min zoom');
    })()`);
    await wait(500);
    await painted();
    fs.writeFileSync(path.join(out,'zoom-out.png'),(await w.webContents.capturePage()).toPNG());
    await run("window.wide=hero.field.endlessChess.view;pointer('down',.5,.5);pointer('move',.7,.55);pointer('up',.7,.55)");
    await wait(500);
    await run("check(hero.field.endlessChess.view.origin.x<wide.origin.x-2,'drag pans surface under rim')");
    await run("b('Back to chess').click();b('Options').click();b('Wizard Chess Endless').click();check(hero.field.endlessChess.round===2&&document.querySelector('.wb-endless-info').textContent.includes('55%'),'return to same game and zoom')");
  }
  if(errors.length)throw Error(errors.join('\n'));
  console.log(resume?'Restored after relaunch, checked 8 camera angles and re-entry':'Saved during player move');
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
