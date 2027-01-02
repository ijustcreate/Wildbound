import {observeBabblefishCritter} from './babblefish-emotes.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawSnowyOwl} from './snowy-owl-art.mjs';
import {REDWOOD_BEAR,REDWOOD_HEIGHTS,REDWOOD_OWL,redwoodPoint} from './redwood-layout.mjs';
import {drawRedwoodBearRig} from './redwood-bear-motion.mjs';

const fur={outline:'#3d2726',body:'#a95231',shade:'#783923',light:'#dd8450',glint:'#efaf75'};
const bear={outline:'#302825',body:'#725644',shade:'#493d35',light:'#9b7652',glint:'#bd9c6b'};
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,color,x,y,a,b,width)=>pixelLine(c,{x,y},{x:a,y:b},color,width);
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

export function drawRedwoodSquirrel(c,actor,time,size=.72){
 observeBabblefishCritter(c,actor,{kind:'squirrel',offset:REDWOOD_HEIGHTS[actor.tier]+(actor.hop||0)+18});
 const moving=actor.moving,bend=moving?Math.sin(time*17):Math.sin(time*3+actor.x)*.18;
 const hop=actor.hop||0,face=actor.faceX<0?-1:1;
 c.save();c.translate(Math.round(actor.x),Math.round(actor.y-REDWOOD_HEIGHTS[actor.tier]));
 poly(c,'#212d2450',[[-8,0],[-5,-2],[5,-2],[9,0],[6,2],[-6,2]]);
 c.translate(0,-Math.round(hop));c.scale(face*size,size);
 const sweep=Math.round(bend*2);
 poly(c,fur.outline,[[-5,-5],[-9,-7],[-15,-12-sweep],[-19,-21-sweep],[-17,-28-sweep],[-12,-30-sweep],[-7,-27-sweep],[-6,-23-sweep],[-12,-18-sweep],[-10,-13],[-3,-10]]);
 poly(c,fur.shade,[[-8,-7],[-14,-12-sweep],[-18,-22-sweep],[-15,-26-sweep],[-10,-26-sweep],[-8,-23-sweep],[-13,-18-sweep],[-10,-11]]);
 poly(c,fur.light,[[-15,-13-sweep],[-17,-21-sweep],[-15,-26-sweep],[-12,-28-sweep],[-9,-25-sweep],[-14,-22-sweep],[-14,-17-sweep]]);
 rect(c,fur.glint,-16,-24-sweep,2,5);
 poly(c,fur.outline,[[-12,-4],[-11,-9],[-7,-11],[-2,-9],[3,-9],[7,-11],[9,-7],[7,-3],[1,-2],[-5,-3],[-9,-1]]);
 poly(c,fur.body,[[-11,-5],[-10,-8],[-7,-9],[-2,-8],[3,-8],[7,-9],[8,-6],[5,-4],[-4,-4],[-8,-3]]);
 poly(c,'#df9b65',[[-3,-7],[4,-6],[7,-7],[6,-4],[0,-3],[-4,-4]]);
 poly(c,fur.outline,[[4,-12],[5,-19],[8,-19],[9,-16],[12,-15],[14,-12],[17,-11],[17,-9],[13,-7],[8,-7],[5,-9]]);
 poly(c,fur.body,[[5,-12],[6,-18],[7,-18],[9,-14],[12,-14],[13,-11],[15,-10],[12,-8],[8,-8]]);
 rect(c,fur.light,6,-17,1,2);rect(c,'#f0bd84',12,-10,3,1);
 rect(c,'#231f22',11,-13,2,2);rect(c,'#ffe9bd',11,-13,1,1);rect(c,'#3a2829',16,-10,1,1);
 line(c,fur.outline,-8,-6,-11+sweep,-1,2);line(c,'#bb6d45',-10+sweep,-1,-7+sweep,-1,1);
 line(c,fur.outline,5,-5,7-sweep,-1,2);line(c,fur.light,7-sweep,-1,9-sweep,-1,1);
 c.restore();
}

export function drawRedwoodBear(c,actor,time){
 drawRedwoodBearRig(c,actor,time);
}

