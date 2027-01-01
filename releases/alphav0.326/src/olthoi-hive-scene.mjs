import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {OLTHOI_HIVE_NAME,OLTHOI_HIVE_ENTRANCES,OLTHOI_HIVE_BOUNDS,HIVE_CHAMBERS,hiveChamberAt,hiveSurface} from './olthoi-hive-layout.mjs';
import {drawOlthoiHiveGround,olthoiHiveFixtureEntries,drawHiveShaft,drawOlthoiHiveAmbient,drawOlthoiHiveWater} from './olthoi-hive-art.mjs';
import {hiveLoreView} from './olthoi-hive-runtime.mjs';
import {drawSwimmer,drawBreath} from './swim-render.mjs';
import {drawWaterActor} from './actor-water-art.mjs';
import {PLAYER_RENDER_SIZE,actorRenderSize} from './render-settings.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {drawStoragePortals} from './storage-portals.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';

export function drawOlthoiHiveScene(renderer,g,w,h,party,promptFor){
 const c=renderer.ctx,t=g.trainTest,time=t.time||0,cam=renderer.camera;
 const hx=w/2/cam.zoom,hy=h/2/cam.zoom,visible=(q,pad=56)=>Math.abs(q.x-cam.x)<=hx+pad&&Math.abs(q.y-cam.y)<=hy+pad;
 t.preparing=false;t.streamCoverage={groundReady:true,groundPending:0};g.scenery=[];
 drawOlthoiHiveGround(c);drawOlthoiHiveWater(c,time,visible);renderer.drawWorldLoot?.(g,w,h);drawStoragePortals(c,g,()=>true);
 const entries=olthoiHiveFixtureEntries(c,time,visible),seen=new Set();
 for(const e of OLTHOI_HIVE_ENTRANCES)if(visible(e.inside,85))entries.push({depth:e.inside.y+8,paint:()=>drawHiveShaft(c,e,time)});
 const explorers=party.filter(p=>!p.room&&p.hp>0),enemies=renderedEnemyActors(g).filter(e=>!e.room&&(e.hp>0||(e.deathTimer||0)<3.5)),allies=[...(g.ghosts||[]),...(g.villageFollowers||[])].filter(a=>!a.room&&!a.hidden&&a.hp>0);
 const add=(a,size)=>{
  if(!a||!visible(a,size+70)||seen.has(a.id??a))return;seen.add(a.id??a);
  entries.push({depth:a.y,paint:()=>{
   const water=hiveSurface(a.x,a.y),scout=a.hiveRole==='scout';
   if(!a.flying&&!a.ghost&&a.hp>0&&water==='grass'){c.fillStyle='#1818208f';c.beginPath();c.ellipse(a.x,a.y+2,size*.27,size*.09,0,0,Math.PI*2);c.fill();}
   drawActorGameplayFx(c,g,a,size,'back');
   const draw=pose=>renderer.animator.draw(c,pose,g.time,size);
   if(!scout&&a.swimming&&water==='water'){drawSwimmer(c,a,g.time,draw);drawBreath(c,a);}
   else if(!scout&&water==='shallow'&&!(a.jumpHeight>0))drawWaterActor(c,g,a,size,draw);
   else draw(a);
   if(!scout&&water!=='grass'&&!(a.jumpHeight>0)&&a.hp>0){
    const rx=water==='water'?8:4,phase=(time*2.6+(a.id||0)*.17)%1;
    c.save();c.globalAlpha*=.42*(1-phase*.6);c.fillStyle='#b7d6cc';
    for(const side of [-1,1]){const xx=Math.round(a.x+side*(rx+phase*3)),yy=Math.round(a.y+1+phase*2);if(hiveSurface(xx,yy)!=='grass')c.fillRect(xx-1,yy,3,1);}
    c.restore();
   }
   drawActorGameplayFx(c,g,a,size,'front');
   if(a.hiveScoutSignal&&a.hp>0){c.fillStyle='#372731';c.fillRect(Math.round(a.x)-3,Math.round(a.y-size*.73)-2,6,11);c.fillStyle='#efb963';c.fillRect(Math.round(a.x)-1,Math.round(a.y-size*.73),2,5);c.fillRect(Math.round(a.x)-1,Math.round(a.y-size*.73)+7,2,2);}
  }});
 };
 for(const p of explorers){add(p,PLAYER_RENDER_SIZE);for(const pet of expeditionCompanionsFor(g,p))if(pet?.hp>0&&!pet.hidden)add(pet,actorRenderSize(pet));}
 for(const e of [...enemies,...allies])add(e,actorRenderSize(e));
 entries.sort((a,b)=>a.depth-b.depth);for(const e of entries)e.paint();
 drawOlthoiHiveAmbient(c,time,visible);renderer.drawCombatProjectiles?.(g,w,h);renderer.drawCombatEffects?.(g);
 c.restore();applyCinematicWorldBlur(renderer,g,w,h,party);drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 const leader=party.find(p=>p.hp>0&&!p.room)||party[0],chamber=leader&&HIVE_CHAMBERS.find(q=>q.id===hiveChamberAt(leader.x,leader.y)),surface=leader?hiveSurface(leader.x,leader.y):'grass';
 c.save();c.fillStyle='#1c2930ee';c.fillRect(8,8,174,28);c.fillStyle='#bb986b';c.fillRect(8,8,174,1);c.fillStyle='#f2e0c4';c.textAlign='left';c.font='bold 12px system-ui';c.fillText(OLTHOI_HIVE_NAME,14,20);c.fillStyle=surface==='water'?'#9ed3d1':surface==='shallow'?'#b1cebb':'#c5b58e';c.font='9px system-ui';c.fillText((chamber?.name||'Excavated passage')+(surface==='water'?' · swim':surface==='shallow'?' · wade':''),14,31);c.restore();
 // Small, temporary field note from inspecting an actual world landmark.
 // Never blocks movement or another co-op explorer's view.
 const note=leader&&hiveLoreView(g,leader);
 if(note){const width=Math.min(w-16,262),x=8,y=42;const lines=[];c.save();c.font='9px system-ui';
  let line='';for(const word of note.text.split(' ')){const next=line?line+' '+word:word;if(c.measureText(next).width>width-18&&line){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);
  const hh=23+11*lines.length,top=Math.min(y,h-hh-13);c.fillStyle='#15232aee';c.fillRect(x,top,width,hh);c.fillStyle='#b1b5a0';c.fillRect(x+1,top,width-2,1);c.fillStyle='#efd3a0';c.font='bold 10px system-ui';c.fillText(note.name,x+9,top+13);c.font='8px system-ui';c.textAlign='right';c.fillStyle='#a8c2b3';c.fillText('Field notes '+note.count+'/'+note.total,x+width-9,top+13);c.textAlign='left';c.fillStyle='#e0e3d7';c.font='9px system-ui';for(const [i,ln]of lines.entries())c.fillText(ln,x+9,top+24+i*11);c.restore();
 }
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
