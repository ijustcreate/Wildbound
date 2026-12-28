import {CASTLE_SCALE} from './hogwarts-castle-plans.mjs';
import {drawCastleStack} from './wild-castle-stack.mjs';

// Castle rooms are composed in blueprint units. Keep the placement in those
// units while projecting the fixture's material edges at the actor pixel grid.
export function drawHogwartsNativeStack(c,x,y,layers,options){
  c.save();
  c.translate(x,y);
  c.scale(1/CASTLE_SCALE,1/CASTLE_SCALE);
  drawCastleStack(c,0,0,layers,options);
  c.restore();
}

export function createHogwartsFineSlices(){
  const layers=[];
  const unit=1/CASTLE_SCALE;
  const snap=value=>Math.round(value*CASTLE_SCALE);
  function ink(z,x,y,width,depth,color,thickness=1){
    if(width<=0||depth<=0||thickness<=0)return;
    const left=snap(x),top=snap(y),bottom=snap(z);
    const w=Math.max(1,snap(x+width)-left),h=Math.max(1,snap(y+depth)-top);
    for(let layer=bottom;layer<snap(z+thickness);layer++)(layers[layer]??=[]).push([left,top,w,h,color]);
  }
  function disc(z,x,y,rx,ry,colors,thickness=1){
    if(rx<=0||ry<=0)return;
    const y1=snap(y-ry),y2=snap(y+ry);
    for(let row=y1;row<y2;row++){
      const v=((row+.5)*unit-y)/ry;
      if(Math.abs(v)>=1)continue;
      const span=rx*Math.sqrt(1-v*v),edge=row*unit;
      if(span<unit*.5)continue;
      const lit=v<-.28?colors[3]:v>.43?colors[0]:colors[2];
      ink(z,x-span,edge,span*2,unit,lit,thickness);
      if(span>unit*2){
        ink(z,x-span,edge,unit,unit,colors[1],thickness);
        if(v>.18)ink(z,x+span-unit,edge,unit,unit,colors[0],thickness);
      }
    }
  }
  function ring(z,x,y,rx,ry,colors,phase=0){
    if(rx<=0||ry<=0)return;
    const count=Math.max(16,Math.ceil(Math.PI*2*rx/unit));
    for(let i=0;i<count;i++){
      const angle=i/count*Math.PI*2+phase,sine=Math.sin(angle),cosine=Math.cos(angle);
      const px=x+rx*cosine,py=y+ry*sine;
      ink(z,px,py,unit,unit,colors[sine>.45?1:sine<-.24?3:2],unit);
    }
  }
  return {ink,disc,ring,layers,unit};
}

export const finishHogwartsSlices=layers=>Array.from(layers,layer=>layer||[]);
