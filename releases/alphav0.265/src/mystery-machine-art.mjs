import {carProject} from './car-projection.mjs';
import {carOccupantActor,carOccupantScale} from './car-interior.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawPlayer,playerMotion} from './player-motion.mjs';
import {drawMysteryDog} from './mystery-inc-art.mjs';

const palette={
  outline:'#193543',tire:'#292e38',tread:'#53616b',blueShadow:'#2f748e',blue:'#429eb6',blueLight:'#68bfd2',blueShine:'#a1dce1',
  greenShadow:'#5d8337',green:'#8fb94c',greenLight:'#bed864',orangeShadow:'#a84727',orange:'#e77f33',orangeLight:'#fbba67',
  trim:'#7b9298',trimLight:'#d3ded3',glass:'#2e4851',glassLight:'#85b8be',glassTint:'#75aab224',
};
const lettering={
  A:['010','101','111','101','101'],C:['111','100','100','100','111'],
  E:['111','100','110','100','111'],H:['101','101','111','101','101'],
  I:['111','010','010','010','111'],M:['101','111','101','101','101'],
  N:['101','111','111','101','101'],R:['110','101','110','101','101'],
  S:['111','100','111','001','111'],T:['111','010','010','010','010'],Y:['101','101','010','010','010'],
};
const plate=(c,at,coords,color)=>pixelPolygon(c,coords.map(p=>at(...p)),color);
const edges=(c,at,a,b,color,weight=1)=>pixelLine(c,at(...a),at(...b),color,weight);
const band=(c,at,a,b,lo,hi,color)=>plate(c,at,[[a,lo],[b,lo],[b,hi],[a,hi]],color);
const disk=(c,at,u,z,rx,rz,color)=>plate(c,at,Array.from({length:16},(_,i)=>{
  const angle=i*Math.PI/8;
  return [u+Math.cos(angle)*rx,z+Math.sin(angle)*rz];
}),color);
const faceClip=(c,points)=>{
  c.beginPath();
  c.moveTo(points[0].x,points[0].y);
  for(const point of points.slice(1))c.lineTo(point.x,point.y);
  c.closePath();c.clip();
};

export function mysteryMachineScoobyPassenger(v,g,seat){
  // Humans keep their chosen seats. Each boarded dog can appear in at most
  // one remaining seat, preferring the front passenger window.
  const passengerSeats=['front','rear-left','rear-right'];
  const index=passengerSeats.filter(id=>v.seats?.[id]==null).indexOf(seat);
  if(index<0)return null;
  const occupied=[v.seats?.driver??v.occupiedBy,...passengerSeats.map(id=>v.seats?.[id])];
  const pets=[];
  for(const id of new Set(occupied)){
    if(id==null)continue;
    const rider=(g.players||[]).find(p=>p.id===id&&p.hp>0&&p.vehicleId===v.id);
    const pet=rider?.scoobyPet;
    if(rider?.npcQuests?.scoobyPet?.active===true&&pet?.mysteryMachineAboard&&pet.kind==='scooby_doo'&&
       pet.owner===rider.id&&pet.ownerProfileId===rider.profileId)pets.push(pet);
  }
  return pets[index]||null;
}

const petals=[[-7,-1],[-9,1],[-9,4],[-6,5],[-3,4],[-2,7],[0,9],[3,8],[4,5],
  [3,2],[7,3],[9,2],[9,-1],[7,-3],[4,-3],[5,-6],[4,-8],[1,-9],[-1,-7],[-2,-4],[-5,-6],[-7,-5]];
function flower(c,at,u,z,size=1,rotation=0){
  const cos=Math.cos(rotation),sin=Math.sin(rotation);
  const mark=(scale,color)=>plate(c,at,petals.map(([x,y])=>[u+(x*cos-y*sin)*scale,z+(x*sin+y*cos)*scale]),color);
  mark(size,palette.orangeShadow);
  mark(size*.82,palette.orange);
  disk(c,at,u,z,size*2.3,size*2.3,'#af6133');
  disk(c,at,u-.45*size,z+.55*size,size*1.55,size*1.45,palette.orangeLight);
}

