import {shieldFace} from './shield-faces.mjs';
// Compact silhouettes and glyphs for Studio, small loot, and legacy rigs.
// Ramps run from recessed field through lit field, rim shadow, metal and glint.
const designs = {
  starter_shield: [
    [5,7,8,8,8,8,8,8,8,7,7,6,5,4,3,1,0],
    '34382b 65703c 96a054 70442d b8793e edbb6a fff2ba',
    ['...+...','..+*+..','.+*o*+.','+*ooo*+','.+*o*+.','..+++..','...+...']],
  shield: [
    [2,5,7,8,8,8,8,8,8,8,8,7,7,6,5,4,3,1,0],
    '163932 296049 52845a 804629 cf8843 f7c775 fff3bf',
    ['....@....','...***...','..**+*+..','....*....','..**+*+..','.**.*.++.', '....*....','..**+*+..','.**.+.++.','....+....','....+....']],
  coffin_lid_shield: [
    [3,4,5,6,7,8,8,8,8,7,7,7,6,6,6,5,5,5,5,4,4],
    '452831 896143 bf7943 3c414e 8e9895 c3c9bb ffe7ae',
    ['..+++..','.+***+.','.*#*#*.','.+***+.','..+o+..','..+o+..','...+...']],
  iron_shield: [
    [1,4,7,8,8,8,8,8,8,8,7,7,6,6,5,4,4,3,2,1,0],
    '283348 455975 708ba0 414154 87959f c6d4ce fffae0',
    ['....*....','...**+...','...**+...','...**+...','*..**+..*','+**@@@**+','..+@@@+..','...*++...','...*++...','....*....','....*....','....+....','....+....']],
  moon_shield: [
    [3,5,6,7,8,8,9,9,9,9,9,9,9,8,8,7,6,5,3],
    '211d4c 383477 5455a3 4b5394 839ce2 a0efff f0ffff',
    ['....***....','..**+......','.**+....*..','.**....*@*.','***.....*..','***........','***+.......','.+**+....*.','.+****++*+.','..++****+..','....+++....']],
  sun_shield: [
    [1,4,7,9,9,9,9,9,9,9,9,9,8,8,7,6,5,4,3,1,0],
    '571d31 a33524 de5420 993c17 f19420 ffd452 fffbcc',
    ['.....*.....','.*...*...*.','..*.+++.*..','...+***+...','..+**@**+..','**+*@@@*+**','..+**@**+..','...+***+...','..*.+++.*..','.+...*...+.','.....*.....','.....+.....']],
  waykeeper_shield: [
    [2,4,5,6,7,7,8,8,8,8,8,7,7,6,5,4,2],
    '10343a 12615f 389882 845331 d59047 ffda83 fffdd1',
    ['....*....','...**+...','...**+...','..**@++..','**+@@@+**','..++@**..','...+**...','...+**...','....*....']],
  bastion_shield: [
    [3,7,9,9,9,9,9,9,9,9,9,9,9,9,9,8,7,6,4,2,0],
    '152536 304258 506e80 373f52 83969f c3d3cf fff3ce',
    ['**..***..**','**..***..**','***********','.+*******+.','..*+++++*..','..*+@@@+*..','..*+@#@+*..','..*+@#@+*..','..*++#++*..','..*+++++*..','.*********.','.+++++++++.']],
};
export const shieldIds=Object.freeze(Object.keys(designs));
const cache = new Map();
function build(id,d,blocking,curved) {
  const [rows,ramp,mark]=designs[id] || designs.shield;
  const [deep,base,lit,low,rim,high,shine]=ramp.split(' ').map(v=>'#'+v);
  const ink=id==='coffin_lid_shield'?'#352c27':'#201c29', h=rows.length, middle=Math.floor(h/2);
  const symbols={'#':ink,'+':rim,'*':high,'@':id==='bastion_shield'?'#62e4e1':shine,o:lit};
  const rear=d>=3&&d<=5, edge=d===2||d===6, dir=d<4?-1:1;
  const wood=['starter_shield','shield','coffin_lid_shield'].includes(id);
  const spans=[];
  function put(x,y,color){
    const last=spans.at(-1);
    if(last&&last[3]===color&&last[1]===y&&last[0]+last[2]===x)last[2]++;
    else spans.push([x,y,1,color]);
  }
  function face(x,y){
    const a=Math.abs(x),v=y-middle;
    const dist=Math.min(rows[y]-a,y,h-1-y,1+Math.max(-1,(rows[y-1]??0)-a),1+Math.max(-1,(rows[y+1]??0)-a));
    if(dist<=0)return ink;
    if(dist===1&&x>0&&v>=-2)return v===2?high:rim;
    if(dist===1&&x>0&&v< -2&&y>1)return low;
    if(dist===1)return y===1||x<0&&y<6||blocking&&y<5?shine:x+v<0?high:low;
    if(dist===2)return a>=4&&(y===5||y===middle+2)?shine:x+v<0?rim:deep;
    if(rear){
      if(Math.abs(v)===3)return a===2?high:low;
      if(a<=1&&Math.abs(v)<3)return x===0?'#ba804e':ink;
      return x%4===0?'#3e2930':x<0?'#86543a':'#624735';
    }
    const row=mark[v+Math.floor(mark.length/2)];
    const glyph=row?.[x+Math.floor(row.length/2)];
    if(symbols[glyph])return symbols[glyph];
    if(id==='coffin_lid_shield'){
      if(y===5||y===15)return a===3?shine:rim;
      if(y===6||y===16)return low;
      if(a===2)return deep;
      return x<0?lit:base;
    }
    if(id==='iron_shield'&&a===3&&v<0)return deep;
    if(wood&&a%4===2)return deep;
    if(id==='bastion_shield'&&a===6)return rim;
    return x>3||v>5?deep:x<0&&v<3?lit:base;
  }
  for(let y=0;y<h;y++){
    const half=rows[y],v=y-middle;
    if(edge){
      const bow=curved?Math.round(half*.32):0;
      for(let x=-1;x<=1;x++){
        const color=y===0||y===h-1||x===-dir?ink:x===0?(v<0?high:rim):v===-4||v===3?shine:low;
        put(x+dir*bow,v,color);
      }
      if(curved&&Math.abs(v)<=3){
        put(0,v,ink);
        put(dir,v,Math.abs(v)===3?shine:low);
        put(dir*(bow+2),v,Math.abs(v)<2?high:ink);
      }
      continue;
    }
    const width=d%2?Math.round(half*.72):half;
    if(d%2)put(-dir*(width+1),v,low);
    for(let x=-width;x<=width;x++)put(x,v,face(width?Math.round(x*half/width):0,y));
  }
  return spans;
}
export function paintShield(c,id,anchor,d=0,blocking=false,scale=1,tint=null,curved=false,lean=0){
  if(curved&&designs[id]&&scale===1){
    const ox=Math.round(anchor.x),oy=Math.round(anchor.y);
    // Composite once at integer coordinates. Individual half-unit rectangles
    // leave translucent seams after the explorer's camera transform.
    if(c.drawImage&&c.canvas&&typeof document!=='undefined'){
      const image=equippedBitmap(id,d,blocking,tint,lean);
      c.drawImage(image,ox-14,oy-12,28,24);
    }else{
      for(const [x,y,w,color] of faceSpans(id,d,blocking)){
        c.fillStyle=tint?tint(color):color;
        c.fillRect(ox+(x+Math.round(y*lean))*.5,oy+y*.5,w*.5,.5);
      }
    }
    return;
  }
  const key=id+':'+d+':'+!!blocking+':'+curved;
  if(!cache.has(key))cache.set(key,build(id,d,blocking,curved));
  const ox=Math.round(anchor.x),oy=Math.round(anchor.y);
  for(const [x,y,w,color] of cache.get(key)){
    c.fillStyle=tint?tint(color):color;
    c.fillRect(ox+(x+Math.round(y*lean))*scale,oy+y*scale,w*scale,scale);
  }
}
// Precompute scanlines so that the inventory face and its foreshortened
// equipment views never need to sample a canvas during play.
function faceSpans(id,d,blocking){
  const key=id+'/face/'+d+'/'+!!blocking;
  if(cache.has(key))return cache.get(key);
  const ramp=designs[id][1],face=shieldFace(id,ramp),spans=[];
  const colors=ramp.split(' ').map(hex=>'#'+hex);
  const cosine=Math.cos(d*Math.PI/4),sine=-Math.sin(d*Math.PI/4);
  const inside=cosine<0,dir=sine<0?-1:1;
  const edge=Math.abs(cosine)<.15,angle=Math.abs(sine)>.1;
  const lip=Math.round(4*Math.abs(sine)),rimSide=inside?dir:-dir;
  const [deep,,,low,rim,high,shine]=colors;
  const ink=id==='coffin_lid_shield'?'#352c27':'#201c29';
  function backing(x,y,w){
    const a=Math.abs(x),v=Math.abs(y);
    if(a>=w-2||!face[24+x+(24+y-3)*48]||!face[24+x+(24+y+3)*48])return null;
    if(v<=7&&a<=3)return a===3?ink:x<0?'#be8453':'#704332';
    if(v>=5&&v<=8)return a===6&&v===6?shine:v===5?rim:v===8?ink:low;
    if(a===10)return deep;
    return a%6===3?'#412c2b':x<0?'#98613b':'#624735';
  }
  for(let y=-24;y<24;y++){
    const row=24+(y+24)*48;
    let w=0;
    while(w<23&&face[row+w+1])w++;
    if(!face[row])continue;
    if(edge){
      const bow=dir*Math.round(w*.31);
      spans.push([bow-2,y,5,ink]);
      if(w>2)spans.push([bow-1,y,3,y<0?high:rim]);
      if(Math.abs(y)<7&&Math.abs(bow)>2){
        spans.push([dir>0?0:bow+2,y,Math.abs(bow)-1,Math.abs(y)===6?high:low]);
        spans.push([dir>0?bow+2:bow-4,y,3,Math.abs(y)<4?rim:ink]);
      }
      continue;
    }
    const width=Math.round(w*Math.abs(cosine));
    const bow=Math.round(sine*w*.11);
    if(angle&&lip){
      const start=bow+(rimSide===1?width+1:-width-lip);
      spans.push([start,y,lip,ink]);
      if(lip>=2)spans.push([start+(rimSide===1?0:1),y,lip-1,Math.abs(y)===7?high:y<0?rim:low]);
    }
    for(let x=-width;x<=width;x++){
      const u=width?Math.round(x*w/width):0;
      const color=(inside?backing(u,y,w):null)??face[row+u];
      const tint=blocking&&y< -7&&color===colors[5]?colors[6]:color;
      const last=spans.at(-1);
      if(last&&last[1]===y&&last[0]+last[2]===x+bow&&last[3]===tint)last[2]++;
      else spans.push([x+bow,y,1,tint]);
    }
  }
  cache.set(key,spans);
  return spans;
}
export function shieldIcon(c,id,size=24){
  if(size===48){
    for(const [x,y,w,color] of faceSpans(id,0,false)){
      c.fillStyle=color;
      c.fillRect(x+24,y+24,w,1);
    }
  }else paintShield(c,id,{x:size/2,y:size/2},0,false,size/24);
}

