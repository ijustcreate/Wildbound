import {CAMPUS_SIDE_DOORS,HOGWARTS_APPROACH,HOGWARTS_CAMPUS_WALKS,HOGWARTS_COURTYARDS,HOGWARTS_ESTATE,HOGWARTS_TOWERS,HOGWARTS_WINGS,hogwartsCampusFixtures} from './wild-north-geography.mjs';
import {drawCastleArch,drawCastleLantern,drawCastleStoneCourses,drawCastleTowerShaft,drawCastleTurretCover} from './wild-castle-exterior-stacks.mjs';
import {paintWoodlandShrub} from './forest-shrub-art.mjs';
import {drawCampusBrickCourses,drawCampusIvy,campusWingIvy} from './hogwarts-campus-masonry.mjs';

const {x:castleX,y:castleY}=HOGWARTS_APPROACH;
const slate={
 library:[['#547681','#607d84','#658188'],['#426470','#4b6c76','#52727a'],['#314e5e','#385667','#405f6b']],
 hall:[['#567380','#607985','#64818a'],['#465d6e','#4c6676','#536b79'],['#344758','#3a5262','#415a6a']],
 gallery:[['#657483','#6e7d88','#738189'],['#536377','#5a6b7a','#637481'],['#3c4c60','#46596a','#4c6070']],
};
const grain=(x,y)=>{
 const n=Math.imul(x,374761393)^Math.imul(y,668265263);
 return ((n^(n>>>13))>>>0)%4096/4096;
};
const pick=(colors,x,y)=>colors[Math.floor(grain(x,y)*colors.length)];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function polygon(c,points,color){
 c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.closePath();c.fillStyle=color;c.fill();
}
function clipped(c,points,paint){
 c.save();c.beginPath();
 points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
 c.closePath();c.clip();paint();c.restore();
}
function ellipse(c,x,y,rx,ry,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function pattern(c,x,y,w,h,palette,cw,ch){
 for(let row=0;row<h;row+=ch)for(let col=row/ch%2?-cw/2:0;col<w;col+=cw){
  rect(c,x+col,y+row,cw-1,ch-1,pick(palette,x+col,y+row));
 }
}

function arch(c,x,y,w,h,fill,trim='#b2a18a'){
 const pts=[[x-w/2,y+h],[x-w/2,y+5],[x-w/3,y+1],[x,y-3],[x+w/3,y+1],[x+w/2,y+5],[x+w/2,y+h]];
 polygon(c,pts,trim);
 polygon(c,pts.map(([px,py])=>[x+(px-x)*.68,py*.9+(y+4)*.1]),fill);
}
function lancet(c,x,y,w=12,h=23){
 drawCastleArch(c,x,y+h,w*.31,h,false);
 rect(c,x-1,y+8,2,h-9,'#655f53');
 rect(c,x-w*.22,y+15,w*.44,2,'#655f53');
 rect(c,x-w*.55,y+h,w*1.1,3,'#696f62');
 rect(c,x-w*.55,y+h-1,w*1.1,1,'#b3ae91');
}

function paintGlasshouse(c,wing){
 const {x,y,w,d,h}=wing;
 const roof=y-h,front=y+d,vertical=d>w,right=x+w,eave=front-h;
 const cap=[[x+5,roof],[right-5,roof],[right+1,roof+7],[right+1,eave-2],[right-6,eave+1],[x+6,eave+1],[x-1,eave-2],[x-1,roof+7]];
 drawCastleStoneCourses(c,x,eave,right,front,16,7);
 polygon(c,cap,'#394b42');
 // Split the glazing at the ridge so light and shade meet on a metal rail.
 const columns=vertical?4:9,rows=vertical?9:4;
 const sun=['#88afa7','#80a79d','#8cb3ae'],shade=['#537c74','#5e887e','#658c80'];
 clipped(c,cap,()=>{
  rect(c,x+1,roof+1,w-2,d-1,'#47665e');
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
   const dx=(w-6)/columns,dy=(d-6)/rows;
   const px=Math.round(x+3+col*dx),py=Math.round(roof+3+row*dy);
   const width=Math.round(x+3+(col+1)*dx)-px-2,depth=Math.round(roof+3+(row+1)*dy)-py-2;
   const bright=vertical?col<2:row<2;
   rect(c,px,py,width,depth,pick(bright?sun:shade,px,py));
   rect(c,px,py,width,2,'#344f5266');
   rect(c,px,py,2,depth,'#2949414d');
   rect(c,px,py+depth,width,1,'#b7cab3');
   rect(c,px+width,py,1,depth,'#93ab96');
   const seed=grain(px,py);
   if(seed>.4){
    const stem=px+Math.floor(width*(.3+.35*grain(py,px))),base=py+depth;
    const height=6+Math.floor(seed*depth*.27);
    rect(c,stem,base-height,2,height,'#36573466');
    for(let i=0;i<3;i++){
     const side=(i+row)%2?1:-1;
     const reach=3+Math.floor(grain(px+i,py)*4);
     for(let j=0;j<reach;j+=2)
      rect(c,stem+side*(j+1),base-3-i*3-j/2,3,j===0?2:3,'#34593459');
    }
   }
   // One sky reflection runs across several panes, interrupted by the bars.
   const period=bright?79:113;
   for(let i=3;i<depth-1;i+=2){
    const offset=((px+py+i+x)%period+period)%period;
    const left=Math.max(2,period-offset-10),end=Math.min(width-1,period-offset);
    if(end>left)rect(c,px+left,py+i,end-left,2,bright?'#e1fff46e':'#b7e5e042');
    const glint=period-offset-14;
    if(glint>=2&&glint<width-2)rect(c,px+glint,py+i,2,2,'#edfff668');
   }
  }
 });
 const ridge=vertical?x+w*.5:roof+d*.5;
 if(vertical){
  rect(c,ridge-3,roof+2,5,d-2,'#3f5955');
  rect(c,ridge-2,roof+2,2,d-2,'#c5c9ac');
 }else{
  rect(c,x+3,ridge-3,w-6,5,'#3f5955');
  rect(c,x+3,ridge-2,w-6,2,'#c5c9ac');
 }
 rect(c,x+1,eave,w-2,4,'#455950');rect(c,x+3,eave,w-6,1,'#a6a990');
 rect(c,x+3,front-5,w-6,4,'#5c695a');
 const entrance=x+w*.5,index=HOGWARTS_WINGS.filter(w=>w.kind==='glasshouse').indexOf(wing);
 const warning=index===5,trim=warning?'#a57156':'#90a18b';
 const border=Math.max(19,Math.min(34,w*.26)),doorHeight=Math.min(h-4,27);
 rect(c,entrance-border/2-4,front-3,border+8,6,'#8e9680');
 rect(c,entrance-border/2-2,front+3,border+4,2,'#4a695a');
 rect(c,entrance-border/2,front-doorHeight-1,border,doorHeight,trim);
 rect(c,entrance-border/2+3,front-doorHeight+3,border-6,doorHeight-4,'#293f38');
 rect(c,entrance-border/2+5,front-doorHeight+5,border-10,8,warning?'#6b594b':'#6c9381');
 rect(c,entrance+3,front-8,3,2,'#d5ba7e');
 rect(c,entrance-5,front-doorHeight-8,10,5,warning?'#ac684d':'#5d735f');
 rect(c,entrance-3,front-doorHeight-7,6,1,warning?'#e9af70':'#aad4a7');
}

