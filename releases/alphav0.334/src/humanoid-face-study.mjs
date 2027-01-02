import {drawHarborExpression} from './brinebell-hairstyles.mjs';
// A resolved face study on the existing head and facial handles. Quarter-unit
// clusters survive the engine's four-pixel humanoid working surface.
const mix=(a,b,t)=>'#'+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,'0')).join('');
import {pixelPolygon} from './pixel-shapes.mjs';
function pen(c,h){return (x,y,w,height,color)=>{c.fillStyle=color;const l=Math.round((h.x+x)*4)/4,t=Math.round((h.y+y)*4)/4,r=Math.round((h.x+x+w)*4)/4,b=Math.round((h.y+y+height)*4)/4;c.fillRect(l,t,r-l,b-t);};}
function renderFace(c,p,d,skin,look,visible,front,parts){
  if(!look?.faceStudy&&!look?.face?.startsWith('brinebell_'))return false;
  const broad=look.face==='brinebell_broad',high=look.face==='brinebell_high';
  const r=pen(c,p.head),profile=d===2||d===6,back=d>=3&&d<=5,turn=d===0||d===4?0:d<4?-1:1;
  const tones={ink:mix(skin,'#493332',.74),shadow:mix(skin,'#825752',.38),base:skin,light:mix(skin,'#f5d5a4',.28),blush:mix(skin,'#c37966',.32)};
  if(!front){
    const contour=[2.25,3.25,4,4.5,4.75,4.75,4.5,4.25,4,3.75,3.25,2.75];
    for(let row=0;row<24;row++){
      const y=-6+row*.5,w=(contour[Math.floor(row/2)]+(broad&&row>13?.6:high&&row>15?-.45:0))*(profile?.85:1),shift=turn*(profile?.6:row>14?.35:0);
      r(-w+shift,y,w*2,.5,tones.ink);
      r(-w+.5+shift,y,w*2-1,.5,row>17?tones.shadow:tones.base);
      if(row>2&&row<17){r(-w+.5+shift,y,Math.max(.5,w*.65),.5,tones.light);r(w-1.25+shift,y,.75,.5,tones.shadow);}
    }
    r(turn-1,5,3,1.25,tones.shadow);r(turn-.75,5,1.75,1,tones.base);return true;
  }
  if(parts!=='face')for(const name of ['earL','earR'])if(visible(name)){
    const q=p[name],x=q.x-p.head.x,y=q.y-p.head.y;
    r(x-.5,y-.5,1.25,2,tones.shadow);r(x-.5,y-.5,.75,1.5,tones.base);r(x-.25,y,.25,.75,tones.blush);
  }
  if(parts==='ears'||back)return true;
  for(const name of ['eyeL','eyeR'])if(visible(name)){
    const q=p[name],far=d===1&&name==='eyeL'||d===7&&name==='eyeR';
    const x=q.x-p.head.x,y=q.y-p.head.y-(high?1.25:.9),w=far?1.25:broad?1.75:2;
    const brow=mix(look.hairColor||'#5b3b2b','#4a3030',.3);
    r(x-w/2,y-1,w,broad?.55:.35,brow);
    if(look.eyesClosed){r(x-w/2,y,w,.4,tones.ink);continue;}
    r(x-w/2,y-.15,w,.4,tones.ink);r(x-w/2+.25,y+.25,w-.25,1.45,'#e7d9bd');
    r(x-.25+turn*.2,y+.15,.85,1.5,look.eyeColor||'#486f68');r(x+turn*.2,y+.25,.5,1.25,'#3b302d');
    r(x-.25,y+.15,.25,.25,'#fff0cf');r(x-w/2+.25,y+1.7,w-.25,.25,tones.blush);
  }
  if(visible('nose')){const q=p.nose,x=q.x-p.head.x,y=q.y-p.head.y;r(x-.35,y,.5,.75,tones.light);r(x+.15,y+.5,.5,.4,tones.shadow);}
  if(visible('mouth')){const q=p.mouth,x=q.x-p.head.x,y=Math.min(3.4,q.y-p.head.y);r(x-.6,y,1.4,.3,mix(skin,'#78453e',.55));r(x-.35,y+.35,.9,.25,tones.light);}
  if(look.face==='freckles')for(const side of profile?[-turn]:[-1,1]){r(side*3,1.25,.25,.25,tones.shadow);r(side*2.25,1.5,.25,.25,tones.shadow);}
  return true;
}
const faces=new Map();
export function drawFaceStudy(c,p,d,skin,look,visible,front,parts){
 if(!look?.faceStudy&&!look?.face?.startsWith('brinebell_'))return false;
 if(front&&parts==='face'&&drawHarborExpression(c,p.head,look,d,skin))return true;
 const names=['head','eyeL','eyeR','nose','mouth','earL','earR'];
 const local=Object.fromEntries(names.map(name=>[name,{
  x:8+Math.round((p[name].x-p.head.x)*4)/4,y:8+Math.round((p[name].y-p.head.y)*4)/4,
 }]));
 const key=JSON.stringify([d,skin,look.face,look.hairColor,look.eyeColor,look.eyesClosed,front,parts,names.map(visible),local]);
 let tile=faces.get(key);
 if(!tile){
  tile=document.createElement('canvas');tile.width=tile.height=64;
  const pen=tile.getContext('2d');pen.scale(4,4);
  renderFace(pen,local,d,skin,look,visible,front,parts);
  if(faces.size>=160)faces.delete(faces.keys().next().value);
  faces.set(key,tile);
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,p.head.x-8,p.head.y-8,16,16);c.restore();
 return true;
}
export function drawHairStudy(c,h,look,d,frame,action,pass){
  if(look?.hair!=='orchard_braid'&&!(look?.faceStudy&&look.hair==='braids'))return false;
  const base=look.hairColor||'#7d432a',tones=[mix(base,'#342c2b',.60),mix(base,'#5b3933',.32),base,mix(base,'#eab66f',.32)];
  const back=d>=3&&d<=5,profile=d===2||d===6,turn=d===0||d===4?0:d<4?-1:1;
  c.save();c.translate(h.x,h.y);c.scale(.25,.25);
  const poly=(points,color)=>pixelPolygon(c,points.map(([x,y])=>({x:x*4,y:y*4})),color);
  const braid=(x)=>{
    const sway=['idle','sleep','death'].includes(action)?0:Math.sin(frame*.35)*.65;
    poly([[x-1,-1],[x+1.6,-1],[x+2,2],[x+1+sway,5],[x+1.5+sway,8],[x+.5+sway,11],[x-1+sway,10],[x-1.5+sway,7],[x-.8,3],[x-1.5,1]],tones[0]);
    for(let i=0;i<5;i++){
      const y=i*2,x0=x+(i%2?.5:-.25)+sway*i/5;
      poly([[x0-.8,y],[x0+.7,y-.2],[x0+1.2,y+.7],[x0+.3,y+1.6],[x0-.8,y+1]],i%2?tones[2]:tones[1]);
      poly([[x0-.5,y],[x0+.15,y],[x0+.45,y+.5],[x0-.25,y+.9]],tones[3]);
    }
    poly([[x-1+sway,9],[x+1.2+sway,9],[x+1.2+sway,9.7],[x-1+sway,9.7]],'#b58d55');
  };
  if(pass==='rear'){
    if(!back)braid(profile?-turn*4.2:4.2);c.restore();return true;
  }
  if(back)braid(turn?turn*1.5:0);
  const crown=[[-4.8,-1],[-5.2,-3.4],[-4.4,-5.2],[-2.8,-6.7],[-.8,-7.3],[1.6,-6.9],[3.7,-5.8],[4.8,-4],[5,-1.8],[4.2,.3],[3.8,-2],[1,-3],[-1,-2.7],[-3.7,-1.8],[-4,1]];
  poly(crown,tones[0]);
  poly([[-4.4,-2.3],[-4.5,-4],[-3.2,-5.7],[-1,-6.6],[1,-6.4],[3.2,-5.3],[4.2,-3.8],[4.4,-2],[3.8,-.7],[3.2,-2.4],[1,-3.5],[-1,-3.2],[-3.8,-2.5]],tones[2]);
  poly([[-4,-3.7],[-3,-5.3],[-1.6,-6.1],[-.6,-6.3],[-1.2,-4.7],[-2.6,-3.7],[-3.8,-2.7]],tones[3]);
  poly([[1.5,-6],[3.2,-5],[4.2,-3.8],[4.3,-1.8],[3.8,-.7],[3,-2.5],[1,-3.4],[.5,-4.8]],tones[1]);
  if(back)poly([[-4.2,-2],[-2,-3.5],[1,-3.5],[4,-2],[3.8,2],[1,3],[-2,2.5],[-4,1]],tones[2]);
  c.restore();return true;
}