const signStamps=new Map();
function signStamp(text){
  if(signStamps.has(text))return signStamps.get(text);
  const stamp=document.createElement('canvas');
  stamp.width=Math.ceil(text.length*4.1*4);stamp.height=27;
  const ctx=stamp.getContext('2d');
  for(const [color,fall,weight] of [[palette.orangeShadow,1,6],['#ee8e3e',0,5]]){
    ctx.fillStyle=color;
    for(const [index,letter] of [...text].entries()){
      lettering[letter]?.forEach((row,y)=>{
        [...row].forEach((bit,x)=>{
          if(bit==='1')ctx.fillRect(Math.round((index*4.1+x+(4-y)*.11)*4),fall+y*5,weight,6);
        });
      });
    }
  }
  signStamps.set(text,stamp);
  return stamp;
}

function sign(c,at,text,u,z,flip,scale){
  const stamp=signStamp(text),half=stamp.width*.125*scale*flip;
  const a=at(u-half,z+1.35),b=at(u+half,z+1.35),d=at(u-half,z-5.15);
  c.save();c.imageSmoothingEnabled=false;
  c.transform((b.x-a.x)/stamp.width,(b.y-a.y)/stamp.width,
    (d.x-a.x)/stamp.height,(d.y-a.y)/stamp.height,a.x,a.y);
  c.drawImage(stamp,0,0);
  c.restore();
}

function paintWindow(c,g,v,at,u0,u1,seat,{lo=31,hi=49,rake=0,rim=2,mirror=1}={}){
  const inner=(u,z)=>at(u+((z-lo)/(hi-lo))*rake*mirror,z);
  const pane=[[u0,lo],[u1,lo],[u1,hi-3],[u1-2,hi],[u0+2,hi],[u0,hi-3]];
  plate(c,inner,pane,palette.outline);
  const inside=[[u0+rim,lo+2],[u1-rim,lo+2],[u1-rim,hi-3],[u1-3,hi-1],[u0+3,hi-1],[u0+rim,hi-3]];
  plate(c,inner,inside,palette.glass);
  const riderId=seat&&v.seats?.[seat],rider=riderId==null?null:(g.players||[]).find(p=>p.id===riderId&&p.hp>0);
  if(rider){
    const anchor=inner((u0+u1)*.5,lo-4);
    c.save();
    faceClip(c,inside.map(point=>inner(...point)));
    c.translate(Math.round(anchor.x),Math.round(anchor.y));
    const scale=carOccupantScale(rider);c.scale(scale,scale);
    drawPlayer(c,carOccupantActor(rider,v,seat),g.time||0,playerMotion);
    c.restore();
  }else{
    const pet=mysteryMachineScoobyPassenger(v,g,seat);
    if(pet){
      const anchor=inner((u0+u1)*.5,lo-4);
      c.save();
      faceClip(c,inside.map(point=>inner(...point)));
      drawMysteryDog(c,{...pet,x:anchor.x,y:anchor.y,faceX:Math.sin(v.heading||0),faceY:-Math.cos(v.heading||0),
        moving:false,animationAction:'sit',playerFrame:undefined,poseTime:undefined,jumpHeight:0,groundHeight:0,swimming:false},g.time||0,50,{ownerDistance:0});
      c.restore();
    }else{
      const center=(u0+u1)*.5;
      plate(c,at,[[center-6,lo+2],[center+5,lo+2],[center+6,lo+10],[center+4,lo+12],
        [center-3,lo+12],[center-5,lo+9]],'#53605a');
      edges(c,at,[center-3,lo+11],[center+4,lo+11],'#687365');
    }
  }
  plate(c,inner,inside,palette.glassTint);
  edges(c,inner,[u0+4,hi-1],[u1-4,hi-1],palette.glassLight);
  edges(c,inner,[u0+3,hi-3],[u0+7,hi-3],'#aecbba');
  edges(c,inner,[u0+2,lo+1],[u1-2,lo+1],palette.blueShine);
}

function wheel(c,at,u,rotation){
  disk(c,at,u,10,11.8,10.5,palette.outline);
  disk(c,at,u,10,10,9.2,palette.tire);
  edges(c,at,[u-6,13],[u-4,16],palette.tread,2);
  edges(c,at,[u-2,17],[u+4,16],palette.tread);
  disk(c,at,u,10,7.2,6.6,palette.trim);
  disk(c,at,u,10,5.7,5.5,palette.green);
  flower(c,at,u,10,.52,rotation);
}

