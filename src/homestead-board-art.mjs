import {drawPortalFloor,drawPortalDepartureLabel} from './portal-floor.mjs';
import {drawSpriteStackProp} from './sprite-stack-props.mjs';
import {drawItem} from './item-art.mjs';
import {boardHazard,boardQuestPoint} from './wild-board-encounters.mjs';
import {pointInCell} from './split-screen-motion.mjs';
import {recordPlayHud,touchHudClearance,portraitTouchHudBottom} from './play-hud-bounds.mjs';

export function drawBoardDirection(renderer,table,w,h){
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
 const fits=(x,y)=>y-16*size>=top&&y+16*size<=bottom&&[-33*size,33*size].every(px=>[-16*size,16*size].every(py=>pointInCell(x+px,y+py,polygon)));
 if(!fits(origin.x,origin.y))return;
 let inside=0,outside=1;
 for(let i=0;i<14;i++){
  const f=(inside+outside)/2;
  if(fits(origin.x+dx*f,origin.y+dy*f))inside=f;
  else outside=f;
 }
 const x=origin.x+dx*inside,y=origin.y+dy*inside;
 c.save();c.translate(x,y);c.scale(size,size);
 c.fillStyle='#18251eeb';c.strokeStyle='#c6a76a';c.lineWidth=1;
 c.beginPath();c.roundRect(-29,-12,58,24,4);c.fill();c.stroke();
 c.fillStyle='#ffedbd';c.font='600 11px system-ui';c.textAlign='center';c.textBaseline='middle';
 c.fillText('Board',7,0);
 c.translate(-17,0);c.rotate(Math.atan2(dy,dx));
 c.beginPath();c.moveTo(6,0);c.lineTo(-4,-4);c.lineTo(-2,0);c.lineTo(-4,4);c.closePath();c.fill();
 c.restore();
 recordPlayHud(renderer,x-30*size,y-13*size,60*size,26*size,'board-direction');
}
export function drawHomesteadBoardPortal(c,portal,time,showLabel=true){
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
  const pulse=.68+Math.sin(time*beat)*.05;c.scale(pulse,pulse);
  drawPortalFloor(c,time,color,false);c.fillStyle='#142735';c.beginPath();c.ellipse(0,0,16,6,0,0,Math.PI*2);c.fill();
  c.strokeStyle=color;c.beginPath();
  for(let i=0;i<=48;i++){const t=i/48,a=t*12+time*3,px=t*17*Math.cos(a),py=t*6*Math.sin(a);if(i)c.lineTo(px,py);else c.moveTo(px,py);}
  c.stroke();drawPortalFloor(c,time,color,true);
  if(portal.ring){c.fillStyle='#fff4ce';c.font='bold 8px system-ui';c.textAlign='center';c.fillText(Math.ceil(portal.remaining)+'s',0,-14);}
 }
 c.restore();
 if(showLabel&&portal.playerId!=null)drawPortalDepartureLabel(c,x,y);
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
 for(let y=0;y<tile.height;y+=3)for(let x=0;x<tile.width;x+=3){
  const delay=(1-y/tile.height)*.38+((x*7+y*3)%13)/90;
  const f=Math.min(1,Math.max(0,(u-delay)/(1-delay)));
  if(f>=1)continue;
  const spin=f*(1-f),a=f*9+x*.18+y*.06;
  const dx=portal.actorX+(x-px)*(1-f),dy=portal.actorY+(y-py)*(1-f);
  const sx=dx+(portal.x-dx)*f+Math.cos(a)*spin*41,sy=dy+(groundY-dy)*f+Math.sin(a)*spin*20;
  const n=Math.max(1,Math.round(3*(1-f)));
  c.drawImage(tile,x,y,3,3,Math.round(sx),Math.round(sy),n,n);
 }
 c.restore();
}