export function redwoodBearActor(time,viewer){
 const age=(time%32+32)%32;
 const turn=age<4?0:age<18?(age-4)/14*Math.PI:age<22?Math.PI:Math.PI*2-(32-age)/10*Math.PI;
 const x=REDWOOD_BEAR.x+Math.cos(turn)*43,y=REDWOOD_BEAR.y+Math.sin(turn)*23;
 const moving=age>=4&&age<18||age>=22;
 const dx=-Math.sin(turn)*43,dy=Math.cos(turn)*23;
 const near=viewer&&Math.hypot(x-viewer.x,y-viewer.y)<58;
 const warning=near&&!moving&&age%6<1;
 return {x,y,faceX:warning?viewer.x-x:dx,faceY:warning?viewer.y-y:dy,
  animationAction:warning?'warning':moving?'walk':age<2?'idle':'sniff',actionAge:warning?age%6:0};
}

export function drawRedwoodResident(c,resident,time){
 const elder=resident.id==='elder',idle=Math.sin(time*4+(elder?0:2)),blink=(time+(elder?1:3))%5<.12;
 const hood=elder?{outline:'#332d2c',body:'#647143',shade:'#425438',light:'#8f9861'}:
  {outline:'#492c39',body:'#92626f',shade:'#654653',light:'#b78185'};
 c.save();
 c.translate(Math.round(resident.x),Math.round(resident.y-REDWOOD_HEIGHTS[resident.tier]));
 rect(c,'#26291f80',-9,-1,18,3);
 poly(c,hood.outline,[[-9,-3],[-8,-12],[-5,-15],[5,-15],[8,-12],[9,-3],[7,-1],[-7,-1]]);
 poly(c,hood.shade,[[-7,-3],[-6,-12],[-4,-14],[4,-14],[6,-12],[7,-3]]);
 poly(c,hood.body,[[-6,-4],[-5,-12],[-1,-13],[4,-12],[6,-4]]);
 rect(c,bear.outline,-6,-2,4,2);rect(c,bear.outline,2,-2,4,2);
 line(c,hood.light,-4,-10,0,-7,2);line(c,hood.light,4,-10,0,-7,2);
 rect(c,'#d4ae67',-1,-8,2,3);
 for(const x of [-7,7]){
  poly(c,bear.outline,[[x-4,-16],[x-4,-21],[x-1,-24],[x+3,-23],[x+4,-18],[x+2,-16]]);
  rect(c,bear.body,x-2,-21,4,4);rect(c,bear.light,x-1,-20,2,2);
 }
 c.translate(0,Math.round(idle*.6));
 poly(c,hood.outline,[[-10,-15],[-10,-20],[-7,-24],[-3,-26],[4,-25],[8,-23],[10,-19],[9,-14],[4,-11],[-5,-11]]);
 poly(c,hood.body,[[-8,-14],[-8,-19],[-5,-23],[-1,-24],[5,-23],[8,-20],[8,-15],[5,-12],[-4,-12]]);
 line(c,hood.light,-6,-20,-3,-23,2);line(c,hood.light,-3,-23,2,-23,1);
 poly(c,bear.outline,[[-6,-17],[-4,-20],[4,-20],[6,-17],[6,-14],[3,-11],[-3,-11],[-6,-14]]);
 poly(c,bear.body,[[-5,-17],[-3,-19],[3,-19],[5,-17],[5,-14],[3,-12],[-3,-12],[-5,-14]]);
 rect(c,bear.glint,-3,-15,6,3);rect(c,bear.outline,-1,-16,2,2);
 for(const x of [-4,3]){rect(c,'#211e21',x,-17,2,blink?1:2);if(!blink)rect(c,'#fff2c0',x,-17,1,1);}
 if(elder){
  line(c,'#351f21',9,-1,10,-22,2);line(c,'#8a6844',10,-2,11,-21,1);
  // Bracken's silver whiskers and crescent staff echo the quest reward.
  for(const side of [-1,1]){
   line(c,'#cbc3a2',side*5,-15,side*3,-11,2);
   rect(c,'#f6ddb2',side*4-1,-19,3,1);
   rect(c,'#e4bd72',side*5-1,-5,2,1);
  }
  poly(c,'#b0ad95',[[-4,-12],[4,-12],[1,-8],[-2,-9]]);
  rect(c,'#f1e1bc',-2,-12,4,2);
  line(c,'#e7be76',8,-25,9,-22,2);line(c,'#e7be76',13,-25,11,-22,2);
  rect(c,'#9384e8',9,-27,4,4);rect(c,'#fff3ca',10,-26,2,2);
  if(idle>.2){rect(c,'#fdf9ef',10,-30,1,5);rect(c,'#fff1bd',8,-28,5,1);}
  rect(c,bear.light,7,-10,4,3);
 }else{
  // Sorrel carries a seed satchel and a spray of wild rose.
  line(c,'#462534',-6,-11,5,-4,2);line(c,'#d19a60',-6,-11,5,-4,1);
  rect(c,'#492c32',2,-8,7,6);rect(c,'#aa5c38',3,-7,5,4);
  rect(c,'#de9354',3,-7,5,2);rect(c,'#ffe391',5,-6,1,2);
  line(c,'#7da055',5,-22,10,-26,2);line(c,'#acc372',6,-22,5,-27,2);
  rect(c,'#ed8593',5,-25,5,3);rect(c,'#ffb6aa',6,-26,3,5);
  rect(c,'#ffe096',7,-24,2,2);
  rect(c,'#f8bf92',-6,-15,2,1);rect(c,'#f8bf92',4,-15,2,1);
 }
 c.restore();
}

