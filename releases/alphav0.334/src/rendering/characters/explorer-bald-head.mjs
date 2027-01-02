import {mixGearColor} from '../../gear-art.mjs';
import {paintExplorerEye} from './explorer-eye.mjs';
import {paintSpeechMouth} from '../../dialogue-mouth.mjs';

// Bald uses the stock Explorer 9-cell / 4-unit grid, with a fuller rounded
// cranium matching the marked Short Crop underlying head mass. Only the
// upper skull extends: the feature, jaw, neck and ear anchors stay fixed.
// Half-open spans start at crown row -14; right turns reflect left turns.
const contours=[
  [[-5,5],[-8,8],[-10,10],[-11,11],[-12,12],[-13,13],
   ...Array(12).fill([-13,13]),[-12,12],[-11,11],[-10,10],[-9,9],[-8,8],[-7,7],[-5,5]],
  [[-5,5],[-8,8],[-10,10],[-11,12],[-12,13],[-13,14],
   ...Array(7).fill([-13,14]),...Array(5).fill([-13,13]),[-13,12],[-12,11],[-12,10],[-11,9],[-10,7],[-9,5],[-7,3]],
  [[-4,7],[-7,10],[-9,12],[-10,13],[-11,14],[-12,14],
   ...Array(5).fill([-13,15]),...Array(6).fill([-12,15]),[-12,14],[-12,14],[-12,13],[-12,12],[-11,10],[-11,8],[-10,6],[-8,3]],
  [[-3,7],[-7,10],[-9,12],[-11,13],[-12,14],[-13,14],
   ...Array(7).fill([-13,15]),...Array(4).fill([-13,14]),[-13,13],[-12,12],[-12,11],[-11,10],[-11,8],[-10,6],[-9,3],[-7,-2]],
  [[-5,5],[-8,8],[-10,10],[-11,11],[-12,12],[-13,13],
   ...Array(7).fill([-14,14]),...Array(5).fill([-13,13]),[-12,12],[-12,12],[-11,11],[-10,10],[-8,8],[-6,6],[-4,4]],
];

const ears=[
  ['.kkkkk.','kllllbk','kbssbbk','kbsbsbb','kbbsbbb','kbbssbb','.kbbbb.','..kkkk.'],
  ['..kkkk.','.kllllk','kbbbbbk','bbssbbk','bsbbsbk','bbbsbbk','bbsbbsk','..bbsk.','..kkk..'],
  ['..kkkkk.','.kllllbk','kbbbbbbk','bbsssbbk','bbsbbsbk','bbbsbbbk','bbbsbbsk','.kbbbsk.','..kkkk..'],
  ['.kkkk.','klllbk','kbbbbk','ksbbbk','kbssbk','kbbsbk','kbbsbk','kbbssk','.kbsk.','..kk..'],
  ['.kkk.','kllbk','kbbbk','ksbbk','ksssk','.ksdk','..kk.'],
];

// Stock colors follow the supplied turn sheet. Rebuild the same ramps
// from the selected complexion for every other skin tone.
const palettes=new Map();
function complexion(t){
  if(palettes.has(t.base))return palettes.get(t.base);
  const stock=t.base==='#d1a173';
  const tone=(hex,target,amount)=>stock?hex:mixGearColor(t.base,target,amount);
  const colors={ink:'#361e17',base:tone('#dc9969','#e47843',.10),
    sun:tone('#ffc385','#ffe4b5',.4),light:tone('#edab70','#ffcd8e',.23),
    shadow:tone('#c5784b','#8c3922',.30),rim:tone('#ac583a','#6f2b1e',.48),
    blush:tone('#ef9563','#ef794e',.45),lip:tone('#aa583a','#772e1f',.52)};
  if(palettes.size>=64)palettes.clear();
  palettes.set(t.base,colors);
  return colors;
}

