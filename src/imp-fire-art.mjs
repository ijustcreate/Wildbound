const coal='#452737', ash='#65404a', red='#9a4140', copper='#da6544';
const amber='#ef9955', gold='#ffc47b', cream='#ffeac0';
const tau=Math.PI*2;
export const IMP_LANDING_SECONDS=.52;

const emberFrames=[
  ['..r...','..rr..','.rcar.','rcgacr','racagr','.rrr..'],
  ['...r..','..rr..','.rcar.','rcagcr','ragcgr','.rrr..'],
  ['.r....','.rr...','rcacr.','rcgacr','.rccgr','..rrr.'],
];
const emberColor={r:red,c:copper,a:amber,g:gold};

function pixel(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}

function ember(c,x,y,step,frame){
  const rows=emberFrames[frame%emberFrames.length];
  const left=x-step*3,top=y-step*3,edge=Math.max(1,step-1);
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(row[i]!=='.')pixel(c,left+i*step-edge,top+j*step-edge,step+edge*2,step+edge*2,coal);
  });
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(row[i]!=='.')pixel(c,left+i*step,top+j*step,step,step,emberColor[row[i]]);
  });
  pixel(c,x,y+step,step,step,cream);
}

export function drawImpWindupEmber(c,x,y,charge,seed){
  c.save();
  const frame=Math.floor(charge*15+seed);
  ember(c,x,y,charge>.72?2:1,frame);
  for(let i=0;i<3;i++){
    const lift=(charge*24+i*5)%13;
    const drift=Math.sin(i*2.2+charge*7+seed)*5;
    c.globalAlpha=.9-lift*.05;
    pixel(c,x+drift,y-4-lift,i===0?2:1,1,i===0?gold:copper);
  }
  c.restore();
}

const warningRings=new Map();
function warningRing(radius){
  if(warningRings.has(radius))return warningRings.get(radius);
  const points=[];
  const count=Math.ceil(radius*tau/1.8);
  for(let i=0;i<count;i++){
    const angle=i/count*tau;
    points.push([Math.round(Math.cos(angle)*radius),Math.round(Math.sin(angle)*radius)]);
  }
  warningRings.set(radius,points);
  return points;
}

export function drawImpWarning(c,x,y,radius,urgency){
  const dots=warningRing(radius),spark=Math.floor(urgency*dots.length*.5);
  for(const [dx,dy] of dots)pixel(c,x+dx-1,y+dy-1,3,3,coal);
  dots.forEach(([dx,dy],i)=>{
    const segment=(i+spark)%18;
    if(segment<12)pixel(c,x+dx,y+dy,2,1,segment<4?gold:amber);
  });
  const size=urgency>.75?3:2;
  pixel(c,x-size,y-1,size*2+1,1,coal);
  pixel(c,x,y-size,1,size*2+1,coal);
  pixel(c,x,y,1,1,gold);
}

export function drawImpScorch(c,fire){
  const {x,y,radius,age,life,id}=fire;
  c.save();
  const fade=Math.min(1,life/.85);
  for(let i=0;i<33;i++){
    const a=i*2.399963+id*.69,r=radius*.91*Math.sqrt(i/33);
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    c.globalAlpha=fade*(.47+i%4*.12);
    pixel(c,x+dx-2,y+dy-1,4+i%5,2+i%3,i%3===0?ash:coal);
    if(i%3===0)pixel(c,x+dx,y+dy,2+i%2,1,Math.sin(age*7+i)>.3?amber:red);
  }
  for(let i=0;i<8;i++){
    const a=i*2.399963+id*.43,r=radius*(.3+i%4*.15);
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    c.globalAlpha=fade;
    if(life>.35+i*.12)ember(c,x+dx,y+dy-1-(i%2),1,Math.floor(age*11)+i);
    if(i%2===0){
      const lift=(age*13+i*3)%14;
      c.globalAlpha=fade*(.76-lift*.04);
      pixel(c,x+dx+Math.sin(i+lift*.15)*3,y+dy-6-lift,1,2,i%4?copper:gold);
    }
  }
  c.restore();
}

export function drawImpLob(c,bomb){
  const {x,y,z,id,originX,originY,targetX,targetY,duration,age}=bomb;
  c.save();
  c.globalAlpha=.33;
  pixel(c,x-6,y-1,12,3,coal);
  pixel(c,x-4,y-2,8,5,coal);
  for(let i=5;i>0;i--){
    const prior=age-i*.028;
    if(prior<=0)continue;
    const u=prior/duration;
    const px=originX+(targetX-originX)*u+(bomb.visualOriginX||0)*(1-u),py=originY+(targetY-originY)*u+(bomb.visualOriginY||0)*(1-u);
    const height=32*(1-u)+72*Math.sin(Math.PI*u);
    c.globalAlpha=.9-i*.13;
    pixel(c,px-(i<3?2:1),py-height+Math.sin(id+i+age*10)*i*.8,i<3?4:2,i<3?3:2,i<3?copper:red);
  }
  c.globalAlpha=1;
  const fade=Math.max(0,1-age/duration);ember(c,x+(bomb.visualOriginX||0)*fade,y-z+(bomb.visualOriginY||0)*fade,2,Math.floor(age*18+id));
  c.restore();
}

export function drawImpLanding(c,fx){
  c.save();
  const {x,y,seed}=fx;
  const phase=Math.max(0,Math.min(1,1-fx.life/fx.duration));
  const spread=1-Math.pow(1-phase,2);
  for(let i=0;i<11;i++){
    const angle=i*tau/11+seed*.58;
    const radius=4+spread*(14+i%5*3),lift=Math.sin(Math.PI*phase)*(6+i%4*4);
    const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius;
    const sx=x+dx,sy=y+dy-lift;
    c.globalAlpha=(1-phase)*(.7+i%3*.12);
    pixel(c,sx-2,sy-1,i%2?5:4,4,coal);
    pixel(c,sx-1,sy,3,2,phase<.45?gold:copper);
    if(i%3===0)pixel(c,sx-dx*.23,sy+3,2,1,red);
  }
  if(phase<.32){
    c.globalAlpha=1-phase*2;
    ember(c,x,y-4-Math.round(phase*19),2,Math.floor(phase*11+seed));
  }
  c.restore();
}