const roosts=[
 {a:redwoodPoint(31,-144),b:redwoodPoint(81,-140),tier:1,period:27,seed:4},
 {a:redwoodPoint(390,-329),b:redwoodPoint(473,-264),tier:2,period:31,seed:9},
 {a:redwoodPoint(103,-565),b:redwoodPoint(124,-542),tier:4,period:29,seed:17},
];

const mix=(a,b,t)=>a+(b-a)*t;
const squirrelTrails=[
 {tier:0,a:redwoodPoint(213,-59),b:redwoodPoint(297,-105),period:13},
 {tier:1,a:redwoodPoint(99,-43),b:redwoodPoint(83,-140),period:17},
 {tier:2,a:redwoodPoint(385,-318),b:redwoodPoint(471,-268),period:20},
];
export function redwoodSquirrels(time){
 return squirrelTrails.map(({tier,a,b,period},i)=>{
  const t=(time+i*3)%period,returning=t>period/2,leg=returning?t-period/2:t;
  const from=returning?b:a,to=returning?a:b,moving=leg<1;
  const progress=Math.min(1,leg),hop=moving?Math.abs(Math.sin(leg*20))*5:0;
  return {tier,x:mix(from.x,to.x,progress),y:mix(from.y,to.y,progress),
   faceX:Math.sign(to.x-from.x),moving,hop};
 });
}

export function redwoodBirds(time){
 return roosts.map(({a,b,tier,period,seed})=>{
  const t=(time+seed*3)%period;
  const outward=t>=10&&t<15,returning=t>=22;
  const flight=outward||returning,origin=t>=15?b:a,destination=t>=15?a:b;
  const age=outward?t-10:returning?t-22:0,progress=flight?Math.min(1,age/5):0;
  const arc=Math.sin(progress*Math.PI);
  return {tier,seed,x:mix(origin.x,destination.x,progress)+arc*8,
   y:mix(origin.y,destination.y,progress),faceX:flight?Math.sign(destination.x-origin.x):0,
   wing:flight?Math.sin(age*15):0,hover:flight?arc*31:0,
   phase:flight?(progress>.83?'land':progress<.14?'takeoff':'flight'):'perch',
   phaseAge:age,nest:a};
 });
}

export function drawRedwoodBird(c,bird,time){
 const {x,y,tier,nest,hover,phase,phaseAge,seed}=bird;
 const z=REDWOOD_HEIGHTS[tier];
 c.save();c.translate(nest.x,nest.y-z);
 poly(c,'#4b3830',[[-11,-2],[-9,-6],[-2,-9],[7,-8],[11,-4],[8,1],[-7,1]]);
 poly(c,'#9e7450',[[-9,-4],[-3,-7],[4,-7],[9,-5],[7,-3],[-7,-2]]);
 for(const [a,b,d,e] of [[-9,-4,6,0],[-8,-1,8,-5],[-7,-5,8,-2]])line(c,'#bf8c57',a,b,d,e,1);
 c.restore();
 drawSnowyOwl(c,{x,y:y-z,owlHeight:hover,faceX:bird.faceX,faceY:1,owlPhase:phase,
  owlPhaseTime:phaseAge,owlVariant:seed===4?'pigwidgeon':'snowy',visualSeed:seed,hp:1},time,seed===4?27:23);
}

export function drawRedwoodOwlResident(c,time){
 const {tier}=REDWOOD_OWL,x=REDWOOD_OWL.x+7,base=REDWOOD_OWL.y-REDWOOD_HEIGHTS[tier]-30;
 // A carved roost lifts Wrenwood above the decking.
 rect(c,'#382836',x-5,base-9,10,9);rect(c,'#81503b',x-4,base-8,7,7);
 rect(c,'#c58b53',x-3,base-7,2,6);rect(c,'#4f3431',x-10,base-11,20,5);
 rect(c,'#e3b676',x-9,base-11,18,2);rect(c,'#59908a',x-3,base-8,6,5);
 rect(c,'#ffdf89',x-1,base-7,2,3);
 drawSnowyOwl(c,{...REDWOOD_OWL,x,y:base-10,
  faceX:Math.sin(time*.3)*.4,faceY:1,owlPhase:'perch',owlVariant:'pigwidgeon',visualSeed:34,hp:1},time,72);
}