// Convert each shared cell boundary once, including reflected edges.
// All coordinates land on the cached tile's quarter-unit lattice.
const unit=n=>Math.round(n*16/9)/4;
function brush(c,h,flip,dx=0,dy=0){
  return (x,y,w,height,color)=>{
    const left=unit((flip?-x-w:x)+dx),top=unit(y+dy);
    c.fillStyle=color;
    c.fillRect(h.x+left,h.y+top,unit((flip?-x:x+w)+dx)-left,unit(y+dy+height)-top);
  };
}

export function baldSkull(c,h,d,t){
  t=complexion(t);
  const v=Math.min(d,8-d),rows=contours[v],paint=brush(c,h,d>4);
  const neck=v>=3?4:3,offset=v===3?1:0;
  const bottom=[14,14,13,14,14][v];
  paint(offset-neck,7,neck*2,bottom-8,t.ink);
  paint(offset+1-neck,8,neck*2-2,bottom-9,t.shadow);
  paint(offset+1-neck,bottom-2,neck*2-2,1,t.base);
  paint(offset+1-neck,bottom-1,neck*2-2,1,t.ink);
  const screen=brush(c,h,false);
  for(const [row,[a,b]] of rows.entries()){
    const y=row-14,i=row-2;
    paint(a,y,b-a,1,t.ink);
    if(!row||row===rows.length-1)continue;
    const left=Math.max(a+1,rows[row-1][0],rows[row+1][0]);
    const right=Math.min(b-1,rows[row-1][1],rows[row+1][1]);
    // The light stays at screen left when the pose is reflected.

    const lo=d>4?-right:left,hi=d>4?-left:right;
    const fill=(a,b,color)=>{
      const x=Math.max(lo,a),end=Math.min(hi,b);
      if(end>x)screen(x,y,end-x,1,color);
    };
    fill(lo,hi,t.base);
    if(row<=8){
      fill(lo,hi,row<4?t.light:t.base);
      const glint=[[-5,0],[-8,1],[-10,0],[-12,-1],[-13,-3],[-13,-5],[-13,-7],[-13,-9],[-13,-11]];
      fill(...glint[row],t.sun);
    }
    if(v===0||v===1){
      if(i>=5&&i<=13)fill(11,hi,t.shadow);
      if(v===1&&i>=15){
        const start=Math.max(left,24-i);
        if(start<right)paint(start,y,right-start,1,t.shadow);
      }
    }else{
      // The lit plane ends above the nape, sweeping up behind the ear.
      const end=v===2?19:16;
      for(let x=left;x<right;x++){
        const u=v===4?Math.abs(x+.5):x+.5;
        const boundary=end+(v===2?Math.max(0,-x):0)-Math.round(Math.max(0,u-3)*.35+Math.max(0,u-7)*.65);
        if(i>=boundary)paint(x,y,1,1,i>=boundary+4&&u>4?t.rim:t.shadow);
      }
    }
  }
}

