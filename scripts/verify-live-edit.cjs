const {app,BrowserWindow,ipcMain}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root;
const out=path.join(root,'test-output','live-edit',base===root?'source':'packaged');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-live-edit-'));
const editFile=path.join(profile,'live-edits-v1.json'),preload=path.join(profile,'qa-preload.cjs');
const store=require(path.join(base,'save-store.cjs'));
const hatProfile=['profile','live-edit-tester','hat'];
const legacyHatKey=JSON.stringify(hatProfile);
const legacyHat={x:2,y:-1,scale:1.05,rotation:3};
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',profile);
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
fs.writeFileSync(preload,`
 const {contextBridge,ipcRenderer}=require('electron');
 contextBridge.exposeInMainWorld('desktop',{
  onRoom:()=>{},loadProfiles:async()=>null,saveProfiles:async()=>true,
  loadSession:async()=>null,saveSession:async()=>true,
  loadLiveEdits:()=>ipcRenderer.invoke('live-edits-load'),
  saveLiveEdits:data=>ipcRenderer.invoke('live-edits-save',data)
 });
`);
ipcMain.handle('live-edits-load',()=>store.read(editFile,'liveEdits'));
ipcMain.handle('live-edits-save',(_event,data)=>store.write(editFile,data,'liveEdits'));
const timeout=setTimeout(()=>{console.error('Live Edit verification timed out.');app.exit(1);},320000);
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1200,height:810,
  webPreferences:{offscreen:true,backgroundThrottling:false,preload}});
 win.webContents.setAudioMuted(true);
 const errors=[],checks=[];
 let stage='startup';
 const check=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
 const page=source=>win.webContents.executeJavaScript(source,true);
 const boot=async()=>{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await page('wildboundBoot.ready');
  await page(`(${prepareLiveEditGame})()`);
  win.webContents.focus();
 };
 const waitFor=async(source,ms=9000)=>{
  const until=Date.now()+ms;
  while(Date.now()<until){
   const value=await page(source);
   if(value)return value;
   await pause(90);
  }
  throw Error('Timed out waiting for '+source);
 };
 const gesture=async(from,to=from,modifiers=[])=>{
  const input=(type,point)=>win.webContents.sendInputEvent({type,modifiers,x:Math.round(point.x),y:Math.round(point.y),
   ...(type==='mouseMove'?{}:{button:'left',clickCount:1})});
  input('mouseMove',from);
  input('mouseDown',from);
  await pause(35);
  if(from!==to)input('mouseMove',to);
  await pause(60);
  input('mouseUp',to);
  await pause(80);
 };
 const key=async(code,action)=>{
  win.webContents.sendInputEvent({type:'keyDown',keyCode:code});
  try{return await action();}finally{win.webContents.sendInputEvent({type:'keyUp',keyCode:code});}
 };
 const clickWorld=async(x,y)=>gesture(await page(`liveEditQA.client(${x},${y})`));
 const clickControl=async selector=>gesture(await waitFor(`liveEditQA.controlPoint(${JSON.stringify(selector)})`));
 const preview=direction=>clickControl(`.live-edit-facings [data-facing="${direction}"]`);
 const capture=async name=>{
  win.webContents.invalidate();
  await pause(160);
  const picture=await win.webContents.capturePage();
  if(picture.isEmpty())throw Error('Could not capture '+name);
  fs.writeFileSync(path.join(out,name+'.png'),picture.toPNG());
 };
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await store.write(editFile,{version:1,scenes:{characters:{headwear:{[legacyHatKey]:legacyHat}}}},'liveEdits');
  await boot();
  if(process.argv.includes('--brinebell')){
   stage='Brinebell hearthroom and verge editing';
   await waitFor('liveEditQA.ready()');await clickControl('.live-edit-toggle');
   await waitFor('!liveEditQA.panel.hidden');
   const target=await page("liveEditQA.harborTarget('birchBroom')");
   await page("liveEditQA.choose('props')");
   const grip=await waitFor(`liveEditQA.harborGrip(${JSON.stringify(target)},'props')`);
   await gesture(grip,{x:grip.x+18,y:grip.y+6});
   const moved=await page(`liveEditQA.placement(${JSON.stringify(target.id)})`);
   check(moved.x>target.x,'Dragging the raised broom by its handle moves the furnishing');
   await page("liveEditQA.press('Undo')");
   check((await page(`liveEditQA.placement(${JSON.stringify(target.id)})`)).x===target.x,'Undo puts the broom back against its wall');
   await page("liveEditQA.press('Redo');liveEditQA.press('Save')");
   await waitFor("liveEditQA.panel.querySelector('[role=status]').textContent==='Edits saved.'");
   const saved=(await store.read(editFile,'liveEdits')).scenes['wilds:outdoors'].placement[target.id];
   const home=await page(`liveEditQA.placement(${JSON.stringify(saved.relativeTo)})`);
   check(Math.abs(home.x+saved.x-moved.x)<.01&&Math.abs(home.y+saved.y-moved.y)<.01,'Desktop Edit saves the moved broom relative to its house');
   await capture('brinebell-broom');
   await page("liveEditQA.choose('trees')");
   const plant=await page("liveEditQA.harborTarget('tide_lavender')");
   await gesture(await waitFor(`liveEditQA.harborGrip(${JSON.stringify(plant)},'trees')`));
   check(await page("liveEditQA.panel.querySelector('h3')?.textContent==='Tide lavender'"),'Clicking a flowering stalk selects the planted clump');
   await capture('brinebell-lavender');
   await boot();await waitFor('liveEditQA.ready()');
   await waitFor(`liveEditQA.placement(${JSON.stringify(target.id)})?.x===${moved.x}`);
   check(!errors.length&&win.webContents.isAudioMuted(),'Fresh muted Electron restores the moved house prop without renderer errors');
   fs.writeFileSync(path.join(out,'brinebell-report.json'),JSON.stringify({checks,errors,muted:true},null,2));
   console.log(JSON.stringify({checks,errors}));app.exit(0);return;
  }
  if(process.argv.includes('--hogwarts')){
   stage='moving the Astronomy Tower telescope';
   const id='castle:hogwarts-floor-3:hogwarts-floor-3-astronomy-tower-brass-meridian-telescope';
   const enter=async()=>{
    await waitFor('liveEditQA.ready()');
    await page("liveEditQA.enterTower()");
    await waitFor("document.querySelector('.live-edit-toggle')&&!document.querySelector('.live-edit-toggle').disabled");
   };
   await enter();
   await clickControl('.live-edit-toggle');
   await waitFor('!liveEditQA.panel.hidden');
   await page("liveEditQA.choose('props')");
   await waitFor("liveEditQA.panel.textContent.includes('hogwarts-floor-3')");
   check(!await page("liveEditQA.panel.textContent.includes('available outdoors')"),'Props offers castle selection on Floor 3');
   const scope=await page(`liveEditQA.telescope(${JSON.stringify(id)})`);
   await gesture(await page(`liveEditQA.centerOf(${JSON.stringify(id)})`));
   await waitFor("liveEditQA.panel.querySelector('h3')?.textContent==='Brass meridian telescope'");
   const grip=await page(`liveEditQA.centerOf(${JSON.stringify(id)})`);
   await gesture(grip,{x:grip.x+22,y:grip.y});
   const moved=await page(`liveEditQA.telescope(${JSON.stringify(id)})`);
   check(moved.x>scope.x&&moved.anchor-scope.anchor===moved.x-scope.x,'Dragging the telescope moves its interaction anchor by the same distance');
   await page("liveEditQA.press('Undo')");
   check((await page(`liveEditQA.telescope(${JSON.stringify(id)})`)).x===scope.x,'Undo restores telescope');
   await page("liveEditQA.press('Redo');liveEditQA.press('Save')");
   await waitFor("liveEditQA.panel.querySelector('[role=status]').textContent==='Edits saved.'");
   check((await store.read(editFile,'liveEdits')).scenes['wilds:hogwarts-floor-3'].placement[id].x===moved.x,'Save uses the Floor 3 scene key');
   await boot();await enter();
   await waitFor(`liveEditQA.telescope(${JSON.stringify(id)}).then(t=>t.x===${moved.x})`);
   check(await page("liveEditQA.otherCastleFloors()"),'Other castle floors offer their own props');
   check(!errors.length&&win.webContents.isAudioMuted(),'Muted Electron ran without renderer errors');
   const report={checks,errors,muted:win.webContents.isAudioMuted()};
   fs.writeFileSync(path.join(out,'hogwarts-report.json'),JSON.stringify(report,null,2));
   console.log(JSON.stringify(report));app.exit(0);return;
  }
  stage='opening and moving the nonmodal editor';
  await waitFor('liveEditQA.ready()');
  check(await page("!liveEditQA.panel.childElementCount&&!document.querySelector('.designer-dialog')"),'Cold gameplay has no inspector controls or Studio dialog');
  await page("document.querySelector('.live-edit-toggle').click()");
  await waitFor('!liveEditQA.panel.hidden');
  check(await page("!liveEditQA.panel.hidden&&!document.querySelector('dialog[open]')"),'Edit opens its nonmodal inspector while remaining in the game');
  const initialTime=await page('liveEditQA.game.time');
  await waitFor(`liveEditQA.game.time>${initialTime}`);
  checks.push('The expedition simulation keeps running while the editor is open');
  const header=await page("liveEditQA.center(liveEditQA.panel.querySelector('.live-edit-header'))");
  const oldPanel=await page('liveEditQA.panel.getBoundingClientRect().left');
  await gesture(header,{x:header.x-510,y:header.y+30});
  check(await page(`liveEditQA.panel.getBoundingClientRect().left<${oldPanel}-350`),'Dragging the panel header repositions the inspector');
  const moved=await page("liveEditQA.center(liveEditQA.panel.querySelector('.live-edit-header'))");
  await gesture(moved,{x:45,y:85});
  await page('liveEditQA.hold(true)');
  const heldTime=await page('liveEditQA.game.time');
  await pause(240);
  check(await page(`liveEditQA.game.time===${heldTime}`),'Hold simulation pauses the expedition without closing the editor');

  if(process.argv.includes('--live-atlas')){
   stage='painting the live Atlas';
   const run=code=>page('liveEditQA.'+code);
   const drag=async(x,y,u,v)=>{
    const [a,b]=await page('[liveEditQA.client('+x+','+y+'),liveEditQA.client('+u+','+v+')]');
    await gesture(a,b);
    await waitFor('!liveEditQA.panel.inert',45000);
   };
   await run("choose('ground');liveEditQA.press('Full map')");
   await waitFor('liveEditQA.atlasFits()');
   await pause(500);
   const before=await run('mapPixel()');
   await run("shape('lake')");
   const baseline=await run('times(24)');
   await run("beginSample()");
   await drag(5280,4272,6784,5360);
   const painting=await run("endSample()");
   const warm=await run("times(36)");
   check(await run("surface()==='water'&&liveEditQA.atlasFits()"),'Full-map lake changes native travel without jumping');
   check(await run("bands()"),'Lake creates sand, shallow water and deep water');
   const after=await run('mapPixel()');
   console.log(JSON.stringify({baseline,painting,warm}));
   await capture('atlas-lake');
   check(before.join()!==after.join(),'Atlas pixels update after painting');
   await run("press('Undo')");
   await pause(300);
   check(await run("surface()==='grass'")&&(await run('mapPixel()')).join()===before.join(),'One undo restores map pixels and travel');
   await run("press('Redo');liveEditQA.zoomMap(9)");
   await waitFor('liveEditQA.diagnostics().camera.zoom>.08&&liveEditQA.diagnostics().camera.zoom<.42');
   await run("shape('line');liveEditQA.brush('shore');liveEditQA.diameter(2)");
   await drag(5728,4816,6376,4816);
   check(await run("surface()==='grass'"),'Mid-zoom beach line reclaims water');
   await capture('atlas-mid');
   await run("brush('water')");
   await gesture(await run("client(5840,4816)"),undefined,['shift']);
   check(await run("panel.querySelector('[aria-label=\"Ground material\"]').value==='shore'"),'Shift-click samples the painted shore');
   await run("shape('box');liveEditQA.brush('shallow')");
   await drag(5904,4704,6160,4928);
   check(await run("surface()==='shallow'"),'Rectangle fills shallows');
   await run("shape('oval');liveEditQA.brush('water')");
   await drag(5920,4720,6144,4912);
   check(await run("surface()==='water'"),'Ellipse fills deep water');
   await run("choose('collision');liveEditQA.mode('block');liveEditQA.diameter(2)");
   await drag(5952,4824,6112,4824);
   check(await run("collision()==='block'"),'Overview collision stroke reaches the travel grid');
   await run("choose('ground');liveEditQA.zoomMap(8)");
   await waitFor('liveEditQA.diagnostics().camera.zoom>=.42');
   check(await run("surface()==='water'"),'Close view reads the same edit');
   await run("shape('free');liveEditQA.brush('shore')");
   await clickWorld(6032,4816);
   await waitFor("liveEditQA.surface()==='grass'");
   await run("press('Full map');liveEditQA.press('Save')");
   await waitFor("liveEditQA.panel.querySelector('.live-edit-status').textContent.includes('saved')");
   await boot();
   await waitFor("liveEditQA.ready()&&liveEditQA.collision()==='block'");
   await clickControl('.live-edit-toggle');
   await run("choose('ground');liveEditQA.press('Full map')");
   await waitFor('liveEditQA.atlasFits()');
   await pause(500);
   check(await run("surface()==='grass'&&liveEditQA.bands()"),'Saved edits restore on fresh boot and map re-entry');
   check(!errors.length&&win.webContents.isAudioMuted(),'No renderer errors in muted Electron');
   const report={checks,baseline,painting,warm,before,after};
   fs.writeFileSync(path.join(out,'live-atlas.json'),JSON.stringify(report,null,2));
   console.log(JSON.stringify(report));app.exit(0);return;
  }
  if(process.argv.includes('--atlas-camera')){
   stage='navigating the full Atlas without moving the player';
   const initial=await page('liveEditQA.diagnostics().hero');
   await clickControl('.live-map-nav button');
   await waitFor("liveEditQA.diagnostics().camera.zoom<.06");
   await pause(450);
   await capture('full-map');
   check(await page("liveEditQA.atlasFits()"),'Entire Atlas fits beside the inspector');
   const home=await page('liveEditQA.remoteTable()');
   await gesture(home);
   await waitFor("liveEditQA.diagnostics().camera.zoom===1");
   await page("liveEditQA.choose('props')");
   const item=await waitFor('liveEditQA.furnitureFixture()');
   await gesture(item.screen,item.end);
   const moved=await page(`liveEditQA.furnitureState(${JSON.stringify(item.id)})`);
   check(Math.abs(moved.x-item.x-42)<=2,'Clicking a distant map point loads editable furniture');
   await page("liveEditQA.press('Undo');liveEditQA.choose('collision')");
   await capture('remote-homestead');
   win.setSize(960,680);
   await pause(400);
   await page("liveEditQA.scrollOut()");
   await waitFor('liveEditQA.atlasFits()');
   check(await page('liveEditQA.atlasFits()'),'Full map fits in a compact window');
   const anchor=await page('liveEditQA.zoomRemote()');
   await waitFor('liveEditQA.diagnostics().camera.zoom>.42');
   const remote=await page('liveEditQA.remotePoint()');
   const projected=await page(`liveEditQA.client(${anchor.world.x},${anchor.world.y})`);
   check(Math.hypot(projected.x-anchor.x,projected.y-anchor.y)<1,'Wheel zoom holds a northern map point under the pointer');
   await gesture(remote);
   check(await page('liveEditQA.remoteWall()'),'Collision brush edits remote northern coordinates');
   await page("liveEditQA.press('Undo');liveEditQA.press('Return to player')");
   await waitFor("Math.abs(liveEditQA.diagnostics().camera.x-liveEditQA.diagnostics().hero.x)<2");
   const end=await page('liveEditQA.diagnostics().hero');
   check(initial.x===end.x&&initial.y===end.y,'Character stayed in place throughout');
   check(!errors.length&&win.webContents.isAudioMuted(),'Muted Electron completed without renderer errors');
   console.log(JSON.stringify(checks));app.exit(0);return;
  }
  stage='painting and undoing terrain';
  await page("liveEditQA.choose('ground');liveEditQA.brush('stone')");
  const terrain=await page('liveEditQA.terrainFixture()');
  check(terrain.cells.length===2&&terrain.terrain==='grass','Found adjacent dry ground tiles in the native Wild Lands scene');
  const before=await page('liveEditQA.groundPixel()');
  await gesture(terrain.start,terrain.end);
  check(await page("liveEditQA.terrainBrushes().every(brush=>brush==='stone')"),'Native canvas dragging paints both cells with the selected texture');
  const after=await page('liveEditQA.groundPixel()');
  check(before.join(',')!==after.join(',')&&await page('liveEditQA.sameTerrainCollision()'),'The painted material renders immediately and preserves the dry ground physics');
  await page("liveEditQA.press('Undo')");
  check(await page('liveEditQA.terrainBrushes().every(brush=>brush===null)'),'Undo reverts both tiles as one stroke');
  await page("liveEditQA.press('Redo')");
  check(await page("liveEditQA.terrainBrushes().every(brush=>brush==='stone')"),'Redo restores the painted stroke');
  await capture('painted-terrain');
  stage='painting shorelines and movement overrides';
  await page("liveEditQA.brush('water')");
  await gesture(terrain.start,terrain.end);
  check(await page("liveEditQA.surface()==='water'"),'Water updates travel surface');
  await page("liveEditQA.brush('shore')");
  await gesture(terrain.start);
  check(await page("liveEditQA.surface()==='grass'"),'Raised sand replaces water');
  await page("liveEditQA.press('Undo');liveEditQA.press('Undo');liveEditQA.choose('collision')");
  await clickWorld(6040,4824);
  check(await page('liveEditQA.game.blocked(6040,4824,5)'),'Painted wall blocks movement');
  await page("liveEditQA.mode('pass')");
  await clickWorld(6040,4824);
  check(await page('!liveEditQA.game.blocked(6040,4824,5)'),'Green passage clears collision');
  await page("liveEditQA.press('Undo')");
  check(await page('liveEditQA.game.blocked(6040,4824,5)'),'Undo restores the wall');
  await capture('collision');
  await page("liveEditQA.mode('original')");
  await clickWorld(6040,4824);
  check(await page("!liveEditQA.collision()"),'Restore removes the authored wall');
  await page("liveEditQA.press('Undo')");
  if(process.argv.includes('--world-grid')){
    await page("liveEditQA.choose('props');liveEditQA.goToHomestead()");
    const prop=await waitFor('liveEditQA.furnitureFixture()');
    await gesture(prop.screen,prop.end);
    const moved=await page(`liveEditQA.furnitureState(${JSON.stringify(prop.id)})`);
    check(Math.abs(moved.x-prop.x-42)<=2&&Math.abs(moved.y-prop.y-22)<=2,'Drag moves live Homestead geometry');
    await page("liveEditQA.press('Undo');liveEditQA.panel.querySelector('[aria-label=\"World coordinates\"]').value='6000,4770';liveEditQA.press('Go to');liveEditQA.choose('ground')");
    await waitFor('Math.abs(liveEditQA.game.liveEditView.focus.x-6000)<1&&Math.abs(liveEditQA.client(6000,4770).x-innerWidth/2)<3',20000);
    checks.push('Coordinate jump held while switching to Ground');
    win.setSize(960,680);
    await pause(500);
    await page("liveEditQA.choose('ground');liveEditQA.brush('shallow')");
    await page("liveEditQA.diameter(2)");
    await clickWorld(6064,4816);
    check(await page("liveEditQA.surface(6032)==='shallow'&&liveEditQA.surface(6096)==='shallow'"),'Wide brush covers neighboring cells');
    await page("liveEditQA.press('Undo')");
    check(await page("liveEditQA.surface(6032)==='grass'&&liveEditQA.surface(6096)==='grass'"),'Wide brush undoes in one action');
    await page("liveEditQA.press('Redo');liveEditQA.diameter(0);liveEditQA.brush('water')");
    await clickWorld(6064,4816);
    await page("liveEditQA.brush('shore')");
    await clickWorld(6032,4816);
    await capture('shore');
    await page("liveEditQA.press('Save')");
    await waitFor("liveEditQA.panel.querySelector('.live-edit-status').textContent.includes('saved')");
    await boot();
    await waitFor("liveEditQA.ready()&&liveEditQA.collision()==='block'&&liveEditQA.surface(6064)==='water'&&liveEditQA.surface(6096)==='shallow'");
    check(!errors.length&&win.webContents.isAudioMuted(),'Fresh muted game restored both layers');
    console.log(JSON.stringify(checks));app.exit(0);return;
  }

  stage='dragging a native Homestead furnishing';
  await page("liveEditQA.choose('props');liveEditQA.goToHomestead()");
  const furniture=await waitFor('liveEditQA.furnitureFixture()');
  await gesture(furniture.screen,furniture.end);
  const movedFurniture=await page(`liveEditQA.furnitureState(${JSON.stringify(furniture.id)})`);
  check(movedFurniture&&Math.abs(movedFurniture.x-furniture.x-42)<=2&&Math.abs(movedFurniture.y-furniture.y-22)<=2,
   'Dragging a rendered Homestead furnishing moves its actual layout geometry');
  check(await page(`liveEditQA.fieldValue('World X')===${movedFurniture.x}`),'The inspector stays selected on the furnishing after its canvas drag');
  await capture('homestead-furnishing');
  const selectedValue=()=>page(`liveEditQA.placement(${JSON.stringify(furniture.id)})`);
  const tableBefore=await selectedValue();
  await page("liveEditQA.press('Turn 90°')");
  const turned=await selectedValue();
  check(tableBefore.fields.w===turned.fields.h&&tableBefore.fields.h===turned.fields.w&&turned.fields.artTurn===(tableBefore.fields.artTurn+1)%4,'Quarter-turn changes the visual facing and rotates the native footprint about its center');
  await page("liveEditQA.press('Undo')");
  const grip=await page(`liveEditQA.xHandle(${JSON.stringify(furniture.id)})`);
  await gesture(grip,{x:grip.x+24,y:grip.y+21});
  const axisMove=await selectedValue();
  check(axisMove.x>tableBefore.x&&axisMove.y===tableBefore.y,'Dragging the X handle diagonally constrains movement to one axis');
  await page("liveEditQA.press('Undo')");

  const audit=await page('liveEditQA.auditCatalog()');
  check(audit.expected>=20&&audit.kinds===audit.expected&&audit.poses===4*audit.expected,`All ${audit.kinds} modeled furniture kinds pass painted bounds, picking, movement, reversal and override replay in four facings`);
  await page("liveEditQA.press('Duplicate selection')");
  check(await page("liveEditQA.fieldValue('World X')==="+(movedFurniture.x+16)),'Duplicating selects the new furnishing at the expected offset');
  await page("liveEditQA.press('Undo')");
  const cameraBefore=await page('wildboundPolishTest.renderer.camera.zoom');
  await page("liveEditQA.press('+')");
  await waitFor('Math.abs(wildboundPolishTest.renderer.camera.zoom-'+cameraBefore+'*1.25)<.001');
  check(await page("document.querySelector('#game-canvas').style.scale===''&&liveEditQA.game.liveEditView.expand"),'Outdoor zoom uses the map camera without scaling the canvas');
  await page("liveEditQA.press('Reset view')");
  await page("liveEditQA.option('Render beyond player view',true);liveEditQA.press('−')");
  await waitFor('wildboundPolishTest.renderer.camera.zoom<.9');
  check(await page("document.querySelector('#game-canvas').style.scale===''&&liveEditQA.game.liveEditView.expand"),'Expanded view widens the world camera instead of magnifying the existing image');
  await page("liveEditQA.option('Show enemies',false);liveEditQA.option('Show weather',false);liveEditQA.option('Show shadows',false)");
  check(await page('Object.values(liveEditQA.game.liveEditView).filter(x=>x===false).length>=3'),'The three visibility switches set independent editor rendering flags');
  await page("liveEditQA.option('Show enemies',true);liveEditQA.option('Show weather',true);liveEditQA.option('Show shadows',true);liveEditQA.press('Reset view');liveEditQA.option('Render beyond player view',false)");



  stage='placing and editing an arrangement';
  const start=await page('liveEditQA.emptyPoint()');
  await page("liveEditQA.openTools('Prop palette & presets');liveEditQA.findProp('chair')");
  await gesture(start);
  const chairId=await page('liveEditQA.lastCreated()');
  check(!!chairId&&await page(`liveEditQA.placement(${JSON.stringify(chairId)})?.kind==='chair'`),'A palette thumbnail arms a ghost and a scene click creates real chair furniture');
  await page("liveEditQA.openTools('Prop palette & presets');liveEditQA.press('Duplicate selection')");
  const chair2=await page('liveEditQA.lastCreated()');
  const first=await page(`liveEditQA.centerOf(${JSON.stringify(chairId)})`);
  await gesture(first,first,['shift']);
  check(await page("liveEditQA.panel.textContent.includes('2 selected')"),'Shift-click selects both chairs');
  await page("liveEditQA.openTools('Align & distribute');liveEditQA.press('X center')");
  check(await page(`liveEditQA.placement(${JSON.stringify(chairId)}).x===liveEditQA.placement(${JSON.stringify(chair2)}).x`),'Group alignment updates both authoritative chairs');
  await page("liveEditQA.press('Undo');liveEditQA.press('Undo');liveEditQA.press('Undo')");
  check(await page(`!liveEditQA.placement(${JSON.stringify(chairId)})&&!liveEditQA.placement(${JSON.stringify(chair2)})`),'Undo removes the duplicates and restores the room');
  await page("liveEditQA.openTools('Prop palette & presets',false)");
  stage='checking the rug under a table';
  await page('liveEditQA.goToRug()');
  const layered=await waitFor('liveEditQA.rugFixture()');
  await gesture(layered.rug);
  check(await page("liveEditQA.panel.querySelector('h3')?.textContent==='Rug'"),'The rug fringe selects the floor furnishing');
  await capture('rug-selection');
  await gesture(layered.table);
  check(await page("liveEditQA.panel.querySelector('h3')?.textContent==='Table'"),'The tabletop wins a pick where its artwork overlaps the floor rug');
  await gesture(layered.table,layered.table,['alt']);
  check(await page("liveEditQA.panel.querySelector('h3')?.textContent==='Rug'"),'Alt-click cycles from the table down to its rug');
  stage='selecting and moving a native tree';
  await page("liveEditQA.choose('trees');liveEditQA.goToTree()");
  const tree=await waitFor('liveEditQA.treeFixture()',30000);
  await gesture(tree.screen);
  check(await page(`liveEditQA.fieldValue('World X')===${tree.x}`),'A real mouse click selects the visible native tree');
  const treePixels=await page(`liveEditQA.treePixels(${JSON.stringify(tree.id)})`);
  await gesture(tree.screen,{x:tree.screen.x-18,y:tree.screen.y+12});
  check(await page(`liveEditQA.fieldValue('World X')!==${tree.x}&&liveEditQA.treePixels(${JSON.stringify(tree.id)})===${treePixels}`),'A real tree drag translates the same rendered tree pixel for pixel at a fixed wind phase');
  await page("liveEditQA.press('Undo')");
  const treeBefore=await page(`liveEditQA.treeArt(${JSON.stringify(tree.id)})`);
  await page(`liveEditQA.setField('World X',${tree.destination})`);
  const treeAfter=await page(`liveEditQA.treeArt(${JSON.stringify(tree.id)})`);
  check(JSON.stringify(treeBefore)===JSON.stringify(treeAfter),'Moving the tree preserves its species, branches, foliage arrangement and size');
  await page(`liveEditQA.setField('Tree size',${treeBefore.size+12})`);
  check(await page(`liveEditQA.treeArt(${JSON.stringify(tree.id)}).size===${treeBefore.size+12}`),'The size control scales the selected tree');
  await page("liveEditQA.press('Undo')");
  check(await page(`liveEditQA.treeArt(${JSON.stringify(tree.id)}).size===${treeBefore.size}`),'Undo restores tree size without reverting its move');
  check(await page(`liveEditQA.treeState(${JSON.stringify(tree.id)},${tree.x},${tree.destination},${tree.collisionY})`),
   'Moving the tree updates its live placement and collision footprint');

  stage='fitting individual headwear facings in the compact inspector';
  win.setSize(1000,700);
  await waitFor('innerWidth<=1020&&innerHeight<=720');
  await page("liveEditQA.goToHatFixture();liveEditQA.choose('characters')");
  const explorer=await waitFor('liveEditQA.explorerClient()');
  await gesture(explorer);
  check(await page("liveEditQA.panel.querySelector('h3')?.textContent==='Live Edit Tester'"),'The Characters tab selects the rendered explorer');
  await gesture(await waitFor('liveEditQA.hatClient()'));
  const directions=await page('liveEditQA.facingControls()');
  check(directions.length===8&&new Set(directions.map(control=>control.direction)).size===8&&directions.every(control=>control.reachable),
   'Clicking the equipped hat reveals eight reachable facing controls at the minimum desktop size');
  check(await page("liveEditQA.hat().direction==='N'&&liveEditQA.actualDirection()==='N'&&liveEditQA.fieldValue('Offset X')===2&&liveEditQA.fieldValue('Angle')===3&&liveEditQA.hat().savedValues===null"),
   'The editor opens on the real current facing with the legacy fit inherited by North');
  const northBounds=await page('liveEditQA.hat().bounds');
  await page("liveEditQA.setField('Offset X',11)");
  await waitFor(`liveEditQA.hat().bounds.x>${northBounds.x+6}&&liveEditQA.paintedHat()?.fit?.x===11`);
  check(await page("liveEditQA.hat('N').values.x===11&&liveEditQA.hat('E').values.x===2"),
   'Editing North moves the displayed hat while East retains the inherited fit');
  await capture('headwear-north-compact');
  await preview('E');
  await waitFor("liveEditQA.paintedHat()?.direction==='E'&&liveEditQA.paintedHat().preview");
  check(await page("liveEditQA.actualDirection()==='N'&&liveEditQA.fieldValue('Offset X')===2&&liveEditQA.fieldValue('Angle')===3"),
   'East preview turns the rendered hat without changing the explorer’s gameplay facing');
  await page("liveEditQA.setField('Offset X',-12);liveEditQA.setField('Angle',22)");
  await waitFor("liveEditQA.paintedHat()?.direction==='E'&&liveEditQA.paintedHat().fit?.rotation===22");
  check(await page("liveEditQA.hat('N').values.x===11&&liveEditQA.hat('N').values.rotation===3&&liveEditQA.hat('E').values.x===-12&&liveEditQA.hat('E').values.rotation===22"),
   'North and East retain independent offsets and angles');
  check(await page("liveEditQA.facingControls().filter(control=>control.adjusted).map(control=>control.direction).sort().join(',')==='E,N'"),
   'The compass marks the two overridden facings');
  await capture('headwear-east-compact');
  await clickControl('.live-edit-reset-facing');
  check(await page("liveEditQA.hat('E').values.x===0&&liveEditQA.hat('E').values.rotation===0&&liveEditQA.hat('N').values.x===11&&liveEditQA.hat('NE').values.x===2"),
   'Reset facing restores native alignment only for the selected angle');
  await page("liveEditQA.press('Undo')");
  check(await page("liveEditQA.hat('E').values.x===-12&&liveEditQA.hat('E').values.rotation===22"),'Undo restores the East override');
  await page("liveEditQA.press('Redo')");
  check(await page("liveEditQA.hat('E').values.x===0&&liveEditQA.hat('N').values.x===11"),'Redo reapplies the East reset without editing North');
  await page("liveEditQA.press('Undo')");
  await clickControl('.live-edit-follow');
  await waitFor("liveEditQA.hat().direction==='N'&&liveEditQA.fieldValue('Offset X')===11");
  checks.push('Follow facing returns to the explorer’s actual North fit');
  await preview('NE');
  await waitFor("liveEditQA.paintedHat()?.direction==='NE'&&liveEditQA.paintedHat().fit?.x===2&&liveEditQA.fieldValue('Offset X')===2");
  await clickControl('.live-edit-toggle');
  await waitFor("liveEditQA.panel.hidden&&liveEditQA.paintedHat()?.direction==='N'&&!liveEditQA.paintedHat().preview&&liveEditQA.paintedHat().fit?.x===11");
  checks.push('Closing Live Edit clears the preview and restores the actual North view');
  await key('D',()=>waitFor("liveEditQA.actualDirection()==='E'&&liveEditQA.paintedHat()?.direction==='E'&&liveEditQA.paintedHat().fit?.x===-12"));
  await key('W',()=>waitFor("liveEditQA.actualDirection()==='N'&&liveEditQA.paintedHat()?.direction==='N'&&liveEditQA.paintedHat().fit?.x===11"));
  checks.push('Turning with normal keyboard movement applies the saved fit to the actual gameplay view');
  win.setSize(1200,810);
  await waitFor('innerWidth>=1180&&innerHeight>=790');
  await clickControl('.live-edit-toggle');
  await page('liveEditQA.hold(true)');

  stage='editing an actual Wild Lands spawn';
  const camp=await page("liveEditQA.choose('spawns');liveEditQA.goToCamp()");
  await waitFor('liveEditQA.campInView()');
  await clickWorld(camp.x,camp.y);
  check(await page("liveEditQA.fieldValue('Area radius')===80"),'The Spawns tab can select the authored Merlock area');
  await page(`liveEditQA.setField('World X',${camp.x+24});liveEditQA.setField('Area radius',100)`);
  check(await page(`liveEditQA.camp().x===${camp.x+24}&&liveEditQA.camp().radius===100`),'Moving and resizing the camp immediately updates its authorable spawn region');
  const post=await page('liveEditQA.post()');
  await clickWorld(post.x,post.y);
  check(await page("liveEditQA.panel.querySelector('h3')?.textContent.endsWith('spawn post 1')&&!liveEditQA.field('Area radius')"),
   'A separate click can select an individual spawn post within the camp');
  await page(`liveEditQA.setField('World X',${post.x+12});liveEditQA.clearCampPosts();liveEditQA.hold(false)`);
  await waitFor('liveEditQA.campActorAtPost()',30000);
  checks.push('A real future spawn uses the edited camp and post coordinates');
  await page('liveEditQA.hold(true)');
  await capture('spawn-camp');

  stage='editing crew duty nodes';
  await page("liveEditQA.choose('characters');liveEditQA.option('Show selected unit path',true);liveEditQA.goToCrew()");
  const crew=await waitFor('liveEditQA.crewFixture()');
  await gesture(crew.actor);
  await waitFor("liveEditQA.panel.querySelector('h3')?.textContent==='Captain Hook'");
  await gesture(crew.node,crew.end);
  check(await page('liveEditQA.crewChanged()'),'Dragging a visible spline node edits the duty route used by Captain Hook');
  await gesture(crew.add,crew.add,['shift']);
  check(await page('liveEditQA.crewNodes().length===5'),'Shift-click inserts a fifth patrol node');
  await page("liveEditQA.press('Undo')");
  check(await page('liveEditQA.crewNodes().length===4&&liveEditQA.crewChanged()'),'Undo removes just the inserted node');
  await page("liveEditQA.press('Redo')");
  await capture('crew-route');
  stage='checking performance and persistence';
  await page("liveEditQA.press('Performance')");
  await waitFor("document.querySelector('#performance-overlay')?.textContent.includes('FPS')");
  check(await page("document.querySelector('#performance-overlay').textContent.includes('enemies')"),'Performance turns on live frame and enemy diagnostics');
  await page("liveEditQA.press('Save')");
  await waitFor("liveEditQA.panel.querySelector('[role=status]').textContent==='Edits saved.'");
  const {scenes}=await store.read(editFile,'liveEdits');
  const records=scenes['wilds:outdoors'];
  check(Object.keys(records.terrain).length===2&&records.spawn[camp.id].radius===100&&records.placement[tree.id].x===tree.destination&&
   records.placement[furniture.id]?.x===movedFurniture.x&&records.placement[furniture.id]?.y===movedFurniture.y,
   'Save writes the authored ground, spawn, and placement records via isolated desktop IPC');
  check(records.route.hook.nodes.length===5,'The edited patrol saves all five nodes');
  const savedHat=scenes.characters.headwear;
  const keyFor=direction=>JSON.stringify([...hatProfile,direction]);
  check(savedHat[keyFor('N')]?.x===11&&savedHat[keyFor('E')]?.x===-12&&savedHat[keyFor('E')]?.rotation===22&&
   JSON.stringify(savedHat[legacyHatKey])===JSON.stringify(legacyHat)&&!Object.hasOwn(savedHat,keyFor('NE')),
   'Save writes two per-facing records and preserves the original fit for untouched angles');

  stage='reopening the same edits on a fresh game';
  await boot();
  await waitFor('liveEditQA.ready()');
  await waitFor(`liveEditQA.loadedEdits(${JSON.stringify({terrain:terrain.cells,camp:camp.id,post:post.id,spawnX:post.x+12,tree:tree.id,destination:tree.destination,furniture:{id:furniture.id,...movedFurniture}})})`);
  checks.push('A fresh application load reapplies the saved furnishing, terrain, tree, spawn and headwear edits');
  check(await page("liveEditQA.hat('N').values.x===11&&liveEditQA.hat('E').values.x===-12&&liveEditQA.hat('E').values.rotation===22&&liveEditQA.hat('NE').values.x===2&&liveEditQA.hat('NE').savedValues===null"),
   'After reopening, the two overrides and old fit fallback apply to their original directions');
  check(await page('liveEditQA.crewNodes().length===5'),'Fresh expedition reload restores the authored crew route before the actor spawns');
  const report={passed:checks.length,checks,errors,muted:win.webContents.isAudioMuted()};
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
  fs.rmSync(path.join(out,'failed-checks.json'),{force:true});
  console.log(JSON.stringify(report));
  app.exit(errors.length||!report.muted?1:0);
 }catch(error){
  const scene=await page('window.liveEditQA?.diagnostics()').catch(()=>null);
  fs.writeFileSync(path.join(out,'failed-checks.json'),JSON.stringify({stage,checks,error:error.message,errors,scene},null,2));
  console.error(stage,error.stack||error,errors);
  app.exit(1);
 }finally{
  clearTimeout(timeout);
 }
});

