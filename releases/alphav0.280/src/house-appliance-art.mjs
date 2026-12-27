import {houseFurnitureProjection} from './furniture-art.mjs';
import {houseSinkGeometry,houseStoveBurners} from './house-furniture-model.mjs';
import {hasKettle,houseApplianceUsable} from './house-appliance-state.mjs';

function project({w,d,turn},x,y,z){
 const u=x-w/2,v=y-d/2;
 switch(turn){
  case 1:return [-v,u-z];
  case 2:return [-u,-v-z];
  case 3:return [v,-u-z];
  default:return [u,v-z];
 }
}

function drawStoveFlames(c,geometry,time,kettle){
 const burners=houseStoveBurners(geometry.w,geometry.d);
 for(const [i,burner] of burners.entries()){
  const [x,y]=project(geometry,burner.x,burner.y,burner.z).map(Math.round);
  const under=kettle&&i===0?3:0;
  const radius=Math.max(1,Math.floor(burner.radius*.8)),phase=Math.floor(time*18)+i*3;
  c.fillStyle='#4a839a';c.fillRect(x-radius,y+under-1,radius*2+1,2);
  c.fillStyle='#77bfd0';c.fillRect(x-radius+1,y+under,radius*2-1,1);
  if(under)continue;
  const side=Math.max(1,radius-1);
  for(const [j,dx] of [-side,0,side].entries()){
   const rise=2+(phase+j*2)%3+Number(dx===0);
   c.fillStyle='#f7ab64';c.fillRect(x+dx,y-rise,1,rise);
   c.fillStyle='#ffdb91';c.fillRect(x+dx,y-2,1,1);
  }
 }
}

function drawSink(c,geometry,time,flowing,level){
 const {basin,faucet}=houseSinkGeometry(geometry.w,geometry.d);
 const corners=[project(geometry,basin.x,basin.y,basin.z),
  project(geometry,basin.x+basin.w,basin.y+basin.d,basin.z)];
 const [[ax,ay],[bx,by]]=corners.map(corner=>corner.map(value=>Math.ceil(value-.5)));
 const left=Math.min(ax,bx)+1,top=Math.min(ay,by)+1;
 const width=Math.abs(ax-bx)-2,height=Math.abs(ay-by)-2;
 if(width<1||height<1)return;
 const nozzleX=faucet.x+faucet.w/2,nozzleY=faucet.spoutY+faucet.spoutDepth*.65;
 const [streamX,streamTop]=project(geometry,nozzleX,nozzleY,faucet.spoutZ).map(Math.round);
 const [,impactY]=project(geometry,nozzleX,nozzleY,basin.z).map(Math.round);
 const [drainX,drainY]=project(geometry,geometry.w/2,geometry.d*.56,basin.z).map(Math.round);
 c.save();
 c.beginPath();c.rect(left,top,width,height);c.clip();
 if(level>0){
  const wetWidth=Math.max(1,Math.round(width*level**.42));
  const wetHeight=Math.max(1,Math.round(height*level**.58));
  const wetX=Math.max(left,Math.min(left+width-wetWidth,drainX-Math.floor(wetWidth/2)));
  const wetY=Math.max(top,Math.min(top+height-wetHeight,drainY-Math.floor(wetHeight/2)));
  c.fillStyle='#4d8eaa';c.fillRect(wetX,wetY,wetWidth,wetHeight);
  if(wetWidth>3&&wetHeight>2){
   c.fillStyle='#70b8c3';c.fillRect(wetX+1,wetY+1,wetWidth-2,1);
   c.fillStyle='#a4d3cd';
   for(let i=0;i<3;i++){
    const y=wetY+Math.floor(wetHeight*(i+1)/4),span=Math.max(1,Math.floor(wetWidth*(.25+i*.09)));
    c.fillRect(wetX+Math.round((wetWidth-span)*(.5+.3*Math.sin(time*4+i*2))),y,span,1);
   }
  }
 }
 if(flowing){
  const ripple=2+Math.floor(time*10)%3;
  c.fillStyle='#a4d3cd';c.fillRect(streamX-ripple,impactY+1,ripple*2+1,1);
  c.fillStyle='#cbebe1';c.fillRect(streamX-1,impactY,3,1);
 }
 c.restore();
 if(flowing){
  c.fillStyle='#b6e9df';c.fillRect(streamX,streamTop,1,impactY-streamTop+1);
  c.fillStyle='#77c3d0';c.fillRect(streamX-1,streamTop+1+Math.floor(time*18)%3,1,3);
 }
}

export function drawHouseApplianceEffect(c,f,time){
 if(!houseApplianceUsable(f)||!(f.applianceOn||f.kind==='sink'&&f.waterLevel>0))return;
 const geometry=houseFurnitureProjection(f);
 c.save();
 c.translate(f.x+f.w/2,f.y+f.h/2);
 c.scale(geometry.scaleX,geometry.scaleY);
 if(f.kind==='stove'){
  drawStoveFlames(c,geometry,time,hasKettle(f));
  if(hasKettle(f)){
   const burner=houseStoveBurners(geometry.w,geometry.d)[0];
   const [x,y]=project(geometry,burner.x+9, burner.y, burner.z+9);
   for(let i=0;i<2;i++){
    const phase=(time*1.2+i*.5)%1;
    c.fillStyle=phase<.5?'#fff6dbad':'#fff6db65';
    c.fillRect(Math.round(x+Math.sin(phase*6)),Math.round(y-phase*7),1,2);
   }
  }
 }
 else drawSink(c,geometry,time,f.applianceOn,Math.max(0,Math.min(1,f.waterLevel||0)));
 c.restore();
}
