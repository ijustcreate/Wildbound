import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {projectPoint} from './actor-projection.mjs';

const ink='#263527',stem='#52774a',stalkLight='#90a652';
const jawInk='#472532',warm='#a94d58',bright='#e28072',crevice='#3b2230',enamel='#f2d496';

export function drawVineRoot(c,point){
 const x=Math.round(point.x),y=Math.round(point.y);
 pixelPolygon(c,[{x:x-13,y:y+1},{x:x-8,y:y-3},{x:x+8,y:y-3},{x:x+14,y:y+1},
  {x:x+9,y:y+4},{x:x-8,y:y+5}], '#1a352561');
 // A small basal rosette uses the stem's existing leaf palette. Four
 // staggered tapered leaves sit over the root shadow, below the head.
 // The attachment stays at the planted pelvis (no rig/collision change).
 drawVineLeaf(c,{x:x-1,y:y-2},{x:x-11,y:y-5});
 drawVineLeaf(c,{x:x+1,y:y-2},{x:x+13,y:y-4});
 drawVineLeaf(c,{x:x-1,y:y+1},{x:x-16,y:y+2});
 drawVineLeaf(c,{x:x+1,y:y+1},{x:x+14,y:y+4});
 c.fillStyle='#47633c';c.fillRect(x-3,y-1,6,3);
 c.fillStyle='#769250';c.fillRect(x-2,y-2,4,2);
}

export function drawVineStem(c,from,to,width){
 pixelLine(c,from,to,ink,width+2);
 pixelLine(c,from,to,stem,width);
 pixelLine(c,{x:from.x-1,y:from.y},{x:to.x-1,y:to.y},stalkLight,1);
}

export function drawVineLeaf(c,root,tip){
 const dx=tip.x-root.x,dy=tip.y-root.y;
 const points=coordinates=>coordinates.map(([forward,vertical])=>({
  x:Math.round(root.x+dx*forward),y:Math.round(root.y+dy*forward+vertical),
 }));
 pixelPolygon(c,points([[0,0],[.28,-4],[.70,-6],[1.06,-1],[.8,3],[.4,5]]),ink);
 pixelPolygon(c,points([[.12,0],[.42,-4],[.72,-4],[.97,-1],[.69,2],[.42,3]]),stem);
 pixelPolygon(c,points([[.26,0],[.59,-3],[.90,-2],[.66,0]]),stalkLight);
}

export function drawVineJaws(c,p,d,shape,face,pose){
 // Local hinge and curved lips in actual 3-D, not screen-horizontal rows.
 // The bite pose's top/bottom joint separation controls gape continuously.
 const h=pose.head,P=v=>projectPoint(v,d),add=(x,y,z)=>[h[0]+x,h[1]+y,h[2]+z];
 const w=(shape.headRadius||10)*.94,gap=Math.max(.8,Math.min(19,(pose.jawTop[2]-pose.jawBottom[2]-10)*1.14+3.0));
 const curve=u=>3.8*(1-u*u),opening=u=>gap*.55*(1-.85*u*u);
 const top=u=>add(u*w,7.4-2.4*u*u,curve(u)+opening(u)+.2),bot=u=>add(u*w,7.4-2.4*u*u,curve(u)-opening(u)-.2);
 const nodes=Array.from({length:9},(_,i)=>-1+i*.25);
 const poly=(v,col)=>pixelPolygon(c,v.map(P),col);
 const join=(v,col,width=1)=>{for(let i=1;i<v.length;i++)pixelLine(c,P(v[i-1]),P(v[i]),col,width);};
 const front=d<=2||d>=6,cavityTop=nodes.map(top),cavityBot=nodes.map(bot);
 // Dark hinged throat and rear rounded calyx attach to the stem even when
 // the jaws are wide open. No extra polygons hover behind it.
 pixelVolume(c,add(0,-3,0),w*.78,6.2,w*.71,d,{outline:jawInk,shade:'#613742',body:warm,light:face});
 if(!front){pixelVolume(c,add(0,-1,gap*.13),w*.80,6.3,6.2,d,{outline:jawInk,shade:'#613742',body:warm,light:bright});join([add(-w*.65,-5,1),add(0,-6,-2),add(w*.65,-5,1)],'#77444a',1);return;}
 const upperRim=nodes.map(u=>add(u*w*.97,6.2-2.4*u*u,curve(u)+opening(u)+3.3+1.4*(1-u*u)));
 const lowerRim=nodes.map(u=>add(u*w*.97,6.2-2.4*u*u,curve(u)-opening(u)-3.3-1.4*(1-u*u)));
 // Full cheek volumes connect the lips to the hinged calyx in profile.
 pixelVolume(c,add(0,1.4,2.5+gap*.36),w*.82,5.6,4.1,d,{outline:jawInk,shade:'#743b46',body:warm,light:bright});
 pixelVolume(c,add(0,1.4,-1.4-gap*.38),w*.82,5.6,3.6,d,{outline:jawInk,shade:'#743b46',body:warm,light:face});
 // Rounded flesh pockets, then interior, lips and teeth seated in arcs.
 poly([...cavityTop,...cavityBot.slice().reverse()],crevice);
 poly([...upperRim,...cavityTop.slice().reverse()],jawInk);
 poly([...lowerRim,...cavityBot.slice().reverse()],jawInk);
 poly([...upperRim.map(v=>[v[0],v[1]-.15,v[2]-.6]),...cavityTop.map(v=>[v[0],v[1],v[2]+.7]).reverse()],warm);
 poly([...lowerRim.map(v=>[v[0],v[1],v[2]+.6]),...cavityBot.map(v=>[v[0],v[1],v[2]-.75]).reverse()],warm);
 join(upperRim,bright,1);join(lowerRim,face,1);join(cavityTop,jawInk,2);join(cavityBot,jawInk,2);
 // Five tapered individual enamel points follow both local curved lips.
 // The far corners vanish in exact profile rather than drawing through
 // the backside; the lower and upper points interlock on closure.
 const side=d===2?-1:d===6?1:0;
 for(const u of [-.76,-.39,0,.39,.76]){
  if(side&&u*side<-.15)continue;
  const t=top(u),b=bot(u),length=Math.min(3.2,.55+gap*.30)*(1-Math.abs(u)*.35);
  const tooth=(v,s)=>poly([[v[0]-.9,v[1]+.1,v[2]],[v[0]+.9,v[1]+.1,v[2]],[v[0]+.08,v[1]+.5,v[2]+s*length]],enamel);
  tooth(t,-1);tooth(b,1);
 }
 join(cavityTop,bright,1);join(cavityBot,face,1);
}
