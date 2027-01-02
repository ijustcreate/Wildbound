import {daylight} from './night-cycle.mjs';
import {CASTLE_SCALE} from './hogwarts-castle-plans.mjs';
import {hogwartsAcousticBlocked} from './hogwarts-castle.mjs';

// Key lights sit on the walkable side of their windows, hearths and lamps.
const lightPlans={
  'hogwarts-floor-1':[
    [679,644,72,'fire'],[837,640,70,'fire'],[751,199,115,'day'],[782,397,82,'archive'],
    [463,770,95,'fire'],[307,853,70,'day'],[540,344,126,'day'],[694,974,70,'day'],
  ],
  'hogwarts-floor-2':[
    [877,460,86,'fire'],[985,486,73,'archive'],[533,619,104,'day'],[959,612,82,'fire'],
    [285,788,83,'day'],[473,789,74,'arcane'],[607,526,70,'fire'],[377,820,85,'day'],
  ],
  'hogwarts-floor-3':[
    [525,440,65,'fire'],[546,437,93,'starlight'],[760,484,80,'fire'],[405,504,66,'fire'],[180,804,73,'fire'],[675,1110,61,'starlight'],
  ],
  'hogwarts-b1':[
    [399,657,89,'fire'],[441,647,68,'fire'],[748,394,100,'archive'],[550,506,75,'fire'],[694,648,62,'fire'],
    [35,832,66,'fire'],[217,845,68,'fire'],[126,832,94,'arcane'],[191,784,56,'fire'],
  ],
  'hogwarts-b2':[
    [482,730,49,'fire'],[511,743,77,'fire'],[566,739,47,'fire'],[491,799,55,'fire'],
    [365,778,82,'arcane'],[693,597,72,'fire'],[659,975,109,'arcane'],
  ],
};
const colors={fire:[249,174,93],archive:[190,222,183],arcane:[142,187,241],starlight:[160,194,246],day:[246,221,175]};
const lights=new Map();
const visible=(l,b)=>l.x+l.radius>b.left && l.x-l.radius<b.right && l.y+l.radius>b.top && l.y-l.radius<b.bottom;

function openPoint(floor,x,y) {
  for(let r=0;r<=36;r+=6) for(let side=0;side<(r?8:1);side++) {
    const angle=side*Math.PI/4;
    const px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*r;
    if (!hogwartsAcousticBlocked(floor,px,py,px,py)) return {x:px,y:py};
  }
  return null;
}

function visibility(floor,light) {
  const path=new Path2D();
  for(let ray=0;ray<60;ray++) {
    const angle=ray*Math.PI/30,dx=Math.cos(angle),dy=Math.sin(angle);
    let range=0;
    for(let step=4;step<=light.radius;step+=4) {
      const ax=light.x+dx*range,ay=light.y+dy*range,bx=light.x+dx*step,by=light.y+dy*step;
      if (hogwartsAcousticBlocked(floor,ax,ay,bx,by)) break;
      range=step;
    }
    const x=light.x+range*dx,y=light.y+range*dy;
    if (ray) path.lineTo(x,y);else path.moveTo(x,y);
  }
  path.closePath();
  return path;
}

function floorLights(floor) {
  if (!lights.has(floor)) lights.set(floor,(lightPlans[floor]||[]).flatMap(([px,py,radius,kind],index)=>{
    const point=openPoint(floor,px*CASTLE_SCALE,py*CASTLE_SCALE);
    return point?[{...point,radius,kind,index}]:[];
  }));
  return lights.get(floor);
}

function sunlight(c,light,amount) {
  const {x,y,radius}=light;
  const beam=c.createLinearGradient(x-radius*.43,y-radius*.5,x+radius*.52,y+radius*.53);
  beam.addColorStop(0,`rgba(255,228,174,${amount*.065})`);
  beam.addColorStop(1,'rgba(255,228,174,0)');
  c.fillStyle=beam;
  c.beginPath();c.moveTo(x-radius*.39,y-radius*.53);c.lineTo(x-radius*.14,y-radius*.53);
  c.lineTo(x+radius*.67,y+radius*.56);c.lineTo(x+radius*.34,y+radius*.57);c.closePath();c.fill();
}

function dust(c,light,time,strength,reducedMotion) {
  const seed=light.index*17.37;
  c.fillStyle=light.kind==='arcane'?'#d3e2ee':'#f4ddaf';
  for(let i=0;i<7;i++) {
    const drift=((time*.083+i*.153+seed)%1),wave=Math.sin(i*2.47+seed+time*.37);
    const x=light.x+(light.kind==='day'?(drift-.48)*light.radius*.92:wave*light.radius*.42);
    const y=light.y+light.radius*(drift-.51)+Math.sin(i*3.17+seed)*9;
    c.globalAlpha=Math.sin(Math.PI*drift)*strength*(reducedMotion?.29:.55);
    const size=i%4===0?2:1;
    c.fillRect(Math.round(x),Math.round(y),size,i%3===0?2:1);
  }
  c.globalAlpha=1;
}

export function drawHogwartsRoomLight(c,g,floor,bounds,{reducedMotion=false}={}) {
  const night=1-daylight(g),time=reducedMotion?0:g.time;
  c.save();
  c.fillStyle=`rgba(26,30,53,${.047+night*.115})`;
  c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
  for(const light of floorLights(floor)) {
    if (!visible(light,bounds)) continue;
    light.path??=visibility(floor,light);
    const {x,y,radius,kind,index}=light;
    const [r,green,b]=colors[kind],flicker=.95+Math.sin(time*5.9+index*1.71)*.04;
    const strength=kind==='day'?.78-night*.57:kind==='starlight'?.43+night*.53:(.64+night*.29)*flicker;
    c.save();c.clip(light.path);
    const glow=c.createRadialGradient(x,y,0,x,y,radius);
    glow.addColorStop(0,`rgba(${r},${green},${b},${.22*strength})`);
    glow.addColorStop(.46,`rgba(${r},${green},${b},${.10*strength})`);
    glow.addColorStop(1,`rgba(${r},${green},${b},0)`);
    c.fillStyle=glow;c.fillRect(x-radius,y-radius,radius*2,radius*2);
    if (kind==='day') sunlight(c,light,strength);
    dust(c,light,time,strength,reducedMotion);
    c.restore();
  }
  c.restore();
}
