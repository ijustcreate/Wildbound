import {eastShore,beaconIslet,COTTAGE_JETTY,BRINEBELL,BRINEBELL_ROADS,brinebellAt,brinebellRoadDistance,brinebellSurface,surveyPoint,townScale,brinebellPlacementClear} from './brinebell-layout.mjs';
import {shore} from './brinebell-survey.mjs';
import {BRINEBELL_REFERENCE as frame} from './brinebell-reference-plan.mjs';
import {raster,workshop,noise,stone,timber,leaf} from './brinebell-pixel-workshop.mjs';
import {drawForestTree,forestTreeForm,treeStructure} from './forest-tree-art.mjs';

const size=208,pixel=2,chunks=new Map();
const coastline=shore.map(([u,v])=>surveyPoint(u,v));
const stroke=(c,line,color,width)=>{c.beginPath();for(const [i,p] of line.entries())i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);c.lineWidth=width;c.strokeStyle=color;c.lineJoin='round';c.lineCap='round';c.stroke();};
function cobbles(c,b,x,y,w,h,shade){
 b.r(x,y,w,h,'#8d8065');b.r(x+1,y,w-2,h-1,shade);b.r(x+2,y,Math.max(1,w-5),1,'#d4c1a0');
}
function groundChunk(col,row){
 const X=col*size,Y=row*size;
 return raster(size*pixel,size*pixel,c=>{
  c.scale(pixel,pixel);
  const b=workshop(c),wx=x=>frame.x+(X+x)*pixel,wy=y=>frame.y+(Y+y)*pixel;
  c.save();
  // Terrain continues through the playable survey. Pixel clusters use world coordinates at seams.
  for(let y=0;y<size;y+=2)for(let x=0;x<size;x+=2){
   const worldX=wx(x),worldY=wy(y);if(!brinebellAt(worldX,worldY))continue;
   const land=brinebellSurface(worldX,worldY),n=noise(X+x,Y+y),patch=(Math.sin((X+x)*.029+(Y+y)*.033)+Math.cos((Y+y)*.06))*.5;
   const dry=land==='grass',sand=dry&&worldX<frame.x+510&&worldY>frame.y+1280&&worldY>frame.y+1515-(worldX-frame.x)*.42;
   // Let native forest, beach and water materials show through the town wash.
   if(!dry)continue;
   const edge=Math.min(X+x,Y+y,frame.w/pixel-X-x,frame.h/pixel-Y-y);
   c.globalAlpha=Math.min(1,edge/82)*(sand?.6:.22);
   const pal=sand?['#ac936c','#cbb185','#d4bc93','#e4ce9e']:['#6e8049','#79894e','#849254','#909951'];
   b.r(x,y,2,2,pal[Math.max(0,Math.min(3,Math.floor(1.55+patch*.9+(n-.5)*1.25)))]);
   if(n>.97){b.r(x,y-2,1,3,sand?stone[3]:leaf[2]);b.r(x+1,y,2,1,sand?stone[4]:leaf[3]);}

  }
  c.restore();
  // Lay individual blades and mineral glints on the same world grid as the explorer.
  c.save();c.scale(1/pixel,1/pixel);
  for(let y=1;y<size*pixel;y+=4)for(let x=1;x<size*pixel;x+=5){
   const u=frame.x+X*pixel+x,v=frame.y+Y*pixel+y,n=noise(X*pixel+x,Y*pixel+y,37);
   if(n<.85||!brinebellAt(u,v,-24))continue;
   const land=brinebellSurface(u,v);
   if(land==='grass'){if(n>.92){c.fillStyle='#9da35e';c.fillRect(x,y,1,3);c.fillRect(x+1,y-1,1,1);}}
   else if(land==='shallow'&&n>.996){
    c.fillStyle='#56887b';c.fillRect(x-1,y,7,2);c.fillRect(x+1,y-2,4,2);
    c.fillStyle='#8db396';c.fillRect(x,y-1,5,1);c.fillStyle='#b3c6a1';c.fillRect(x+2,y-2,2,1);
   }
   else if(n>.945){c.fillStyle=land==='shallow'?'#a4c9ab':'#54979a';c.fillRect(x,y,3,1);}
  }c.restore();
  const local=p=>({x:(p.x-frame.x)/pixel-X,y:(p.y-frame.y)/pixel-Y});
  for(const edge of [coastline,beaconIslet,eastShore]){
   const coast=edge.map(local);
   if(edge===beaconIslet)stroke(c,coast,'#b8c9ac',4);
   for(let i=1;i<coast.length;i++){
    const a=coast[i-1],z=coast[i],n=Math.ceil(Math.hypot(z.x-a.x,z.y-a.y)/7);
    for(let j=0;j<n;j++){const x=a.x+(z.x-a.x)*j/n,y=a.y+(z.y-a.y)*j/n,s=noise(i,j);
     if(x<-15||x>size+15||y<-15||y>size+15)continue;
     if(edge===coastline&&i>6&&i<17)continue;
     if(edge!==beaconIslet){
      if(s<.4||wy(y)<frame.y+100)continue;
      const land=brinebellSurface(wx(x),wy(y));
      if(![[-10,0],[10,0],[0,-10],[0,10]].some(([dx,dy])=>(brinebellSurface(wx(x+dx),wy(y+dy))==='grass')!==(land==='grass')))continue;
     }
     const r=edge===beaconIslet?3+s*5:1+s*4;b.poly([[x-r,y],[x-r*.6,y-r*.7],[x+1,y-r],[x+r*.7,y-2],[x+r,y+2],[x+2,y+5],[x-r*.6,y+3]],stone[1]);
     b.poly([[x-r+1,y],[x-r*.5,y-r*.65],[x+1,y-r+1],[x+r*.6,y-2],[x,y+1]],s>.6?leaf[2]:stone[3]);
    }
   }
  }

  const roads=BRINEBELL_ROADS.map(path=>path.map(local));
  for(const road of roads)stroke(c,road,'#888468',23);
  for(const road of roads)stroke(c,road,'#c8b693',20);
  for(const road of roads)stroke(c,road,'#bca27c',14);
  const center=local(BRINEBELL);
  b.oval(center.x,center.y,58,51,'#b9aa90');
  for(let y=-5;y<size+5;y+=4){
   const globalRow=Math.floor((Y+y)/4);
   for(let x=-10+(globalRow%2)*4;x<size+6;x+=8){
    const wx0=wx(x),wy0=wy(y),dist=brinebellRoadDistance(wx0,wy0);
    if(dist>24)continue;
    const s=noise(X+x,Y+y,7),rad=Math.hypot(x-center.x,(y-center.y)*1.12);
    if(rad<58)cobbles(c,b,x,y,7,4,s>.5?'#b5a388':'#c0ae91');
    else if(dist>16&&dist<21)cobbles(c,b,x,y,4,3,s>.5?'#b5a388':'#c0ae91');
    else if(s>.65){b.r(x,y,3+s*2,1,'#cbb28c');if(s>.88)b.r(x+1,y+1,3,1,'#a48d6d');}
   }
  }
  b.ring(center.x,center.y,53,47,'#e0cbab',2);b.ring(center.x,center.y,32,28,'#d4bd98',2);
  b.oval(center.x,center.y,22,17,leaf[1]);for(let i=0;i<28;i++){const a=i*Math.PI/14;b.blossom(center.x+Math.cos(a)*22,center.y+Math.sin(a)*16,i%3?'#e0b9bd':'#eac781',3);}
  const q=local(surveyPoint(145,498));
  for(let j=0;j<3;j++)for(let i=0;i<92;i++){const x=q.x+i*8-(j%2)*4,y=q.y+j*4+Math.sin(i*.18)*1.4;if(x<-12||x>size+8||y<-8||y>size+4)continue;cobbles(c,b,x,y,9,4,stone[j===0?3:2]);}
  for(const [u,v,w,h] of [COTTAGE_JETTY,[191,482,38,80],[419,484,46,87]]){
   const p=local(surveyPoint(u,v)),W=w*townScale/pixel,H=h*townScale/pixel;
   if(p.x>size||p.x+W<0||p.y>size||p.y+H<0)continue;
   b.r(p.x,p.y,W,H,timber[1]);
   for(let j=0;j<H;j+=6){b.r(p.x+2,p.y+j,W-4,5,j%4?timber[3]:timber[2]);b.r(p.x+6,p.y+j+1,W*.45,1,timber[4]);for(const dx of [4,W-6])b.r(p.x+dx,p.y+j+2,1,1,timber[0]);}
   for(let j=3;j<H;j+=23)for(const dx of [0,W]){b.r(p.x+dx-2,p.y+j,5,9,timber[1]);b.oval(p.x+dx,p.y+j,3,2,timber[4]);}
  }
 });
}
export function drawHarborGround(c,bounds){
 const loX=Math.max(-2,Math.floor((bounds.left-frame.x)/(size*pixel))),hiX=Math.min(8,Math.floor((bounds.right-frame.x)/(size*pixel)));
 const loY=Math.max(-2,Math.floor((bounds.top-frame.y)/(size*pixel))),hiY=Math.min(5,Math.floor((bounds.bottom-frame.y)/(size*pixel)));
 c.save();c.imageSmoothingEnabled=false;
 for(let j=loY;j<=hiY;j++)for(let i=loX;i<=hiX;i++){const key=i+','+j;if(!chunks.has(key))chunks.set(key,groundChunk(i,j));c.drawImage(chunks.get(key),frame.x+i*size*pixel,frame.y+j*size*pixel,size*pixel,size*pixel);}
 c.restore();
}
const woodland=[];
for(let j=0;j<4;j++)for(let i=0;i<38;i++){
 const u=9+i*25+noise(i,j)*15,v=-37+j*15+noise(j,i)*10,p=surveyPoint(u,v);
 if(u>856||u<160&&v<20||!brinebellPlacementClear(p.x,p.y,23))continue;
 woodland.push({...p,rootY:p.y,size:80+noise(i,j,21)*38,seed:1409+i*17+j,treeType:i%5?'oak':'maple',kind:'tree'});
}
export function drawHarborTree(c,p,g,apple=false){
 drawForestTree(c,p,g.time||0,g);
 if(apple){
  const b=workshop(c),shape=treeStructure(p),scale=p.size/64;
  for(const [j,[cx,cy,rx,ry]] of forestTreeForm(p,shape).crowns.entries())for(let i=0;i<3;i++){
   const u=cx+(noise(j,i,p.seed)-.5)*rx,v=cy+(noise(i,j,p.seed+1)-.35)*ry;
   const x=Math.round(p.x+(u*shape.width+v*shape.lean)*scale),y=Math.round(p.rootY+v*shape.height*scale);
   b.r(x,y-3,1,2,'#513a2c');b.oval(x,y,2,2,'#8b372b');b.r(x-1,y-1,2,2,'#c95639');b.r(x-1,y-1,1,1,'#e58c56');
  }
 }
}
export function harborWoodland(bounds){return woodland.filter(p=>p.x+100>bounds.left&&p.x-100<bounds.right&&p.y>bounds.top&&p.y-245<bounds.bottom);}
