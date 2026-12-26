// Ten deterministic adjacency-constrained map collapses, precomputed once.
// Start with a connected randomized spanning tree of 10x6 cells; each cell
// collapses to a 4-edge mask respecting required links and its neighbors.
const W=10,H=6,DX=[0,1,0,-1],DY=[-1,0,1,0],CELL=112;
function rng(seed){let s=seed>>>0;return()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
function build(seed){
 const r=rng(seed), masks=new Uint8Array(W*H), seen=new Set([Math.floor(H/2)*W+Math.floor(W/2)]), frontier=[];
 function edges(i){const x=i%W,y=Math.floor(i/W);for(let d=0;d<4;d++){let xx=x+DX[d],yy=y+DY[d];if(xx>=0&&xx<W&&yy>=0&&yy<H){let k=yy*W+xx;if(!seen.has(k))frontier.push([i,k,d]);}}}
 edges([...seen][0]);
 while(frontier.length){const n=Math.floor(r()*frontier.length),[a,b,d]=frontier.splice(n,1)[0];if(seen.has(b))continue;seen.add(b);masks[a]|=1<<d;masks[b]|=1<<((d+2)%4);edges(b);}
 // Collapse optional edge states (loop / blank); propagated symmetrically.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=y*W+x;for(const d of [1,2]){const xx=x+DX[d],yy=y+DY[d];if(xx>=W||yy>=H)continue;const b=yy*W+xx;if(r()<.06){masks[a]|=1<<d;masks[b]|=1<<((d+2)%4);}}}
 const ruins=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(r()<.28&&Math.abs(x-5)+Math.abs(y-3)>1){const side=r()<.5?-1:1;ruins.push({x:x*CELL+56+side*33,y:y*CELL+56+(r()<.5?-31:31),variant:Math.floor(r()*3)});}}
 return Object.freeze({id:seed,masks:Object.freeze(Array.from(masks)),ruins:Object.freeze(ruins.map(Object.freeze))});
}
export const SURVIVOR_LAYOUTS=Object.freeze(Array.from({length:10},(_,i)=>build(27031+i*7919)));
export function survivorLayout(seed){return SURVIVOR_LAYOUTS[(Number(seed)>>>0)%SURVIVOR_LAYOUTS.length]}
export function survivorPathAt(layout,x,y){
 const i=Math.min(W-1,Math.max(0,Math.floor(x/CELL))),j=Math.min(H-1,Math.max(0,Math.floor(y/CELL)));
 const dx=x-(i*CELL+56),dy=y-(j*CELL+56),m=layout.masks[j*W+i];
 if(Math.abs(dx)<=7&&Math.abs(dy)<=7)return true;
 const curveX=Math.sin(Math.PI*Math.abs(dy)/56)*((i+j+(dy<0?1:0))%2?9:-9);
 const curveY=Math.sin(Math.PI*Math.abs(dx)/56)*((i+j+(dx<0?1:0))%2?11:-11);
 return Math.abs(dx-curveX)<=5&&((dy<0&&m&1)||(dy>0&&m&4))||Math.abs(dy-curveY)<=5&&((dx>0&&m&2)||(dx<0&&m&8));
}
