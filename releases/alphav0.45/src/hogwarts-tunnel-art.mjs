import { drawCaveFloorCell } from './cave-floor-art.mjs';
import { pixelLine, pixelPolygon } from './pixel-shapes.mjs';
import {SCOOBY_PAW_LAYOUT as pawChamber} from './scooby-paw-layout.mjs';

const ink = '#151521';
const rock = ['#242632','#373742','#51505a','#68646b','#8c8283'];
const stoneRamps = [
  ['#252832','#333741','#494a55','#62616b','#7c7780'],
  ['#252632','#383843','#50515b','#696672','#8b8188'],
  ['#292832','#3f3a45','#59535c','#726870','#96878b'],
];
const beam = ['#271c25','#493028','#79513a','#ac7648','#d49a58'];
const torchSites = [
  [236,273],[339,263],[517,346],[688,379],[757,253],[907,212],[718,494],[768,472],
  [1065,448],[1143,460],[1380,273],[1500,311],[1481,507],[1659,574],
  [1740,448],[1817,400],[1940,367],[2022,321],[2083,288],
];
const falls = [[842,414,19,581],[870,397,14,559],[976,401,14,588],[1070,511,24,639]];
const roomLanterns = [[519,195,53,'144,109,207'],[694,204,49,'144,109,207'],
  [1008,160,80,'48,151,173'],[1087,206,104,'39,172,185'],[1134,264,102,'44,183,179'],
  [1541,199,106,'224,152,65'],[1584,521,65,'166,82,210']];

function seed(x, y) {
  let n = Math.imul(x + 17, 374761393) ^ Math.imul(y + 71, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return (n ^ n >>> 16) >>> 0;
}

function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function poly(c, vertices, color) {
  pixelPolygon(c, vertices.map(([x,y]) => ({x,y})), color);
}

function line(c, ax, ay, bx, by, color) {
  pixelLine(c, {x:ax,y:ay}, {x:bx,y:by}, color);
}

function oval(c, x, y, rx, ry, color) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  c.fill();
}

function glow(c, x, y, radius, color, amount) {
  const lamp = c.createRadialGradient(x,y,0,x,y,radius);
  lamp.addColorStop(0,`rgba(${color},${amount})`);
  lamp.addColorStop(.45,`rgba(${color},${amount*.57})`);
  lamp.addColorStop(1,`rgba(${color},0)`);
  c.fillStyle = lamp;
  c.fillRect(x-radius,y-radius,radius*2,radius*2);
}

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function distanceToOpening({gridWidth:w, gridHeight:h, cells}) {
  const distance = Uint8Array.from(cells, cell => cell ? 0 : 250);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y*w+x;
    if (x > 0) distance[i] = Math.min(distance[i], distance[i-1]+1);
    if (y > 0) distance[i] = Math.min(distance[i], distance[i-w]+1);
  }
  for (let y = h-1; y >= 0; y--) for (let x = w-1; x >= 0; x--) {
    const i = y*w+x;
    if (x < w-1) distance[i] = Math.min(distance[i], distance[i+1]+1);
    if (y < h-1) distance[i] = Math.min(distance[i], distance[i+w]+1);
  }
  return distance;
}

function paintContour(c, scene, distance) {
  const {gridWidth:w, gridHeight:h, left, step, cells, water, shallows} = scene;
  const mask = surface(w,h), pen = mask.getContext('2d');
  const image = pen.createImageData(w,h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y*w+x, n = seed(x>>1,y>>1), grain = n & 3, d = distance[i];
    let r=16, g=17, b=27;
    if (d > 0 && d < 21) {
      const stratum=Math.sin(x*.27+y*.53)*1.5+Math.sin(x*.074-y*.105)*2;
      const bed=Math.max(0, 21-d+(n>>>5&1));
      const face=Math.round(bed*(d<4?1.15:1.56)+stratum);
      r += face;
      g += Math.round(face*.92);
      b += Math.round(face*.84);
    } else if (cells[i] === water || cells[i] === shallows) {
      const bands = Math.round(6*Math.sin(x*.037+y*.015) + 8*Math.cos(y*.09-x*.019));
      const light = Math.max(0, 25 - Math.abs(y - (y < 175 ? 128 : 292))*.65);
      const shelf=cells[i]===shallows;
      r=shelf?19:12;
      g=55+bands+light+(shelf?10:0);
      b=68+bands+light+(shelf?4:0);
    } else if (cells[i]) {
      r=55;
      g=48;
      b=47;
    } else if (d>=21) {
      // Match the surrounding scene canvas where the authored cave raster ends.
      const blend=Math.min(1,Math.min(x,y,w-1-x,h-1-y)/25);
      r=Math.round(22+(r+grain-22)*blend)-grain;
      g=Math.round(24+(g+grain-24)*blend)-grain;
      b=Math.round(32+(b+grain-32)*blend)-grain;
    }
    const j=i*4;
    image.data[j]=r+grain;
    image.data[j+1]=g+grain;
    image.data[j+2]=b+grain;
    image.data[j+3]=255;
  }
  pen.putImageData(image,0,0);
  c.drawImage(mask,left,0,w*step,h*step);
}

function paintStoneFloor(c, {gridWidth:w, gridHeight:h, left, step, cells, floor, blocked}) {
  const size=32, columns=Math.ceil((left+w*step)/size), occupied=new Set();
  c.save();
  c.beginPath();
  for (let y=0; y<h; y++) {
    let start = -1;
    for (let x=0; x<=w; x++) {
      const kind = x < w ? cells[y*w+x] : 0;
      const stone = kind === floor || kind === blocked;
      if (stone && start < 0) start = x;
      if (!stone && start >= 0) {
        const wx=left+start*step, wy=y*step, end=left+x*step;
        c.rect(wx,wy,end-wx,step);
        const row=Math.floor(wy/size)*columns;
        for (let col=Math.floor(wx/size);col*size<end;col++) occupied.add(row+col);
        start = -1;
      }
    }
  }
  c.clip();
  for (const cell of occupied) {
    const col=cell%columns, row=Math.floor(cell/columns);
    drawCaveFloorCell(c,col*size,row*size,size,2831,col,row,null,'well');
  }
  for (let y=2;y<h-2;y+=3) for (let x=2;x<w-2;x+=3) {
    const i=y*w+x, n=seed(x,y);
    if (cells[i]!==floor) continue;
    const edges=[cells[i-3],cells[i+3],cells[i-w*2],cells[i+w*2]];
    const edge = !edges.every(Boolean) || edges.some(kind=>kind!==floor&&kind!==blocked);
    const wx=left+x*step+(n&3), wy=y*step;
    if (edge && n%3===0) gravel(c,wx,wy,3+(n>>>3&7),n);
    else if (n%20===0) gravel(c,wx,wy,2+(n>>>5&3),n);
    else if (n%23===0) {
      const extent=4+(n>>>7&7), shade='#342d3470';
      line(c,wx,wy,wx+extent*.4,wy+1,shade);
      line(c,wx+extent*.4,wy+1,wx+extent,wy+3,shade);
      rect(c,wx+extent*.4,wy+2,3,1,'#94816c4d');
    }
  }
  c.restore();
}

