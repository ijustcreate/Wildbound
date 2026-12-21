const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=process.env.WILDBOUND_VERIFY_APP||path.resolve(__dirname,'..');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wilds-gate-')));
app.commandLine.appendSwitch('mute-audio');
async function verify(){
 await window.wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs');
 const {Profiles}=await import('./src/profiles.mjs');
 const {PlayableLobby}=await import('./src/playable-lobby.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs');
 const {lobbyWildsChoice}=await import('./src/expedition-menu.mjs');
 const check=(value,msg)=>{if(!value)throw Error(msg)};
 const profiles=new Profiles();
 const {onCourt}=await import('./src/maple-court.mjs');
 const make=()=>new Game(()=>.1,{deferWorld:true});
 let game=make(),player=game.addPlayer('keyboard');
 const winner=profiles.create('Fern');
 profiles.assign(player,winner);
 const root=document.getElementById('lobby');
 root.classList.remove('hidden');
 const lobby=new PlayableLobby({root,game:()=>game,profiles,start(){},sound(){}});
 function open(){
  lobby.reset();lobby.sync();
  Object.assign(lobby.state.members.get(player.id),{spawned:true,panel:null});
  lobby.open(player,'environment');
  return lobby.nodes.get(player.id);
 }
 let panel=open(),button=panel.querySelector('.expedition-wilds');
 button.click();
 check(button.disabled&&panel.querySelector('.expedition-final').getAttribute('aria-pressed')==='true','New hero selected The Wilds');
 panel.expeditionNavigate({y:1});panel.expeditionNavigate({y:1,accept:true});
 check(button.getAttribute('aria-pressed')==='false','Controller selected locked mode');
 lobby.close(player);
 window.Worker=undefined;
 game.persist=()=>profiles.capture(game);
 check(enterWildLands(game,{persistent:true,homeStart:true,finalGame:true}).ok,'Start Wildbound');
 const t=game.trainTest,b=wildHomesteadBoardTable(t.design);
 t.finalGame.neighborhood=false;t.finalGame.opened=true;
 Object.assign(player,{x:b.x+32,y:b.y+56});
 const run=(n,held=false)=>{while(n--)game.update(.05,held?{keyboard:{interact:true}}:{});};
 run(1,true);run(1);
 const s=t.homesteadBoard;
 Object.assign(s.pawns[0],{progress:47,boardProgress:47});
 Object.assign(s,{roll:null,rollCooldown:0,locked:true,turn:0,turnOrder:[player.id]});
 run(1,true);run(86);
 check(s.finale&&!winner.wildboundWon,'Premature unlock');
 run(25,true);
 check(winner.wildboundWon,'Victory did not persist');
 run(36);
 check(onCourt(t)&&t.homeChest,'Maple Court or treasure missing');
 await profiles.savePromise;
 const loaded=await new Profiles().load();
 game=make();player=game.addPlayer('keyboard');
 loaded.assign(player,loaded.data.heroes.find(h=>h.id===winner.id));
 panel=open();button=panel.querySelector('.expedition-wilds');
 check(!button.disabled,'Winner locked');
 button.click();panel.querySelector('.expedition-accept').click();
 check(lobbyWildsChoice(game)==='wilds','Winner cannot commit The Wilds');
 panel=open();panel.querySelector('.expedition-wilds').click();
 profiles.assign(player,profiles.create('Alder'));
 lobby.sync();panel=lobby.nodes.get(player.id);
 check(lobbyWildsChoice(game)==='final'&&panel.querySelector('.expedition-wilds').disabled,'Second character inherited access');
 return 'Fresh lock, navigation, board victory, Maple Court, profile reload and character switch passed';
}
app.on('window-all-closed',()=>{});
app.whenReady().then(async()=>{
 for(const [width,height] of [[1000,720],[760,480]]){
  const win=new BrowserWindow({show:false,width,height});
  win.webContents.setAudioMuted(true);
  await win.loadFile(path.join(root,'index.html'));
  console.log(width,await win.webContents.executeJavaScript('('+verify.toString()+')()'));
  win.destroy();
 }
 app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});