function roofPlane(c,shape,colors,step){
 const l=Math.floor(Math.min(...shape.map(([x])=>x))),r=Math.ceil(Math.max(...shape.map(([x])=>x)));
 const t=Math.floor(Math.min(...shape.map(([,y])=>y))),b=Math.ceil(Math.max(...shape.map(([,y])=>y)));
 clipped(c,shape,()=>{
  rect(c,l,t,r-l,b-t,'#293d47');
  for(let row=0,py=t;py<b;row++,py+=9){
   for(let px=l-(row%2)*step/2;px<r;px+=step){
    const variation=grain(Math.floor(px/42),Math.floor(py/31));
    rect(c,px,py,step-1,8,colors[Math.floor(variation*colors.length)]);
    if(grain(px,py)>.68)rect(c,px+3,py,Math.floor(step*.62),1,'#92a9a74d');
   }
  }
 });
}

function hipEdge(c,a,b,color){
 const dx=b[0]-a[0],dy=b[1]-a[1],steps=Math.ceil(Math.hypot(dx,dy)/3);
 for(let i=0;i<steps;i++){
  const k=i/steps;
  rect(c,a[0]+dx*k,a[1]+dy*k,Math.ceil(Math.abs(dx)/steps)+1,Math.ceil(Math.abs(dy)/steps)+1,color);
 }
}