function gravel(c,x,y,w,n) {
  const h=1+(n>>>11&1);
  poly(c,[[x-2,y],[x+1,y-h],[x+w*.56,y-h-1],[x+w,y+1],[x+w*.38,y+2]],'#302c35');
  poly(c,[[x,y],[x+1,y-h],[x+w*.56,y-h-1],[x+w-1,y],[x+w*.35,y+1]],n%2?'#777064':'#5f5860');
  if (w>5) rect(c,x+2,y-h,2,1,'#9c8c70');
}

function rockFace(c, x, y, width, height, n, moss = false) {
  const w=width*.5, h=height, p=stoneRamps[n%stoneRamps.length];
  const lean=(n>>>5&7)*.12-.44, inset=.15+(n>>>8&3)*.095;
  const left=[x-w,y-h*.32], shoulder=[x-w*.73,y-h*(.67+inset*.32)];
  const brow=[x+w*lean,y-h], crown=[x+w*(.23+inset),y-h*.84];
  const right=[x+w,y-h*(.26+inset*.39)], foot=[x+w*.77,y], root=[x-w*.66,y+1];
  const seam=[x+w*(lean-.24),y-h*(.39+inset*.35)];
  poly(c,[[left[0]-1,left[1]],shoulder,brow,crown,right,[foot[0]+1,foot[1]+1],
    [x,y+2],[root[0]-2,root[1]+1]],p[0]);
  poly(c,[left,shoulder,brow,crown,right,foot,root],p[1]);
  poly(c,[left,shoulder,brow,crown,seam],p[n&4?3:2]);
  poly(c,[left,seam,[x+w*.08,y-h*.12],root],p[2]);
  poly(c,[crown,right,foot,[x+w*.08,y-h*.12],seam],p[1]);
  line(c,...shoulder,...brow,p[n&8?4:3]);
  line(c,...brow,brow[0]+(crown[0]-brow[0])*.58,brow[1]+(crown[1]-brow[1])*.58,p[3]);
  line(c,...left,...seam,p[1]);
  if (h>11) {
    const dx=(n>>>15&3)-1, dy=(n>>>17&3)-1;
    line(c,seam[0]+dx,seam[1]+dy,x+w*.5,y-h*.16,p[0]);
    line(c,x-w*.32,y-h*.32,x-w*.13,y-h*.30,p[3]);
    rect(c,x-w*.55,y-h*.38,1+(n>>>20&3),1,p[4]);
  }
  if (moss) {
    poly(c,[[x-w*.6,y-h*.2],[x-w*.32,y-h*.34],[x+w*.13,y-h*.31],
      [x+w*.21,y-h*.21],[x-w*.37,y-h*.14]],'#3a4d45');
    rect(c,x-w*.38,y-h*.25,w*.26,1,'#627065');
  }
}

function paintRockRim(c,{gridWidth:w,gridHeight:h,step,left}, distance) {
  // The back wall reads as one stratified mass. Smaller fragments pick out only exposed edges.
  for (let y=5;y<h-5;y+=5) for (let x=5;x<w-5;x+=6) {
    const n=seed(x,y), yy=y+(n&7)-3, xx=x+(n>>>3&7)-3;
    const i=yy*w+xx, d=distance[i];
    if (d<2 || d>17) continue;
    const rear=distance[i+w*2]<d;
    const streak=(Math.sin(xx*.21+yy*.42)+Math.cos(xx*.18-yy*.39))*.55;
    const wx=left+xx*step, wy=yy*step;
    if (rear && d<12 && streak>-.35) {
      const breadth=12+(n>>>6&15), rise=12+(n>>>11&15);
      rockFace(c,wx,wy,breadth,rise,n,n%9===0);
      if (n%4===0) rockFace(c,wx-breadth*.42,wy+2,5+(n>>>15&7),4+(n>>>19&7),n>>>1,true);
    } else if (d<7 && n%5!==1) {
      rockFace(c,wx,wy,9+(n>>>5&15),4+(n>>>9&7),n,n%6===0);
    } else if (n%3===1) {
      const span=6+(n>>>11&11);
      poly(c,[[wx-span,wy+4],[wx-span*.55,wy-3],[wx+span*.1,wy-5],
        [wx+span,wy-1],[wx+span*.4,wy+3]],n&1?'#2a2934':'#312f3a');
      line(c,wx-span*.55,wy-3,wx+span*.1,wy-5,'#3c3946');
    }
  }
}

function paintWater(c, {gridWidth:w,gridHeight:h,left,step,cells,water,shallows}) {
  const wet=cell=>cell===water||cell===shallows;
  for (let y=2;y<h-2;y+=2) for (let x=3;x<w-3;x+=3) {
    const i=y*w+x;
    if (!wet(cells[i])) continue;
    const n=seed(x,y), wx=left+x*step, wy=y*step;
    const edge = !wet(cells[i-3]) || !wet(cells[i+3]) || !wet(cells[i-w*2]) || !wet(cells[i+w*2]);
    if (edge) {
      rect(c,wx,wy,2+(n>>>8&3),1,n&1?'#519698':'#337681');
      if (n%3===0) rect(c,wx+3,wy+1,3,1,'#214b58');
    } else if (n%7===0) {
      const length=2+(n>>>7&7);
      const shelf=cells[i]===shallows;
      rect(c,wx,wy,length,1,n&1?(shelf?'#609d97':'#418e98'):(shelf?'#3c7881':'#286a78'));
      if (n%3===0) rect(c,wx+length*.39,wy+2,length*.8,1,'#3a8591');
    }
  }
  for (const [x,head,width,base] of falls) {
    glow(c,x+width*.5,base,57,'38,183,198',.4);
    const travel=base-head;
    poly(c,[[x-2,head+9],[x+width*.8,head+8],[x+width*.95,head+travel*.61],
      [x+width+3,base-3],[x+width*.1,base+4],[x+1,head+travel*.62]],'#1c5264');
    poly(c,[[x+1,head+13],[x+width*.55,head+7],[x+width*.73,head+travel*.7],
      [x+width*.65,base-4],[x+width*.22,base-1]],'#34869a');
    for (let n=0;n<14;n++) {
      const z=seed(x,n), vx=x+(z>>>8)%Math.ceil(width*.9), vy=head+13+(z>>>14)%(travel-24);
      rect(c,vx,vy,1+(z&1),4+(z>>>4&15),z%4===0?'#84c7cb':'#4d9da9');
    }
    oval(c,x+width*.46,base+1,19+width*.31,5,'#286d7e');
    for (let i=0;i<17;i++) {
      const n=seed(i,x), px=x+width*.43+(n%39)-19, py=base+(n>>>6&7)-3;
      rect(c,px,py,2+(n>>>11&7),1,n%3===0?'#90d6d2':'#58aabd');
    }
    for (const [dx,dy,w,h] of [[-10,2,20,16],[6,6,27,18],[width+6,4,20,15]]) {
      rockFace(c,x+dx,head+dy,w,h,seed(x,dx));
    }
    rect(c,x+3,head+7,width-5,2,'#66a9ac');
  }
}

