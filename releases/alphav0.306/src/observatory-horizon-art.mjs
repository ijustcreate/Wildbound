import {pixelPolygon} from './pixel-shapes.mjs';
import {clipLensRasterPolygon} from './observatory-raster-clip.mjs';

const conifer=[
  [0,1],[-.14,.91],[-.37,.8],[-.18,.82],[-.59,.65],[-.33,.68],[-.81,.46],[-.47,.5],
  [-1,.24],[-.66,.27],[-.27,.16],[-.1,.15],[-.12,-.1],[.15,-.1],[.12,.15],[.57,.2],
  [.93,.29],[.45,.46],[.72,.42],[.31,.65],[.53,.61],[.15,.84],[.28,.8],
];
const broadleaf=[
  [-.12,.07],[-.48,.16],[-.77,.19],[-.98,.32],[-1.1,.49],[-.96,.57],[-.96,.72],[-.8,.75],
  [-.7,.87],[-.45,.86],[-.33,.96],[-.06,.94],[.15,1],[.35,.9],[.61,.87],[.68,.74],
  [.93,.69],[.97,.57],[1.04,.46],[.88,.32],[.62,.27],[.45,.16],[.18,.16],[.14,-.12],[-.12,-.12],
];

function hash(n){
  let value=Math.imul(n^0x25c9,0x45d9f3b);
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  return ((value^(value>>>16))>>>0)/4294967296;
}

function rolling(az,count,seed){
  const cell=((az*count/360)%count+count)%count,i=Math.floor(cell),t=cell-i;
  return hash(seed+i)+(hash(seed+(i+1)%count)-hash(seed+i))*t*t*(3-2*t);
}

function siteSeed(sky){
  const lat=Math.round(Number(sky?.latitude??57.27)*20);
  const lon=Math.round(Number(sky?.longitude??-4.62)*20);
  return Math.imul(lat,619)+lon;
}

// Resolve the finale against the same near-bank trees the painter uses.
export function showerTreeTop(sky,bearing){
 const seed=siteSeed(sky);let nearest=null,gap=Infinity;
 for(let i=0;i<78;i++){
  const rowSeed=seed+3119+i*13;
  if(hash(rowSeed+6)<.20)continue;
  const az=(i+hash(rowSeed+3)*.91)*360/78,dist=Math.abs((az-bearing+540)%360-180);
  if(dist>=gap)continue;
  const height=2.6+hash(rowSeed+8)**1.5*6.25;
  const base=.10+rolling(az,31,seed+127)*1.38+rolling(az,79,seed+788)*.19-.32;
  nearest={az:az+(hash(rowSeed+4)-.5)*.49,alt:base+height};gap=dist;
 }
 return nearest;
}

const palette=(dark,daylight,day)=>'rgb('+dark.map((value,i)=>Math.round(value+(daylight[i]-value)*day)).join(',')+')';

