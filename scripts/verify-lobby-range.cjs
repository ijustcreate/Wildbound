const {app,BrowserWindow}=require('electron');const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'range-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:1580,height:1000});win.webContents.setAudioMuted(true);await win.loadFile(path.join(root,'index.html'));
 const png=await win.webContents.executeJavaScript(`(async()=>{
 const {Game}=await import('./src/core.mjs');const {PlayableLobby}=await import('./src/playable-lobby.mjs');const g=new Game(),p=g.addPlayer('keyboard');p.profileId='test';
 const root=document.createElement('div');root.innerHTML='<div class="party-heading"><h1></h1></div><div class="party-help"></div><div id="player-slots"></div><div id="party-status"></div>';document.body.append(root);
 const lobby=new PlayableLobby({root,game:()=>g,profiles:{data:{heroes:[]}},start:()=>{},sound:()=>{}});lobby.state.sync(g.players);const s=lobby.state.members.get(p.id);Object.assign(s,{spawned:true,panel:null,x:98,y:132});
 lobby.update(.05,{keyboard:{lobbyInteract:true}});if(!lobby.practice.targetsMoving||s.panel)throw Error('Lever did not start targets');lobby.update(.05,{keyboard:{lobbyInteract:true}});if(!lobby.practice.targetsMoving)throw Error('Held button retriggered');lobby.update(.05,{});lobby.update(.05,{keyboard:{lobbyInteract:true}});if(lobby.practice.targetsMoving)throw Error('Lever did not stop targets');
 if(lobby.interactionFor(p)?.id!=='target-lever')throw Error('Wrong prompt');
 const actor=lobby.practice.players[0];
 function stand(x,y){
   for(const member of [s,actor])Object.assign(member,{x,y});
   lobby.update(.05,{});
 }
 await lobby.difficultyArt.decode();
 stand(335,170);
 if(lobby.interactionFor(p)?.id!=='floo-witch')throw Error('Missing wizard prompt');
 lobby.draw();
 const wizard=lobby.canvas.toDataURL('image/png').split(',')[1];
 lobby.update(.05,{keyboard:{lobbyInteract:true}});
 if(s.panel!=='floo-witch')throw Error('Wizard dialogue did not open');
 lobby.close(p);
 stand(390,432);
 if(lobby.practice.blocked(390,432)||lobby.interactionFor(p)?.id==='chess-table')throw Error('Old table still active');
 for(const [x,y,id] of [[286,609,'desk-bell'],[625,588,'environment'],[465,590,'chess-table']]){
   stand(x,y);
   if(lobby.practice.blocked(x,y)||lobby.interactionFor(p)?.id!==id)throw Error('Unreachable '+id);
 }
 if(!lobby.practice.blocked(52,118)||!lobby.practice.blocked(465,566))throw Error('Missing prop collision');
 for(let x=408;x<=522;x+=6)if(lobby.practice.blocked(x,599))throw Error('Blocked walkway below chess');
 stand(398,550);
 if(lobby.interactionFor(p)?.id!=='chess-table')throw Error('Chess prompt missing');
 lobby.draw();
 const shot=lobby.canvas.toDataURL('image/png').split(',')[1];
 lobby.update(.05,{keyboard:{lobbyInteract:true}});
 if(!document.querySelector('#wildbound-chess[open]'))throw Error('Chess did not open');
 return {shot,wizard};})()`);
 fs.writeFileSync(path.join(out,'lobby-range.png'),Buffer.from(png.shot,'base64'));fs.writeFileSync(path.join(out,'lobby-wizard.png'),Buffer.from(png.wizard,'base64'));console.log('Lobby constructor, lever edges, target toggling, wizard dialogue, bottom walkway and chess access passed.');app.exit(0);
}).catch(e=>{console.error(e);app.exit(1);});
