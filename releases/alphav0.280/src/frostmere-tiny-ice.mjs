import {winterLakeBasinMetric} from './ice-world.mjs';
import {frostmereFrozenLakeDepthAt} from './frostmere-lake-layout.mjs';
// On the generated native grid only, remove about half of the disconnected
// one/two-cell freeze pockets. The connected-lake topology, authored shore
// and any component touching a chunk edge remain byte-for-byte intact.
export function thinTinyFrostmerePatches(terrain,cx,cy){
 const seen=new Uint8Array(2500),tiny=[];
 for(let i=0;i<2500;i++){
  if(seen[i]||terrain[i]!=='ice')continue;
  const q=[i];seen[i]=1;let protectedPatch=false;
  for(let j=0;j<q.length;j++){
   const k=q[j],x=k%50,y=Math.floor(k/50),px=x*32+16,py=y*32+16;
   if(x===0||y===0||x===49||y===49||winterLakeBasinMetric(px,py)<1||frostmereFrozenLakeDepthAt(cx*1600+px,cy*1600+py)>=0)protectedPatch=true;
   for(const n of [x>0?k-1:-1,x<49?k+1:-1,y>0?k-50:-1,y<49?k+50:-1])if(n>=0&&!seen[n]&&terrain[n]==='ice'){seen[n]=1;q.push(n);}
  }
  if(!protectedPatch&&q.length<=2){
   let h=Math.imul(cx*50+i%50+7919,73856093)^Math.imul(cy*50+Math.floor(i/50)+104729,19349663);h=Math.imul(h^(h>>>16),0x45d9f3b);tiny.push({q,h:h>>>0});
  }
 }
 tiny.sort((a,b)=>a.h-b.h);
 // The complete visible Frostmere audit includes protected region-edge,
 // authored and occluded cells: 57% of eligible raw pockets removes about
 // half of the visible isolated pockets without touching any larger basin.
 const out=terrain.slice();for(const {q} of tiny.slice(0,Math.floor(tiny.length*.57)))for(const i of q)out[i]='snow';
 return out;
}