function rootStrip(c, branch, thickness, tint) {
  const top=[], bottom=[];
  for (let i=0;i<branch.length;i++) {
    const [x,y]=branch[i], [ax,ay]=branch[Math.max(0,i-1)], [bx,by]=branch[Math.min(branch.length-1,i+1)];
    const dx=bx-ax, dy=by-ay, far=Math.hypot(dx,dy);
    const taper=1-.93*i/(branch.length-1), w=thickness*taper;
    top.push([x+dy/far*w,y-dx/far*w]);
    bottom.push([x-dy/far*w,y+dx/far*w]);
  }
  poly(c,[...top,...bottom.reverse()],tint);
}

function paintRoots(c) {
  const branches = [
    [[1201,175],[1193,141],[1174,108],[1129,85],[1065,83],[1014,101],[974,111]],
    [[1197,153],[1189,111],[1177,82],[1151,67],[1142,51]],
    [[1178,119],[1151,98],[1112,80],[1091,57],[1063,51]],
    [[1156,110],[1111,106],[1068,106],[1033,121],[982,129],[958,148]],
    [[1201,172],[1181,199],[1153,215],[1112,230],[1093,247]],
    [[1201,167],[1209,203],[1195,229],[1174,248],[1153,261]],
    [[1203,164],[1226,184],[1241,207],[1266,223],[1273,238]],
    [[1189,180],[1166,192],[1143,195],[1117,194]],
  ];
  for (const [i,branch] of branches.entries()) {
    const width=i===0?16:9+(i===4?2:0);
    rootStrip(c,branch.map(([x,y])=>[x+3,y+4]),width+3,'#171d29bb');
    rootStrip(c,branch,width,'#302830');
    rootStrip(c,branch.map(([x,y])=>[x,y-2]),width*.8,'#584035');
    rootStrip(c,branch.map(([x,y])=>[x-1,y-3]),width*.46,'#76533d');
    for (let j=1;j<branch.length;j++) {
      const [ax,ay]=branch[j-1], [bx,by]=branch[j], n=seed(ax,ay);
      line(c,ax+(bx-ax)*.15,ay+(by-ay)*.15-3,ax+(bx-ax)*.71,ay+(by-ay)*.71-3,'#9d6e4c');
      line(c,ax+(bx-ax)*.21,ay+(by-ay)*.21+2,ax+(bx-ax)*.65,ay+(by-ay)*.65+2,'#413138');
      if (n%3===0) {
        line(c,bx,by+1,bx+(i%2===0?14:-12),by+9,'#403637');
        line(c,bx-1,by-1,bx+4,by+2,'#5d6352');
      }
    }
  }
  for (const [x,y,h] of [[996,126,32],[1034,119,22],[1062,110,39],[1138,111,44],[1225,182,20]]) {
    rect(c,x,y,1,h,'#415661');
    glow(c,x,y+h,23,'59,190,203',.32);
    poly(c,[[x,y+h-4],[x+3,y+h],[x+1,y+h+5],[x-2,y+h+5],[x-3,y+h+1]],'#479aa6');
    rect(c,x-1,y+h,2,3,'#a4e5d6');
    rect(c,x-4,y+h+15,1,2,'#64b2b4');
  }
}

function railSpan(c, ax, ay, bx, by, tall) {
  const lift=tall?12:9;
  let x=ax, y=ay-lift;
  for (let i=1;i<=8;i++) {
    const t=i/8, nx=ax+(bx-ax)*t, ny=ay+(by-ay)*t-lift+4*Math.sin(t*Math.PI);
    line(c,x,y,nx,ny,'#302633');
    line(c,x,y-1,nx,ny-1,tall?'#aa895f':'#8d7457');
    x=nx;
    y=ny;
  }
  line(c,ax,ay-4,bx,by-4,'#4b3b35');
  line(c,ax,ay-5,bx,by-5,'#76604e');
  post(c,ax,ay,lift+1);
}

function paintBridge(c, bridge) {
  for (let i=1;i<bridge.length;i++) {
    const [a,ay,ar]=bridge[i-1], [b,by,br]=bridge[i];
    poly(c,[[a,ay-ar+3],[b,by-br+3],[b,by+br+7],[a,ay+ar+7]],'#15262c90');
    poly(c,[[a,ay-ar],[b,by-br],[b,by+br],[a,ay+ar]],beam[0]);
    let x=a;
    while (x<b) {
      const n=seed(x,i), width=Math.min(6+(n>>>2&3),b-x);
      const t=(x-a)/(b-a), next=(x+width-a)/(b-a);
      const top=ay-ar+(by-br-ay+ar)*t+2, endTop=ay-ar+(by-br-ay+ar)*next+2;
      const foot=ay+ar+(by+br-ay-ar)*t-1, endFoot=ay+ar+(by+br-ay-ar)*next-1;
      if (width>2) {
        const dye=['#7b5c46','#80634a','#8b694b','#987758'][n&3];
        poly(c,[[x,top],[x+width-1,endTop],[x+width-1,endFoot],[x,foot]],dye);
        line(c,x,top+1,x,foot-3,'#a28060');
        const grain=top+7+(n>>>8)%Math.max(1,Math.floor(foot-top-12));
        line(c,x+3,grain,x+3,Math.min(foot-2,grain+7+(n>>>12&7)),'#5c493e');
        if (n%3===0) rect(c,x+2,foot-4,2,1,'#403633');
      }
      x+=width;
    }
    line(c,a,ay+ar,b,by+br,'#503a32');
    line(c,a,ay+ar+2,b,by+br+2,'#312a33');
    railSpan(c,a,ay-ar+5,b,by-br+5,false);
  }
  const [last,y,r]=bridge.at(-1);
  post(c,last,y-r+5,10);
}

