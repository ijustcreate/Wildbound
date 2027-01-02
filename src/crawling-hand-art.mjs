// Original small anatomical walking hand, four fingers plus opposed thumb.
// Local 3D pivots, fixed palm silhouette, and layered native pixel fills.
import {projectPoint} from './player-motion.mjs';
const ink='#382937',shadow='#825e66',skin='#bf9385',light='#e0b9a0',glint='#efcbb0',bone='#e6dbbd',boneShade='#928373',nail='#c7c0a5',cut='#653843';
const P=projectPoint;
function poly(c,q,col){if(q.length<3)return;c.fillStyle=col;const lo=Math.floor(Math.min(...q.map(a=>a.y))),hi=Math.ceil(Math.max(...q.map(a=>a.y)));for(let y=lo;y<hi;y++){const xs=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];if(a.y<=y+.5&&b.y>y+.5||b.y<=y+.5&&a.y>y+.5)xs.push(a.x+(b.x-a.x)*(y+.5-a.y)/(b.y-a.y));}xs.sort((a,b)=>a-b);for(let j=0;j+1<xs.length;j+=2){const l=Math.ceil(xs[j]-.5),r=Math.ceil(xs[j+1]-.5);if(r>l)c.fillRect(l,y,r-l,1);}}}
function disk(c,a,r,col){poly(c,Array.from({length:10},(_,i)=>({x:a.x+r*Math.cos(i*Math.PI/5),y:a.y+r*Math.sin(i*Math.PI/5)})),col);}
function link(c,a,b,w,col){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,u=dy/l*w/2,v=-dx/l*w/2;poly(c,[{x:a.x+u,y:a.y+v},{x:b.x+u,y:b.y+v},{x:b.x-u,y:b.y-v},{x:a.x-u,y:a.y-v}],col);disk(c,b,w/2,col);}
function dot(c,q,col){c.fillStyle=col;c.fillRect(Math.round(q.x),Math.round(q.y),1,1);}
const add=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z],clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function crawlingHandGeometry(p,model,action,frame,actor={}){
 const clip=model.clips[action]||model.clips.idle,f=clip.loop?(frame%clip.length+clip.length)%clip.length/clip.length:clamp(frame/Math.max(1,clip.length-1),0,1);
 const moving=['crawl','walk','run','move'].includes(action),grab=action==='grab'||action==='attack',windup=action==='windup',recover=action==='recover',dead=action==='death',hurt=action==='hurt';
 const phase=f*Math.PI*2,reach=grab?Math.sin(f*Math.PI):0,coil=windup?f:recover?1-f:0,settle=dead?1-f*.84:1,air=actor.jumpHeight>0?Math.min(1,actor.jumpHeight/9):0;
 const base=p.palm,rest=model.joints.palm.position,bob=clamp((base[2]-rest[2])*.2,-1,1);
 const palm=[hurt?Math.sin(f*Math.PI)*1.5:0,hurt?-Math.sin(f*Math.PI)*2:0,(7.5+bob+(moving?Math.sin(phase*2)*.7:Math.sin(phase)*1.05)+reach*2.5-coil*1.5+(hurt?Math.sin(f*Math.PI)*1.5:0))*settle];
 const finger=[];
 for(let i=0;i<4;i++){const x=(i-1.5)*3.45,len=[7.2,9,8.3,6.5][i];const wave=Math.sin(phase+(i%2)*Math.PI),swing=moving?Math.max(0,wave):0,lift=moving?swing*2.2:action==='idle'&&i===0?Math.max(0,wave)*1.2:0,shift=moving?Math.cos(phase+(i%2)*Math.PI)*2.2:0;
 // A bounded influence from the source finger motion keeps the existing
 // crawl responsive without allowing imported displacements to detach anatomy.
 const source=p['finger'+i+'Tip'],origin=model.joints['finger'+i+'Tip'].position,dy=clamp((source[1]-origin[1])*.12,-.7,.7),dz=clamp((source[2]-origin[2])*.10,-.5,.5);
 const at=add(palm,x,4.2,-.3),knee=add(palm,x*1.03,4.2+len*.48+shift*.25+reach*1.2+air*2.4-coil,(-.7+lift*.35)*settle),mid=add(palm,x*1.10,4.2+len*.77+shift*.65+reach*3+air*3.2-coil*2.1+dy,(-3.9+lift*.7+coil*2)*settle),tip=[x*1.18,4.2+len+shift+reach*4+air*2.8-coil*3.8+dy,Math.max(0,(lift+coil*3+reach*1.5+air*2+dz*swing)*settle)];
 finger.push({points:[at,knee,mid,tip],w:i===0||i===3?2.8:3.2});}
 // Opposed thumb braces the rear-left side of the support polygon.
 const thumb={points:[add(palm,-5.7,-1,-1),add(palm,-8.2,-3.1,-1.7),[-10.2,-5.6+reach*2-coil*1.5,3.1*settle],[-10.8,-7.4+reach*2,Math.max(0,coil*1.7+air*2)]],w:3.5};
 const wrist=add(palm,.1,-5.7,1),stump=add(palm,.5,-9.5,5.0*(dead?0.25:1)),tip=add(stump,0,-1.8,3.8*(dead?.25:1));return{palm,finger,thumb,wrist,stump,tip};
}
export function drawCrawlingHand(c,p,d,model,action,frame,actor={}){
 const q=crawlingHandGeometry(p,model,action,frame,actor),pivot=q.palm,pp=v=>P(v,d);
 const f=(item)=>{const a=item.points.map(pp),w=item.w;for(let i=1;i<a.length;i++){if(i!==1||Math.cos(d*Math.PI/4)<.3)link(c,a[i-1],a[i],w+1,ink);link(c,a[i-1],a[i],w,skin);link(c,{x:a[i-1].x-.45,y:a[i-1].y-.7},{x:a[i].x-.45,y:a[i].y-.7},Math.max(1,w*.32),light);if(i<3)dot(c,{x:a[i].x,y:a[i].y+.5},shadow);}dot(c,a[3],nail);};
 const digits=[...q.finger,q.thumb].sort((a,b)=>pp(a.points[2]).depth-pp(b.points[2]).depth),w=pp(q.wrist),st=pp(q.stump),end=pp(q.tip);
 const stump=()=>{link(c,w,st,7.2,ink);link(c,w,st,5.6,skin);link(c,w,st,2.2,light);disk(c,st,2.8,cut);link(c,st,end,3.5,ink);link(c,st,end,2.5,boneShade);link(c,{x:st.x-.4,y:st.y-.5},{x:end.x-.4,y:end.y-.5},1.35,bone);disk(c,end,1.6,bone);};
 // Palm is a compact beveled solid from top and lower bevel, not a large
 // opaque flat silhouette covering the actual knuckles.
 const outline=[[-6.3,-5],[-3.6,-7],[3.7,-6.9],[6.5,-3],[6.8,3.8],[4.7,5.3],[-4.8,5.3],[-6.8,3.1]];
 const shape=(coords,z)=>coords.map(([x,y])=>pp(add(pivot,x,y,z)));
 if(w.depth<pp(pivot).depth)stump();
 for(const digit of digits)if(pp(digit.points[2]).depth<pp(pivot).depth)f(digit);
 const upper=shape(outline,1.3),lower=shape(outline,-1.8);
 for(let i=0;i<upper.length;i++){const j=(i+1)%upper.length;poly(c,[upper[i],upper[j],lower[j],lower[i]],shadow);}
 poly(c,upper,ink);poly(c,shape(outline.map(([x,y])=>[x*.84,y*.85]),1.5),skin);
 poly(c,shape([[-4,-3],[2,-4],[4,0],[2,2],[-3,1]],1.6),light);
 // A continuous skin band crosses the front knuckle roots, eliminating the dark palm edge only where the four digits join.
 if(Math.cos(d*Math.PI/4)>.3)poly(c,shape([[-5.1,3.25],[5.1,3.25],[4.9,5.35],[-4.9,5.35]],1.45),skin);
 for(let i=0;i<4;i++){const a=q.finger[i].points[0],b=pp(add(a,0,0,1));dot(c,b,glint);const h=pp(add(a,0,-2.0,1.8));dot(c,h,shadow);}
 for(const digit of digits)if(pp(digit.points[2]).depth>=pp(pivot).depth)f(digit);
 if(w.depth>=pp(pivot).depth)stump();
}
