import {trainExhaustInView} from '../../train-render-view.mjs';

// Bake the blur once per silhouette. Never filter the scene or the train.
const vapor=new Map();
const tinted=new Map();
const stopColors=new WeakMap();

// Sample once per visible vent. Both cameras share the same finished stamp.
export function arrivalColors(stop,lamps,ground){
 let color=stopColors.get(stop);
 if(color)return color;
 const clouds=new Map();
 let lights;
 color=(key,x,y)=>{
  const cached=clouds.get(key);
  if(cached)return cached;
  lights??=lamps();
  const tint=arrivalTint(lights,ground,x,y);
  const cloud=reflectedCloud(key%4,tint);
  clouds.set(key,cloud);
  return cloud;
 };
 stopColors.set(stop,color);
 return color;
}

export function arrivalTint(lights,ground,x,y){
 let nearest,ratio=1;
 for(const lamp of lights){
  const d=((lamp.x-x)**2+(lamp.y-y)**2)/(lamp.r*lamp.r);
  if(d<ratio){nearest=lamp;ratio=d;}
 }
 if(nearest)return 'rgb('+(nearest.glow||[251,193,103]).join(',')+')';
 switch(ground(x,y)){
   case 'water':case 'shallow':return '#60bdd1';
   case 'beach':case 'sand':case 'desert':return '#e9c795';
   case 'mountain':case 'snow':case 'ice':return '#b7cdff';
   case 'graveyard':case 'shadow':case 'caverns':return '#b4a0da';
   case 'house':return '#d7ac88';
   case 'swamp':return '#a0ae70';
   case 'jungle':return '#59ba96';
   default:return '#88c698';
 }
}

