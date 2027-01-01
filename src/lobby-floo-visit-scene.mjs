import {LOBBY_BOARD,drawLobbyBoard} from './lobby-board.mjs';
import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {drawLobbyBackdrop} from './lobby-backdrop.mjs';
import {LOBBY_CHESS_TABLE,LOBBY_DESK_BELL} from './lobby-geometry.mjs';
import {LOBBY_FIREPLACE_GOAL} from './lobby-fireplace-ball.mjs';
import {LOBBY_HOP_FURNITURE} from './lobby-furniture-streak.mjs';
import {drawLobbyChessTable,drawLobbyDeskBell,drawLobbyHopFurniture,drawLobbyFireplace,drawLobbyExplorerStation} from './lobby-prop-art.mjs';
import {drawLobbyTelevision} from './lobby-tv.mjs';
import {drawFlooRune} from './floo-knowledge.mjs';
import {flooFireTint} from './digital-floo.mjs';
import {LOBBY_VISIT_FIXTURES,LOBBY_VISIT_FLOOR,LOBBY_VISIT_HEARTH,LOBBY_VISIT_NAME,LOBBY_VISIT_SCALE} from './lobby-floo-visit-layout.mjs';
import {PLAYER_RENDER_SIZE,creatureRenderSize} from './render-settings.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {drawStoragePortals} from './storage-portals.mjs';
import {flooCompanionPose} from './floo-companions.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
const tv={started:false},tvPos={x:785,y:165},station={x:635,y:165};
let ground;
function drawGround(c){
 if(!ground){ground=document.createElement('canvas');ground.width=520;ground.height=320;const p=ground.getContext('2d');
  p.fillStyle='#101619';p.fillRect(0,0,520,320);p.scale(.5,.5);drawLobbyBackdrop(p,{warm:true,pack:false});}
 c.drawImage(ground,0,0);
}
export function drawLobbyVisitMap(c){
 const f=LOBBY_VISIT_FLOOR;c.fillStyle='#101619';c.fillRect(0,0,520,320);
 c.fillStyle='#697866';c.fillRect(f.left,f.top,f.right-f.left,f.bottom-f.top);
 c.fillStyle='#5f543d';c.fillRect(f.left,f.top,250,f.bottom-f.top);
 c.fillStyle='#a58656';for(const b of LOBBY_VISIT_FIXTURES)c.fillRect(b.x,b.y,b.w,b.h);
 c.fillStyle='#725441';c.fillRect(LOBBY_VISIT_HEARTH.x-18,LOBBY_VISIT_HEARTH.y-12,36,14);
}
export function drawLobbyVisitScene(renderer,g,w,h,party,promptFor){
 const c=renderer.ctx,time=g.trainTest.time||0;
 drawGround(c);drawStoragePortals(c,g,()=>true);
 const scaled=paint=>{c.save();c.scale(LOBBY_VISIT_SCALE,LOBBY_VISIT_SCALE);paint();c.restore();};
 const objects=[
 {depth:(LOBBY_BOARD.y+LOBBY_BOARD.h)*.5,paint:()=>scaled(()=>drawLobbyBoard(c,time,g.environment||'forest'))},
 {depth:LOBBY_FIREPLACE_GOAL.y*.5,paint:()=>scaled(()=>{
  drawLobbyFireplace(c,LOBBY_FIREPLACE_GOAL,0,true,time,0,flooFireTint(g,'lobby'));
  drawFlooRune(c,LOBBY_FIREPLACE_GOAL.x+28,LOBBY_FIREPLACE_GOAL.y-43,true);
 })},
 {depth:tvPos.y*.5+10,paint:()=>scaled(()=>drawLobbyTelevision(c,tv,tvPos))},
 {depth:station.y*.5+10,paint:()=>scaled(()=>drawLobbyExplorerStation(c,station))},
 {depth:LOBBY_CHESS_TABLE.y*.5+4,paint:()=>scaled(()=>drawLobbyChessTable(c,LOBBY_CHESS_TABLE))},
 {depth:LOBBY_DESK_BELL.y*.5+4,paint:()=>scaled(()=>drawLobbyDeskBell(c,LOBBY_DESK_BELL,99))},
 ...LOBBY_HOP_FURNITURE.map(f=>({depth:(f.y+f.h)*.5,paint:()=>scaled(()=>drawLobbyHopFurniture(c,f,[],time,0,null))})),
 ...party.filter(p=>!p.room&&p.hp>0).map(p=>({depth:p.y,paint:()=>{
  c.save();c.fillStyle='#13221d66';c.beginPath();c.ellipse(p.x,p.y+2,9.5,3,0,0,7);c.fill();c.restore();
  renderer.animator.draw(c,p,g.time,PLAYER_RENDER_SIZE);
 }})),
 ];
 const seen=new Set();
 for(const owner of party.filter(p=>!p.room&&p.hp>0))for(const pet of expeditionCompanionsFor(g,owner)){
  if(!pet||pet.hp<=0||pet.hidden||seen.has(pet))continue;seen.add(pet);
  const actor=flooCompanionPose(g,pet)?.actor||pet;
  objects.push({depth:actor.y,paint:()=>renderer.animator.draw(c,actor,g.time,creatureRenderSize(pet.kind))});
 }
 objects.sort((a,b)=>a.depth-b.depth).forEach(o=>o.paint());
 c.restore();applyCinematicWorldBlur(renderer,g,w,h,party);drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();c.fillStyle='#20352ce8';c.fillRect(8,8,96,28);c.fillStyle='#ead9b6';c.textAlign='left';c.font='bold 12px system-ui';
 c.fillText(LOBBY_VISIT_NAME,14,20);c.fillStyle='#c4d3af';c.font='9px system-ui';c.fillText(g.trainTest.finalGame?'Expedition active':'Free roam',14,31);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
