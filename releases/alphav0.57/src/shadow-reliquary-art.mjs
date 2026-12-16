import {expeditionRoom} from './expedition-player-layers.mjs';
import {RASPUTIN_EQUIPMENT} from './items.mjs';

const px=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c,points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};

import {drawPortal} from './portal-art.mjs';
import {streetLamp,drawNocturneWallCandles} from './diagon-street-lights.mjs';

const lectern={kind:'ledger',x:8058,y:5508};
export const shrineProps=[{kind:'lantern',x:7912,y:5455},{kind:'candles',x:8037,y:5462},lectern];

export function nearShrineLedger(g,p){
 return expeditionRoom(g,p)==='shadow'&&p.hp>0&&!p.room&&!p.trainRide&&Math.hypot(p.x-lectern.x,p.y-lectern.y)<36;
}

export function drawShrineProp(c,prop,time){
 const {x,y,kind}=prop;
 if(kind==='lantern')return streetLamp(c,x,y,'nocturne',time);
 if(kind==='candles')return drawNocturneWallCandles(c,{x,y,height:36,stand:true},time);
 c.save();c.translate(x,y);
 poly(c,[[-17,1],[-11,-3],[10,-4],[19,0],[12,4],[-10,4]],'#24232f');
 poly(c,[[-12,0],[-6,-6],[-4,-25],[5,-25],[6,-6],[13,0]],'#483747');
 px(c,-3,-21,3,17,'#886651');px(c,-9,-2,18,2,'#74574d');
 poly(c,[[-16,-35],[0,-32],[14,-35],[18,-21],[1,-18],[-19,-21]],'#4c323b');
 poly(c,[[-15,-33],[-6,-34],[0,-31],[1,-20],[-16,-23]],'#ccad80');
 poly(c,[[1,-31],[13,-34],[16,-23],[2,-20]],'#e2c79a');
 for(let i=0;i<3;i++){px(c,-12,-30+i*3,7-i,1,'#705646');px(c,5,-30+i*3,6,1,'#806751');}
 px(c,0,-25,2,8,'#954346');c.restore();
}

export function shadowReliquaryActors(time=0){
 const phase=time*.85,depth=5504+Math.sin(phase)*23;
 return [
  {role:'rasputin',size:82,depth:5504,actor:{id:'shadow-rasputin',name:'Rasputin',kind:'npc',sprite:'necromancer',rigOverride:true,
   x:7936,y:5504,faceX:.7,faceY:1,hp:1,maxHp:1,state:'idle',animationAction:'idle',rasputinBeard:true,equipment:RASPUTIN_EQUIPMENT,
   appearance:{skin:'#d7bb92',shirt:'#425637',pants:'#34382f',shoes:'#403a31',hair:'none',hairColor:'#63813c',
    facialHair:'wizardbeard',facialHairColor:'#73bd44',eyeColor:'#a7f553'}}},
  {role:'bartok',size:44,depth,actor:{id:93171,name:'Bartok',kind:'bat',friendly:true,faction:'friendly',sprite:'bartok',
   x:7936+54*Math.cos(phase),y:depth-26-4*Math.sin(phase*2),faceX:-Math.sin(phase),faceY:.48*Math.cos(phase),hp:1,maxHp:1,state:'idle',animationAction:'fly',moving:true}},
 ];
}


export function nearBartok(g,p){
 if(expeditionRoom(g,p)!=='shadow'||p.hp<=0||p.room||p.trainRide)return false;
 const bat=shadowReliquaryActors(g.trainTest.time)[1];
 return Math.hypot(p.x-bat.actor.x,p.y-bat.depth)<76;
}
export function bartokDialogue(g,p){
 const lines={hello:"Psst! Over here. If he asks, I was keeping watch the whole time.",
 mirror:"That's Anya in the last carriage. See the red cushion? Her puppy has claimed the whole thing.",
 master:"He says the circling helps him think. Between us, I just like flying."};
 return {npc:shadowReliquaryActors(g.trainTest.time)[1].actor,title:'Bartok',text:lines[p.ui.node]||lines.hello,
 choices:[{label:"Who's in the mirror?",action:'mirror'},{label:'Why circle Rasputin?',action:'master'},{label:'Fly safe, Bartok.',action:'close'}]};
}
let windowArt;
export function drawShadowReliquaryScene(c,time=0){
 if(!windowArt){windowArt=new Image();windowArt.src=new URL('../assets/shadow-caboose-window.png',import.meta.url).href;}
 c.save();c.translate(8000,5478);c.imageSmoothingEnabled=false;
 const shape=(points,color)=>poly(c,points,color);
 shape([[-45,-6],[-27,-14],[30,-14],[45,-6],[45,1],[26,8],[-25,8],[-45,1]],'#302b3e');
 shape([[-44,-7],[-26,-16],[27,-16],[44,-7],[25,0],[-24,0]],'#72647a');
 shape([[-22,-8],[-18,-35],[18,-35],[22,-8],[10,-4],[-12,-4]],'#44384d');
 px(c,-16,-31,4,22,'#847182');px(c,13,-30,3,22,'#322c41');
 c.save();c.translate(0,-27);c.scale(1.85,1.18);
 drawPortal(c,{x:0,y:0,owner:'rasputin',color:'#72dc96'},time,'');c.restore();
 c.save();c.beginPath();c.ellipse(0,-58,17,23,0,0,Math.PI*2);c.clip();
 if(windowArt.naturalWidth)c.drawImage(windowArt,18,12,32,43,-18,-82,36,48);
 c.fillStyle='#65d59b24';c.fillRect(-18,-82,36,48);c.restore();
 c.restore();
}