const equipped=new Map();
function equippedBitmap(id,d,blocking,tint,lean){
  const tilt=Math.round(lean*16);
  const key=[id,d,!!blocking,tint?.('#ffffff'),tint?.('#000000'),tilt].join('/');
  if(equipped.has(key))return equipped.get(key);
  const image=document.createElement('canvas');
  image.width=56;image.height=48;
  const c=image.getContext('2d');
  for(const [x,y,w,color] of faceSpans(id,d,blocking)){
    c.fillStyle=tint?tint(color):color;
    c.fillRect(28+x+Math.round(y*tilt/16),24+y,w,1);
  }
  if(equipped.size>=256)equipped.delete(equipped.keys().next().value);
  equipped.set(key,image);
  return image;
}

// Outward normal in eighth-turns. The carrying wrist turns out; a raised
// shield squares toward the attack. Project that same normal for depth and grip.
export function shieldFacing(d,side,blocking,hand,elbow){
  const view=(d+8+(side==='L'?1:-1)*(blocking ? .25 : .5))%8;
  const angle=view*Math.PI/4,depth=Math.cos(angle),across=-Math.sin(angle);
  const lean=blocking?-.055*across:Math.max(-.16,Math.min(.16,(elbow.x-hand.x)*.023));
  return {view,depth,lean,center:{x:hand.x+across*2.6,y:hand.y+depth*.55}};
}
