// The shop transaction owns elapsed and readiness; this module only poses the art.
// One full turn of the auger advances the purchased object to the shelf lip.
const clamp=t=>Math.max(0,Math.min(1,t));
export const VEND_PUSH=.68,VEND_CHUTE=1.24,VEND_TRAY=1.38,VEND_END=1.6;
export const vendingBay=i=>({x:73+((i%3)*91),y:85+Math.floor(i/3)*83});
export function vendingPose(slot,elapsed) {
 const {x,y}=vendingBay(slot),t=Math.max(0,Number(elapsed)||0);
 if(t<VEND_PUSH){
   const p=clamp(t/VEND_PUSH),turn=p*p*(3-2*p);
   return {stage:'push',turn,x:x+Math.round(3*turn),y:y+Math.round(9*turn),angle:.16*Math.sin(turn*Math.PI),scale:1+.08*turn};
 }
 if(t<VEND_CHUTE){
   const p=clamp((t-VEND_PUSH)/(VEND_CHUTE-VEND_PUSH));
   return {stage:'fall',turn:1,x:x+3+(155-x-3)*p*p*.18,y:y+9+(403-y-9)*p*p,angle:.16+p*1.1,scale:1.08};
 }
 if(t<VEND_TRAY)return {stage:'chute',turn:1};
 const p=clamp((t-VEND_TRAY)/(VEND_END-VEND_TRAY)),bounce=Math.sin(Math.PI*p);
 return {stage:'tray',turn:1,x:155,y:461-8*bounce+5*(1-p),angle:.1*(1-p),scale:.85,alpha:1-.35*p};
}
