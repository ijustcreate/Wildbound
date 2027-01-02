import {pixelPolygon} from './pixel-shapes.mjs';
import {pixelLightQuality} from './pixel-light-quality.mjs';
import {paintPixelEmission} from './pixel-water-atmosphere.mjs';
import {realmHash} from './realm-layout.mjs';

const minerals={
  cave_crystal:{color:'98,218,224',radius:114,strength:.34},
  amber_crystal:{color:'248,181,106',radius:99,strength:.29},
  cave_mushroom:{color:'119,191,168',radius:47,strength:.16},
 hollowdeep_crystal_arch:{color:'98,218,224',radius:82,strength:.23},
 hollowdeep_split_geode:{color:'132,185,225',radius:62,strength:.19},
 hollowdeep_glowcap_nest:{color:'119,191,168',radius:44,strength:.14},
};
const tileSize=32,terrainCache=new WeakMap();
const stone=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);

function portalSill(c,{x,y}){
  c.save();c.translate(x,y);
  stone(c,[[-52,5],[-43,-8],[-24,-17],[22,-16],[43,-9],[53,4],[43,17],[18,23],[-32,20]],'#18262d');
  stone(c,[[-48,1],[-39,-9],[-20,-15],[23,-13],[40,-7],[49,2],[38,14],[15,18],[-30,16]],'#435e61');
  stone(c,[[-45,2],[-36,-6],[-20,-11],[20,-11],[37,-5],[42,1],[29,10],[12,13],[-28,11]],'#2b4349');
  stone(c,[[-48,3],[-33,0],[-22,7],[-26,16],[-39,15]],'#536b68');
  stone(c,[[26,7],[38,2],[48,3],[38,14],[23,17]],'#4e6664');
  stone(c,[[-23,12],[-13,10],[-5,12],[-6,17],[-18,18]],'#536b68');
  c.fillStyle='#8cb1a293';
  for(const [px,py,w] of [[-45,2,7],[-35,-7,6],[-20,-13,9],[25,-10,6],[36,-3,5],[24,13,7],[-20,13,4]])c.fillRect(px,py,w,1);
  c.restore();
}

export function drawCavernLight(c,{bounds,props,portal,time,tileAt,owner}){
  const {left,top,right,bottom}=bounds;
  let regions=owner&&terrainCache.get(owner);if(!regions){regions=new Map();if(owner)terrainCache.set(owner,regions);}
  const at=(x,y)=>{
    const tx=Math.floor(x/tileSize),ty=Math.floor(y/tileSize),id=`${tx},${ty}`;
    if(!regions.has(id)){if(regions.size>=8192)regions.delete(regions.keys().next().value);regions.set(id,tileAt(tx*tileSize+16,ty*tileSize+16));}
    return regions.get(id);
  };
  const inView=(x,y,margin)=>x>=left-margin&&x<=right+margin&&y>=top-margin&&y<=bottom+margin;
  const open=(x,y)=>['cave_floor','water','shallow'].includes(at(x,y));
  const sources=[];
  for(const prop of props){
    const mineral=minerals[prop.kind];
    const y=prop.rootY??prop.y;
    if(!mineral||prop.depleted||!inView(prop.x,y,mineral.radius))continue;
    const flicker=.93+.07*Math.sin(time*1.35+prop.x*.085);
    sources.push({...mineral,x:prop.x,y,strength:mineral.strength*flicker});
  }
  if(inView(portal.x,portal.y,145))sources.push({...portal,color:'88,204,228',radius:148,strength:.36});

  c.save();
  c.fillStyle='#10172b26';c.fillRect(left,top,right-left,bottom-top);
  if(inView(portal.x,portal.y,65)&&open(portal.x,portal.y))portalSill(c,portal);
  const quality=pixelLightQuality();
  // Existing local terrain-clipped mineral lights are the only emitters.
  // Strict per-view budget, stable by intensity/size and original order.
  const bright=quality.atmosphere?new Set(sources.slice().sort((a,b)=>b.strength*b.radius-a.strength*a.radius).slice(0,quality.lightBudget)):null;
  for(const source of sources){
    const {x,y,radius,color,strength}=source;
    c.save();c.beginPath();
    for(let row=Math.floor((y-radius*.66)/tileSize)*tileSize;row<y+radius*.66;row+=tileSize){
      for(let col=Math.floor((x-radius)/tileSize)*tileSize;col<x+radius;col+=tileSize){
        const dx=col+16-x,dy=row+16-y;
        if(open(col+16,row+16)&&open(x+dx*.56,y+dy*.56))c.rect(col,row,tileSize,tileSize);
      }
    }
    c.clip();c.translate(x,y);c.scale(1,.66);
    const light=c.createRadialGradient(0,0,4,0,0,radius);
    light.addColorStop(0,`rgba(${color},${strength})`);
    light.addColorStop(.44,`rgba(${color},${strength*.42})`);
    light.addColorStop(1,`rgba(${color},0)`);
    c.globalCompositeOperation='screen';c.fillStyle=light;
    c.fillRect(-radius,-radius,radius*2,radius*2);
    if(bright?.has(source))paintPixelEmission(c,{radius,color,strength},{quality});
    c.restore();
  }
  // A few bright water pixels make the underground pools read as water at gameplay scale.
  for(let row=Math.floor(top/tileSize)*tileSize;row<bottom;row+=tileSize){
    for(let col=Math.floor(left/tileSize)*tileSize;col<right;col+=tileSize){
      const tile=at(col+16,row+16);
      if(tile!=='water'&&tile!=='shallow')continue;
      const n=realmHash(col,row),pulse=.5+.5*Math.sin(time*1.5+n*41);
      if(n>.61)continue;
      c.fillStyle=tile==='shallow'?`rgba(151,211,209,${.09+pulse*.17})`:`rgba(122,183,201,${.048+pulse*.13})`;
      const dx=Math.floor(n*17),dy=Math.floor(realmHash(row+81,col)*22);
      c.fillRect(col+5+dx,row+4+dy,Math.round(3+n*10),1);
      if(n<.23)c.fillRect(col+8+dx,row+6+dy,2,1);
    }
  }
  c.restore();
}
