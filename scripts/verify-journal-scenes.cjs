const {app, BrowserWindow} = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const out = path.resolve(process.env.WILDBOUND_VERIFY_OUTPUT || path.join(root, 'test-output', 'journal-scenes'));
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-journal-qa-')));
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
const timeout = setTimeout(() => app.exit(2), 180000);

async function verify() {
  await Promise.race([window.wildboundBoot.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Boot timeout')),25000))]);
  const requestedFrame = requestAnimationFrame;
  requestAnimationFrame = () => 0;
  await new Promise(requestedFrame);
  window.Worker = undefined;
  const load = name => import('./src/' + name + '.mjs');
  const {Game} = await load('core');
  const {Assets} = await load('assets');
  const {Renderer} = await load('render');
  const {give} = await load('items');
  const {enterWildLands} = await load('wild-lands');

  const {trainInteraction} = await load('train-test');

  const {MUSEUM_FLOOR, MUSEUM_EXHIBITS} = await load('museum-exhibits');

  const assets = new Assets();
  await assets.load();
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'width:1000px;height:690px;position:fixed;inset:0';
  document.body.append(canvas);
  const renderer = new Renderer(canvas, assets);
  renderer.splitChild = true;
  renderer.cameraFollowSpeed = 12;
  const checks = [], images = {};
  const check = (condition, label) => {
    if (!condition) throw new Error(label);
    checks.push(label);
  };
  const capture = (name, game, x, y, zoom) => {
    renderer.cameraOverride = {x, y, zoom};
    Object.assign(renderer.camera, renderer.cameraOverride);
    renderer.draw(game, .02);
    images[name] = canvas.toDataURL().split(',')[1];
  };
  const makeGame = () => {
    const game = new Game(() => .43);
    game.addPlayer('keyboard', 'Finch');
    game.addPlayer('pad:0', 'Hawthorn');
    game.start();
    game.openingBoard = false;
    game.persist = () => {};
    game.spriteLibrary = assets.library;
    return game;
  };

  const {advanceScenes,sceneFor,drawBossTitle}=await load('field-scenes');
  const {recordJournal}=await load('adventure-journal');
  const {createGameDebug}=await load('game-debug');
  const {tickHunterPets}=await load('hunter-pets');
  const g=makeGame(),[p,q]=g.players;
  g.enemies=[];g.scenery=[];g.generatedEnvironment='forest';
  advanceScenes(g,.02);
  const f=sceneFor(g).flocks[0];
  check(!!f,'Resting flock');
  capture('rest',g,f.x,f.y,3);
  capture('sparrows-native',g,f.x,f.y,1);
  const {drawSparrow}=await load('sparrow-art');
  const {drawRavenPose}=await load('raven-art');
  const sheet=document.createElement('canvas'),pen=sheet.getContext('2d');
  sheet.width=8*64*2;sheet.height=12*56*2;
  pen.fillStyle='#98a373';pen.fillRect(0,0,sheet.width,sheet.height);
  pen.scale(2,2);pen.imageSmoothingEnabled=false;
  for(let d=0;d<8;d++){
   const a=d*Math.PI/4;
   pen.save();pen.translate(d*64+32,39);
   drawRavenPose(pen,{hp:1,kind:'raven',faceX:-Math.sin(a),faceY:Math.cos(a)},.5);
   for(const [phase,t] of [['perch',0],['perch',.22],['wing_open',.07],['takeoff',.15],...Array.from({length:7},(_,i)=>['fly',(12+i+.1)/30])]){
    pen.translate(0,56);
    drawSparrow(pen,d,phase,t,0,t);
   }
   pen.restore();
  }
  images['sparrow-poses']=sheet.toDataURL().split(',')[1];
  Object.assign(q,{x:f.x-43,y:f.y+2,walking:true,moving:true,movementGait:'walk'});
  advanceScenes(g,.02);
  check(f.age==null,'Walk within 16 pixels of a ground sparrow');
  capture('close-walk',g,f.x,f.y,2);
  q.x+=4;
  advanceScenes(g,.02);
  check(f.age===0,'Second player scatters the flock');
  for(let i=0;i<7;i++){
   advanceScenes(g,i?1/30:.51);
   capture('flight-'+i,g,f.x+62,f.y-43,3);
  }
  const foragers={x:p.x+180,y:p.y};
  sceneFor(g).flocks=[foragers];
  Object.assign(p,{faceX:1,faceY:0,inventory:[{type:'fruit',qty:1}]});
  Object.assign(q,{x:p.x-70,y:p.y+45,moving:false});
  g.throwBait(p);
  for(let n=0;n<120;n++){g.time+=.025;advanceScenes(g,.025);}
  check(Math.hypot(foragers.x-g.baits[0].x,foragers.y-g.baits[0].y)<20,'Ground flock hops toward fruit');
  capture('ground-fruit',g,p.x+60,p.y,2);
  for(let n=0;n<80;n++)advanceScenes(g,.025);
  check(!g.baits.length&&foragers.age>0,'Ground birds finish their fruit and take off');
  const boss={id:452,kind:'spider',denQueen:true,boss:true,x:p.x+84,y:p.y,hp:250,maxHp:250,step:0,faceX:0,faceY:1,state:'idle',faction:'enemy'};
  g.enemies=[boss];
  check(advanceScenes(g,.03),'Boss freezes combat');
  advanceScenes(g,.85);
  capture('boss',g,p.x,p.y,1.6);drawBossTitle(renderer,g);
  images.boss=canvas.toDataURL().split(',')[1];
  check(!advanceScenes(g,2.2),'Boss releases combat');
  recordJournal(g);
  g.enemies=[{...boss,denQueen:false,boss:false,kind:'wolf'}];
  give(p.inventory,'ritual_dagger',1);
  p.x+=7;q.hp=0;recordJournal(g);
  check(g.adventureJournal.party[1].deaths===1,'Death recorded');
  const {wireBirds,wireOpacity}=await load('wire-sparrows');
  const {X,Y}=await load('maple-court');
  const street=makeGame();
  enterWildLands(street,{persistent:true,homeStart:true,finalGame:true});
  street.trainTest.preparing=false;street.openingBoard=false;
  const [walker,friend]=street.players,x=X(116),y=Y(52);
  Object.assign(walker,{x,y});Object.assign(friend,{x:x+115,y:y+58});
  street.sky.elapsed=120;
  const stepStreet=dt=>{street.time+=dt;advanceScenes(street,dt);};
  stepStreet(.01);
  check(wireBirds(street).length>=5,'Maple Court flock arrives');
  stepStreet(2.13);
  capture('wire-landing',street,x,y-38,2);
  stepStreet(1);
  const resting=wireBirds(street).filter(b=>b.phase==='perch');
  check(resting.length>=5,'Five birds settle above a pedestrian');
  const seat=resting[2];
  check(resting.every(b=>Math.abs(b.wireY-(b.y-b.z))<=1),'Foot anchors match cable raster');
  check(resting[0].wireY!==resting[4].wireY,'Feet follow the sag across the line');
  capture('wire-day',street,x,y-28,2);
  capture('wire-native',street,x,y-28,1);
  Object.assign(walker,{x:seat.x,y:seat.wireY+18,walking:true,moving:true,movementGait:'walk'});
  stepStreet(.05);
  check(wireOpacity(street,seat)<.2&&wireOpacity(street,resting[0])===1,'Only the overlapping sparrow fades');
  capture('wire-fade',street,x,y-64,2);
  Object.assign(walker,{x,y,moving:false});
  check(wireOpacity(street,seat)===1,'Opacity returns after passing');
  street.sky.elapsed=375;
  capture('wire-night',street,x,y-28,2);
  street.sky.elapsed=48;
  capture('wire-morning',street,x,y-28,2);
  Object.assign(walker,{x:seat.x,y:seat.y,jumpHeight:seat.z-24});
  stepStreet(.02);stepStreet(.48);
  check(wireBirds(street).some(b=>b.phase==='fly'),'Approaching wire height flushes the birds');
  capture('wire-depart',street,x+60,y-64,2);
  walker.jumpHeight=0;stepStreet(4);
  check(wireBirds(street).filter(b=>b.phase==='perch').length>=5,'Birds land again');
  capture('wire-resettle',street,x+260,y-28,2);
  const site=sceneFor(street);
  const feeder={x:x+90,y:y+100};
  site.flocks=[feeder];
  Object.assign(friend,feeder);
  stepStreet(.02);
  check(!site.flocks.includes(feeder)&&wireBirds(street).length===10,'Ground flock joins the spare cable');
  stepStreet(4);
  check(wireBirds(street).every(b=>b.phase==='perch'),'Both flocks settle');
  capture('wire-pair',street,x+130,y-30,1);
  Object.assign(walker,{x,y:y+50,faceX:0,faceY:1,inventory:[{type:'fruit',qty:2}]});
  friend.x=x+220;friend.y=y+205;
  street.update(.02,{keyboard:{bait:true}});
  check(street.baits.some(b=>b.type==='fruit'),'Wild Lands bait input throws real fruit');
  for(let n=0;n<120;n++)stepStreet(.025);
  check(wireBirds(street).some(b=>b.z===0),'Wire flock descends to fruit');
  capture('fruit',street,x,y+105,1.7);
  const {feedingPeck,fruitSize}=await load('sparrow-foraging');
  check(fruitSize(street.baits[0],16)<16,'The fruit gets smaller as the birds peck');
  for(let n=0;n<105&&street.baits.length;n++){
   stepStreet(.025);
   if(!images.peck&&wireBirds(street).some(b=>feedingPeck(b.mealTime,b.i)===1))
    capture('peck',street,x,y+140,3);
  }
  check(!!images.peck&&!street.baits.length,'Pecks consume the thrown fruit before its timeout');
  stepStreet(.56);
  check(wireBirds(street).some(b=>b.phase==='fly'),'Flock takes off after eating');
  capture('fed-flight',street,x,y+45,1.5);
  for(let n=0;n<120;n++)stepStreet(.025);
  check(wireBirds(street).every(b=>b.wireY!=null),'Wire birds return when fruit disappears');
  capture('fed-return',street,x+130,y-30,1);
  Object.assign(walker,{x:seat.x,y:seat.y,moving:true,walking:false,movementGait:'run'});
  stepStreet(.02);stepStreet(.65);
  check(wireBirds(street).some(b=>b.phase==='fly'),'Running below frightens wire sparrows');
  const museum=makeGame();
  enterWildLands(museum,{persistent:true});museum.trainTest.preparing=false;
  museum.trainTest.design.activeRoom=MUSEUM_FLOOR;
  const owner=museum.players[0],jewel=MUSEUM_EXHIBITS[3];
  Object.assign(owner,{x:jewel.x,y:jewel.y+24});
  check(trainInteraction(museum,owner)&&owner.ui.museumExhibit===3,'Jewel accessible');
  museum.inventoryAction(owner,'choice:0');
  check(owner.hunterPet?.kind==='beholder','Beholder joined');
  owner.x+=95;
  for(let i=0;i<40;i++)tickHunterPets(museum,.025);
  check(owner.hunterPet.x>jewel.x,'Beholder follows');
  capture('jewel',museum,jewel.x+48,jewel.y,2.4);
  museum.players.forEach((a,i)=>a.profileId=g.players[i].profileId||g.players[i].id);
  museum.adventureJournal=g.adventureJournal;
  canvas.remove();
  const debug=createGameDebug({getGame:()=>museum,events:[],items:{}});
  debug.open(document.body,owner);
  const open=document.querySelector('[data-debug=journal]');
  open.click();
  const reader=document.querySelector('.journal-reader'),paper=reader.querySelector('canvas'),buttons=reader.querySelectorAll('button');
  const frames=[];
  window.requestAnimationFrame=cb=>frames.push(cb);
  for(let i=0;i<6;i++){
   images['book-'+i]=paper.toDataURL().split(',')[1];
   const heading=['Field guide','Boss encounters','Passport','Rare finds','Secrets','Party awards'][i];
   check(paper.getAttribute('aria-label').includes(heading),heading+' displayed');
   if(i===5)break;
   buttons[1].click();
   frames.shift()?.(performance.now()+150);
   if(i===0)images.turn=paper.toDataURL().split(',')[1];
   frames.shift()?.(performance.now()+600);
  }
  const finish=()=>{frames.shift()?.(performance.now()+600);};
  buttons[0].click();finish();
  check(paper.getAttribute('aria-label').includes('Secrets'),'Previous page');
  const bounds=paper.getBoundingClientRect(),scale=Math.min(bounds.width/1000,bounds.height/680);
  paper.dispatchEvent(new MouseEvent('click',{clientX:bounds.left+bounds.width/2-230*scale,clientY:bounds.top+bounds.height/2-124*scale}));
  finish();
  check(paper.getAttribute('aria-label').includes('Field guide'),'Direct chapter selection');
  buttons[2].click();
  check(!reader.isConnected&&open.isConnected,'Returns to diagnostics');
  const journal=museum.adventureJournal;
  journal.creatures=[];
  open.click();
  const empty=document.querySelector('.journal-reader canvas');
  check(empty.getAttribute('aria-label').includes('Field guide'),'Empty chapter');
  debug.close();
  journal.creatures=Array.from({length:6},(_,n)=>({name:'Visitor '+n,detail:'Forest',art:'wolf'}));
  debug.open(document.body,owner);open.click();
  const reopened=document.querySelector('.journal-reader');
  reopened.querySelectorAll('button')[1].click();finish();
  check(reopened.querySelector('canvas').getAttribute('aria-label').includes('page 2'),'Overflow pages after reopening');
  debug.close();
  const {GameAudio} = await load('audio');
  async function sparrowLevel(name,x,sfx=1){
    const mix=new GameAudio();
    mix.ctx=new OfflineAudioContext(2,24000,24000);
    mix.unlocked=true;
    mix.buses={sfx:mix.ctx.destination};
    mix.listeners=[{x:0,y:0,hp:10}];
    mix.settings={master:1,sfx};
    await mix.play(name,{x,y:0});
    const result=await mix.ctx.startRendering();
    return result.getChannelData(1).reduce((total,value)=>total+value*value,0);
  }
  for(const name of ['sparrowChirp','sparrowPip','sparrowTrill','sparrowWings']){
    const near=await sparrowLevel(name,0),mid=await sparrowLevel(name,230);
    check(near>mid&&mid>0&&await sparrowLevel(name,500)===0&&await sparrowLevel(name,0,0)===0,
      name+' fades with distance and respects muted effects');
  }
  return {checks, images};
}

app.whenReady().then(async () => {
  fs.mkdirSync(out, {recursive: true});
  const window = new BrowserWindow({show: false, width: 1050, height: 720, webPreferences: {backgroundThrottling: false}});
  const errors = [];
  window.webContents.setAudioMuted(true);
  window.webContents.on('console-message', event => {
    if(event.level === 'error'){console.error(event.message);errors.push(event.message);}
  });
  try {
    await window.loadFile(path.join(source, 'index.html'));
    const result = await window.webContents.executeJavaScript(
      '(' + verify.toString() + ')().catch(error => ({failure: error.stack || String(error)}))'
    );
    if (result.failure) throw new Error(result.failure);
    for (const [name, bytes] of Object.entries(result.images)) fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(bytes, 'base64'));
    const report = {source, checks: result.checks, muted: window.webContents.isAudioMuted(), errors};
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(JSON.stringify(report));
    clearTimeout(timeout);
    app.exit(0);
  } catch(error) {
    console.error(error);
    app.exit(1);
  }
});
