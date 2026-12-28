import {drawSisterTell} from './regions/sister-temple/sister-tell.mjs';
import {axis,halls,door,font,props,trialBlocked,sealY} from './sister-layout.mjs';
import {box,glow,oval,noise,basalt as s,brass} from './regions/sister-temple/sister-pixels.mjs';
import {left,top,trialTiles} from './regions/sister-temple/sister-tiles.mjs';
import {drawReedwatchActor} from './reedwatch-art.mjs';
import {drawMinimapPlayer} from './minimap-player.mjs';
import {drawMinimapTransitionIcon} from './minimap-transition-icon.mjs';
import {placePlayMap,registerPlayMap} from './play-map-layout.mjs';

function motes(c,x,y,r,time,seed){
 for(let j=0;j<19;j++){
  const n=noise(j,seed),age=(n+time*(.23+.13*n))%1;
  const u=Math.round(x+Math.sin(j*1.61)*r+3*Math.sin(age*5+j));
  const v=Math.round(y+noise(j,6)*9-age*41);
  c.globalAlpha=Math.sin(age*Math.PI)*.82;
  box(c,u,v,j%3?1:2,2,j%3?'#b0fa76':'#63fa9b');
  if(j%4===0)box(c,u-1,v+1,3,1,'#d7ffab');
 }
}
export function drawTrialGround(c,g,bounds){
 const t=g.trainTest,q=t.reedwatch.trials[t.design.activeRoom];
 const {image,fixtures,barriers}=trialTiles();
 c.save();c.imageSmoothingEnabled=false;
 box(c,bounds.left-2,bounds.top-2,bounds.right-bounds.left+4,bounds.bottom-bounds.top+4,'#080916');
 c.drawImage(image,left,top);
 const subjects=[];
 if(q.stage<2){
  const y=sealY(q.stage);
  subjects.push({depth:y,paint:()=>c.drawImage(barriers[q.stage],axis-79,y-70)});
 }
 for(const a of props){
  if(a.y<bounds.top-22||a.y>bounds.bottom+85)continue;
  const depth=a.y+a.ry;
  const obscures=actor=>actor.hp>0&&Math.abs(actor.x-a.x)<a.rx+5&&actor.y<depth&&
   actor.y>a.y-(a.kind==='pillar'?64:28);
  const fade=g.players.some(obscures)||g.enemies.some(obscures);
  subjects.push({depth,paint:()=>{
   c.save();if(fade)c.globalAlpha*=.36;
   c.drawImage(fixtures.get(a),a.x-49,a.y-82);c.restore();
  }});
 }
 if(q.daka)subjects.push({depth:q.daka.y,paint:()=>drawReedwatchActor(c,q.daka,g.time)});
 for(const [x,y,r] of [[font.x,font.y,23],[axis,94,28],[axis-229,halls[1],12],[axis+229,halls[1],12]]){
  if(y<bounds.top-64||y>bounds.bottom+64)continue;
  c.globalAlpha=.57+.16*Math.sin(g.time*2);
  glow(c,x,y,46,'#6efd703d');motes(c,x,y,r,g.time,x+y);
 }
 c.globalAlpha=1;
 for(const e of g.enemies)if(e.trialRole)drawSisterTell(c,e);
 c.restore();
 return subjects;
}
export function trialActor(c,g,a,animator,size){
 if(a.trialRole==='spirit')return drawReedwatchActor(c,{...a,reedwatchFighter:'spirit'},g.time,a,animator);
 if(a.trialRole!=='shadow')return animator.draw(c,a,g.time,size);
 c.save();c.filter='brightness(.29) sepia(1) saturate(4) hue-rotate(210deg) drop-shadow(0 0 3px #c48aff)';
 animator.draw(c,{...a,sprite:'player',kind:'player',energyBladeActive:true,animationAction:a.ventressMove?'swipe_big':a.moving?'run':undefined},g.time,size);
 c.restore();
}
export function trialShadow(c,a,size){
 oval(c,Math.round(a.x),Math.round(a.y),Math.round(size*.21),Math.round(size*.075),'#100c1b90');
}
export function drawTrialMap(renderer,g,w,h){
 const c=renderer.ctx,mh=renderer.webPopupMap?Math.min(h-54,w*.8/.39):Math.min(148,Math.round(h*.47)),mw=Math.round(mh*.39);
 const {x,y}=placePlayMap(renderer,w,h,mw,mh,{above:17});
 const bounds={left:480,top:18,width:640,height:1660};
 const t=g.trainTest,room=t.design.activeRoom,stage=t.reedwatch.trials[room].stage;
 const mx=v=>x+Math.round((v-bounds.left)*mw/bounds.width);
 const my=v=>y+Math.round((v-bounds.top)*mh/bounds.height);
 registerPlayMap(renderer,{x,y,w:mw,h:mh},bounds,{room,contains:(a,b)=>!trialBlocked(t,a,b)});
 c.save();
 box(c,x-3,y-3,mw+6,mh+6,s[0]);box(c,x-2,y-2,mw+4,mh+4,s[4]);
 box(c,x-1,y-1,mw+2,mh+2,s[0]);
 c.imageSmoothingEnabled=true;
 c.drawImage(trialTiles().image,bounds.left-left,bounds.top-top,bounds.width,bounds.height,x,y,mw,mh);
 if(stage<2){
  box(c,x,y,mw,my(sealY(stage))-y,'#0b0c19aa');
  box(c,mx(axis)-4,my(sealY(stage)),9,2,brass[4]);
 }
 drawMinimapTransitionIcon(c,mx(axis),my(door.y),'door',.75,true);
 for(const p of g.players)if(!p.room)drawMinimapPlayer(c,mx(p.x),my(p.y),p,.8);
 c.restore();
}
