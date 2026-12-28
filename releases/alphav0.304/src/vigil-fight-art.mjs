import {cryptPlan} from './vigil-crypt.mjs';
import {drawAttackFootprint} from './enemy-telegraphs.mjs';

export function drawVigilGround(c,boss,origin){
 const cast=boss?.speciesCombat;
 if(cast?.phase!=='windup'||!cast.vigil)return;
 const z=cast.vigil;
 c.save();c.beginPath();
 for(const f of cryptPlan.floors)c.rect(origin.x+f.x,origin.y+f.y,f.w,f.h);
 c.clip();
 drawAttackFootprint(c,{
  shape:z.shape==='cross'?'cross':'circle',x:z.x,y:z.y,range:z.radius,
  inner:z.inner,width:z.width*2,angle:z.diagonal?Math.PI/4:0,imminent:cast.remaining<=.25,
 });
 c.restore();
}

export function drawWardenCrown(c,boss){
 const x=Math.round(boss.x),y=Math.round(boss.y)-42;
 c.save();
 c.fillStyle='#312331';c.fillRect(x-5,y-1,11,4);
 c.fillStyle=boss.vigilEnraged?'#ec8959':'#deb778';
 c.fillRect(x-4,y,9,2);
 for(const dx of [-4,0,4])c.fillRect(x+dx-Number(!dx),y-2,dx?1:3,2);
 c.restore();
}

export function drawVigilHealth(c,boss,w){
 if(!boss)return;
 const width=Math.min(180,Math.floor(w*.68)),x=Math.round((w-width)/2),y=8;
 const s=boss.speciesCombat,z=s?.phase==='windup'&&s.vigil;
 const move=z?(z.shape==='cross'?(z.diagonal?'Echo':'Sunder'):z.inner?'Hollow Ring':'Crown Break'):s?.phase==='recover'?'Exposed':'';
 c.save();
 c.fillStyle='#12141cd9';c.fillRect(x-3,y-2,width+6,18);
 c.textAlign='left';c.font='600 9px system-ui';c.fillStyle='#f2deba';
 c.fillText(boss.name,x+1,y+7,width*.63);
 c.textAlign='right';c.font='500 8px system-ui';c.fillStyle=z?'#eeb88e':'#9dd6bd';
 c.fillText(move,x+width-1,y+7,width*.34);
 c.fillStyle='#513239';c.fillRect(x,y+11,width,3);
 c.fillStyle=boss.vigilEnraged?'#d47750':'#b95449';
 c.fillRect(x,y+11,Math.ceil(width*boss.hp/boss.maxHp),3);
 c.fillStyle='#201c24';c.fillRect(x+Math.floor(width/2),y+11,1,3);
 c.restore();
}
