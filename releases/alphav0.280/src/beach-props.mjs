import {cypressFans,cypressLimbs,cypressVariation} from './coastal-cypress-form.mjs';
import {drawPalmTree,drawStump,treeFallPose,TREE_CUT_Y} from './forest.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {applyTreeFall,treeFractureProfile,clipTreeFracture,paintTreeFracture} from './tree-fall.mjs';
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
const line=(c,x,y,xx,yy,color,width=1)=>pixelLine(c,{x,y},{x:xx,y:yy},color,width);
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
function cypressTrunk(c,p){
 const toes=[[-1,-10,-8,-1,-18,3],[-1,-8,7,-2,15,1],[0,-7,0,1,-5,7]];
 for(const [x,y,k,v,tip,end] of toes){
  poly(c,[[x-3,y],[x+4,y+1],[k+4,v],[tip,end],[k,v+3],[x-5,-1]],'#4c4736');
 }
 // Outline the joined wood once so segment caps never cross the bark.
 const limbs=cypressLimbs;
 for(const [x,y,u,v,w] of limbs)line(c,x,y,u,v,'#353d32',w+2);
 for(const [x,y,u,v,w] of limbs)line(c,x,y,u,v,'#80664a',w);
 for(const [x,y,k,v,tip,end] of toes){
  poly(c,[[x-2,y],[x+3,y+1],[k+2,v],[tip,end],[k,v+2],[x-4,-2]],'#80664a');
 }
 for(const [x,y,u,v,w] of limbs){
  line(c,x-w*.23,y-1,u-w*.23,v,'#b09364',w>5?2:1);
 }
 line(c,-2,-9,-8,-1,'#ad8f63',2);line(c,-8,-1,-15,2,'#a48960');
 line(c,2,-6,7,-2,'#987e58',2);line(c,0,-4,-3,4,'#ad8f63');
}
// Wind-pruned branch fans. Each profile keeps its own tips, gaps and underside.