function post(c,x,y,h) {
  oval(c,x+1,y+1,4,2,'#292732b0');
  rect(c,x-3,y-h,6,h+2,beam[0]);
  rect(c,x-2,y-h+1,4,h,beam[2]);
  rect(c,x-2,y-h+1,3,2,'#a88866');
  rect(c,x-3,y-h+5,6,2,'#947c60');
}

function arch(c,x,y,rise,width,palette=rock,interior=ink,trim=true) {
  const r=width/2, capY=y-rise, thickness=Math.max(5,Math.round(width*.14));
  const shoulders=[];
  for (let i=0;i<=12;i++) {
    const a=Math.PI*i/12;
    shoulders.push([x-r*Math.cos(a),capY-r*.82*Math.sin(a)]);
  }
  if (interior) {
    c.save();
    c.beginPath();
    c.moveTo(x-r,y);
    for (const [px,py] of shoulders) c.lineTo(px,py);
    c.lineTo(x+r,y);
    c.closePath();
    c.clip();
    rect(c,x-r,capY-r,width,rise+r,interior);
    for (let yy=capY-r;yy<y+4;yy+=11) {
      rect(c,x-r,yy,width,1,'#12121d80');
      for (let xx=x-r+(Math.floor(yy/11)%2===0?7:0);xx<x+r;xx+=14) {
        const s=seed(xx,yy);
        rect(c,xx,yy,1,11,'#17131e80');
        if (s%3===0) rect(c,xx+2,yy+3,5,2,'#c1a18b1a');
      }
    }
    rect(c,x-r,capY-r,7,rise+r,'#14121f77');
    rect(c,x+r-7,capY-r,7,rise+r,'#14121f77');
    rect(c,x-r,y-5,width,5,'#191520');
    c.restore();
  }
  if (!trim) return;
  for (let i=0;i<12;i++) {
    const [ax,ay]=shoulders[i], [bx,by]=shoulders[i+1],
      a=Math.PI*i/12, b=Math.PI*(i+1)/12;
    const outerA=[ax-thickness*Math.cos(a),ay-thickness*Math.sin(a)];
    const outerB=[bx-thickness*Math.cos(b),by-thickness*Math.sin(b)];
    poly(c,[outerA,outerB,[bx,by],[ax,ay]],palette[2+(i+1)%2]);
    line(c,...outerA,outerA[0]+(outerB[0]-outerA[0])*.72,outerA[1]+(outerB[1]-outerA[1])*.72,palette[i<8?4:3]);
    line(c,outerA[0]+(ax-outerA[0])*.25,outerA[1]+(ay-outerA[1])*.25,ax,ay,palette[0]);
    if (i%3===0) rect(c,(outerA[0]+bx)*.5,(outerA[1]+by)*.5,2,1,palette[4]);
  }
  for (const side of [-1,1]) {
    const px=x+r*side-(side<0?thickness:0);
    rect(c,px,capY,thickness,rise,palette[2]);
    rect(c,px+1,capY,2,rise,palette[3]);
    rect(c,px+thickness-2,capY,2,rise,palette[0]);
    for (let yy=capY+8; yy<y; yy+=9) {
      rect(c,px,yy,thickness,1,palette[0]);
      rect(c,px+1,yy+1,3+(seed(x,yy) & 1),1,palette[4]);
    }
    rect(c,px-2,y-4,thickness+4,5,palette[3]);
    rect(c,px-3,y+1,thickness+6,3,palette[0]);
  }
}

function stairs(c,x,y,dx,dy,count,width) {
  const endX=x+dx*count,endY=y+dy*count, left=x-width*.5,right=x+width*.5;
  const perspective=width*.08;
  poly(c,[[left-3,y+6],[right+6,y-3],[endX+width*.5+4,endY-10],
    [endX-width*.5-6,endY-3]],'#22222c');
  for (let i=count-1;i>=0;i--) {
    const xx=x+dx*i, yy=y+dy*i, t=i/count;
    const ax=xx-width*.5+perspective*t, bx=xx+width*.5-perspective*t, bevel=4;
    poly(c,[[ax,yy],[bx,yy-bevel],[bx+dx,yy+dy-bevel],
      [ax+dx,yy+dy]],i%3===1?'#80716b':'#71645f');
    line(c,ax,yy,bx,yy-bevel,'#413a3a');
    line(c,ax+1,yy-1,bx-2,yy-bevel-1,'#a29181');
    const offset=10+(seed(xx,yy)>>>9)%Math.max(1,Math.floor(bx-ax-20));
    line(c,ax+offset,yy-3,ax+offset+3,yy-2,'#655450');
  }
}

function paintedCircle(c,x,y,r,color) {
  let prev=[x+r,y];
  for (let i=1;i<=64;i++) {
    const a=i*Math.PI/32, next=[x+r*Math.cos(a),y+r*.78*Math.sin(a)];
    line(c,...prev,...next,color);
    prev=next;
  }
}

const pawPrint=[
  [-20,-3,6,8],[-11,-16,6,9],[4,-18,6,9],[17,-7,6,8],[0,10,15,10],
];
const pawRune=[
  [[0,0],[0,-8],[-3,-5]],
  [[-4,-8],[4,-8],[4,-5],[-4,-2],[-4,0],[4,0]],
  [[-4,-8],[4,-8],[4,-4],[-1,-4],[4,-4],[4,0],[-4,0]],
];

function recessedPaw(c,x,y,active){
  const palette=active?['#234438','#367655','#53a679','#a4dfae']:['#2c262d','#443336','#594044','#a1846b'];
  for (const [dx,dy,rx,ry] of pawPrint) {
    const px=x+dx,py=y+dy;
    poly(c,[[px-rx-1,py],[px-rx*.5,py-ry-1],[px+rx*.35,py-ry-1],[px+rx+1,py-2],
      [px+rx*.45,py+ry],[px-rx*.45,py+ry]],palette[0]);
    poly(c,[[px-rx+1,py-1],[px-rx*.41,py-ry+1],[px+rx*.28,py-ry+1],[px+rx-1,py-2],
      [px+rx*.39,py+ry-2],[px-rx*.42,py+ry-2]],palette[1]);
    line(c,px-rx*.47,py+ry-2,px+rx*.43,py+ry-2,palette[2]);
    line(c,px-rx*.44,py-ry+3,px+rx*.22,py-ry+3,palette[3]);
    if(active)rect(c,px-1,py-1,2,2,palette[3]);
  }
}

