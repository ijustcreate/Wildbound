import {ellipse, projectPoint} from './player-motion.mjs';
import {paintLayers} from './render-order.mjs';
import {pixelLine, pixelPolygon} from './pixel-shapes.mjs';

// A folded blade in local coordinates, lit along the upper-left edge.
function blade(c, base, angle, length, width, [ink, dark, mid, light, tip]) {
  const x = Math.cos(angle), y = Math.sin(angle);
  const point = (u,v) => ({
    x:base.x + x*u*length - y*v*width,
    y:base.y + y*u*length + x*v*width,
  });
  const fill = (color, ...points) => pixelPolygon(c, points.map(([u,v])=>point(u,v)), color);
  const side = x > y ? -1 : 1;
  fill(ink, [0,0],[.35,-.86],[.65,-1],[.82,-.65],[1,0],[.78,.82],[.5,1],[.2,.56]);
  fill(dark, [.1,0],[.38,-.68],[.64,-.8],[.9,0],[.74,.6],[.49,.8]);
  fill(mid, [.18,0],[.46,.63*side],[.67,.7*side],[.94,0],[.57,-.32*side]);
  fill(light, [.37,.3*side],[.61,.64*side],[.82,.24*side],[.62,.27*side]);
  fill(tip, [.64,0],[.81,.27*side],[.95,0],[.79,-.15*side]);
}

export function drawPurpleBloom(c, model, pose, d) {
  const p = Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)]));
  const pod = model.type === 'poison_pod', pal = model.palette;
  const layers = [];
  function add(id, bones, depth, fn) {
    if (model.visibility?.[bones[0]]?.[d] !== false) layers.push({id,bones,depth,fn});
  }
  const foliage = [pal.outline,pal.shade,pal.body,pal.light,'#d5e77b'];
  const ink = '#291832', shadow = '#552053';
  const petal = pod ? [ink,'#48205f',pal.face,'#cb83ea','#ffd0ef']
                    : [ink,shadow,'#ad398a','#ee76bc','#ffcdcf'];
  add('Root',['pelvis'],-100,()=>{
    ellipse(c,p.pelvis.x,p.pelvis.y+1,14,3,pal.shade);
    for (const sign of [-1,1]) blade(c,p.pelvis,sign===1 ? .22 : Math.PI-.22,13,3.5,foliage);
  });
  for (const [a,b] of [['pelvis','stem1'],['stem1','stem2'],['stem2','neck'],['neck','head']]) {
    add('Stem '+b,[b,a],-80,()=>{
      const w = Math.max(4,model.shape.limbWidth-1);
      pixelLine(c,p[a],p[b],pal.outline,w+2);
      pixelLine(c,p[a],p[b],pal.body,w);
      pixelLine(c,{x:p[a].x-1,y:p[a].y},{x:p[b].x-1,y:p[b].y},pal.light);
    });
  }
  for (const leaf of ['leafL','leafR']) add('Stem '+leaf,[leaf,'stem1'],-60+p[leaf].depth,()=>{
    const dx=p[leaf].x-p.stem1.x;
    const sign=Math.abs(dx)<1 ? (leaf==='leafL'?-1:1) : Math.sign(dx);
    blade(c,p.stem1,Math.atan2(p[leaf].y-p.stem1.y-9,sign*(8+Math.abs(dx)*.8)),14+Math.abs(dx)*.45,5,foliage);
  });

  const h=p.head, side=-Math.sin(d*Math.PI/4), back=d>=3 && d<=5;
  const scale=Math.max(.24,Math.min(1,pose.head[2]/31))*model.shape.headRadius/(pod?10:12);
  const gape=Math.max(0,Math.min(1,(pose.jawTop[2]-pose.jawBottom[2]-9)/18));
  const bulb=(x,y,rx,ry,color)=>ellipse(c,h.x+x*scale,h.y+y*scale,rx*scale,ry*scale,color);
  if (pod) for (const sac of ['sacL','sacR']) add(sac,[sac,'head'],p[sac].depth-h.depth,()=>{
    const q=p[sac];
    pixelLine(c,h,q,pal.shade,4);
    ellipse(c,q.x,q.y,6,8,ink);
    ellipse(c,q.x,q.y,5,7,shadow);
    ellipse(c,q.x,q.y+1,4,5,'#729537');
    ellipse(c,q.x-1,q.y,3,4,'#bce841');
    ellipse(c,q.x-2,q.y-2,1.5,2,'#f7ffae');
    blade(c,{x:q.x-5,y:q.y-2},-.54,11,3.6,petal);
  });
  add('Head',['head'],0,()=>{
    const count=pod?7:5;
    for(let i=0;i<count;i++){
      const angle=-Math.PI/2+i*2*Math.PI/count;
      const spread=1-.21*Math.abs(side*Math.cos(angle));
      blade(c,h,angle,scale*spread*(pod?15:18+4*gape),scale*(pod?5:7.8),petal);
    }
    bulb(0,0,9,8,ink);
    bulb(0,-1,8,6,petal[2]);
    bulb(-2,-3,5,3,petal[3]);
    if(back) for(const a of [-2.5,-1.55,-.65]) blade(c,{x:h.x,y:h.y+5*scale},a,12*scale,4*scale,foliage);
  });
  for(const [jaw,sign] of [['jawTop',-1],['jawBottom',1]]) add(jaw,[jaw,'head'],20+sign,()=>{
    if(back)return;
    const x=side*5, y=sign*(4+3*gape), w=7-2*Math.abs(side);
    bulb(x,y,w+1,3,ink);
    bulb(x,y,w,2,pod?'#cb83ea':'#ff819c');
    bulb(x,y*.5,w,Math.abs(y)*.5+1,'#240f29');
    for(const offset of (sign<0?[-.6,0,.6]:[-.32,.32])){
      const tx=h.x+(x+w*offset)*scale, ty=h.y+y*scale;
      pixelPolygon(c,[{x:tx-1.5*scale,y:ty},{x:tx+1.5*scale,y:ty},{x:tx,y:ty-sign*3*scale}], '#fff3bd');
    }
    if(sign===1 && gape>.35) bulb(x,0,2,1.5,pod?'#c2fd43':pal.detail);
  });
  paintLayers(layers,model,d,c,p);
  return p;
}
