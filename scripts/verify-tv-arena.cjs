const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const base=path.resolve(process.argv.find(arg=>arg.startsWith('--game-root='))?.slice(12)||process.env.WILDBOUND_APP_ROOT||root);
const stage=process.argv.find(arg=>arg.startsWith('--stage='))?.slice(8)||process.env.ARENA_STAGE||'source';
const out=path.join(root,'test-output/tv-arena',stage);
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1440,height:900,webPreferences:{backgroundThrottling:false}}),errors=[];win.webContents.setAudioMuted(true);
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('window.wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript(`(async()=>{
   if(window.wildboundBoot.error)throw Error(window.wildboundBoot.error);const integrated=window.verifyTvWildboundFlow();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
   const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(raf);
   const {TvWildbound,TV_BOARD_X,TV_WILDBOUND_WIDTH}=await import('./src/tv-wildbound.mjs'),{Animator}=await import('./src/animation.mjs');
   const {loadTvParallax}=await import('./src/tv-arena-parallax.mjs');await loadTvParallax();
   const {ARENA_SUBJECTS}=await import('./src/tv-arena-creatures.mjs'),{directionVector}=await import('./src/player-motion.mjs');
   const {RigStudio}=await import('./src/player-studio.mjs'),{captureLayers,releaseLayers,capturedLayers}=await import('./src/render-order.mjs');
   const {Game}=await import('./src/core.mjs'),{LobbyState,PlayableLobby}=await import('./src/playable-lobby.mjs'),{LobbyTelevision}=await import('./src/lobby-tv.mjs');
   const g=new Game(),hero=g.addPlayer('keyboard','Lumen'),state=new LobbyState(),television=new LobbyTelevision(7);state.sync(g.players);Object.assign(state.members.get(hero.id),{spawned:true,panel:null,x:785,y:165});television.join(hero.id);television.completed=true;
   const lobby=Object.create(PlayableLobby.prototype);Object.assign(lobby,{getGame:()=>g,state,television,practice:{players:g.players,stepPractice(){}},sync(){},draw(){},panels:{replaceChildren(){}},area:{querySelector:()=>({textContent:''})},root:{querySelector:()=>document.createElement('div')}});lobby.update(.016,{});
   const m=lobby.tvWildbound;m.intro=3;const p=m.players.get(hero.id),a=new Animator(),images={'integrated-tv':integrated.png},checks=[];
   const check=(name,test)=>{checks.push({name,passed:!!test});if(!test)throw Error(name);};
   check('real TV completion enters isolated arena',m instanceof TvWildbound&&g.phase==='lobby'&&hero.progress===0);
   check('actual app TV route transfers two players',integrated.players===2&&integrated.phase==='lobby');
   const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=810;const c=canvas.getContext('2d');
   const snap=(name,camera)=>{m.camera=camera;m.draw(c,canvas.width,canvas.height,a);images[name]=canvas.toDataURL();};
   snap('center-calm',TV_BOARD_X-480);Object.assign(p,{x:TV_BOARD_X,y:437,face:1});m.step(.016,{[hero.id]:{attack:true}});const waveSize=m.waveQueue.length;check('board strike queues the previewed encounter',waveSize>=4&&waveSize<=6&&m.enemies.length===0);snap('board-roll',m.camera);
   for(let i=0;i<115;i++)m.step(.05,{});check('both opening enemy types emerge from alcoves',new Set(m.enemies.map(e=>e.kind)).size===2&&m.enemies.length===waveSize);snap('center-wave',TV_BOARD_X-480);snap('west-route',0);snap('east-route',TV_WILDBOUND_WIDTH-960);
   const {startEncounter}=await import('./src/tv-arena-run.mjs');
   const {BOSSES,currentBoss}=await import('./src/tv-bosses.mjs');
   for(const [index,def] of BOSSES.entries()){
    const trial=new TvWildbound([{id:1,name:'Lumen'},{id:2,name:'Scout'}],42);
    Object.assign(trial,{intro:3,rollsTaken:2,bossCount:index});
    const [one,two]=trial.players.values();
    Object.assign(one,{x:1440,invulnerable:200});Object.assign(two,{x:1525,invulnerable:200});
    startEncounter(trial,6,1);
    trial.lastRoll=6;trial.rollView={elapsed:1.4,dice:[6],total:6,startProgress:0,tossSeed:.33,playerId:1};
    const shot=(label,w=1440)=>{canvas.width=w;canvas.height=w*9/16;trial.camera=960;trial.draw(c,w,canvas.height,a);images[def.id+'-'+label]=canvas.toDataURL();};
    shot('roll');trial.rollView=null;
    const advance=()=>trial.step(1/60,{});
    for(let i=0;i<75;i++)advance();
    const boss=currentBoss(trial);
    check(def.id+' arrives with co-op health',boss?.boss.id===def.id&&boss.hp===24);
    for(let phase=1;phase<=3;phase++){
     const attacks=new Set();
     for(let i=0;i<800;i++){
      advance();
      if(boss.state==='warn'&&boss.timer>.35&&!attacks.has(boss.attack.kind)){
       shot(phase+'-'+boss.attack.kind+'-warn',phase===2?640:1440);
       attacks.add(boss.attack.kind);
      }
      if(boss.state==='strike'&&boss.timer>boss.duration*.45&&boss.timer<=boss.duration*.45+1/60){
       shot(phase+'-'+boss.attack.kind);
       if(attacks.size===new Set(def.patterns[phase-1]).size)break;
      }
     }
     check(def.id+' phase '+phase+' attack cycle',boss.stage===phase&&attacks.size===new Set(def.patterns[phase-1]).size);
     trial.damageEnemy(boss,100);
     for(let i=0;i<12;i++)advance();
     shot('break-'+phase);
    }
    check(def.id+' defeated without hostile remnants',!boss.alive&&!trial.projectiles.some(s=>s.source===boss.id&&!s.friendly));
   }
   canvas.width=1440;canvas.height=810;
   const lineup=new TvWildbound([{id:1,name:'Scout'}],42);lineup.intro=3;
   const kinds=['bramblecap','mossback','sporecap','thornwing','vaultnut','lanternwing'];
   const sheet=document.createElement('canvas');sheet.width=960;sheet.height=1188;
   const sc=sheet.getContext('2d');
   for(const [i,kind] of kinds.entries()){
    const foe=lineup.spawnAt({x:1060+i*150,y:437,face:1},kind);
    Object.assign(foe,{emerging:0,grounded:true});
   }
   for(let f=0;f<18;f++){
    for(const e of lineup.enemies){e.stride=f*3;e.face=f<9?1:-1;}
    lineup.time=f/16;lineup.draw(c,1440,810,a);
    sc.drawImage(canvas,0,561,1440,99,0,f*66,960,66);
    if(!f)images['creature-lineup']=canvas.toDataURL();
   }
   images['creature-motion']=sheet.toDataURL();
   for(const [roll,kind] of [[2,'vaultnut'],[4,'lanternwing']]){
    const wave=new TvWildbound([{id:1,name:'Scout'}],42);wave.intro=3;wave.rollsTaken=1;
    Object.assign(wave.players.get(1),{x:1340,y:317,invulnerable:10});
    startEncounter(wave,roll,1);
    wave.rollView={elapsed:1.3,dice:[roll],total:roll,startProgress:0,tossSeed:.3,playerId:1};wave.lastRoll=roll;
    wave.draw(c,1440,810,a);images[kind+'-roll']=canvas.toDataURL();wave.rollView=null;
    check(kind+' is on the event table',wave.waveQueue[0].kind===kind);
    for(let f=0;f<250;f++){
     wave.step(1/60,{});
     if([115,151,190,232].includes(f)){wave.camera=960;wave.draw(c,1440,810,a);images[kind+'-'+f]=canvas.toDataURL();}
    }
    check(kind+' emerges into play',wave.enemies.some(e=>e.kind===kind&&e.emerging===0));
   }
   const altar=new TvWildbound([{id:1,name:'Lumen'},{id:2,name:'Scout'}],7);altar.intro=3;altar.progress=23;
   Object.assign(altar.players.get(1),{x:1440});
   Object.assign(altar.players.get(2),{x:1536});
   altar.draw(c,1440,810,a);images['altar-party']=canvas.toDataURL();
   check('altar display preserves party progress',altar.progress===23&&altar.players.size===2);
   canvas.width=2880;canvas.height=540;m.camera=960;m.draw(c,2880,540,a);images['full-arena']=canvas.toDataURL();canvas.width=1440;canvas.height=810;
   m.enemies=[];m.roundState='idle';m.encounter=null;m.roundObjects=[];m.hazards=[];const t=m.tubes[0];Object.assign(p,{x:t.x,y:t.y,grounded:true,vx:0,vy:0,tubeCooldown:0,lootHeld:false});m.rollView=null;m.step(.05,{[hero.id]:{loot:true}});check('interact begins tube travel',!!p.tubeTransit);for(let i=0;i<17;i++)m.step(.05,{});const target=m.tubes.find(s=>s.id===t.pair);check('tube arrives on paired upper lip without depth motion',p.x===target.x&&Math.abs(p.y-target.y)<1&&p.grounded);snap('tube-arrival',0);
   Object.assign(p,{x:TV_BOARD_X,y:437,vx:0,vy:0,grounded:true,lootHeld:false});m.step(.05,{[hero.id]:{up:true,down:true}});check('up/down cannot move actor into depth',p.x===TV_BOARD_X&&p.y===437);
   for(const [label,start,end]of [['floor-to-bridge',437,317],['bridge-to-crown',317,197]]){
    Object.assign(p,{x:TV_BOARD_X,y:start,grounded:true,vy:0,jumpHeld:false});let highest=start;
    for(let i=0;i<84;i++){m.step(1/60,{[hero.id]:{jump:true}});highest=Math.min(highest,p.y);}
    check(label+' real input passes the overhead platform and lands',highest<end&&p.y===end&&p.grounded);snap(label,TV_BOARD_X-480);
    m.step(1/60,{});
   }
   Object.assign(p,{x:TV_BOARD_X,y:197,grounded:true,vy:0,jumpHeld:false});let topHead=999,lowestFoot=197,groundBottom=0;
   for(let i=0;i<84;i++){
    m.step(1/60,{[hero.id]:{jump:true}});m.draw(c,1440,810,a);
    topHead=Math.min(topHead,(p.y-58)*m.arenaZoom+m.verticalOffset);
    groundBottom=Math.max(groundBottom,437*m.arenaZoom+m.verticalOffset);
    if(p.y<lowestFoot){lowestFoot=p.y;images['upper-jump-headroom']=canvas.toDataURL();}
   }
   check('upper jump keeps the full player below the header',topHead>=56);
   check('upper jump keeps the ground lane on screen',groundBottom<=438);
   Object.assign(p,{x:800,y:149,grounded:true,vy:0,jumpHeld:false});let tubeHead=999,tubePeak=149;
   for(let i=0;i<84;i++){
    m.step(1/60,{[hero.id]:{jump:true}});m.draw(c,1440,810,a);tubeHead=Math.min(tubeHead,(p.y-58)*m.arenaZoom+m.verticalOffset);
    if(p.y<tubePeak){tubePeak=p.y;images['upper-tube-jump-headroom']=canvas.toDataURL();}
   }
   check('jumping off the highest tube keeps the player visible',tubeHead>=56);
   check('highest tube jump lands back on its lip',p.y===149&&p.grounded);
   for(const [label,x,dir]of [['west-ascent',380,1],['east-ascent',2500,-1],['west-arena-ascent',1130,-1],['east-arena-ascent',1750,1]]){
    Object.assign(p,{x,y:317,grounded:true,vy:0,jumpHeld:false});
    for(let i=0;i<84;i++)m.step(1/60,{[hero.id]:{jump:true,right:dir===1,left:dir===-1}});
    check(label+' climbs with normal walking input',p.y===197&&p.grounded);snap(label,Math.max(0,Math.min(1920,p.x-480)));
   }
   for(const [i,b] of m.blooms.entries()){
    const dir=i?1:-1,run=(count,input)=>{for(let j=0;j<count;j++)m.step(1/60,{[hero.id]:input});};
    Object.assign(p,{x:b.x,y:b.y,vy:0,grounded:true,jumpHeld:false});
    run(1,{});snap('bloom-'+i,m.camera);
    run(96,{jump:true});check('bloom reaches canopy '+i,p.y===197&&p.grounded);
    const move={left:dir<0,right:dir>0};run(48,move);run(60,{...move,jump:true});run(54,move);
    check('crown beacon lit '+i,m.beacons[i].lit);snap('beacon-'+i,m.camera);
    run(29,{jump:true});snap('crown-peak-'+i,m.camera);
    check('crown apex keeps head and floor visible '+i,(p.y-58)*m.arenaZoom+m.verticalOffset>=56&&437*m.arenaZoom+m.verticalOffset<=438);
   }
   const turtle=m.spawnAt({x:1400,y:437,face:1},'mossback');turtle.emerging=0;turtle.speed=0;Object.assign(p,{x:1400,y:398,vy:180,grounded:false,invulnerable:0});m.step(.03,{});check('Mossback stomp retracts and bounces',turtle.shell&&p.vy<0);Object.assign(p,{x:1365,y:437,vy:0,grounded:true,face:1});m.attack(p);check('strike launches retracted shell',turtle.shellSpeed===300);
   canvas.width=640;canvas.height=360;snap('small-window',TV_BOARD_X-480);canvas.width=1440;canvas.height=810;
   const duo=new TvWildbound([{id:1,name:'Scout'},{id:2,name:'Ember'}],42);duo.intro=3;
   Object.assign(duo.players.get(1),{x:120,y:116});
   Object.assign(duo.players.get(2),{x:485,y:437});
   for(let i=0;i<29;i++)duo.step(1/60,{1:{jump:true},2:{dash:i===0,right:true}});
   duo.draw(c,1440,810,a);images['party-jump']=canvas.toDataURL();
   check('floor ally remains in view on crown jump',duo.players.get(2).x<duo.visibleRight&&duo.players.get(2).y*duo.arenaZoom+duo.verticalOffset<=438);
   // Native assembled views and every animation action, including the bent/fallen pose.
   canvas.width=1280;canvas.height=560;c.fillStyle='#203632';c.fillRect(0,0,1280,560);c.textAlign='left';c.font='18px monospace';
   for(const [row,kind]of ['bramblecap','mossback'].entries()){
    c.fillStyle='#ead9a8';c.fillText(kind.toUpperCase()+' · DRAFT NATIVE RIG',20,30+row*260);
    for(let d=0;d<8;d++){const [faceX,faceY]=directionVector(d),x=80+d*155,y=150+row*260;a.draw(c,{kind,sprite:kind,x,y,faceX,faceY,animationAction:'walk',playerFrame:3,hp:2},0,96);a.draw(c,{kind,sprite:kind,x,y:y+56,faceX,faceY,animationAction:'walk',playerFrame:3,hp:2},0,48);c.fillText(String(d),x-4,y+82);}
   }images['eight-directions']=canvas.toDataURL();
   canvas.width=1400;canvas.height=620;c.fillStyle='#203632';c.fillRect(0,0,1400,620);
   for(const [row,kind]of ['bramblecap','mossback'].entries())for(const [col,action]of Object.keys(ARENA_SUBJECTS[kind].data.clips).entries()){
    const x=56+col*106,y=125+row*290;c.fillStyle='#ead9a8';c.font='11px monospace';c.fillText(action,x-30,y+45);a.draw(c,{kind,sprite:kind,x,y,faceX:1,faceY:0,animationAction:action,playerFrame:7,hp:2},0,70);
    for(let f=0;f<4;f++)a.draw(c,{kind,sprite:kind,x:x-30+f*20,y:y+110,faceX:1,faceY:0,animationAction:action,playerFrame:f*4,hp:2},0,30);
   }images['animation-actions']=canvas.toDataURL();
   const host=document.createElement('div');document.body.append(host);const studio=new RigStudio(async()=> 'QA isolated save');studio.setSubject('bramblecap');studio.mount(host);studio.playing=false;
   for(const [kind,s]of Object.entries(ARENA_SUBJECTS)){
    studio.setSubject(kind);studio.mount(host);studio.playing=false;studio.animate(0);
    for(let d=0;d<8;d++){const [faceX,faceY]=directionVector(d);c.resetTransform();c.clearRect(0,0,1400,620);c.save();c.translate(128,128);captureLayers(s.data);try{s.draw(c,{faceX,faceY,animationAction:'idle',playerFrame:0},0);}finally{releaseLayers(s.data);c.restore();}check(kind+' view '+d+' has capturable editable pixels',capturedLayers(s.data,d).some(p=>p.sprite.pixels.some(Boolean)));}
   }
   canvas.width=1440;canvas.height=810;m.camera=TV_BOARD_X-480;
   for(const kind of ['tv_ruin_tile','tv_travel_tube','tv_board_altar','tv_fern','tv_torch']){
    const s=ARENA_SUBJECTS[kind],original=structuredClone(s.data),edited=structuredClone(s.data);
    m.draw(c,1440,810,a);const before=c.getImageData(0,0,1440,810).data;
    for(const views of Object.values(edited.boneSprites||{}))for(const sprite of Object.values(views))if(sprite?.palette)sprite.palette=sprite.palette.map((color,i)=>i?'#ff00ff':color);
    s.replace(edited);m.draw(c,1440,810,a);const after=c.getImageData(0,0,1440,810).data;let changed=0;for(let i=0;i<before.length;i+=4)if(before[i]!==after[i]||before[i+1]!==after[i+1]||before[i+2]!==after[i+2])changed++;
    s.replace(original);check(kind+' saved pixel edits appear in the real arena',changed>5);
   }
   studio.livePreview?.dispose();studio.resizeObserver?.disconnect();host.remove();m.finish();canvas.width=1440;canvas.height=810;snap('victory',m.camera);check('party chest remains available',m.victoryRewards.length>0);
   return {checks,images,wave:m.wave,subjects:Object.keys(ARENA_SUBJECTS)};
  })().catch(e=>({error:e.stack}))`);
  if(result.error)throw Error(result.error);
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete result.images;
  fs.writeFileSync(path.join(out,'integrated-ui.png'),(await win.webContents.capturePage()).toPNG());
  if(fs.existsSync(path.join(out,'failure.txt')))fs.unlinkSync(path.join(out,'failure.txt'));
  result.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));win.destroy();app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'failure.txt'),String(e.stack||e));console.error(e);win.destroy();app.exit(1);}
});
