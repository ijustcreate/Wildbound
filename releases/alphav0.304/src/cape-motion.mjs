// Stateless cloth approximation: pinned shoulders, delayed travelling folds,
// and a trailing/lifting hem. Deterministic when scrubbing or rendering replays.
export function capeRows(top,bottom,actor,time,style='',shoulders,options={}){
 const broomRide=!!actor.broomMount&&!actor.swimming;
 // The riding cape clasp sits slightly higher on the nape. Its hem catches
 // just a little more air; standing and all other cloth poses stay unchanged.
 if(broomRide){const lift=p=>[p[0],p[1]+.65,p[2]+1.1];top=lift(top);if(shoulders)shoulders={left:lift(shoulders.left),right:lift(shoulders.right)};}
 const moving=actor.moving||['run','walk','dash'].includes(actor.animationAction);
 const speed=actor.capeMotion?Math.hypot(actor.capeMotion.vx,actor.capeMotion.vy):null;
 const drive=speed!==null?Math.min(1.35,speed/160):actor.dashTime>0||actor.animationAction==='dash'?1.35:moving?(actor.walking||actor.animationAction==='walk'?.4:.85):0;
 const motion=.5;
 const airborne=Math.min(1,(actor.jumpHeight||0)/30);
 const descent=Math.min(1,Math.max(0,-(actor.jumpVelocity||0))/190)*airborne;
 const ascent=Math.min(1,Math.max(0,actor.jumpVelocity||0)/125)*airborne;
 let drag=[0,-1];
 if(speed>.5&&Number.isFinite(options.direction)){
  const angle=options.direction*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle),vx=-actor.capeMotion.vx,vy=-actor.capeMotion.vy*2;
  const x=vx*c+vy*s,y=-vx*s+vy*c,length=Math.hypot(x,y)||1;drag=[x/length,y/length];
 }
 // Keep every trailing cape above the feet. Long cloth styles used to extend
 // below the character's boots when equipped, especially during movement.
 const length=Math.max(.25,Math.min(1,options.length??(style==='spectral'?.76:style==='tattered'?.72:style==='wilderness'?.68:['short','pointed'].includes(style)?.5:.68)));
 const hems=style==='spectral'?[.82,1,.67,.9]:style==='tattered'?[1,.62,.86,1]:style==='wilderness'?[.78,1,.66,.9]:null;
 return Array.from({length:25},(_,i)=>{
  const t=i/24,free=Math.sin(t*Math.PI/2),phase=(actor.capeMotion?.phase??time*(3.5+Math.min(1,drive)*6.5))-t*5;
  const wave=Math.sin(phase)+.35*Math.sin(phase*1.8+.7);
  const sway=free*wave*(.8+drive*2)*motion;
  const fallLag=free*free*descent;
  const trail=free*free*(drive*6*motion+airborne*3+wave*(.4+drive*.6)*motion)*length+fallLag*1.5*length;
  const z=top[2]+(Math.max(3,bottom[2]-11)-top[2])*t*length+free*(drive*6*motion+airborne*5+Math.sin(phase+.8)*(1+drive*2)*motion)*length+fallLag*6*length-free*free*ascent*7*length;
  const x=top[0]+(bottom[0]-top[0])*t+sway+drag[0]*trail*.6,y=top[1]-3+(bottom[1]-top[1]-1)*t+drag[1]*trail-(broomRide?free*free*2.2:0);
  const width=style==='nightcourt'?5+5.5*free:style==='pointed'?Math.max(.15,4*(1-t)):style==='safari'?5+5*t:4+3.5*free;
  const left=[x-width,y,z+free*Math.sin(phase+.5)*(.4+drive)],right=[x+width,y,z-free*Math.sin(phase+.5)*(.4+drive)];
  if(shoulders)for(const [edge,pin,sign] of [[left,shoulders.left,-1],[right,shoulders.right,1]]){
    const rest=[top[0]+sign*4,top[1]-3,top[2]];
    const anchor=[pin[0],pin[1]-3,pin[2]];
    for(let k=0;k<3;k++)edge[k]+=(anchor[k]-rest[k])*(1-t);
  }
  // Give the folds some depth when the shoulder line turns edge-on.
  const profile=Math.abs(Math.sin((options.direction??0)*Math.PI/4));
  const pleat=profile*free*(style==='nightcourt'?6:3);
  if(pleat){
    const rear=Math.sin(options.direction*Math.PI/4)>0?right:left;
    rear[1]-=pleat;
  }
  // Lift the corners gradually so each fold and the binding follow the
  // same arc. Keep the lowest point at the old boot clearance.
  const rise=style==='lined'||style==='pointed'?0:Math.max(0,(t-.62)/.38)*length*(style==='nightcourt'?3.2:4.6);
  const point=u=>{
    const p=left.map((v,k)=>v+(right[k]-v)*u);
    p[2]+=rise*(2*u-1)**2;
    return p;
  };
  const count=hems?.length||(rise?6:1);
  const segments=[];
  let start=left;
  if(rise)start=point(0);
  const edge=start;
  for(let j=0;j<count;j++){
    const end=count===1?right:point((j+1)/count);
    const h=hems?.[j]??1;
    if(t<=h)segments.push({left:start,right:end,hem:t+1/24>h});
    start=end;
  }
  return {left:edge,right:start,segments,fold:wave};
 });
}