function paintSide(c,g,v,at,side,h,preferredEnd){
  const front=-h*.48,rear=h*.48;
  const blue=side===1?palette.blue:palette.blueShadow,green=side===1?palette.greenLight:palette.green;
  const body=[[front+1,10],[front,16],[front,30],[front+1,48],[front+3,52],[rear-4,52],
    [rear-1,49],[rear,40],[rear,25],[rear-1,16],[rear-4,9],[rear-8,7],[front+6,7]];
  plate(c,at,body,palette.outline);
  plate(c,at,body.map(([u,z])=>[u*.983,29+(z-29)*.945]),blue);
  plate(c,at,[[front+1,29],[rear-2,29],[rear-1,20],[rear-4,14],[rear-8,13],[rear-9,19],
    [rear-13,17],[26,15],[20,19],[15,18],[12,15],[5,11],[-3,11],[-11,13],[-17,18],[-21,22],
    [-25,22],[-29,17],[-34,18],[-34,15],[-39,13],[front+2,16]],green);
  edges(c,at,[front+1,29],[rear-2,29],palette.blueShine);
  edges(c,at,[front+4,50],[rear-5,50],palette.blueShine);
  const driver=side<0?'driver':'front',rearSeat=side<0?'rear-left':'rear-right';
  paintWindow(c,g,v,at,front+3,front+24,preferredEnd==='front'?null:driver,{lo:31,hi:49,rake:3});
  paintWindow(c,g,v,at,front+28,front+45,preferredEnd==='rear'?null:rearSeat,{lo:33,hi:46,rim:1});
  const signStart=front+47,signCenter=(signStart+rear-1)/2;
  plate(c,at,[[signStart+1,31],[signStart+5,31],[signStart+4,34],[signStart+1,36],[signStart,40],
    [signStart,45],[signStart+4,48],[rear-7,48],[rear-3,46],[rear-1,40],[rear-2,36],[rear-5,35],[rear-5,32],[rear-7,31]],green);
  sign(c,at,'THE MYSTERY',signCenter,46,-side,1.01);
  sign(c,at,'MACHINE',signCenter,39,-side,1.3);
  edges(c,at,[front+26,48],[front+26,29],palette.outline);
  edges(c,at,[front+26,29],[front+28,15],palette.greenShadow);
  edges(c,at,[front+19,26],[front+24,26],palette.trimLight,2);
  edges(c,at,[front+36,26],[front+40,26],palette.trim);
  flower(c,at,front+13,24,.68,.2);
  flower(c,at,rear-29,24,.8,-.15);
  for(const u of [-h*.31,h*.31]){
    disk(c,at,u,10,14,12,palette.outline);
    edges(c,at,[u-12,16],[u-8,21],palette.blueLight);
    wheel(c,at,u,v.wheelRotation||0);
  }
  edges(c,at,[front+2,10],[front+7,10],palette.trim,3);
  edges(c,at,[rear-8,10],[rear-2,10],palette.trim,3);
  edges(c,at,[front+5,31],[front+1,34],palette.trimLight,2);
}

