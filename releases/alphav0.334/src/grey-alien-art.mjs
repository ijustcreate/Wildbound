// Native Wildbound cold cave visitor. Half-world-unit pixels follow the
// existing head joint; each view describes a smoothly turning oversized skull.
// Top-lit cool grey, dark slate contour, oily black eyes, tiny warm-grey lip.
const P={ink:'#303d43',shadow:'#66777c',base:'#9ba9aa',light:'#bbc8c6',shine:'#d5ddda',eye:'#171f29',eyeLight:'#56696e',mouth:'#53676b'};
const front=[4,7,9,11,13,14,15,16,16,16,16,16,16,16,16,16,15,15,15,14,14,13,13,12,12,11,10,10,9,8,7,6,5,4,3,3];
const diagonal=[4,7,9,11,13,14,15,15,16,16,16,16,16,16,15,15,15,15,14,14,13,13,12,12,11,10,10,9,8,7,6,5,4,3,3,3];
const profile=[4,6,8,10,12,13,14,15,15,15,15,15,15,15,15,15,15,15,14,14,14,13,12,12,11,10,9,9,8,7,6,5,4,3,3,3];
const rear=[4,7,9,11,13,14,15,16,16,16,16,16,16,16,16,16,16,15,15,15,15,14,14,13,12,12,11,10,9,8,7,6,5,4,3,3];
const eyeRows=[[5,3],[3,6],[1,9],[0,10],[0,10],[0,9],[0,7],[1,5],[2,3]];
export function drawGreyAlienHead(c,h,d=0,step=.5){
  d=((d%8)+8)%8;
  const side=d===2||d===6,back=d>=3&&d<=5,diag=d%2===1,turn=d===0||d===4?0:d<4?-1:1;
  const shape=side?profile:back?rear:diag?diagonal:front;
  const ox=Math.round(h.x/step)*step,oy=Math.round(h.y/step)*step;
  const r=(x,y,w,n,col)=>{c.fillStyle=col;c.fillRect(ox+x*step,oy+(y-23)*step,w*step,n*step)};
  const shift=y=>side?Math.round(turn*(-3+7*y/35)):diag?Math.round(turn*(-1+4*y/35)):0;
  shape.forEach((hw,y)=>{
    const s=shift(y),last=y===shape.length-1,left=s-hw,right=s+hw;
    r(left,y,right-left+1,1,P.ink);
    if(y===0||last)return;
    const edge=y>27?2:1;
    r(left+1,y,right-left-1,1,P.base);
    if(y<21){const highlightWidth=Math.max(1,Math.round(hw*.78*Math.min(1,(21-y)/8)));
      r(left+2,y,Math.min(highlightWidth,right-left-3),1,P.light);
      if(y>=4&&y<=8)r(left+4,y,Math.max(1,highlightWidth-4),1,P.shine);
    }
    r(right-Math.max(edge,Math.round(hw*.22)),y,Math.max(edge,Math.round(hw*.22)),1,P.shadow);
    if(y>=27){const chin=Math.max(1,Math.round((y-26)*hw/9));r(right-chin,y,chin,1,P.shadow);if(y>=32)r(left+1,y,Math.min(chin,right-left-1),1,P.shadow);}
  });
  if(back)return true;
  const eye=(cx,cy,flip,fore=1)=>{
    for(let j=0;j<eyeRows.length;j++){
      const [start,len]=eyeRows[j],a=Math.round(start*fore),b=Math.round((start+len)*fore);
      r(cx+(flip<0?-b:a),cy+j,Math.max(1,b-a),1,P.eye);
    }
    r(cx+(flip<0?-5:3),cy+2,Math.max(1,Math.round(2*fore)),1,P.eyeLight);
  };
  if(side){
    eye(turn*3,13,turn,.90);
    r(turn*8-1,25,2,1,P.shadow);r(turn*6-1,29,3,1,P.mouth);
  }else if(diag){
    eye(turn*6,13,turn,.65);
    eye(-turn*2,14,-turn,.98);
    r(turn*3-1,25,2,1,P.shadow);r(turn*3-1,29,3,1,P.mouth);
  }else{
    eye(-3,13,-1);eye(3,13,1);
    r(-2,25,1,1,P.shadow);r(2,25,1,1,P.shadow);
    r(-2,29,4,1,P.mouth);
    r(-1,30,2,1,P.base);
  }
  return true;
}
// The Babblefish is intentionally a tiny yellow fish, not a piece of jewellery.
// Broad lemon cheek, amber belly, swept orange tail and a small glossy eye.
const F={ink:'#643d31',dark:'#b46930',amber:'#e99a38',gold:'#f8c74f',light:'#ffe68a',shine:'#fff3ba',eye:'#26343b',fin:'#f2ab40'};
export function paintGreyAlienItem(c,id,size=48){
  if(id!=='babblefish'&&id!=='grey_alien_head')return false;
  c.save();c.scale(size/48,size/48);
  const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  if(id==='grey_alien_head'){drawGreyAlienHead(c,{x:24,y:29},0,1);c.restore();return true;}
  // Tail and dorsal fins precede body so their roots don't become heavy outlines.
  const tail=[[11,5,2],[12,5,4],[13,5,6],[14,6,7],[15,6,8],[16,7,9],[17,8,9],[18,8,10],[19,9,10],[20,9,9],[21,10,8],[22,10,8],[23,9,9],[24,8,10],[25,8,10],[26,7,10],[27,6,10],[28,6,9],[29,5,9],[30,5,8],[31,5,6],[32,5,4],[33,5,2]];
  tail.forEach(([y,x,w])=>{r(x,y,w,1,F.ink);if(w>2)r(x+1,y,w-2,1,y<22?F.amber:F.dark)});
  for(const [y,x,w] of [[6,22,4],[7,21,7],[8,21,10],[9,20,12],[10,19,13],[11,19,14],[12,19,14],[13,19,15]]){r(x,y,w,1,F.ink);r(x+1,y,w-2,1,F.fin);}
  const rows=[[12,23,9],[13,20,15],[14,18,19],[15,16,23],[16,15,25],[17,14,27],[18,13,29],[19,12,31],[20,12,32],[21,12,32],[22,12,32],[23,12,32],[24,12,32],[25,13,31],[26,13,30],[27,14,29],[28,15,27],[29,16,25],[30,17,23],[31,19,19],[32,21,15],[33,24,9]];
  rows.forEach(([y,x,w])=>{
    r(x,y,w,1,F.ink);if(y===12||y===33)return;
    r(x+1,y,w-2,1,y>=28?F.amber:F.gold);
    if(y<=21)r(x+2,y,Math.max(1,Math.round(w*.65)-3),1,F.light);
    if(y>=16&&y<=19)r(x+4,y,Math.max(1,Math.round(w*.32)),1,F.shine);
    if(y>=25&&y<=28)r(x+2,y,Math.max(1,w-5),1,F.amber);
  });
  // Swept little pectoral fin and a concave gill seam, no stripe noise.
  for(const [x,y,w] of [[23,23,5],[22,24,7],[21,25,7],[21,26,5],[20,27,4],[20,28,3]])r(x,y,w,1,F.amber);
  r(29,19,1,3,F.amber);r(28,22,1,3,F.dark);
  r(36,17,3,1,F.dark);r(35,18,5,4,F.eye);r(36,22,3,1,F.eye);r(36,18,2,2,F.shine);
  r(42,24,2,1,F.ink);r(40,25,2,1,F.dark);
  c.restore();return true;
}
