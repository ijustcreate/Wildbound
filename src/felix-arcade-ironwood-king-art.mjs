/**
 * Ironwood King. Original native game-pixel monster, not the scaled Alpine
 * micro sprite. Side-on belt-scroll presentation: integer scanline polygons
 * with anchored stone plates, ironwood root joints, and timed attack poses.
 * All dimensions are draw-only; collision/HP/reach/phase clocks are untouched.
 */
const ink='#292a32',dark='#3a4144',shade='#505c58',rock='#788879',lit='#a2b19a',edge='#c5c4a8',root='#574735',rootLit='#8d7350',goldD='#876a40',gold='#ceaa69',goldL='#f2d794';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.map((x,i)=>Math.round(lerp(x,b[i],t)));
const ramp=(hp,max)=>hp<max*.25?['#8b3f39','#e17b48','#ffe5a5']:hp<max*.46?['#87573a','#d8a25d','#ffedb5']:['#385c55','#79ad8a','#d4ecc2'];
function poly(c,pts,color){
 const ymin=Math.floor(Math.min(...pts.map(p=>p[1]))),ymax=Math.ceil(Math.max(...pts.map(p=>p[1])));
 c.fillStyle=color;
 for(let y=ymin;y<ymax;y++){
  const cross=[];
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))cross.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  cross.sort((a,b)=>a-b);for(let i=0;i+1<cross.length;i+=2){const x=Math.ceil(cross[i]-.5),r=Math.ceil(cross[i+1]-.5);if(r>x)c.fillRect(x,y,r-x,1);}
 }
}
function pixel(c,x,y,w,h,color){if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function line(c,a,b,color,w=1){
 let x=Math.round(a[0]),y=Math.round(a[1]),xx=Math.round(b[0]),yy=Math.round(b[1]),dx=Math.abs(xx-x),dy=-Math.abs(yy-y),sx=x<xx?1:-1,sy=y<yy?1:-1,e=dx+dy;
 for(;;){pixel(c,x-Math.floor(w/2),y-Math.floor(w/2),w,w,color);if(x===xx&&y===yy)break;const t=e*2;if(t>=dy){e+=dy;x+=sx;}if(t<=dx){e+=dx;y+=sy;}}
}
function shifted(p,x,y){return p.map(a=>[a[0]+x,a[1]+y]);}
function rockLimb(c,a,b,ra,rb,far=false,bright=false){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,ux=dx/len,uy=dy/len,vx=-uy,vy=ux;
 const p=(t,r)=>[a[0]+dx*t+vx*r,a[1]+dy*t+vy*r];
 // Irregular offsets avoid square-ended pipes. Faces are deliberately broad.
 const outline=[p(-.08,-ra*.48),p(.12,-ra),p(.61,-ra*.92),p(1.04,-rb*.64),p(1.11,rb*.33),p(.94,rb),p(.31,ra*.87),p(-.08,ra*.37)];
 poly(c,outline,ink);
 const inside=[p(.02,-ra*.36),p(.16,-ra+1),p(.58,-ra+2),p(.96,-rb+1),p(1,rb*.27),p(.84,rb-1),p(.32,ra*.87-1),p(.02,ra*.25)];
 poly(c,inside,far?dark:shade);
 poly(c,[p(.12,-ra*.50),p(.59,-ra+2),p(.94,-rb*.55),p(.87,0),p(.27,ra*.19),p(.12,0)],far?shade:rock);
 if(!far){poly(c,[p(.15,-ra*.58),p(.60,-ra+1.9),p(.78,-rb*.61),p(.51,-ra*.16),p(.22,-ra*.13)],bright?edge:lit);}
}
function boot(c,p,far){
 const [x,y]=p;
 poly(c,shifted([[-7,-9],[-2,-12],[4,-10],[6,-5],[11,-4],[12,-1],[9,1],[-6,1],[-9,-2]],x,y),ink);
 poly(c,shifted([[-6,-8],[-2,-10],[3,-9],[5,-4],[10,-3],[10,-1],[-6,-1],[-7,-3]],x,y),far?dark:shade);
 poly(c,shifted([[-5,-8],[1,-9],[4,-5],[9,-3],[4,-2],[-5,-3]],x,y),far?shade:rock);
 if(!far){poly(c,shifted([[-5,-8],[-1,-9],[2,-7],[1,-5],[-4,-5]],x,y),lit);line(c,[x+2,y-3],[x+7,y-3],edge);}
}
function fist(c,p,far=false,hammer=false){
 const [x,y]=p,extra=hammer?2:0;
 poly(c,shifted([[-7,-10],[-1,-12],[7,-9],[10+extra,-3],[8+extra,5],[3,9],[-5,8],[-10,-1],[-10,-6]],x,y),ink);
 poly(c,shifted([[-6,-9],[-1,-10],[6,-8],[8+extra,-3],[6+extra,4],[2,7],[-5,6],[-8,-1],[-8,-5]],x,y),far?dark:shade);
 if(!far){
  poly(c,shifted([[-6,-8],[-1,-10],[6,-7],[8+extra,-3],[4,2],[-3,3],[-7,0]],x,y),rock);
  poly(c,shifted([[-6,-7],[-1,-9],[5,-7],[6,-4],[0,-3],[-5,-4]],x,y),lit);
  line(c,[x+3,y-3],[x+4,y+3],dark);line(c,[x-1,y-3],[x-2,y+4],dark);
  pixel(c,x-5,y-7,4,1,edge);
 }
}
const GAIT=[[-8,2,7,0,0],[-5,0,10,-2,1],[2,0,1,-2,1],[8,-2,-5,0,0],[7,0,-8,2,0],[10,-2,-5,0,1],[1,-2,2,0,1],[-5,0,8,-2,0]];
export function ironwoodKingPose(a={},def={},dead=false){
 const phase=a.phase||'approach',rage=(a.hp||0)<(a.maxHp||660)*.46,charge=(a.hp||0)<(a.maxHp||660)*.25;
 const step=((Math.floor((a.anim||0)*8)%8)+8)%8,g=GAIT[step];
 const wind=phase==='windup',strike=phase==='strike',recover=phase==='recover';
 const duration=wind?(def.wind||.95)*(rage?.66:1):strike?(charge?.44:.27):.74;
 const t=cl(1-(Number(a.timer)||0)/duration,0,1);
 let body=[0,a.moving?g[4]:Math.floor((a.anim||0)*1.5)%3===1?1:0],feet=[[-9,0],[8,0]],far=[-14,-23],near=[16,-23],action='idle',impact=false;
 if(a.moving){action='walk';feet=[[g[0],-Math.max(0,g[1])],[g[2],g[3]]];far=[-11+Math.round(Math.sin(step*Math.PI/4)*5),-25];near=[13-Math.round(Math.sin(step*Math.PI/4)*5),-26];}
 if(wind){
  action='windup';const q=Math.sin(Math.min(1,t*1.15)*Math.PI/2);
  body=[-Math.round(q*4),Math.round(q*3)];feet=[[-12,0],[10,0]];
  far=mix([-12,-24],[-13,-53],q);near=mix([14,-25],[13,-57],q);
 }
 if(strike){
  action=charge?'charge':'strike';impact=true;
  const q=Math.sin(t*Math.PI/2);body=[Math.round(4+q*2),5+Math.round(q*2)];
  feet=[[-11,0],[12,0]];far=mix([-13,-53],[25,-12],Math.min(1,t*3+.35));near=mix([13,-57],[34,-12],Math.min(1,t*3+.35));
  if(charge){feet=[[-11,-3],[14,0]];near=[32,-26];far=[22,-35];body=[9,4];}
 }
 if(recover){action='recover';const q=Math.sin(t*Math.PI/2);body=mix([6,7],[0,0],q);feet=[[-11,0],[12,0]];far=mix([25,-12],[-12,-24],q);near=mix([34,-12],[14,-25],q);}
 if((a.flash||0)>0&&!strike){action='hurt';body=[-4,4];feet=[[-9,0],[9,0]];far=[-14,-29];near=[10,-32];}
 if(dead){action='death';const q=cl(1-(a.life??.7)/.7,0,1);body=[-Math.round(q*8),Math.round(q*23)];feet=[[-13,0],[13,0]];far=[-19,-9-body[1]];near=[22,-9-body[1]];}
 return {action,t,step,body,feet,far,near,rage,charge,impact,dir:a.dir<0?-1:1};
}
function upper(c,x,y,phaseGlow,flash){
 // Sloping rib / torso plates taper into a narrow root pelvis, not a box.
 poly(c,shifted([[-15,-11],[-9,-17],[4,-18],[13,-13],[17,-6],[12,5],[8,13],[2,17],[-7,14],[-13,7],[-16,-1]],x,y),ink);
 poly(c,shifted([[-14,-10],[-8,-16],[4,-16],[12,-12],[15,-6],[11,4],[7,12],[1,15],[-6,12],[-11,5],[-14,-1]],x,y),shade);
 poly(c,shifted([[-10,-12],[-3,-15],[7,-14],[13,-9],[11,-2],[6,4],[-2,5],[-9,0],[-12,-6]],x,y),flash?edge:rock);
 poly(c,shifted([[-10,-11],[-3,-14],[5,-13],[9,-9],[3,-6],[-5,-7],[-9,-5]],x,y),flash?'#e9e5c5':lit);
 poly(c,shifted([[7,-3],[11,-2],[9,5],[5,11],[0,13],[1,5]],x,y),dark);
 // Three stone seams, ironwood root straps and one central luminous rune.
 line(c,[x-9,y+2],[x-3,y+6],dark,2);line(c,[x-3,y+6],[x-5,y+12],root,2);line(c,[x+9,y+1],[x+5,y+9],root,2);
 line(c,[x-8,y+4],[x-4,y+7],rootLit);line(c,[x+6,y+9],[x+2,y+13],rootLit);
 poly(c,shifted([[0,-8],[5,-4],[3,4],[-3,3],[-5,-3]],x,y),dark);
 poly(c,shifted([[0,-6],[3,-3],[2,2],[-2,2],[-3,-3]],x,y),phaseGlow[0]);
 line(c,[x,y-5],[x-1,y],phaseGlow[1],2);pixel(c,x,y-3,2,3,phaseGlow[2]);pixel(c,x-1,y-6,3,1,phaseGlow[1]);
 // Aged gold belt-like construction binding.
 poly(c,shifted([[-8,9],[-3,12],[5,11],[9,8],[9,11],[5,14],[-3,15],[-9,12]],x,y),goldD);
 line(c,[x-7,y+10],[x-2,y+13],gold);line(c,[x-2,y+13],[x+5,y+12],gold);
}
function head(c,x,y,phaseGlow,flash){
 // Compact ancient face with brow ridge, recessed jaw, cheek facet and crown.
 poly(c,shifted([[-10,-10],[-7,-15],[2,-17],[9,-12],[12,-7],[16,-2],[14,5],[8,11],[-1,12],[-9,7],[-13,0]],x,y),ink);
 poly(c,shifted([[-9,-9],[-6,-14],[2,-15],[8,-11],[11,-6],[14,-2],[12,4],[7,9],[0,10],[-8,6],[-11,0]],x,y),shade);
 poly(c,shifted([[-8,-8],[-5,-13],[2,-14],[8,-10],[8,-5],[12,-2],[10,2],[4,1],[-1,-1],[-4,5],[-9,2]],x,y),flash?edge:rock);
 poly(c,shifted([[-7,-8],[-4,-12],[2,-13],[7,-9],[4,-6],[-3,-6]],x,y),lit);
 poly(c,shifted([[5,1],[11,2],[8,7],[3,9],[-1,6]],x,y),rock);
 line(c,[x+3,y+4],[x+9,y+5],dark,2);pixel(c,x+2,y+7,4,1,edge);pixel(c,x+9,y+1,3,1,lit);pixel(c,x+11,y-1,2,1,edge);
 // Inset eye under chiseled brow; forward profile at actual cabinet scale.
 poly(c,shifted([[-1,-5],[6,-6],[10,-4],[8,-1],[1,-1]],x,y),dark);
 pixel(c,x+2,y-4,5,2,phaseGlow[1]);pixel(c,x+5,y-4,2,1,phaseGlow[2]);line(c,[x+1,y-6],[x+8,y-6],lit);
 line(c,[x-8,y-3],[x-5,y+3],dark);line(c,[x-4,y+3],[x-4,y+5],root);
 // Broken crown, forged into the head: 3 non-identical prongs and amber inset.
 poly(c,shifted([[-10,-12],[-12,-22],[-8,-20],[-4,-13],[-2,-23],[2,-20],[4,-14],[11,-21],[14,-18],[10,-9],[4,-7],[-6,-8]],x,y),ink);
 poly(c,shifted([[-9,-12],[-10,-20],[-8,-19],[-4,-11],[-1,-21],[1,-19],[4,-12],[11,-19],[12,-17],[9,-10],[4,-9],[-5,-9]],x,y),goldD);
 line(c,[x-8,y-18],[x-5,y-13],gold);line(c,[x-1,y-19],[x+2,y-12],goldL);line(c,[x+10,y-17],[x+7,y-12],gold);
 line(c,[x-7,y-11],[x+6,y-10],goldL);pixel(c,x+2,y-11,3,2,phaseGlow[1]);
}
/** Existing feet anchoring, integer drawing at cabinet-native density. */
export function drawIronwoodKing(c,{actor,x,y,def={},dead=false,flash=false}={}){
 if(!c||!actor||![x,y].every(Number.isFinite))return false;
 const p=ironwoodKingPose(actor,def,dead),[bx,by]=p.body,phaseGlow=ramp(actor.hp||0,actor.maxHp||660);
 c.save();
 try{
  c.translate(Math.round(x),Math.round(y));c.scale(p.dir,1);c.imageSmoothingEnabled=false;
  const hip=[bx,-22+by],shoulder=[bx,-42+by];
  // Far knee/leg then far shoulder and hand under torso.
  const feet=p.feet;
  const k0=[Math.round((hip[0]-5+feet[0][0])/2)-2,-11+Math.round(by*.42)],k1=[Math.round((hip[0]+6+feet[1][0])/2)+2,-10+Math.round(by*.45)];
  rockLimb(c,[hip[0]-5,hip[1]],k0,7,5,true);rockLimb(c,k0,[feet[0][0],feet[0][1]-5],5,5,true);boot(c,feet[0],true);
  const farHand=[p.far[0]+bx,p.far[1]+by],nearHand=[p.near[0]+bx,p.near[1]+by];
  const farElbow=[Math.round((shoulder[0]-9+farHand[0])/2)-3,Math.round((shoulder[1]+farHand[1])/2)+3];
  rockLimb(c,[shoulder[0]-10,shoulder[1]],farElbow,7,6,true);rockLimb(c,farElbow,farHand,6,7,true);fist(c,farHand,true,p.impact);
  rockLimb(c,[hip[0]+5,hip[1]],k1,7,6,false,flash);rockLimb(c,k1,[feet[1][0],feet[1][1]-5],6,6,false,flash);boot(c,feet[1],false);
  upper(c,bx,-34+by,phaseGlow,flash);
  // Broad but tapered near shoulder with moss-covered chipped crest.
  const sx=bx+10,sy=-41+by;
  poly(c,shifted([[-7,-7],[1,-12],[8,-10],[13,-4],[12,4],[6,8],[-3,6],[-8,1]],sx,sy),ink);
  poly(c,shifted([[-6,-6],[1,-10],[7,-9],[11,-4],[10,3],[5,6],[-2,5],[-6,1]],sx,sy),shade);
  poly(c,shifted([[-5,-5],[1,-9],[6,-8],[9,-4],[6,0],[-1,2],[-5,0]],sx,sy),flash?edge:rock);
  poly(c,shifted([[0,-9],[6,-8],[8,-6],[4,-5],[-1,-6]],sx,sy),lit);
  pixel(c,sx+1,sy-9,3,1,'#9fae71');pixel(c,sx+5,sy-7,2,1,'#80995e');line(c,[sx-2,sy-4],[sx+2,sy-6],edge);
  const elbow=[Math.round((sx+nearHand[0])/2)+2,Math.round((sy+nearHand[1])/2)+2];
  rockLimb(c,[sx+1,sy+3],elbow,7,6,false,flash);rockLimb(c,elbow,nearHand,6,7,false,flash);fist(c,nearHand,false,p.impact);
  head(c,bx+1,-45+by,phaseGlow,flash);
  if(dead){const t=cl(1-(actor.life??.7)/.7,0,1);for(let i=0;i<4;i++){const dx=Math.round((i-1.5)*12*t),dy=Math.round(-14*t*(i%2+1));poly(c,shifted([[-3,-1],[-1,-4],[3,-2],[4,1],[0,3]],dx,-5+dy),i%2?rock:shade);}}
  return true;
 }finally{c.restore();}
}