function objectiveProp(c,prop,x,y,time){
 if(['crate','lantern','winch'].includes(prop)&&drawSpriteStackProp(c,{crate:'crypt_crate',lantern:'lantern',winch:'old_well'}[prop],x,y,time))return;
 const item={banana:'fruit',fruit:'fruit',flower:'flower',pod:'seed',seal:'coin',crystal:'gem',bone:'bone',crown:'crown',mirror:'mirror',bell:'bell',feather:'feather',rod:'wand',ward:'wand',pack:'backpack',pumpkin:'pumpkin',trap:'trap'}[prop];
 if(item){drawItem(c,item,x,y-6,17);return;}
 c.save();c.translate(x,y);c.fillStyle='#655136';
 if(prop==='tracks'){for(const [dx,dy] of [[-3,-1],[4,-6],[-2,-11]]){c.fillRect(dx,dy,3,3);c.fillRect(dx-1,dy-2,1,2);c.fillRect(dx+2,dy-2,1,2);}}
 else if(prop==='flag'){c.fillRect(-4,-17,2,17);c.fillStyle='#bf5945';c.fillRect(-2,-16,13,5);c.fillRect(-2,-11,8,2);}
 else if(prop==='hive'){c.fillStyle='#ad793f';for(let i=0;i<5;i++)c.fillRect(-6+Math.abs(i-2),-12+i*2.5,13-Math.abs(i-2)*2,2);c.fillStyle='#403329';c.fillRect(1,-6,4,3);}
 else if(prop==='throne'){c.fillRect(-8,-18,16,17);c.fillStyle='#8d4948';c.fillRect(-5,-15,10,9);c.fillStyle='#ceac69';c.fillRect(-9,-6,18,3);c.fillRect(-8,-3,3,5);c.fillRect(5,-3,3,5);}
 else if(prop==='gate'||prop==='bridge'||prop==='sled'){c.fillRect(-10,-11,3,13);c.fillRect(8,-11,3,13);c.fillStyle='#ac8151';c.fillRect(-10,-9,20,3);c.fillRect(-10,-4,20,3);}
 else if(prop==='eye'){c.fillStyle='#aaa68a';c.fillRect(-7,-10,15,7);c.fillStyle='#c8b2d5';c.fillRect(-4,-9,9,4);c.fillStyle='#392c48';c.fillRect(-1,-9,2,4);}
 else if(prop==='crypt'){c.fillStyle='#686978';c.fillRect(-7,-15,14,15);c.fillRect(-5,-18,10,3);c.fillStyle='#393a4a';c.fillRect(-4,-10,8,10);}
 else if(prop==='rope'){c.strokeStyle='#c99c63';c.lineWidth=2;c.beginPath();c.ellipse(0,-3,8,3,0,0,Math.PI*2);c.stroke();c.fillRect(7,-4,4,2);}
 else if(prop==='drum'){c.fillRect(-7,-11,14,10);c.fillStyle='#cab579';c.fillRect(-7,-12,14,3);c.fillRect(-6,-3,12,2);}
 else{c.fillRect(-5,-8,11,8);c.fillStyle='#e3be79';c.fillRect(-4,-10,9,3);}c.restore();
}
export function drawBoardObjective(c,q,time,labelOffset=0){
 if(q.done&&q.card.id==='final-first-hunt')return;
 const point=boardQuestPoint(q),label=q.done?'Jump to return':point.label||q.card.steps[0];
 const hazard=boardHazard(q);
 c.save();
 if(hazard){c.save();c.strokeStyle=hazard.phase>.76?'#fff1bb':'#eeb269';c.globalAlpha=.4+hazard.phase*.5;c.lineWidth=2;
  c.beginPath();c.ellipse(hazard.x,hazard.y,27,13,0,0,Math.PI*2);c.stroke();
  if(hazard.phase>.76){c.fillStyle=q.card.weather==='snow'?'#d5f7ff':'#efc87b';for(let i=0;i<12;i++)c.fillRect(hazard.x+Math.sin(i*2.4)*16,hazard.y-(i*7+time*70)%48,2,5);}
  c.restore();
 }
 if(!q.done){
  for(const [i,pt] of (q.choices||[]).entries()){
   objectiveProp(c,q.card.prop,pt.x,pt.y,time);
   if(q.card.mechanic==='trade'){c.fillStyle='#fff6d4';c.textAlign='center';c.font='9px system-ui';c.fillText(['Health potion','Stamina potion','Trail clue'][i],pt.x,pt.y-23);}
  }
  if(!q.choices||q.index>0)objectiveProp(c,q.card.prop,point.x,point.y,time);
  if(q.carrier!=null&&q.heldAt)objectiveProp(c,q.card.prop,q.heldAt.x,q.heldAt.y-24,time);
 }
 c.translate(point.x,point.y);drawPortalFloor(c,time,q.done?'#9be7c6':'#efc75a',true);
 c.fillStyle='#f4d68d';c.fillRect(-2,-11+Math.sin(time*3)*2,4,5);
 c.font='bold 9px system-ui';c.textAlign='center';const w=c.measureText(label).width;
 c.fillStyle='#19251fee';c.fillRect(-w/2-4,-40-labelOffset,w+8,14);c.fillStyle='#fff5d4';c.fillText(label,0,-30-labelOffset);
 c.restore();
}
