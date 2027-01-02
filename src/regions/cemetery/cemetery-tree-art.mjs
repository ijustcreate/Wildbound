// Root-registered native scenery. Broad masses and sparse moonlit edges keep
// the winding lane legible; no new colliders, canopy sprites or saved data.
const pixel=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function stroke(c,a,b,width,color,end=width){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]))/2));
 for(let i=0;i<=n;i++){
  const t=i/n,w=Math.max(1,Math.round(width+(end-width)*t));
  pixel(c,a[0]+(b[0]-a[0])*t-w/2,a[1]+(b[1]-a[1])*t-w/2,w,w,color);
 }
}
function branchJitter(seed,salt){
 const value=Math.sin(seed*127.1+salt*311.7)*43758.5453;
 return (value-Math.floor(value))*2-1;
}
function branchAttachment(trunk,index,offset){
 const joint=trunk[index],neighbor=trunk[index+Math.sign(offset)],t=Math.abs(offset);
 return [joint[0]+(neighbor[0]-joint[0])*t,joint[1]+(neighbor[1]-joint[1])*t];
}
// Both the native branch and its live pendant use this fork position.
function wristAt(side,h,v,jitter){
 return [side*h*(.36+v*.015+jitter(3)*.046),-h*(.70+(v%3)*.035+jitter(4)*.06)];
}
export function yewVotive(p,time){
 const seed=p.treeVariantSeed??p.seed??((p.artSourceX??p.x)+(p.artSourceY??p.y));
 const [dx,dy]=wristAt(-1,p.size,p.variant,i=>branchJitter(seed,11+p.variant*17+i));
 const a=.14*Math.sin(time*2.15)+.045*Math.sin(time*3.2);
 const ax=Math.round(p.x+dx),ay=Math.round(p.rootY+dy);
 return {ax,ay,x:ax+Math.round(32*Math.sin(a)),y:ay+Math.round(32*Math.cos(a))};
}
// Same banded root-fixed sway as Bayou hanging moss. Five-second loop
// matches the bounded native prop pose cache; only hanging strand tips move.
export function cemeteryMossSway(time,seed,x,band){
 return Math.round(Math.sin(time*Math.PI*2/5+seed*.137+x*.13)*2.2*band/2);
}
export function drawCemeteryTree(c,p,forest=false,time=0){
 const h=p.size||120,v=((p.variant||0)%5+5)%5,lean=[-.12,.18,-.06,.11,-.2][v],flip=v%2?-1:1;
 const seed=p.treeVariantSeed??p.seed??((p.artSourceX??p.x??0)+(p.artSourceY??p.y??0));
 const root=[0,-5],hip=[lean*h*.25,-h*.23],elbow=[lean*h*1.4,-h*.50],neck=[lean*h*.7,-h*.73],tip=[(lean+.09*flip)*h,-h];
 const trunk=[root,hip,elbow,neck,tip];
 const girth=branchJitter(seed,190+v);
 const widths=[21,15+girth*2.4,11+girth*2,6+girth*1.3,1];
 const bark=['#384140','#3c4146','#394449','#474447','#354044'][v];
 pixel(c,-23,-1,46,5,'#111e29');
 // Roots merge into the same trunk mass instead of a straight pole and spokes.
 for(const side of [-1,1]){
  const toe=[side*(27+v*2),4],knuckle=[side*12,-7];
  stroke(c,hip,knuckle,10,'#141e28');stroke(c,knuckle,toe,9,'#141e28',1);
  stroke(c,[knuckle[0]-1,knuckle[1]],[toe[0]-3,toe[1]-2],2,'#293744');
 }
 for(let i=0;i<4;i++)stroke(c,trunk[i],trunk[i+1],widths[i],'#161e28',widths[i+1]);
 const spur=[neck[0]-flip*h*.12,neck[1]-h*.11];
 stroke(c,neck,spur,6,'#19222c',3);
 stroke(c,spur,[spur[0]+flip*5,spur[1]-h*.13],3,'#19222c',1);
 stroke(c,spur,[spur[0]-flip*12,spur[1]-5],3,'#19222c',1);
 // Two crooked reaching arms, each with one hooked fork and sparse twigs.
 for(const side of [-1,1]){
  const salt=11+v*17+(side===1?9:0),jitter=index=>branchJitter(seed,salt+index);
  const joint=branchAttachment(trunk,side===flip?2:3,jitter(0)*.26);
  const shoulder=[joint[0]+side*h*(.16+jitter(1)*.033),joint[1]+h*(.02+jitter(2)*.047)];
  const wrist=wristAt(side,h,v,jitter);
  const claw=[wrist[0]+side*h*(.11+jitter(1)*.026),Math.max(-h-7,wrist[1]-h*(.18+jitter(5)*.041))];
  const weight=1+jitter(6)*.24;
  stroke(c,joint,shoulder,8*weight,'#141f29');stroke(c,shoulder,wrist,6*weight,'#141f29');stroke(c,wrist,claw,5*weight,'#141f29',1);
  stroke(c,claw,[claw[0]-side*4,claw[1]-6],2,'#141f29',1);
  const snag=[wrist[0]+side*9,wrist[1]-3];
  stroke(c,wrist,snag,4,'#19232c',2);
  stroke(c,snag,[snag[0]+side*6,snag[1]-8],2,'#19232c',1);
  const fork=[wrist[0]-side*h*(.025+jitter(7)*.024),wrist[1]-h*(.17+jitter(3)*.031)];
  const forkTip=[fork[0]-side*h*.065,Math.max(-h-8,fork[1]-h*.078)];
  stroke(c,wrist,fork,3*weight,'#141f29');stroke(c,fork,forkTip,2*weight,'#141f29');
  const twig=[shoulder[0]+side*h*(.035+jitter(8)*.022),shoulder[1]-h*(.14+jitter(5)*.027)];
  stroke(c,shoulder,twig,3*weight,'#182430');stroke(c,twig,[twig[0]-side*h*.07,twig[1]-h*.08],2*weight,'#182430');
  if(forest&&p.treeType==='willow'){
   const droop=[wrist[0]+side*4,wrist[1]+h*(.26+jitter(8)*.043)];
   stroke(c,wrist,droop,2,'#263a43');
  }
  // Lichen grows along the lower side of a branch. Leave the hooked tips
  // bare and vary both the length and the gaps between the hanging fronds.
  if(h>92&&(side===flip||h>155)){
   for(let n=0;n<11;n++){
    const f=.09+n*.071;
    const x=Math.round(shoulder[0]+(wrist[0]-shoulder[0])*f);
    const y=Math.round(shoulder[1]+(wrist[1]-shoulder[1])*f);
    const len=Math.round(h*(.065+.06*jitter(15+n))*(1+Math.sin(f*7)*.38));
    if(len<5)continue;
    pixel(c,x-2,y,5,4,'#344b40');
    pixel(c,x-1,y-1,3,2,'#738058');
    for(let j=2;j<len;j+=3){
     const u=x+Math.round(Math.sin(j*.28+n)*1.4+j*.09)+cemeteryMossSway(time,seed,x,Math.min(2,Math.floor(j/Math.max(1,len)*3)));
     pixel(c,u,y+j,2,4,'#263e38');
     pixel(c,u-1,y+j,1,3,j%2?'#647552':'#455e48');
     if((n+j)%4===0)pixel(c,u+2,y+j,2,2,'#829065');
    }
   }
  }
  // Selective cool rim on the upper face; the shadow side remains one mass.
  stroke(c,[shoulder[0],shoulder[1]-2],[wrist[0]-side*2,wrist[1]-2],3,'#495154',1);
 }
 // Twisting bark ridges break at the joints. The shaded edge stays solid.
 for(let i=0;i<4;i++){
  const [x,y]=trunk[i],[u,z]=trunk[i+1],w=widths[i],r=widths[i+1];
  const a=[x-w*.16,y],b=[u-r*.16,z];
  stroke(c,a,b,w*.61,bark,r*.57);
  stroke(c,[x-w*.36,y-2],[u-r*.34,z+3],3,'#65706a',1);
  stroke(c,[x+2,y],[u-1,z+(y-z)*.36],3,'#242c32',1);
 }
 for(const side of [-1,1]){
  stroke(c,[side*3,-18],[side*13,-5],6,bark,3);
  stroke(c,[side*13,-5],[side*(24+v*2),2],4,'#4c5751',1);
  stroke(c,[side*4,-10],[side*9,5],6,'#263637',1);
 }
 const knotX=Math.round(hip[0])-2,knotY=Math.round(hip[1]);
 pixel(c,knotX-3,knotY-6,7,13,'#646455');
 pixel(c,knotX-2,knotY-5,6,10,'#111924');
 pixel(c,knotX,knotY-7,3,13,'#111924');
 pixel(c,knotX-1,knotY+4,4,2,'#837857');
 // Distinct silhouettes survive: narrow broken pine, low weeping willow, bare
 // oak/birch/deadwood. Never cover the upper fork in a green block canopy.
 if(forest&&p.treeType==='pine')for(let n=0;n<3;n++){
  const y=-h*(.55+n*.13),w=h*(.30-n*.06);
  pixel(c,-w*.5+lean*h,y,w,5,'#162831');pixel(c,-w*.25+lean*h,y-2,w*.55,3,'#243a44');
 }
 // Broken soil line and short mossy rootlets anchor the trunk to the grass.
 for(const side of [-1,1]){
  stroke(c,[side*6,-6],[side*14,6],6,'#19292c',2);
  stroke(c,[side*5,-6],[side*13,4],3,'#465349',1);
  for(let i=0;i<4;i++){
   const x=side*(9+i*5),y=3+Math.round(branchJitter(seed,i+214+side)*3);
   pixel(c,x,y,4,2,'#2a392e');pixel(c,x+1,y-2,2,3,'#596446');
   pixel(c,x+2,y-3,1,2,'#81845a');
  }
 }
 pixel(c,-8,-8,7,4,'#263c40');pixel(c,-12,-2,11,3,'#30464a');
 if(v===2){pixel(c,elbow[0]-2,elbow[1]+3,4,7,'#0b141e');pixel(c,elbow[0]-3,elbow[1]+3,1,4,'#41515a');}
}
