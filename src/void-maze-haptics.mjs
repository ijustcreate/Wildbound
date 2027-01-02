import {voidMazeHapticStrength} from './void-maze-layout.mjs';
const safely=fn=>{try{fn()?.catch?.(()=>{});}catch{}};
export class VoidMazeHaptics {
 constructor(){this.running=new Map();}
 update(game,{active=true,enabled=true,pads=[],navigator=globalThis.navigator,desktop=globalThis.desktop,touch=false,now=0}={}){
  const desired=new Map();
  if(active&&enabled&&game.phase==='play')for(const p of game.players||[]){
   const level=voidMazeHapticStrength(game,p);if(level<=0)continue;
   if(p.device?.startsWith('pad:')){
    const index=Number(p.device.slice(4)),pad=Array.from(pads).find(q=>q?.index===index);
    if(!pad)continue;
    const motor=pad.vibrationActuator??pad.hapticActuators?.[0];
    if(motor?.playEffect)desired.set(p.device,{level,play:(s,w,d)=>safely(()=>motor.playEffect('dual-rumble',{duration:d,strongMagnitude:s,weakMagnitude:w})),stop:()=>safely(()=>motor.reset?.()??motor.playEffect('dual-rumble',{duration:0,strongMagnitude:0,weakMagnitude:0}))});
    else if(pad.nativeKey&&pad.hasRumble&&desktop?.rumbleNativeGamepad)desired.set(p.device,{level,play:(s,w,d)=>safely(()=>desktop.rumbleNativeGamepad(index,s,w,d)),stop:()=>safely(()=>desktop.rumbleNativeGamepad(index,0,0,0))});
    else if(motor?.pulse)desired.set(p.device,{level,play:(s,w,d)=>safely(()=>motor.pulse(Math.max(s,w),d)),stop:()=>safely(()=>motor.pulse(0,0))});
   }else if(p.device==='keyboard'&&touch&&typeof navigator?.vibrate==='function'){
    desired.set('touch',{level,play:(s,w,d)=>safely(()=>navigator.vibrate(Math.round(d*(.45+.55*level)))),stop:()=>safely(()=>navigator.vibrate(0))});
   }
  }
  for(const [key,old] of this.running)if(!desired.has(key)){old.stop();this.running.delete(key);}
  for(const [key,target] of desired){
   const old=this.running.get(key),magnitude=.10+target.level*.48;
   // Fixed bounded 140ms pulse; avoid resetting hardware each render frame.
   if(!old||now>=old.next){target.play(magnitude,.14+target.level*.48,140);this.running.set(key,{...target,next:now+180});}
  }
 }
}
