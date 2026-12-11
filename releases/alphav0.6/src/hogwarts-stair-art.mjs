import {drawHogwartsNativeStack,finishHogwartsSlices} from './hogwarts-native-stack.mjs';

const stone={pit:'#302d31',mortar:'#49413c',riser:'#4c433e',side:'#665b51',tread:'#817464',
  pale:'#9b8c78',round:'#ad9e86',nose:'#c2b092',chip:'#716659'};
const rail={under:'#43332b',body:'#795a3e',light:'#b38b54',edge:'#daba83'};
const angles=Array.from({length:16},(_,i)=>i*Math.PI/8);

function stoneStack(){
  const layers=[];
  const put=(z,x,y,w,h,color)=>{
    if(w>0&&h>0)(layers[z]??=[]).push([Math.round(x),Math.round(y),w,h,color]);
  };
  const line=(z,start,end,y,color)=>put(z,start,y,end-start+1,1,color);
  function disc(z,x,y,r,color){
    for(let row=-Math.floor(r);row<=Math.floor(r);row++){
      const span=Math.floor(Math.sqrt(Math.max(0,r*r-row*row)));
      line(z,x-span,x+span,y+row,color);
    }
  }
  function rows(z,r,at){
    for(let y=-r;y<=r;y++){
      let last=null,start=-r;
      for(let x=-r;x<=r+1;x++){
        const next=x>r?null:at(x,y);
        if(next===last)continue;
        if(last)line(z,start,x-1,y,last);
        start=x;last=next;
      }
    }
  }
  return {layers,put,disc,rows,line};
}

function straightFlight(up,width=58){
  const {layers,put,line}=stoneStack(),L=-Math.floor(width/2),R=L+width-1;
  const count=8,first=-25,treadDepth=6;
  put(0,L-3,-33,width+8,72,'#241e2571');
  put(1,L-1,-32,width+2,65,stone.mortar);
  put(2,L,-31,width,63,stone.riser);
  for(let i=0;i<count;i++){
    const y=first+treadDepth*i,rise=up?25-3*i:4+3*i;
    const base=rise-3;
    for(let z=3;z<base;z++)put(z,L+3,y,width-6,treadDepth,stone.riser);
    for(let z=Math.max(3,base);z<rise;z++){
      put(z,L+3,y,width-6,treadDepth,stone.side);
      line(z,L+4,R-4,y+treadDepth-1,z===rise-1?stone.round:stone.mortar);
    }
    put(rise,L+3,y,width-6,treadDepth,i%3===1?stone.pale:stone.tread);
    line(rise,L+4,R-4,y+treadDepth-1,stone.nose);
    line(rise,L+8,R-8,y+treadDepth-2,stone.round);
    line(rise,L+6,R-7,y,stone.mortar);
    const joint=L+Math.floor(width*(i%2?.36:.59));
    put(rise,joint,y+1,1,treadDepth-2,stone.chip);
    line(rise,L+9+(i*5)%15,L+11+(i*5)%15,y+3,stone.round);
    for(const side of [-1,1]){
      const x=side<0?L:R-3;
      for(let z=3;z<=rise+2;z++)put(z,x,y,4,treadDepth,z%4===0?stone.side:stone.riser);
      put(rise+3,x,y,4,treadDepth,stone.pale);
      put(rise+4,x+1,y,2,treadDepth,stone.round);
      put(rise+5,x+(side<0?1:2),y,1,treadDepth,stone.nose);
      if(i%3===0||i===count-1){
        put(rise+5,x,y,4,2,stone.mortar);
        put(rise+6,x,y,4,2,stone.side);
        put(rise+7,x+1,y,2,2,stone.nose);
      }
    }
  }
  put(2,L+2,23,width-4,9,stone.tread);
  line(2,L+4,R-4,30,stone.nose);
  line(2,L+6,R-5,28,stone.pale);
  for(const x of [-5,4])put(3,x,25,1,4,rail.body);
  put(3,-4,24,8,1,rail.light);
  return finishHogwartsSlices(layers);
}

const signed=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));