function paintPawPlatform(c){
  const {x,y}=pawChamber.platform.plan,{radius}=pawChamber.platform;
  pavingMedallion(c,x,y,radius,['#49434b','#625451','#75655d'],'#94816d');
  oval(c,x,y+1,35,28,'#41343a');
  oval(c,x,y,34,26,'#59433d');
  oval(c,x-1,y-2,30,23,'#634a42');
  for(let i=0;i<23;i++){
    const s=seed(x+i,y),angle=i*2.4,range=Math.sqrt((s&127)/127)*.97;
    const px=x+Math.cos(angle)*range*33,py=y+Math.sin(angle)*range*25;
    rect(c,px,py,1+((s>>>8)&3),1,i%3===0?'#806252':'#4d3b3a');
  }
  for(const [dx,dy] of [[-45,-14],[44,-14],[-43,25],[43,25]]){
    const px=x+dx,py=y+dy;
    rect(c,px-5,py-2,10,4,'#332e36');rect(c,px-4,py-2,8,1,'#a68c65');
    rect(c,px-2,py-1,4,2,'#887156');
  }
  recessedPaw(c,x,y,false);
}

function drawPawMarkLit(c,time){
  const {x,y}=pawChamber.platform.plan,beat=(1+Math.sin(time*3.3))*.5;
  glow(c,x,y,48,'100,215,142',.22+beat*.064);
  recessedPaw(c,x,y,true);
  c.save();
  c.globalAlpha*=.22+beat*.17;
  paintedCircle(c,x,y,32+beat*2,'#9de6a8');
  paintedCircle(c,x,y,43+beat*2,'#75ad83');
  for(let i=0;i<7;i++){
    const a=i*2.4+time*.23,range=18+((seed(i,x)>>>7)%15);
    rect(c,x+Math.cos(a)*range,y+Math.sin(a)*range*.76,1+(i%3===0?1:0),1,'#bcf0ba');
  }
  c.restore();
}

function pawDoorMarker(c,x,y,index,active){
  rect(c,x-7,y-3,14,12,'#34303a');rect(c,x-6,y-2,12,10,active?'#466759':'#59463e');
  rect(c,x-6,y-2,12,1,active?'#95be88':'#9f8163');
  const rune=pawRune[index],color=active?'#c1e9b5':'#c7aa83';
  for(let i=1;i<rune.length;i++)line(c,x+rune[i-1][0],y+7+rune[i-1][1],x+rune[i][0],y+7+rune[i][1],color);
}

function drawUnlockedPawDoor(c,door,index,time){
  const {x,y,rise,width}=door.art,r=width/2,cap=y-rise;
  const palettes=[['#233740','#37837d','#a3e1c7'],['#302d42','#736b9f','#c4c8ed'],['#3d302f','#a87855','#f0cf9c']];
  const [dark,mid,bright]=palettes[index];
  glow(c,x,y+4,width+19,index===0?'89,171,147':index===1?'150,139,213':'212,157,100',.25);
  c.save();
  c.beginPath();c.moveTo(x-r,y);
  for(let i=0;i<=12;i++){
    const a=Math.PI*i/12;
    c.lineTo(x-r*Math.cos(a),cap-r*.82*Math.sin(a));
  }
  c.lineTo(x+r,y);c.closePath();c.clip();
  rect(c,x-r,cap-r,width,rise+r,'#171924');
  const light=c.createLinearGradient(x,y-rise-11,x,y);
  light.addColorStop(0,'#151722');light.addColorStop(.55,dark);light.addColorStop(1,mid);
  rect(c,x-r,cap-r,width,rise+r,light);
  for(let i=0;i<5;i++){
    const yy=y-5-i*4,stepWidth=r*(1-i*.14);
    poly(c,[[x-stepWidth,yy],[x+stepWidth,yy],[x+stepWidth*.89,yy+2],[x-stepWidth*.92,yy+2]],i%2===0?dark:'#262632');
    line(c,x-stepWidth+1,yy+1,x+stepWidth-1,yy+1,i===0?bright:mid);
  }
  for(let i=0;i<11;i++){
    const s=seed(i,x),phase=(time*.7+i*.21)%1;
    const px=x-r+3+(s%(width-5)),py=y-5-phase*(rise-7);
    if((s&7)<5)rect(c,px,py,1,1+(i%4===0?1:0),i%3===0?bright:mid);
  }
  rect(c,x-r+2,y-rise-2,1,rise+1,mid);rect(c,x+r-3,y-rise-2,1,rise+1,mid);
  c.restore();
  arch(c,x,y,rise,width,rock,null);
  pawDoorMarker(c,x,y-6,index,true);
}

function paintChamberFloors(c) {
  paintPawPlatform(c);
  pavingMedallion(c,1544,211,72,['#3d404b','#2f3642','#484758'],'#896d44');
  for (const r of [19,42,65,71]) paintedCircle(c,1544,211,r,r===71?'#b29054':'#9a7951');
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4, radius=i%2===0?57:44;
    const px=1544+radius*Math.cos(a), py=211+radius*.78*Math.sin(a);
    const spread=.28;
    poly(c,[[1544,211],[1544+12*Math.cos(a-spread),211+12*Math.sin(a-spread)],
      [px,py],[1544+22*Math.cos(a+spread),211+22*Math.sin(a+spread)]],i%2===0?'#b99148':'#7f6741');
    line(c,1544,211,px,py,i%2===0?'#d4ad62':'#aa834c');
    rect(c,px-1,py-1,3,3,'#d1ac57');
  }
  oval(c,1544,211,7,6,'#231f2b');
  oval(c,1544,210,5,4,'#b99057');
  rect(c,1543,208,3,1,'#f0d18b');
}

function pavingMedallion(c,x,y,r,palette,inlay) {
  const point=(angle,depth)=>[x+Math.cos(angle)*depth,y+Math.sin(angle)*depth*.78];
  const rings=[11,r*.45,r*.74,r];
  oval(c,x,y,r+2,r*.78+2,'#292532');
  for (let i=0;i<rings.length-1;i++) {
    const start=rings[i], edge=rings[i+1], divisions=12+i*8;
    for(let j=0;j<divisions;j++){
      const a=j*Math.PI*2/divisions+i*.15, b=a+Math.PI*2/divisions, n=seed(i+x,j+y);
      poly(c,[point(a,start),point(a,edge-1),point((a+b)*.5,edge-1),
        point(b-.016,edge-1),point(b-.016,start)],palette[n%3]);
      line(c,...point(a,start),...point(a,edge-1),'#302c39');
      if(n%4===0)line(c,...point(a+.04,(start+edge)*.5),...point(a+.11,edge-3),inlay);
    }
  }
  paintedCircle(c,x,y,r,inlay);
}

