import {OCEAN_SWELL,oceanArrivalPhase,shoreArrival,shoreExposure,advanceShoreWave,shoreCrestLife,offshoreRippleLife,waveFraction} from './ocean-swell.mjs';
import {beachSandColor,drawBeachSandFlecks} from './beach-sand.mjs';
import {shoreStarfishAt,drawShoreStarfish} from './shore-starfish-art.mjs';

const fieldStep=4, pixel=2, padding=136;
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>a.map((channel,i)=>mix(channel,b[i],t));
const wetKind=kind=>kind==='water'?2:kind==='shallow'?1:0;
// Phase sampling keeps the animated raster cheap even when several chunks
// share the view. The phase step is smaller than a visible alpha change.
const phaseSize=4096,phaseScale=phaseSize/(Math.PI*2);
const phaseTable=Float32Array.from({length:phaseSize},(_,i)=>Math.sin(i/phaseScale));
const wave=phase=>phaseTable[((phase*phaseScale)|0)&(phaseSize-1)];
const rgbCache=new Map();
function rgb(hex){
  let result=rgbCache.get(hex);
  if(!result){const n=parseInt(hex.slice(1),16);result=[n>>16,(n>>8)&255,n&255];rgbCache.set(hex,result);}
  return result;
}

function canvas(size){
  const image=document.createElement('canvas');
  image.width=image.height=size;
  return image;
}

// Reconstruct a rounded visual edge from the four nearest gameplay tiles.
// Absolute sample coordinates and a halo make adjacent chunks agree on it.
function shorelineField(x0,y0,size,kindAt,nativeCoast){
  const originX=x0-padding,originY=y0-padding;
  const side=(size+padding*2)/fieldStep+1;
  const tx0=Math.floor((originX-16)/32),ty0=Math.floor((originY-16)/32);
  const cols=Math.ceil((x0+size+padding-16)/32)-tx0+2;
  const rows=Math.ceil((y0+size+padding-16)/32)-ty0+2;
  const tiles=Array.from({length:rows*cols},(_,i)=>kindAt(
    (tx0+i%cols)*32+16,(ty0+Math.floor(i/cols))*32+16));
  const water=tiles.map(wetKind), sample=new Float32Array(side*side);
  const nativeTiles=nativeCoast&&tiles.map((_,i)=>{
    const x=(tx0+i%cols)*32+16,y=(ty0+Math.floor(i/cols))*32+16;
    const bank=nativeCoast(x);
    return Number.isFinite(bank)&&(water[i]>0)===(y<bank);
  });
  const nativeBanks=nativeCoast&&Array.from({length:side},(_,x)=>nativeCoast(originX+x*fieldStep));
  const depth=new Float32Array(sample.length),wet=new Uint8Array(sample.length);
  const distance=new Float32Array(sample.length);
  const maxDistance=padding-fieldStep*2;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const wx=originX+x*fieldStep,wy=originY+y*fieldStep;
    const tx=(wx-16)/32-tx0,ty=(wy-16)/32-ty0;
    const fx=tx%1,fy=ty%1,k=Math.floor(ty)*cols+Math.floor(tx),i=y*side+x;
    const a=water[k],b=water[k+1],c=water[k+cols],d=water[k+cols+1];
    const wetness=mix(mix(+!!a,+!!b,fx),mix(+!!c,+!!d,fx),fy);
    const scallop=(Math.sin(wx*.109+wy*.043)+Math.sin(wy*.153-wx*.058)*.6)*.046;
    const bank=nativeBanks?.[x];
    const natural=Number.isFinite(bank)&&Math.abs(wy-bank)<84&&
      nativeTiles[k]&&nativeTiles[k+1]&&nativeTiles[k+cols]&&nativeTiles[k+cols+1];
    const naturalShape=Math.sin(wx*.038)*4.3+Math.sin(wx*.089+1.4)*2.7;
    sample[i]=natural?(wy-bank+naturalShape)/32+scallop:.5-wetness+scallop;
    wet[i]=sample[i]<0?1:0;
    depth[i]=mix(mix(a===2?1:0,b===2?1:0,fx),mix(c===2?1:0,d===2?1:0,fx),fy);
    distance[i]=maxDistance;
  }
  function seedEdge(a,b){
    if(wet[a]===wet[b])return;
    const fromA=fieldStep*Math.abs(sample[a]/(sample[a]-sample[b]));
    distance[a]=Math.min(distance[a],fromA);
    distance[b]=Math.min(distance[b],fieldStep-fromA);
  }
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=y*side+x;
    if(x+1<side)seedEdge(i,i+1);
    if(y+1<side)seedEdge(i,i+side);
  }
  const diagonal=fieldStep*Math.SQRT2;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=y*side+x;
    if(x)distance[i]=Math.min(distance[i],distance[i-1]+fieldStep);
    if(y)distance[i]=Math.min(distance[i],distance[i-side]+fieldStep,
      x?distance[i-side-1]+diagonal:maxDistance,x+1<side?distance[i-side+1]+diagonal:maxDistance);
  }
  for(let y=side-1;y>=0;y--)for(let x=side-1;x>=0;x--){
    const i=y*side+x;
    if(x+1<side)distance[i]=Math.min(distance[i],distance[i+1]+fieldStep);
    if(y+1<side)distance[i]=Math.min(distance[i],distance[i+side]+fieldStep,
      x?distance[i+side-1]+diagonal:maxDistance,x+1<side?distance[i+side+1]+diagonal:maxDistance);
  }
  for(let i=0;i<distance.length;i++)if(wet[i])distance[i]*=-1;

  const at=(field,x,y)=>{
    const gx=(x-originX)/fieldStep,gy=(y-originY)/fieldStep;
    const fx=gx%1,fy=gy%1,i=Math.floor(gy)*side+Math.floor(gx);
    return mix(mix(field[i],field[i+1],fx),mix(field[i+side],field[i+side+1],fx),fy);
  };
  return {
    distanceAt:(x,y)=>at(distance,x,y),
    depthAt:(x,y)=>at(depth,x,y),
    landAt:(x,y)=>tiles[(Math.floor(y/32)-ty0)*cols+Math.floor(x/32)-tx0],
  };
}

