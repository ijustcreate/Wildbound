import {openCemeteryDialogue} from './cemetery-dialogue.mjs';
import {rejectGiantEntry} from './strange-mushroom.mjs';
import {wildCemeteryGraves} from './wild-cemetery-site.mjs';
import {COTTAGE,cottageTarget,lodge,threshold} from './keeper-cottage.mjs';
import {cemeteryPerson,cemeteryConversation} from './cemetery-residents.mjs';
import {harvestRoses} from './rose-growth.mjs';
import {give,take} from './items.mjs';
const WEDDING_RING='buried_wedding_ring';
const hasWeddingRing=p=>p.hp>0&&p.inventory?.some(i=>i?.type===WEDDING_RING&&i.qty>0);
import {enableExpeditionLayers,switchPartitionedExpeditionLayer,withExpeditionTravellers} from './expedition-player-layers.mjs';

import {cemeteryDoors} from './regions/cemetery/cemetery-doors.mjs';
export {cemeteryDoors};

export const vaultColors=[['#33517a','#77b9d0'],['#753249','#de6972'],['#745329','#efb95d'],['#285657','#7fceb0'],['#533e74','#c391d7']];
export function vaultIndex(p){
 return Math.max(0,cemeteryDoors.findIndex(d=>d.x===p.x&&d.y===p.y));
}
export const VAULTS='cemetery-vaults';
const tile=24,width=88,height=46,left=6944,top=4272;
const centers=[[13,11],[43,11],[73,11],[23,34],[63,34]];
const point=(x,y)=>({x:(x+.5)*tile,y:(y+.5)*tile});
export const stairs=centers.map(([x,y])=>({x:left+(x+.5)*tile,y:top+(y+5.5)*tile}));
export const vaultFloor={tile,width,height,seed:753,tiles:new Uint8Array(width*height),decorations:[],candles:[]};
const carve=(x,y)=>{vaultFloor.tiles[y*width+x]=1;};
function decorate(kind,x,y,solid=false){
 vaultFloor.decorations.push({kind:'crypt_'+kind,...point(x,y)});
 if(solid)vaultFloor.tiles[y*width+x]=0;
}
for(const [i,[x,y]] of centers.entries()){
 const w=[8,10,8,7,9][i];
 for(let j=-7;j<=7;j++)for(let k=-w;k<=w;k++)
  if(Math.abs(j)+Math.abs(k)<=w+5)carve(x+k,y+j);
 decorate('rune',x,y);
 // Reserve the bier and twin stone burial niches against the back wall.
 for(const side of [-1,1])for(let dy=-6;dy<=-5;dy++)
  vaultFloor.tiles[(y+dy)*width+x+side*3]=0;
 vaultFloor.tiles[(y-4)*width+x]=0;
 for(const side of [-1,1]){
  for(const dy of [-4,3]){
   decorate('obelisk',x+side*(w-3),y+dy,true);
   vaultFloor.candles.push({...point(x+side*(w-3),y+dy+1),phase:i+side});
  }
  decorate(i%2?'chain':'web',x+side*(w-2),y-6);
  decorate('rubble',x+side*(w-1),y+2);
  vaultFloor.candles.push({...point(x+side*2,y-4),phase:side});
 }
}
for(const [start,end,bend] of [[21,33,-2],[53,65,2]]){
 for(let x=start;x<=end;x++){
  const y=11+(x>start+2&&x<end-2?bend:0);
  for(let j=-2;j<=2;j++)carve(x,y+j);
  if(x===start+5||x===end-4)vaultFloor.candles.push({...point(x,y-2),phase:x});
 }
}
export function vaultBlocked(x,y,r=8){
 const a=(x-left)/tile,b=(y-top)/tile;
 for(let j=Math.floor(b-r/tile);j<=Math.floor(b+r/tile);j++)
  for(let i=Math.floor(a-r/tile);i<=Math.floor(a+r/tile);i++)
   if(i<0||i>=width||!vaultFloor.tiles[j*width+i])return true;
 return false;
}
export const vaultOrigin={x:left,y:top};