const mineRail = [[1358,561],[1406,542],[1452,548],[1506,570],[1569,600],[1630,609],[1673,598]];
function rails(c) {
  let first=true;
  for (let i=1;i<mineRail.length;i++) {
    const [ax,ay]=mineRail[i-1],[bx,by]=mineRail[i];
    const dist=Math.hypot(bx-ax,by-ay), vx=(bx-ax)/dist, vy=(by-ay)/dist;
    if (first) {
      poly(c,[[ax-8,ay-9],[ax-5,ay+11],[ax+1,ay+10],[ax-1,ay-10]],'#312b31');
      first=false;
    }
    poly(c,[[ax+vy*10,ay-vx*10],[bx+vy*10,by-vx*10],[bx-vy*10,by+vx*10],
      [ax-vy*10,ay+vx*10]],'#342e325f');
    for (let s=3;s<dist;s+=10) {
      const x=ax+vx*s,y=ay+vy*s, n=seed(Math.round(x),Math.round(y));
      const wx=vy*11,wy=-vx*11;
      poly(c,[[x+wx,y+wy],[x-wx,y-wy],[x-wx+vx*4,y-wy+vy*4],
        [x+wx+vx*4,y+wy+vy*4]],n&1?'#5b4439':'#634a3b');
      line(c,x+wx,y+wy,x-wx,y-wy,'#92745c');
      if (n%2===0) gravel(c,x+wx+4,y+wy,5,n);
    }
    for (const o of [-6,6]) {
      line(c,ax,ay+o+2,bx,by+o+2,'#272630');
      line(c,ax,ay+o+1,bx,by+o+1,'#433e44');
      line(c,ax,ay+o,bx,by+o,'#7d7875');
    }
  }
}

const eastFacade = [
  [1720,477,39,48],[1775,431,44,49],[1835,398,45,49],
  [1893,373,48,49],[1953,358,48,47],[2007,337,46,43],
];
const goldStone=['#332633','#4f3b3c','#72594e','#99755a','#c69d70'];

function paintEntrances(c) {
  for (let i=0;i<eastFacade.length;i++) {
    const [x,y,h,w]=eastFacade[i],n=seed(x,y);
    const depth=h+18, width=w*.7;
    poly(c,[[x-width-5,y-6],[x-width-4,y-depth],[x-width*.3,y-depth-10],
      [x+width*.42,y-depth-9],[x+width+4,y-depth+1],[x+width,y-16],
      [x+width*.72,y-4],[x-width*.4,y+2]],'#35333f');
    for(let step=0;step<5;step++) {
      const xx=x-width+step*width*.45;
      rockFace(c,xx,y-depth+5+(seed(step,y)%6),11+(seed(step,x)%7),5+(n>>>step&3),n+step);
    }
  }
  for (const [x,y,h,w] of eastFacade) {
    arch(c,x,y,h,w,rock,'#282330');
    banner(c,x,y);
  }
  for (const [index,door] of pawChamber.doors.entries()) {
    const {x,y,rise,width:w,stone}=door.art;
    arch(c,x,y,rise,w,rock,stone);
    for(let i=0;i<6;i++){
      const n=seed(x,i), xx=x-w*.53+(n%9)-4, yy=y-(n>>>7)%24;
      gravel(c,xx,yy,4+(n>>>5&3),n);
    }
    pawDoorMarker(c,x,y-6,index,false);
  }
  arch(c,279,249,26,64,rock,'#31293b',false);
  for (const x of [266,289]) {
    line(c,x+2,204,x,248,'#292630');
    line(c,x+1,205,x-1,247,'#98765a');
  }
  for (let y=209;y<246;y+=7) {
    rect(c,265,y+1,29,2,'#694e42');
    rect(c,265,y,27,1,'#a48766');
  }
  arch(c,2076,311,58,68,goldStone,'#594137',false);
  for (let x=2056;x<2096;x+=8) {
    rect(c,x,257+(Math.abs(2076-x)>>2),7,50-(Math.abs(2076-x)>>2),x%3?'#47302e':'#593a31');
    rect(c,x,262,1,43,'#73513e');
  }
  for (const y of [273,294]) rect(c,2056,y,40,2,'#26232e');
  rect(c,2075,286,4,4,'#c69253');
  glow(c,2076,313,73,'208,138,67',.30);
}

function buildGround(scene) {
  const {gridWidth,gridHeight,step,left,bridge}=scene;
  const bitmap=surface(gridWidth*step,gridHeight*step), c=bitmap.getContext('2d');
  c.imageSmoothingEnabled=false;
  c.translate(-left,0);
  const distance=distanceToOpening(scene);
  paintContour(c,scene,distance);
  paintStoneFloor(c,scene);
  paintRockRim(c,scene,distance);
  paintWater(c,scene);
  paintChamberFloors(c);
  for (const [x,y,r,color] of roomLanterns) glow(c,x,y,r,color,.28);
  for (const [x,y] of torchSites) glow(c,x+5,y+4,68,'234,144,70',.25);
  paintRoots(c);
  paintBridge(c,bridge);
  rails(c);
  stairs(c,296,263,-3,-4,8,48);
  stairs(c,2024,380,4,-5,13,72);
  paintEntrances(c);
  return bitmap;
}

let ground;
export function drawHogwartsTunnelArtwork(c, scene) {
  ground ??= buildGround(scene);
  const {bounds,scale,left}=scene;
  const sx=bounds ? Math.max(0,Math.floor(bounds.left/scale)) : 0;
  const sy=bounds ? Math.max(0,Math.floor(bounds.top/scale)) : 0;
  const ex=bounds ? Math.min(ground.width,Math.ceil(bounds.right/scale)) : ground.width;
  const ey=bounds ? Math.min(ground.height,Math.ceil(bounds.bottom/scale)) : ground.height;
  if (sx>=ex || sy>=ey) return;
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(ground,sx,sy,ex-sx,ey-sy,sx*scale,sy*scale,(ex-sx)*scale,(ey-sy)*scale);
  c.scale(scale,scale);
  c.translate(-left,0);
  if(scene.pawState&&ex+left>520&&sx+left<710&&ey>80&&sy<278){
    if(scene.pawState.pawActive)drawPawMarkLit(c,scene.time);
    for(const [index,door] of pawChamber.doors.entries())if(scene.pawState.open?.[index])
      drawUnlockedPawDoor(c,door,index,scene.time);
  }
  for (const [x,head,width,base] of falls) {
    if (x+width+28<sx+left || x-24>ex+left || base+9<sy || head>ey) continue;
    const t=scene.time*41;
    for (let n=0;n<12;n++) {
      const grain=seed(n,x), y=head+13+(t+(grain&255))%(base-head-15);
      // Animated streaks stay behind the suspension deck.
      if (y > 465 && y < 548 && x < 1030) continue;
      rect(c,x+(grain>>>10)%width*.71,y,1+(grain>>>5&1),3+(grain>>>6&7),'#80c8cb');
    }
    for (let n=0;n<8;n++) {
      const offset=(n+scene.time*5)%8, grain=seed(x,n);
      rect(c,x+width*.45+(offset-4)*(3+(grain&3)),base+offset*.9,3,1,'#7fc8c6');
    }
  }
  c.restore();
}

