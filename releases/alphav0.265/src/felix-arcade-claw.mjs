// Original pixel-art faux-3D Prize Claw cabinet. Host owns RAF/input/closure.
// No paid tokens or chance roll: aim precision, collision and deterministic grip.
// MIT upstream neciszhang/claw3d GrabController.tsx revision e03644505f26ac2fbf801085f0c4e016e764a069:
// staged close/hold/final squeeze, overlapping return motors, carried offset easing,
// spring-damper swing and slip momentum adapted into deterministic 2.5D motion.
// See docs/licenses/FELIX-ARCADE-CLAW-MIT.txt.
import {ITEMS} from './items.mjs';
import {drawItem} from './item-art.mjs';
import {clawPrizeDef,ensureClawStock,awardClawPrize,claimHeldClawPrize,clawOwnerKey} from './felix-arcade-claw-stock.mjs';

export const CLAW_WIDTH=384,CLAW_HEIGHT=216;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const CX=151, BACK_Y=102, DEPTH_SCALE=1.04, BACK_W=220;
const chute={x:4,z:58},home={x:47,z:28};
const project=(x,z,h=0)=>({x:CX+(x/100-.5)*(BACK_W+z*.96),y:BACK_Y+z*DEPTH_SCALE-h});
const inverse=(sx,sy)=>{const z=clamp((sy-BACK_Y)/DEPTH_SCALE,6,58),x=clamp((sx-CX)/(BACK_W+z*.96)*100+50,7,93);return{x,z}};
const railY=z=>25+z*.27;
const footprint=(p,x,z)=>Math.hypot(p.x-x,(p.z-z)*1.16);
const still=p=>Math.abs(p.vx)+Math.abs(p.vz)+Math.abs(p.vh)<.3&&p.h<.3;
const validMode=new Set(['title','playing','paused','won','lost']);
// Small deterministic hook-area selection: the claw closes around the nearest
// reachable object's centre within its actual shape-sensitive grab tolerance.
export function clawGripTarget(prizes,x,z){
 let best=null,score=Infinity;for(const p of prizes){
  if(p.status!=='stock'||p.h>2)continue;const def=clawPrizeDef(p.type),error=footprint(p,x,z)/def.grip;
  if(error<=1&&error<score){score=error;best={p,error,def}}
 }return best
}
function safeCount(record,kind){return record?.entries?.filter(p=>p.status===kind).length||0}
function settledBody(p){return {...p,vx:0,vz:0,h:0,vh:0}}
function iconName(type){return ITEMS[type]?.name||type}
export function createClawGame({canvas=null,game=null,hero=null,playerId=null,seed,highScore=0,onStateChange=null}={}){
 const owner=hero||game?.players?.find(p=>p.id===playerId),record=game&&owner?ensureClawStock(game,{seed}):null;
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=384;canvas.height=216;if(ctx)ctx.imageSmoothingEnabled=false}
 let disposed=false,mode='title',phase='aim',pausedFrom='playing',score=0,best=Math.max(0,Math.floor(Number(highScore)||0)),time=0,elapsed=0,acc=0;
 let x=home.x,z=home.z,target=null,descent=0,close=0,picked=null,pickInfo=null,travelFrom=null,slip=false,fallProgress=0,lastResult=null,notice='MOVE SHADOW OVER A PRIZE',noticeTime=5,wasAction=false,wasSpecial=false,wasTap=false,lastSig='',dirtyPositions=false;
 const swing={x:0,z:0,vx:0,vz:0,mx:0,mz:0,px:x,pz:z};
 let bodies=record?.entries?.filter(p=>p.status==='stock').map(settledBody)||[],heldAnim=null,settleClock=0;
 const ownerId=clawOwnerKey(owner),held=()=>record?.entries?.filter(p=>p.status==='held'&&p.owner===ownerId)||[];
 const live=()=>bodies.filter(p=>p.status==='stock');
 const stillHere=()=>!disposed&&!!record&&game?.trainTest?.felixArcadeClaw===record;
 function state(){
  const aim=clawGripTarget(live(),x,z);
  return {title:'PRIZE CLAW',mode,score,highScore:best,time,phase,notice,noticeTime,remaining:safeCount(record,'stock'),reserved:held().length,claimed:safeCount(record,'claimed'),claw:{x,z,descent,closed:close,shadow:project(x,z,0)},selected:aim?{type:aim.p.type,name:iconName(aim.p.type),alignment:Math.max(0,1-aim.error)}:null,result:lastResult?{...lastResult}:null,prizes:live().map(p=>({id:p.id,type:p.type,qty:p.qty,x:p.x,z:p.z,h:p.h,screen:project(p.x,p.z,9+p.h)})),choices:[]}
 }
 function notify(force=false){if(!onStateChange||disposed)return;const s=state(),sig=[s.mode,s.phase,s.score,s.remaining,s.reserved,Math.floor(s.time),s.notice,Math.round(x),Math.round(z),s.selected?.type].join('|');if(force||sig!==lastSig){lastSig=sig;onStateChange(s)}}
 function note(text,secs=3.5){notice=text;noticeTime=secs}
 function synchronize(save=false){
  if(!stillHere())return;let changed=false;
  for(const p of live()){if(p===picked)continue;const q=record.entries.find(e=>e.id===p.id&&e.status==='stock');if(!q)continue;if(Math.abs(q.x-p.x)>.01||Math.abs(q.z-p.z)>.01){q.x=p.x;q.z=p.z;changed=true}}
  dirtyPositions=false;if(changed&&save)game.persist?.()
 }
 function applyResult(result){
  lastResult=result.ok?{type:result.item.type,qty:result.item.qty,ok:true}:{ok:false,reason:result.reason,type:result.item?.type};
  if(result.ok){score+=100+(clawPrizeDef(result.item.type).rare?150:0)*result.item.qty;best=Math.max(score,best);note('WON '+iconName(result.item.type)+' ×'+result.item.qty,5)}
  else if(result.reason==='full')note('PACK FULL • PRIZE RESERVED FOR YOU',6);
  else if(result.reason==='none')note('NO RESERVED PRIZE',2);
  else note('PRIZE NOT TRANSFERRED',3)
 }
 function retryHeld(){if(!held().length){note('NO RESERVED PRIZE',2);return false}const result=claimHeldClawPrize(game,owner,record);applyResult(result);return result.ok}
 // Upstream spring-damper calculation, scaled to the compact 0–100 playfield.
 function resetSwing(){Object.assign(swing,{x:0,z:0,vx:0,vz:0,mx:0,mz:0,px:x,pz:z})}
 function updateSwing(delta){const dt=Math.min(Math.max(delta,1e-4),.05),vx=(x-swing.px)/dt,vz=(z-swing.pz)/dt,ax=(vx-swing.mx)/dt,az=(vz-swing.mz)/dt;swing.mx=vx;swing.mz=vz;swing.px=x;swing.pz=z;
  swing.vx+=(-26*swing.x-4.2*swing.vx-ax*.045)*dt;swing.vz+=(-26*swing.z-4.2*swing.vz-az*.045)*dt;swing.x=clamp(swing.x+swing.vx*dt,-7,7);swing.z=clamp(swing.z+swing.vz*dt,-7,7)
 }
 function resetMechanism(){phase='aim';elapsed=0;descent=0;close=0;picked=null;pickInfo=null;travelFrom=null;fallProgress=0;slip=false;target=null;heldAnim=null;settleClock=0;x=home.x;z=home.z;wasAction=wasSpecial=wasTap=false;acc=0;resetSwing()}
 function start(){if(!stillHere()){mode='lost';note('ENTER AN ACTIVE WILDBOUND EXPEDITION');notify(true);return false}
  // Reset only the controls/animation. Stock and score are not rerolled.
  synchronize(true);bodies=record.entries.filter(p=>p.status==='stock').map(settledBody);resetMechanism();mode='playing';
  if(held().length)retryHeld();
  if(!live().length){note(held().length?'RESERVED PRIZE • MAKE PACK SPACE':'EMPTY • NEW ADVENTURE RESTOCKS',8);if(!held().length)mode='won'}
  else if(!lastResult)note('MOVE SHADOW OVER A PRIZE',5);
  notify(true);return true
 }
 function restart(){return start()}
 function setPaused(value=true){if(disposed)return false;if(value&&mode==='playing'){pausedFrom=mode;mode='paused';notify(true);return true}if(!value&&mode==='paused'){mode=pausedFrom;notify(true);return true}return false}
 function prepDrop(){if(phase!=='aim'||!live().length)return false;target=null;picked=null;pickInfo=null;slip=false;phase='lowering';elapsed=0;descent=0;close=0;lastResult=null;note('CLAW DESCENDING',2);return true}
 function chooseOnClose(){
  const pickedInfo=clawGripTarget(live(),x,z);
  if(pickedInfo){picked=pickedInfo.p;pickInfo={...pickedInfo,offX:picked.x-x,offZ:picked.z-z,centering:0};resetSwing();note('GRIPPED '+iconName(picked.type),2.5)}
  else{
   // A near miss gently shifts a nearby object rather than teleporting it.
   let nearest=null,d=Infinity;for(const p of live()){const di=footprint(p,x,z);if(di<d){nearest=p;d=di}}
   if(nearest&&d<9){const dx=nearest.x-x,dz=nearest.z-z,n=Math.max(.5,Math.hypot(dx,dz));nearest.vx+=dx/n*15;nearest.vz+=dz/n*12;dirtyPositions=true}
   note('MISSED • LINE UP THE SHADOW',3)
  }
 }
 function releaseFall(p){if(!p)return;p.h=32;p.vh=0;p.vx=clamp(swing.mx*.5+swing.vx*1.5,-45,45);p.vz=clamp(swing.mz*.5+swing.vz*1.5,-35,35);p.x=clamp(x,7,93);p.z=clamp(z,6,58);dirtyPositions=true;picked=null;pickInfo=null;slip=true;note('SLIPPED • AIM CLOSER TO CENTRE',4)}
 function settle(dt){
  const movable=live().filter(p=>p!==picked&&p!==heldAnim);
  for(const p of movable){
   if(p.h>0||Math.abs(p.vh)>.1){p.vh-=dt*112;p.h+=p.vh*dt;if(p.h<=0){p.h=0;p.vh=Math.abs(p.vh)>8?-p.vh*.19:0;p.vx*=.58;p.vz*=.58;dirtyPositions=true}}
   if(Math.abs(p.vx)+Math.abs(p.vz)>.08){p.x+=p.vx*dt;p.z+=p.vz*dt;p.vx*=Math.pow(.14,dt);p.vz*=Math.pow(.14,dt);dirtyPositions=true}
   const a=clamp(p.x,7,93),b=clamp(p.z,6,58);if(a!==p.x)p.vx*=-.38;if(b!==p.z)p.vz*=-.38;p.x=a;p.z=b;
  }
  // Stable pairwise collisions in the tray plane. Low count, bounded, no
  // randomness. The normalized depth coordinate is the second floor axis.
  for(let i=0;i<movable.length;i++)for(let j=i+1;j<movable.length;j++){
   const a=movable[i],b=movable[j];if(a.h>2||b.h>2)continue;
   const ra=clawPrizeDef(a.type).radius,rb=clawPrizeDef(b.type).radius,dx=b.x-a.x,dz=(b.z-a.z)*1.16,d=Math.hypot(dx,dz),min=ra+rb;
   if(d>=min||d<.001)continue;const nx=dx/d,nz=dz/d/1.16,push=(min-d)*.42;
   if(Math.abs(push)>.025){a.x=clamp(a.x-nx*push,7,93);a.z=clamp(a.z-nz*push,6,58);b.x=clamp(b.x+nx*push,7,93);b.z=clamp(b.z+nz*push,6,58);dirtyPositions=true}
  }
 }
 const setTarget=(sx,sy)=>{
  if(sx>=303&&sy>=171&&held().length){retryHeld();return true}
  if(sx<10||sx>291||sy<72||sy>171)return false;
  // A tap on an icon chooses the corresponding floor location. The trolley
  // still moves there visibly and A drops only at its *current* position.
  let nearest=null,d=Infinity;for(const p of live()){const q=project(p.x,p.z,9+p.h),di=Math.hypot(sx-q.x,sy-q.y);if(di<d){d=di;nearest=p}}
  target=nearest&&d<12?{x:nearest.x,z:nearest.z}:inverse(sx,sy);return true
 };
 function tick(dt,input){
  if(mode!=='playing')return;time+=dt;noticeTime=Math.max(0,noticeTime-dt);settle(dt);
  if(phase==='aim'){
   const dx=Number(input.x)||0,dz=Number(input.y)||0,mag=Math.hypot(dx,dz);
   if(mag>.13){target=null;const s=1/Math.max(1,mag);x=clamp(x+dx*s*34*dt,7,93);z=clamp(z+dz*s*29*dt,6,58)}
   else if(target){const ax=target.x-x,az=target.z-z,d=Math.hypot(ax,az);if(d<.05){x=target.x;z=target.z;target=null}else{const k=Math.min(1,40*dt/d);x+=ax*k;z+=az*k}}
   if(dirtyPositions&&live().every(still)&&((settleClock+=dt)>.3)){synchronize(true);settleClock=0}
   return
  }
  elapsed+=dt;
  if(phase==='lowering'){descent=smooth(clamp(elapsed/.73,0,1));if(elapsed>=.73){descent=1;phase='closing';elapsed=0}}
  else if(phase==='closing'){const t=clamp(elapsed/.36,0,1);close=t<.55?smooth(t/.55)*.82:t<.75?.82:.82+smooth((t-.75)/.25)*.18;if(elapsed>=.36){close=1;chooseOnClose();phase='lifting';elapsed=0}}
  else if(phase==='lifting'){const t=clamp(elapsed/.8,0,1);descent=1-smooth(t);if(pickInfo)pickInfo.centering=smooth(Math.min(1,t*2));if(picked)updateSwing(dt);if(elapsed>=.8){descent=0;phase='travel';elapsed=0;travelFrom={x,z}}}
  else if(phase==='travel'){
   const t=clamp(elapsed/1.2,0,1),tx=clamp(t/.84,0,1),tz=clamp((t-.16)/.84,0,1);x=lerp(travelFrom.x,chute.x,smooth(tx));z=lerp(travelFrom.z,chute.z,smooth(tz));if(picked)updateSwing(dt);
   // No random failure roll. The retained off-center distance and mass set
   // grip strength. A weak, swaying catch can slip on acceleration.
   if(picked&&pickInfo&&elapsed>.36&&!slip){
    const sway=Math.hypot(swing.x,swing.z)/7;
    const gripLoss=pickInfo.error*.90+Math.max(0,pickInfo.def.mass-.75)*.19+sway*.26;
    if(gripLoss>1.045)releaseFall(picked);
   }
   if(elapsed>=1.2){phase='release';elapsed=0;openAt();}
  }else if(phase==='release'){
   close=1-clamp(elapsed/.27,0,1);fallProgress=clamp(elapsed/.59,0,1);
   if(elapsed>=.59){
    if(heldAnim){
     const win=heldAnim.p;heldAnim=null;
     if(stillHere()){
      const result=awardClawPrize(game,owner,record,win.id);applyResult(result);
      // If owner cannot collect (dead/left/stale), keep the physical prize.
      const q=record.entries.find(p=>p.id===win.id);if(q?.status!=='stock'){win.status=q?.status||'claimed';bodies=bodies.filter(p=>p!==win)}
      else {win.x=7;win.z=58;win.h=0;win.vx=2;dirtyPositions=true}
     }
    }
    phase='home';elapsed=0;travelFrom={x,z};close=0
   }
  }else if(phase==='home'){
   const t=smooth(clamp(elapsed/.76,0,1));x=lerp(travelFrom.x,home.x,t);z=lerp(travelFrom.z,home.z,t);
   if(elapsed>=.76){phase='aim';elapsed=0;descent=close=0;settleClock=0;synchronize(true);if(!live().length){if(held().length)note('RESERVED PRIZE • MAKE PACK SPACE',8);else{mode='won';note('EMPTY • NEW ADVENTURE RESTOCKS',8)}}else if(!lastResult&&!slip)note('MOVE SHADOW OVER A PRIZE',3)}
  }
 }
 function openAt(){if(picked){heldAnim={p:picked};picked=null;pickInfo=null;fallProgress=0}}
 function update(dt,input={}){
  if(disposed||!validMode.has(mode)||mode!=='playing')return state();
  if(!stillHere()){mode='lost';note('ADVENTURE CLOSED');notify(true);return state()}
  const act=!!(input.action||input.fire),special=!!input.secondary,tap=!!input.pointerTap;
  if(phase==='aim'){if(tap&&!wasTap)setTarget(Number(input.pointerX),Number(input.pointerY));if(special&&!wasSpecial)retryHeld();if(act&&!wasAction)prepDrop()}
  wasAction=act;wasSpecial=special;wasTap=tap;
  acc+=clamp(Number(dt)||0,0,.25);while(acc>=1/60&&mode==='playing'){tick(1/60,input);acc-=1/60}
  notify();return state()
 }
 function fill(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function poly(points,c){ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i)ctx.lineTo(Math.round(x),Math.round(y));else ctx.moveTo(Math.round(x),Math.round(y))}ctx.closePath();ctx.fillStyle=c;ctx.fill()}
 function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(Math.round(x1)+.5,Math.round(y1)+.5);ctx.lineTo(Math.round(x2)+.5,Math.round(y2)+.5);ctx.stroke()}
 function text(s,x,y,c='#f2e1b7',n=9,align='left'){ctx.font='bold '+n+'px monospace';ctx.fillStyle=c;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(String(s),Math.round(x),Math.round(y))}
 function frame(x,y,w,h,a='#6a5476',b='#191e2b'){fill(x,y,w,h,a);fill(x+1,y+1,w-2,h-2,b)}
 function glass(a=.14){ctx.save();ctx.globalAlpha=a;poly([[17,33],[49,33],[17,161]],'#d6f7ff');poly([[267,34],[281,34],[236,167],[223,167]],'#c4efff');ctx.restore()}
 function drawPrize(p,pos=null,carried=false){
  const def=clawPrizeDef(p.type),s=pos||project(p.x,p.z,9+p.h),size=Math.round(def.size*(.88+p.z/270));
  if(!carried){const sh=project(p.x,p.z,0);ctx.save();ctx.globalAlpha=p.h>2?.3:.55;fill(sh.x-size*.26,sh.y-1,size*.52,3,'#151725');ctx.restore()}
  if(def.rare){fill(s.x-3,s.y-size/2-1,6,1,'#ffe5a0');fill(s.x-1,s.y-size/2-3,2,5,'#fbbd67')}
  try{if(typeof document==='undefined')throw 0;drawItem(ctx,p.type,s.x,s.y,size)}catch{const col=ITEMS[p.type]?.color||'#d1bc86';fill(s.x-6,s.y-8,12,16,col);fill(s.x-3,s.y-10,6,3,'#e9d5a9');fill(s.x-4,s.y-5,2,8,'#fff')}
  if(p.qty>1){fill(s.x+size/2-8,s.y+size/2-8,8,8,'#253043');text(p.qty,s.x+size/2-4,s.y+size/2-7,'#ffeab7',8,'center')}
 }
 function clawPosition(){
  const q=project(x,z,0),top=railY(z),tip=lerp(top+22,q.y-8,descent);
  return {x:q.x,y:tip,top}
 }
 function render(){
  if(!ctx||disposed)return false;
  ctx.imageSmoothingEnabled=false;fill(0,0,384,216,'#171522');
  // Cabinet marquee, glass well, chrome/aluminium side rails and coin-free prize chute.
  fill(0,0,384,20,'#271f33');fill(0,19,384,1,'#d09967');
  fill(5,3,4,13,'#e7a360');fill(11,3,2,13,'#f7d5a2');
  text('PRIZE CLAW',18,3,'#ffe3a2',13);text('FELIX’S ARCADE',285,6,'#b4dbd5',8,'right');fill(296,3,2,13,'#65bdb5');text('FREE PLAY',377,5,'#a4d7c2',9,'right');
  frame(4,22,289,150,'#a9825f','#1c2434');fill(7,25,283,145,'#202c3e');
  // Rear wall, patterned tiles and reflective glass side walls.
  fill(13,30,274,73,'#334255');for(let j=0;j<6;j++)for(let i=0;i<18;i++){const a=13+i*15,b=31+j*12;fill(a,b,14,11,(i+j)%2?'#35485c':'#2e4155');fill(a,b,14,1,'#42586e')}
  poly([[13,30],[43,31],[43,103],[8,168]],'#364d5d');poly([[259,31],[287,29],[293,168],[259,103]],'#283d50');
  // Perspective checker-floor, joins, shallow plush suede from the original arcade palette.
  poly([[41,103],[261,103],[290,168],[12,168]],'#6f596a');
  for(let j=0;j<6;j++)for(let i=0;i<10;i++){const x0=i*10,x1=x0+10,z0=j*10,z1=z0+10;const a=project(x0,z0),b=project(x1,z0),c=project(x1,z1),d=project(x0,z1);poly([[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],(i+j)%2?'#746074':'#65566a');line(a.x,a.y,b.x,b.y,'#998394')}
  const shadow=project(x,z);ctx.save();ctx.globalAlpha=.65;fill(shadow.x-5,shadow.y-1,10,3,'#342a42');ctx.restore();
  const aim=clawGripTarget(live().filter(p=>p!==picked),x,z),reticle=aim?'#d6ffb2':'#ffe5a3';if(phase==='aim'){line(shadow.x-8,shadow.y,shadow.x-3,shadow.y,reticle);line(shadow.x+3,shadow.y,shadow.x+8,shadow.y,reticle);line(shadow.x,shadow.y-4,shadow.x,shadow.y+4,reticle)}
  for(const p of live().filter(p=>p!==picked&&p!==heldAnim?.p).sort((a,b)=>a.z-b.z))drawPrize(p);
  // Actual physical chute: opening stands in front left and prize visibly falls inside.
  poly([[8,155],[41,155],[47,168],[8,168]],'#302933');fill(8,169,39,5,'#81634c');fill(12,158,24,8,'#151923');fill(10,155,31,2,'#d6b17e');text('WIN',24,160,'#f0d4a0',7,'center');
  // Crane rails, trolley and tension cable. Floor shadow moves separately from crane depth.
  line(42,27,12,46,'#a3bec7',3);line(261,27,290,46,'#a3bec7',3);line(42,27,261,27,'#bdd7d8',2);line(12,46,290,46,'#718995',2);
  const q=clawPosition(),depthWidth=BACK_W+z*.96;
  line(CX-depthWidth/2,q.top,CX+depthWidth/2,q.top,'#526f82',5);line(CX-depthWidth/2,q.top-2,CX+depthWidth/2,q.top-2,'#c6d6d7',2);
  frame(q.x-8,q.top-5,16,10,'#d2b17d','#678297');fill(q.x-6,q.top-4,12,2,'#f2db9d');fill(q.x-5,q.top+3,10,3,'#354857');
  line(q.x,q.top+6,q.x,q.y-5,'#182535',2);line(q.x+1,q.top+6,q.x+1,q.y-5,'#bbd4d4');
  const spread=lerp(12,4,close);
  frame(q.x-6,q.y-7,12,8,'#d8c3a1','#788e93');fill(q.x-4,q.y-7,8,2,'#f5dfb7');
  for(const sign of [-1,1]){line(q.x+sign*5,q.y,q.x+sign*spread,q.y+6,'#d6d4c6',3);line(q.x+sign*spread,q.y+6,q.x+sign*(spread-2),q.y+14,'#a9bec0',2);line(q.x+sign*(spread-2),q.y+14,q.x+sign*(spread-5),q.y+15,'#f7e4ba',2)}
  if(picked){const remain=1-(pickInfo?.centering||0),offX=(pickInfo?.offX||0)*remain+swing.x,offZ=(pickInfo?.offZ||0)*remain+swing.z;drawPrize(picked,{x:q.x+offX*2.35,y:q.y+12+offZ*.85},true)}
  if(heldAnim){const p=heldAnim.p,fy=lerp(q.y+13,163,fallProgress*fallProgress);drawPrize(p,{x:25,y:fy},true)}
  glass();fill(7,27,3,143,'#71939e');fill(288,27,3,143,'#71939e');fill(9,27,280,2,'#91b3bf');fill(9,168,280,2,'#d3bd94');
  // Prize count, alignment guide, reserved bin. Readable on phone canvas.
  frame(299,22,81,150,'#8b665e','#272737');text('IN MACHINE',339,27,'#d7bf9a',8,'center');text(safeCount(record,'stock'),339,39,'#ffe5ac',22,'center');fill(305,63,69,1,'#6a5369');
  text('AIM SHADOW',339,68,'#cad6c7',8,'center');fill(309,81,61,7,'#3a3546');const accuracy=aim&&phase==='aim'?Math.max(0,1-aim.error):0;fill(310,82,Math.round(59*accuracy),5,'#9add92');
  text(phase==='aim'?(aim?'ALIGNED':'MOVE'):phase.toUpperCase(),339,91,aim?'#d6ffb2':'#ebc28c',8,'center');
  fill(305,104,69,1,'#6a5369');text('YOUR TRAY',339,108,'#dbbea1',8,'center');
  const waiting=held();if(waiting.length){drawPrize(waiting[0],{x:339,y:136},true);text('X CLAIM '+waiting.length,339,151,'#f6d48d',8,'center')}else{text('EMPTY',339,126,'#8ba1a2',9,'center')}
  text('WINS '+safeCount(record,'claimed'),339,161,'#b6c5c3',8,'center');
  // Text messages and real controls, no coin requirement.
  frame(4,175,376,19,'#735961','#221d30');
  let label=noticeTime>0?notice:aim&&phase==='aim'?iconName(aim.p.type)+' ×'+aim.p.qty:'MOVE SHADOW THEN A DROP';
  if(label.length>63)label=label.slice(0,60)+'...';text(label.toUpperCase(),192,179,'#ffe0aa',9,'center');
  text('STICK X / DEPTH   •   A DROP   •   X CLAIM',192,199,'#b9ded6',9,'center');text('FREE PLAY • FINITE STOCK • NEW ADVENTURE RESTOCKS',192,210,'#a99da8',6,'center');
  if(mode==='title'){ctx.save();ctx.globalAlpha=.78;fill(37,47,228,26,'#201527');ctx.restore();text('A START  •  TOUCH AIM',151,55,'#ffe2a6',12,'center')}
  if(mode==='paused'){ctx.save();ctx.globalAlpha=.8;fill(0,0,384,216,'#181322');ctx.restore();frame(84,76,216,59,'#b39576','#282235');text('PAUSED',192,84,'#ffe3ae',18,'center');text('RESUME OR EXIT',192,112,'#b8d8cb',10,'center')}
  if(mode==='won'||mode==='lost'){ctx.save();ctx.globalAlpha=.78;fill(0,0,384,216,'#181322');ctx.restore();frame(46,75,292,65,'#b39576','#282235');text(mode==='won'?'MACHINE EMPTY':'NO ACTIVE ADVENTURE',192,83,'#ffe2ad',15,'center');text(mode==='won'?'RESTOCKS IN A NEW ADVENTURE':'RETURN TO WILDBOUND',192,112,'#b8d8cb',10,'center')}
  return true
 }
 function dispose(){
  if(disposed)return; // No payout during close, cancellation, reload or paused carry.
  // Only settle loose bodies. Any in-flight held prize remains in its last saved stock slot.
  const savedPicked=picked;const savedHeld=heldAnim?.p;
  if(savedHeld)savedHeld.status='stock';
  if(stillHere()){
   const excluded=new Set([savedPicked,savedHeld]);let changed=false;for(const b of live())if(!excluded.has(b)){const p=record.entries.find(e=>e.id===b.id&&e.status==='stock');if(p&&(Math.abs(b.x-p.x)>.01||Math.abs(b.z-p.z)>.01)){p.x=b.x;p.z=b.z;changed=true}}if(changed)game.persist?.()
  }
  disposed=true;picked=null;heldAnim=null;bodies=[];ctx=null;
 }
 return {start,restart,setPaused,dispose,draw:render,update,getState:state,assetsReady:Promise.resolve([])};
}
