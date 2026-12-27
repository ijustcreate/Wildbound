// Native host scenario from a valid isolated checkpoint, followed by actual
// keyboard jumps. strict=false lets a reviewer record the precise old defect.
export async function checkEmberMatriarchNative(qa,{capture=async()=>{},strict=true}={}){
 const {createEmberVanguardGame}=await import('../src/felix-arcade-ember-vanguard.mjs');
 const g=createEmberVanguardGame({seed:43});g.start();
 const s=g.exportSave();Object.assign(s,{stage:3,phase:'explore',camX:0,camY:116,checkpointX:188,checkpointY:183,stageTime:10,enemies:[],pods:[],loot:[],effects:[],shots:[],hostiles:[],boss:null});
 Object.assign(s.player,{x:188,y:183,vx:0,vy:0,grounded:true,inv:0});
 const checks=[];
 const ok=(name,value)=>{checks.push({name,ok:!!value});if(!value&&strict)throw Error(name)};
 ok('checkpoint written',qa.write('ember-vanguard',qa.hero,s,'AAA'));
 ok('cabinet opened',qa.open('ember-vanguard'));
 qa.dialog().querySelectorAll('.cab-front-choice')[1].click();qa.dialog().querySelector('.cab-profile-use').click();
 ok('actual title Continue opens the stage',qa.mode()==='playing');
 await new Promise(r=>setTimeout(r,200));qa.advance(1);
 await capture('before-jump');
 const input=(code,type)=>qa.dialog().dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
 input('KeyX','keydown');qa.advance(1);input('KeyX','keyup');
 qa.advance(28);await capture('first-apex');
 qa.advance(37);await capture('boss-platform');
 input('KeyX','keydown');qa.advance(1);input('KeyX','keyup');qa.advance(28);await capture('boss-jump-apex');qa.advance(37);
 const rect=qa.dialog().querySelector('canvas').getBoundingClientRect();
 ok('native canvas fits viewport',rect.width>0&&rect.height>0&&rect.left>=-1&&rect.top>=-1&&rect.right<=innerWidth+1&&rect.bottom<=innerHeight+1);
 qa.close();const saved=qa.save('ember-vanguard',qa.hero,'AAA');
 ok('boss platform reached with ordinary input',saved.stage===3&&saved.phase==='boss'&&saved.player.y===132&&saved.player.grounded&&!!saved.boss);
 ok('entire boss arena in frame',saved.camY===0&&saved.player.y-saved.camY>=74&&saved.boss.y-saved.camY-59>=45);
 return {checks,camY:saved.camY,heroY:saved.player.y,bossY:saved.boss?.y,heroScreenY:saved.player.y-saved.camY,bossScreenY:saved.boss?.y-saved.camY,rect:{x:rect.x,y:rect.y,w:rect.width,h:rect.height}};
}
