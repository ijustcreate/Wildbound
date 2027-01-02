import data from './forest-fox-data.mjs';
import {ensureFoxSwipe} from './fox-attack-motion.mjs';
export function activeVixenLeap(actor,time){
 if(!actor.vixenPresto||actor.hp<=0||actor.dead||actor.stun>0||actor.frozen>0||actor.hit>0||actor.flash>0||actor.sleeping||actor.state==='snared'||actor.night?.phase!=='bite'||!Number.isFinite(actor.vixenLeapProgress))return false;
 return !Number.isFinite(time)||(Number.isFinite(actor.vixenLeapAt)&&time-actor.vixenLeapAt>=-.01&&time-actor.vixenLeapAt<.12);
}
export function defaultForestFoxMotion(){
 const model=structuredClone(data);
 // Boss-only authored contact-to-contact leap. Use the existing donor
 // skeleton with explicit joint keys at launch, tuck, extension and landing.
 // Root height remains with the renderer's separate cosmetic lift.
 const feet=['frontPawL','frontPawR','rearPawL','rearPawR'];
 const get=(clip,index)=>model.clips[clip].keys[index].joints;
 const contact=(frame,clip,index)=>({frame,joints:Object.fromEntries(Object.keys(model.joints).map(n=>[n,(get(clip,index)[n]||[0,0,0]).slice()]))});
 const leap=[contact(0,'bite',0),contact(2,'jump_start',8),contact(5,'jump',7),contact(8,'jump_land',7),contact(10,'bite',0)];
 for(const k of leap.slice(1,-1)){
   const min=Math.min(...feet.map(n=>model.joints[n].position[2]+k.joints[n][2]));
   // Remove donor root lift, not articulation. A separate world-space
   // visual arc raises all limbs together without changing collision.
   for(const v of Object.values(k.joints))v[2]-=min;
 }
 model.clips.vixen_leap={length:11,fps:25,loop:false,keys:leap};
 return ensureFoxSwipe({version:1,type:'forest_fox',name:'Forest fox / NPC 36512',...model,
  palette:{outline:'#3c302a',shade:'#9d522f',body:'#c66e35',light:'#d88747',cream:'#ecdfc2',creamShade:'#bcb198',creamLight:'#ecdfc2',boots:'#3c302a',bootLight:'#615044',eye:'#b4c977',nose:'#302a26'},
  shape:{bodyWidth:6.3,headRadius:6.2,limbWidth:3.5,tailWidth:5.4},
  visibility:Object.fromEntries(Object.keys(model.joints).map(n=>[n,Array(8).fill(true)]))});
}
