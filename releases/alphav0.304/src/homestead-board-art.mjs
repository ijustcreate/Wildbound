import {noteTwilightFireCoverage} from './twilight-fire-coverage.mjs';
import {isLightningRodQuest,drawLightningRod} from './homestead-lightning-rod.mjs';
import {boardMarkerEnabled} from './board-marker-setting.mjs';
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
import {drawPortalFloor} from './portal-floor.mjs';
import {drawObjectiveSprite as objectiveProp} from './board-objective-sprites.mjs';
import {boardHazard,boardQuestPoint} from './wild-board-encounters.mjs';
import {pointInCell} from './split-screen-motion.mjs';
import {recordPlayHud,touchHudClearance,portraitTouchHudBottom} from './play-hud-bounds.mjs';

// Keep the three faces upright. Only the paired chevrons orbit the die.
const boardDie=compilePixelRecipe({
 width:18,height:18,x:-9,y:-9,
 palette:{k:'#17151a',h:'#fffef0',i:'#fff0bc',m:'#eed090',s:'#cca266',d:'#92623b'},
 rows:[
  '.......kkkk.......',
  '.....kkhhhhkk.....',
  '...kkhhhiiiiikk...',
  '.kkhhiiiiiikkiikk.',
  'khhiiiiikkiiiiiimk',
  'khiiiikkiiiiiimmsk',
  'kihhiiiiiiiimmsssk',
  'khiihhiiiimmsssssk',
  'khiiiihhhmssskksdk',
  'khiiiiiimsssskksdk',
  'khiikkiimsssssssdk',
  'khiikkiimsssssssdk',
  'khiiiiiimsskksssdk',
  'kmiiiiiimsskksssdk',
  '.kkmiiiimsssssdkk.',
  '...kkmiimsssdkk...',
  '.....kkmmsdkk.....',
  '.......kkkk.......',
 ],
});

