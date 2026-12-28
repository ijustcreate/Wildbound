const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','physical-arcade-results-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-physical-results-')));app.commandLine.appendSwitch('mute-audio');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:740,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const checks=[],errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const exec=fn=>w.webContents.executeJavaScript('('+fn.toString()+')()');
 async function shot(name){await wait(160);fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());}
 try{
 await w.loadFile(path.join(root,'tests','felix-arcade-air-hockey.browser.html'));
 await exec(async()=>{
  const {createFelixAirHockeyEngine}=await import('../src/felix-arcade-air-hockey.mjs'),{writeArcadeSave,readArcadeBest}=await import('../src/felix-arcade-persistence.mjs');
  const qaChecks=[],check=(ok,msg)=>{if(!ok)throw Error(msg);qaChecks.push(msg);};
  const click=txt=>{const b=[...document.querySelectorAll('#felix-arcade-cabinet button')].find(b=>b.textContent.includes(txt));if(!b)throw Error('no '+txt);b.click();};
  const dialog=()=>document.querySelector('#felix-arcade-cabinet');
  const fixture=(winner,rules='classic')=>{
    check(qa.open(),'real cabinet lobby opens');
    const hero=qa.world().players[0],e=createFelixAirHockeyEngine({seed:321});e.start('solo','rookie',rules);
    const s=e.getState();s.scores=winner===0?[6,3]:[2,6];s.serve=0;s.time=83;s.bestRally=16;s.bankShots=[6,3];s.fastestShot=200;
    s.castleHP=winner===0?[15,5]:[5,15];
    Object.assign(s.puck,{x:winner===0?654:-14,y:180,vx:winner===0?600:-600,vy:0});
    check(writeArcadeSave('air-hockey',hero,e.exportSave(),'AAA'),'real resumable save fixture');qa.close('qa-end');
    check(qa.open(),'reopen fixture cabinet');click('CONTINUE');click('Load AAA');
    qa.tick(5);check(dialog().dataset.phase==='won','actual goal simulation reached terminal state');
    const img=dialog().querySelector('.ah-result-art');
    check(!!img?.src.startsWith('data:image/png')&&img.alt.includes(winner===0?'PLAYER 1 wins':'CPU wins'),'actual result native art and correct outcome');
    check(dialog().querySelector('.ah-result-stats').textContent.includes('16')&&dialog().querySelector('.ah-result-stats').textContent.includes('1:23'),'actual match rally and elapsed stats');
    check(qa.world().players[0].coins===1000,'saved run resumes without extra credit on terminal screen');
    check((!![...dialog().querySelectorAll('.ah-choice')].find(b=>b.textContent.includes('NEXT LEVEL')))===(winner===0),'next-level only on eligible solo win');
    const best=readArcadeBest('air-hockey',qa.world().players[0]);check(winner===0?best>0:best===0&&dialog().querySelector('.ah-result-stats').textContent.endsWith('--'),'winning player rank recorded; CPU win has no personal rank');return {img:img.alt,best};
  };
  const fit=()=>{
    const menu=dialog().querySelector('.ah-menu'),result=dialog().querySelector('.ah-result-art'),a=menu.getBoundingClientRect(),b=result.getBoundingClientRect();
    check(b.width>0&&b.height>0&&b.left>=a.left-1&&b.right<=a.right+1,'result art stays inside table');
    for(const btn of dialog().querySelectorAll('.ah-result-actions button')){const r=btn.getBoundingClientRect();check(r.width>0&&r.height>=32&&r.left>=a.left-1&&r.right<=a.right+1,'result action fits '+btn.textContent);}
    check(menu.scrollHeight<=menu.clientHeight+2,'all result actions visible without scrolling');
  };
  window.hockeyResultsQA={qaChecks,check,fixture,fit,dialog,click};
  fixture(0);fit();
 });
 await shot('hockey-win-desktop');
 w.setContentSize(390,844);
 await exec(()=>{hockeyResultsQA.fit();qa.tick(2);hockeyResultsQA.fit();});await shot('hockey-win-portrait');
 w.setContentSize(820,390);
 await exec(()=>{qa.tick(2);hockeyResultsQA.fit();});await shot('hockey-win-short-landscape');
 w.setContentSize(1100,740);
 await exec(()=>{const a=hockeyResultsQA;qa.tick(2);a.click('PLAY AGAIN');a.check(a.dialog().dataset.phase==='playing'&&qa.world().players[0].coins===999,'Play Again charges exactly one gold');qa.close('qa-end');});
 // Replay left a checkpoint; clear only that isolated test fixture before
 // constructing the loss, to keep AAA deterministic.
 await exec(()=>{localStorage.clear();hockeyResultsQA.fixture(1);hockeyResultsQA.fit();});
 await shot('hockey-cpu-win-desktop');
 await exec(()=>{const a=hockeyResultsQA;a.click('CHANGE MODE');a.check(a.dialog().dataset.phase==='lobby'&&qa.world().players[0].coins===1000,'Change Mode returns to lobby free');qa.close('qa-end');localStorage.clear();a.fixture(0,'castle');a.fit();a.check(a.dialog().querySelector('.ah-result-art').alt.includes('Castle health: 15 to 0'),'Castle result uses actual HP rather than goal count');});
 await shot('hockey-castle-desktop');
 await exec(()=>{qa.close('qa-end');});checks.push(...await exec(()=>hockeyResultsQA.qaChecks));
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const report=await exec(async()=>{
  await wildboundBoot.ready;
  const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLandsByFloo}=await import('./src/lobby-floo.mjs'),{give}=await import('./src/items.mjs'),{FELIX_ARCADE_SKEEBALL_LANES:lanes,arcadeCabinetAccess}=await import('./src/felix-arcade-layout.mjs'),{arcadeSkeeBallView}=await import('./src/felix-arcade-skeeball.mjs'),{readArcadeBest}=await import('./src/felix-arcade-persistence.mjs'),{drawArcadeSkeeLane}=await import('./src/felix-arcade-annex-art.mjs');
  const checks=[],images={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
  const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('pad:0','Result 1'),q=g.addPlayer('pad:1','Result 2');g.persist=g.onSound=()=>{};
  for(const a of [p,q]){a.profileId='physical-results-'+a.id;a.coins=4;give(a.inventory,'floo_powder',2);give(a.inventory,'real_world_pixel');}
  check(enterWildLandsByFloo(g,p,'felix-arcade').ok,'Floo enters real arcade');g.trainTest.preparing=false;delete g.portalTransition;g.phase='play';g.spriteLibrary=wildboundPolishTest.assets.library;
  Object.assign(p,arcadeCabinetAccess(lanes[0]));Object.assign(q,arcadeCabinetAccess(lanes[1]));
  const cv=document.createElement('canvas');cv.width=1100;cv.height=740;cv.style='position:fixed;inset:0;width:100%;height:100%;z-index:99999';document.body.append(cv);
  const renderer=new Renderer(cv,wildboundPolishTest.assets);renderer.setDynamicShadows(false);
  const no={use:false,store:false,offhand:false,close:false},tick=(a={},b={})=>g.update(1/30,{[p.device]:{...no,...a},[q.device]:{...no,...b}}),view=i=>arcadeSkeeBallView(g,lanes[i].id);
  const waitReady=()=>{for(let i=0;i<400&&[0,1].some(j=>!['ready','finished'].includes(view(j)?.mode));i++)tick();};
  const art=document.createElement('canvas');art.width=280;art.height=620;const c=art.getContext('2d');
  const drawLane=(i,name)=>{const o=lanes[i];c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,art.width,art.height);c.setTransform(4,0,0,4,140-o.x*4,330-o.y*4);drawArcadeSkeeLane(c,o,g.time,view(i),readArcadeBest('skee-ball',[p,q][i]));images[name]=art.toDataURL();};
  const render=()=>{renderer.cameraOverride={x:(lanes[0].x+lanes[1].x)/2,y:lanes[0].y+10,zoom:1.2};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});};
  tick({interact:true,offhand:true},{interact:true,offhand:true});waitReady();
  check(p.coins===3&&q.coins===3,'both lanes enter once');
  for(let i=0;i<8;i++){
    const hold=i===0?1:22;
    for(let j=0;j<hold;j++)tick({offhand:true},i<6?{use:true}:{});
    tick();waitReady();
  }
  check(view(0).mode==='finished'&&view(1).mode==='ready'&&view(1).left===2,'one terminal result leaves other lane ready');
  check(view(0).results.length===8&&view(0).results[0]===0&&view(0).results.reduce((a,b)=>a+b,0)===view(0).score,'ledger holds eight exact actual roll outcomes');
  check(readArcadeBest('skee-ball',p)===view(0).score,'actual first lane record remains correct');
  drawLane(0,'skee-first-final-art');render();images['skee-one-final']=cv.toDataURL();
  for(let i=0;i<2;i++){for(let j=0;j<holdLength(i);j++)tick({}, {store:true});tick();waitReady();}
  function holdLength(i){return i?18:9;}
  check(view(1).mode==='finished'&&view(1).results.length===8&&view(0).mode==='finished','both lane results retained independently');
  check(view(0).score!==view(1).score,'different genuine totals');drawLane(1,'skee-second-final-art');render();images['skee-twin-final']=cv.toDataURL();
  window.skeeResultsQA={g,p,q,renderer,cv,render,tick,view,checks,check};
  return {checks,images,totals:[view(0).score,view(1).score]};
 });
 for(const [n,data] of Object.entries(report.images))fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(data.split(',')[1],'base64'));
 delete report.images;
 w.setContentSize(390,844);
 const portrait=await exec(()=>{const s=skeeResultsQA;s.cv.width=390;s.cv.height=844;s.render();return s.cv.toDataURL();});fs.writeFileSync(path.join(out,'skee-twin-portrait.png'),Buffer.from(portrait.split(',')[1],'base64'));
 const additional=await exec(()=>{const s=skeeResultsQA,n=s.checks.length;
  s.tick({close:true},{});s.check(!s.view(0)&&s.view(1).mode==='finished','exit clears only first result');
  s.tick({},{});s.tick({interact:true,offhand:true},{});s.check(s.p.coins===2&&s.view(0).mode==='loading'&&s.view(1).mode==='finished','explicit first lane retry charges one gold and leaves second result');
  return s.checks.slice(n);
 });
 checks.push(...report.checks,...additional);
 if(errors.length)throw Error(errors.join('; '));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,totals:report.totals,errors,muted:w.webContents.isAudioMuted()},null,2));console.log({checks:checks.length,totals:report.totals,errors});app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1);}
});