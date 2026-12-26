import {babblefishSpecies,babblefishLines,BABBLEFISH_EMOTES,BABBLEFISH_PAIRS} from './babblefish-dialogue.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {drawFriendshipHeart} from './friendship-hearts.mjs';

// Ambient conversations are presentation only. Never write to actors, save data,
// AI paths, global particles or simulation RNG. Actual painted animals supply
// anchors; no additional population scans, world queries or navigation.
const frames=new WeakMap(),states=new WeakMap(),textures=new Map();
export const BABBLE_LIMITS=Object.freeze({candidates:48,holders:4,range:145,interval:20,actorCooldown:90,speciesCooldown:36});
const now=g=>Number.isFinite(g.time)?g.time:0;
function carried(list,depth=0,budget={n:96}){
 if(!Array.isArray(list)||depth>4)return false;
 for(const item of list){if(--budget.n<0)return false;if(!item)continue;if(item.type==='babblefish'&&item.qty>0||item.sockets?.includes('babblefish'))return true;if(item.contents&&carried(item.contents,depth+1,budget))return true;}
 return false;
}
export function carriesBabblefish(p){
 if(!p||p.hp<=0)return false;
 const loadout=p.controlMainLoadout||p;
 if(carried(loadout.inventory))return true;
 for(const [slot,id] of Object.entries(loadout.equipment||{}))if(id&&loadout.equipmentSockets?.[slot]?.includes('babblefish'))return true;
 return false;
}
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function unit(seed){return (seed%10007)/10007;}
function stateFor(r,g,scene,holders){
 let state=states.get(r);
 if(state?.game!==g||state.scene!==scene||state.holders!==holders){
  state={game:g,scene,holders,next:now(g)+2+unit(hash(scene+holders))*3,serial:0,actor:new Map(),species:new Map(),last:new Map(),cue:null};
  states.set(r,state);
 }
 return state;
}
export function beginBabblefishFrame(r,g,seal=false){
 frames.delete(r.ctx);
 if(r.babblefishProbe?.active)r.babblefishProbe.active=false;
 if(seal||g.openingBoard||g.phase!=='play'&&g.phase!=='won'||g.worldTravel||g.trainTest?.wildLandsOverview||g.phase==='sealing')return;
 const owners=r.cameraOwnerIds;
 const holders=(g.players||[]).filter(p=>(!owners?.length||owners.includes(p.id))&&!p.ui&&carriesBabblefish(p)).slice(0,BABBLE_LIMITS.holders);
 if(!holders.length){states.delete(r);if(r.babblefishDebug)r.babblefishDebug={reason:'no holder'};return;}
 const scene=[g.trainTest?.design?.activeRoom||g.generatedEnvironment||'world',g.trainTest?.activeTwilightReality||'',...holders.map(p=>p.room||p.wildLandsRoom||'surface')].join('|');
 const state=stateFor(r,g,scene,holders.map(p=>p.id).join(','));
 const t=now(g);if(r.babblefishDebug)r.babblefishDebug={t,next:state.next,holders:holders.map(p=>({id:p.id,x:p.x,y:p.y,ui:p.ui})),scene};if(state.cue&&t>=state.cue.until)state.cue=null;
 if(!state.cue&&t<state.next)return;
 frames.set(r.ctx,{r,g,state,t,holders,positions:new Map(),candidates:new Map(),seen:0});
}
export const babblefishObserving=c=>frames.has(c);
export function cancelBabblefishFrame(r){frames.delete(r.ctx);}
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
export function observeBabblefishCritter(c,a,{x=a?.x,y=a?.y,offset=12,kind,id,generic=false}={}){
 const frame=frames.get(c);if(!frame||!a||!Number.isFinite(x)||!Number.isFinite(y)||a.hp!=null&&a.hp<=0||a.dead||a.hidden||c.globalAlpha<.55)return;
 // Generic animator passes real player actors as well; anchor a holder to their
 // actual drawn location even on local-coordinate Hogwarts and split cameras.
 const holder=frame.holders.find(p=>p===a||a.device&&a.id===p.id);
 if(holder){const m=c.getTransform();frame.positions.set(holder.id,point(m,x,y));return;}
 // Animator also paints ordinary enemies. Only explicit ambient species or
 // nonhostile animals/companions qualify in this shared generic draw path.
 if(generic&&a.hp>0&&!a.stationCatId&&!a.neutral&&!a.pet&&!a.hunterPet&&!a.friendly&&a.owner==null&&a.allyOwner==null&&a.hostile!==false&&!['ally','neutral'].includes(a.faction))return;
 if(!kind&&a.faction==="enemy"&&!a.pet&&!a.hunterPet)return;
 const species=babblefishSpecies(kind||a);
 if(!species)return;
 const key=species+':'+String(id??a.id??a.stationCatId??a.visualSeed??a.phase??Math.round(x/64)+','+Math.round(y/64));
 const cue=frame.state.cue;
 if(cue&&key!==cue.speaker&&key!==cue.partner)return;
 if(frame.candidates.size>=BABBLE_LIMITS.candidates&&!frame.candidates.has(key))return;
 if(frame.candidates.has(key))return;
 const m=c.getTransform(),at=point(m,x,y-offset);
 frame.candidates.set(key,{key,species,...at});frame.seen++;
}
function holderNear(frame,at,base,w,h){
 const density=Math.hypot(base.a,base.b)||1;
 const {r,holders}=frame;
 // Native player anchors are preferable. Single visible owner fallback uses
 // the camera center only in outdoor world coordinates, never another pane.
 for(const p of holders){
  let q=frame.positions.get(p.id);
  if(!q&&!p.room&&!frame.g.trainTest?.design?.activeRoom&&r.camera){
   const cam=r.camera;q=point(base,w/2+(p.x-cam.x)*cam.zoom,h/2+(p.y-cam.y)*cam.zoom);
  }
  if(q&&Math.hypot(at.x-q.x,at.y-q.y)<=BABBLE_LIMITS.range*density)return true;
 }
 return false;
}
function trim(map){while(map.size>96)map.delete(map.keys().next().value);}
function choose(frame,visible){
 const {state,t}=frame;
 state.serial++;const seed=hash(state.scene+':'+state.serial+':'+state.holders);
 state.next=t+BABBLE_LIMITS.interval+unit(seed)*15;
 const eligible=visible.filter(a=>(state.actor.get(a.key)||0)<=t&&(state.species.get(a.species)||0)<=t&&babblefishLines(a.species).length);
 if(!eligible.length){state.next=t+2.5;return null;}
 const actor=eligible[seed%eligible.length],lines=babblefishLines(actor.species);
 let index=hash(seed+actor.key)%lines.length;
 if(index===state.last.get(actor.species)&&lines.length>1)index=(index+1)%lines.length;
 state.last.set(actor.species,index);
 const others=eligible.filter(a=>a.key!==actor.key&&Math.hypot(a.x-actor.x,a.y-actor.y)<90*(frame.density||1)&&(a.species!==actor.species||BABBLEFISH_PAIRS[actor.species+':'+a.species]));
 const partner=others.length&&unit(hash(seed+'answer'))<.23?others[hash(seed+'partner')%others.length]:null;
 state.actor.set(actor.key,t+BABBLE_LIMITS.actorCooldown);state.species.set(actor.species,t+BABBLE_LIMITS.speciesCooldown);
 if(partner){state.actor.set(partner.key,t+BABBLE_LIMITS.actorCooldown);state.species.set(partner.species,t+BABBLE_LIMITS.speciesCooldown);}
 trim(state.actor);trim(state.species);
 const exchanges=[
  ["Lovely day for little feet.","And little wings!"],
  ["Have you seen the sky today?","I was just looking at it."],
  ["Psst. Want to be friends?","I thought we already were!"],
  ["Any news, neighbour?","Not a crumb!"],
  ["I'm practicing being brave.","You're doing brilliantly."],
  ["Hello, tiny adventurer.","Hello, tiny friend."],
 ];
 let speaker=actor,responder=partner;
 let pairs=partner&&BABBLEFISH_PAIRS[actor.species+':'+partner.species];
 if(partner&&!pairs){pairs=BABBLEFISH_PAIRS[partner.species+':'+actor.species];if(pairs){speaker=partner;responder=actor;}}
 const exchange=partner?(pairs||exchanges)[hash(seed+'reply')%(pairs||exchanges).length]:null;
 return {speaker:speaker.key,species:speaker.species,text:exchange?.[0]||lines[index],partner:responder?.key,partnerSpecies:responder?.species,reply:exchange?.[1]||null,start:t,until:t+(partner?5.5:3.6)};
}
function speechSprite(text){
 if(textures.has(text))return textures.get(text);
 if(!globalThis.document)return null;
 const canvas=document.createElement('canvas');canvas.width=200;canvas.height=100;
 const c=canvas.getContext('2d'),b=drawWorldSpeech(c,{text,width:200,height:100,maxWidth:158,maxLines:3,anchorX:100,anchorY:85});
 if(!b)return null;
 const sprite={canvas,anchorX:100,anchorY:85};
 if(textures.size>=32)textures.delete(textures.keys().next().value);textures.set(text,sprite);
 return sprite;
}
const cuePixels={sparkle:['00100','00100','11111','00100','00100'],question:['01110','10001','00010','00100','00000','00100'],surprise:['00100','00100','00100','00100','00000','00100'],happy:['10001','00000','10001','01110'],sleep:['11111','00010','00100','01000','11111'],sad:['10001','00000','01110','10001']};
function drawCue(c,kind,x,y,t){
 const spec=BABBLEFISH_EMOTES?.[kind],emote=Array.isArray(spec)?spec[Math.floor(t*2)%spec.length]:spec;
 const k=emote||'heart',lift=Math.sin(t*4)*1.5;
 if(k==='heart'||k==='love'){drawFriendshipHeart(c,x,y+lift,9);return;}
 const pixels=cuePixels[k]||cuePixels.sparkle;
 c.fillStyle=k==='sad'?'#9ed8ed':k==='surprise'?'#ffe39a':'#e7f5d8';
 for(let row=0;row<pixels.length;row++)for(let col=0;col<pixels[row].length;col++)if(pixels[row][col]==='1')c.fillRect(Math.round(x-2+col),Math.round(y-3+row+lift),1,1);
}
export function finishBabblefishFrame(r,g){
 const frame=frames.get(r.ctx);frames.delete(r.ctx);
 if(!frame||frame.r!==r||frame.g!==g)return;
 const {state,t}=frame,c=r.ctx,{w,h}=r.viewport,base=c.getTransform(),density=Math.hypot(base.a,base.b)||1;
 frame.density=density;
 const visible=[];
 for(const a of frame.candidates.values()){
  const sx=(a.x-base.e)/density,sy=(a.y-base.f)/density;
  if(sx<10||sy<12||sx>w-10||sy>h-8||!holderNear(frame,a,base,w,h))continue;
  visible.push({...a,sx,sy});
 }
 if(r.babblefishDebug)Object.assign(r.babblefishDebug,{seen:frame.seen,visible:visible.map(a=>a.species),positions:[...frame.positions.values()],first:[...frame.candidates.values()].slice(0,4),base:{a:base.a,e:base.e,f:base.f},w,h});
 if(!state.cue)state.cue=choose(frame,visible);
 const cue=state.cue;
 if(!cue)return;
 const primary=visible.find(a=>a.key===cue.speaker),partner=visible.find(a=>a.key===cue.partner);
 if(!primary&&!partner){state.cue=null;return;}
 const answer=partner&&cue.reply&&t-cue.start>=2.6,actor=answer?partner:primary,text=answer?cue.reply:cue.text;
 if(!actor)return;
 const sprite=speechSprite(text),age=t-cue.start,alpha=Math.min(1,age*4,(cue.until-t)*4);
 c.save();c.globalAlpha*=Math.max(0,alpha);
 // Tiny, pixel-sized emote + cached native speech; no full chat UI.
 drawCue(c,actor.species,actor.sx,actor.sy-1,age);
 if(sprite){const scale=.66,sw=sprite.canvas.width*scale,sh=sprite.canvas.height*scale;
   const x=Math.max(0,Math.min(w-sw,actor.sx-sprite.anchorX*scale)),y=Math.max(-8,Math.min(h-sh,actor.sy-(sprite.anchorY+11)*scale));
   c.drawImage(sprite.canvas,Math.round(x),Math.round(y),sw,sh);
 }
 c.restore();
 r.babblefishProbe={species:actor.species,text,partner:!!cue.partner,holders:frame.holders.map(p=>p.id),observed:frame.seen,active:true};
}