export function drawBoardDirection(renderer,table,w,h){
 if(!boardMarkerEnabled)return;
 const {ctx:c,camera,cell}=renderer;
 const touchBottom=cell?0:touchHudClearance(renderer,h);
 const top=cell?0:(portraitTouchHudBottom(renderer,h)??0);
 const bottom=h-touchBottom;
 const size=touchBottom?.8:1;
 const target={x:w/2+(table.x+table.w/2-camera.x)*camera.zoom,
  y:h/2+(table.y+table.h/2-table.surfaceHeight-camera.y)*camera.zoom};
 const polygon=cell?.poly.map(p=>({x:p.x-cell.x,y:p.y-cell.y}))||
  [{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
 if(pointInCell(target.x,target.y,polygon))return;
 const origin=polygon.reduce((sum,p)=>({x:sum.x+p.x/polygon.length,y:sum.y+p.y/polygon.length}),{x:0,y:0});
 if(touchBottom)origin.y=(top+bottom)/2;
 const dx=target.x-origin.x,dy=target.y-origin.y;
 const margin=27*size;
 const fits=(x,y)=>y-margin>=top&&y+margin<=bottom&&[-margin,margin].every(px=>[-margin,margin].every(py=>pointInCell(x+px,y+py,polygon)));
 if(!fits(origin.x,origin.y))return;
 let inside=0,outside=1;
 for(let i=0;i<14;i++){
  const f=(inside+outside)/2;
  if(fits(origin.x+dx*f,origin.y+dy*f))inside=f;
  else outside=f;
 }
 const x=Math.round(origin.x+dx*inside),y=Math.round(origin.y+dy*inside);
 c.save();c.translate(x,y);c.scale(size,size);
 drawPixelRecipe(c,boardDie,0);
 c.rotate(Math.atan2(dy,dx));
 c.lineJoin='round';
 c.beginPath();
 for(const offset of [12,17.5]){
  c.moveTo(offset,-5);c.lineTo(offset+5,0);c.lineTo(offset,5);
 }
 c.strokeStyle='#17151a';c.lineWidth=5;c.stroke();
 c.strokeStyle='#ffca50';c.lineWidth=2.5;c.stroke();
 c.restore();
 recordPlayHud(renderer,x-25*size,y-25*size,50*size,50*size,'board-direction');
}
export function drawHomesteadBoardPortal(c,portal,time){
 const {table,x,u}=portal,y=table.y+table.h/2-table.surfaceHeight;
 const color=portal.color||portal.ring?.color||'#7feec6',beat=portal.remaining<3?8:3;
 c.save();c.translate(x,y);
 if(portal.burst){
  const v=Math.max(0,1-portal.remaining/1.5);
  for(let i=0;i<14;i++){
   const a=i*2.4,px=Math.cos(a)*v*(55+i*3),py=Math.sin(a)*v*28-40*Math.sin(v*Math.PI);
   c.fillStyle=color;c.globalAlpha=1-v*.7;
   if(portal.ring.closing==='bats'||portal.ring.closing==='birds'){
    const wing=Math.round(Math.sin(time*16+i)*3);c.fillStyle=portal.ring.closing==='bats'?'#352838':color;
    c.fillRect(px,py,3,4);c.fillRect(px-4,py+wing,4,2);c.fillRect(px+3,py+wing,4,2);
   }else if(portal.ring.closing==='frogs'){
    c.fillStyle='#83ab4c';c.fillRect(px,py,5,3);c.fillRect(px+2,py-2,3,2);c.fillStyle='#cbe584';c.fillRect(px-2,py+2,3,1);c.fillRect(px+5,py+2,2,1);
   }else if(portal.ring.closing==='snow'){
    c.fillRect(px-2,py,5,1);c.fillRect(px,py-2,1,5);
   }else if(portal.ring.closing==='crystals'){
    if(i>2)continue;c.save();c.translate(px,py);c.rotate(v*6+i);c.fillRect(-2,-5,4,10);c.fillStyle='#f3edff';c.fillRect(-1,-4,1,7);c.restore();
   }else if(portal.ring.closing==='shadows'){
    c.fillStyle='#382944';c.fillRect(px,py,7,2);c.fillRect(px+5,py-2,3,3);c.fillRect(px-2,py-1,3,1);
   }else{c.fillRect(px,py,3+i%3,2+i%2);}
  }
 }else{
  const pulse=.68+Math.sin(time*beat)*.05+(portal.ring?0:.58*Math.sin(Math.PI*u));c.scale(pulse,pulse);
  drawPortalFloor(c,time,color,false);c.fillStyle='#142735';c.beginPath();c.ellipse(0,0,16,6,0,0,Math.PI*2);c.fill();
  c.strokeStyle=color;c.beginPath();
  for(let i=0;i<=48;i++){const t=i/48,a=t*12+time*3,px=t*17*Math.cos(a),py=t*6*Math.sin(a);if(i)c.lineTo(px,py);else c.moveTo(px,py);}
  c.stroke();drawPortalFloor(c,time,color,true);
  if(portal.ring){c.fillStyle='#fff4ce';c.font='bold 8px system-ui';c.textAlign='center';c.fillText(Math.ceil(portal.remaining)+'s',0,-14);}
 }
 c.restore();
}

const silhouettes=new WeakMap();
export function drawHomesteadSuctionActor(c,renderer,p,portal,time,size){
 let art=silhouettes.get(p);
 if(!art||art.size!==size||art.time>time||time-art.time>1.65){
  const side=Math.max(80,Math.ceil(size*2)),tile=document.createElement('canvas');
  tile.width=tile.height=side;
  const px=side/2,py=Math.round(side*.72);
  renderer.animator.draw(tile.getContext('2d'),{...p,x:px,y:py,jumpHeight:0,groundHeight:0,moving:false,walking:false,animationAction:null},time,size);
  art={tile,px,py,size,time};silhouettes.set(p,art);
 }
 const {tile,px,py}=art,u=portal.u,groundY=portal.y-portal.table.surfaceHeight;
 c.save();c.imageSmoothingEnabled=false;
 // Three tightening streams follow the traveler from shoulder height into the well.
 const energy=Math.sin(u*Math.PI),color=portal.color||'#78efde';
 c.save();c.globalAlpha=energy;
 for(let arm=0;arm<3;arm++){
  for(let j=0;j<24;j++){
   const t=(j/24+u*1.8)%1,a=arm*Math.PI*2/3+t*6+u*7;
   const radius=(1-t)*(12+energy*13);
   const x=portal.actorX+(portal.x-portal.actorX)*t+Math.cos(a)*radius;
   const y=portal.actorY-18+(groundY-portal.actorY+18)*t+Math.sin(a)*radius*.45;
   c.fillStyle=j%8===0?'#fff2b4':color;
   const n=j%8===0?3:1.5;
   c.fillRect(Math.round(x),Math.round(y),n,n);
  }
 }
 c.restore();
 for(let y=0;y<tile.height;y+=3)for(let x=0;x<tile.width;x+=3){
  const delay=(1-y/tile.height)*.38+((x*7+y*3)%13)/90;
  const f=Math.min(1,Math.max(0,(u-delay)/(1-delay)));
  if(f>=1)continue;
  const spin=f*(1-f),a=f*10+(x-px)*.06+(y-py)*.05;
  const dx=portal.actorX+(x-px)*(1-f),dy=portal.actorY+(y-py)*(1-f);
  const sx=dx+(portal.x-dx)*f+Math.cos(a)*spin*76,sy=dy+(groundY-dy)*f+Math.sin(a)*spin*38;
  const n=Math.max(1,Math.round(3*(1-f)));
  c.drawImage(tile,x,y,3,3,Math.round(sx),Math.round(sy),n,n);
 }
 c.restore();
}

function drawDrySupply(c,point,labelOffset){
 c.save();
 if(point.carrier==null){
  objectiveProp(c,'crate',point.x,point.y);
  c.translate(Math.round(point.x),Math.round(point.y));
  if(point.opened){
   // Open lid and dark interior; the contents have already been claimed.
   c.fillStyle='#35271f';c.fillRect(-8,-14,16,7);c.fillStyle='#a76f3e';c.fillRect(-9,-21,18,7);
   c.fillStyle='#dec18b';c.fillRect(-8,-21,16,2);c.fillStyle='#593822';c.fillRect(-8,-16,16,2);
  }else{
   c.fillStyle=point.unlocked?'#b3efaa':'#dfc184';c.fillRect(-3,-11,6,6);
   c.fillStyle='#42382d';c.fillRect(-1,-9,2,3);
   c.strokeStyle=point.unlocked?'#b3efaa':'#dfc184';c.lineWidth=1;c.beginPath();c.arc(point.unlocked?3:0,-12,2,Math.PI,Math.PI*2);c.stroke();
  }
  c.translate(-Math.round(point.x),-Math.round(point.y));
 }
 // The carried crate is painted at the hero's native hand pose, never as a
 // second floating prop. Keep this label above the head.
 const label=point.label;c.translate(point.x,point.y-labelOffset-(point.carrier!=null?18:0));
 c.font='bold 9px system-ui';c.textAlign='center';const w=Math.ceil(c.measureText(label).width/2)+5;
 c.fillStyle='#142520f5';c.strokeStyle=point.unlocked?'#a1d18d':'#c99b53';c.lineWidth=1;c.beginPath();c.roundRect(-w,-36,w*2,13,3);c.fill();c.stroke();
 c.fillStyle='#fff5d4';c.fillText(label,0,-27);c.restore();
}
export function drawBoardObjective(c,q,time,labelOffset=0,piece=null,first=true){
 if(piece?.drySupply){drawDrySupply(c,piece,labelOffset);return;}
 if(q.done&&(q.card.id==='final-first-hunt'||isLightningRodQuest(q)))return;
 const point=piece||boardQuestPoint(q),label=q.done?'Jump to return':point.label||q.card.steps[0];
 noteTwilightFireCoverage(c,point.x,point.y-22,38,32,true);
 const hazard=first&&boardHazard(q);
 c.save();
 if(hazard){c.save();c.strokeStyle=hazard.phase>.76?'#fff1bb':'#eeb269';c.globalAlpha=.4+hazard.phase*.5;c.lineWidth=2;
  c.beginPath();c.ellipse(hazard.x,hazard.y,27,13,0,0,Math.PI*2);c.stroke();
  if(hazard.phase>.76){c.fillStyle=q.card.weather==='snow'?'#d5f7ff':'#efc87b';for(let i=0;i<12;i++)c.fillRect(hazard.x+Math.sin(i*2.4)*16,hazard.y-(i*7+time*70)%48,2,5);}
  c.restore();
 }
 if(!q.done&&['defeat','survive'].includes(q.card.mode)&&!q.harvest){c.restore();return;}
 if(!q.done){
  const choices=q.index===0||q.card.mechanic==='melody'?q.choices:null;
  for(const [i,pt] of (choices||[]).entries()){
   const prop=q.card.mechanic==='melody'?['low','crystal','high'][i]:q.card.prop;
   noteTwilightFireCoverage(c,pt.x,pt.y-12,20,25,true);
   objectiveProp(c,prop,pt.x,pt.y);
   if(q.card.mechanic==='trade'){c.fillStyle='#fff6d4';c.textAlign='center';c.font='9px system-ui';c.fillText(['Health potion','Stamina potion','Trail clue'][i],pt.x,pt.y-23);}
  }
  if(q.harvest){
   for(const fruit of q.harvest)if(!fruit.claimed)objectiveProp(c,'pumpkin',fruit.x,fruit.y);
  }else if(!choices){
   const prop=q.card.id==='jade-tiger'&&q.index?'stairs':
    q.card.prop==='tracks'&&q.card.site==='ice'&&!q.index?'sled':
    q.card.prop==='bridge'&&q.index?'throne':q.card.prop;
   if(isLightningRodQuest(q))drawLightningRod(c,point,q.rod?.carrier!=null);else objectiveProp(c,prop,point.x,point.y);
  }
  if(q.carrier!=null&&q.heldAt)objectiveProp(c,q.card.prop,q.heldAt.x,q.heldAt.y-24,time);
 }
 c.translate(point.x,point.y);
 if(q.done)drawPortalFloor(c,time,'#9be7c6',true);
 c.translate(0,-labelOffset-(q.card.mechanic==='trade'?12:0));
 c.font='bold 9px system-ui';c.textAlign='center';const w=Math.ceil(c.measureText(label).width/2)+6;
 c.fillStyle='#142520f5';c.strokeStyle='#c99b53';c.lineWidth=1;
 c.beginPath();c.roundRect(-w,-45,w*2,14,3);c.fill();c.stroke();
 c.fillStyle='#fff5d4';c.fillText(label,0,-35);
 c.translate(0,-28+Math.sin(time*3));
 c.fillStyle='#452f27';c.fillRect(-5,-1,10,3);c.fillRect(-3,2,6,2);
 c.fillStyle='#ffdc78';c.fillRect(-4,0,8,1);c.fillRect(-2,1,4,2);c.fillRect(-1,3,2,1);
 c.restore();
}