export function drawHogwartsTunnelWadeRipples(c,actor,time){
  const drift=actor.moving?.8:.49,phase=(time*drift+(Number(actor.id)||0)*.17)%1;
  const span=Math.round(8+phase*7),x=actor.x,y=actor.y;
  c.save();
  c.globalAlpha*=.56*(1-phase*.73);
  rect(c,x-span,y-1,5,1,'#a6d9c6');rect(c,x+span-4,y-1,5,1,'#a6d9c6');
  rect(c,x-span+2,y+3,6,1,'#6fb1b0');rect(c,x+span-6,y+3,5,1,'#6fb1b0');
  rect(c,x-4,y+4,8,1,'#aad8c1');
  if(actor.moving&&phase<.43){
    const sx=x-actor.faceX*6,sy=y-actor.faceY*5;
    rect(c,sx-4,sy-4,2,2,'#b8e0d5');rect(c,sx+3,sy-1,1,2,'#9ed4cb');
  }
  c.restore();
}

function torch(c,x,y,time) {
  const flicker=Math.floor(time*12+x*.23)%4;
  const wall = seed(x,y)%3===0, top=y-(wall?20:17);
  if (wall) {
    poly(c,[[x-7,y-14],[x-3,y-18],[x+1,y-17],[x+2,y-8],
      [x-1,y-5],[x-6,y-6]],'#2e2932');
    line(c,x-6,y-13,x-4,y-16,'#6a5550');
    line(c,x-3,y-9,x+2,top-1,'#6f5144');
  } else {
    oval(c,x+1,y,5,2,'#201e2b99');
    rect(c,x-2,y-16,4,17,'#31272c');
    rect(c,x-1,y-15,2,14,'#77604d');
    line(c,x-3,y-1,x+3,y-1,'#403039');
  }
  poly(c,[[x-5,top-1],[x+5,top-1],[x+3,top+3],[x-2,top+3]],'#70513e');
  rect(c,x-5,top-2,9,1,'#b48a5c');
  poly(c,[[x-4,top-3],[x-3,top-9],[x-1,top-13-flicker],[x+1,top-8],
    [x+3,top-7-(flicker&1)*3],[x+4,top-3]],'#b96138');
  poly(c,[[x-2,top-3],[x-2,top-7],[x,top-10-(flicker&1)],[x+2,top-6],[x+2,top-3]],'#ffc274');
  rect(c,x-1,top-6,2,3,'#ffedb2');
  if(flicker!==3)rect(c,x+(flicker-1)*2,top-16-flicker,1,1,'#dd9c62');
}

function bookshelf(c,x,y,w,h) {
  const top=y-h;
  poly(c,[[x-6,y-2],[x+w+5,y-3],[x+w+8,y+1],[x+w,y+4],[x+2,y+3]],'#221f296e');
  poly(c,[[x,top],[x+w-1,top],[x+w+3,top-4],[x+4,top-4]],'#7f604e');
  poly(c,[[x+w-1,top],[x+w+3,top-4],[x+w+3,y-5],[x+w-1,y]],'#34272a');
  rect(c,x,top,w-1,h,beam[1]);
  for (let level=0;level<3;level++) {
    const ty=top+4+level*(h-4)/3;
    rect(c,x+3,ty,w-7,10,'#28242d');
    rect(c,x+4,ty+3,w-9,6,'#3b2b31');
    for (let xx=x+5;xx<x+w-5;) {
      const n=seed(xx,ty), rw=Math.min(2+(n>>>4&1),x+w-4-xx), rh=3+(n>>>8&7)*.7;
      if(n%11===0) {
        rect(c,xx,ty+6,Math.min(5,x+w-4-xx),2,'#7a5948');
        rect(c,xx,ty+8,Math.min(6,x+w-4-xx),1,'#baa07b');
        xx+=6;
        continue;
      }
      rect(c,xx,ty+9-rh,rw,rh,['#846b52','#54716d','#714d59','#91754c','#828c77'][n%5]);
      if (rh>5) rect(c,xx,ty+11-rh,rw,1,'#b6a183');
      if (rw>2) rect(c,xx+rw-1,ty+9-rh,1,rh,'#30263180');
      xx+=rw+1;
    }
    rect(c,x,ty+9,w-1,2,'#8b6348');
    rect(c,x,ty+11,w-1,1,'#3d2c32');
  }
  rect(c,x-2,top-1,w+3,2,'#9e7759');
  rect(c,x,top+2,2,h-4,'#89664e');
  rect(c,x+w-3,top+1,2,h-2,'#4e3634');
  rect(c,x-1,y-2,5,3,'#473235');
  rect(c,x+w-5,y-2,5,3,'#3b2b33');
}

function banner(c,x,y) {
  const top=y-41;
  rect(c,x-11,top,22,2,'#be9a60');
  poly(c,[[x-9,top+2],[x+9,top+2],[x+9,y-8],[x,y-4],[x-9,y-8]],'#472838');
  line(c,x-7,top+3,x-7,y-9,'#b08a52');
  line(c,x+7,top+3,x+7,y-9,'#826242');
  poly(c,[[x,top+9],[x+5,top+16],[x,top+22],[x-5,top+16]],'#ca9d54');
  rect(c,x-1,top+14,3,4,'#e0bc73');
}

function mineSupport(c,x,y) {
  const feet=[x-17,x+16], n=seed(x,y), rise=33+(n&7);
  poly(c,[[x-23,y-rise-2],[x+21,y-rise-5],[x+23,y-rise-1],
    [x+20,y-rise+5],[x-21,y-rise+5]],'#2e2630');
  poly(c,[[x-22,y-rise-2],[x+20,y-rise-5],[x+18,y-rise-2],[x-19,y-rise+1]],'#9a714f');
  poly(c,[[x-20,y-rise+1],[x+20,y-rise-2],[x+18,y-rise+4],[x-20,y-rise+4]],'#704f3d');
  for (const [side,xx] of feet.entries()) {
    const tilt=side?2:-2, beamTop=xx+tilt;
    poly(c,[[beamTop-3,y-rise+1],[beamTop+3,y-rise],[xx+3,y],[xx-4,y]],'#342936');
    poly(c,[[beamTop-2,y-rise],[beamTop+1,y-rise],[xx+1,y-2],[xx-3,y-2]],'#876248');
    line(c,beamTop,y-rise+9,beamTop-tilt*.75,y-5,'#654936');
    line(c,beamTop,y-rise+10,beamTop+(side?-9:9),y-rise+4,'#694c3a');
    rect(c,beamTop-3,y-rise+16,6,2,'#79716a');
    rect(c,beamTop,y-rise+17,1,1,'#c0a787');
    rect(c,xx-5,y-2,9,3,'#3b342f');
  }
}

