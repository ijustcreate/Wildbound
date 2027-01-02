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

const visitors={
 rasputin:{x:7936,y:5504,reach:48,size:46},
 bartok:{x:7868,y:5508,reach:46,size:20},
};
const visitorIds=Object.keys(visitors);
const inShrine=(g,p)=>expeditionRoom(g,p)==='shadow'&&p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId;
function visitorDistance(p,id){const v=visitors[id];return Math.hypot(p.x-v.x,p.y-v.y);}
export function shadowReliquaryActors(time=0,players=[]){
 const phase=time*.85,depth=visitors.bartok.y+4*Math.sin(phase),talk=id=>players.find(p=>p.ui?.shop==='npc-dialogue'&&p.ui.npcId===id&&visitorDistance(p,id)<90);
 const direction=(id,x,y,faceX,faceY)=>{const p=talk(id);if(!p)return {faceX,faceY};const d=Math.hypot(p.x-x,p.y-y)||1;return {faceX:(p.x-x)/d,faceY:(p.y-y)/d};};
 const rasputin=visitors.rasputin,bartok=visitors.bartok,bx=bartok.x+8*Math.cos(phase);
 return [
  {role:'rasputin',size:rasputin.size,depth:rasputin.y,actor:{id:'shadow-rasputin',name:'Rasputin',kind:'npc',sprite:'necromancer',rigOverride:true,
   x:rasputin.x,y:rasputin.y,...direction('rasputin',rasputin.x,rasputin.y,.7,1),hp:1,maxHp:1,state:'idle',animationAction:'idle',rasputinBeard:true,equipment:RASPUTIN_EQUIPMENT,
   appearance:{skin:'#d7bb92',shirt:'#425637',pants:'#34382f',shoes:'#403a31',hair:'none',hairColor:'#63813c',
    facialHair:'wizardbeard',facialHairColor:'#73bd44',eyeColor:'#a7f553'}}},
  {role:'bartok',size:bartok.size,depth,actor:{id:93171,name:'Bartok',kind:'bat',friendly:true,faction:'friendly',sprite:'bartok',
   x:bx,y:depth-13-2*Math.sin(phase*2),...direction('bartok',bx,depth,-Math.sin(phase),.48*Math.cos(phase)),hp:1,maxHp:1,state:'idle',animationAction:'fly',moving:true}},
 ];
}
// Pick a stable, nearest talk point. Bartok's little flight loop never steals
// Rasputin's prompt, and the same target drives keyboard/controller/touch.
export function nearShrineVisitor(g,p){
 if(!inShrine(g,p))return null;
 return visitorIds.filter(id=>visitorDistance(p,id)<=visitors[id].reach).sort((a,b)=>visitorDistance(p,a)-visitorDistance(p,b))[0]||null;
}
export function nearBartok(g,p){return nearShrineVisitor(g,p)==='bartok';}
export function validShrineVisitorDialogue(g,p){
 const u=p.ui;
 return u?.shop==='npc-dialogue'&&visitorIds.includes(u.npcId)&&u.ownerDevice===p.device&&inShrine(g,p)&&visitorDistance(p,u.npcId)<=90;
}
export function interactShrineVisitor(g,p){
 const id=nearShrineVisitor(g,p);if(p.ui||!id)return false;
 p.ui={shop:'npc-dialogue',shrineVisitor:true,npcId:id,ownerDevice:p.device,node:'hello',index:0};
 p.consumeInput=true;p.interactUsed=true;p.moving=false;p.charge=0;p.menuRepeat=0;g.onSound?.('ui',p);return true;
}
const dialogue={
 rasputin:{
  hello:"Who disturbs my little corner of eternity? Ah, a traveler. Come closer. The green glass reveals more than you might wish to know.",
  mirror:"Anya. Always another carriage, another window. My mirror can find her, but cannot carry me across. Even dark magic has its limits.",
  relic:"The reliquary answers a quick cast with a seeking bat. Hold your attack to call a swirling flock. Handle it with care; even I have lost count of the trouble those wings can make.",
  companion:"Bartok keeps watch. Or so he claims. He is very small, very loud, and entirely convinced that he is the brains of this operation.",
 },
 bartok:{
  hello:"Psst! Over here. If he asks, I was keeping watch the whole time.",
  mirror:"That's Anya in the last carriage. See the red cushion? Her puppy has claimed the whole thing.",
  master:"The master says the circling helps him think. Between us, I just like flying. He could use a vacation, if you ask me.",
  relic:"See the green glass? One bat if you tap, a whole flock if you hold. Just don't point it at me, all right?",
 },
};
const choices={
 rasputin:[{label:'Who is in the mirror?',action:'mirror'},{label:'What does the reliquary do?',action:'relic'},{label:'Tell me about Bartok.',action:'companion'},{label:'I should be going.',action:'close'}],
 bartok:[{label:"Who's in the mirror?",action:'mirror'},{label:'Why follow Rasputin?',action:'master'},{label:'What is the green relic?',action:'relic'},{label:'Fly safe, Bartok.',action:'close'}],
};
export function shrineVisitorDialogue(g,p){
 const id=p.ui?.npcId;if(!dialogue[id])return null;
 const actor=shadowReliquaryActors(g.trainTest?.time||0,[p]).find(v=>v.role===id).actor;
 return {npc:actor,title:actor.name,text:dialogue[id][p.ui.node]||dialogue[id].hello,choices:choices[id],notice:p.ui.notice||'',quest:null};
}
export function bartokDialogue(g,p){return shrineVisitorDialogue(g,p);}
export function shrineVisitorAction(g,p,action){
 const u=p.ui;if(!visitorIds.includes(u?.npcId))return false;
 if(!validShrineVisitorDialogue(g,p)){p.ui=null;p.consumeInput=true;return true;}
 const list=choices[u.npcId];
 if(['next','prev','down','up'].includes(action)){u.index=((u.index||0)+(['next','down'].includes(action)?1:-1)+list.length)%list.length;return true;}
 if(action==='use')action=list[u.index||0]?.action;
 if(action?.startsWith('choice:'))action=list[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(list.some(c=>c.action===action)){u.node=action;u.index=0;delete u.notice;}
 return true;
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