export function createBeachSurfChunk(x0,y0,size,kindAt,seed=0,nativeCoast){
  const field=shorelineField(x0,y0,size,kindAt,nativeCoast),resolution=size/pixel;
  const material=canvas(resolution),context=material.getContext('2d');
  const image=context.createImageData(resolution,resolution);
  const oceanDepth=new Float32Array(resolution*resolution);
  const coastDistance=new Float32Array(oceanDepth.length);
  const texture=new Float32Array(oceanDepth.length);
  let hasSurface=false;
  for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++){
    const wx=x0+x*pixel+1,wy=y0+y*pixel+1,i=y*resolution+x;
    const distance=field.distanceAt(wx,wy),kind=field.landAt(wx,wy);
    const sand=rgb(beachSandColor(wx,wy,seed)), ochre=[192,151,101];
    const grain=Math.sin(wx*.091+wy*.12)*Math.cos(wy*.067-wx*.022);
    const sea=Math.cos(wx*.016+wy*.023)+Math.sin(wy*.031-wx*.012);
    const depth=clamp(-distance/90)*.66+field.depthAt(wx,wy)*.34;
    hasSurface||=distance<=26;
    coastDistance[i]=distance;
    oceanDepth[i]=depth;
    texture[i]=grain;
    let color;
    if(distance<0){
      const clear=blend(sand,[130,177,156],.23+smooth(clamp(depth/.62))*.69);
      const tinted=blend(clear,[56+sea*5,121+sea*6,133+sea*6],smooth(clamp((depth-.36)/.64)));
      color=blend(tinted,ochre,.15*(1-clamp(-distance/12)));
    }else if(kind==='grass'){
      color=blend([71,107,69],[115,137,75],clamp(.48+sea*.13+grain*.13));
    }else{
      color=blend(ochre,sand,.26+smooth(clamp(distance/27))*.74);
    }
    image.data.set(color,i*4);
    image.data[i*4+3]=255;
  }
  context.putImageData(image,0,0);
  const ground=canvas(size),groundContext=ground.getContext('2d');
  groundContext.imageSmoothingEnabled=false;
  groundContext.drawImage(material,0,0,size,size);
  drawBeachSandFlecks(groundContext,x0,y0,(x,y)=>field.distanceAt(x,y)>26&&field.landAt(x,y)!=='grass',seed);
  if(!hasSurface)return {x0,y0,ground};
  for(let y=y0;y<y0+size;y+=32)for(let x=x0;x<x0+size;x+=32){
    const star=shoreStarfishAt(x,y,seed,(px,py)=>{
      const d=field.distanceAt(px,py);
      return d<-15&&d>-64&&field.landAt(px,py)==='shallow'&&field.depthAt(px,py)<.5;
    });
    if(star)drawShoreStarfish(groundContext,{...star,x:star.x-x0,y:star.y-y0});
  }
  // Derive exposure and arrival from the same cached rounded coast field.
  // Additional arrays are restricted to animated chunks and no geometry is
  // recomputed per frame. Border samples use the halo, so neighbours agree.
  const arrival=new Float32Array(oceanDepth.length),exposure=new Uint8Array(oceanDepth.length);
  for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++){
    const i=y*resolution+x,d=coastDistance[i];if(d<=-115||d>26)continue;
    const wx=x0+x*pixel+1,wy=y0+y*pixel+1;
    const a=x?coastDistance[i-1]:field.distanceAt(wx-pixel,wy),b=x+1<resolution?coastDistance[i+1]:field.distanceAt(wx+pixel,wy);
    const c=y?coastDistance[i-resolution]:field.distanceAt(wx,wy-pixel),e=y+1<resolution?coastDistance[i+resolution]:field.distanceAt(wx,wy+pixel);
    const gx=b-a,gy=e-c,n=Math.hypot(gx,gy),ix=n>1e-4?gx/n:0,iy=n>1e-4?gy/n:1;
    arrival[i]=oceanArrivalPhase(wx-d*ix,wy-d*iy);
    exposure[i]=Math.round(shoreExposure(-ix,-iy)*255);
  }
  const surface=canvas(resolution),pen=surface.getContext('2d');
  return {x0,y0,ground,surface,pen,frame:pen.createImageData(resolution,resolution),coastDistance,oceanDepth,texture,arrival,exposure};
}