function chimney(c,x,y){
 polygon(c,[[x-13,y],[x+12,y+3],[x+42,y+18],[x+17,y+19]],'#1c354886');
 rect(c,x-13,y-31,26,34,'#384650');
 rect(c,x-11,y-30,15,31,'#978d78');rect(c,x+4,y-30,7,31,'#655f58');
 for(let i=0;i<4;i++){
  rect(c,x-11,y-5-i*7,22,2,'#555657');
  rect(c,x-8+i%2*6,y-10-i*7,2,5,'#756d60');
 }
 for(const dx of [-8,3]){
  rect(c,x+dx,y-42,7,11,'#574a44');rect(c,x+dx-1,y-43,9,3,'#b07657');
  rect(c,x+dx,y-40,2,7,'#bb926c');
 }
 rect(c,x-15,y-33,30,5,'#53534f');rect(c,x-15,y-35,30,3,'#c7b99b');
}

function dormer(c,x,y){
 polygon(c,[[x-21,y],[x+17,y+3],[x+47,y-10],[x+18,y-37]],'#20364695');
 rect(c,x-19,y-26,38,29,'#303f49');
 rect(c,x-16,y-26,32,24,'#918f80');
 polygon(c,[[x-17,y-25],[x,y-48],[x+17,y-25]],'#b5ad94');
 for(const dx of [-8,3]){
  rect(c,x+dx,y-22,6,18,'#293b45');rect(c,x+dx+1,y-25,4,4,'#293b45');
  rect(c,x+dx+1,y-20,2,12,'#c19c67');rect(c,x+dx,y-14,6,2,'#536265');
 }
 rect(c,x-19,y-4,38,3,'#cfbf9f');
 polygon(c,[[x,y-53],[x+15,y-62],[x+35,y-35],[x+22,y-25]],'#314959');
 for(const side of [-1,1]){
  hipEdge(c,[x,y-54],[x+side*22,y-25],'#192f3b');
  hipEdge(c,[x,y-58],[x+side*22,y-29],side<0?'#a1b4ac':'#637f86');
 }
 rect(c,x-1,y-65,3,10,'#bd9456');rect(c,x-2,y-66,5,4,'#e1be75');
}

function paintRoof(c,{kind,x,y,w,d,h}){
 const top=y-h,front=y+d-h,right=x+w;
 const colors=slate[kind]||slate[kind==='entrance'?'hall':'gallery'];
 const side=Math.min(32,w*.21,d*.29),ridgeY=top+d*(kind==='library'?.37:.42);
 const a=[x+5,top+3],b=[right-5,top+3],e=[x-7,front+1],f=[right+7,front+1];
 const u=[x+side,ridgeY],v=[right-side,ridgeY];
 roofPlane(c,[a,b,v,u],colors[2],kind==='library'?31:23);
 roofPlane(c,[a,u,e],colors[0],23);
 roofPlane(c,[v,b,f],colors[2],23);
 roofPlane(c,[u,v,f,e],colors[1],kind==='library'?29:22);
 hipEdge(c,a,u,'#819799aa');hipEdge(c,u,e,'#8da09d89');
 hipEdge(c,b,v,'#2b404b');hipEdge(c,v,f,'#354953');
 rect(c,x-6,front,right-x+12,6,'#263843');
 rect(c,x-6,front+1,right-x+12,2,'#7d8a87');
 // Raised standing seams divide broad slopes into bays.
 const bays=Math.max(1,Math.round((w-2*side)/106)),pitch=(w-2*side)/bays;
 for(let i=0;i<=bays;i++){
  const px=x+side+pitch*i;
  rect(c,px-2,top+4,5,d-5,'#24394785');
  rect(c,px-2,top+4,2,d-5,'#81999a99');
  if(i<bays&&d>=150) dormer(c,px+pitch/2,front-16);
  if(i<bays&&d>380) dormer(c,px+pitch/2,ridgeY-36);
 }
 rect(c,u[0]-3,ridgeY-5,v[0]-u[0]+6,10,'#263d46');
 rect(c,u[0]-3,ridgeY-5,v[0]-u[0]+6,6,'#758d8c');
 for(let px=u[0];px<v[0]-13;px+=18)rect(c,px,ridgeY-5,15,2,'#b3b89f');
 if(w>185&&d>120){
  chimney(c,u[0]+6,ridgeY+3);
  if(w>300)chimney(c,v[0]-6,ridgeY+3);
 }
 if(d>380)for(const offset of [.22,.78])chimney(c,x+w*offset,top+65);
}

function wingWindows({kind,x,y,w,d,h}){
 if(kind==='glasshouse')return [];
 const front=y+d-h,windows=[];
 const cols=Math.max(1,Math.floor(w/30));
 for(let i=0;i<cols;i++){
  const px=x+w*(i+.5)/cols;
  if(kind==='entrance'&&Math.abs(px)<45)continue;
  if(kind==='stores'&&Math.abs(px-x-w/2)<22)continue;
  windows.push([px,front+14,kind==='library'?26:22]);
  if(kind==='library')windows.push([px,front+52,21]);
 }
 return windows;
}