async function prepareLiveEditGame(){
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {terrainCellAt}=await import('./src/live-edit-terrain.mjs');
 const {getSpawn}=await import('./src/live-edit-spawns.mjs');
 const {placementValue,placementOverride,applyPlacement,restorePlacementOverrides,getPlacement,placementTargets}=await import('./src/live-edit-placement.mjs');
 const {headwearFor,headwearTargets}=await import('./src/live-edit-headwear.mjs');
 const {DIRECTIONS,facingIndex,playerHeadwearFacing}=await import('./src/player-motion.mjs');
 const {wildHomestead}=await import('./src/wild-homestead-layout.mjs');
 const {footprintHit}=await import('./src/world.mjs');
 const {WILD_HOMESTEAD}=await import('./src/overlook-maze-layout.mjs');
 const {waterAt}=await import('./src/environment.mjs');
 const tools=wildboundPolishTest,game=new Game(()=>.5);
 const hero=game.addPlayer('keyboard','Live Edit Tester');
 game.start();
 game.openingBoard=false;
 if(!enterWildLands(game,{persistent:true}).ok)throw Error('Could not enter the Wild Lands');
 hero.profileId='live-edit-tester';
 hero.equipment.head='hat';
 hero.invincible=true;
 Object.assign(hero,{x:6000,y:4770,faceX:0,faceY:-1});
 tools.game=game;
 tools.show('play');
 game.persist=()=>{};
 game.onSound=()=>{};
 game.spriteLibrary=tools.assets.library;
 const canvas=document.querySelector('#game-canvas');
 if(!tools.renderer)tools.renderer=new Renderer(canvas,tools.assets);
 const renderer=tools.renderer;
 let paintedHat;
 const drawActor=renderer.animator.drawActor;
 renderer.animator.drawActor=function(context,actor,time,size,lighting){
  if(actor.id===hero.id)paintedHat={direction:DIRECTIONS[playerHeadwearFacing(actor)],
   preview:actor.liveHeadwearPreviewView!=null,fit:actor.liveHeadwearFit};
  return drawActor.call(this,context,actor,time,size,lighting);
 };
 const panel=document.querySelector('#live-edit-inspector');
 const campId='merlock-camp:emberbank';
 let terrainStart,terrainEnd,terrainBefore;
 const location=()=>wildHomestead(game.trainTest.design);
 const center=element=>{const bounds=element.getBoundingClientRect();return {x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2};};
 const client=(x,y)=>renderer.worldToClient({x,y});
 const hit=screen=>screen&&document.elementFromPoint(screen.x,screen.y)===canvas;
 const explorerId='player:'+hero.id;
 const hat=direction=>headwearFor(game,explorerId,direction);
 const field=label=>[...panel.querySelectorAll('.live-edit-fields label')].find(row=>row.firstChild.textContent===label)?.querySelector('input');
 const {houseFurnitureKinds}=await import('./src/house-furniture-model.mjs');
 const {drawRefinedFurniture,furnitureSelectionBounds}=await import('./src/furniture-art.mjs');
 const {drawForestTree,treeBase,treeType,forestTreeForm,treeStructure}=await import('./src/forest-tree-art.mjs');
 const {pirateShip,pirateShipPoint}=await import('./src/pirate-ship.mjs');
 const {tickPirateCrew}=await import('./src/pirate-crew.mjs');
 const {routeTargets,unitRoute,routeWorld}=await import('./src/live-edit-routes.mjs');
 const controls={
  async harborTarget(kind){
   const {brinebellBuildings}=await import('./src/brinebell-layout.mjs');
   for(const home of brinebellBuildings(game.trainTest.design)){
    const f=home.furniture.find(f=>f.brinebellPart===kind),tree=home.trees?.find(t=>t.kind===kind),item=f||tree;
    if(!item)continue;
    const id=(f?'furniture:':'house-tree:')+home.id+':'+item.id,b=getPlacement(game,id).bounds;
    Object.assign(hero,{x:b.x+b.w/2-20,y:b.y+b.h/2+16});renderer.trainScene=null;
    return {id,x:item.x};
   }
   throw Error('Missing harbor fixture '+kind);
  },
  harborGrip(target,category){
   const item=getPlacement(game,target.id),b=item.bounds;
   for(const fy of [.2,.35,.45,.55])for(const fx of [.5,.4,.6,.3,.7]){
    const x=b.x+fx*b.w,y=b.y+fy*b.h,p=client(x,y);
    if(hit(p)&&placementTargets(game,{x,y},category)[0]?.id===target.id)return p;
   }
   return null;
  },
  async enterTower(){
   const {switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');
   switchWildLandsLayer(game,'hogwarts-floor-3');
   Object.assign(hero,{x:11610,y:11885});renderer.trainScene=null;
  },
  async telescope(id){
   const {hogwartsThemedProps}=await import('./src/hogwarts-castle.mjs');
   const design=game.trainTest.design,prop=hogwartsThemedProps(design.activeRoom,design).find(p=>p.asset.model==='telescope');
   return {x:getPlacement(game,id).x,anchor:prop.anchor.x};
  },
  async otherCastleFloors(){
   const {scenePlacements}=await import('./src/live-edit-placement.mjs');
   const {HOGWARTS_FLOORS}=await import('./src/hogwarts-castle.mjs');
   return Object.keys(HOGWARTS_FLOORS).every(activeRoom=>{
    const props=scenePlacements({trainTest:{design:{wildLands:true,activeRoom}}},'props');
    return props.some(p=>!p.readOnly)&&props.every(p=>p.id.startsWith('castle:'+activeRoom+':')||p.id.startsWith('hogwarts-club:'));
   });
  },
  option(label,value){const row=[...panel.querySelectorAll('.placement-workbench label')].find(el=>el.textContent===label);const el=row.querySelector('input');el.checked=value;el.dispatchEvent(new Event('change'));},
  goToCrew(){
   const ship=pirateShip(game);Object.assign(hero,pirateShipPoint(ship,-180,-12));tickPirateCrew(game,ship,0);renderer.trainScene=null;
  },
  lastCreated:()=>{const f=location().furniture.filter(f=>f.id.startsWith('editor-')).at(-1);return f?'furniture:homestead:'+f.id:null;},
  centerOf(id){const b=getPlacement(game,id).bounds;return client(b.x+b.w/2,b.y+b.h/2);},
  emptyPoint(){
   for(let dy=-80;dy<130;dy+=12)for(let dx=-160;dx<180;dx+=12){
    const x=hero.x+dx,y=hero.y+dy,p=client(x,y),end=client(x+48,y+32);
    if(p.x<innerWidth*.42||!hit(p)||!hit(end))continue;
    if(!placementTargets(game,{x,y},'props').length&&!placementTargets(game,{x:x+28,y:y+26},'props').length)return p;
   }throw Error('No empty placement area');
  },
  openTools(label,open=true){const box=[...panel.querySelectorAll('details')].find(el=>el.firstChild.textContent===label);if(box)box.open=open;},
  async findProp(kind){await new Promise(resolve=>requestAnimationFrame(resolve));const input=panel.querySelector('input[type=search]');input.value=kind;input.dispatchEvent(new Event('input'));panel.querySelector('.prop-tiles button').click();},
  placement:id=>getPlacement(game,id),
  xHandle(id){const {bounds:b}=getPlacement(game,id),p=client(b.x+b.w/2,b.y+b.h/2);return {x:p.x+38,y:p.y};},
  crewNodes:()=>unitRoute(game,'hook').nodes,
  crewChanged:()=>Math.abs(unitRoute(game,'hook').nodes[1].x+227)>1,
  crewFixture(){
   const target=routeTargets(game).find(a=>a.id==='hook');if(!target)return null;
   const actor=client(target.x,target.y-14),n=unitRoute(game,'hook').nodes[1];
   const pin=(x,y)=>{const p=routeWorld(game,{...n,x,y});return client(p.x,p.y);};
   const points={actor,node:pin(n.x,n.y),end:pin(n.x+8,n.y+5),add:pin(n.x+15,n.y+12)};
   return Object.values(points).every(hit)?points:null;
  },
  auditCatalog(){
   const c=document.createElement('canvas');c.width=c.height=256;
   const pen=c.getContext('2d',{willReadFrequently:true}),home=location(),stats={poses:0,kinds:0,expected:houseFurnitureKinds.size};
   for(const kind of houseFurnitureKinds){
    const base=home.furniture.find(f=>f.kind===kind)||{w:40,h:36};
    const id='furniture:homestead:editor-audit-'+kind;
    for(let artTurn=0;artTurn<4;artTurn++){
     const f={kind,x:64,y:96,w:base.w,h:base.h,artTurn};
     pen.clearRect(0,0,256,256);drawRefinedFurniture(pen,f);
     const pix=pen.getImageData(0,0,256,256).data,box=furnitureSelectionBounds(f);
     let l=256,t=256,r=-1,b=-1;
     for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(pix[(256*y+x)*4+3]){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
     if(Math.max(Math.abs(l-box.x),Math.abs(t-box.y),Math.abs(r+1-box.x-box.w),Math.abs(b+1-box.y-box.h))>1)throw Error('Raster bounds '+kind+' facing '+artTurn);
     const initial={...f,x:home.floors[0].x+60,y:home.floors[0].y+70};
     if(!applyPlacement(game,id,initial))throw Error('Create '+kind);
     const target=getPlacement(game,id),p={x:target.bounds.x+target.bounds.w/2,y:target.bounds.y+target.bounds.h/2};
     if(!placementTargets(game,p,'props').some(q=>q.id===id))throw Error('Pick '+kind);
     const previous=placementValue(target),next={...previous,x:previous.x+17};
     if(!applyPlacement(game,id,next)||getPlacement(game,id).x!==next.x)throw Error('Move '+kind);
     const record=placementOverride(game,id,next);
     if(!applyPlacement(game,id,previous)||getPlacement(game,id).x!==previous.x)throw Error('Undo '+kind);
     applyPlacement(game,id,null);restorePlacementOverrides(game,{[id]:record});
     if(getPlacement(game,id)?.fields.artTurn!==artTurn||getPlacement(game,id).x!==next.x)throw Error('Reload '+kind);
     applyPlacement(game,id,null);stats.poses++;
    }
    stats.kinds++;
   }
   return stats;
  },
  treePixels(id){
   const p=location().trees.find(t=>'house-tree:homestead:'+t.id===id),base=treeBase(p),c=document.createElement('canvas');
   c.width=c.height=512;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.translate(256-Math.round(base.x),460-Math.round(base.y));
   drawForestTree(ctx,p,0,game);const pix=ctx.getImageData(0,0,512,512).data;
   let hash=2166136261;for(const v of pix)hash=Math.imul(hash^v,16777619);return hash>>>0;
  },
  treeArt(id){const p=location().trees.find(f=>'house-tree:homestead:'+f.id===id);
   return {size:p.size,type:treeType(p),form:forestTreeForm(p),shape:treeStructure(p)};
  },
  game,panel,client,center,field,
  ready:()=>{const button=document.querySelector('.live-edit-toggle');return button&&!button.hidden&&!button.disabled&&!game.trainTest.preparing;},
  choose:category=>panel.querySelector('[data-category="'+category+'"]').click(),
  hold:held=>{panel.querySelector('.live-edit-options input[type=checkbox]').checked=held;},
  press:label=>[...panel.querySelectorAll('button')].find(button=>button.textContent===label||button.dataset.action===label).click(),
  fieldValue:label=>field(label)?.valueAsNumber,
  setField(label,value){const input=field(label);if(!input)throw Error('No field '+label);input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));},
  brush(id){const picker=panel.querySelector('select[aria-label="Ground material"]');picker.value=id;picker.dispatchEvent(new Event('change',{bubbles:true}));},
  surface:(x=6032)=>waterAt(game,x,4816),
  collision:()=>terrainCellAt(game,{x:6040,y:4824},null,true)?.brush,
  diameter(value){const el=panel.querySelector('[aria-label="Brush diameter"]');el.value=value;el.dispatchEvent(new Event('change'));},
  mode(value){const el=panel.querySelector('[aria-label="Collision mode"]');el.value=value;el.dispatchEvent(new Event('change'));},
  terrainFixture(){
   terrainStart={x:6032,y:4816};terrainEnd={x:6064,y:4816};
   const cells=[terrainStart,terrainEnd].map(p=>terrainCellAt(game,p).id);
   terrainBefore=game.blocked(terrainStart.x,terrainStart.y,8);
   return {cells,start:client(terrainStart.x,terrainStart.y),end:client(terrainEnd.x,terrainEnd.y),terrain:waterAt(game,terrainStart.x,terrainStart.y)};
  },
  terrainBrushes:()=>[terrainStart,terrainEnd].map(p=>terrainCellAt(game,p)?.brush),
  sameTerrainCollision:()=>waterAt(game,terrainStart.x,terrainStart.y)==='grass'&&game.blocked(terrainStart.x,terrainStart.y,8)===terrainBefore,
  groundPixel(){
   const p=client(terrainStart.x,terrainStart.y),rect=canvas.getBoundingClientRect();
   const x=Math.floor((p.x-rect.x)*canvas.width/rect.width),y=Math.floor((p.y-rect.y)*canvas.height/rect.height);
   return [...renderer.ctx.getImageData(x,y,1,1).data];
  },
  goToRug(){
   const rug=location().furniture.find(f=>f.kind==='rug'&&location().furniture.some(t=>t.kind==='table'&&t.x>=f.x&&t.x<f.x+f.w&&t.y>=f.y&&t.y<f.y+f.h));
   if(!rug)throw Error('No table over a rug in the Homestead fixture');
   Object.assign(hero,{x:rug.x+rug.w/2,y:rug.y+rug.h/2});renderer.trainScene=null;
  },
  rugFixture(){
   const home=location();
   for(const rug of home.furniture.filter(f=>f.kind==='rug')){
    const table=home.furniture.find(t=>t.kind==='table'&&t.x>=rug.x&&t.x<rug.x+rug.w&&t.y>=rug.y&&t.y<rug.y+rug.h);
    if(!table)continue;
    const r={x:rug.x+6,y:rug.y+rug.h-4},t={x:table.x+table.w*.35,y:table.y+table.h*.3},a=client(r.x,r.y),b=client(t.x,t.y);
    if(!hit(a)||!hit(b)||placementTargets(game,r,'props')[0]?.label!=='Rug'||placementTargets(game,t,'props')[0]?.label!=='Table')continue;
    return {rug:a,table:b};
   }return null;
  },
  shape(value){const el=panel.querySelector('[aria-label="Paint shape"]');el.value=value;el.dispatchEvent(new Event('change'));},
  mapPixel(){
    const p=client(6496,4800),rect=canvas.getBoundingClientRect();
    return [...renderer.ctx.getImageData(Math.floor((p.x-rect.x)*canvas.width/rect.width),Math.floor((p.y-rect.y)*canvas.height/rect.height),1,1).data];
  },
  async bands(){
    const {worldGrid}=await import('./src/live-world-grid.mjs');
    const found=new Set();
    for(const chunk of worldGrid(game.trainTest.design)?.chunks.values()||[])for(const cell of chunk.values())found.add(cell.brush);
    return ['shore','shallow','water'].every(k=>found.has(k));
  },
  zoomMap(n){
    const p=client(6032,4816);
    for(let i=0;i<n;i++)canvas.dispatchEvent(new WheelEvent('wheel',{clientX:Math.round(p.x),clientY:Math.round(p.y),deltaY:-100,cancelable:true}));
  },
  beginSample(){
    const times=controls.samples=[];
    function sample(t){if(controls.samples===times){times.push(t);requestAnimationFrame(sample);}}
    requestAnimationFrame(sample);
  },
  endSample(){
    const times=controls.samples;
    controls.samples=null;
    const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b);
    return {frames:dt.length,median:dt[Math.floor(dt.length*.5)],p95:dt[Math.floor(dt.length*.95)],worst:dt.at(-1)};
  },
  async times(n){
    controls.beginSample();
    for(let i=0;i<=n;i++)await new Promise(requestAnimationFrame);
    return controls.endSample();
  },
  atlasFits(){
   const a=client(-1152,-9728),b=client(20352,10752),box=panel.getBoundingClientRect();
   return a.x>=0&&a.y>=0&&b.x<=innerWidth&&b.y<=innerHeight&&(a.x>box.right||b.x<box.left);
  },
  remoteTable(){
   const table=location().furniture.find(f=>f.kind==='table');
   return client(table.x+table.w/2,table.y+table.h/2);
  },
  scrollOut(){
   for(let i=0;i<24;i++)canvas.dispatchEvent(new WheelEvent('wheel',{clientX:500,clientY:250,deltaY:100,cancelable:true}));
  },
  zoomRemote(){
   const target=client(9450,-2850);
   const p={x:Math.round(target.x),y:Math.round(target.y)};
   p.world=renderer.screenToWorld(p.x,p.y);
   for(let i=0;i<17;i++)canvas.dispatchEvent(new WheelEvent('wheel',{clientX:p.x,clientY:p.y,deltaY:-100,cancelable:true}));
   return p;
  },
  remotePoint:()=>client(9450,-2850),
  remoteWall:()=>terrainCellAt(game,{x:9450,y:-2850},null,true)?.brush==='block',
  goToHomestead(){
   const table=location().furniture.find(item=>item.kind==='table');
   Object.assign(hero,table?{x:table.x+table.w/2-30,y:table.y+table.h+25}:WILD_HOMESTEAD);
   renderer.trainScene=null;
  },
  goToTree(){
   const tree=location().trees[1];
   if(tree)Object.assign(hero,{x:tree.x-30,y:tree.y+55});
   renderer.trainScene=null;
  },
  furnitureFixture(){
   const home=wildHomestead(game.trainTest.design);
   for(const item of home.furniture.filter(asset=>['sofa','desk','table','chair'].includes(asset.kind))){
    const id=`furniture:homestead:${item.id}`,x=item.x+item.w/2,y=item.y+item.h/2;
    const screen=client(x,y),end=client(x+42,y+22);
    if(hit(screen)&&hit(end)&&placementTargets(game,{x,y},'props')[0]?.id===id){
     return {id,x:item.x,y:item.y,screen,end};
    }
   }
   return null;
  },
  furnitureState(id){
   const asset=wildHomestead(game.trainTest.design).furniture.find(item=>`furniture:homestead:${item.id}`===id);
   return asset?{x:asset.x,y:asset.y}:null;
  },
  treeFixture(){
   for(const prop of wildHomestead(game.trainTest.design).trees){
    const id='house-tree:homestead:'+prop.id,point={x:prop.x,y:(prop.rootY??prop.y)-25};
    if(placementTargets(game,point,'trees')[0]?.id!==id)continue;
    const screen=client(point.x,point.y);
    if(!hit(screen))continue;
    const rootY=prop.rootY??prop.y+prop.size*.35;
    return {id,x:prop.x,destination:prop.x-72,screen,collisionY:rootY-4};
   }
   return null;
  },
  treeState(id,oldX,newX,collisionY){
   const tree=wildHomestead(game.trainTest.design).trees.find(prop=>'house-tree:homestead:'+prop.id===id);
   return !!tree&&tree.x===newX&&footprintHit(tree,null,newX,collisionY,7)&&!footprintHit(tree,null,oldX,collisionY,7);
  },
  explorerClient(){
   const target=headwearTargets(game).find(subject=>subject.id===explorerId);
   if(!target||Math.hypot(target.x-hero.x,target.y-hero.y)>65)return null;
   const position=client(target.x,target.y);
   return hit(position)?position:null;
  },
  hatClient(){
   const bounds=hat()?.bounds;
   if(!bounds)return null;
   const position=client(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
   return hit(position)?position:null;
  },
  hat,
  paintedHat:()=>paintedHat,
  actualDirection:()=>DIRECTIONS[facingIndex(hero.faceX,hero.faceY)],
  controlPoint(selector){
   const element=document.querySelector(selector);
   if(!element||element.disabled)return null;
   const point=center(element);
   return element.contains(document.elementFromPoint(point.x,point.y))?point:null;
  },
  facingControls(){
   return [...panel.querySelectorAll('.live-edit-facings [data-facing]')].map(button=>({
    direction:button.dataset.facing,adjusted:button.dataset.adjusted==='true',
    reachable:!!controls.controlPoint(`[data-facing="${button.dataset.facing}"]`),
   }));
  },
  goToHatFixture(){
   Object.assign(hero,{x:6000,y:4770});
   renderer.trainScene=null;
  },
  camp:()=>getSpawn(game,campId),
  post:()=>getSpawn(game,campId+':0'),
  goToCamp(){
   const camp=getSpawn(game,campId);
   Object.assign(hero,{x:camp.x,y:camp.y-65});
   renderer.trainScene=null;
   return camp;
  },
  campInView(){
   const camp=getSpawn(game,campId),point=client(camp.x,camp.y);
   return document.elementFromPoint(point.x,point.y)===canvas;
  },
  clearCampPosts(){
   const camp=getSpawn(game,campId);
   Object.assign(hero,{x:camp.x-110,y:camp.y-68});
   renderer.trainScene=null;
  },
  campActorAtPost(){
   const post=getSpawn(game,campId+':0');
   return game.enemies.some(enemy=>enemy.wildSpawnKey===post.id&&enemy.homeX===post.x&&enemy.homeY===post.y);
  },
  diagnostics(){
   const inspect=({x,y})=>{const screen=client(x,y),element=screen&&document.elementFromPoint(screen.x,screen.y);return {x,y,screen,element:element?.id||element?.tagName};};
   return {hero:inspect(hero),camera:renderer.camera,room:hero.room,panel:panel.getBoundingClientRect().toJSON(),
    inspector:panel.querySelector('.live-edit-fields').textContent,hat:hat(),facing:controls.actualDirection(),paintedHat,
    camp:inspect(getSpawn(game,campId)),trees:location()?.trees.map(tree=>inspect(tree)),
    furniture:location()?.furniture.filter(item=>item.kind==='table').map(item=>({kind:item.kind,...inspect({x:item.x+item.w/2,y:item.y+item.h/2})})),
    preparation:game.trainTest.preparing,stream:game.trainTest.streamCoverage,visibleTrees:game.trainTest.visibleForest?.length};
  },
  loadedEdits(expect){
   const savedTerrain=[{x:6032,y:4816},{x:6064,y:4816}].map(point=>terrainCellAt(game,point));
   return savedTerrain.every((cell,index)=>cell?.id===expect.terrain[index]&&cell.brush==='stone')&&
    getSpawn(game,expect.camp).radius===100&&getSpawn(game,expect.post).x===expect.spawnX&&
    getPlacement(game,expect.tree)?.x===expect.destination&&hat('N').values.x===11&&
    getPlacement(game,expect.furniture.id)?.x===expect.furniture.x&&getPlacement(game,expect.furniture.id)?.y===expect.furniture.y;
  },
 };
 window.liveEditQA=controls;
}
