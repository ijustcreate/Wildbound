// Isolated native handheld settings. The ordinary desktop/web entry point
// does not load handheld-preflight.js, so these functions retain their old values.
export const HANDHELD_FACE_NAMES=Object.freeze(['B','A','Y','X','L1','R1','L2','R2','Select','Start','L3','R3','D-up','D-down','D-left','D-right']);
export function handheldProfile(scope=globalThis){return scope.wildboundHandheld?.enabled===true?scope.wildboundHandheld:null;}
export function handheldRasterScale(requested=2,profile=handheldProfile()){
 return profile?Math.min(requested,profile.rasterScale):requested;
}
export function handheldDensityLimit(requested=2,profile=handheldProfile()){
 return profile?Math.min(requested,1):requested;
}
// A deadline rather than a sleep avoids drift and preserves elapsed time for
// the 60 Hz fixed gameplay clock. If the CPU misses a frame, never replay a
// series of draws to catch up.
export function createHandheldFrameGate(fps=0){
 let next=null;
 const period=fps>0?1000/fps:0;
 return (now)=>{
  if(!period)return true;
  if(!Number.isFinite(now))return false;
  if(next===null||now>next+period*3){next=now+period;return true;}
  if(now+.75<next)return false;
  next=Math.max(next+period,now+period*.25);
  return true;
 };
}
// Only translate known pad-help strings, never dialogue or keyboard text.
const xboxToHandheld=Object.freeze({A:'B',B:'A',X:'Y',Y:'X',LB:'L1',RB:'R1',LT:'L2',RT:'R2',View:'Select',Menu:'Start'});
export function handheldPadText(text,device,profile=handheldProfile()){
 return profile&&String(device).startsWith('pad:')?String(text).replace(/\b(?:LB|RB|LT|RT|View|Menu|A|B|X|Y)\b/g,button=>xboxToHandheld[button]):text;
}