function buttress(c,x,top,base){
 polygon(c,[[x-7,top],[x+5,top],[x+7,base-15],[x+11,base+4],[x-9,base+4],[x-7,base-14]],'#80735f');
 polygon(c,[[x-7,top+1],[x-1,top+1],[x,base-13],[x+3,base+3],[x-9,base+3],[x-7,base-14]],'#b5aa96');
 rect(c,x-8,base-14,15,3,'#d1c3a5');
 rect(c,x-9,base+1,19,3,'#837660');
 for(let y=top+11;y<base-14;y+=12)rect(c,x-7,y,12,1,'#93856d');
}

function paintEntrance(c,base,front){
 for(const side of [-1,1]){
  const px=side*34;
  buttress(c,px,front+9,base);
  const bx=side*53,by=front+16,banner=side<0?'#713737':'#4b536e';
  rect(c,bx-10,by-3,20,3,'#777762');
  polygon(c,[[bx-8,by],[bx+8,by],[bx+8,by+28],[bx,by+34],[bx-8,by+28]],banner);
  rect(c,bx-6,by+1,2,25,'#b18462');
  rect(c,bx-2,by+9,4,12,'#c4a76f');rect(c,bx-4,by+13,8,4,'#c4a76f');
 }
 drawCastleArch(c,0,base-1,24,49,false,true);
 arch(c,0,base-37,37,35,'#433931','#514a3c');
 for(const side of [-1,1])for(let col=4;col<17;col+=5){
  rect(c,side*col,base-29,1,26,'#332c29');
 }
 rect(c,-2,base-34,4,32,'#272d2a');
 rect(c,-9,base-16,3,3,'#bd9358');rect(c,6,base-16,3,3,'#bd9358');
 polygon(c,[[-9,front+9],[9,front+9],[8,front+19],[0,front+25],[-8,front+19]],'#765842');
 rect(c,-5,front+12,3,7,'#c5a574');rect(c,2,front+12,3,7,'#c5a574');
}

function paintWing(c,wing){
 const {kind,x,y,w,d,h}=wing,base=y+d,front=base-h;
 if(kind==='glasshouse'){paintGlasshouse(c,wing);return;}
 drawCampusBrickCourses(c,x,front,x+w,base,Math.round(x+y));
 rect(c,x+2,front+4,w-4,7,'#54373155');
 rect(c,x,base-12,w,4,'#928775');
 rect(c,x,base-13,w,2,'#c5b69a');
 rect(c,x,base,w,3,'#776b5b');
 for(const [px,py,height] of wingWindows(wing))lancet(c,px,py,12,height);
 if(kind==='library'){
  rect(c,x+3,front+45,w-6,3,'#8c7d68');
  rect(c,x+3,front+44,w-6,1,'#c5b69b');
  for(const f of [.04,.35,.65,.96])buttress(c,x+w*f,front+6,base-1);
 }else{
  for(const px of [x+6,x+w-6])buttress(c,px,front+7,base-1);
 }
 const roots=campusWingIvy(wing);if(roots.length){
  const clear=wingWindows(wing).map(([px,py,hh])=>({left:px-10,right:px+10,top:py-4,bottom:py+hh+5}));
  if(kind==='entrance')clear.push({left:-28,right:28,top:base-55,bottom:base+2},{left:-65,right:-40,top:front+10,bottom:front+55},{left:40,right:65,top:front+10,bottom:front+55});
  drawCampusIvy(c,{left:x,right:x+w,top:front+6,bottom:base-3},roots,clear);
 }
 if(kind==='entrance')paintEntrance(c,base,front);
 if(kind==='stores'){
  const mid=x+w/2;
  drawCastleArch(c,mid,base-1,17,40,false);
  for(let i=-2;i<=2;i++)rect(c,mid+6*i-2,base-31,5,31,i<0?'#926847':'#785239');
  for(const dy of [8,26])rect(c,mid-15,base-dy,30,3,'#3c3833');
  rect(c,mid+8,base-17,3,4,'#ddba72');
   for(let i=0;i<3;i++){
   const x=mid-22-i*2,y=base+i*5,w=44+i*4;
   rect(c,x,y,w,5,'#514d46');
   rect(c,x,y,w,4,'#97927f');
   rect(c,x,y,w,1,'#c9bea2');
   rect(c,x+14+i*6,y,1,4,'#726e62');
  }

 }
 paintRoof(c,wing);
}

const wingLights=wing=>wingWindows(wing).filter(([x,y])=>grain(x,y)>.32).map(([x,y,h])=>[x,y+7,3,h-8]);

