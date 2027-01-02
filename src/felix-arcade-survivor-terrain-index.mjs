// Uniform local bins make terrain and collision work proportional to the
// camera and actor neighborhoods, not the much larger map area.
const CELL=96;
export function huntTerrainIndex(entries){
 const bins=new Map();for(const o of entries){const x=Math.floor(o.x/CELL),y=Math.floor(o.y/CELL),k=x+':'+y;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}
 return Object.freeze({query(x0,y0,x1,y1){
  const out=[];for(let y=Math.floor(y0/CELL);y<=Math.floor(y1/CELL);y++)for(let x=Math.floor(x0/CELL);x<=Math.floor(x1/CELL);x++){
   const bucket=bins.get(x+':'+y);if(bucket)for(const v of bucket)if(v.x>=x0&&v.x<=x1&&v.y>=y0&&v.y<=y1)out.push(v);
  }return out;
 }});
}