// The foliage is a painted local foreground. Bearings and elevations stay
// fixed as the observer moves the scope, just like the underlying sky.
export function paintObservatoryHorizon(c,camera,m,r,day,sky){
  const highest=camera.project({az:camera.az,alt:12});
  if(!highest||highest.y>1.06)return;
  const seed=siteSeed(sky);
  const paint=(dark,light)=>palette(dark,light,day);
  const farBank=az=>.56+rolling(az,19,seed+85)*2.9+rolling(az,51,seed+966)*.47;
  const nearBank=az=>.10+rolling(az,31,seed+127)*1.38+rolling(az,79,seed+788)*.19;
  const foreBank=az=>-1.5-rolling(az,17,seed+63)*2.5-rolling(az,36,seed+496)*2.1;
  const meadow=az=>-7-rolling(az,12,seed+8)*8.3-rolling(az,25,seed+54)*3.7;
  const cutoff=Math.round(m+r*camera.horizon);
  if(cutoff<m*2){
    c.fillStyle=paint([11,19,30],[35,62,66]);
    const y=Math.max(0,cutoff);
    c.fillRect(0,y,m*2,m*2-y);
  }
  function trace(elevation,fill,rim){
    for(let x=Math.max(0,Math.floor(m-r));x<=m+r;x+=2){
      const screenX=(x+1-m)/r;
      const az=camera.bearingAtHorizon(screenX);
      let point=camera.project({az,alt:elevation(az)});
      if(!point)continue;
      const resolved=camera.unproject(screenX,point.y).az;
      point=camera.project({az:resolved,alt:elevation(resolved)});
      if(!point)continue;
      const top=Math.round(m+r*point.y);
      if(top>=m*2)continue;
      const y=Math.max(0,top);
      c.fillStyle=fill;
      c.fillRect(x,y,2,m*2-y);
      if(top>0&&rim&&rolling(resolved,137,seed+62)>.53){
        c.fillStyle=rim;
        c.fillRect(x,top,2,1);
      }
    }
  }
  function grove(layer,count,bank,fill,shade,tips){
    for(let i=0;i<count;i++){
      const rowSeed=seed+layer*3119+i*13;
      if(hash(rowSeed+6)<.20)continue;
      const az=(i+hash(rowSeed+3)*.91)*360/count;
      const pine=hash(rowSeed+7)>(Math.abs(sky?.latitude??57)>47?.32:.60);
      const base=bank(az)-.32;
      const height=(layer===1?2.6:1.7)+hash(rowSeed+8)**1.5*(layer===1?6.25:3.25);
      const width=height*(pine?.24:.49)*(.75+hash(rowSeed+9)*.42);
      const direction=hash(rowSeed+2)>.5?1:-1;
      const center=camera.project({az,alt:base});
      const top=camera.project({az,alt:base+height});
      if(!center||!top||top.y>1.07||Math.abs(center.x)>1.55)continue;
      const lean=(hash(rowSeed+4)-.5)*.49;
      const project=([u,v])=>{
        const p=camera.project({az:az+u*width*direction+lean*v,alt:base+v*height});
        return p&&{x:m+r*p.x,y:m+r*p.y};
      };
      const polygon=(points,tone)=>{
        const screen=points.map(project);
        if(screen.every(Boolean)){const visible=clipLensRasterPolygon(screen,m*2);if(visible.length>=3)pixelPolygon(c,visible,tone);}
      };
      polygon(pine?conifer:broadleaf,fill);
      if(r*(center.y-top.y)<6)continue;
      polygon(pine?[[0,.91],[-.41,.69],[-.16,.74],[-.66,.48],[-.32,.56],[-.88,.28],[-.38,.37],
        [.04,.22],[.12,.53]]:[[-.94,.51],[-.71,.7],[-.65,.8],[-.38,.79],[-.19,.88],[.29,.8],[.41,.65],
        [.22,.56],[.20,.43],[-.13,.36],[-.54,.4],[-.56,.35],[-.83,.4]],shade);
      if(day>.20)polygon(pine?[[0,.89],[-.21,.77],[-.10,.71],[-.42,.61],[-.12,.65]]:[
        [-.71,.73],[-.68,.79],[-.4,.81],[-.21,.90],[-.06,.83],[-.26,.73],[-.43,.72]],tips);
    }
  }
  trace(farBank,paint([23,34,55],[84,123,133]),paint([34,47,66],[133,161,157]));
  grove(0,107,farBank,paint([21,32,49],[52,95,97]),paint([27,41,58],[74,118,114]),paint([30,46,61],[104,141,122]));
  trace(nearBank,paint([14,24,38],[46,85,78]),paint([28,40,54],[76,115,104]));
  grove(1,78,nearBank,paint([13,22,37],[35,73,69]),paint([23,35,49],[55,96,79]),paint([30,43,55],[95,128,94]));
  trace(foreBank,paint([10,19,31],[31,65,64]),paint([19,31,43],[52,89,81]));
  trace(meadow,paint([9,17,28],[25,53,58]),null);
}