export function redwoodSkyBirds(time){
 const fly=(center,rx,ry,speed,height,magical)=>{
  const phase=time*speed+(magical?1.1:0);
  const dx=-rx*Math.sin(phase),dy=ry*Math.cos(phase);
  return {x:center.x+rx*Math.cos(phase),y:center.y+ry*Math.sin(phase),
   height:height+Math.sin(phase*2)*13,angle:Math.atan2(dy,dx)+Math.PI/2,magical,
   bank:(magical?3:2)*Math.sin(time*(magical?5:3)+phase)};
 };
 return [fly(redwoodPoint(198,-117),154,114,.24,338,false),
  fly(redwoodPoint(140,-516),61,40,.6,395,true)];
}

function glideShape(side,bank){
 return [[3,-10],[13,-13],[27,-11],[37,-5],[41,1],[33,-1],[37,5],
  [28,2],[31,8],[23,6],[25,10],[16,6],[10,4],[4,5]]
  .map(([x,y])=>[side*x,y+bank*x/32]);
}

function birdPainter(c,x,y,angle,scale,flatten=1){
 const cosine=Math.cos(angle),sine=Math.sin(angle);
 return (color,vertices)=>poly(c,color,vertices.map(([px,py])=>[
  x+(px*cosine-py*sine)*scale,y+(px*sine+py*cosine)*scale*flatten,
 ]));
}

export function drawRedwoodRaptorShadow(c,bird,daylight){
 if(bird.magical||daylight<.19)return;
 const paint=birdPainter(c,bird.x+31,bird.y+19,bird.angle,1.25,.53);
 c.save();c.globalAlpha*=daylight*.67;
 for(const side of [-1,1])paint('#202d2869',glideShape(side,bird.bank*side));
 paint('#202d2869',[[-5,-11],[-2,-17],[3,-18],[7,-13],[6,-1],[7,12],[-7,12],[-5,2]]);
 c.restore();
}

export function drawRedwoodSkyBird(c,bird,time){
 const {x,y,height,angle,magical,bank}=bird,scale=magical?.59:1;
 observeBabblefishCritter(c,bird,{kind:'bird',offset:height+10});
 const paint=birdPainter(c,x,y-height,angle,scale);
 const colors=magical?['#2a434a','#508284','#96c0a7','#ecde91']:
  ['#3c302e','#694737','#9b6849','#c49e70'];
 for(const side of [-1,1]){
  const wing=glideShape(side,bank*side);
  paint(colors[0],wing);
  paint(colors[1],[[4,-9],[14,-11],[26,-9],[36,-3],[32,0],[23,1],[14,4],[5,4]]
   .map(([px,py])=>[px*side,py+bank*side*px/32]));
  paint(colors[2],[[5,-9],[15,-11],[25,-8],[30,-6],[20,-6],[11,-3],[4,-4]]
   .map(([px,py])=>[px*side,py+bank*side*px/32]));
 }
 paint(colors[0],[[-6,-8],[-5,-14],[-2,-18],[4,-19],[7,-15],[7,-7],[4,2],[7,13],[-7,13],[-4,3]]);
 paint(colors[1],[[-4,-7],[-4,-13],[-1,-17],[3,-17],[5,-14],[4,-6],[2,3],[5,11],[-5,11],[-2,3]]);
 paint(colors[2],[[-2,-15],[2,-17],[4,-15],[4,-8],[1,-5],[-2,-9]]);
 paint(colors[3],[[1,-17],[4,-19],[6,-18],[4,-15],[2,-15]]);
 paint(magical?'#eee4a6':'#ab664a',[[-4,7],[4,7],[5,11],[-4,11]]);
 if(magical)for(let i=0;i<7;i++){
  const phase=(time*1.7+i/7)%1,ax=x-Math.sin(angle)*(8+phase*39)+i%3-1;
  const ay=y-height+Math.cos(angle)*(8+phase*39)+Math.sin(time*5+i)*3;
  c.save();c.globalAlpha*=1-phase;
  rect(c,i%2?'#a6d8b9':'#f9e7a3',ax,ay,2,2);c.restore();
 }
}
