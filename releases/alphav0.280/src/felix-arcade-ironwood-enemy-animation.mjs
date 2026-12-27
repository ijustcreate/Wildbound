/** Side-view arcade enemy performance. All offsets are visual; collision,
 * wind-up, damaging contact and cooldown continue to be owned by Ironwood.
 * Native pixel wolf keys use the Alpine Spark coat ramp and original anchor. */
import {drawArcadeSprite} from './felix-arcade-sprite-art.mjs';
import {drawIronwoodWerewolf} from './felix-arcade-ironwood-werewolf.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const WOLF_COLORS=Object.freeze({O:'#342a3d',s:'#515f72',b:'#82909c',h:'#c2c8bd',e:'#f8c267',f:'#fff0c4'});
// Each row: [native y, first x, indexed pixels]. Silhouettes are separately
// authored, not transformed idle art. The mirrored profile preserves both eyes,
// muzzle and tail; Ironwood uses east/west belt-scroll profiles only.
export const IRONWOOD_WOLF_KEYS=Object.freeze({
 crouch:[
 [15,8,'OO'],[16,6,'OOsbO'],[17,4,'OssbbO'],[18,2,'OssbsO....OOOOO........OO'],
 [19,2,'ssbsOOssOOhhbbOO....OObbO'],[20,3,'hsOObbOObbbbbbbO..OObbbbOO'],
 [21,4,'OO...ObbbbbbbbbOOObbbOhhOO'],[22,8,'ObbbssssbbbbbbOhhehhhOO'],
 [23,8,'ObbssssssbbbbbOshhhhhfO'],[24,9,'OObbbssbbbbbssOOOOOOO'],
 [25,10,'OssOOOObbbssOO'],[26,10,'ObO...OssbbO'],[27,9,'OhhO...ObbhO'],[28,9,'OOOO...OOOOO']
 ],
 rear:[
 [7,21,'O'],[8,20,'ObO'],[9,19,'OhbOO'],[10,18,'ObbbOObO'],[11,17,'ObbbObbbO'],
 [12,16,'ObbbOhhehOO'],[13,16,'ObbOshhhhhfO'],[14,15,'ObbbOsOOOOOO'],[15,14,'ObbbbbhOO'],
 [16,13,'ObbbbbbbhO.OO'],[17,12,'ObbbbbbbshOObbO'],[18,11,'ObbbbbbbbsOOhhO'],
 [19,4,'OOOOsbOObbbbbbbssO.OO'],[20,2,'OssbbOOObbbbbbbbssO'],[21,2,'sssssOObbbbbbbbssO'],
 [22,3,'hsOOO..ObbbbbbbssO'],[23,4,'OO....ObbbbssssO'],[24,10,'ObbbsssO'],
 [25,10,'ObbssOO'],[26,10,'ObhOObO'],[27,9,'OhhO.ObO'],[28,9,'OOOO.OhO'],[29,14,'OOO']
 ],
 leap:[
 [10,1,'OO'],[11,1,'OssO'],[12,2,'ObssO'],[13,3,'ObbbsO...............OO'],
 [14,4,'ObbsOOssOOOOOOOOOO..ObbO'],[15,5,'OssObbOOhhbbbbbbOOOObbOO'],
 [16,6,'OO..OObbbbbbbbbbbbbObbbbO'],[17,8,'ObbbbbbbssssbbbbbbOhehOO'],
 [18,7,'ObbbbbssssbbbbbbbsObhhhfO'],[19,7,'ObbbssssssssbbbbbbsOOOOOO'],
 [20,7,'ObbssOOOOOObbbbbssOO.OOfO'],[21,6,'OssOO.....ObbbssOO....OO'],
 [22,5,'ObO........ObbssO'],[23,4,'OhO.........ObbssOO'],[24,3,'OOO..........OOhhhOO'],
 [25,19,'OOOhhhOO'],[26,23,'OOO']
 ],
 land:[
 [16,7,'OO'],[17,5,'OssbO'],[18,3,'OssbbO.......OOOO.....OO'],
 [19,2,'OssbsOOssOOOhhbbOO..ObbO'],[20,2,'ssbsOObbObbbbbbbbbOOObbOO'],
 [21,3,'hsOO...ObbbbbbbbbbbObbbbbO'],[22,4,'OO...ObbbbbssbbbbbbOhehhOO'],
 [23,8,'ObbbssssbbbbbbbOhhhhhfO'],[24,8,'OObbsssssbbbbbssOOOOOO'],
 [25,9,'OssOOOOOObbbssOOObO'],[26,9,'ObO.....ObbbO..OhO'],[27,9,'OhhO....ObhO...OOO'],[28,9,'OOOO....OOOO']
 ]
});
/** Read visual phase directly from saved simulation timer: no second clock and
 * no attack duration changes. The held key is timed against actual contact. */
