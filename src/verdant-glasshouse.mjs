import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {VERDANT_ROOM,VERDANT_NAME,VERDANT_BOUNDS,VERDANT_FLOOR,VERDANT_POND,VERDANT_ISLAND,VERDANT_BRIDGES,VERDANT_BEDS,VERDANT_TREE,VERDANT_CASCADE,VERDANT_HEARTH,VERDANT_SPAWNS,verdantBlocked} from './verdant-glasshouse-layout.mjs';
import {prepareVerdantArt,drawVerdantWater,drawVerdantFloo,verdantCritters} from './verdant-glasshouse-art.mjs';
import {PLAYER_RENDER_SIZE,actorRenderSize} from './render-settings.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {flooCompanionPose} from './floo-companions.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawStoragePortals} from './storage-portals.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
const shape=(c,s,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(s.x,s.y,s.rx,s.ry,0,0,Math.PI*2);c.fill();};
function drawMap(c){
 const f=VERDANT_FLOOR,h=VERDANT_HEARTH;
 c.fillStyle='#203a37';c.fillRect(0,0,780,560);c.fillStyle='#70a6a4';c.fillRect(29,26,722,136);c.fillStyle='#a3a183';c.fillRect(f.left,f.top,f.right-f.left,f.bottom-f.top);
 shape(c,{...VERDANT_POND,rx:VERDANT_POND.rx+6,ry:VERDANT_POND.ry+5},'#808b74');shape(c,VERDANT_POND,'#287f87');shape(c,VERDANT_ISLAND,'#92a76b');
 shape(c,{x:VERDANT_TREE.x,y:VERDANT_TREE.y,rx:25,ry:13},'#445735');
 c.fillStyle='#736244';for(const q of VERDANT_BRIDGES)c.fillRect(q.left,q.top,q.right-q.left,q.bottom-q.top);
 c.fillStyle='#476443';for(const b of VERDANT_BEDS)c.fillRect(b.x,b.y,b.w,b.h);
 c.fillStyle='#698c80';c.fillRect(VERDANT_CASCADE.x,VERDANT_CASCADE.y,VERDANT_CASCADE.w,VERDANT_CASCADE.h);
 c.fillStyle='#bba278';c.fillRect(h.x-24,h.y-42,48,46);c.fillStyle='#82d7aa';c.fillRect(h.x-9,h.y-16,18,13);
}
function drawScene(renderer,g,w,h,party,promptFor){
 const c=renderer.ctx,t=g.trainTest?.time||g.time||0,art=prepareVerdantArt();
 c.drawImage(art.ground,0,0);drawVerdantWater(c,t);drawStoragePortals(c,g,()=>true);renderer.drawWorldLoot?.(g,w,h);renderer.drawCombatGround?.(g,w,h);
 const objs=[...art.objects,...verdantCritters(t),{depth:VERDANT_HEARTH.y,draw:ctx=>drawVerdantFloo(ctx,t,g)}];
 const seen=new Set(),actors=[];
 const add=a=>{if(!a||a.hp<=0||a.hidden||seen.has(a)||a.room)return;seen.add(a);actors.push(a);};
 for(const p of party){add(p);for(const pet of expeditionCompanionsFor(g,p))add(flooCompanionPose(g,pet)?.actor||pet);}
 for(const e of renderedEnemyActors(g))if(!e.controlledBy)add(e);
 for(const a of actors){objs.push({depth:a.y,draw:ctx=>{
  ctx.save();ctx.fillStyle='#24392a69';ctx.beginPath();ctx.ellipse(a.x,a.y+2,a.kind?7:10,3,0,0,Math.PI*2);ctx.fill();ctx.restore();
  const size=a.kind?actorRenderSize(a):PLAYER_RENDER_SIZE;drawActorGameplayFx(ctx,g,a,size,'back');renderer.animator.draw(ctx,a,g.time,size);drawActorGameplayFx(ctx,g,a,size,'front');
 }});}
 // Behind large canopy or tall planter foliage, fade just that cached raster
 // in the local viewport so a traversable route never hides the explorer.
 const viewers=party.filter(p=>p.hp>0&&!p.room);
 objs.sort((a,b)=>a.depth-b.depth).forEach(o=>{
  const obscured=o.tree?viewers.some(p=>p.y<VERDANT_TREE.y&&p.y>VERDANT_TREE.y-113&&Math.abs(p.x-VERDANT_TREE.x)<97):o.plantBed?viewers.some(p=>p.y<o.depth&&p.y>o.plantBed.y-29&&p.x>o.plantBed.x-16&&p.x<o.plantBed.x+o.plantBed.w+16):false;
  if(obscured){c.save();c.globalAlpha*=.42;o.draw(c);c.restore();}else o.draw(c);
 });
 renderer.drawCombatProjectiles?.(g,w,h);renderer.drawCombatEffects?.(g);
 c.restore();applyCinematicWorldBlur(renderer,g,w,h,party);drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();c.font='bold 11px system-ui';c.textAlign='center';const width=Math.min(w-12,Math.ceil(c.measureText(VERDANT_NAME).width+22));c.fillStyle='#263e32df';c.fillRect((w-width)/2,5,width,17);c.fillStyle='#e3d5a1';c.fillText(VERDANT_NAME,w/2,17);c.restore();
 if(promptFor)drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
export const VERDANT_ZONE=Object.freeze({room:VERDANT_ROOM,name:VERDANT_NAME,bounds:VERDANT_BOUNDS,hearth:VERDANT_HEARTH,blocked:verdantBlocked,drawScene,drawMap,spawns:VERDANT_SPAWNS});
