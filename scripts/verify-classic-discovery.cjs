const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-classic-discovery-')));
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:820,webPreferences:{backgroundThrottling:false,offscreen:true}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const js=code=>w.webContents.executeJavaScript(code);
 const out=path.join(root,'test-output','classic-discovery',process.env.WILDBOUND_TEST_LABEL||'source');
 fs.mkdirSync(out,{recursive:true});
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await js('window.wildboundBoot.ready');
  await js('new Promise((resolve,reject)=>{const started=Date.now(),poll=()=>document.querySelector(\"#loading\").classList.contains(\"done\")?resolve():Date.now()-started>15000?reject(Error(\"Lobby warmup timed out\")):setTimeout(poll,100);poll()})');
  await new Promise(r=>setTimeout(r,350));
  await js('('+setup.toString()+')()');
  await new Promise(r=>setTimeout(r,500));
  fs.writeFileSync(path.join(out,'fresh-locked.png'),(await w.webContents.capturePage()).toPNG());
  await js('('+partyMenu.toString()+')()');
  await new Promise(r=>setTimeout(r,500));
  fs.writeFileSync(path.join(out,'mixed-party.png'),(await w.webContents.capturePage()).toPNG());
  const result=await js('('+startAndVerify.toString()+')()');
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));
  if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({out,result,errors}));app.exit(0);
 }catch(e){console.error(e.stack,errors);app.exit(1);}
});
async function setup(){
 const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(raf);
 const mount=wildboundPolishTest,g=mount.game,lobby=mount.playableLobby,profiles=mount.profiles;
 const {knownClassicAreas,unlockClassicArea,markWildboundPorted}=await import('./src/classic-discovery.mjs');
 const {wildsUnlocked,lobbyWildsChoice}=await import('./src/expedition-menu.mjs');
 const checks=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 g.players=[];const p=g.addPlayer('keyboard');profiles.assign(p,profiles.create('Classic UI QA'));
 g.phase='lobby';g.wildsChoice='final';g.houseWorldsEnabled=false;g.environment='forest';
 mount.show('lobby');lobby.reset();lobby.keepSelectedPlayers();document.querySelector('.lobby-landing').hidden=true;
 lobby.open(p,'environment');const panel=lobby.nodes.get(p.id);
 const openClassic=panel=>panel.querySelector('.expedition-classic').click();
 openClassic(panel);
 const mapButtons=[...panel.querySelectorAll('.expedition-map')],save=panel.querySelector('.expedition-accept');
 ok(mapButtons.length===10,'all nine Classic destinations plus Random remain visible');
 ok(mapButtons.every(b=>b.disabled&&b.getBoundingClientRect().width>0&&getComputedStyle(b).filter==='grayscale(1)'),'fresh destination cards are actually disabled and grey');
 ok(panel.querySelector('.expedition-wilds').disabled,'fresh character cannot enter free Wilds');
 ok(!panel.querySelector('.expedition-final').disabled,'Wildbound remains available');
 ok(save.disabled,'Classic cannot launch with no discoveries');
 mapButtons.find(b=>b.dataset.map==='ice').click();save.click();
 ok(lobbyWildsChoice(g)==='final'&&knownClassicAreas(p).length===0,'disabled map click cannot choose or unlock a destination');
 ok(!wildsUnlocked(g),'fresh profile is not eligible for free exploration');
 window.classicDiscoveryQA={mount,g,lobby,profiles,p,checks,ok,knownClassicAreas,unlockClassicArea,markWildboundPorted,wildsUnlocked,lobbyWildsChoice,openClassic};
}
function partyMenu(){
 const qa=classicDiscoveryQA,{g,p,lobby,profiles,ok,knownClassicAreas,unlockClassicArea,markWildboundPorted,wildsUnlocked,openClassic}=qa;
 lobby.close(p);
 markWildboundPorted(p);ok(wildsUnlocked(g),'portal departure enables free Wilds for this solo character');
 p.field.wildboundPorted=false;p.wildboundWon=true;ok(wildsUnlocked(g),'victory alone also enables free Wilds');p.wildboundWon=false;
 unlockClassicArea(p,'ice');
 const q=g.addPlayer('pad:0');profiles.assign(q,profiles.create('Classic UI Friend'));
 lobby.keepSelectedPlayers();lobby.open(q,'environment');const panel=lobby.nodes.get(q.id);openClassic(panel);
 const buttons=[...panel.querySelectorAll('.expedition-map')],ice=buttons.find(b=>b.dataset.map==='ice');
 ok(!ice.disabled&&!buttons.find(b=>b.dataset.map==='random').disabled,'a party member can select friend unlocked Classic map or Random');
 ok(buttons.filter(b=>!b.disabled).length===2,'unvisited and unshared destinations are still locked');
 ok(ice.title==='Available with your party.','shared destination has clear tooltip');
 ok(knownClassicAreas(q).length===0,'merely joining a party does not unlock the destination');
 ice.click();
 ok(ice.getAttribute('aria-pressed')==='true'&&!panel.querySelector('.expedition-accept').disabled,'mixed party can select and commit Ice');
 window.classicDiscoveryQA.q=q;
}
function startAndVerify(){
 const {g,q,p,lobby,mount,profiles,ok,knownClassicAreas}=classicDiscoveryQA;
 lobby.nodes.get(q.id).querySelector('.expedition-accept').click();
 ok(g.wildsChoice===null&&g.environment==='ice','actual lobby map selection commits the Classic destination');
 ok(knownClassicAreas(q).length===0,'map menu commit alone does not grant discovery');
 lobby.start();
 ok(g.phase==='play'&&mount.screen==='play'&&g.generatedEnvironment==='ice','actual Classic start enters the selected map');
 ok(knownClassicAreas(p).includes('ice')&&knownClassicAreas(q).includes('ice'),'both characters have Ice unlocked once they enter');
 ok(knownClassicAreas(profiles.data.heroes.find(h=>h.id===q.profileId)).includes('ice'),'party discovery persisted to friend profile through app start');
 ok(!!g.classicVictoryId||Object.keys(g).some(k=>k.toLowerCase().includes('victory')&&g[k]),'victory record still initialized');
 return {checks:classicDiscoveryQA.checks};
}

