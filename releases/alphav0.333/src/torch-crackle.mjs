import {submergedEquipment} from './swim-equipment.mjs';
export const torchLitForAudio=p=>!!p&&p.hp>0&&!submergedEquipment(p)&&[p.equipment?.hand1,p.equipment?.hand2].includes('torch');
export function nextTorchCrackle(state,p,now,active=true,random=Math.random){
 if(!active||!torchLitForAudio(p)){state.delete(p);return false;}
 const at=state.get(p);
 if(at===undefined){state.set(p,now+1.4+random()*2);return false;}
 if(now<at)return false;
 state.set(p,now+2.1+random()*4.3);return true;
}
// Original short stochastic ember pops, not a continuous ambience recording.
export function synthesizeTorchCrackle(ctx){
 const rate=ctx.sampleRate||44100,buffer=ctx.createBuffer(1,Math.ceil(rate*.31),rate),out=buffer.getChannelData(0);
 let seed=0x9a7845d,prev=0;
 for(let i=0;i<out.length;i++){
  const t=i/rate;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const n=(seed/4294967296)*2-1;
  const env=[.022,.103,.228].reduce((v,start)=>v+((t>=start)?Math.exp(-(t-start)*97):0),0);
  const hi=n-prev*.72;prev=n;out[i]=Math.max(-1,Math.min(1,hi*.43*env));
 }
 return buffer;
}