export function ironwoodEnemyPose(actor,def){
 if(!actor||!def||!['windup','strike','recover'].includes(actor.phase))return null;
 const boss=def.style==='boss',pounce=def.style==='pounce',ranged=def.style==='ranged';
 const rage=boss&&actor.hp<actor.maxHp*.46,charge=boss&&actor.hp<actor.maxHp*.25;
 const duration=actor.phase==='windup'?def.wind*(rage?.66:1):actor.phase==='strike'?(charge?.44:pounce?.23:boss?.27:.14):boss?.74:.52;
 const t=clamp(1-(Number(actor.timer)||0)/Math.max(.01,duration),0,1);
 const key=actor.type==='wolf'?(actor.phase==='windup'?(t<.17?'crouch':'rear'):actor.phase==='strike'?(t<.74?'leap':'land'):(t<.27?'land':null)):null;
 // Species-specific animation vocabulary. Source attack keys show articulated
 // limbs; eccentric compressed/extended anchored offsets clarify the silhouette.
 const type=actor.type,wind=actor.phase==='windup',strike=actor.phase==='strike';
 let frame=wind?(t<.28?0:1):strike?(t<.73?2:3):t<.28?3:0;
 let action=actor.phase==='recover'&&t>.45?'idle':'attack',sx=1,sy=1,dx=0,dy=0;
 const ease=wind?Math.min(1,t/.58):strike?1-t:Math.max(0,1-t*3);
 const lean=actor.dir||1;
 if(type==='slime'){
  if(wind){sx=1+.25*ease;sy=1-.36*ease;frame=t<.75?0:1;}
  else if(strike){sx=1-.12*ease;sy=1+.25*ease;dy=-3*ease;}else{sx=1+.21*ease;sy=1-.22*ease;}
 }else if(type==='bat'){
  action=wind?'walk':action;frame=wind?(t<.66?0:2):frame;
  if(wind){dx=-3*ease*lean;sy=1+.12*ease;}else if(strike){dx=3*lean*ease;sx=1+.2*ease;sy=1-.2*ease;}
 }else if(type==='spider'){
  if(wind){sx=1-.14*ease;sy=1+.23*ease;dx=-3*ease*lean;}else if(strike){sx=1+.16*ease;sy=1-.16*ease;dy=-4*Math.sin(t*Math.PI);}
 }else if(type==='werewolf'){
  if(wind){sx=1+.09*ease;sy=1-.17*ease;dx=-3*ease*lean;}else if(strike){sx=1+.08*ease;sy=1+.11*ease;dy=-3*Math.sin(t*Math.PI);}
 }else if(ranged){
  if(wind){sy=1+.08*ease;dx=-2*ease*lean;}else if(strike){dx=3*lean*ease;sy=1-.1*ease;}
 }else if(type==='ghost'){
  if(wind){dx=-3*ease*lean;sy=1+.16*ease;dy=-2*ease;}else if(strike){dx=4*ease*lean;sx=1+.12*ease;}
 }else if(boss||def.style==='tank'){
  if(wind){sy=1+.12*ease;sx=1-.06*ease;dx=-2*ease*lean;}
  else if(strike){sy=1-.15*ease;sx=1+.12*ease;dx=(charge?4:2)*lean*ease;}
  else{sy=1-.07*ease;sx=1+.06*ease;}
 }else{
  if(wind){dx=-2*lean*ease;sy=1+.07*ease;}else if(strike){dx=3*lean*ease;sy=1-.08*ease;}
 }
 return {t,phase:actor.phase,key,action,frame,sx,sy,dx,dy,charge:ranged&&wind?ease:0};
}
function paintWolf(ctx,key,x,y,dir,scale,flash){
 const rows=IRONWOOD_WOLF_KEYS[key];if(!rows)return false;
 // Integer destination intervals retain deliberate clusters at fractional
 // gameplay scale without smoothing or gaps between source pixels.
 for(const [row,start,source] of rows){
  for(let i=0;i<source.length;){
   const color=source[i];let end=i+1;while(end<source.length&&source[end]===color)end++;
   if(color!=='.'&&WOLF_COLORS[color]){
    const x1=x+dir*(start+i-16)*scale,x2=x+dir*(start+end-16)*scale;
    const left=Math.round(Math.min(x1,x2)),right=Math.round(Math.max(x1,x2));
    const top=Math.round(y+(row-27)*scale),bottom=Math.round(y+(row-26)*scale);
    ctx.fillStyle=flash&&color!=='O'?'#e9e6c9':WOLF_COLORS[color];ctx.fillRect(left,top,Math.max(1,right-left),Math.max(1,bottom-top));
   }i=end;
  }
 }
 return true;
}
// The side-view atlas foreshortens the Ent's original root feet. Two short
// grounded bark forks behind that centre foot restore the readable tripod;
// the added forward root is staggered through the original walk/strike keys.
function paintEntRoots(ctx,dir,scale,pose,flash){
 const step=pose.action==='walk'?[0,1,2,1][((Math.floor(pose.frame)%4)+4)%4]:0;
 const lunge=pose.phase==='strike'?2:0;
 const paint=(x,y,w,h,color)=>{const x1=dir*x*scale,x2=dir*(x+w)*scale;ctx.fillStyle=flash&&color!=='#342a3d'?'#d9c8a4':color;ctx.fillRect(Math.round(Math.min(x1,x2)),Math.round(y*scale),Math.max(1,Math.round(Math.max(x1,x2))-Math.round(Math.min(x1,x2))),Math.max(1,Math.round((y+h)*scale)-Math.round(y*scale)));};
 const outline='#342a3d',dark='#594633',mid='#896641',light='#c19c61';
 // Far root is darker and shorter, partly occluded by the native centre foot.
 paint(-6+step,-3,5,3,outline);paint(-7+step,-1,5,2,outline);
 paint(-5+step,-2,4,2,dark);paint(-6+step,-1,3,1,mid);
 // Third lead root grows from the lower trunk and bends down into a broad toe.
 paint(0,-5,4,4,outline);paint(2,-3,4+lunge,3,outline);paint(4+lunge,-1-step,4,3,outline);
 paint(1,-4,3,3,mid);paint(3,-2,3+lunge,2,dark);paint(4+lunge,0-step,3,1,mid);
 paint(2,-4,1,2,light);paint(5+lunge,0-step,2,1,light);
}
export function drawIronwoodEnemyAction(ctx,atlas,{actor,def,x,y,direction,scale,flash=false}){
 const pose=ironwoodEnemyPose(actor,def)||(['tree_ent','werewolf'].includes(actor?.type)?{phase:'idle',action:actor.moving?'walk':'idle',frame:Math.floor((actor.anim||0)*(actor.moving?10:3)),sx:1,sy:1,dx:0,dy:0,charge:0}:null);if(!pose)return false;
 const dir=actor.dir||1;
 ctx.save();
 try{
  ctx.imageSmoothingEnabled=false;
  if(actor.type==='werewolf')return drawIronwoodWerewolf(ctx,x,y,dir,scale,pose,flash);
  if(actor.type==='wolf'&&pose.key){
   const lift=pose.key==='leap'?Math.round(3*Math.sin(pose.t*Math.PI)):0;
   return paintWolf(ctx,pose.key,x,y-lift,dir,scale,flash);
  }
  ctx.translate(Math.round(x+pose.dx),Math.round(y+pose.dy));
  ctx.scale(pose.sx,pose.sy);
  if(actor.type==='tree_ent'&&atlas)paintEntRoots(ctx,dir,scale,pose,flash);
  const ok=drawArcadeSprite(ctx,atlas,{id:actor.type,x:0,y:0,direction,scale,flash,action:pose.action,frame:pose.frame});
  // Tiny light held in the casting hand/eye, never a lane indicator or target
  // circle. Real bolt release remains at the simulation's existing strike.
  if(ok&&pose.charge>.2){
   const xx=Math.round(dir*6*scale),yy=Math.round(-11*scale),r=pose.charge>.75?2:1;
   ctx.fillStyle=actor.type==='imp'?'#d46b4e':'#8d72ba';ctx.fillRect(xx-r-1,yy-r-1,2*r+2,2*r+2);
   ctx.fillStyle=actor.type==='imp'?'#ffd29a':'#e6d4ff';ctx.fillRect(xx-r,yy-r,2*r,2*r);
  }
  return ok;
 }finally{ctx.restore();}
}


