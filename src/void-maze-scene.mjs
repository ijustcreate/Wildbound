import {VOID_MAZE_ROOM,VOID_MAZE_BOUNDS,VOID_MAZE_ENTRY,VOID_MAZE_EXIT,VOID_MAZE_HALF_WALL,makeVoidMaze,voidMazeSeed,voidMazeAlpha} from './void-maze-layout.mjs';
import {dreamRealmSources} from './iri-dream.mjs';
import {drawVoidMarkedDoor,drawVoidPyramidChamber} from './void-pyramid-chamber-art.mjs';
import {drawSkeletonBoneRagdoll} from './corpse-pose.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawCastlePrompts} from './wild-castle-scene.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';
import {placePlayMap} from './play-map-layout.mjs';
import {drawTwilightMinimapFrame} from './twilight-minimap-style.mjs';

function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));}
function nearBounds(x,y,b,pad=80){return x>=b.left-pad&&x<=b.right+pad&&y>=b.top-pad&&y<=b.bottom+pad;}
function drawMazeWall(c,wall){
 const {x1,y1,x2,y2}=wall,r=VOID_MAZE_HALF_WALL,horizontal=y1===y2;
 const x=x1-r,y=y1-r,w=x2-x1+r*2,h=y2-y1+r*2;
 rect(c,'#282332',x,y,w,h);rect(c,'#5a454e',x+2,y+2,w-4,h-4);
 rect(c,'#a88a73',x+3,y+3,w-6,horizontal?5:h-6);
 rect(c,'#6b5262',x+3,y+8,w-6,h-12);
 rect(c,'#3d3046',x+3,y+h-6,w-6,3);
 const seed=Math.abs(Math.round(x*13+y*17))%29;
 for(let k=10;k<(horizontal?w:h)-7;k+=21){
  const xx=horizontal?x+k:x+5+(k+seed)%8,yy=horizontal?y+9+(k+seed)%9:y+k;
  rect(c,'#796072',xx,yy,5+(k%7),2);
  if((k+seed)%3===0){rect(c,'#49394d',xx+3,yy+2,5,3);rect(c,'#ac8e79',xx-1,yy-2,4,2);}
 }
 if(horizontal)for(let k=x+17;k<x+w-6;k+=24){
  rect(c,'#352c3a',k,y+6,2,h-13);rect(c,'#98806b',k+3,y+8,8,2);
 }else for(let k=y+14;k<y+h-6;k+=24){
  rect(c,'#342b39',x+3,k,w-6,2);rect(c,'#957c6d',x+7,k+3,6,2);
 }
}
function darkFloor(c,b){
 rect(c,'#0b0912',b.left,b.top,b.right-b.left,b.bottom-b.top);
 const x0=Math.floor(b.left/40)*40,y0=Math.floor(b.top/40)*40;
 for(let y=y0;y<b.bottom;y+=40)for(let x=x0;x<b.right;x+=40){
  const seed=(Math.abs(Math.imul(x|0,73856093)^Math.imul(y|0,19349663))%17);
  rect(c,seed%4===0?'#100c18':'#0e0b16',x+1,y+1,38,38);
  if(seed%3===0){rect(c,'#171322',x+4+seed%17,y+8+seed%13,4+seed%7,2);rect(c,'#090811',x+7+seed%17,y+10+seed%13,6,2);}
 }
}
function paintMaze(c,g,b,party){
 darkFloor(c,b);
 const layout=makeVoidMaze(voidMazeSeed(g,party[0])),lights=dreamRealmSources(g,party).filter(s=>s.kind==='lantern');
 if(lights.length){
  c.save();c.beginPath();for(const s of lights){c.moveTo(s.x+s.radius,s.y);c.arc(s.x,s.y,s.radius,0,Math.PI*2);}c.clip();
  // Dark neutral floor has no route hints; stone walls are drawn only through
  // Dreamember's world-space light clips, then normal Twilight masking applies.
  for(const w of layout.walls){
   if(w.x2<b.left-VOID_MAZE_HALF_WALL||w.x1>b.right+VOID_MAZE_HALF_WALL||w.y2<b.top-VOID_MAZE_HALF_WALL||w.y1>b.bottom+VOID_MAZE_HALF_WALL)continue;
   if(lights.some(s=>s.x>=w.x1-s.radius-30&&s.x<=w.x2+s.radius+30&&s.y>=w.y1-s.radius-30&&s.y<=w.y2+s.radius+30))drawMazeWall(c,w);
  }
  c.restore();
 }
 for(const bone of layout.bones){
  if(!nearBounds(bone.x,bone.y,b))continue;
  c.save();c.globalAlpha=lights.some(s=>Math.hypot(s.x-bone.x,s.y-bone.y)<s.radius)?.92:.24;
  drawSkeletonBoneRagdoll(c,{id:bone.id,kind:'skeleton',deathTimer:2,faceX:Math.sin(bone.angle),faceY:Math.cos(bone.angle)},null,bone,47);
  c.restore();
 }
 for(const door of [VOID_MAZE_ENTRY,VOID_MAZE_EXIT])if(nearBounds(door.x,door.y,b,150))drawVoidMarkedDoor(c,door.x,door.y+(door===VOID_MAZE_ENTRY?45:0));
}
function poly(c,color,x,y,pts){pixelPolygon(c,pts.map(([a,b])=>({x:x+a,y:y+b})),color);}
function drawBrokenSister(c,g){
 const x=8000,y=5100,lights=dreamRealmSources(g),lit=lights.some(s=>s.kind==='lantern'&&Math.hypot(s.x-x,s.y-y)<s.radius*.84);
 const shade=lit?'#8d6a29':'#38244d',face=lit?'#d5a746':'#8556bd',shine=lit?'#ffdf85':'#c18af2';
 c.save();c.fillStyle='#201727a0';c.beginPath();c.ellipse(x,y+11,43,13,0,0,Math.PI*2);c.fill();
 for(const [dx,dy,h,w] of [[-20,-7,26,20],[4,4,37,24],[27,9,16,15],[-29,18,12,10],[-5,23,12,14]]){
  poly(c,shade,x+dx,y+dy,[[0,-h],[w/2,-h*.52],[w*.35,0],[-w*.5,5],[-w*.55,-h*.7]]);
  poly(c,face,x+dx,y+dy,[[0,-h],[w/2,-h*.52],[w*.35,0],[1,-h*.33]]);
  poly(c,shine,x+dx,y+dy,[[0,-h],[w/2,-h*.52],[1,-h*.63],[-w*.55,-h*.7]]);
  if(h>20){rect(c,shine,x+dx+2,y+dy-h*.51,2,h*.24);rect(c,shade,x+dx+4,y+dy-h*.35,5,2);rect(c,shade,x+dx+8,y+dy-h*.29,2,5);}
  rect(c,face,x+dx-w/2-3,y+dy+6,4,2);
 }
 // The broken exit remains visibly choked with sandstone. No quest or usable portal.
 const sy=4974;
 poly(c,'#61503d',x,sy,[[-53,7],[-42,-1],[-30,-13],[-19,-22],[-13,-30],[12,-32],[29,-18],[37,-8],[53,6]]);
 poly(c,'#927652',x,sy,[[-46,3],[-30,-12],[-16,-24],[9,-31],[23,-19],[37,-5],[46,3]]);
 poly(c,'#b69a6d',x,sy,[[-28,-12],[-15,-25],[9,-31],[20,-22],[15,-17],[-3,-22],[-18,-13]]);
 poly(c,'#80613e',x,sy,[[8,-18],[23,-17],[37,-6],[48,4],[20,4],[3,-5]]);
 for(let k=0;k<8;k++){rect(c,'#d0b186',x-28+k*7,sy-8+(k*13%6),3+(k%4),2);}
 for(let i=0;i<35;i++){const xx=x+(i*29%80)-40,yy=sy+2-(i*11%16);rect(c,i%3?'#b69c6c':'#695339',xx,yy,3,2);}
 c.restore();
}
export function drawVoidMazeMap(renderer,g,w,h){
 const c=renderer.ctx,mw=Math.min(112,Math.max(45,w*.24)),mh=66,{x,y}=placePlayMap(renderer,w,h,mw,mh,{above:17});
 c.save();rect(c,'#171221',x,y,mw,mh);c.fillStyle='#cbb1e1';c.font='600 10px system-ui';c.textAlign='center';
 c.fillText(g.trainTest.design.activeRoom===VOID_MAZE_ROOM?'Void Maze':'Sister Chamber',x+mw/2,y+14);c.fillStyle='#89759a';
 c.fillText('Uncharted',x+mw/2,y+39);c.restore();
 drawTwilightMinimapFrame(c,x-3,y-3,mw+6,mh+6,g.trainTest.time);
}
export function drawVoidMazeScene(renderer,g,w,h,b,party,followers,promptFor){
 const c=renderer.ctx,t=g.trainTest,maze=t.design.activeRoom===VOID_MAZE_ROOM;t.preparing=false;t.streamCoverage={groundReady:true,groundPending:0};g.scenery=[];
 if(maze)paintMaze(c,g,b,party);else{drawVoidPyramidChamber(c,g,b);drawBrokenSister(c,g);drawVoidMarkedDoor(c,8000,5271);}
 renderer.drawWorldLoot(g,w,h);renderer.drawCombatGround(g,w,h);
 const real=new Map(g.players.map(p=>[p.id,p]));
 for(const a of [...party,...followers].sort((a,b)=>a.y-b.y)){
  const state=real.get(a.id)||a,alpha=voidMazeAlpha(state),size=a.size||PLAYER_RENDER_SIZE;
  if(alpha<=0)continue;
  c.save();c.globalAlpha*=alpha;
  drawActorGameplayFx(c,g,a,size,'back');renderer.animator.draw(c,a,g.time,size);drawActorGameplayFx(c,g,a,size,'front');
  if(state.voidMazeFade){
   const f=state.voidMazeFade.age;for(let i=0;i<12;i++){
    const off=(i*17%26)-13,spread=(1-alpha)*20;
    rect(c,i%3?'#7e54ac':'#c79df1',a.x+off+Math.sin(i+f*9)*spread,a.y-8-(i*11%38)-f*8,2,2);
   }
  }
  c.restore();
 }
 renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);c.restore();
 drawTwilightWorld(renderer,g,w,h);
 if(!renderer.splitChild)drawVoidMazeMap(renderer,g,w,h);
 drawCastlePrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,real.get(player.id)||player)})));
 drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
}