function spiralFlight(up,radius=34){
  const {layers,put,disc,rows}=stoneStack();
  const count=radius<30?10:12,spin=up?1:-1;
  const start=Math.PI/2-spin*.31,increment=4.15/count;
  const wellRadius=radius-3,postRadius=radius-3.5;
  disc(0,0,2,radius+1.5,'#24202570');
  rows(1,radius,(x,y)=>{
    const distance=Math.hypot(x,y);
    if(distance>radius)return null;
    if(distance<wellRadius-1)return distance>wellRadius-4?stone.mortar:stone.pit;
    const block=Math.floor((Math.atan2(y,x)+Math.PI)*11)%3;
    if(distance>radius-1.3)return stone.side;
    return block===0?stone.pale:block===1?stone.tread:stone.chip;
  });
  rows(2,radius,(x,y)=>{
    const distance=Math.hypot(x,y);
    if(distance<wellRadius||distance>radius-.5)return null;
    const angle=Math.atan2(y,x),joint=Math.abs(Math.sin(angle*12));
    if(joint<.16)return stone.mortar;
    return distance>radius-1.3&&y<5?stone.round:stone.tread;
  });
  for(let step=0;step<count;step++){
    const sector=start+spin*step*increment,top=up?4+Math.round(step*2.65):26-Math.round(step*1.96);
    const used=(x,y)=>{
      const radial=Math.hypot(x,y),t=signed(Math.atan2(y,x)-sector)*spin;
      if(radial>wellRadius||radial<5||t<-.015||t>increment+.016)return null;
      return {radial,t};
    };
    for(let z=Math.max(2,top-4);z<top;z++)rows(z,radius,(x,y)=>{
      const point=used(x,y);
      if(!point)return null;
      if(point.t<.07&&z>=top-3)return z===top-1?stone.pale:stone.side;
      if(point.radial>wellRadius-2)return z===top-1?stone.side:stone.mortar;
      return stone.riser;
    });
    rows(top,radius,(x,y)=>{
      const point=used(x,y);
      if(!point)return null;
      const {radial,t}=point;
      if(t<.039&&radial>10)return radial>15?stone.nose:stone.round;
      if(t>increment-.027)return stone.chip;
      if(radial>wellRadius-1.6||radial<7.4)return stone.side;
      if(radial>9+step%3&&radial<13+step%3&&t<.065)return stone.round;
      return step%3===1?stone.pale:stone.tread;
    });
    // The uncovered landing is the only break in the handrail.
    if(step===0)continue;
    const profile=sector+spin*.02;
    if(step%2===1||step===count-1){
      const x=Math.cos(profile)*postRadius,y=Math.sin(profile)*postRadius;
      for(let z=top;z<top+10;z++){
        put(z,x-1,y-1,3,3,z<top+3?stone.side:rail.under);
        put(z,x-1,y,1,2,z<top+3?stone.round:rail.light);
      }
      put(top+10,x-1,y-1,3,3,rail.body);
      put(top+11,x,y,2,1,rail.edge);
    }
    for(let mark=0;mark<=Math.ceil(increment*postRadius*1.2);mark++){
      const unit=mark/Math.ceil(increment*postRadius*1.2);
      const angle=profile+spin*unit*increment;
      const x=Math.cos(angle)*postRadius,y=Math.sin(angle)*postRadius;
      const z=top+9+(step<count-1?Math.round(unit*(up?2.65:-1.96)):0);
      put(z-1,x,y,2,2,rail.under);
      put(z,x,y,2,2,rail.body);
      put(z+1,x,y,1,1,mark%7===1?rail.edge:rail.light);
    }
  }
  disc(3,0,0,6,stone.side);
  disc(4,0,0,5,stone.pale);
  for(let z=5;z<=34;z++){
    disc(z,0,0,4,stone.riser);
    put(z,-3,-2,1,5,z%5===0?stone.pale:stone.side);
    put(z,2,1,1,3,stone.pit);
  }
  disc(35,0,0,4,rail.body);
  disc(36,0,0,3,rail.light);
  put(37,-1,-1,2,1,rail.edge);
  for(let y=radius-11;y<=radius+1;y++){
    put(2,-11,y,23,1,y===radius+1?stone.nose:stone.tread);
    if(y%4===0)put(2,-3,y,9,1,stone.pale);
  }
  put(3,-5,radius-2,11,1,rail.body);
  put(3,-3,radius-2,7,1,rail.light);
  return finishHogwartsSlices(layers);
}

const normal={up:straightFlight(true),down:straightFlight(false),
  spiralUp:spiralFlight(true),spiralDown:spiralFlight(false)};
const paired={up:straightFlight(true,40),down:straightFlight(false,40),
  spiralUp:spiralFlight(true,26),spiralDown:spiralFlight(false,26)};

export function paintHogwartsStair(c,port,ports){
  const {x,y,arrival}=port;
  const heading=Math.atan2(x-arrival.x,arrival.y-y);
  const angle=angles[(Math.round(heading/(Math.PI/8))+angles.length)%angles.length];
  const up=port.id.endsWith('-up');
  const packed=ports.some(other=>other!==port&&(other.style==='steps'||other.style==='spiral')&&Math.hypot(other.x-x,other.y-y)<33);
  const model=packed?paired:normal;
  const layers=port.style==='spiral'?(up?model.spiralUp:model.spiralDown):(up?model.up:model.down);
  drawHogwartsNativeStack(c,x,y,layers,{angle,squash:.85,lift:.91});
}