const capHeight=r=>Math.round(r*1.65)+22;
const clockTower=({kind})=>kind==='clock';
function towerWindows(tower){
 const {x,y,r,h}=tower,crown=y+r-h;
 const windows=[];
 if(!clockTower(tower))windows.push([x-2,crown+27,20]);
 if(h>=103)windows.push([x-2,crown+Math.round(h*.53)+10,20]);
 return windows;
}
function paintTower(c,tower){
 const {x,y,r,h}=tower,base=y+r,crown=base-h,spire=capHeight(r);
 ellipse(c,x,base-9,r+3,11,'#525f51');
 drawCastleTowerShaft(c,x,base-10,r,h-7,'campus-brick');
 for(const band of [12,Math.floor(h*.47)]){
  c.save();c.beginPath();c.rect(x-r-2,base-band-2,r*2+4,12);c.clip();
  ellipse(c,x,base-band,r+1,8,'#66746b');
  ellipse(c,x,base-band-2,r+1,7,'#a7ab92');
  rect(c,x-r+7,base-band+1,r*1.4,1,'#c4bda4');c.restore();
 }
 if(HOGWARTS_TOWERS.indexOf(tower)%2===0){const clear=towerWindows(tower).map(([px,py,hh])=>({left:px-10,right:px+10,top:py-4,bottom:py+hh+4}));if(clockTower(tower))clear.push({left:x-18,right:x+14,top:crown+13,bottom:crown+53});drawCampusIvy(c,{left:x-r+3,right:x+r-3,top:crown+14,bottom:base-5},[[x-r*.60,h*.54,r*.13,141+Math.round(x)]],clear);}
 for(const [px,py,height] of towerWindows(tower))lancet(c,px,py,13,height);
 if(clockTower(tower)){
  ellipse(c,x-2,crown+33,13,16,'#555c50');
  ellipse(c,x-2,crown+32,10,13,'#bdaa7e');
  ellipse(c,x-2,crown+32,8,11,'#d1bb87');
  for(const [dx,dy] of [[-7,0],[7,0],[0,-9],[0,9]])rect(c,x-3+dx,crown+31+dy,2,2,'#74664c');
  rect(c,x-3,crown+25,2,8,'#555044');rect(c,x-2,crown+32,6,2,'#555044');
 }
 ellipse(c,x,crown+12,r+4,12,'#5f6c64');
 ellipse(c,x,crown+9,r+4,10,'#acad97');
 rect(c,x-r+5,crown+13,r*1.4,2,'#c1baa0');
 drawCastleTurretCover(c,x,crown+5,r+3,spire);
}

const towerLights=tower=>towerWindows(tower).map(([x,y,h])=>[x,y+7,3,h-9]);

const fits=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
export function paintCampusFixture(c,p){
 const {x,y,kind}=p;
 if(kind==='lantern'){drawCastleLantern(c,x,y,true);return;}
 if(kind==='shrub'){
  c.save();c.translate(x,y);c.scale(p.scale,p.scale);
  paintWoodlandShrub((points,color)=>polygon(c,points,color),
   (lx,ly,w,h,color)=>rect(c,lx,ly,w,h,color),p.variant,0);
  c.restore();
  return;
 }
 ellipse(c,x,y,24,17,'#5d6c58');
 ellipse(c,x,y-6,24,16,'#808673');
 ellipse(c,x-1,y-11,23,15,'#b7b59a');
 ellipse(c,x,y-10,19,11,'#56797c');
 ellipse(c,x+1,y-11,16,8,'#789c98');
 ellipse(c,x,y-11,7,4,'#bcc1a0');
 rect(c,x-2,y-21,4,10,'#939886');rect(c,x-4,y-22,8,3,'#c4c5a9');
 rect(c,x+5,y-13,6,1,'#cde0c7');rect(c,x-12,y-10,4,1,'#a9c7b5');
}

const castlePieces=[
 ...HOGWARTS_WINGS.map(wing=>({depth:castleY+wing.y+wing.d,
  bounds:{left:wing.x-10,top:wing.y-wing.h-8,right:wing.x+wing.w+11,bottom:wing.y+wing.d+(wing.kind==='stores'?16:5)},
  footprint:wing,canFade:true,paint:c=>paintWing(c,wing),lights:wingLights(wing)})),
 ...HOGWARTS_TOWERS.map(tower=>({depth:castleY+tower.y+tower.r,
  bounds:{native:true,left:tower.x-tower.r-7,top:tower.y+tower.r-tower.h-capHeight(tower.r)-10,right:tower.x+tower.r+7,bottom:tower.y+tower.r+4},
  footprint:tower,canFade:true,paint:c=>paintTower(c,tower),lights:towerLights(tower)})),
];
const layouts=new WeakMap();
function campusArt(design){
 const fixtures=hogwartsCampusFixtures(design);
 if(!layouts.has(fixtures)){
  const pieces=[...castlePieces,...fixtures.map(prop=>({
   depth:castleY+prop.y,paint:c=>paintCampusFixture(c,prop),lights:[],
   bounds:{left:prop.x-27,top:prop.y-46,right:prop.x+27,bottom:prop.y+19},
  }))].sort((a,b)=>a.depth-b.depth);
  layouts.set(fixtures,{pieces,fixtures});
 }
 return layouts.get(fixtures);
}