const first='Agnes Bram Celia Dorian Elsie Fen Gideon Hazel Iris Jasper Kit Lark Merrin Nell Orin Pearl Quill Rowan Sylvie Tobias Una Vera Wilf Yara Zinnia Ada Corin Edwin Florence Hugh'.split(' ');
const last='Ashcroft Bell Briarwick Calder Crowe Dale Everly Fallow Gray Hawthorn Holloway Ives Keene Locke Marsh Nightingale Oakley Pike Reed Rook Sable Thorne Vale Wren Yew Banks Finch Moor Salt Whitlock'.split(' ');
export function inscription(id){
 let hash=2166136261;
 for(const c of String(id))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
 return first[hash%first.length]+' '+last[Math.floor(hash/first.length)%last.length];
}
export function cemeteryTarget(t,p){
 if(!t.design.wildLands||p.trainRide||p.pirateRide||p.swimming||p.ui)return;
 const home=cottageTarget(t,p);
 if(home)return home;
 if(t.design.activeRoom===VAULTS){
  const i=stairs.findIndex(s=>Math.hypot(p.x-s.x,p.y-s.y)<48);
  const shrine=stairs.findIndex(s=>Math.hypot(p.x-s.x,p.y-(s.y-216))<54);
  if(shrine===3&&t.cemeteryStory?.shell===1)return {shell:true,label:'TAKE SINGING SHELL'};
  if(shrine>=0)return {shrine,label:'READ MEMORIAL'};
  if(i>=0)return {i,label:'ASCEND · '+cemeteryDoors[i].name.toUpperCase()};
  return;
 }
 if(t.design.activeRoom||!t.nativeCollision)return;
 let nearest,range=51;
 for(let j=Math.floor((p.y-54)/256);j<=Math.floor((p.y+54)/256);j++)
  for(let k=Math.floor((p.x-54)/256);k<=Math.floor((p.x+54)/256);k++)
   for(const o of t.nativeCollision.get(k+':'+j)||[]){
    if(o.depleted||!o.graveyard)continue;
    const distance=Math.hypot(o.x-p.x,o.y-p.y);
    if(distance>=range)continue;
    if(o.rose&&!o.picked&&!t.pickedRoses?.[o.id]&&distance<37)nearest={bush:o,label:'PICK ROSES'};
    else if(o.kind==='gravestone'&&distance<33)nearest={stone:o,label:'Read'};
    else if(o.kind==='mausoleum'&&p.y>=o.y-3&&Math.abs(o.x-p.x)<32){
     const i=cemeteryDoors.findIndex(d=>d.x===o.x&&d.y===o.y);
     if(i<0)continue;
     if(i===3&&!t.cemeteryStory?.shell)return {locked:true,label:'LOCKED - SPEAK TO MARIS'};
     nearest={i,label:'DESCEND · '+cemeteryDoors[i].name.toUpperCase()};
    }else continue;
    range=distance;
   }
 if((nearest?.bush&&range<=26)||(nearest?.i!=null&&range<=32))return nearest;
 const talk=cemeteryPerson(t,p,cemeteryDoors);
 if(talk&&(!nearest||Math.hypot(talk.person.x-p.x,talk.person.y-p.y)<range)){
  if(talk.person.id===2&&hasWeddingRing(p))return {...talk,returnRing:true,label:'RETURN LOST WEDDING RING TO BRAM'};
  return talk;
 }
 return nearest;
}
export const tomorrowStone=wildCemeteryGraves()[5];
const recordFor=(t,p)=>t.tomorrowGraves?.find(q=>q.name===p.name);
function readTomorrow(g,p,target){
 const t=g.trainTest,clock=g.sky?.elapsed||0;
 let q=recordFor(t,p);
 const own=target.stone?.id===tomorrowStone.id;
 if(!own&&!(target.shrine===1&&q?.step==='echo'))return false;
 if(!q){
  q={name:p.name,step:'wait',night:(Math.floor(clock/480)+1)*480+300};
  (t.tomorrowGraves??=[]).push(q);
 }
 let text;
 if(!own){
  q.step='return';
  text='Your shadow steps out of the Ivy memorial. Take it back to your headstone.';
 }else if(q.step==='wait'&&(clock<q.night||clock%480>=450||clock%480<300)){
  text=p.name+' · Died TOMORROW. Return here '+(clock<q.night-300?'tomorrow night.':'after dark.');
 }else if(q.step==='wait'||q.step==='echo'){
  q.step='echo';
  text='Your shadow is gone. Find it at the memorial inside Ivy vault.';
 }else if(q.step==='return'){
  q.step='done';p.coins+=12;
  text='Your shadow rejoins you. The date crumbles away. +12 coins';
 }else text=p.name+' · Still living. Still writing the story.';
 t.notice=text;t.noticeUntil=t.time+8;
 g.onSound?.('ui',p);g.persist?.();return true;
}
const readings=new WeakMap();
const epitaphs=['A light for every lost sailor','Her roses still bloom','He rang the last bell','The tide brought her home','At dusk we hear his song'];
export function cemeteryPrompt(t,p){
 const target=cemeteryTarget(t,p),reading=readings.get(p);
 if(target?.stone&&reading?.id===target.stone.id&&reading.until>t.time)return '';
 if(target?.shrine===1&&recordFor(t,p)?.step==='echo')return 'RECLAIM YOUR SHADOW';
 if(target?.shrine!=null&&reading?.shrine===target.shrine&&reading.until>t.time)return epitaphs[target.shrine];
 return target?.label;
}
import {requestPartyTravel} from './party-travel.mjs';
export function useCemetery(g,p,agreed=false){
 const t=g.trainTest,target=cemeteryTarget(t,p);
 if(!target)return false;
 if(readTomorrow(g,p,target)){
  if(target.stone){readings.set(p,{id:target.stone.id,until:t.time+3});g.effects?.push({x:target.stone.x,y:target.stone.y-32,text:p.name,color:'#f4e8cb',life:3});}
  return true;
 }
 if(target.basket){
  t.notice='PIP  -  If found, follow him home. He knows the way.';t.noticeUntil=t.time+6;return true;
 }
 if(target.returnRing&&hasWeddingRing(p)&&take(p.inventory,WEDDING_RING,1)){
  p.coins=(p.coins||0)+26;
  openCemeteryDialogue(g,p,target.person,'Bram: The ring I chose for Nell! I thought I had lost it forever. Thank you for bringing it home. +26 coins');
  g.uiRevision=(g.uiRevision||0)+1;
  g.onSound?.('harvest',p);g.persist?.();return true;
 }
 if(target.person){
  const text=cemeteryConversation(t,target.person);
  openCemeteryDialogue(g,p,target.person,text);
  g.onSound?.('ui',p);
  if(typeof target.person.id==='number')g.persist?.();
  return true;
 }
 if(target.locked||target.shell){
  if(target.shell)t.cemeteryStory.shell=2;
  t.notice=target.locked?'Saltwind is sealed. Speak to Maris just east of the door.':
   'A shell hums in the folded hands of Maris. Bring it east to Kit at Nightjar.';
  t.noticeUntil=t.time+9;
  g.onSound?.(target.shell?'harvest':'ui',p);
  if(target.shell)g.persist?.();
  return true;
 }
 if(target.bush){
  if(p.hp<=0||!p.inventory)return false;
  if(!give(p.inventory,'rose',3)){
   t.notice='Backpack full. Make room for three roses.';t.noticeUntil=t.time+3;
   return true;
  }
  harvestRoses(t,target.bush);
  g.uiRevision=(g.uiRevision||0)+1;
  g.onSound?.('harvest',p);
  t.notice='Picked 3 roses.';t.noticeUntil=t.time+2.5;
  g.persist?.();
  return true;
 }
 if(target.shrine!=null){
  readings.set(p,{shrine:target.shrine,until:t.time+6});
  g.onSound?.('ui',p);
  return true;
 }
 if(target.stone){
  readings.set(p,{id:target.stone.id,until:t.time+3});
  g.effects?.push({x:target.stone.x,y:target.stone.y-32,text:inscription(target.stone.id),color:'#f4e8cb',life:3});
  g.onSound?.('ui',p);
  return true;
 }
 const room=target.cottage?COTTAGE:VAULTS,exit=t.design.activeRoom===room;
 if(!exit&&rejectGiantEntry(g,p))return true;
 const dest=target.cottage?(exit?lodge:threshold):(exit?cemeteryDoors[target.i]:stairs[target.i]);
 if(!agreed&&requestPartyTravel(g,p,'cemetery:'+room+':'+exit,exit?'exit the cemetery building':'enter the cemetery building',()=>useCemetery(g,p,true)))return true;
 const travellers=agreed?g.players:[p];
 enableExpeditionLayers(g);
 withExpeditionTravellers(g,travellers,()=>switchPartitionedExpeditionLayer(g,exit?null:room));
 for(const [i,q] of travellers.entries())Object.assign(q,{x:dest.x+i*16,y:dest.y+(exit?28:-28),moving:false,jumpHeight:0,jumpVelocity:0,trainDeck:false,
  trainGround:0,trainVisualLift:0,groundHeight:0,underBridge:false,dashTime:0,slideX:0,slideY:0});
 t.previous?.clear();
 g.persist?.();
 return true;
}