function reflectedCloud(variant,tint){
 const key=tint+':'+variant;
 let canvas=tinted.get(key);
 if(canvas)return canvas;
 canvas=document.createElement('canvas');
 canvas.width=canvas.height=96;
 const c=canvas.getContext('2d');
 c.drawImage(arrivalCloud(false,variant),0,0);
 c.globalCompositeOperation='source-atop';
 const reflection=c.createLinearGradient(0,14,0,78);
 reflection.addColorStop(0,'transparent');
 reflection.addColorStop(1,tint);
 c.globalAlpha=.72;
 c.fillStyle=reflection;
 c.fillRect(0,0,96,96);
 if(tinted.size>=64)tinted.delete(tinted.keys().next().value);
 tinted.set(key,canvas);
 return canvas;
}
function arrivalCloud(warm,variant){
 const key=variant+(warm?4:0);
 if(vapor.has(key))return vapor.get(key);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=96;
 const c=canvas.getContext('2d');
 c.scale(.5,.5);
 for(let i=0;i<10;i++){
  const a=i*2.4+variant*1.57,r=i===0?48:20+(i*13+variant*7)%19;
  const x=96+Math.cos(a)*(i?37:0),y=96+Math.sin(a)*(i?28:0);
  c.filter=i<5?'blur(5.5px)':'blur(2.5px)';
  c.globalAlpha=i===0 ? .55 : .36;
  c.fillStyle=y>100?'#829ab7':warm?'#ffebbc':'#dbf4ff';
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 vapor.set(key,canvas);
 return canvas;
}

function glint(ctx,x,y,pulse,warm){
 x=Math.round(x);y=Math.round(y);
 const length=Math.round(3*pulse);
 if(length>1){
  ctx.fillStyle=warm?'#ffda8355':'#86dfff55';
  ctx.fillRect(x-2,y-2,5,5);
  ctx.fillStyle=warm?'#ffda83':'#99eaff';
  ctx.fillRect(x-length,y,length*2+1,1);
  ctx.fillRect(x,y-length-2,1,length*2+5);
  ctx.fillRect(x-1,y-1,3,3);
 }
 ctx.fillStyle=warm?'#fff3ca':'#f3ffff';
 ctx.fillRect(x,y,1,1);
 if(length>0){
  ctx.fillRect(x-1,y,3,1);
  ctx.fillRect(x,y-1,1,3);
 }
}

// Sample the same release in every camera, even when a service ticks offscreen.
export function drawArrivalSteam(ctx,cars,age,bounds,opacity,behind,color){
 ctx.imageSmoothingEnabled=true;
 for(const car of cars){
  if(!trainExhaustInView(bounds,car.x,car.y-car.z,0,car.length/2+car.width+300))continue;
  const engine=car.kind==='engine',count=Math.ceil(car.length/52);
  const sin=Math.sin(car.a),cos=Math.cos(car.a);
  function puff(along,across,dx,dy,seed,warm){
   const elapsed=age-(seed%7)*.075;
   const u=elapsed/(3.3+seed%5*.3);
   if(u<=0||u>=1)return;
   const swell=1-(1-u)**4;
   const ventX=car.x+cos*along-sin*across,ventY=car.y+sin*along+cos*across;
   const driftX=cos*dx-sin*dy,driftY=sin*dx+cos*dy;
   // Far vapor rises behind the roof. The lower bank rolls across the wheels.
   const lift=behind ? 68+seed%72 : 18+seed%32;
   const curl=seed%3===1 ? 26 : 0;
   const x=ventX+driftX*swell-u*(14+seed%31);
   const y=ventY+driftY*swell-car.z-10-u*lift-swell*((seed%5)*3+curl);
   const size=48+swell*((engine?125:96)+seed%51);
   // The glints stay within the cloud stamp, including their longest rays.
   if(!trainExhaustInView(bounds,x,y,0,size/2))return;
   const fade=opacity*Math.min(1,elapsed*4,(1-u)**1.5*1.85);
   ctx.globalAlpha=fade*(behind ? 1 : warm ? .51 : engine ? .78 : .64);
   const cloud=warm||!color ? arrivalCloud(warm,seed%4) :
    color(car.index*4096+seed,ventX+driftX,ventY+driftY);
   ctx.drawImage(cloud,x-size/2,y-size/2,size,size);
   for(let j=0;j<2;j++){
    const k=seed*17+j*29;
    const gx=x+size*.34*Math.sin(k*7+u),gy=y+size*.3*Math.cos(k)-20*u;
    if(!trainExhaustInView(bounds,gx,gy,0,6))continue;
    const pulse=(.5+.5*Math.sin(k+elapsed*(4+k%6)))**5;
    ctx.globalAlpha=fade*(.16+.84*pulse);
    glint(ctx,gx,gy,pulse*(.4+k%9*.09),warm||k%7===0);
   }
  }
  for(const side of [-1,1]){
   if((side*cos<-.15)!==behind)continue;
   for(let i=0;i<count;i++){
    const seed=i*37+car.index*17+(side+1)*11;
    puff(car.length*((i+.5)/count-.5),side*car.width*.42,0,
     side*(12+seed%27),seed,engine&&i===count-1);
   }
  }
  // Carry steam around the exposed ends, including the corners on bends.
  if(engine||car===cars.at(-1)){
   const end=engine?1:-1;
   if((end*sin<-.15)!==behind)continue;
   for(let i=-2;i<=2;i++)puff(end*car.length/2,i*car.width/4,end*(46-8*Math.abs(i)),i*7,83+i*13,engine);
  }
 }
}

// Bounded reusable pixel billows. Particle motion/age remain live; the lobe
// silhouette is stamped once instead of rebuilding every row on every frame.
const clouds=new Map();let pixels=0;
const cloudSize=p=>Math.max(2,Math.round(p.size/2)*2);
export const trainCloudExtent=p=>Math.ceil(cloudSize(p)*1.1)+4;
export function drawPixelTrainCloud(c,p,x,y){
 const size=cloudSize(p),variant=((Math.floor((p.seed||0)*17)%8)+8)%8,key=[p.kind,size,variant].join(':');let cloud=clouds.get(key);
 if(!cloud){const extent=trainCloudExtent(p),canvas=document.createElement('canvas');canvas.width=canvas.height=extent*2;const pen=canvas.getContext('2d'),shades=p.kind==='smoke'?['#42494c','#68706e','#858b80']:['#b7c4ba','#d1d9c9','#e0e4d6'];
  for(let i=0;i<5;i++){const a=i*2.4+variant*Math.PI/4,r=size*(.32+(i%2)*.1),cx=extent+Math.cos(a)*size*.25,cy=extent+Math.sin(a)*size*.2;pen.fillStyle=shades[i%3];for(let row=-r;row<=r;row+=2){const half=Math.sqrt(Math.max(0,r*r-row*row));pen.fillRect(Math.round((cx-half)/2)*2,Math.round((cy+row)/2)*2,Math.ceil(half)*2,2);}}
  cloud={canvas,extent,pixels:canvas.width*canvas.height};clouds.set(key,cloud);pixels+=cloud.pixels;while(pixels>2*1024*1024&&clouds.size>1){const old=clouds.keys().next().value;pixels-=clouds.get(old).pixels;clouds.delete(old);}
 }else{clouds.delete(key);clouds.set(key,cloud);}
 c.imageSmoothingEnabled=false;c.drawImage(cloud.canvas,x-cloud.extent,y-cloud.extent);
}
