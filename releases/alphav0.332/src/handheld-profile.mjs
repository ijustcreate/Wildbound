// Isolated native handheld settings. The ordinary desktop/web entry point
// does not load handheld-preflight.js, so these functions retain their old values.
export const HANDHELD_FACE_NAMES=Object.freeze(['B','A','Y','X','L1','R1','L2','R2','Select','Start','L3','R3','D-up','D-down','D-left','D-right']);
export function handheldProfile(scope=globalThis){return scope.wildboundHandheld?.enabled===true?scope.wildboundHandheld:null;}
export function handheldNativeControls(profile=handheldProfile()){return !!profile&&profile.browserStandardInput!==true;}
// Native input semantics and handheld performance tuning are independent.
// Windows/HTTPS handheld-layout QA uses the same cache/budget behavior.
export function handheldPerformanceProfile(profile=handheldProfile()){return !!profile;}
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

// Real, timestamped boot milestones for the native launch log. Never advance
// the animation according to synthetic progress or label unfinished assets ready.
export function markHandheldBoot(phase,{once=false,scope=globalThis,now=()=>performance.now(),log=console.info}={}){
 if(!handheldProfile(scope))return;
 const boot=scope.wildboundBoot;
 if(!boot)return;
 const phases=boot.phases??=[];
 if(once&&phases.some(entry=>entry.phase===phase))return;
 const ms=Math.round(now()-(boot.importStarted??boot.firstDraw??0));
 phases.push({phase,ms});log('[Wildbound handheld boot] '+phase+' '+ms+'ms (loader '+boot.mode+')');
 boot.reportPhase?.(phase,ms);
}
// Only the untouched initial main-app Game can be reused; subsequent returns,
// party changes and save restores are intentionally excluded.
export function reuseHandheldInitialLobby({initialBoot=false,game,screen,keepParty=false},profile=handheldProfile()){
 return !!(profile&&initialBoot&&!keepParty&&screen==='home'&&game?.phase==='lobby'&&game.players?.length===0);
}
// Yield only when work exceeds its budget, not for every sprite. The fallback
// spinner and compositor can paint between groups; data remains complete.
export async function visitHandheldStartupEntries(entries,visit,{budgetMs=16,now=()=>performance.now(),yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
 let started=now();
 for(let i=0;i<entries.length;i++){
  visit(entries[i]);
  if(i+1<entries.length&&now()-started>=budgetMs){
   await yieldTask();started=now();
  }
 }
}


// Give the native renderer a turn between independent startup work batches.
// No artificial completion delay: resolve on the next paint opportunity or
// a bounded fallback when the embedder is not delivering animation frames.
export function yieldHandheldStartup(profile=handheldProfile(),{
 request=globalThis.requestAnimationFrame, timer=globalThis.setTimeout, cancel=globalThis.clearTimeout
}={}){
 if(!profile)return Promise.resolve();
 return new Promise(resolve=>{
  let finished=false;
  const done=()=>{if(finished)return;finished=true;cancel(timeout);resolve();};
  const timeout=timer(done,50);
  try{if(typeof request==='function')request.call(globalThis,()=>timer(done,0));else timer(done,0);}catch{timer(done,0);}
 });
}
