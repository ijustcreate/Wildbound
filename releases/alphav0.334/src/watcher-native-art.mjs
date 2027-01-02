import {projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const norm=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);};
const mul=(v,s)=>v.map(x=>x*s);
export function watcherGeometry(pose,model,d){
 const b=pose.body,P=v=>projectPoint(v,d),bp=P(b);
 // Three genuine sensor stalks: lateral roots & a dorsal rear root.
 // Preserve all old editor joints for compatibility; fourth is not painted.
 const sockets=[{i:0,root:[5,0,5],bend:[8,0,10],tip:[11,1,13]},{i:2,root:[-5,0,5],bend:[-8,0,10],tip:[-11,1,13]},{i:3,root:[0,-4,6],bend:[0,-7,12],tip:[0,-9,17]}];
 const change=n=>pose[n]?.map((v,i)=>v-model.joints[n].position[i]-(b[i]-model.joints.body.position[i]))||[0,0,0];
 const delta=change('eye'),eyeLocal=norm([clamp(delta[0]*.12,-.8,.8),7.5+clamp(delta[1]*.25,-1,1),1.2+clamp(delta[2]*.25,-.8,1.5)]);
 const eye=add(b,...mul(eyeLocal,7.2));
 const stems=sockets.map(o=>{const root=add(b,...o.root),dv=change('stalk'+o.i),tv=change('stalk'+o.i+'Tip'),bend=add(b,...o.bend.map((v,i)=>v+dv[i]*.35+tv[i]*.25)),tip=add(b,...o.tip.map((v,i)=>v+tv[i]*.68));return {root,bend,tip,screen:[P(root),P(bend),P(tip)],near:P(root).depth>bp.depth};});
 return{b,bp,eye,ep:P(eye),stems,frontness:Math.cos(d*Math.PI/4)};
}
export function drawWatcherNative(c,pose,model,d,action){
 const g=watcherGeometry(pose,model,d),pal=model.palette,drawStem=o=>{const [a,b,t]=o.screen;pixelLine(c,a,b,pal.outline,4);pixelLine(c,b,t,pal.outline,3.5);pixelLine(c,a,b,pal.shade,2.5);pixelLine(c,b,t,pal.body,2);pixelLine(c,{x:a.x-.7,y:a.y-.7},{x:b.x-.7,y:b.y-.7},pal.light,1);pixelVolume(c,o.tip,2.7,2.4,2.4,d,pal);const view=Math.cos(d*Math.PI/4);if(view>-.15){c.fillStyle=pal.outline;c.fillRect(Math.round(t.x)-1,Math.round(t.y)-1,3,2);c.fillStyle=pal.accent;c.fillRect(Math.round(t.x),Math.round(t.y)-1,1,1);}};
 for(const o of g.stems)if(!o.near)drawStem(o);
 // Body is a low-poly native volume, not a separate flat eye sprite.
 pixelVolume(c,g.b,8.7,8.7,8.4,d,pal);
 const p=g.bp;
 if(g.frontness>-.05){const scale=g.frontness>.05?clamp(.48+.52*g.frontness,.48,1):.28,e=g.ep,w=5.0*scale,h=4.2;
  const shape=(q,rx,ry,col)=>pixelPolygon(c,Array.from({length:10},(_,i)=>({x:q.x+rx*Math.cos(i*Math.PI/5),y:q.y+ry*Math.sin(i*Math.PI/5)})),col);
  shape(e,w+1,h+1,pal.outline);shape(e,w,h,pal.face);shape(e,Math.max(.7,w*.58),h*.84,pal.accent);shape(e,Math.max(.5,w*.26),h*.69,pal.outline);c.fillStyle=pal.eye;c.fillRect(Math.round(e.x)-1,Math.round(e.y)-2,1,1);
  if(action==='gaze'){c.fillStyle=pal.accent;c.fillRect(Math.round(e.x)-1,Math.round(e.y)+2,2,2);c.fillStyle=pal.eye;c.fillRect(Math.round(e.x),Math.round(e.y),1,2);}
 }else{pixelLine(c,{x:p.x-3,y:p.y-3},{x:p.x+2,y:p.y-4},pal.light,1);pixelLine(c,{x:p.x-2,y:p.y+3},{x:p.x+3,y:p.y+2},pal.shade,1);}
 for(const o of g.stems)if(o.near)drawStem(o);
 return Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,projectPoint(v,d)]));
}
