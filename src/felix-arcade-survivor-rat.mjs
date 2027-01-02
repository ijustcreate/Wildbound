// Original eight-facing rat built for Midnight Hunt's small native pixel grid.
// The motion frames are precompiled into same-color scanline runs once so
// drawing a flock never needs dynamic geometry or an extra atlas texture.
const TAU=Math.PI*2,px=Math.round;
const P={edge:'#392d29',shadow:'#59413a',fur:'#85684f',light:'#b29470',back:'#9c7d5e',face:'#bc9776',belly:'#c4b0a0',tail:'#a66f69',tailLight:'#d99b8c',ear:'#ad786c',earLight:'#dfae97',eye:'#281b20',nose:'#573332',flash:'#f1d0ab'};
const caches=new Map();
function ratFrame(dir,action,frame,flash){
 const key=[dir,action,frame,flash].join(':');if(caches.has(key))return caches.get(key);
 const a=dir*TAU/8,fx=-Math.sin(a),fy=Math.cos(a),sx=-fy,sy=fx;
 const m=Math.hypot(fx,fy*.69),ux=fx/m,uy=fy*.69/m,nx=-uy,ny=ux;
 const pixels=new Map(),dead=action==='death',moving=action==='walk'||action==='attack',step=moving?[0,1,0,-1][frame]:0;
 const flatten=dead?frame/3:0,bob=moving?(frame%2===1?0.5:0):0;
 const pose=(f,r,z)=>[fx*f+sx*r,fy*f*.69+sy*r*.69-z+bob];
 const put=(x,y,k)=>{x=px(x);y=px(y);pixels.set(x+','+y,{x,y,k:flash&&['fur','back','light','face','belly'].includes(k)?'flash':k})};
 const line=(p,q,k)=>{const dx=q[0]-p[0],dy=q[1]-p[1],count=Math.max(1,Math.ceil(Math.hypot(dx,dy)*1.5));for(let i=0;i<=count;i++)put(p[0]+dx*i/count,p[1]+dy*i/count,k)};
 const oval=(f,r,z,l,w,k)=>{
   const [x,y]=pose(f,r,z);l*=m;for(let yy=Math.floor(y-l-w);yy<=Math.ceil(y+l+w);yy++)for(let xx=Math.floor(x-l-w);xx<=Math.ceil(x+l+w);xx++){
    const dx=xx-x,dy=yy-y;if(((dx*ux+dy*uy)/l)**2+((dx*nx+dy*ny)/w)**2<=1)put(xx,yy,k);
   }
 };
 const tail=[pose(-5,0,1),pose(-7,step*.45,.9),pose(-9,1.1+step*.7,.4),pose(-11,2+step*.75,.25),pose(-12,1.7+step*.8,0)];
 for(let i=0;i<tail.length-1;i++)line(tail[i],tail[i+1],i===0?'shadow':'tail');put(tail[3][0],tail[3][1],'tailLight');
 // Four alternating tiny paws at ground level, far ones below the body.
 for(const s of [-1,1])for(const end of [-1,1]){const stride=dead?0:step*s*end*1.2;const p=pose(end*2.8+stride,s*2.4,.2);put(...p,'edge');put(p[0]+fx,p[1]+fy*.69,'face');}
 const stretch=moving?Math.abs(step)*.5:0,bodyZ=3.0-flatten*1.5;
 oval(-1.7,0,bodyZ,5.8+stretch,3.4-flatten*.45,'edge');
 oval(-1.8,0,bodyZ+.18,4.9+stretch,2.8-flatten*.4,'shadow');
 oval(-2.1,-.15,bodyZ+.65,4.4+stretch,2.3-flatten*.3,'fur');
 oval(-2.7,-.55,bodyZ+1.25,2.9,1.4,'back');
 oval(-2.5,-.65,bodyZ+2.0,1.8,.7,'light');
 // Pointed muzzle reads differently from a round mouse or a squirrel.
 const headF=3.7+step*.35,z=3.15-flatten*1.5;
 oval(headF,0,z,3.25,2.4,'edge');oval(headF,0,z+.1,2.65,1.9,'face');
 oval(headF+.25,0,z+.7,1.9,1.25,'fur');
 const tip=pose(headF+3.1,0,z-.5);put(...tip,'nose');const snout=pose(headF+2,0,z-.25);put(...snout,'face');
 // Round pink ears arranged in depth: rear-facing rat still shows both ears.
 const earZ=5.9-flatten*1.6;
 const earSides=fy<-.5?[1,-1]:fy>.5?[-1,1]:sx>0?[1,-1]:[-1,1];
 for(const s of earSides){oval(headF-.7,s*2.05,earZ,1.55,1.55,'edge');oval(headF-.7,s*2.05,earZ+.05,1.04,1.12,'ear');const q=pose(headF-.8,s*1.9,earZ+.7);put(...q,'earLight');}
 if(fy>-.6){const eyes=fy>.5?[-1,1]:[sx>0?1:-1];for(const s of eyes){const e=pose(headF+.8,s*1.18,z+.45);put(...e,'eye');const w=pose(headF+2.1,s*1.7,z-.35);put(...w,'belly');}}
 if(dead&&frame>1){let q=pose(headF+1.3,0,z);put(...q,'shadow');}
 const rows=new Map();for(const q of pixels.values()){const list=rows.get(q.y)||[];list.push(q);rows.set(q.y,list);}
 const runs=[];for(const [y,list] of rows){list.sort((a,b)=>a.x-b.x);for(const q of list){const prev=runs.at(-1);if(prev&&prev.y===y&&prev.k===q.k&&prev.x+prev.w===q.x)prev.w++;else runs.push({x:q.x,y,w:1,k:q.k});}}
 caches.set(key,runs);return runs;
}
export function drawHuntRat(c,{x=0,y=0,dir=0,action='idle',frame=0,scale=1,flash=false}={}){
 if(!c||![x,y,dir,frame,scale].every(Number.isFinite)||scale<=0)return false;
 const f=((Math.floor(frame)%4)+4)%4,d=((px(dir)%8)+8)%8,pose=ratFrame(d,action,f,!!flash),alpha=c.globalAlpha;
 if(action==='death')c.globalAlpha=(Number.isFinite(alpha)?alpha:1)*(1-f*.16);
 const left=px(x),top=px(y);for(const r of pose){c.fillStyle=P[r.k];c.fillRect(left+px(r.x*scale),top+px(r.y*scale),Math.max(1,px((r.x+r.w)*scale)-px(r.x*scale)),Math.max(1,px(scale)));}
 if(action==='death')c.globalAlpha=alpha;
 return true;
}
// Fast but catchable skitter: a shallow weave on open ground that settles
// to a direct charge near the player, not a random heading teleport.
export function huntRatSteering(angle,beat,distance){
 const turn=.33*Math.sin(beat*5.9)*Math.min(1,Math.max(0,(distance-16)/40)),a=angle+turn;
 const surge=.90+.19*Math.sin(beat*8.2);return {x:Math.cos(a),y:Math.sin(a),surge};
}