export function paintBeachSurfChunk(chunk,time){
  const stamp=Math.floor(time*18);
  if(chunk.stamp===stamp)return;
  chunk.stamp=stamp;
  const t=stamp/18,{x0,y0,pen,frame,coastDistance,oceanDepth,texture,arrival,exposure}=chunk;
  const {width,data}=frame;
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const i=y*width+x,offset=i*4,distance=coastDistance[i];
    if(distance>26)continue;
    const wx=x0+x*pixel+1,wy=y0+y*pixel+1,depth=oceanDepth[i],grain=texture[i];
    let light=0;
    if(depth<.99&&distance<0){
      // Intersect moving light ridges so the sand stays visible between glints.
      const a=wave(wx*.164+wy*.092+wave(wy*.142-t*.74)*1.27+t*1.03);
      const b=wave(wy*.175-wx*.08+wave(wx*.176+t*.62)*1.3-t*.86);
      const weave=Math.max(a*.72+b*.28,a*.26+b*.74);
      light=clamp((weave-.53)*2.1)*(1-depth)*(.32+grain*.11);
    }
    if(distance<0){
      const shine=wave(wx*.036+t*.64+wave(wy*.036)*2);
      if(shine>.60&&wave(wy*.57+wave(wx*.028-t*.52)*1.65+t*.52)>.95){
        light=Math.max(light,(shine-.60)*(.39+depth*.19));
      }
    }
    let foam=0;
    if(distance<-28){
      // Faint sweeping open-water crests. Absolute phase follows the same
      // prevailing direction as the mainland ocean; keep caustics visible.
      const p=waveFraction(t/OCEAN_SWELL.period-(wx*OCEAN_SWELL.x+wy*OCEAN_SWELL.y)/OCEAN_SWELL.spacing+.063*wave(wx*.018-wy*.009)+.016*wave(wx*.052-wy*.017));
      const ridge=Math.max(0,1-Math.min(p,1-p)/.017);
      foam=ridge*.36*clamp((.38+wave(wx*.076+wy*.101)*.48+grain*.14)*1.45);
    }
    if(distance>-115){
      const phase=shoreArrival(arrival?.[i]??oceanArrivalPhase(wx,wy-distance),t);
      const reach=(exposure?.[i]??255)/255,life=shoreCrestLife(phase),travel=advanceShoreWave(phase);
      const curl=wave(wx*.095+wy*.058+phase*6.28)*2.1+wave(wy*.171-wx*.070-phase*6.28)*1.1;
      const front=-34+(34+10*reach)*travel+curl;
      const fromFront=front-distance;
      const pulse=.53+wave(wx*.317+wy*.381+phase*7.5)*.24+grain*.22;
      const crestWidth=1.7+reach*2.3;
      if(fromFront>=-1&&fromFront<crestWidth){
        foam=Math.max(foam,life*(.62+reach*.34)*clamp(.62+pulse)*clamp((fromFront+1.5)/2));
      }else if(fromFront>=crestWidth&&fromFront<crestWidth+15){
        const spread=5+10*reach;
        foam=Math.max(foam,life*clamp(1-(fromFront-crestWidth)/spread)*clamp((pulse+.35)*1.25)*(.26+reach*.48));
      }
      const outer=-42+25*travel+curl*.5;
      foam=Math.max(foam,Math.max(0,1-Math.abs(distance-outer)/2.1)*.32*offshoreRippleLife(phase)*reach*clamp(pulse*1.8));
      if(distance>0&&distance>front&&distance<front+9){
        const damp=(1-(distance-front)/9)*.22*travel*reach;
        data[offset]=158;data[offset+1]=116;data[offset+2]=72;
        data[offset+3]=damp*255;
        continue;
      }
    }
    if(foam>light){data[offset]=255;data[offset+1]=247;data[offset+2]=211;}
    else if(light){data[offset]=mix(236,181,depth);data[offset+1]=mix(240,229,depth);data[offset+2]=mix(192,214,depth);}
    data[offset+3]=Math.max(foam,light)*255;
  }
  pen.putImageData(frame,0,0);
}
