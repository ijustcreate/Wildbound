import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

// Greyhaven turnaround, on the humanoid half-pixel grid. Upper-left light,
// wine satin inside a scalloped plum silhouette, bone silk and a ruby clasp.
const ink='#1e1524',shade='#342035',plum='#50334d',lit='#79516a',wine='#791e36',red='#bd3548',gold='#e6ae56';

// The cloak wraps behind both sleeves in front and covers both legs from
// behind. Order these native layers by facing, independent of wrist depth.
const countOrders=Array.from({length:8},(_,d)=>{
  const rear=d>=3&&d<=5,near=d>0&&d<4?'R':'L',far=near==='R'?'L':'R';
  const arm=s=>['Upper arm '+s,'Arm '+s,'Forearm '+s];
  const torso=['Leg '+far,'Leg '+near,'Trouser seat','Body and pelvis'];
  const head=['Raised collar','Head shape','Head and headwear'];
  const hair='Hair / nape and accessory';
  if(rear)return [...torso,...arm(far),...arm(near),'Cape',hair,'Head shape','Head and headwear','Raised collar'];
  if(d===0)return ['Cape',hair,...torso,...arm(far),...arm(near),...head];
  return ['Cape',hair,...arm(far),...torso,...arm(near),...head];
});
export function orderCountLayers(queue,d){
  const parts=new Map(queue.map(part=>[part.id,part]));
  let previous;
  for(const id of countOrders[d]){
    const part=parts.get(id);
    if(!part)continue;
    part.attachmentOrder=previous?{anchors:[previous],behind:false}:undefined;
    previous=id;
  }
}
function poly(c,color,...points){
  pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
}
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function clasp(c,x,y){
  rect(c,ink,x-2,y-1,4,3);rect(c,gold,x-1.5,y-1.5,3,3);
  rect(c,wine,x-1,y-1,2,2);rect(c,'#ff9b81',x-1,y-1,1,1);
}
export function drawNightcourtPoints(c,hem){
  const at=u=>{
    const f=u*hem.length,i=Math.min(Math.floor(f),hem.length-1);
    const {left:a,right:b}=hem[i];
    return [a.x+(b.x-a.x)*(f-i),a.y+(b.y-a.y)*(f-i)];
  };
  for(const u of [.07,.28,.5,.72,.93]){
    const [x,y]=at(u),a=at(u-.07),b=at(u+.07);
    const depth=u===.5?3:2.4;
    poly(c,ink,a,b,[x,y+depth]);
    poly(c,wine,a,b,[x,y+depth-1]);
  }
}
// The royal skeleton's cowl and hem share the Count's cloth simulation,
// but carry their own compact soot-black outline and asymmetric tears.
export function drawBoneKingHem(c,hem){
 const at=u=>{const f=Math.max(0,Math.min(1,u))*hem.length,i=Math.min(Math.floor(f),hem.length-1),{left:a,right:b}=hem[i];return [a.x+(b.x-a.x)*(f-i),a.y+(b.y-a.y)*(f-i)];};
 for(const [u,depth,w] of [[.10,3.7,.08],[.29,1.9,.10],[.50,4.4,.08],[.69,2.4,.10],[.88,3.3,.07]]){
  const [x,y]=at(u),a=at(u-w),b=at(u+w);poly(c,'#111217',a,b,[x-.8,y+depth],[x+.9,y+depth-.9]);poly(c,'#27282e',a,b,[x,y+Math.max(.5,depth-1.1)]);
 }
}
export function drawBoneKingCollar(c,p,d){
 const x=(p.shoulderL.x+p.shoulderR.x)/2,y=(p.shoulderL.y+p.shoulderR.y)/2,back=d>=3&&d<=5;
 c.save();c.translate(Math.round(x*2)/2,Math.round(y*2)/2);
 if(back){if(d===5)c.scale(-1,1);const k=d===4?0:1.2;poly(c,'#111217',[-10,-6+k],[-5,-5],[5,-5],[10,-7-k],[6,0],[0,1],[-6,0]);poly(c,'#27282e',[-8,-5+k],[0,-4],[8,-6-k],[5,-.5],[0,0],[-5,-.5]);poly(c,'#46464e',[-8,-5+k],[-4,-4],[4,-4],[8,-6-k],[5,-4],[-5,-3.5]);}
 else for(const sign of [-1,1]){if(d===2&&sign<0||d===6&&sign>0)continue;c.save();c.scale(sign,1);poly(c,'#111217',[0,1.5],[4,.5],[9,-4],[6,-6.5],[0,-4.5]);poly(c,'#303137',[0,.5],[3.5,-.2],[8,-4],[6,-5.5],[0,-3.5]);poly(c,'#55565d',[3,-1],[7,-4],[6,-5.2],[2,-4]);c.restore();}
 if(!back&&d!==2&&d!==6){rect(c,'#15151b',-1,-.5,2,2);rect(c,'#8a8a82',-.5,0,1,1);}
 c.restore();
}
export function drawCapeYoke(c,p,d,cloth){
  const back=d>=3&&d<=5,profile=d===2||d===6;
  const a=p.shoulderL,b=p.shoulderR;
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  // Continue the back into the neck without a separate outlined flap.
  if(back){
    const left=a.x<b.x?a:b,right=left===a?b:a;
    const turn=4-d,l=left.x-1,r=right.x+1;
    poly(c,cloth.base,[l,left.y+2],[l+1,left.y],[x,y-1],[r-1,right.y],
      [r,right.y+2],[r-1+turn*2,right.y+3],[x+turn*2,y+5],[l+1+turn*2,left.y+3]);
    for(const [edge,s] of [[left,1],[right,-1]]){
      const u=edge.x,v=edge.y;
      poly(c,cloth.dark,[u-s,v+2],[u+2*s,v],[u+s,v+1],[u+turn,v+3]);
    }
    return;
  }
  const base=cloth.base;
  const outline=cloth.ink,highlight=cloth.light;
  for(const [point,sign] of [[a,-1],[b,1]]){
    if(profile&&point.depth<Math.max(a.depth,b.depth))continue;
    const side=profile?(d===2?1:-1):sign;
    const w=profile?2.5:Math.abs(point.x-x)+1.5;
    const drop=Math.max(-1.5,Math.min(1.5,point.y-y));
    c.save();c.translate(x,y);c.scale(side,1);
    poly(c,outline,[0,1],[w-1,drop-1],[w,drop],[w,drop+1.5],[w-1,drop+1],[0,2.5]);
    poly(c,base,[0,1],[w-1,drop-1],[w,drop+1],[w-1,drop+.5],[0,1.5]);
    poly(c,highlight,[1,1],[w-1,drop-1],[w-1,drop]);
    c.restore();
  }
  if(!profile){
    rect(c,cloth.trim,Math.round(x)-1,Math.round(y)+.5,2,2);
  }
}
export function drawHighCollar(c,p,d){
  const x=(p.shoulderL.x+p.shoulderR.x)/2,y=(p.shoulderL.y+p.shoulderR.y)/2;
  // The outer collar sits in front of the nape when viewed from behind.
  // Its far point recedes as the wearer turns toward either shoulder.
  if(d>=3&&d<=5){
    c.save();c.translate(Math.round(x*2)/2,Math.round(y*2)/2);
    if(d===4){
      poly(c,ink,[-13,-10],[-6,-8],[6,-8],[13,-10],[7,0],[4,1],[-4,1],[-7,0]);
      poly(c,shade,[-11.5,-8.5],[0,-6],[11.5,-8.5],[6,-.5],[0,0],[-6,-.5]);
      poly(c,plum,[-10,-7],[0,-5],[10,-7],[6,-2],[0,-1],[-6,-2]);
      poly(c,wine,[-12,-9],[-5,-7],[5,-7],[12,-9],[9,-6],[5,-5],[-5,-5],[-9,-6]);
      poly(c,red,[-12,-9],[-5,-7],[5,-7],[12,-9],[7,-6],[-7,-6]);
    }else{
      if(d===5)c.scale(-1,1);
      poly(c,ink,[-10,-6],[-2,-7],[5,-9],[10,-12],[10,-4],[8,0],[-2,3],[-5,2],[-8,-4]);
      poly(c,shade,[-8,-5],[2,-6],[9,-10],[9,-4],[7,-1],[-2,2],[-5,1]);
      poly(c,plum,[-7,-5],[3,-5],[9,-8],[7,-2],[-2,1],[-5,0]);
      poly(c,wine,[-9,-6],[-2,-6],[5,-8],[9,-11],[9,-8],[5,-5],[1,-4],[-5,-4]);
      poly(c,red,[-9,-6],[-2,-6],[5,-8],[9,-11],[7,-8],[2,-5],[-5,-5]);
    }
    c.restore();return;
  }
  for(const s of [-1,1]){
    if(d===2&&s<0||d===6&&s>0)continue;
    c.save();c.translate(x,y);c.scale(s,1);
    poly(c,ink,[0,2],[5,1],[13,-6],[8,-9],[0,-7]);
    poly(c,wine,[0,1],[4,0],[12,-6],[8,-8],[0,-6]);
    poly(c,red,[4,-1],[11,-6],[8,-8],[3,-6]);
    c.restore();
  }
  if(d!==2&&d!==6)clasp(c,x,y+1);
}
export function drawCountVest(c,p,d){
  const a=p.chest,b=p.pelvis;
  pixelLine(c,a,b,ink,8);
  if(d>=3&&d<=5)return;
  const x=a.x,y=a.y,half=d===2||d===6?1:3;
  poly(c,wine,[x-half,y],[x+half,y],[b.x+half,b.y+1],[b.x,b.y],[b.x-half,b.y+1]);
  poly(c,'#bda99b',[x-2,y],[x+2,y],[x+1,y+5],[x-2,y+4]);
  poly(c,'#fff1d9',[x-1.5,y],[x+1,y],[x+.5,y+4],[x-1.5,y+3]);
  for(const dy of [6,8])rect(c,gold,Math.round(x),Math.round(y)+dy,1,1);
}
export function drawCountFace(c,p,d){
  const x=Math.round(p.head.x),y=Math.round(p.head.y);
  if(d>=3&&d<=5)return;
  const side=d===0?0:d<4?-1:1;
  const center=x+side*(d===2||d===6?5:2);
  poly(c,ink,[center-3,y-4],[center+2,y-4],[center,y-1]);
  for(const sign of [-1,1]){
    if(side&&sign===side)continue;
    rect(c,'#b9aabb',x+sign*5-1,y-2,2,2);
    rect(c,'#eee1d5',x+sign*5-1,y-2,1,1);
    rect(c,'#fffbef',center+sign*1.5-.5,y+3,1,1.5);
  }
}
export function drawPip(c,x,y,t,roost=false){
  c.save();c.translate(Math.round(x),Math.round(y));
  if(roost)c.scale(1,-1);
  const flap=Math.round(5*Math.sin(t*15));
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    if(!roost){
      poly(c,ink,[2,2],[4,-3],[8,flap-4],[12,flap-2],[15,flap+4],[10,flap+2],[8,flap+5],[5,3],[3,5]);
      poly(c,plum,[3,1],[7,flap-3],[12,flap],[13,flap+2],[9,flap+1],[8,flap+3]);
      poly(c,lit,[4,-1],[8,flap-3],[6,flap+1]);
    }
    poly(c,ink,[0,4],[0,-3],[5,-8],[4,1],[2,5]);
    poly(c,'#dc8d92',[2,-3],[4,-6],[3,-2]);
    rect(c,shade,0,-2,3,5);rect(c,'#ff6c62',s>0?1:2,0,1,1);
    c.restore();
  }
  c.restore();
}
// A 24px inventory tile uses whole pixels, unlike the larger costume rig.
function iconClasp(c,y){
  rect(c,ink,9,y-1,6,3);rect(c,gold,10,y-2,4,4);
  rect(c,wine,11,y-1,2,2);rect(c,'#ff9b81',11,y-1,1,1);
}
export function drawCountIcon(c,id){
  if(id==='pip_the_bat'){c.save();c.scale(.75,.75);drawPip(c,16,17,0);c.restore();return;}
  if(id==='dracula_waistcoat'){
    poly(c,ink,[4,4],[9,2],[12,7],[15,2],[20,4],[18,11],[19,21],[12,19],[5,21],[6,11]);
    drawCountVest(c,{chest:{x:12,y:6},pelvis:{x:12,y:18}},0);iconClasp(c,6);return;
  }
  poly(c,ink,[7,8],[1,3],[8,1],[12,4],[17,1],[23,3],[17,8],[22,22],[16,20],[12,23],[8,20],[2,22]);
  poly(c,plum,[8,7],[16,7],[20,20],[15,18],[12,21],[9,18],[4,20]);
  poly(c,red,[3,3],[7,2],[12,6],[17,2],[21,3],[12,10]);
  poly(c,lit,[9,9],[6,18],[9,16]);poly(c,shade,[14,9],[14,18],[17,17]);iconClasp(c,8);
}

