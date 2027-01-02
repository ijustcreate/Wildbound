import {drawCompetitiveDuelFighter} from './felix-arcade-wilds-duel-competitive-render.mjs';
// Original Wildbound duel-specific pixel rigs. All six use their own anatomy,
// profile, outfits and materials at a denser native grid than the micro RPG.
// Feet anchor remains actor x/y. No imported fighter art or motion.
import {DUEL_MOVES} from './felix-arcade-wilds-duel-combat.mjs';
import {duelFighterProfile} from './felix-arcade-wilds-duel-profiles.mjs';
import {duelAttackPerformance,duelPerformanceStyle} from './felix-arcade-wilds-duel-keyposes.mjs';
export const WILDS_DUEL_ART_IDS=Object.freeze(['hero','skeleton','werewolf','skeleton_wizard','imp','golem']);
const INK='#292431',clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>Math.round(a+(b-a)*t);
const lerp=(a,b,t)=>a+(b-a)*t,pointMix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const vector=(a,b)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/d,(b[1]-a[1])/d];};
// Solve the visible joint from the actual shoulder/hip and endpoint. A small
// perpendicular flex remains at contact; it cannot fold back past the ankle
// or wrist as the old absolute knee/elbow targets did.
function strikeJoint(a,b,bend,fraction=.53){
 const [dx,dy]=vector(a,b),distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const flex=Math.min(Math.abs(bend),distance*.23)*Math.sign(bend);
 return [lerp(a[0],b[0],fraction)-dy*flex,lerp(a[1],b[1],fraction)+dx*flex];
}
function supportJoint(hip,foot,bend=3){const ankle=[foot[0],foot[1]-3];return [lerp(hip[0],ankle[0],.47)+bend,lerp(hip[1],ankle[1],.48)];}
const PALETTES={
 hero:{h:49,w:8,head:6,skin:'#c5865a',skinHi:'#f1bf85',skinLo:'#9a6248',body:'#537a50',bodyHi:'#83ad69',bodyLo:'#344c42',leg:'#705746',legHi:'#a17f60',boot:'#4e3b38',trim:'#e0a054',accent:'#df6c42',hair:'#714430',hairHi:'#aa7045'},
 skeleton:{h:51,w:7,head:6,skin:'#d7c9a4',skinHi:'#fff2d1',skinLo:'#8f856c',body:'#646963',bodyHi:'#a8ad91',bodyLo:'#3d4248',leg:'#cbbb9a',legHi:'#f9e8bd',boot:'#645744',trim:'#bd965c',accent:'#b9cbac',hair:'#c7ba99',hairHi:'#f7e7c1'},
 werewolf:{h:55,w:11,head:8,skin:'#8f5f48',skinHi:'#c7976d',skinLo:'#503b3a',body:'#7c5a46',bodyHi:'#b78a64',bodyLo:'#4e393b',leg:'#685045',legHi:'#a57a53',boot:'#49363b',trim:'#d7ac7a',accent:'#a73c41',hair:'#59403c',hairHi:'#ad7d57'},
 skeleton_wizard:{h:53,w:7,head:6,skin:'#c9b5a3',skinHi:'#f0dec9',skinLo:'#76667f',body:'#594a7b',bodyHi:'#927bb2',bodyLo:'#37344f',leg:'#554967',legHi:'#85729c',boot:'#3e334c',trim:'#d5b77b',accent:'#a9dbef',hair:'#77708c',hairHi:'#b4a0cd'},
 imp:{h:40,w:7,head:7,skin:'#b34e43',skinHi:'#f19764',skinLo:'#783542',body:'#a64c40',bodyHi:'#dd7650',bodyLo:'#6b323b',leg:'#983b43',legHi:'#d67650',boot:'#553343',trim:'#edc478',accent:'#fc9d50',hair:'#4e3442',hairHi:'#7b4650'},
 golem:{h:55,w:13,head:8,skin:'#788b81',skinHi:'#bdc8ae',skinLo:'#465a58',body:'#7e8f7f',bodyHi:'#adb89b',bodyLo:'#465958',leg:'#677b70',legHi:'#98a991',boot:'#455b58',trim:'#d8c579',accent:'#a9c36f',hair:'#566a5b',hairHi:'#96aa84'}
};
function surface(ctx,{x,y,face,scale,down,flash}){
 const f=face<0?-1:1,unit=scale/2.52;
 const pos=(a,b)=>down?[x+f*(b+24)*unit,y-7*unit-f*0+a*unit*.45]:[x+f*a*unit,y+b*unit];
 function box(a,b,w,h,col){if(w<=0||h<=0)return;const p=pos(a,b),q=pos(a+w,b+h);ctx.fillStyle=flash&&col!==INK?'#f4dfbc':col;
  ctx.fillRect(Math.round(Math.min(p[0],q[0])),Math.round(Math.min(p[1],q[1])),Math.max(1,Math.round(Math.max(p[0],q[0]))-Math.round(Math.min(p[0],q[0]))),Math.max(1,Math.round(Math.max(p[1],q[1]))-Math.round(Math.min(p[1],q[1]))));}
 function line(x0,y0,x1,y1,col,width=1){x0=Math.round(x0);x1=Math.round(x1);y0=Math.round(y0);y1=Math.round(y1);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx+dy;for(;;){box(x0-Math.floor(width/2),y0-Math.floor(width/2),width,width,col);if(x0===x1&&y0===y1)break;const e2=2*e;if(e2>=dy){e+=dy;x0+=sx}if(e2<=dx){e+=dx;y0+=sy}}}
 function poly(points,col){const y0=Math.floor(Math.min(...points.map(p=>p[1]))),y1=Math.ceil(Math.max(...points.map(p=>p[1])));for(let y=y0;y<y1;y++){let xx=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xx.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}xx.sort((a,b)=>a-b);for(let i=0;i+1<xx.length;i+=2){const l=Math.ceil(xx[i]-.5),r=Math.ceil(xx[i+1]-.5);box(l,y,r-l,1,col)}}}
 // Knockdown uses an exact axis-aligned 90-degree pixel-grid rotation;
 // each logical pixel is mapped separately, avoiding squashed standing sprites.
 if(down){const rawBox=box;return {box(a,b,w,h,col){ctx.fillStyle=flash&&col!==INK?'#f4dfbc':col;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const xx=x+f*(b+j+24)*unit,yy=y-10*unit+(a+i)*unit;ctx.fillRect(Math.round(xx),Math.round(yy),Math.max(1,Math.round(unit)),Math.max(1,Math.round(unit)));}},line:null,poly:null,rotated:true,rawBox};}
 return {box,line,poly};
}
function painter(ctx,options){if(!options.down)return surface(ctx,options);
 // Apply integer-transposed coordinates to all primitives via a tiny shim.
 const u=options.scale/2.52,face=options.face<0?-1:1;const shim={fillStyle:INK,fillRect(l,t,w,h){ctx.fillStyle=this.fillStyle;
  if(options.airborne){const ca=.70710678;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const a=l+i,b=t+j+24*u,dx=options.x+face*(a+b)*ca,dy=options.y-24*u+(-a+b)*ca;ctx.fillRect(Math.round(dx),Math.round(dy),1,1);}return;}
  const dx=options.x+face*(t+24*u),dy=options.y-11*u+l;ctx.fillRect(Math.round(face<0?dx-h:dx),Math.round(dy),h,w);}};
 return surface(shim,{x:0,y:0,face:1,scale:options.scale,down:false,flash:options.flash});
}
export function wildsDuelPose(f={},cfg=f.cfg||{}){
 const id=cfg.id||f.fighterId||'hero',p=PALETTES[id]||PALETTES.hero,h=p.h,ratio=h/49,profile=duelFighterProfile(id);
 const k=f.attack?.kind||null,a=f.attack,active=a?.def?.active??.16,start=a?.def?.start??.14,total=a?.def?.total??.5,t=a?.t??a?.elapsed??0;
 const low=f.crouch||k==='special'&&id==='skeleton'||['low','sweep','lowRoundhouse'].includes(k)||/^crouch/i.test(k||'');
 const air=f.grounded===false||k==='air'||k==='airKick'||/^air/i.test(k||'');
 const down=f.hp===0||Number(f.knockdown)>0||Number(f.down)>0||f.state==='knockdown';
 const hurt=Number(f.stun)>0&&!f.guard&&!a,guard=f.guard&&!a&&!down;
 const walk=!a&&!guard&&!hurt&&!low&&!air&&(f.anim?.state_name==='walk'||Math.abs(f.vx||0)>12);
 const frame=Number(f.anim?.frame_index??f.frame??0),sub=clamp((Number(f.animClock)||0)/(walk?profile.walk:profile.idle));
 const style=duelPerformanceStyle(id),phase=walk&&Number.isFinite(f.stepPhase)?f.stepPhase:(frame+sub)*Math.PI/2,stride=-Math.cos(phase),step=stride*(f.vx&&Math.sign(f.vx)!==(f.face||1)?-1:1);
 const breath=(1-Math.cos(phase))*profile.breath*.5;
 const startup=a?clamp(t/Math.max(.02,start)):0,recovery=a?clamp((t-start-active)/Math.max(.02,total-start-active)):0;
 const hit=a&&t>=start&&t<start+active?1:0;
 // Each attack has a visible load/chamber, accelerating extension into its
 // actual active frame, then a deliberately controlled return to stance.
 const keys=a?duelAttackPerformance(a,id,k):null;
 const ext=keys?.ext||0,wind=keys?.wind||0,pull=keys?.pull||0;
 const upper=/uppercut|rising/i.test(k||'');
 const lift=walk?Math.abs(Math.sin(phase))*1.7:0,landing=!down&&!a&&!air?clamp((Number(f.landRecovery)||0)/.065):0;
 const stance=!a&&!guard&&!hurt&&!low&&!air&&!down&&!walk?style.stance:[0,0,0];
 const bob=down?0:upper&&a&&!air?(t<start?(1-ext)*10*ratio:0):low?12*ratio:air?-3:walk?lift:stance[2]+breath+landing*6*ratio;
 const lean=hurt?-7-Math.min(4,(Number(f.stun)||0)*12):guard?-4:a?0:walk?(id==='imp'?3:1.5)+step*1.25:stance[0];
 let center=[lean,-h+bob],hip=[lean,-19*ratio+bob],shoulder=[lean,-36*ratio+bob],neck=[lean,-40*ratio+bob];
 let farK=[-6-stance[1]*.55,-10*ratio+landing*4],nearK=[6+stance[1]*.55,-10*ratio+landing*4],farFoot=[-7-stance[1],0],nearFoot=[8+stance[1],0];
 let farElbow=[-p.w-1,-27*ratio+bob],nearElbow=[8,-27*ratio+bob],farHand=[-p.w+1,-33*ratio+bob],nearHand=[13,-34*ratio+bob];
 if(walk){
  const length=style.stride;
  const swing=Math.sin(phase),farLift=Math.max(0,-swing)*style.stepLift,nearLift=Math.max(0,swing)*style.stepLift;
  farFoot=[-5-step*length,-farLift];nearFoot=[6+step*length,-nearLift];
  farK=supportJoint([hip[0]-3,hip[1]],farFoot,2+farLift*.4);nearK=supportJoint([hip[0]+3,hip[1]],nearFoot,2+nearLift*.4);
  farHand=[-p.w+1-step*4,-30*ratio+bob];farElbow=[-p.w-1-step*2,-26*ratio+bob];nearHand=[11+step*4,-32*ratio+bob];nearElbow=[6+step*2,-27*ratio+bob];
 }
 if(low){farK=[-12,-6];nearK=[11,-6];farFoot=[-11,0];nearFoot=[15,0];nearHand=[14,-20*ratio];farHand=[3,-24*ratio];}
 if(air){const tuck=a?1:clamp(.56-(Number(f.vy)||0)/300),rise=id==='imp'?1.2:id==='golem'?.7:1;
  farFoot=[-10,-8*tuck*rise];nearFoot=[6+5*(1-tuck),-9*tuck*rise];
  farK=[-6,-10*ratio-6*tuck*rise];nearK=[11,-10*ratio-7*tuck*rise];
  farHand=[-5,-30*ratio];nearHand=[14,-34*ratio];
 }
 if(guard){const [gx,gy,fx,fy]=style.guard;farHand=[low?10:fx,low?-29*ratio:fy*ratio+bob];nearHand=[low?16:gx,low?-17*ratio:gy*ratio+bob];farElbow=[-1,-28*ratio+bob];nearElbow=[5,-25*ratio+bob];farFoot=[-12,0];nearFoot=[9,0];farK=supportJoint([hip[0]-3,hip[1]],farFoot,4);nearK=supportJoint([hip[0]+3,hip[1]],nearFoot,4);}
 if(hurt){farHand=[-14,-19*ratio+bob];nearHand=[3,-27*ratio+bob];farElbow=[-10,-25*ratio+bob];nearElbow=[0,-21*ratio+bob];center[0]-=3;center[1]-=2;hip[0]+=4;farFoot=[-12,0];nearFoot=[9,0];farK=supportJoint([hip[0]-3,hip[1]],farFoot,2);nearK=supportJoint([hip[0]+3,hip[1]],nearFoot,3);}
 // Class-specific stance, head carriage and near/far guard geometry.
 if(id==='werewolf'&&!down){center[0]+=3;center[1]+=3;neck[0]+=2;shoulder[0]+=1;shoulder[1]+=2;hip[1]+=1;if(!a&&!guard&&!low&&!air){nearHand=[15,-30*ratio+bob];farHand=[-5,-29*ratio+bob];farFoot[0]-=2;nearFoot[0]+=2;}}
 if(id==='golem'&&!down){shoulder[1]+=1;neck[1]+=1;if(!a&&!guard&&!low&&!air){farK[0]-=2;nearK[0]+=2;farFoot[0]-=3;nearFoot[0]+=3;farHand=[-9,-30*ratio+bob];nearHand=[15,-31*ratio+bob];}}
 if(id==='skeleton'&&!a&&!guard&&!low&&!air){nearHand=[11,-35*ratio+bob];farHand=[-2,-37*ratio+bob];nearFoot[0]+=2;}
 if(id==='skeleton_wizard'&&!a&&!guard&&!low&&!air){nearHand=[11,-28*ratio+bob];farHand=[-4,-36*ratio+bob];}
 if(id==='imp'&&!down){center[0]+=2;shoulder[0]+=2;if(!a&&!guard&&!low&&!air){nearHand=[13,-37*ratio+bob];farHand=[0,-34*ratio+bob];farFoot[0]-=1;nearFoot[0]+=1;}}
 if(stance!==null&&!a&&!guard&&!hurt&&!low&&!air&&!down&&!walk){
  const liftHand=Math.sin(phase)*profile.breath;
  nearHand[1]+=liftHand;farHand[1]-=liftHand*.7;
  if(id==='skeleton'){nearHand[0]-=5;nearHand[1]-=4;farHand[0]+=4;farHand[1]-=3;nearFoot[0]+=4;farFoot[0]-=2;}
  if(id==='skeleton_wizard'){nearHand[0]+=4;nearHand[1]+=3;farHand[0]-=3;farHand[1]-=3;}
  if(id==='werewolf'){nearHand[0]+=3;nearHand[1]+=2;farHand[1]+=4;farFoot[0]-=2;nearFoot[0]+=2;}
  if(id==='imp'){nearHand[1]-=5;farHand[1]-=4;nearFoot[0]+=2;farFoot[0]-=2;}
  if(id==='golem'){nearHand[1]+=4;farHand[1]+=4;nearFoot[0]+=2;farFoot[0]-=2;}
  farK=supportJoint([hip[0]-3,hip[1]],farFoot,2+landing*4);nearK=supportJoint([hip[0]+3,hip[1]],nearFoot,3+landing*4);
 }
 if(f.victory&&!down&&!a){
  const wave=Math.sin(phase)*1.5;
  if(id==='hero'){nearHand=[10,-h-7+wave];nearElbow=[9,-36*ratio];farHand=[-9,-25*ratio];farElbow=[-10,-27*ratio];}
  else if(id==='skeleton'){nearHand=[13,-42*ratio];nearElbow=[7,-29*ratio];farHand=[-11,-45*ratio];farElbow=[-10,-29*ratio];}
  else if(id==='werewolf'){nearHand=[17,-h-3+wave];nearElbow=[11,-33*ratio];farHand=[-17,-h+2-wave];farElbow=[-13,-30*ratio];}
  else if(id==='skeleton_wizard'){nearHand=[15,-41*ratio+wave];nearElbow=[10,-28*ratio];farHand=[-7,-35*ratio];farElbow=[-8,-24*ratio];}
  else if(id==='imp'){nearHand=[11,-h-9+wave];nearElbow=[12,-29*ratio];farHand=[-9,-h-5-wave];farElbow=[-8,-28*ratio];}
  else if(id==='golem'){nearHand=[15,-h-2];nearElbow=[12,-33*ratio];farHand=[-15,-h-2];farElbow=[-13,-33*ratio];}
 }
  if(down){farFoot=[-6,-2];nearFoot=[11,-3];farK=[-8,-9*ratio];nearK=[10,-9*ratio];farHand=[-12,-20*ratio];nearHand=[13,-24*ratio];farElbow=[-10,-29*ratio];nearElbow=[9,-31*ratio];center[0]-=3;}
 let nearAnkle=null,nearToe=null,strikeSide=null;
 if(a){
  // Authored load/drive offsets bend the whole chain before solving
  // the wrist or toe against the actual active hit geometry.
  const dx=keys.chestX,dy=keys.drop;hip[0]+=keys.hipX;hip[1]+=dy*.7;shoulder[0]+=dx;shoulder[1]+=dy;neck[0]+=keys.headX*.8;neck[1]+=dy;center[0]+=keys.headX;center[1]+=dy;
  if(!air){farK=supportJoint([hip[0]-3,hip[1]],farFoot,3);nearK=supportJoint([hip[0]+3,hip[1]],nearFoot,3);}
  const kind=String(k),kick=/kick|sweep|roundhouse/i.test(kind)||kind==='low'||kind==='special'&&id==='skeleton',special=kind==='special'||kind.startsWith('special'),strength=/heavy|roundhouse/i.test(kind)||kind==='special'&&id==='skeleton'?3:/medium|cross|sweep/i.test(kind)?2:1;
  const unit=(cfg.scale||4)/2.52,box=a.def?.box||DUEL_MOVES[kind]?.box||[7,35,-40,-20];
  const [l,r,top,bottom]=box,reachMod=(Number(cfg.reach||33)-33)*.45+(kick&&cfg.tag==='KICKS'?3:0);
  const right=(r+reachMod)/unit;
  const nearShoulder=()=>[shoulder[0]+Math.max(3,Math.round(p.w*.45)),shoulder[1]+1];
  const farShoulder=()=>[shoulder[0]-4,shoulder[1]];
  if(kick){
   // Transfer weight to the back/support foot. Lower sweeps sit over it;
   // high kicks counterbalance at the torso. All contact feet are explicitly
   // ankle-to-toe oriented down the actual striking limb.
   const high=!low&&(strength===3||air),shift=ext*(high?5:3)*profile.kickLean+wind*1.5*profile.load;
   hip[0]-=shift*.62;shoulder[0]-=shift;neck[0]-=shift;center[0]-=shift;
   const baseFoot=[...nearFoot],baseAnkle=[baseFoot[0],baseFoot[1]-3],baseToe=[baseFoot[0]+4,baseFoot[1]-1];
   const hipJoint=[hip[0]+3,hip[1]],supportHip=[hip[0]-3,hip[1]];
   const chamber=clamp(wind+pull),chamberK=[hipJoint[0]+(id==='skeleton'?12:9)*ratio,hipJoint[1]-(low?1:(id==='skeleton'?12:id==='imp'?10:7)*ratio)];
   const chamberAnkle=[chamberK[0]-(id==='skeleton'?10:6)*ratio,chamberK[1]+(id==='golem'?6:8)*ratio];
   const chamberToe=[chamberAnkle[0]+4,chamberAnkle[1]+1];
   // A heavy kick targets the top portion of its tall real hit box;
   // lower kicks deliberately keep the toe just above the floor.
   const targetY=low?(top+(bottom-top)*.55)/unit:air?(top+(bottom-top)*.56)/unit:(top+(bottom-top)*(strength===3?.12:strength===2?.36:.51))/unit;
   const targetToe=[Math.max(8,right-1.5),Math.min(-1.8,targetY)];
   const axis=vector(hipJoint,targetToe),footLength=id==='golem'?7:id==='werewolf'?6:5.4;
   const targetAnkle=[targetToe[0]-axis[0]*footLength,targetToe[1]-axis[1]*footLength];
   const targetK=strikeJoint(hipJoint,targetAnkle,-Math.min(1.3,.65*ratio),.52);
   nearAnkle=pointMix(pointMix(baseAnkle,chamberAnkle,chamber),targetAnkle,ext);
   nearToe=pointMix(pointMix(baseToe,chamberToe,chamber),targetToe,ext);
   nearK=pointMix(pointMix(nearK,chamberK,chamber),targetK,ext);
   nearFoot=nearToe;
   farFoot=air?[-9,-7]:[-8-(strength===3?3:0),0];
   farK=supportJoint(supportHip,farFoot,low?4:2.4+ext*(high?1.4:0));
   const sr=nearShoulder(),fr=farShoulder();
   nearHand=[sr[0]+6-ext*2,sr[1]+1-ext*3];nearElbow=[sr[0]+3-ext*3,sr[1]+10*ratio];
   farHand=[fr[0]-3-ext*5,fr[1]+4+ext*3];farElbow=[fr[0]-5-ext*3,fr[1]+10*ratio];
   if(id==='skeleton'){nearHand=[sr[0]+5,sr[1]-7*ext];nearElbow=[sr[0]+3,sr[1]+7];farHand[0]-=ext*5;farHand[1]-=ext*4;}
   if(id==='werewolf'){nearHand[1]+=ext*4;farHand[0]-=ext*3;}
   if(id==='imp'){nearHand[0]+=ext*4;nearHand[1]-=ext*4;farHand[1]-=ext*3;}
   if(id==='golem'){nearHand[1]+=ext*6;farHand[1]+=ext*6;}
   strikeSide='kick';
  }else if(kind==='throw'){
   nearHand=[mix(4,19,ext),mix(-34*ratio,-28*ratio,ext)];farHand=[mix(-4,18,ext),mix(-31*ratio,-39*ratio,ext)];
   nearElbow=[mix(3,13,ext),-26*ratio];farElbow=[mix(-6,9,ext),-31*ratio];nearFoot=[mix(8,13,ext),0];farFoot=[-9,0];
  }else if(special){
   const reach=id==='werewolf'?27:id==='golem'?23:21;
   nearHand=[mix(5,reach,ext),-34*ratio+bob];farHand=[mix(-6,reach-5,ext),-29*ratio+bob];
   nearElbow=[mix(3,reach*.55,ext),-27*ratio+bob];farElbow=[mix(-7,reach*.33,ext),-25*ratio+bob];
   if(id==='golem'){nearHand[1]=mix(-41,-18,ext);farHand[1]=mix(-38,-21,ext);}
   if(id==='hero'){nearHand=[mix(5,reach,ext),mix(-29,-33,ext)*ratio];farHand=[mix(-5,3,ext),mix(-27,-39,ext)*ratio];}
   if(id==='skeleton_wizard'){nearHand[1]=mix(-26,-35,ext)*ratio;farHand[1]=mix(-40,-28,ext)*ratio;nearElbow[1]-=ext*4;farElbow[1]+=ext*3;}
   if(id==='imp'){nearHand[1]=mix(-42,-31,ext)*ratio;farHand=[mix(-4,2,ext),-34*ratio];}

   if(id==='werewolf'){nearHand[1]=mix(-43,-30,ext);farHand[1]=mix(-29,-35,ext);nearFoot=[mix(8,14,ext),0];}
  }else{
   // A straight punch is a shoulder-to-knuckles chain, not two independent
   // absolute endpoints. The strike height uses the actual box's upper
   // portion so an ordinary punch reads as a deliberate shoulder-level hit.
   const lead=strength===2&&!upper?'far':'near';strikeSide=lead;
   // Rotate the shoulder girdle into punches while leaving the hand fixed to
   // real strike geometry. Heavy characters commit their weight more; the
   // caster stays measured and the imp snaps through with a compact lunge.
   const drive=(!upper&&!low&&!air?ext*(strength===3?1.8:strength===2?1.4:.65)*profile.follow:0);
   hip[0]+=drive*.3;shoulder[0]+=drive;neck[0]+=drive*.85;center[0]+=drive*.75;

   if(!low&&!air){
    nearFoot=[mix(8,9+strength+Math.min(2,drive)+keys.step,ext),0];farFoot=[-8-(strength===3?2:0)-wind*(keys.heavy?3:1),0];
    if(keys.heavy){nearFoot[0]+=wind*(id==='werewolf'?4:2);hip[1]+=wind*(id==='golem'?3:2);if(id==='imp')farFoot[0]-=ext*3;}
    farK=supportJoint([hip[0]-3,hip[1]],farFoot,2.3);nearK=supportJoint([hip[0]+3,hip[1]],nearFoot,2.8);
   }
   const sr=lead==='far'?farShoulder():nearShoulder(),chamber=clamp(wind+pull);
   let target=[right-2.1,clamp(sr[1]+1.6,(top+2)/unit,(bottom-2)/unit)];
   if(upper)target=[Math.min(right-2.3,sr[0]+13*ratio),Math.min(-h-2,(top+3)/unit)];
   const restingHand=lead==='far'?farHand:nearHand,restingElbow=lead==='far'?farElbow:nearElbow;
   let loadHand=upper?[sr[0]+2,sr[1]+13*ratio]:[sr[0]-(strength===3?5:2),sr[1]+1.5];
   let loadElbow=upper?[sr[0]+7*ratio,sr[1]+15*ratio]:[sr[0]-6*ratio,sr[1]+9*ratio];
   if(strength===3&&!upper&&!low){
    if(id==='hero'){loadHand=[sr[0]-9,sr[1]+8];loadElbow=[sr[0]-12,sr[1]+2];}
    if(id==='skeleton'){loadHand=[sr[0]-5,sr[1]-5];loadElbow=[sr[0]-9,sr[1]+7];}
    if(id==='werewolf'){loadHand=[sr[0]-5,sr[1]-12];loadElbow=[sr[0]-11,sr[1]-4];}
    if(id==='skeleton_wizard'){loadHand=[sr[0]+3,sr[1]-9];loadElbow=[sr[0]-8,sr[1]-1];}
    if(id==='imp'){loadHand=[sr[0]-8,sr[1]+4];loadElbow=[sr[0]-13,sr[1]+2];}
    if(id==='golem'){loadHand=[sr[0]-9,sr[1]-14];loadElbow=[sr[0]-13,sr[1]-4];}
   }
   const targetElbow=strikeJoint(sr,target,upper?.8:1,.51);
   const activeHand=pointMix(pointMix(restingHand,loadHand,chamber),target,ext);
   const activeElbow=pointMix(pointMix(restingElbow,loadElbow,chamber),targetElbow,ext);
   if(lead==='far'){
    farHand=activeHand;farElbow=activeElbow;const a=nearShoulder();nearHand=[a[0]+8,a[1]-2];nearElbow=[a[0]+4,a[1]+9*ratio];
   }else{
    nearHand=activeHand;nearElbow=activeElbow;const a=farShoulder();farHand=[a[0]+7,a[1]-3];farElbow=[a[0]-2,a[1]+7*ratio];
   }
  }
 }
 return {id,p,down,low,air,walk,guard,hurt,kind:k,active:hit>0,ext,center,hip,shoulder,neck,farK,nearK,farFoot,nearFoot,nearAnkle,nearToe,strikeSide,farElbow,nearElbow,farHand,nearHand};
}
// Articulated tapered pixel forms: draw the connected outer contour first,
// then overlapping material planes. No repeated square-ended line capsules.
function contour(d,a,b,wa,wb,color){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 d.poly([[a[0]+nx*wa*.5,a[1]+ny*wa*.5],[b[0]+nx*wb*.5,b[1]+ny*wb*.5],[b[0]-nx*wb*.5,b[1]-ny*wb*.5],[a[0]-nx*wa*.5,a[1]-ny*wa*.5]],color);
}
function joint(d,a,w,c){const r=w*.5;d.poly([[a[0]-r,a[1]-r*.5],[a[0]-r*.5,a[1]-r],[a[0]+r*.5,a[1]-r],[a[0]+r,a[1]-r*.5],[a[0]+r,a[1]+r*.5],[a[0]+r*.5,a[1]+r],[a[0]-r*.5,a[1]+r],[a[0]-r,a[1]+r*.5]],c);}
function limb(d,a,b,c,wide,mid,end,col,lower,hi){
 contour(d,a,b,wide+2,mid+2,INK);joint(d,b,mid+2,INK);contour(d,b,c,mid+2,end+2,INK);
 contour(d,a,b,wide,mid,col);joint(d,b,mid,col);contour(d,b,c,mid,end,lower);
 const off=[-1.1,-.6],point=(p)=>[p[0]+off[0],p[1]+off[1]];
 contour(d,point(a),point(b),wide*.38,Math.max(1,mid*.3),hi);
 contour(d,point(b),point(c),Math.max(1,mid*.38),Math.max(1,end*.28),hi);
}
function leg(d,hip,knee,foot,p,far,id,strikeAnkle=null,strikeToe=null){
 const {box,line,poly}=d,W=id==='golem'?10:id==='werewolf'?7:id==='skeleton'?3:id==='imp'?4:6,base=far?p.bodyLo:p.leg,hi=far?p.leg:p.legHi;
 const ankle=strikeAnkle||[foot[0],foot[1]-3];limb(d,hip,knee,ankle,W,W*.73,W*.57,base,far?p.bodyLo:p.leg,hi);
 if(id==='skeleton'){joint(d,knee,4,p.skinLo);box(knee[0]-1,knee[1]-1,2,2,p.skinHi);}
 if(id==='golem'){contour(d,knee,[ankle[0],ankle[1]+1],7,6,p.skinLo);contour(d,[knee[0]-1,knee[1]+1],[ankle[0]-1,ankle[1]],3,3,p.skinHi);poly([[knee[0]-5,knee[1]-3],[knee[0]-2,knee[1]-5],[knee[0]+4,knee[1]-4],[knee[0]+5,knee[1]+2],[knee[0]+2,knee[1]+4],[knee[0]-4,knee[1]+2]],INK);joint(d,knee,7,p.skinLo);box(knee[0]-2,knee[1]-2,4,2,p.skinHi);box(knee[0]+1,knee[1]+1,2,1,p.accent);}
 if(strikeToe){
  // The striking foot follows its own ankle-to-toe vector. A diagonal/horizontal
  // kicking shin no longer has a vertical boot pasted onto its tip.
  const [dx,dy]=vector(ankle,strikeToe),nx=-dy,ny=dx;
  const at=(along,across)=>[ankle[0]+dx*along+nx*across,ankle[1]+dy*along+ny*across];
  const length=Math.hypot(strikeToe[0]-ankle[0],strikeToe[1]-ankle[1]),thick=id==='golem'?5:id==='werewolf'?3.8:3.3;
  poly([at(-2,-thick),at(2,-thick),at(length,-thick+.5),at(length+1,-thick*.45),at(length+1,.4),at(length-1,1.1),at(-2,1.1)],INK);
  poly([at(-1,-thick+.8),at(2,-thick+.8),at(length-.3,-thick+1.3),at(length+.1,-thick*.44),at(length-.6,.15),at(-1,.15)],id==='werewolf'||id==='imp'?p.skinLo:p.boot);
  const [ax,ay]=at(1,-thick+.8),[bx,by]=at(Math.max(2,length-1),-thick*.5);line(ax,ay,bx,by,id==='werewolf'||id==='imp'?p.skinHi:hi);
  return;
 }
 if(id==='werewolf'||id==='imp'){poly([[foot[0]-3,foot[1]-7],[foot[0]+2,foot[1]-6],[foot[0]+6,foot[1]-2],[foot[0]+6,foot[1]],[foot[0]-4,foot[1]]],INK);poly([[foot[0]-2,foot[1]-5],[foot[0]+2,foot[1]-4],[foot[0]+5,foot[1]-2],[foot[0]+5,foot[1]-1],[foot[0]-3,foot[1]-1]],p.skinLo);box(foot[0]+3,foot[1]-2,3,1,p.skinHi);}
 else{poly([[foot[0]-4,foot[1]-6],[foot[0]+2,foot[1]-6],[foot[0]+W-1,foot[1]-3],[foot[0]+W,foot[1]],[foot[0]-4,foot[1]]],INK);poly([[foot[0]-3,foot[1]-5],[foot[0]+2,foot[1]-5],[foot[0]+W-2,foot[1]-3],[foot[0]+W-1,foot[1]-1],[foot[0]-3,foot[1]-1]],p.boot);box(foot[0]-2,foot[1]-5,Math.max(2,W-1),1,hi);box(foot[0]+W-2,foot[1]-2,2,1,p.trim);}
}
function arm(d,a,e,h,p,far,id,gesture='fist'){
 const {box,line,poly}=d,W=id==='golem'?10:id==='werewolf'?7:id==='skeleton'?3:id==='imp'?4:6,base=far?p.bodyLo:p.body,col=far?p.skinLo:p.skin,hi=far?p.skin:p.skinHi;
 limb(d,a,e,h,W,W*.65,W*.45,base,col,far?p.body:p.bodyHi);
 const hand=id==='golem'?8:id==='werewolf'?7:id==='skeleton'?4:5;
 joint(d,h,hand+2,INK);joint(d,h,hand,col);box(h[0]-2,h[1]-2,Math.max(2,hand-3),2,hi);
 if(id==='hero'){poly([[a[0]-4,a[1]-2],[a[0]-1,a[1]-4],[a[0]+3,a[1]-3],[a[0]+4,a[1]+1],[a[0]-3,a[1]+2]],INK);poly([[a[0]-3,a[1]-2],[a[0]-1,a[1]-3],[a[0]+2,a[1]-2],[a[0]+3,a[1]],[a[0]-2,a[1]+1]],p.bodyHi);box(e[0]-2,e[1]-1,3,2,p.trim);}
 if(id==='skeleton'){joint(d,e,4,p.skinLo);box(e[0]-1,e[1]-1,2,2,p.skinHi);}
 if(id==='werewolf'||id==='imp'){box(h[0]+1,h[1]-1,3,1,p.skinHi);box(h[0]+2,h[1]+1,2,1,p.skinHi);
  if(gesture==='reach'){for(let n=0;n<3;n++){const yy=h[1]-3+n*2;line(h[0]+2,yy,h[0]+6,yy-1,INK,2);line(h[0]+3,yy,h[0]+5,yy-1,p.skinHi,1);}}
 }
 if(id==='skeleton_wizard'&&gesture==='reach'){box(h[0]+2,h[1]-4,2,7,INK);box(h[0]+3,h[1]-3,1,5,p.skinHi);box(h[0]-1,h[1]-1,3,2,p.trim);}
 if(id==='golem'){
  const plate=(c,w,h,col)=>poly([[c[0]-w,c[1]-h+2],[c[0]-w+3,c[1]-h],[c[0]+w-2,c[1]-h],[c[0]+w,c[1]-h+3],[c[0]+w-1,c[1]+h],[c[0]-w+2,c[1]+h]],col);
  plate(a,6,5,INK);plate(a,5,4,p.skinHi);box(a[0]-4,a[1]-3,5,1,p.accent);
  joint(d,e,7,p.skinLo);box(e[0]-2,e[1]-2,4,2,p.skinHi);
  plate(h,5,4,INK);plate(h,4,3,p.skin);box(h[0]-3,h[1]-3,5,2,p.skinHi);box(h[0]-2,h[1]+1,3,1,p.accent);
 }
}
function torso(d,q){const {box,line,poly}=d,{id,p,hip,shoulder,neck}=q,[x,y]=shoulder,[hx,hy]=hip,w=p.w;
 if(id==='skeleton_wizard'){poly([[x-6,y-3],[x+7,y-2],[hx+9,hy+11],[hx+3,hy+14],[hx-11,hy+11]],INK);poly([[x-5,y-2],[x+6,y-1],[hx+7,hy+10],[hx+2,hy+12],[hx-9,hy+10]],p.body);poly([[x-2,y],[x+2,y+2],[hx+1,hy+10],[hx-5,hy+10]],p.bodyHi);line(x+4,y,hx+6,hy+9,p.trim,1);poly([[hx-9,hy+6],[hx-2,hy+8],[hx+6,hy+5],[hx+7,hy+10],[hx+2,hy+12],[hx-9,hy+10]],p.bodyLo);line(hx-8,hy+9,hx-2,hy+10,p.trim);}
 else{
  poly([[x-w,y-3],[x+w-2,y-4],[x+w+2,y+4],[hx+w-2,hy+1],[hx-w+1,hy+1]],INK);
  poly([[x-w+1,y-2],[x+w-3,y-3],[x+w,y+4],[hx+w-3,hy],[hx-w+2,hy]],p.body);
  poly([[x-2,y-2],[x+w-3,y-2],[x+w-1,y+5],[hx+2,hy-4],[x-2,y+6]],p.bodyHi);
 }
 if(id==='hero'){line(x-5,y-1,hx+5,hy-1,p.boot,3);line(x-4,y-1,hx+6,hy-2,p.trim,1);box(hx-6,hy-2,12,3,p.boot);box(hx+1,hy-2,3,2,p.trim);box(x-6,y-3,12,3,p.accent);poly([[x-4,y-1],[x-12,y-3],[x-14,y+2],[x-6,y+4]],p.accent);}
 if(id==='skeleton'){box(x-5,y+2,10,9,p.bodyLo);for(let n=0;n<4;n++){box(x-4,y+2+n*2,8,1,p.skinHi);box(x-1,y+2+n*2,2,1,p.skinLo);}poly([[x-9,y-2],[x-7,y-5],[x-2,y-4],[x-1,y+1],[x-6,y+3]],INK);box(x-7,y-3,5,4,p.bodyHi);box(x-7,y-3,5,1,p.trim);box(x+4,y-3,6,4,p.bodyLo);box(x+4,y-3,5,1,p.trim);box(hx-4,hy-2,8,2,p.trim);}
 if(id==='werewolf'){poly([[x-9,y-2],[x-5,y-5],[x+1,y-2],[x+7,y-4],[x+10,y+1],[x+6,y+8],[x+1,y+3],[x-3,y+8]],p.hair);line(x+1,y+2,hx+2,hy-2,p.skinHi,2);line(x-5,y+4,hx-3,hy-4,p.hairHi,2);box(x-7,y+5,3,2,p.skinLo);box(x+4,y+6,3,2,p.skinLo);box(hx-7,hy-2,14,4,p.boot);box(hx-6,hy-1,12,1,p.accent);}
 if(id==='skeleton_wizard'){box(x-5,y-1,10,2,p.trim);box(x+1,y+6,3,4,p.trim);box(x+2,y+7,1,2,p.accent);}
 if(id==='imp'){poly([[x-4,y-2],[x+4,y-2],[hx+3,hy-3],[hx-3,hy-3]],p.skinHi);box(hx-5,hy-1,10,2,p.boot);}
 if(id==='golem'){poly([[x-12,y-2],[x-8,y-6],[x-2,y-5],[x+1,y+1],[x-2,y+5],[x-10,y+4]],INK);poly([[x-10,y-2],[x-8,y-4],[x-3,y-4],[x-1,y+1],[x-3,y+3],[x-9,y+2]],p.skinHi);box(x-8,y+1,3,2,p.accent);poly([[x+1,y-2],[x+9,y-5],[x+13,y-1],[x+11,y+4],[x+3,y+5]],INK);poly([[x+3,y-2],[x+9,y-3],[x+11,y],[x+10,y+3],[x+4,y+3]],p.skinHi);line(x-4,y+7,hx-1,hy-1,p.bodyLo,2);line(x-1,y+3,x+1,y+7,p.skinLo,1);box(x+4,y+7,3,3,p.accent);box(hx-8,hy-2,16,3,p.bodyLo);}
}
function head(d,q){const {box,line,poly}=d,{id,p,center,neck}=q,[x,y]=center;
 if(id==='hero'){poly([[x-6,y-3],[x+3,y-4],[x+7,y],[x+7,y+7],[x+4,y+10],[x-4,y+9],[x-7,y+4]],INK);box(x-5,y-1,10,10,p.skin);box(x+1,y,5,8,p.skinHi);poly([[x-7,y-2],[x+3,y-4],[x+7,y-1],[x+3,y+2],[x-2,y+1],[x-4,y+5],[x-7,y+3]],p.hair);box(x-4,y-2,6,1,p.hairHi);box(x+2,y+3,3,1,INK);box(x+4,y+4,2,2,p.skinHi);box(x+5,y+6,2,1,p.skinLo);box(x+3,y+8,2,1,p.skinLo);box(x-4,y+3,2,3,p.skinLo);return}
 if(id==='skeleton'){poly([[x-6,y-3],[x+4,y-3],[x+7,y],[x+7,y+6],[x+4,y+8],[x+4,y+11],[x-3,y+11],[x-5,y+8],[x-7,y+4]],INK);box(x-5,y-2,10,9,p.skin);box(x-4,y-2,7,2,p.skinHi);box(x+1,y+1,5,3,INK);box(x+3,y+2,2,1,'#342d35');box(x+5,y+6,2,2,p.skinLo);box(x-2,y+8,6,2,p.skinHi);for(let j=0;j<3;j++)box(x-1+j*2,y+9,1,1,p.skinLo);box(x-6,y+3,2,3,p.skinLo);return;}
 if(id==='werewolf'){poly([[x-7,y+1],[x-8,y-7],[x-2,y-4],[x+3,y-7],[x+5,y-1],[x+8,y+1],[x+14,y+5],[x+11,y+9],[x+5,y+10],[x+2,y+12],[x-5,y+9],[x-9,y+5]],INK);poly([[x-6,y],[x-6,y-5],[x-2,y-2],[x+3,y-5],[x+4,y],[x+7,y+2],[x+12,y+5],[x+9,y+8],[x+3,y+9],[x-4,y+7],[x-7,y+4]],p.hair);box(x-3,y-1,7,2,p.hairHi);box(x+4,y+3,5,4,p.skinHi);box(x+2,y+2,2,3,p.skin);box(x+11,y+4,2,2,INK);box(x+3,y,p.head>7?3:2,1,INK);box(x+4,y+1,2,1,'#f6cc79');box(x-5,y+4,3,1,p.hairHi);box(x+5,y+7,6,1,INK);box(x+6,y+8,1,2,'#efe3c4');return;}
 if(id==='skeleton_wizard'){poly([[x-9,y+1],[x-6,y-5],[x+1,y-10],[x+6,y-4],[x+9,y+1],[x+8,y+9],[x+2,y+14],[x-7,y+10]],INK);poly([[x-7,y+1],[x-4,y-4],[x+1,y-8],[x+5,y-3],[x+7,y+2],[x+6,y+9],[x+1,y+12],[x-6,y+9]],p.body);box(x+1,y,5,8,INK);box(x+2,y+1,4,5,p.skin);box(x+3,y+2,3,2,INK);box(x+4,y+2,1,1,p.accent);box(x+4,y+5,2,1,p.skinHi);line(x-4,y-3,x-5,y+8,p.bodyHi,2);box(x+3,y-2,4,1,p.trim);return;}
 if(id==='imp'){poly([[x-7,y-1],[x-9,y-7],[x-5,y-5],[x-2,y-2],[x+3,y-2],[x+7,y-7],[x+7,y-1],[x+9,y+1],[x+7,y+8],[x+2,y+10],[x-6,y+7]],INK);poly([[x-6,y],[x-7,y-5],[x-4,y-4],[x-1,y-1],[x+3,y-1],[x+6,y-5],[x+6,y],[x+8,y+2],[x+6,y+7],[x+2,y+9],[x-5,y+6]],p.skin);box(x-5,y-5,2,3,p.trim);box(x+5,y-5,1,3,p.trim);box(x-6,y+2,3,2,p.skinLo);box(x-6,y+1,2,1,p.skinHi);box(x+1,y+1,5,3,p.skinHi);box(x+4,y+2,2,1,INK);box(x+4,y+3,1,1,'#ffe79e');box(x+4,y+6,3,1,INK);box(x+5,y+7,1,1,'#fff0cf');return;}
 // Stone Warden: faceted carved stone face and moss, not a humanoid recolor.
 poly([[x-9,y-4],[x-6,y-7],[x+5,y-7],[x+10,y-3],[x+10,y+7],[x+6,y+11],[x-7,y+9],[x-10,y+4]],INK);
 poly([[x-8,y-3],[x-5,y-6],[x+4,y-6],[x+8,y-2],[x+8,y+6],[x+5,y+9],[x-6,y+8],[x-8,y+3]],p.skin);box(x-5,y-3,9,2,p.skinHi);box(x+1,y+1,6,3,p.skinLo);box(x+3,y+2,3,1,p.accent);box(x+3,y+6,4,1,INK);box(x-6,y-4,4,2,p.accent);box(x-5,y-5,2,1,p.hairHi);
}
export function drawWildsDuelFighter(ctx,f,options={}){
 if(drawCompetitiveDuelFighter(ctx,f,options))return true;
 const cfg=f?.cfg||f,id=cfg?.id||f?.fighterId;if(!ctx||!PALETTES[id])return false;
 const q=wildsDuelPose(f,cfg),p=q.p,x=options.x??f.x,y=options.y??f.y,face=options.face??f.face??1,scale=options.scale??cfg.scale??4;
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 ctx.save();try{ctx.imageSmoothingEnabled=false;const d=painter(ctx,{x,y,face,scale,down:q.down,airborne:q.air,flash:!!options.flash});const {box,line,poly}=d,[hx,hy]=q.hip,[sx,sy]=q.shoulder;
 // Tail, hood trailing cloth, far limbs; body overlaps them. Near limb and
 // grip/hit contact are drawn only once, last.
 if(id==='werewolf'){const swing=q.walk?Math.round(q.nearFoot[0]*.18):q.kind?Math.round(-4*q.ext):q.hurt?3:0;poly([[hx-7,hy-3],[hx-14,hy-9],[hx-19,hy-7],[hx-22,hy-2+swing],[hx-18,hy+4+swing],[hx-13,hy+2],[hx-8,hy+1]],INK);poly([[hx-8,hy-2],[hx-14,hy-7],[hx-18,hy-6],[hx-20,hy-2+swing],[hx-17,hy+2+swing],[hx-13,hy]],p.hair);line(hx-18,hy-3,hx-13,hy-4,p.hairHi,2);}
 if(id==='imp'){line(hx-4,hy,hx-14,hy-1,INK,3);line(hx-5,hy-1,hx-14,hy-2,p.skin,1);line(hx-14,hy-1,hx-17,hy-8,p.skinLo,3);line(hx-14,hy-2,hx-17,hy-8,p.skin,1);poly([[hx-20,hy-9],[hx-14,hy-11],[hx-17,hy-5]],p.skinHi);}
 if(id==='skeleton_wizard'){const billow=q.kind?Math.round(5*q.ext):q.walk?Math.round(q.nearFoot[0]*.22):q.air?5:0;
  poly([[sx-7,sy-5],[sx-13,sy-2],[hx-13-billow,hy+10],[hx-3,hy+13],[hx-6,hy-1]],INK);
  poly([[sx-6,sy-4],[sx-11,sy-2],[hx-11-billow,hy+9],[hx-5,hy+11],[hx-7,hy-1]],p.bodyLo);
  if(billow)line(sx-9,sy-2,hx-10-billow,hy+8,p.bodyHi,1);
 }
 if(id==='hero'&&!q.down){
  const flutter=q.walk?Math.round(q.nearFoot[0]*.24):q.active?-3:q.air?-4:q.hurt?2:0;
  poly([[sx-4,sy-3],[sx-9,sy-4],[sx-14,sy-2+flutter],[sx-18,sy+2+flutter],[sx-12,sy+4+flutter],[sx-6,sy+1]],INK);
  poly([[sx-5,sy-2],[sx-9,sy-3],[sx-14,sy-1+flutter],[sx-16,sy+2+flutter],[sx-12,sy+3+flutter],[sx-6,sy]],p.accent);
 }
 // Both legs are attached beneath the hips. The near leg occludes the
 // far leg but never masks the belt/robe; the torso covers upper joints.
 leg(d,[hx-3,hy],q.farK,q.farFoot,p,true,id);
 leg(d,[hx+3,hy],q.nearK,q.nearFoot,p,false,id,q.nearAnkle,q.nearToe);
 // A rear-arm strike remains behind the torso; only its projected forearm
 // and hand beyond the silhouette appear ahead, no duplicate chest arm.
 if(q.strikeSide!=='far'||q.ext<.36)arm(d,[sx-4,sy],q.farElbow,q.farHand,p,true,id);
 torso(d,q);
 // The cross turns the rear shoulder across the chest at extension. Keep
 // the whole punching chain visible, rather than only a detached fist.
 if(q.strikeSide==='far'&&q.ext>=.36)arm(d,[sx-4,sy],q.farElbow,q.farHand,p,true,id);
 // Neck connects the silhouette through uppercuts and class-specific head sizes.
 const neckWidth=id==='golem'?9:id==='werewolf'?8:id==='skeleton'?3:5;
 line(q.neck[0],q.neck[1]+1,q.center[0],q.center[1]+8,INK,neckWidth+2);line(q.neck[0],q.neck[1]+1,q.center[0],q.center[1]+8,id==='skeleton_wizard'?p.bodyLo:p.skinLo,neckWidth);
 head(d,q);
 arm(d,[sx+Math.max(3,Math.round(p.w*.45)),sy+1],q.nearElbow,q.nearHand,p,false,id,(q.kind==='special'||q.kind==='throw'||q.kind==='heavy'&&id==='werewolf')?'reach':'fist');
 // Class-specific magic follows the actual special timing and hands only.
 if(q.active&&q.kind!=='special'&&/heavy|roundhouse|sweep|uppercut|rising/i.test(q.kind||'')){
  const end=q.strikeSide==='kick'?(q.nearToe||q.nearFoot):q.strikeSide==='far'?q.farHand:q.nearHand;const [a,b]=end;
  line(a-7,b-3,a-2,b-3,p.trim,1);line(a-10,b+2,a-3,b+1,p.skinHi,1);
 }
 if(q.kind==='special'&&q.active){
  const [a,b]=q.nearHand;
  if(id==='hero'){poly([[a+4,b-6],[a+6,b-2],[a+11,b],[a+6,b+2],[a+4,b+6],[a+2,b+2],[a-1,b],[a+2,b-2]],INK);line(a+1,b,a+8,b,p.accent,2);line(a+4,b-4,a+4,b+4,'#fff0c4',2);}
  else if(id==='skeleton_wizard'){joint(d,[a+6,b],9,INK);joint(d,[a+6,b],7,p.bodyHi);joint(d,[a+6,b],4,p.accent);box(a+5,b-2,2,2,'#fff0c4');line(a+2,b-5,a+8,b-7,p.accent,1);}
  else if(id==='imp'){poly([[a+1,b-2],[a+9,b-5],[a+7,b-1],[a+12,b],[a+6,b+3],[a+1,b+2]],p.accent);line(a+2,b,a+8,b,'#fff0c4',1);}
  else if(id==='skeleton'){const [tx,ty]=q.nearToe||q.nearFoot;line(tx-9,ty+2,tx+3,ty+2,p.accent,1);line(tx-3,ty-4,tx+5,ty-1,p.skinHi,1);box(tx+2,ty-1,2,2,'#fff0c4');}
  else if(id==='werewolf'){for(let i=0;i<3;i++)line(a+3,b-5+i*3,a+10,b-2+i*3,p.skinHi,1);}
  else if(id==='golem'){for(let i=0;i<3;i++)line(a+i*3,b+2,a+4+i*3,b+5,p.accent,1);}
 }
 }finally{ctx.restore();}return true;
}