function cypressCrown(c,p,time){
 for(const [i,fan] of cypressFans.entries()){
  const seed=hash(cypressVariation(p).seed,i),wind=Math.round(Math.sin(time*1.1+seed)*.8);
  c.save();c.translate(fan.x+wind,fan.y+Math.round(seed*2));const fanShape=cypressVariation(p).fans[i];c.scale(fanShape.width,fanShape.height);
  poly(c,fan.shape,'#284737');
  poly(c,fan.shape.map(([x,y])=>[x*.94,y*.80-.75]),'#375c3e');
  for(const [x,y,w] of fan.shoots){
   poly(c,[[x-3,y+2],[x+1,y-1],[x,y-3],[x+4,y-3],[x+w-3,y-6],[x+w-4,y-3],[x+w+3,y-4],[x+w,y-1],[x+4,y+1]],'#486e46');
   const tip=hash(x+i,cypressVariation(p).seed);
   poly(c,[[x,y-1],[x+3,y-4],[x+5,y-4],[x+w-2,y-6],[x+w-3,y-3],[x+6,y-2],[x+3,y]],tip>.45?'#759455':'#63854e');
   if(tip>.65)line(c,x+3,y-4,x+6,y-5,'#9da969');
  }
  c.restore();
 }
}
function cypress(c,p,time){
 c.save();c.translate(p.x,p.rootY);c.scale(p.size/96,p.size/96);
 // Coastal cypresses grow under prevailing winds, with seed-stable lean,
 // crown breadth, height and mirrored bend. Root anchor is unchanged.
 const form=cypressVariation(p),flip=form.flip;
 c.transform(flip*form.width,0,form.lean,form.height,0,0);
 if(p.fallen||p.falling){const pose=treeFallPose(p),cut=treeFractureProfile(p,pose.cutY,11),colors={light:'#c4aa75',mid:'#80664a',dark:'#4c4736'};
  c.save();clipTreeFracture(c,cut,false);cypressTrunk(c,p);paintTreeFracture(c,cut,false,colors);c.restore();
  if(!p.fallen){c.save();c.translate(0,pose.cutY);applyTreeFall(c,{...p,fallX:Number.isFinite(p.fallX)?p.fallX*flip:undefined,fallDirection:(p.fallDirection||1)*flip},pose.angle*flip);c.translate(0,-pose.cutY);c.globalAlpha*=pose.alpha;clipTreeFracture(c,cut,true);cypressTrunk(c,p);cypressCrown(c,p,time);paintTreeFracture(c,cut,true,colors);c.restore();}
 }else{cypressTrunk(c,p);cypressCrown(c,p,time);}c.restore();
}
function arch(c,seed){
 for(const x of [-40,40])poly(c,[[x-22,-6],[x-12,-12],[x+19,-8],[x+25,0],[x+11,5],[x-14,4]],'#392d2866');
 poly(c,[[-54,-7],[-51,-40],[-47,-68],[-30,-81],[-29,-45],[-27,-7]],'#a98d69');
 poly(c,[[27,-7],[29,-43],[28,-78],[47,-65],[53,-31],[55,-7]],'#8e7a61');
 poly(c,[[-47,-68],[-43,-85],[-25,-98],[-4,-107],[13,-103],[35,-90],[47,-66],[29,-50],[26,-71],[15,-82],[-2,-87],[-18,-80],[-29,-58]],'#d3b98b');
 poly(c,[[-43,-82],[-25,-98],[-4,-107],[13,-103],[28,-91],[5,-97],[-19,-88],[-36,-71]],'#ecd1a0');
 poly(c,[[-51,-40],[-43,-60],[-36,-70],[-32,-34],[-35,-10],[-50,-9]],'#d6b98a');
 poly(c,[[34,-64],[47,-65],[53,-31],[55,-7],[45,-10]],'#665d52');
 poly(c,[[-30,-56],[-22,-79],[-4,-91],[17,-86],[30,-72],[33,-41],[28,-42],[25,-69],[15,-79],[-3,-84],[-17,-77]],'#715948');
 poly(c,[[-44,-78],[-29,-94],[-19,-92],[-31,-82],[-38,-70]],'#ba986f');
 poly(c,[[6,-96],[19,-99],[35,-90],[43,-73],[31,-81],[20,-85]],'#b2926e');
 poly(c,[[-53,-16],[-51,-38],[-43,-52],[-45,-33],[-39,-25]],'#b89a75');
 poly(c,[[35,-60],[46,-66],[51,-39],[44,-45],[39,-35]],'#776858');
 // Branching seams follow the load-bearing faces, leaving the opening clear.
 const fissure=points=>{
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i];
   line(c,x-1,y,u-1,v,'#c7ad87');line(c,x,y,u,v,'#50493f');
  }
 };
 fissure([[-31,-91],[-29,-86],[-33,-83],[-32,-78],[-36,-74],[-34,-65],[-39,-60],[-38,-53]]);
 fissure([[-36,-74],[-43,-71],[-46,-66]]);
 fissure([[8,-103],[5,-97],[8,-94],[5,-89]]);
 fissure([[44,-69],[40,-61],[42,-55],[37,-51],[39,-43],[34,-38],[35,-32]]);
 fissure([[-37,-14],[-40,-20],[-37,-25],[-40,-31],[-39,-38]]);
 for(const [x,y]of [[-20,-96],[13,-99],[26,-87],[-45,-58],[32,-28],[-50,-20]]){
  const w=3+Math.floor(hash(x,seed)*6);
  rect(c,x,y,w,2,'#526648');rect(c,x-2,y-1,w-1,1,'#98a266');
  rect(c,x+w+1,y-2,2,1,'#61734e');
 }
 for(const side of [-1,1]){
  const ledge=(points,color)=>poly(c,points.map(([u,v])=>[side*u,v]),color);
  const peak=side<0?17:13;
  ledge([[25,-5],[33,-peak],[46,-14],[54,-11],[60,-3],[52,1],[30,0]],'#61594e');
  ledge([[27,-6],[33,-peak],[46,-14],[53,-9],[43,-7],[36,-9]],side<0?'#b89e78':'#9d896a');
  ledge([[30,-6],[37,-9],[43,-7],[38,-2],[29,-3]],'#8e795f');
  fissure([[side*40,-14],[side*43,-10],[side*41,-7],[side*44,-3]]);
  rect(c,side*51,-6,5,2,'#586047');rect(c,side*54,-7,3,1,'#92935f');
 }
}
// Cut successive ledges out of the original strata. Each column has a
// fixed erosion rate so a later hit can never restore a missing ledge.
function fracture(c,h,pal,seed,damage){
 const rand=i=>hash(seed,i),side=rand(1)>.5?1:-1;
 const cuts=[];
 c.save();c.beginPath();
 for(let x=-32;x<32;x++){
  const u=x*side,slab=Math.min(4,Math.floor((u+32)/13));
  const rate=.76+.36*rand(10+slab)+u*.007;
  const loss=Math.min(1,damage*rate+damage**3*(.20+Math.abs(x)*.012),.56+.44*damage);
  const remnant=2+Math.round((3+5*rand(41+slab))*Math.max(0,1-Math.abs(u+26-slab*13)/8));
  const ridge=1.7*Math.sin(u*.42+seed*9)+rand(x+80);
  const height=Math.max(remnant,Math.round(h*(1-loss)+(1-damage)*(2*rand(slab+20)+(u%12)*.22)+ridge));
  c.rect(x,-height,1,height+5);
  // Approximate upper contour of the unbroken stone, inset at the shoulders.
  const rim=h*Math.min(1+x*.0035,.975-x*.009,1.83+x*.046,1.40-x*.036,6.9+x*.215,3.81-x*.119);
  if(height<rim-1)cuts.push([x,height,slab]);
 }
 c.clip();
 return ()=>{
  const dark=h===74?'#524136':'#293e39',light=h===74?'#f7e1b4':'#c7caa1';
  for(const [x,height,slab] of cuts){
   const depth=Math.min(height-1,Math.round(2+rand(slab+31)*5));
   rect(c,x,-height,1,depth,x>7?pal[0]:pal[1]);
   rect(c,x,-height,1,1,light);
   rect(c,x,depth-height,1,2,pal[2]);
  }
  // Branches grow from the central seam before the crown comes off.
  for(let i=0;i<5;i++){
   const extent=Math.min(1,(damage-i*.09)*9+(i===0?.27:0));
   if(extent<=0)break;
   const y=-h*(.62-i*.095),dir=i%2?-side:side;
   let x=h===74?Math.min(5,-2+i*3):0,yy=y;
   for(let j=0;j<4;j++){
    const dx=dir*(5+rand(120+i*4+j)*3)*Math.min(1,extent*4-j);
    if(dx*dir<=0||Math.abs(x+dx)>26)break;
    const ny=yy+(j%2?-3:5)*Math.abs(dx)/7;
    line(c,x,yy-1,x+dx,ny-1,light);
    line(c,x,yy,x+dx,ny,dark,damage>.28&&j<2?2:1);
    x+=dx;yy=ny;
   }
  }
  c.restore();
 };
}
function rock(c,p){
 const sx=p.artSourceX??p.x,sy=p.artSourceRootY??p.rootY??p.y;
 const cliff=!!p.beachCliff,h=cliff?74:39,pal=cliff?(hash(sx,sy)>.5?['#b79570','#dfc39b','#8e775e','#625d53']:['#ad9c82','#e3d0ab','#887b65','#595d54']):['#65706a','#99a28a','#485750','#344740'];
 const total=p.maxChunks??Math.max(2,Math.round(p.size/16));
 const damage=((p.chipped??(total-(p.chunks??total)))+(p.harvest||0)/36)/total;
 const seed=hash(sx,sy),rand=i=>hash(seed,i);
 // Vary the crown above the fixed collision foot. Use the source seed so
 // cached renders and partial mining cuts share the same profile.
 const shelf=cliff&&rand(2)>.48;
 if(cliff)c.scale(1,.76+.26*rand(4));
 const finish=damage>0&&fracture(c,h,pal,seed,damage);
 // One continuous foot, with shallow recesses where the sand meets the face.
 const foot=[[32,-4],[26,-2],[23,-3],[16,1],[10,1],[6,3],[0,2],[-6,4],[-14,2],[-17,0],[-23,1],[-30,-2],[-32,-4]];
 const crown=[[-30,-h*.48],[-26,-h*.60],[-27,-h*.66],[-23,-h*.75],[-22,-h*.88],[-17,-h*.95],[-11,-h*.96],[-5,-h],[1,-h*.98],[5,-h*.93],[10,-h*.92],[17,-h*.82]];
 const shoulder=[[20,-h*.71],[24,-h*.65],[23,-h*.60],[27,-h*.51],[29,-h*.38],[28,-h*.31],[31,-h*.22]];
 if(shelf){
  crown.splice(2,9,[-22,-43],[-20,-54],[-13,-59],[-9,-69],[-6,-72],[3,-73],[10,-72],[15,-66]);
  shoulder.splice(0,3,[18,-54],[16,-49],[23,-47],[26,-43]);
 }
 const joint=[7,-h*.57];
 poly(c,[...crown,...shoulder,...foot,[-31,-h*.20],[-29,-h*.28],[-31,-h*.35]],pal[0]);
 poly(c,[...crown,[11,-h*.75],[12,-h*.69],joint,[0,-h*.54],[-6,-h*.56],[-12,-h*.50],[-20,-h*.51]],pal[1]);
 poly(c,[joint,[12,-h*.69],[11,-h*.75],crown.at(-1),...shoulder,...foot.slice(0,5),[6,-h*.16],[9,-h*.23],[6,-h*.32],[8,-h*.42]],pal[2]);
 poly(c,[...foot,[-23,-2],[-18,-4],[-11,0],[-4,1],[2,-1],[8,0],[16,-2],[21,-5],[26,-4]],'#392e2c52');
 // Short, interrupted seams follow the folds on each face.
 for(let i=0;i<(cliff?6:3);i++){
  if(rand(90+i)<.22)continue;
  const y=-8-i*9-Math.floor(rand(i)*5),x=-25+Math.floor(rand(i+7)*9)+(shelf&&i>=4?6:0);
  const w=6+Math.floor(rand(15+i)*8);
  poly(c,[[x,y],[x+4,y-2],[x+w,y-2],[x+w+4,y-4],[x+w,y],[x+5,y-1],[x+2,y+1]],pal[2]);
  line(c,x+3,y-3,x+7,y-4,pal[1]);
  if(i%2===0)line(c,x+w+5,y-3,x+w+8,y-4,pal[2]);
  if(i<5&&i!==2&&(!shelf||i<4)){
   const k=11+Math.floor(rand(i+25)*5),t=y+Math.floor(rand(77+i)*6)-3;
   poly(c,[[k,t],[k+3,t-1],[k+5,t+1],[k+6+rand(65+i)*3,t+2],[k+4,t+3]],pal[3]);
   if(i===1)line(c,k-2,t-2,k+2,t-3,pal[0]);
  }
 }
 for(let n=0;n<5;n++){
  const x=-23+Math.floor(rand(n+35)*40),y=-Math.round(h*.22)+Math.floor(rand(n+45)*5);
  rect(c,x,y,4,2,'#5f7550');rect(c,x+2,y-1,3,1,'#a4ad72');
 }
 if(cliff){
  const seam=shelf?[[9,-68],[5,-62],[6,-58],[1,-52],[-5,-51],[-9,-45],[-8,-42],[-13,-35],[-12,-31],[-17,-27],[-19,-20]]:
   [[3,-66],[1,-61],[2,-58],[-1,-54],[0,-50],[-2,-46],[1,-42],[0,-39],[4,-35],[3,-32],[5,-30],[3,-24],[5,-21],[2,-16],[3,-12]];
  if(shelf){line(c,-9,-45,-13,-47,pal[3]);line(c,-13,-47,-17,-46,pal[3]);}
  for(let i=1;i<seam.length;i++)line(c,...seam[i-1],...seam[i],pal[3]);
 }else{
  line(c,-16,-15,-8,-14,'#d09266',2);line(c,-12,-19,-12,-11,'#d09266',2);rect(c,-12,-15,2,1,'#efbc87');
 }
 if(finish)finish();
}
export function drawNativeBeachProp(c,p,time=0){
 if(!p.coastal)return false;
 if(p.kind==='beach_foundation')return true;
 if(p.kind==='palm'){drawPalmTree(c,p,time);return true;}
 if(p.kind==='tree'){cypress(c,p,time);return true;}
 if(p.depleted)return true;
 c.save();c.translate(Math.round(p.x),Math.round(p.rootY??p.y+p.size*.19));
 const scale=p.size/(p.kind==='beach_arch'?128:p.kind==='rock'?96:48);c.scale(scale,scale);
 if(p.kind==='beach_arch')arch(c,p.x);
 else if(p.kind==='rock')rock(c,p);
 else if(p.kind==='beach_driftwood'){
  line(c,-19,-4,19,-8,'#4f5341',8);line(c,-19,-6,19,-10,'#9b9170',5);line(c,-16,-7,13,-10,'#d0bf94',2);line(c,-6,-8,-14,-17,'#7d795f',3);line(c,6,-10,12,-19,'#9e9372',3);rect(c,-4,-10,6,1,'#514f41');rect(c,11,-3,5,2,'#e5d1a7');rect(c,-13,-2,4,2,'#e9deba');
 }else if(p.kind==='beach_grass'){
  const wind=Math.sin(time*1.5+p.x)*2;for(let i=0;i<9;i++){const x=-12+i*3,h=9+hash(i,p.x)*15,lean=(i-4)*2+wind,base=Math.round(2.4*Math.cos((i-3)*.72+(p.seed||0)%3)+hash(i+2,p.x)*1.5);line(c,x,base,x+lean*.3,base-h*.55,'#56754b',2);line(c,x+lean*.3,base-h*.55,x+lean,base-h,i%2?'#b7b878':'#8e9c60',1);if(i%3===0){rect(c,x+lean-1,base-h-3,3,5,'#dcc69a');}}
  for(let i=0;i<3;i++){const x=-10+i*9,y=-6-i%2*4;rect(c,x,y,4,3,'#c47e87');rect(c,x+1,y-1,2,2,'#efb8b1');rect(c,x+1,y+1,1,1,'#f2dc9a');}rect(c,-17,1,4,2,'#f0e3c5');rect(c,14,0,5,2,'#ddc9a5');
 }
 c.restore();return true;
}