const fixtures = [
  [279,249,c=>arch(c,279,249,26,64,rock,null)],
  [1504,122,c=>bookshelf(c,1474,122,59,38)], [1574,113,c=>bookshelf(c,1544,113,61,38)],
  [1629,150,c=>bookshelf(c,1610,150,37,41)], [1653,192,c=>bookshelf(c,1643,192,20,41)],
  [1643,235,c=>bookshelf(c,1631,235,24,41)], [1416,179,c=>bookshelf(c,1402,179,29,40)],
  [1454,510,c=>mineSupport(c,1454,510)], [1509,507,c=>mineSupport(c,1509,507)],
  [2076,311,c=>arch(c,2076,311,58,68,goldStone,null)],
];

const mineralColors = {
  stalagmite: [ink,'#4d4150','#796374','#9a8690'],
  cyan: ['#17283a','#236278','#4596a9','#96d4cf'],
  violet: ['#301c42','#643b85','#9550b5','#e7a4df'],
};

function mineral(c,x,y,height,palette) {
  const w=height*.40;
  poly(c,[[x-w-3,y],[x-w*.61,y-4],[x-w*.12,y-6],[x+w*.61,y-3],
    [x+w+2,y+1],[x+w*.36,y+4],[x-w*.36,y+4]],'#282735');
  for (const [xx,hh,ww,lean] of [[x-w*.55,height*.52,w*.34,-4],[x+w*.57,height*.66,w*.39,6],[x,height,w*.50,-2]]) {
    const tip=xx+lean, top=y-hh;
    poly(c,[[xx-ww,y],[xx-ww+1,top+hh*.3],[tip-2,top+3],[tip+2,top],
      [xx+ww-1,top+hh*.32],[xx+ww,y]],palette[0]);
    poly(c,[[xx-ww+2,y-2],[xx-ww+3,top+hh*.32],[tip,top+3],[xx+1,y-2]],palette[2]);
    poly(c,[[tip,top+3],[xx+ww-3,top+hh*.32],[xx+ww-2,y-2],[xx+1,y-2]],palette[1]);
    line(c,tip-1,top+5,xx-3,top+hh*.64,palette[3]);
    if(hh>18)line(c,xx-ww+3,top+hh*.45,xx+1,y-3,palette[1]);
  }
  for(const [dx,dy,z] of [[-w*.77,1,4],[w*.39,3,5],[w*.67,1,2]]) {
    poly(c,[[x+dx-z,y+dy],[x+dx-1,y+dy-z],[x+dx+z,y+dy]],palette[1]);
    rect(c,x+dx,y+dy-z+1,z*.55,1,palette[3]);
  }
}

function mushrooms(c,x,y,size) {
  for (const [dx,dy,w,h,tilt] of [[-size*.3,0,6,10,2],[size*.12,1,7,13,-2],
    [size*.37,3,4,6,1],[-size*.12,4,3,4,-1]]) {
    const cx=x+dx, foot=y+dy, cap=foot-h, ax=cx+tilt;
    oval(c,cx,foot,w*.72,1.8,'#2b454d');
    poly(c,[[cx-1,foot],[cx,foot-4],[ax-1,cap],[ax+1,cap],[cx+2,foot]],'#85aca0');
    poly(c,[[ax-w,cap],[ax-w*.67,cap-3],[ax-w*.24,cap-5],[ax+w*.46,cap-5],
      [ax+w*.83,cap-3],[ax+w,cap],[ax+w*.48,cap+2],[ax-w*.39,cap+2]],'#366b79');
    poly(c,[[ax-w+1,cap-1],[ax-w*.43,cap-4],[ax+w*.27,cap-5],[ax+w*.64,cap-2],
      [ax+w*.35,cap],[ax-w*.38,cap]],'#5eafae');
    rect(c,ax-1,cap-3,2,1,'#bce2c8');
  }
}

const minerals = [
  ['stalagmite',773,453,30],['stalagmite',807,414,32],['stalagmite',817,667,42],
  ['stalagmite',870,685,56],['stalagmite',985,692,32],['cyan',1048,644,32],
  ['cyan',1225,375,37],['cyan',1251,368,30],['cyan',1097,308,25],
  ['violet',1579,548,40],['violet',1600,551,47],['violet',1613,555,29],
  ['stalagmite',1372,549,13],['stalagmite',580,274,11],['stalagmite',637,269,15],
];

export function drawTunnelSubjects(time, left, scale, bridge, bounds) {
  const subject=(y,paint)=>({depth:y*scale,paint(c){
    c.save();
    c.scale(scale,scale);
    c.translate(-left,0);
    paint(c);
    c.restore();
  }});
  const visible = (x,y) => !bounds || (x-left+76)*scale >= bounds.left &&
    (x-left-76)*scale <= bounds.right && (y+16)*scale >= bounds.top && (y-124)*scale <= bounds.bottom;
  const subjects = [];
  for (const [x,y,paint] of fixtures) {
    if (!visible(x,y)) continue;
    let bitmap=fixtureRasters.get(paint);
    if (!bitmap) {
      bitmap=surface(152,140);
      const pen=bitmap.getContext('2d');
      pen.translate(76-x,124-y);
      paint(pen);
      fixtureRasters.set(paint,bitmap);
    }
    subjects.push(subject(y,c=>c.drawImage(bitmap,x-76,y-124)));
  }
  subjects.push(
    ...minerals.filter(([,x,y])=>visible(x,y)).map(([kind,x,y,size])=>subject(y,c=>mineral(c,x,y,size,mineralColors[kind]))),
    ...[[998,164,33],[1031,163,31],[1165,319,24]].filter(([x,y])=>visible(x,y)).map(([x,y,size])=>subject(y,c=>mushrooms(c,x,y,size))),
    ...torchSites.filter(([x,y])=>visible(x,y)).map(([x,y])=>subject(y,c=>torch(c,x,y,time))),
  );
  for (const [i,[x,y,r]] of bridge.slice(1).entries()) {
      const [ax,ay,ar]=bridge[i], end=y+r-4, start=ay+ar-4;
      if (!visible((ax+x)/2,(start+end)/2)) continue;
      subjects.push(subject((start+end)/2,c=>{
        railSpan(c,ax,start,x,end,true);
        if (i===bridge.length-2) post(c,x,end,13);
      }));
  }
  return subjects;
}

const fixtureRasters = new Map();
