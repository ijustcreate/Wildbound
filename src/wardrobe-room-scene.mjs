import {paintActorAO,paintAORoomRim} from './ambient-occlusion.mjs';
import {drawWardrobeRoomGround,drawWardrobeRoomForeground,drawWardrobeRoomSwitch,drawWardrobeSouthDoor} from './wardrobe-room-art.mjs';
import {drawWardrobeFloorLoot} from './wardrobe-loot-art.mjs';
import {WARDROBE_ROOM_FLOOR,WARDROBE_DOOR_DEPTH,WARDROBE_SWITCH_DEPTH,WARDROBE_SOUTH_DOOR_DEPTH} from './wardrobe-room-layout.mjs';
import {wardrobeLucyLocation,drawWardrobeLucy,drawWardrobeLucyEmote} from './wardrobe-lucy.mjs';
import {wardrobeClockText} from './wardrobe-room-runtime.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawPortalFlash} from './portal-transition.mjs';

export function drawWardrobeScene(renderer,g,w,h,bounds,party,promptFor){
 const c=renderer.ctx;
 drawWardrobeRoomGround(c,g,bounds);
 if(g.liveEditView?.shadows!==false)paintAORoomRim(c,WARDROBE_ROOM_FLOOR,{depth:12,material:'wood'});
 renderer.drawWorldLoot(g,w,h);drawWardrobeFloorLoot(c,g,bounds);
 const subjects=[
  {depth:WARDROBE_DOOR_DEPTH,paint:()=>drawWardrobeRoomForeground(c,g,bounds)},
  {depth:WARDROBE_SWITCH_DEPTH,paint:()=>drawWardrobeRoomSwitch(c,g,bounds)},
  {depth:WARDROBE_SOUTH_DOOR_DEPTH,paint:()=>drawWardrobeSouthDoor(c,g,bounds)},
  {depth:wardrobeLucyLocation(g).y,paint:()=>drawWardrobeLucy(c,g,renderer.animator)},
  ...party.filter(p=>p.hp>0).map(p=>({depth:p.y,paint:()=>{
   if(g.liveEditView?.shadows!==false)paintActorAO(c,p,PLAYER_RENDER_SIZE,{},'wood');
   c.save();c.fillStyle='rgba(42,33,22,.22)';c.beginPath();c.ellipse(p.x,p.y+2,10,3.4,0,0,Math.PI*2);c.fill();c.restore();
   renderer.animator.draw(c,p,g.time,PLAYER_RENDER_SIZE);
  }}))
 ].sort((a,b)=>a.depth-b.depth);
 for(const q of subjects)q.paint();
 drawWardrobeLucyEmote(c,g,bounds);
 c.restore();
 drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 // Use the familiar existing room-title treatment plus the local clock; this
 // replaces the expedition map, not a new overlay panel.
 c.save();c.fillStyle='#2e2d3de8';c.fillRect(12,10,120,26);c.fillRect(w-78,10,66,26);
 c.fillStyle='#fae2ba';c.font='bold 12px system-ui';c.textAlign='left';c.fillText('Wardrobe room',20,27);
 c.textAlign='center';c.fillText(wardrobeClockText(g),w-45,27);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