function bake(bounds,paint){
 const canvas=document.createElement('canvas'),w=bounds.right-bounds.left,h=bounds.bottom-bounds.top;
 const scale=bounds.native?1:.5;
 canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
 const c=canvas.getContext('2d');
 c.scale(scale,scale);c.translate(-bounds.left,-bounds.top);paint(c);
 return canvas;
}
const localCanvas=(c,canvas,bounds)=>c.drawImage(canvas,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
const toLocal=bounds=>({left:bounds.left-castleX,top:bounds.top-castleY,right:bounds.right-castleX,bottom:bounds.bottom-castleY});
function drawBaked(c,canvas,bounds){
 c.imageSmoothingEnabled=false;
 c.drawImage(canvas,castleX+bounds.left,castleY+bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
}

const terrace=[[-96,-17],[96,-17],[124,-3],[130,27],[108,62],[64,80],[-64,80],[-108,62],[-130,27],[-124,-3]];
const gravel=['#948571','#a09375','#a5967c','#b2a589','#8f816c'];
const bedGround=['#394a36','#536640','#64744a','#78834e'];
const groundBounds=toLocal(HOGWARTS_ESTATE);
let ground;

function stoneWalk(c,shape,x,y,w,h,size=14){
 polygon(c,shape,'#687462');
 clipped(c,shape,()=>drawCastleStoneCourses(c,x,y,x+w,y+h,size,Math.round(size*.56),true));
 for(let i=0;i<shape.length;i++){
  const a=shape[i],b=shape[(i+1)%shape.length];
  hipEdge(c,a,b,i<shape.length/2?'#b7b198':'#576654');
 }
}

function contactShadows(c){
 for(const {x,y,w,d,kind} of HOGWARTS_WINGS){
  const base=y+d,depth=kind==='glasshouse'?9:15;
  polygon(c,[[x+6,base-7],[x+w+4,base-9],[x+w+depth+11,base+depth],[x+17,base+depth]],'#283f3452');
  rect(c,x+3,base-2,w-6,6,'#2a3c3274');
 }
 for(const {x,y,r} of HOGWARTS_TOWERS){
  ellipse(c,x+11,y+r-5,r+10,r*.35+5,'#283f3460');
  ellipse(c,x,y+r-4,r+1,9,'#2a3c3280');
 }
}

function walkGravel(c,{points,width}){
 for(let i=1;i<points.length;i++){
  const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay,dist=Math.hypot(dx,dy);
  for(let along=6;along<dist;along+=7){
   const row=along/7;
   for(let across=-width*.45;across<width*.45;across+=11){
    const x=ax+(dx*along-dy*across)/dist,y=ay+(dy*along+dx*across)/dist;
    if(grain(x*71,y*61)<.70)rect(c,x+(row%2)*2,y,grain(x,y)>.6?4:2,1,pick(gravel,x,y));
   }
  }
 }
}

function paintGround(c){
 const walks=HOGWARTS_CAMPUS_WALKS.map(({points,width})=>{
  const path=new Path2D();path.moveTo(...points[0]);
  for(const point of points.slice(1))path.lineTo(...point);
  return {path,width,points};
 });
 // Paint the complete network one material at a time so no end cap
 // or edge can appear inside another path.
 c.save();c.lineCap='round';c.lineJoin='round';
 for(const [pad,color] of [[7,'#707861'],[3,'#9b9375'],[-2,'#ab9b7c']]){
  c.strokeStyle=color;
  for(const {path,width} of walks){c.lineWidth=width+pad;c.stroke(path);}
 }
 const road=c.createLinearGradient(0,334,0,450);
 road.addColorStop(0,'#ab9b7c');road.addColorStop(1,'#ab9b7c00');
 c.strokeStyle=road;c.lineWidth=94;c.beginPath();c.moveTo(42,262);c.lineTo(150,450);c.stroke();
 for(const walk of walks)walkGravel(c,walk);
 c.restore();
 stoneWalk(c,terrace,-131,-18,263,99,18);
 for(const court of HOGWARTS_COURTYARDS){
  const [[left,top],,[right,bottom]]=court,w=right-left,h=bottom-top;
  stoneWalk(c,court,left,top,w,h,18);
  rect(c,left+21,top+20,w-42,h-40,'#536a4a');
  pattern(c,left+23,top+22,w-46,h-44,bedGround,14,10);
 }
 const clock=CAMPUS_SIDE_DOORS.find(d=>d.id==='clock-exit');
 for(let i=0;i<5;i++){
  const x=clock.x-50+10*i,y=clock.y;
  rect(c,x,y-20,10,41,'#484e46');
  rect(c,x,y-19,9,38,i%2?'#918876':'#a29a85');
  rect(c,x,y-19,2,38,'#beb699');
 }
 contactShadows(c);
 for(const side of [-1,1]){
  const x=clock.x-24,y=clock.y+side*23;
  rect(c,x-6,y-6,12,13,'#46473e');
  rect(c,x-5,y-7,10,10,'#95917b');
  rect(c,x-4,y-15,8,13,'#473e35');
  rect(c,x-2,y-13,4,9,'#f4c265');
  rect(c,x-1,y-11,2,6,'#fff2c0');
  rect(c,x-5,y-16,10,2,'#ac9671');
 }
 for(let row=0;row<4;row++){
  const dy=row*5-19;
  const l=-37-row*2,r=37+row*2;
  drawCastleStoneCourses(c,l,dy,r,dy+6,19,6,true);
  rect(c,l,dy,r-l,1,'#cfbca0');rect(c,l,dy+5,r-l,1,'#625e50');
 }
}
export function drawHogwartsGround(c,bounds,design,renderer){
 const view=toLocal(bounds);
 if(!fits(groundBounds,view))return;
 ground??=bake(groundBounds,paintGround);
 drawBaked(c,ground,groundBounds);
 // Read the previous frame's per-camera fade before any actors are drawn.
 for(const [piece,opacity] of renderer?.hogwartsRoofFade||[]){
  if(piece.footprint&&fits(piece.bounds,view))fadedFoundation(c,piece.footprint,(1-opacity)/.75);
 }
 const art=campusArt(design);
 c.save();c.translate(castleX,castleY);
 for(const p of art.fixtures){
  const {x,y,r}=p;
  if(x<view.left-30||x>view.right+30||y<view.top-24||y>view.bottom+24)continue;
  if(p.kind==='shrub'){
   ellipse(c,x+1,y+1,14*p.scale,5*p.scale,'#263f3366');continue;
  }
  ellipse(c,x+3,y+2,r*1.4,r*.5+3,'#263f3370');
 }
 c.restore();
}
function coveredByCastlePiece(piece,{x,foot,depth}){
 const b=piece.bounds,localX=x-castleX,localY=foot-castleY;
 if(depth>=piece.depth||localX+10<b.left||localX-10>b.right||localY<b.top||localY-34>b.bottom)return false;
 const canvas=piece.canvas??=bake(b,piece.paint);
 if(!piece.opaque){
  const {width,height}=canvas,rgba=canvas.getContext('2d').getImageData(0,0,width,height).data;
  piece.opaque=new Uint8Array(width*height);
  for(let i=0;i<piece.opaque.length;i++)piece.opaque[i]=rgba[i*4+3]>=160;
 }
 let hits=0;
 for(const [dx,dy] of [[0,-29],[0,-22],[-5,-22],[5,-22],[0,-15],[-7,-15],[7,-15],[0,-6]]){
  const sx=Math.floor((localX+dx-b.left)*canvas.width/(b.right-b.left));
  const sy=Math.floor((localY+dy-b.top)*canvas.height/(b.bottom-b.top));
  if(sx>=0&&sx<canvas.width&&sy>=0&&sy<canvas.height&&piece.opaque[sy*canvas.width+sx]&&++hits>=2)return true;
 }
 return false;
}

// Keep the footprint at ground level while the elevated roof clears the view.
// Interior lines are architectural hints only and do not add collision.
function fadedFoundation(c,{x,y,w,d,r},amount){
 c.save();c.translate(castleX,castleY);c.globalAlpha*=amount;
 if(r){
  ellipse(c,x,y,r,r,'#142327be');
  ellipse(c,x,y,r-5,r-5,'#3c48468a');
 }else{
  rect(c,x,y,w,d,'#13232ac4');
  rect(c,x+6,y+6,w-12,d-12,'#4550506e');
  const wall=(x,y,w,h)=>{
   rect(c,x+2,y+4,w,h,'#11202966');
   rect(c,x,y,w,h,'#b5b49a52');
  };
  wall(x,y,w,4);wall(x,y,4,d);wall(x+w-4,y,4,d);
  wall(x,y+d-5,w/2-16,5);wall(x+w/2+16,y+d-5,w/2-16,5);
  const bays=Math.max(1,Math.round(d/120));
  for(let i=1;i<bays;i++){
   const py=y+d*i/bays;
   wall(x+4,py,w*.4-4,4);wall(x+w*.6,py,w*.4-4,4);
  }
 }
 c.restore();
}

export function hogwartsExteriorSubjects(bounds,design,view,viewers=[],dt=0){
 const local=toLocal(bounds);
 if(!fits({...groundBounds,top:groundBounds.top-100},local)){
  view?.hogwartsRoofFade?.clear();
  return [];
 }
 const fades=view&&(view.hogwartsRoofFade??=new Map());
 return campusArt(design).pieces.filter(piece=>fits(piece.bounds,local)).map(piece=>{
  let opacity=1;
  if(fades&&piece.canFade){
   const target=viewers.some(actor=>coveredByCastlePiece(piece,actor))?.25:1;
   const previous=fades.get(piece)??1;
   const step=1-Math.exp(-Math.min(.08,Math.max(0,dt))/(target<previous?.045:.12));
   opacity=previous+(target-previous)*step;
   if(Math.abs(opacity-target)<.008)opacity=target;
   if(opacity===1)fades.delete(piece);else fades.set(piece,opacity);
  }
  return {hogwartsExterior:true,depth:piece.depth,x:castleX+(piece.bounds.left+piece.bounds.right)/2,y:piece.depth,
   paint(c){
    piece.canvas??=bake(piece.bounds,piece.paint);
    c.save();c.globalAlpha*=opacity;drawBaked(c,piece.canvas,piece.bounds);c.restore();
   }};
 });
}

function paintLights(c,{pieces,fixtures}){
 c.imageSmoothingEnabled=false;
 for(const piece of pieces){
  // The facade and roof cover lights on farther wings behind them.
  piece.canvas??=bake(piece.bounds,piece.paint);
  c.globalCompositeOperation='destination-out';
  localCanvas(c,piece.canvas,piece.bounds);
  c.globalCompositeOperation='source-over';
  for(const [x,y,w,h] of piece.lights){
   rect(c,x-w/2-3,y-3,w+6,h+5,'#dba25e40');
   rect(c,x-w/2,y,w,h,'#edc180');
   rect(c,x-w/2,y,w,4,'#ffe5a3');
  }
 }
 for(const prop of fixtures){
  if(prop.kind!=='lantern')continue;
  const {x,y}=prop;
  const pool=c.createRadialGradient(x,y+4,0,x,y+4,37);
  pool.addColorStop(0,'#f2ae726a');pool.addColorStop(1,'#f2ae7200');
  ellipse(c,x,y+4,36,23,pool);
  const halo=c.createRadialGradient(x,y-34,0,x,y-34,16);
  halo.addColorStop(0,'#ffd29987');halo.addColorStop(1,'#ffb67100');
  ellipse(c,x,y-34,16,16,halo);
  rect(c,x-1,y-35,3,5,'#ffe7ab');
 }
}

export function drawHogwartsLights(c,bounds,dark,design){
 if(dark<.18||!fits(groundBounds,toLocal(bounds)))return;
 const art=campusArt(design);
 art.lightRaster??=bake(groundBounds,pen=>paintLights(pen,art));
 c.save();c.globalAlpha=Math.min(1,dark);
 drawBaked(c,art.lightRaster,groundBounds);
 c.restore();
}

export function drawHogwartsMapMark(c,name=false){
 c.save();c.translate(castleX,castleY);
 for(const {x,y,w,d,kind} of HOGWARTS_WINGS){
  rect(c,x-12,y-12,w+24,d+24,'#36463c');
  rect(c,x,y,w,d,kind==='glasshouse'?'#9bb3a2':kind==='entrance'?'#b9aa8e':'#687b81');
 }
 for(const {x,y,r} of HOGWARTS_TOWERS){
  ellipse(c,x,y,r+12,r+12,'#263742');ellipse(c,x-7,y-6,r*.75,r*.75,'#c8be9a');
 }
 if(name){
  c.font='bold 174px serif';c.textAlign='center';c.lineWidth=34;
  c.strokeStyle='#233b35';c.strokeText('Hogwarts',0,590);
  c.fillStyle='#eee1bb';c.fillText('Hogwarts',0,590);
 }
 c.restore();
}
