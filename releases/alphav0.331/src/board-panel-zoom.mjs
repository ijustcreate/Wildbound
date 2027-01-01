// Presentation-only FLIP for the existing #board-panel and its one live board canvas.
// No board rule, input gate, event timer, RNG or simulation can be reached here.
export const BOARD_PANEL_ZOOM_MS=340;
const clamp01=n=>Math.max(0,Math.min(1,n));
export const boardZoomEase=t=>{t=clamp01(t);return t*t*(3-2*t);};
const rectOK=r=>r&&[r.left,r.top,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0;
// Anchor the canvas (not variable-height turn text) and scale uniformly. The
// actual board aspect ratio, sprites, dice and authored art never warp.
export function boardZoomInverse(from,to,panel){
 if(!rectOK(from)||!rectOK(to)||!rectOK(panel))return null;
 const scale=from.width/to.width;
 if(!Number.isFinite(scale)||scale<=0)return null;
 return {scale,x:from.left-to.left-(to.left-panel.left)*(scale-1),
  y:from.top-to.top-(to.top-panel.top)*(scale-1)+(from.height-to.height*scale)/2};
}
export function boardZoomPose(inverse,elapsed,duration=BOARD_PANEL_ZOOM_MS){
 const progress=duration>0?clamp01(elapsed/duration):1,ease=boardZoomEase(progress),remaining=1-ease;
 if(progress>=1)return {x:0,y:0,scale:1,ease:1,done:true};
 return {x:inverse.x*remaining,y:inverse.y*remaining,scale:1+(inverse.scale-1)*remaining,ease,done:false};
}
export const BOARD_ZOOM_PREF='wildbound-board-roll-zoom-qa';
export function boardZoomExperimentEnabled(search=globalThis.location?.search||'',storage=globalThis.localStorage){
 try{
  const query=new URLSearchParams(search);
  if(query.has('boardZoom'))return query.get('boardZoom')==='1';
  return storage?.getItem(BOARD_ZOOM_PREF)==='on';
 }catch{return false;}
}
export class BoardPanelZoom {
 constructor(panel,canvas,{duration=BOARD_PANEL_ZOOM_MS,computedStyle=p=>getComputedStyle(p)}={}){
  this.panel=panel;this.canvas=canvas;this.duration=duration;this.computedStyle=computedStyle;
  this.rolling=false;this.motion=null;this.inline=null;this.lastScale=1.9;this.viewport=null;
 }
 finishMotion(){
  if(this.inline){for(const [key,value] of Object.entries(this.inline))this.panel.style[key]=value;this.inline=null;}
  this.motion=null;
 }
 reset(){
  this.finishMotion();this.rolling=false;this.viewport=null;this.lastScale=1.9;
  this.panel.classList.remove('board-sequence');this.panel.classList.add('hidden');
 }
 applyPose(now){
  if(!this.motion)return;
  const {inverse,start,base}=this.motion,pose=boardZoomPose(inverse,now-start,this.duration);
  if(pose.done){this.finishMotion();return;}
  this.panel.style.transformOrigin='0 0';
  this.panel.style.zIndex='80';
  this.panel.style.transform=`translate(${pose.x}px,${pose.y}px) ${base} scale(${pose.scale})`;
 }
 sync({rolling=false,pinned=false,blocked=false,now=performance.now(),reducedMotion=false,viewport=''}={}){
  const p=this.panel,canvas=this.canvas;
  if(blocked||!p||!canvas){this.reset();return false;}
  const resized=this.viewport!==null&&this.viewport!==viewport;this.viewport=viewport;
  if(resized||reducedMotion)this.finishMotion();
  if(rolling!==this.rolling){
   // If the board wasn't pinned, expose its real compact layout for the
   // first geometry measurement; no additional element is ever created.
   p.classList.remove('hidden');
   const from=canvas.getBoundingClientRect();
   const wasScale=this.lastScale;
   this.finishMotion();p.classList.toggle('board-sequence',rolling);
   const to=canvas.getBoundingClientRect(),panel=p.getBoundingClientRect();
   const inverse=boardZoomInverse(from,to,panel);
   if(!resized&&!reducedMotion&&inverse&&Math.abs(inverse.x)+Math.abs(inverse.y)+Math.abs(inverse.scale-1)*100>.01){
    const computed=this.computedStyle(p).transform;
    const base=computed&&computed!=='none'?computed:'';
    this.inline={transform:p.style.transform,transformOrigin:p.style.transformOrigin,zIndex:p.style.zIndex};
    this.motion={inverse,start:now,base,returning:!rolling,fromScale:wasScale};
   }
   this.rolling=rolling;
  }
  this.applyPose(now);
  const visible=rolling||pinned||!!this.motion?.returning;
  p.classList.toggle('hidden',!visible);
  return visible;
 }
 // Maintain the original event camera reveal, then ease it back to full board
 // during the return flight. This never modifies roll.elapsed or event state.
 sceneScale(scale,now){
  if(this.motion?.returning){const t=boardZoomEase((now-this.motion.start)/this.duration);scale=this.motion.fromScale+(scale-this.motion.fromScale)*t;}
  this.lastScale=scale;return scale;
 }
}