// Keep the artist's rig edits relative to the projected stock anchors.
function attachment(p,id,x,y){
  // Half-unit projection jitter must not detach a feature during a step.
  const shift=delta=>Math.abs(delta)<=.5?0:Math.round(delta*2.25);
  const dx=shift(p[id].x-p.head.x-x);
  const dy=shift(p[id].y-p.head.y-y);
  return [dx,dy];
}
function attached(c,p,id,flip,x,y){
  return brush(c,p.head,flip,...attachment(p,id,x,y));
}
function baldEyes(d){
  const flip=d>4,sign=flip?-1:1;
  return [
    [['eyeL',-7,-1,5,-2,0],['eyeR',2,-1,5,2,0]],
    [[flip?'eyeR':'eyeL',-11,-2,3,-4.5*sign,-.5],[flip?'eyeL':'eyeR',-6,-2,5,-sign,0]],
    [[flip?'eyeR':'eyeL',-11,-4,4,-4*sign,-1]]
  ][Math.min(d,8-d)];
}
export function baldEyeBounds(p,d,id){
  const eye=baldEyes(d)?.find(row=>row[0]===id);
  if(!eye)return null;
  const [,x,y,w,ax,ay]=eye,[dx,dy]=attachment(p,id,ax,ay);
  const left=unit((d>4?-x-w:x)+dx);
  return {x:p.head.x+left,y:p.head.y+unit(y+dy),w:unit((d>4?-x:x+w)+dx)-left,h:unit(y+dy+5)-unit(y+dy)};
}
export function baldEars(c,p,d,t,visible){
  const v=Math.min(d,8-d),flip=d>4;
  t=complexion(t);
  const palette={k:t.ink,b:t.base,s:t.rim,l:t.light,d:t.shadow};
  for(const id of ['earL','earR']){
    if(!visible(id))continue;
    const right=id==='earR',sign=right?1:-1;
    const [x,y,mirror,ax,ay]=[
      [-14,0,right,sign*5,.5],
      [6,-1,flip,sign*3.5,1],
      [-1,-2,flip,0,-.5],
      [-12,0,flip,-sign*4,1],
      [-15,0,!right,-sign*5,.5]
    ][v];
    const paint=attached(c,p,id,mirror,ax,ay);
    ears[v].forEach((row,j)=>{
      for(const span of row.matchAll(/([kbsld])\1*/g))
        paint(x+span.index,y+j,span[0].length,1,palette[span[1]]);
    });
  }
}

export function baldFeatures(c,p,d,t,visible,look,brow){
  const v=Math.min(d,8-d),flip=d>4,sign=flip?-1:1;
  if(v===4)return;
  t=complexion(t);
  const paintBase=brush(c,p.head,flip);
  if(v===3){
    // A sliver of the brow and nose clears the silhouette on the turn.
    paintBase(-14,-3,2,1,brow);
    if(visible('nose')){
      paintBase(-15,0,3,3,t.ink);
      paintBase(-14,0,2,1,t.light);
      paintBase(-14,1,2,1,t.base);
      paintBase(-13,2,1,1,t.shadow);
    }
    return;
  }
  if(!look.face||look.face==='none'||look.face==='plain'||look.face==='classic'){
    for(const x of [[-8,5],[-2],[-9]][v]){
      paintBase(x,[5,4,2][v],v===0?3:4,2,mixGearColor(t.base,'#ff6465',.55));
    }
  }
  for(const [id,x,y,w,ax,ay] of baldEyes(d)){
    if(!visible(id))continue;
    const paint=attached(c,p,id,flip,ax,ay);
    paintExplorerEye(paint,x,y,w,v===0&&id==='eyeL'?1:-1,look,brow);
  }
  if(visible('nose')){
    const paint=attached(c,p,'nose',flip,[0,-3.5,-5][v]*sign,[3,2.5,2][v]);
    if(v===2){
      paint(-14,0,3,4,t.ink);
      paint(-13,0,2,1,t.sun);
      paint(-13,1,2,2,t.base);
      paint(-13,3,2,1,t.lip);
    }else{
      const x=v===0?-1:-10,y=3;
      paint(x,y,2,1,t.sun);
      paint(x+2,y,1,1,t.shadow);
      paint(x,y+1,2,1,t.lip);
    }
  }
  if(visible('mouth')){
    const paint=attached(c,p,'mouth',flip,[0,-3,-4][v]*sign,[3.5,3.5,2.5][v]);
    const x=[-2,-9,-11][v],w=[4,3,2][v],y=v===2?5:7;
    if(look.squint){
      paint(x,y,w+1,1,t.ink);
      return;
    }
    if(look.speechMouth){
      paintSpeechMouth((u,v,a,b,color)=>paint(x+w/2+u*2,y+v*2,a*2,b*2,color),0,0,v===2,look.speechMouth);
      return;
    }
    paint(x,y,w,1,t.lip);
    if(v!==2)paint(x-1,y-1,1,1,t.lip);
    paint(x+w,y-1,1,1,t.lip);
  }
}
