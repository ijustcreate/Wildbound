import {drawPumpkin} from './pumpkin-art.mjs';
import {projectPoint} from './player-motion.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {paintLayers} from './render-order.mjs';

export function drawSquashlingPixels(c,model,pose,d,time=0){
 // The donor head joint is near the shoulder line, not the centre of
 // the fruit. Lift the fruit along the animated stalk, preserving its sway.
 // The entire carved shell is one rigid attached part, so facial marks
 // cannot slide onto a vine when the camera changes.
 const raisedHead=[pose.head[0],pose.head[1],pose.head[2]+6];
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(n==='head'?raisedHead:v,d)])),queue=[],pal=model.palette;
 const add=(id,bone,fn,depth=p[bone].depth)=>{if(model.visibility[bone]?.[d]!==false)queue.push({id,bone,bones:[bone],depth,fn});};
 const vine=(a,b,width=3)=>{pixelLine(c,p[a],p[b],pal.outline,width+1);pixelLine(c,p[a],p[b],pal.body,width);pixelLine(c,{x:p[a].x-1,y:p[a].y},{x:p[b].x-1,y:p[b].y},pal.light,1);};
 for(const side of ['L','R'])for(const [base,mid,end]of[['hip','knee','foot'],['root','rootMid','rootTip']])add('Pumpkin walking root '+base+' '+side,end+side,()=>{vine(base+side,mid+side,3);vine(mid+side,end+side,2);});
 add('Pumpkin twisted stalk','chest',()=>{vine('pelvis','chest',6);vine('chest','neck',5);vine('neck','head',4);});
 for(const side of['L','R']){
  add('Pumpkin vine arm '+side,'hand'+side,()=>{vine('shoulder'+side,'elbow'+side,3);vine('elbow'+side,'hand'+side,2);const hand=p['hand'+side];for(const sign of[-1,1])pixelLine(c,hand,{x:hand.x+sign*3,y:hand.y+3},pal.shade,1);});
  add('Pumpkin shoulder leaf '+side,'shoulder'+side,()=>{const a=p['shoulder'+side],b=p['elbow'+side],sign=side==='L'?-1:1;pixelPolygon(c,[a,{x:a.x+sign*8,y:a.y-4},{x:b.x+sign*4,y:b.y+1},b],pal.shade);pixelLine(c,a,b,pal.light,1);});
 }
 // A raised fruit always covers its own stalk and arm roots. The
 // donor wrists can swing above it, but must not occlude the face.
 const depth=Math.max(...queue.map(v=>v.depth),p.head.depth)+1;
 add('Pumpkin shell','head',()=>drawPumpkin(c,p.head.x,p.head.y,{direction:d,time,carved:true}),depth);
 // Use posed depth here: a prior studio layer list must not resurrect
 // the old head-under-body ordering in an oblique view.
 paintLayers(queue,model,d,c,p,true);return p;
}