// The lid and velvet well share the footprint of the former gallery bed.
export function drawCoffin(c,p,time,closed=false,pip=false){
  c.save();c.translate(p.x,p.y);
  const box=(inset,dy,color)=>{
    const i=inset;
    poly(c,color,[i,13+dy+i],[19,dy+i],[76-i,7+dy+i],[76-i,33+dy-i],[19,40+dy-i],[i,27+dy-i]);
  };
  box(0,9,'#221720');box(1,7,'#4e2a29');box(0,1,'#241821');
  box(1,0,'#a96740');box(3,0,'#673527');box(5,0,ink);
  box(7,0,closed?'#613229':'#492634');
  if(closed){
    box(9,0,'#864832');
    for(const x of [17,24,53,64])rect(c,'#673527',x,14,2,13);
    rect(c,'#351c26',14,18,43,6);rect(c,'#351c26',26,10,6,21);
    rect(c,gold,15,18,41,3);rect(c,gold,27,10,3,20);
    c.save();c.translate(29,20);c.scale(3,3);clasp(c,0,0);c.restore();
    if(pip)drawPip(c,19,6+Math.round(Math.sin(time*2)),time,true);
    for(let i=0;i<2;i++){
      const age=(time*.48+i*.5)%1;
      c.save();c.globalAlpha*=Math.sin(age*Math.PI);c.translate(34+Math.round(age*9),-Math.round(age*21));
      for(let j=0;j<5;j++)rect(c,'#eee2cf',4-j,j,2,1);
      rect(c,'#eee2cf',0,0,5,1);rect(c,'#eee2cf',0,5,5,1);c.restore();
    }
  }else{
    for(let i=0;i<5;i++){
      const x=17+10*i;
      poly(c,'#623240',[x-5,20],[x,13],[x+5,20],[x,27]);
      poly(c,'#884654',[x-4,20],[x,14],[x+4,20]);
      rect(c,gold,x+4,20,1,1);
    }
    poly(c,'#a36360',[9,15],[19,10],[25,13],[25,26],[18,29],[9,24]);
    rect(c,'#743f45',12,16,10,7);
  }
  for(const [x,y] of [[16,39],[59,34]]){
    rect(c,ink,x,y,7,8);rect(c,'#b87941',x+1,y,5,6);rect(c,gold,x+1,y,4,2);
  }
  c.restore();
}
