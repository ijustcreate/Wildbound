import {VOID_MAZE_ROOM,VOID_MAZE_BOUNDS,VOID_MAZE_ENTRY,VOID_MAZE_EXIT,VOID_MAZE_HALF_WALL,makeVoidMaze,voidMazeSeed,voidMazeAlpha} from './void-maze-layout.mjs';
import {dreamRealmSources} from './iri-dream.mjs';
import {drawVoidMarkedDoor,drawVoidPyramidChamber} from './void-pyramid-chamber-art.mjs';
import {drawSkeletonBoneRagdoll} from './corpse-pose.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawCastlePrompts} from './wild-castle-scene.mjs';
import {drawSisterSand,drawSisterPrismGround,drawSisterPrism} from './void-sister-chamber-art.mjs';
import {drawDreamRefraction,visibleDreamLights} from './dreamember-render.mjs';
import {paintActorAO} from './ambient-occlusion.mjs';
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
export function drawVoidMazeMap(renderer,g,w,h){
 const c=renderer.ctx,mw=Math.min(112,Math.max(45,w*.24)),mh=66,{x,y}=placePlayMap(renderer,w,h,mw,mh,{above:17});
 const maze=g.trainTest.design.activeRoom===VOID_MAZE_ROOM;
 c.save();rect(c,maze?'#171221':'#312a20',x,y,mw,mh);c.fillStyle=maze?'#cbb1e1':'#ead7af';c.font='600 10px system-ui';c.textAlign='center';
 c.fillText(g.trainTest.design.activeRoom===VOID_MAZE_ROOM?'Void Maze':'Sister Chamber',x+mw/2,y+14);c.fillStyle=maze?'#89759a':'#b5a078';
 c.fillText('Uncharted',x+mw/2,y+39);c.restore();
 if(maze)drawTwilightMinimapFrame(c,x-3,y-3,mw+6,mh+6,g.trainTest.time);else{c.save();c.strokeStyle='#bfa36d';c.lineWidth=2;c.strokeRect(x-2,y-2,mw+4,mh+4);c.restore();}
}
export function drawVoidMazeScene(renderer,g,w,h,b,party,followers,promptFor){
 const c=renderer.ctx,t=g.trainTest,maze=t.design.activeRoom===VOID_MAZE_ROOM;t.preparing=false;t.streamCoverage={groundReady:true,groundPending:0};g.scenery=[];
 if(maze)paintMaze(c,g,b,party);else{drawVoidPyramidChamber(c,g,b,{ordinary:true});drawSisterSand(c);drawSisterPrismGround(c,g.time);drawVoidMarkedDoor(c,8000,5271,{ordinary:true});}
 renderer.drawWorldLoot(g,w,h);renderer.drawCombatGround(g,w,h);
 const real=new Map(g.players.map(p=>[p.id,p]));
 // The sister room is a local ordinary visual refuge, not a gameplay realm transition.
 const originalView=renderer.animator.twilightReality;if(!maze)renderer.animator.twilightReality=null;
 const subjects=[...party,...followers].map(a=>({a,depth:a.y}));if(!maze)subjects.push({depth:5108,prism:true});
 for(const subject of subjects.sort((a,b)=>a.depth-b.depth)){
  if(subject.prism){drawSisterPrism(c,g.time);continue;}
  const a=subject.a;
  const state=real.get(a.id)||a,alpha=voidMazeAlpha(state),size=a.size||PLAYER_RENDER_SIZE;
  if(alpha<=0)continue;
  c.save();c.globalAlpha*=alpha;
  if(!maze&&g.liveEditView?.shadows!==false)paintActorAO(c,a,size,{},'stone');
  drawActorGameplayFx(c,g,a,size,'back');renderer.animator.draw(c,a,g.time,size);drawActorGameplayFx(c,g,a,size,'front');
  if(state.voidMazeFade){
   const f=state.voidMazeFade.age;for(let i=0;i<12;i++){
    const off=(i*17%26)-13,spread=(1-alpha)*20;
    rect(c,i%3?'#7e54ac':'#c79df1',a.x+off+Math.sin(i+f*9)*spread,a.y-8-(i*11%38)-f*8,2,2);
   }
  }
  c.restore();
 }
 renderer.animator.twilightReality=originalView;
 renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);c.restore();
 if(maze)drawTwilightWorld(renderer,g,w,h);
 else drawDreamRefraction(c,visibleDreamLights(renderer.camera,w,h,dreamRealmSources(g,party).filter(s=>s.kind==='lantern')),g.time||0);
 if(!renderer.splitChild)drawVoidMazeMap(renderer,g,w,h);
 drawCastlePrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,real.get(player.id)||player)})));
 drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
}