function paintVanEnd(c,g,v,at,raised,front,w,preferredSide){
  const left=-w*.487,right=w*.487;
  plate(c,at,[[left+3,7],[left,12],[left,46],[left+4,51],[right-4,51],[right,46],[right,12],[right-3,7]],palette.outline);
  band(c,at,left+1,right-1,11,47,front?palette.blueLight:palette.blueShadow);
  plate(c,at,[[left+1,16],[left+6,18],[left+8,23],[left+10,18],[-4,15],[4,15],[right-11,19],
    [right-9,22],[right-5,17],[right-1,18],[right-1,29],[left+1,29]],front?palette.greenLight:palette.green);
  const glassBand=[[left+1,29],[right-1,29],[right-1,46],[right-3,50],[left+3,50],[left+1,46]];
  plate(c,at,glassBand,front?palette.blue:palette.blueShadow);
  edges(c,at,[left+4,50],[right-4,50],palette.blueShine,2);
  paintWindow(c,g,v,at,left+3,front?1:-1,preferredSide===-1?null:front?'driver':'rear-left',{rim:front?1:2});
  paintWindow(c,g,v,at,front?-1:1,right-3,preferredSide===1?null:front?'front':'rear-right',{rim:front?1:2,mirror:-1});
  const bumper=(u,z)=>raised(u,z,3+(1-Math.abs(u/right))*1.1);
  plate(c,bumper,[[left-1,8],[left+2,5],[right-2,5],[right+1,8],[right,10],[left,10]],palette.outline);
  band(c,bumper,left+1,right-1,7,9,palette.trim);
  edges(c,bumper,[left+3,9],[right-3,9],palette.trimLight);
  if(front){
    for(const x of [left+7,right-7]){
      disk(c,at,x,17,5.5,5.8,palette.outline);
      disk(c,at,x,17,4.2,4.6,palette.trimLight);
      disk(c,at,x-.8,17.8,2.9,3.2,'#fff0bf');
      disk(c,at,x,11.8,1.6,1.2,palette.orange);
      const s=Math.sign(x);
      edges(c,at,[s*(right-1),30],[s*(right+4),33],palette.trim,2);
      band(c,at,s*(right+3),s*(right+8),33,36,palette.outline);
      band(c,at,s*(right+4),s*(right+7),34,35,palette.trimLight);
    }
    for(const z of [12,14,16])edges(c,at,[-15,z],[15,z],palette.outline);
    for(const x of [-15,17])edges(c,at,[x,31],[x+8,34],palette.outline);
    const back=(u,z)=>raised(u,z,2.5),face=(u,z)=>raised(u,z,6.7);
    disk(c,back,0,20.4,12.3,12.2,palette.outline);
    disk(c,back,0,20.4,10.9,11.2,palette.greenShadow);
    disk(c,face,0,20.4,10.5,10.5,palette.greenShadow);
    disk(c,face,0,21,9.6,9.8,palette.greenLight);
    disk(c,face,.65,20.2,8.1,8,palette.green);
    flower(c,face,0,20.4,.79,.2);
  }else{
    edges(c,at,[0,49],[0,10],palette.outline);
    band(c,at,-7,7,12,17,palette.outline);
    band(c,at,-5,5,13,16,palette.trimLight);
    for(const x of [left+5,right-5]){
      const s=Math.sign(x);
      band(c,at,x-3,x+3,11,18,palette.outline);
      band(c,at,x-2,x+2,12,17,v.braking?'#ffc68c':'#ce6651');
      band(c,at,s*3,s*9,26,28,palette.trim);
      edges(c,at,[s*4,28],[s*8,28],palette.trimLight);
    }
  }
}

