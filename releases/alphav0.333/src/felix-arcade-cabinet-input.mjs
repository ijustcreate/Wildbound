// Cabinet input and viewport geometry are independent of DOM and the adventure.
// The host owns pad polling/claims; no second navigator.getGamepads loop here.
export const FELIX_ARCADE_DIALOG = 'felix-arcade-cabinet';
export const FELIX_ARCADE_MOVE_KEYS = Object.freeze({
  KeyW:[0,-1], ArrowUp:[0,-1], KeyS:[0,1], ArrowDown:[0,1],
  KeyA:[-1,0], ArrowLeft:[-1,0], KeyD:[1,0], ArrowRight:[1,0],
});
const finite = value => Number.isFinite(Number(value)) ? Number(value) : 0;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
export function cabinetVector(x=0,y=0,deadzone=0){
  x=finite(x);y=finite(y);
  const length=Math.hypot(x,y);
  if(length<=deadzone||!length)return {x:0,y:0};
  const r=deadzone?clamp((length-deadzone)/(1-deadzone),0,1):Math.min(1,length);
  return {x:x/length*r,y:y/length*r};
}
export function cabinetKeyVector(keys){
  let x=0,y=0;
  const directions=new Set();
  for(const key of keys){
    const vector=FELIX_ARCADE_MOVE_KEYS[key];
    if(vector)directions.add(vector.join(','));
  }
  for(const direction of directions){const [dx,dy]=direction.split(',').map(Number);x+=dx;y+=dy;}
  return cabinetVector(x,y);
}
export function cabinetPadVector(pad){
  const buttons=pad?.buttons||[],axes=pad?.axes||[];
  const x=Number(!!buttons[15]?.pressed)-Number(!!buttons[14]?.pressed);
  const y=Number(!!buttons[13]?.pressed)-Number(!!buttons[12]?.pressed);
  return x||y?cabinetVector(x,y):cabinetVector(axes[0],axes[1],.18);
}
// Menu focus is edge-triggered independently of the analog movement threshold.
export function cabinetMenuDirection(vector){
  if(Math.hypot(vector?.x||0,vector?.y||0)<.42)return 0;
  return Math.abs(vector.y)>=Math.abs(vector.x)?Math.sign(vector.y):Math.sign(vector.x);
}
export function cabinetStrongestVector(...vectors){
  return vectors.reduce((best,next)=>Math.hypot(next?.x||0,next?.y||0)>Math.hypot(best.x,best.y)?next:best,{x:0,y:0});
}
export function cabinetJoystickVector(clientX,clientY,rect){
  const radius=Math.max(1,Math.min(rect.width,rect.height)*.36);
  return cabinetVector((clientX-(rect.left+rect.width/2))/radius,(clientY-(rect.top+rect.height/2))/radius,.10);
}
function safeRectangle(poly,centroid,halfW,halfH){
  if(!poly||poly.length<3)return {halfW,halfH};
  // Keep a centered rectangle inside a convex dynamic co-op cell. A normal to
  // each polygon edge limits its four corners without scanning the canvas.
  let factor=1;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],dx=b.x-a.x,dy=b.y-a.y;
    const normal=Math.hypot(dx,dy);
    if(normal<.0001)continue;
    const nx=-dy/normal,ny=dx/normal;
    const distance=Math.abs((centroid.x-a.x)*nx+(centroid.y-a.y)*ny);
    const reach=Math.abs(nx)*halfW+Math.abs(ny)*halfH;
    if(reach>.0001)factor=Math.min(factor,distance/reach);
  }
  return {halfW:halfW*Math.max(0,factor),halfH:halfH*Math.max(0,factor)};
}
export function cabinetOwnerPane(renderer,playerId,visible){
  const full={x:visible.left,y:visible.top,w:visible.width,h:visible.height,split:false};
  const split=renderer?.splitViews?.find(v=>v.players?.some(p=>p.id===playerId));
  const viewport=renderer?.viewport,canvas=renderer?.canvas?.getBoundingClientRect?.();
  if(!split||!viewport?.w||!viewport?.h||!canvas?.width||!canvas?.height)return full;
  const sx=canvas.width/viewport.w,sy=canvas.height/viewport.h;
  const center=split.centroid||{x:split.x+split.w/2,y:split.y+split.h/2};
  const localCenter={x:center.x*sx,y:center.y*sy};
  const wr=Math.min(center.x-split.x,split.x+split.w-center.x)*sx;
  const hr=Math.min(center.y-split.y,split.y+split.h-center.y)*sy;
  const poly=split.poly?.map(p=>({x:p.x*sx,y:p.y*sy}));
  const rect=safeRectangle(poly,localCenter,wr,hr);
  const cx=canvas.left+localCenter.x,cy=canvas.top+localCenter.y;
  const x=Math.max(visible.left,cx-rect.halfW),y=Math.max(visible.top,cy-rect.halfH);
  const right=Math.min(visible.left+visible.width,cx+rect.halfW),bottom=Math.min(visible.top+visible.height,cy+rect.halfH);
  // Below a playable physical deck size, prefer a shared close-up to cropped
  // control hardware. The host remains owner-scoped and leaves the other
  // players moving even in this compact multi-player fallback.
  return right-x>=224&&bottom-y>=250?{x,y,w:right-x,h:bottom-y,split:true}:full;
}
export function cabinetLayout(pane){
  const margin=pane.w<450||pane.h<500?7:14;
  const availableW=Math.max(1,pane.w-margin*2);
  const availableH=Math.max(1,pane.h-margin*2);
  const compact=availableW<620||availableH<620;
  const tiny=availableW<360||availableH<370;
  // The cabinet has a non-negotiable 16:9 screen; reserve hardware chrome,
  // including a usable 64px joystick, marquee and coin slot/labels.
  const chrome=tiny?158:compact?203:300;
  const bezel=tiny?26:compact?40:70;
  const width=Math.max(1,Math.min(900,availableW,Math.max(180,(availableH-chrome)*16/9+bezel)));
  return {width:Math.floor(width),height:Math.floor(availableH),left:pane.x+pane.w/2,top:pane.y+pane.h/2,compact,tiny,split:pane.split};
}

