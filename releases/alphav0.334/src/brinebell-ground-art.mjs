import {eastShore,beaconIslet,stoneBridgeDeck,BRINEBELL_WOOD_PIERS,BRINEBELL,BRINEBELL_ROADS,BRINEBELL_UPPER_PATH,BRINEBELL_UPPER_EDIT,BRINEBELL_HALL_JUNCTION,brinebellHallJunctionDistance,brinebellAt,brinebellRoadDistance,brinebellSurface,surveyPoint,townScale,brinebellPlacementClear} from './brinebell-layout.mjs';
import {shore} from './brinebell-survey.mjs';
import {northernCoastMargin} from './wild-north-geography.mjs';
import {BRINEBELL_REFERENCE as frame} from './brinebell-reference-plan.mjs';
import {raster,workshop,noise,stone,timber,leaf} from './brinebell-pixel-workshop.mjs';
import {drawForestTree,forestTreeForm,treeStructure,treeBase} from './forest-tree-art.mjs';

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
   const land=brinebellSurface(worldX,worldY,true),n=noise(X+x,Y+y),patch=(Math.sin((X+x)*.029+(Y+y)*.033)+Math.cos((Y+y)*.06))*.5;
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
   const land=brinebellSurface(u,v,true);
   if(land==='grass'){if(n>.92){c.fillStyle='#9da35e';c.fillRect(x,y,1,3);c.fillRect(x+1,y-1,1,1);}}
   else if(land==='shallow'&&n>.996){
    c.fillStyle='#56887b';c.fillRect(x-1,y,7,2);c.fillRect(x+1,y-2,4,2);
    c.fillStyle='#8db396';c.fillRect(x,y-1,5,1);c.fillStyle='#b3c6a1';c.fillRect(x+2,y-2,2,1);
   }
   else if(n>.945&&['water','shallow'].includes(land)){c.fillStyle=land==='shallow'?'#a4c9ab':'#54979a';c.fillRect(x,y,3,1);}
  }c.restore();
  const local=p=>({x:(p.x-frame.x)/pixel-X,y:(p.y-frame.y)/pixel-Y});
  for(const edge of [coastline,beaconIslet,eastShore]){
   const coast=edge.map(local);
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
     if(edge===beaconIslet){
      // Leave sandy breaks and group the larger tide-worn stones on the bends.
      if(noise(i,Math.floor(j/4),81)<.52||s<.24)continue;
      const dx=Math.round(x+noise(j,i,42)*6-3),dy=Math.round(y+s*7-4);
      const w=3+Math.round(noise(i,j,34)*9),h=2+Math.round(s*5);
      b.oval(dx+1,dy+2,w,h,'#1c394477');
      b.oval(dx,dy,w,h,stone[1]);b.oval(dx-1,dy-2,w-1,h-1,stone[2]);
      b.r(dx-w+3,dy-h,w-2,1,stone[4]);
      b.r(dx+w-2,dy+3,3,2,stone[3]);
      if(s>.65)for(let k=0;k<5;k++){
       const off=dx+k*2-4,len=3+Math.floor(noise(i+k,j)*6);
       b.r(off,dy-len,1,len,leaf[1]);b.r(off-1,dy-len,1,3,leaf[3]);
      }
      continue;
     }
     const r=1+s*4;b.poly([[x-r,y],[x-r*.6,y-r*.7],[x+1,y-r],[x+r*.7,y-2],[x+r,y+2],[x+2,y+5],[x-r*.6,y+3]],stone[1]);
     b.poly([[x-r+1,y],[x-r*.5,y-r*.65],[x+1,y-r+1],[x+r*.6,y-2],[x,y+1]],s>.6?leaf[2]:stone[3]);
    }
   }
  }

  const roads=BRINEBELL_ROADS.map(path=>path.map(local));
  // Cut only the local former lanes, paint the registered contour with the
  // same native palette and edge widths, then keep normal road detailing.
  const edit=BRINEBELL_UPPER_EDIT.map(local),upper=BRINEBELL_UPPER_PATH.map(local),tracePoly=points=>{for(let i=0;i<points.length;i++){const p=points[i];i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);}c.closePath();};
  const visibleEdit=edit.some(p=>p.x>=-size&&p.x<=size*2&&p.y>=-size&&p.y<=size*2);
  const junction=local(BRINEBELL_HALL_JUNCTION);
  const fillet=(color,width)=>{const r=40;if(junction.x<-r||junction.x>size+r||junction.y<-r||junction.y>size+r)return;c.fillStyle=color;for(let y=Math.max(0,Math.floor(junction.y-r));y<Math.min(size,Math.ceil(junction.y+r));y++)for(let x=Math.max(0,Math.floor(junction.x-r));x<Math.min(size,Math.ceil(junction.x+r));x++)if(brinebellHallJunctionDistance(wx(x+.5),wy(y+.5))<width)c.fillRect(x,y,1,1);};
  c.save();if(visibleEdit){c.beginPath();c.rect(-2,-2,size+4,size+4);tracePoly(edit);c.clip('evenodd');}
  for(const [color,width] of [['#888468',23],['#c8b693',20],['#bca27c',14]]){for(const road of roads)stroke(c,road,color,width);fillet(color,width);}
  c.restore();
  if(visibleEdit){c.save();c.beginPath();tracePoly(edit);c.clip();c.beginPath();tracePoly(upper);c.fillStyle='#bca27c';c.fill();c.clip();c.lineJoin='round';c.lineCap='round';c.strokeStyle='#c8b693';c.lineWidth=9;c.stroke();c.strokeStyle='#888468';c.lineWidth=3;c.stroke();c.restore();}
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
  // Cut the lane wash back to the banks, leaving the native animated channel.
  const landing=local(surveyPoint(774,430));
  if(landing.x>-80&&landing.x<size+80&&landing.y>-52&&landing.y<size+52){
   for(let y=Math.floor(landing.y)-50;y<landing.y+50;y++)
    for(let x=Math.floor(landing.x)-76;x<landing.x+76;x++)
     if(brinebellSurface(wx(x),wy(y),true)!=='grass')c.clearRect(x,y,1,1);
  }
  // Clear painted lanes only on the raw wet bed around the stone arch.
  const arch=local({x:stoneBridgeDeck.x+stoneBridgeDeck.w/2,y:stoneBridgeDeck.y+stoneBridgeDeck.h/2});
  if(arch.x>-84&&arch.x<size+84&&arch.y>-68&&arch.y<size+68){
   for(let y=Math.max(0,Math.floor(arch.y)-68);y<Math.min(size,arch.y+68);y++)for(let x=Math.max(0,Math.floor(arch.x)-84);x<Math.min(size,arch.x+84);x++)if(brinebellSurface(wx(x),wy(y),true)!=='grass')c.clearRect(x,y,1,1);
  }
 const q=local(surveyPoint(145,498));
  for(let j=0;j<3;j++)for(let i=0;i<92;i++){const x=q.x+i*8-(j%2)*4,y=q.y+j*4+Math.sin(i*.18)*1.4;if(x<-12||x>size+8||y<-8||y>size+4)continue;cobbles(c,b,x,y,9,4,stone[j===0?3:2]);}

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
// Allow room for the two planted gardens along the north beach.
const shoreGardens=[surveyPoint(779,24),surveyPoint(845,12)];
for(let j=0;j<4;j++)for(let i=0;i<38;i++){
 const u=9+i*25+noise(i,j)*15,v=-37+j*15+noise(j,i)*10,p=surveyPoint(u,v);
 if(u>856||u<160&&v<20||!brinebellPlacementClear(p.x,p.y,23))continue;
 if(p.x>=16700&&p.x<17560){
  const close=q=>Math.hypot(q.x-p.x,q.y-p.y)<92;
  // Leave the lavender bed open so the neighboring trunk can grow west of it.
  if(i===28&&j===2)continue;
  if(northernCoastMargin(p.x,p.y)<30||woodland.some(close)||shoreGardens.some(close))continue;
 }
 woodland.push({...p,rootY:p.y,size:80+noise(i,j,21)*38,seed:1409+i*17+j,treeType:i%5?'oak':'maple',kind:'tree',procedural:true});
}
// The usual Wild Lands footprint test catches a hero near the trunk; a
// broad neighboring crown may still cover their legs or head beyond it.
// Test those actual seeded native canopy ellipses as well.
export function harborCrownOccludes(tree,player){
 if(tree.fallen||tree.falling||!tree.size||player.room||player.hp<=0)return false;
 const base=treeBase(tree),scale=tree.size/64;
 if(player.y>=base.y||Math.abs(player.x-base.x)>tree.size*1.4||player.y<base.y-tree.size*2.1)return false;
 const shape=treeStructure(tree),foot=(player.y-(player.jumpHeight||0)-(player.groundHeight||0)-base.y)/(scale*shape.height);
 const head=foot-32/(scale*shape.height),half=8/(scale*shape.width);
 return forestTreeForm(tree,shape).crowns.some(([cx,cy,rx,ry])=>{
  const y=Math.max(head,Math.min(foot,cy)),x=((player.x-base.x)/scale-shape.lean*y)/shape.width;
  const dx=Math.max(0,Math.abs(x-cx)-half);
  return (dx/(rx+3))**2+((y-cy)/(ry+3))**2<1;
 });
}
export function drawHarborTree(c,p,g,apple=false){
 drawForestTree(c,p,g.time||0,g,undefined,apple);
}
export function harborWoodland(bounds){return woodland.filter(p=>p.x+100>bounds.left&&p.x-100<bounds.right&&p.y>bounds.top&&p.y-245<bounds.bottom);}
