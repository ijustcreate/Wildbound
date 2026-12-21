const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
  const env={...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const result=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,stdio:'inherit',timeout:120000});
  process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron');

const out=path.join(root,'test-output','chess-teacher');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
  const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
  w.webContents.setAudioMuted(true);
  w.setContentSize(1440,900);
  const base=require('node:url').pathToFileURL(root+path.sep).href;
  const page=path.join(out,'teacher.html'),errors=[];
  fs.writeFileSync(page,'<meta charset="utf-8"><base href="'+base+'"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#474d40">');
  w.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message)});
  await w.loadFile(page);
  const run=code=>w.webContents.executeJavaScript(code);
  async function shot(label){
    await run('wait(200).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
    const png=(await w.webContents.capturePage()).toPNG();
    fs.writeFileSync(path.join(out,label+'.png'),png);
    const bounds=await run(`(()=>{
      const dock=q('.wb-chess-dock'),card=q('.wb-teacher-card');
      const r=dock.getBoundingClientRect(),note=card.getBoundingClientRect(),board=q('.wb-chess-board').getBoundingClientRect();
      ok(!dock.contains(card)&&card.contains(btn('Think out loud')),'teacher has its own settings and notes outside the dock');
      ok(note.width>0&&note.height>0&&note.bottom<=r.top&&note.right<=innerWidth&&note.top>=0,'teacher clear of lower controls');
      const portrait=matchMedia('(max-width:650px) and (orientation:portrait)').matches;
      ok(portrait?note.bottom<=board.top:note.left>=board.right,'teacher clear of board');
      let grassRight;
      if(d().dataset.chessBoard==='meadow'){
        // The wizard canvas includes transparent walking room. Measure the
        // transparent grass fringe near the centerline.
        const field=q('.wb-chess-canvas'),box=field.getBoundingClientRect();
        const pixels=field.getContext('2d').getImageData(0,field.height/2,field.width,1).data;
        let right=field.width-1;
        while(right>=0&&!pixels[4*right+3])right--;
        const edge=box.left+(right+1)*box.width/field.width;
        ok(right>field.width/2&&edge<=board.right+1,'grass fringe fits within board '+edge+' / '+board.right);
        if(!portrait){
          ok(note.left-edge>=16,'teacher clears the grass');
          grassRight=edge;
          ok(getComputedStyle(q('.wb-chess-board')).filter==='none','no shadow around the meadow');
          let translucent=0;
          for(let i=right;i>field.width/2;i--)if(pixels[4*i+3]>0&&pixels[4*i+3]<255)translucent++;
          ok(translucent>=4,'grass fades to the background');
        }
      }
      ok(q('.wb-teacher-options').hidden===q('.wb-chess-settings').hidden,'only show teacher controls with options');
      ok(card.scrollWidth<=card.clientWidth+1,'no horizontal scrolling in teacher');
      const box=q('.wb-chess-canvas').getBoundingClientRect();
      return {width:innerWidth,height:innerHeight,dockBottom:r.bottom,overflow:d().scrollHeight-d().clientHeight,xOverflow:d().scrollWidth-d().clientWidth,
        boardRight:board.right,grassRight,centerY:box.top+box.height/2};
    })()`);
    console.log(label,bounds);
    if(bounds.overflow>2||bounds.xOverflow>1||bounds.dockBottom>bounds.height+1)errors.push('clipped at '+label);
  }
  await run(`(async()=>{
    const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');
    const hero={id:1,device:'pad:0',controllerFamily:'playstation',hp:10,inventory:[{type:'starter_wand',qty:1}],field:{}};
    const world={players:[hero],persist(){}};
    const d=()=>document.querySelector('dialog[open]');
    const q=s=>d().querySelector(s);
    const btn=text=>[...d().querySelectorAll('button')].find(b=>b.textContent===text);
    const pad=i=>({index:0,axes:[0,0],buttons:Array.from({length:17},(_,j)=>({pressed:i===j}))});
    const press=(...keys)=>keys.forEach(i=>[i,-1].forEach(k=>d().stepWildboundChessController(pad(k),[],{confirm:0,back:1})));
    const ok=(v,m)=>{if(!v)throw Error(m)};
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const until=async(test,m)=>{for(let i=0;i<160;i++){if(test())return;await wait(50)}throw Error(m)};
    const launch=()=>openWildboundChess(world,hero);
    const moves=()=>hero.field.wildboundChess?.cursor??0;
    const tip=()=>q('.wb-teacher p').textContent;
    const voice=()=>q('.wb-teacher-rival');
    const opts=()=>btn('Options').click();
    const start=()=>{btn('New game').click();q('[data-level="0"]').click()};
    launch();
    Object.assign(window,{hero,world,d,q,btn,press,ok,wait,until,launch,moves,tip,voice,opts,start});
    ok(q('.wb-teacher').hidden,'teacher off by default');
    press(5,0);
    for(let i=0;i<12&&document.activeElement!==btn('Teacher mode');i++)press(15);
    ok(document.activeElement===btn('Teacher mode'),'teacher reachable with controller');
    press(0);
    ok(!q('.wb-teacher').hidden,'teacher on');
    press(15);
    ok(document.activeElement===btn('Think out loud'),'pad enters the teacher panel from the toggle');
    ok(btn('Think out loud').getAttribute('aria-pressed')==='false'&&tip().includes('Compare e4 and d4'),'quiet comparison by default');
    press(0);
    press(15,0);
    ok(tip().includes('e2')&&tip().includes('e4'),'story selected from pad');
  })()`);
  await shot('01-lesson');
  await run(`(async()=>{
    press(1,4,0,12,12,0);
    await until(()=>!voice().hidden,'plan before reply');
    ok(moves()===1&&voice().textContent.includes('e5'),'real pending move');
    const before=q('.wb-chess-dock').getBoundingClientRect();
    await until(()=>moves()===2,'scripted reply');
    const after=q('.wb-chess-dock').getBoundingClientRect();
    ok(Math.abs(before.top-after.top)<1 && before.height===after.height,'reply and hint leave dock in place');
    ok(hero.field.wildboundChess.moves[1].to===28&&tip().includes('f3')&&voice().textContent.includes('e5'),'plan kept after move');
  })()`);
  await shot('02-rival');
  await run(`(async()=>{
    opts();btn('Think out loud').click();ok(voice().hidden,'quiet mode');
    btn('Wizard chess').click();btn('Board: Carved').click();opts();
    d().close();await wait(60);launch();
    ok(voice().hidden&&tip().includes('f3')&&d().dataset.chessBoard==='meadow','saved lesson, meadow and silence');
    opts();btn('Think out loud').click();ok(!voice().hidden,'resume previous voice');
    opts();q('.wb-chess-canvas').focus();press(14,13,13,0,12,0);
    await until(()=>moves()===3,'off-book d2-d3');
  })()`);
  await run(`(async()=>{
    await until(()=>!voice().hidden,'worker plan after departure');
    ok(q('.wb-teacher-heading').textContent.includes('Free play'),'normal AI takes over after deviation');
    await until(()=>moves()===4,'AI reply');ok(voice().hidden&&tip(),'only the question remains');
  })()`);
  await shot('03-free-play');
  await run(`(async()=>{
    press(7);await wait(400);
    opts();btn('Teacher mode').click();ok(q('.wb-teacher').hidden,'hide teacher on grass');
    btn('Teacher mode').click();opts();q('.wb-chess-canvas').focus();
  })()`);
  await shot('04-rotated-meadow');
  for(const [width,height] of [[1280,720],[960,540],[828,532],[640,480],[390,720]]){
    w.setContentSize(width,height);
    await run('wait(160)');
    await shot('play-'+width);
    await run('opts()');
    await shot('settings-'+width);
    await run('opts()');
  }
  w.setContentSize(1100,820);
  await run(`(async()=>{
    // Switch modes before the animation can finish returning to view 1.
    opts();press(6);btn('Wizard Chess Endless').click();ok(!q('.wb-teacher').getClientRects().length,'no teacher over Endless');
    btn('Back to chess').click();ok(q('.wb-teacher').getClientRects().length,'teacher returns with meadow');
    opts();btn('Wizard chess').click();opts();
    btn('Undo').click();ok(moves()===2&&tip().includes('f3'),'undo restores lesson');
    btn('Redo').click();ok(moves()===4,'redo restores free play');
    start();ok(moves()===0&&voice().hidden,'new game clears plans');
    press(0,12,12,0);
    ok(moves()===1&&hero.field.wildboundChess.moves[0].to===36,'Up twice reaches e4 after returning from Endless');
    await until(()=>!voice().hidden,'new plan');
    start();await wait(2150);ok(moves()===0&&voice().hidden,'stale plan cannot play');
    opts();
    for(let i=0;i<5;i++)q('.wb-teacher-options button:last-child').click();
    opts();q('.wb-chess-canvas').focus();press(0,12);
    ok(tip().includes('d4')&&moves()===0,'preview e3');
    press(12);
    ok(tip().includes('d5')&&moves()===0,'preview e4 without committing');
  })()`);
  await shot('05-compare');
  await run(`(async()=>{
    opts();btn('Teacher mode').click();ok(q('.wb-teacher').hidden,'teacher disabled');
  })()`);
  if(errors.length)throw Error(errors.join('\n'));
  console.log('PASS teacher, scripted and free plans, history, persistence, cancellation and compact layouts');
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