// Dedicated solo handheld play surface. Leave enough height for actual
// compact controls and a readable wrapping score/hint strip. Use integer
// 16:9 dimensions, rather than object-fit letterboxing an arbitrary box.
export function handheldCabinetLayout(pane){
 const margin=4,availableW=Math.max(0,pane.w-margin*2),availableH=Math.max(0,pane.h-margin*2);
 if(pane.split||availableW<440||availableH<350)return null;
 const frame=12,chrome=92;
 const units=Math.floor(Math.min((availableW-frame)/16,(availableH-chrome)/9));
 if(units<14)return null;
 return {width:units*16+frame,height:Math.floor(availableH),screenWidth:units*16,screenHeight:units*9,
  left:pane.x+pane.w/2,top:pane.y+pane.h/2,compact:true,tiny:false,split:false,handheldPlay:true};
}

// Physical face buttons can differ from a game's historical semantic engine
// API. The host and joined board share the remap, keeping menu A confirmation
// and both held inputs independent (including simultaneous presses).
// Controller owners requested reversed pinball sides. Keep keyboard-owned
// controls and the touch joystick's direction unchanged; pad-owned physical
// face controls and their matching on-screen A / X buttons share their labels.
export const reversedPinballPad=(config,device)=>!!config?.pinball&&String(device).startsWith('pad:');
export const cabinetActionLabel=(config,device)=>reversedPinballPad(config,device)?config.secondary:config.action;
export const cabinetSecondaryLabel=(config,device)=>reversedPinballPad(config,device)?config.action:config.secondary;
export function cabinetPlayVector(config,device,keys,pad,pointer){
 return cabinetStrongestVector(keys,reversedPinballPad(config,device)?{x:-pad.x,y:pad.y}:pad,pointer);
}
export function mapCabinetPlayInput(config,input,device){
 if(reversedPinballPad(config,device)){
  const a=!!(input.action||input.fire),x=!!input.secondary;
  return {...input,action:x,fire:x,secondary:a};
 }
 if(!config?.swapJumpBubble)return input;
 const jump=!!(input.action||input.fire),bubble=!!input.secondary;
 return {...input,action:bubble,fire:bubble,secondary:jump};
}

export function paintCabinetStick(el,vector){
  const x=Math.max(0,Math.min(4,Math.round((vector?.x||0)*2)+2)),y=Math.max(0,Math.min(4,Math.round((vector?.y||0)*2)+2));
  const pose=x+','+y;if(el.dataset.stickPose===pose)return;el.dataset.stickPose=pose;
  el.style.setProperty('--stick-px',x);el.style.setProperty('--stick-py',y);
}