// Match the ordinary car waterline: submerge the shell, then leave only
// the existing water FX and the released riders above water.
export function drawMysteryMachine(c,g,v){
 const sink=v.sink||0;if(sink>=1)return;
 if(sink<=0)return paintMysteryMachine(c,g,v);
 const a=v.heading||0,extent=(Math.abs(Math.sin(a))*v.w+Math.abs(Math.cos(a))*v.h)*.36;
 const fall=Math.min(1,sink/.18),depth=8*fall*fall+12*sink*sink;
 const waterline=v.y+extent-(extent*2+65)*Math.max(0,(sink-.08)/.92);
 c.save();c.beginPath();c.rect(v.x-220,v.y-240,440,Math.max(0,waterline-v.y+240));c.clip();
 c.translate(v.x,v.y+depth);c.scale(1-.04*fall,1-.12*fall);c.translate(-v.x,-v.y);
 paintMysteryMachine(c,g,v);c.restore();
}
function paintMysteryMachine(c,g,v){
  const a=v.heading||0,w=v.w,h=v.h;
  const at=(x,y,z=0)=>carProject(v,x,y,z);
  // Both ends and the roof use the same cross-sections so the raked glass
  // and tucked rocker panels keep their contour as the van turns.
  const frontAt=z=>-h*.49+Math.max(0,z-29)*.37+Math.max(0,15-z)*.5;
  const rearAt=z=>h*.48-Math.max(0,z-30)*.15-Math.max(0,14-z)*.52;
  const widthAt=z=>w*.49-Math.max(0,z-29)*.205-Math.max(0,14-z)*.45;
  const endPoint=(side,u,z,projection=0)=>at(u*widthAt(z)/(w*.487),
    side<0?frontAt(z)-projection:rearAt(z)+projection,z);
  const sidePoint=(side,u,z)=>{
    const ratio=(u+h*.48)/(h*.96),y=frontAt(z)+(rearAt(z)-frontAt(z))*ratio;
    return at(side*widthAt(z),y,z);
  };
  plate(c,at,[[-w*.44,-h*.51,0],[w*.44,-h*.51,0],[w*.54,-h*.35,0],
    [w*.54,h*.37,0],[w*.43,h*.53,0],[-w*.42,h*.53,0],[-w*.54,h*.36,0],[-w*.54,-h*.32,0]],'#25343565');
  // The four wheel positions remain on the ground even when the shell's far rims are hidden.
  for(const side of [-1,1]){
    if(side*Math.sin(a)>0)continue;
    const axle=(y,z)=>at(side*w*.495,y,z);
    for(const y of [-h*.31,h*.31])wheel(c,axle,y,v.wheelRotation||0);
  }
  const sine=Math.sin(a),cosine=Math.cos(a),side=Math.sign(sine),front=cosine<0;
  const preferEnd=Math.abs(cosine)>=Math.abs(sine);
  if(Math.abs(sine)>.24){
    const edge=(u,z)=>at(side*3,frontAt(z)+u,z);
    plate(c,edge,[[-7,14],[-7,27],[-5,30],[-1,32],[2,31],[2,11],[-2,10],[-5,11]],palette.outline);
    plate(c,edge,[[-6,15],[-6,26],[-4,29],[-1,30],[-1,12],[-4,12]],palette.green);
    edges(c,edge,[-5,17],[-5,25],palette.greenLight);
  }
  if(Math.abs(sine)>.025)paintSide(c,g,v,(u,z)=>sidePoint(side,u,z),side,h,preferEnd?(front?'front':'rear'):null);
  if(Math.abs(cosine)>.025){
    const raised=(u,z,projection)=>endPoint(front?-1:1,u,z,projection);
    paintVanEnd(c,g,v,raised,raised,front,w,preferEnd?0:side);
  }
  const roofContour=(z,inset)=>{
    const f=frontAt(z)+inset,r=rearAt(z)-inset,x=widthAt(z)-inset;
    return [[-x+5,f,z],[x-5,f,z],[x,f+5,z],[x,r-5,z],[x-5,r,z],[-x+5,r,z],[-x,r-5,z],[-x,f+5,z]];
  };
  const gutter=roofContour(51,0),shoulder=roofContour(53,1),roof=roofContour(55,4);
  if(Math.abs(sine)>.025){
    const edge=(u,z)=>sidePoint(side,u,z);
    band(c,edge,-h*.48+1,h*.48-1,49.1,52.2,palette.blueShadow);
    edges(c,edge,[-h*.48+2,51],[h*.48-2,51],palette.blueShine);
  }
  if(Math.abs(cosine)>.025){
    const edge=(u,z)=>endPoint(front?-1:1,u,z);
    band(c,edge,-w*.487,w*.487,49.1,52.2,palette.blue);
    edges(c,edge,[-w*.45,51],[w*.45,51],palette.blueShine);
  }
  plate(c,at,gutter,palette.outline);
  plate(c,at,shoulder,palette.blue);
  plate(c,at,roof,palette.blueLight);
  for(let i=0;i<roof.length;i++){
    const next=(i+1)%roof.length;
    if(i===0||i>4)edges(c,at,roof[i],roof[next],palette.blueShine);
    else edges(c,at,shoulder[i],shoulder[next],palette.blueShadow);
  }
  const f=frontAt(55)+8,r=rearAt(55)-8;
  edges(c,at,[-w*.28,f,55],[-w*.28,r,55],'#77c8d6');
  edges(c,at,[w*.27,f,55],[w*.27,r,55],'#59b2c9');
  for(const u of [-h*.12,h*.24]){
    const points=[[-w*.36,u,55],[-w*.35,u,61],[-w*.28,u,64],[w*.28,u,64],[w*.35,u,61],[w*.36,u,55]];
    for(let i=1;i<points.length;i++){
      edges(c,at,points[i-1],points[i],palette.outline,3);
      edges(c,at,points[i-1].map((n,j)=>j===2?n+1:n),points[i].map((n,j)=>j===2?n+1:n),palette.trimLight);
    }
  }
}
