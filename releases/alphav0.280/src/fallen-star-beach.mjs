import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {give} from './items.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {meteorStage} from './observatory-meteors.mjs';

export const STAR_BEACH=Object.freeze({x:3430,y:-6760});
const trees=[[-53,-10,-1],[49,11,1],[-33,29,-1]];
const point=(x,y)=>({x,y});
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>point(x,y)),color);
const line=(c,x,y,a,b,color,width)=>pixelLine(c,point(x,y),point(a,b),color,width);
const nearby=(b)=>STAR_BEACH.x>b.left-145&&STAR_BEACH.x<b.right+145&&STAR_BEACH.y>b.top-95&&STAR_BEACH.y<b.bottom+95;
export const impactSiteActive=t=>!!t?.observatoryMeteors?.impact&&!t.activeTwilightReality&&!t.design?.activeRoom;
export function impactBlocked(t,x,y,r=0,from=null){
 if(!impactSiteActive(t))return false;
 const distance=(px,py)=>((px-STAR_BEACH.x)/(20+r))**2+((py-STAR_BEACH.y)/(11+r))**2;
 const next=distance(x,y);
 return next<1&&(!from||next<distance(from.x,from.y));
}
export function beachPrompt(g,p){
 if(!g.trainTest?.design?.wildLands||!impactSiteActive(g.trainTest)||expeditionRoom(g,p)||expeditionReality(g,p)||p.room||p.trainRide||p.hp<=0||
 Math.hypot(p.x-STAR_BEACH.x,p.y-STAR_BEACH.y)>52||meteorStage(g.trainTest,p)!=='assigned')return '';
 return actionInputLabel(g,p,'interact')+' · SEARCH THE FALLEN STAR';
}
export function searchFallenStar(g,p){
 if(p.ui||!beachPrompt(g,p))return false;
 if(!give(p.inventory,'fallen_star_chunk',1)){g.message?.('Make room in your backpack for the fallen star.');return true;}
 g.trainTest.observatoryMeteors.observers[p.id]='collected';
 p.consumeInput=true;g.message?.('You lifted a warm, glowing chunk from the fallen star.');g.onSound?.('ui',p);g.persist?.();return true;
}
export function beachMapMark(c,t,party,mapX,mapY){
 if(!impactSiteActive(t)||!party.some(p=>meteorStage(t,p)==='assigned'))return;
 const x=Math.round(mapX(STAR_BEACH.x)),y=Math.round(mapY(STAR_BEACH.y));
 c.save();c.shadowColor='#ffd777';c.shadowBlur=3+Math.sin(t.time*3);
 line(c,x-3,y-3,x+3,y+3,'#452934',3);line(c,x+3,y-3,x-3,y+3,'#452934',3);
 line(c,x-2,y-2,x+2,y+2,'#fff0ac',1);line(c,x+2,y-2,x-2,y+2,'#fff0ac',1);c.restore();
}
export function beachCrater(c,t,b){
 if(!impactSiteActive(t)||!nearby(b))return;
 c.save();c.translate(STAR_BEACH.x,STAR_BEACH.y);
 const rim=[[-50,-2],[-44,-12],[-22,-21],[-9,-18],[6,-23],[29,-18],[42,-10],[54,-5],[46,4],[49,10],[25,18],[11,16],[-5,21],[-29,16],[-47,10]];
 poly(c,rim,'#b19a73');poly(c,rim.map(([x,y])=>[x*.88,y*.82-2]),'#70595a');poly(c,rim.map(([x,y])=>[x*.76,y*.59]),'#403747');
 for(let i=0;i<44;i++){
  const a=i*2.4,r=1+(i%7)*.048,x=Math.cos(a)*49*r,y=Math.sin(a)*19*r;
  c.fillStyle=i%3?'#ab8967':'#e5c69a';c.fillRect(Math.round(x),Math.round(y),2+i%4,2);
 }
 for(const [x,y,s] of trees){
  line(c,x,y,x+s*29,y+11,'#493936',7);line(c,x,y-2,x+s*27,y+9,'#947b61',3);
  for(let n=1;n<4;n++){
   const bx=x+s*(12+n*4),by=y+n*3;
   poly(c,[[bx,by-7],[bx+s*(18-n),by+4],[bx-s*4,by+7]],n%2?'#4d6155':'#697361');
  }
  c.fillStyle='#735441';c.fillRect(x-3,y-3,7,6);c.fillStyle='#d4b38a';c.fillRect(x-2,y-4,5,2);
 }
 c.restore();
}
function sapling(c,x,y){
 line(c,x,y,x-1,y-17,'#715a44',4);
 for(let n=0;n<3;n++)poly(c,[[x-12+n*3,y-7-n*7],[x-2,y-25-n*5],[x+11-n*3,y-8-n*7]],['#485e51','#536e5c','#71856a'][n]);
}
export function beachSubjects(t,b,viewers){
 if(t.design.activeRoom||t.activeTwilightReality||!nearby(b))return [];
 if(!impactSiteActive(t))return trees.map(([dx,dy])=>({depth:STAR_BEACH.y+dy,beachPaint:c=>sapling(c,STAR_BEACH.x+dx,STAR_BEACH.y+dy)}));
 const fade=viewers.some(p=>Math.abs(p.x-STAR_BEACH.x)<29&&p.foot<STAR_BEACH.y+4&&p.foot>STAR_BEACH.y-52);
 return [{depth:STAR_BEACH.y+5,beachPaint:c=>{
  c.save();c.translate(STAR_BEACH.x,STAR_BEACH.y);if(fade)c.globalAlpha*=.36;
  poly(c,[[-23,2],[-18,-8],[-6,-11],[0,-31],[6,-15],[19,-19],[14,-6],[24,-1],[15,8],[-6,10]],'#4c4156');
  poly(c,[[-19,0],[-5,-8],[0,-27],[5,-12],[16,-16],[10,-4],[19,0],[6,3],[-3,8],[-9,2]],'#e2a85e');
  poly(c,[[-17,-1],[-4,-9],[0,-26],[1,-8],[-4,0]],'#fff3bc');
  poly(c,[[1,-8],[15,-15],[8,-4],[1,0],[-4,0]],'#f9d483');
  poly(c,[[-4,0],[1,0],[6,3],[-3,7]],'#ac777b');
  for(let i=0;i<14;i++){
   const age=(t.time*.27+i/14)%1,x=Math.round(Math.sin(i*8+age*2)*(.4+age)*23),y=Math.round(-5-age*44);
   c.fillStyle=i%3?'#ffdb93':'#b8e6ec';c.globalAlpha=(fade ? .36 : 1)*Math.sin(age*Math.PI);
   c.fillRect(x,y,1+i%2,2);if(i%5===0)c.fillRect(x-1,y+1,3,1);
  }
  c.restore();
 }}];
}

