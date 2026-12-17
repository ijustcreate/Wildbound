// Half-unit pixels share the face trace's origin. Reflect the whole stamp, including trim.
const paints={
 ranger_hood:'182c27 234235 376047 517e50 91af61 ccd47a',
 leather_hood:'321f20 553325 83472b a96739 da9450 ffd589',
 warlock_hood:'231e38 38274d 55397a 8057a4 b583c1 f8c779',
 rasputin_hood:'14232e 183843 245969 3c8082 73b3a0 d2d690',
 moon_helm:'212639 364461 5a7490 849fb7 bbdceb f3ffff',
 reedwatch_trooper_helmet:'141829 212437 34374c 53576c 938e99 efb968',
 horned_helm:'261d22 463437 725044 986743 d59759 ffdb92',
 robin_hat:'192d22 2d4924 51702e 789632 a1bc4c e4d773',
 moon_circlet:'1b3044 324467 688da3 aadaeb e5faff ffffff',
 arcanist_circlet:'442338 7a4430 b97938 e6a742 ffea87 fffac8'
};
const stamps=new Map();
function tile(id,v,inside,swing,unlined){
 const key=[id,v,inside,swing,unlined].join('/');
 if(stamps.has(key))return stamps.get(key);
 const sheet=document.createElement('canvas');sheet.width=64;sheet.height=48;
 const pen=sheet.getContext('2d'),colors=paints[id].split(' ').map(s=>'#'+s);
 const dots=new Map(),put=(x,y,k)=>dots.set((y+30)*64+x+32,k);
 const shape=(k,...pairs)=>{
  for(let y=-29;y<=15;y++){
   const cuts=[];
   for(let i=0,j=pairs.length-2;i<pairs.length;j=i,i+=2){
    const a=pairs[i+1],b=pairs[j+1];
    if((a>y)!==(b>y))cuts.push(pairs[i]+(pairs[j]-pairs[i])*(y-a)/(b-a));
   }
   cuts.sort((a,b)=>a-b);
   for(let i=0;i<cuts.length;i+=2)for(let x=Math.ceil(cuts[i]);x<cuts[i+1];x++)put(x,y,k);
  }
 };
 const hood=id.endsWith('_hood'),side=[0,.72,1,.72,0][v],front=[1,.7,0,-.7,-1][v];
 const center=-Math.round(side*12),rear=v>2;
 if(hood){
  const long=id==='warlock_hood'||id==='rasputin_hood';
  if(inside){
   shape(1,-15,8,-14,-6,-8,-14,9,-14,15,-5,16,8,7,11,-7,11);
   shape(0,-12,6,-11,-7,11,-7,13,6,4,10,-6,9);
  }else{
   for(let y=-18;y<=9;y++)for(let x=-16;x<=16;x++){
    const width=y<-6?15*Math.sqrt(1-((y+6)/12.6)**2):14.6+Math.max(0,y-2)*.27;
    if(Math.abs(x)>width||y>7+2*Math.abs(x)/16)continue;
    const lip=Math.abs(x-center)-12.1+Math.max(0,-y-2)*1.1+Math.max(0,y-4)*.52;
    if(!rear&&lip<0)continue;
    let k=x>9||y>5?1:x>4||y>2?2:y<-14||x<-10?3:2;
    if(!rear&&lip<2.2)k=lip<.85?0:4;
    else if(y<-12&&x<-3)k=4;
    if(y===Math.floor(5-Math.abs(x)*.32)&& (rear||lip>3))k=3;
    put(x,y,k);
   }
   if(v!==0){
    const dx=Math.round(side*(long?23:19)+(rear?swing*.6:0)),dy=(rear?(long?6:1):long?-6:-10)+Math.round(swing*(rear?.55:1));
    if(v===4){
     shape(1,-11,-11,11,-11,dx,dy+2);
     shape(3,-11,-13,10,-13,dx,dy);
     shape(2,-10,-12,6,-11,dx,dy);
    }else{
    shape(1,dx-10,-15,dx+1,dy,dx-2,dy+2,dx-14,-6);
    shape(3,dx-13,-16,dx-5,-14,dx,dy,dx-7,dy-4,dx-14,-9);
    shape(2,dx-14,-12,dx-7,-12,dx-2,dy,dx-12,-6);
    }
    if(long){put(dx,dy+1,5);put(dx,dy+2,4)}
   }
  }
 }else if(id==='robin_hat'){
  const tip=-Math.round(side*5);
  shape(2,-15,-7,-10+tip,-17,tip,-21,10,-16,15,-7,11,-5,-12,-5);
  shape(3,-14,-8,-9+tip,-16,tip,-20,7,-16,-6,-14);
  shape(1,-17,-9,0,-7,17,-14,14,-5,0,-4,-13,-5);
  shape(4,-17,-10,0,-8,17,-15,14,-10,0,-6,-14,-7);
  const pin=Math.round(10*front+side*3);
  shape('#721e29',pin,-9,pin+4,-22,pin+15,-27,pin+11,-19,pin+7,-18,pin+8,-17);
  shape('#da4634',pin+1,-12,pin+5,-22,pin+14,-26,pin+9,-20);
  shape('#ff9451',pin+3,-16,pin+6,-22,pin+13,-25);
  shape('#efb746',pin-2,-10,pin,-13,pin+2,-10,pin,-8);
 }else if(id.endsWith('circlet')){
  for(let x=-13;x<=13;x++){
   const y=Math.round(-6+Math.sqrt(1-(x/13)**2)*2+front);
   for(let j=0;j<3;j++)put(x,y-j,[1,3,4][j]);
  }
  if(!rear){
   shape(4,center-4,-6,center,-10,center+4,-6,center,0);
   shape(id==='moon_circlet'?'#267dab':'#b62b50',center-2,-5,center,-8,center+2,-5,center,-2);
   put(center,-6,5);
  }
 }else{
  const horn=id==='horned_helm',night=id.startsWith('reed');
  for(let y=-17;y<=6;y++)for(let x=-14;x<=14;x++){
   const w=y<-6?Math.sqrt(1-((y+6)/11.8)**2)*14.8:14-.17*(y+6);
   if(Math.abs(x)>w)continue;
   const dist=Math.abs(x-center);
   if(!rear&&y>-4&&dist<(night?9:10))continue;
   let k=x>9||y>3?1:x>4?2:x<-9?2:3;
   if(y<-12&&x<2)k=4;
   if(y===-5||y===-6)k=night||horn?4:2;
   if(y===-4)k=0;
   if(dist<2&&y<-5)k=4;
   if(y===-5&&(x+12)%6===0)k=5;
   put(x,y,k);
  }
  if(v===0){
   shape(2,center-2,-5,center+2,-5,center+1,night?5:1,center,night?6:2,center-1,1);
   put(center,-5,5);
  }
  if(horn)for(const sign of [-1,1]){
   if(v===2&&sign<0)continue;
   const x=Math.round(sign*11*Math.abs(front)+side*4);
   shape(4,x-3,-12,x+sign*8,-15,x+sign*10,-22,x+sign*10,-13,x+sign*5,-8,x,-8);
   shape(5,x,-12,x+sign*8,-15,x+sign*10,-21,x+sign*8,-13);
  }
 }
 for(const [i,k] of dots){
  const x=i%64,y=i>>6;
  if(!unlined)for(const n of [-1,1,-64,64])if(!dots.has(i+n)){pen.fillStyle=colors[0];pen.fillRect(x+n%64,y+Math.trunc(n/64),1,1)}
  pen.fillStyle=colors[k]||k;pen.fillRect(x,y,1,1);
 }
 stamps.set(key,sheet);return sheet;
}
export function headLayer(c,h,d,id,inside){
 if(!paints[id]||inside&&!id.endsWith('_hood'))return;
 const m=c.__motion||{},phase=(m.phase||0)*Math.PI*2;
 const wind=m.wind??(m.action==='run'?1:m.action==='walk'?.4:0);
 const swing=id.endsWith('_hood')?Math.round(Math.sin(phase*(wind?2:1)-1.24)*(.57+wind*1.7)-wind*2.5-(m.follow||0)*4):0;
 const image=tile(id,Math.min(d,8-d),inside,m.tip??swing,c.__unlined);
 c.save();c.translate(h.x,h.y);if(d>4)c.scale(-1,1);c.imageSmoothingEnabled=false;
 c.drawImage(image,-16,-15,32,24);c.restore();
}

// Sweep a soft clearance volume down each sleeve. Keep the neckline pinned.
export function clearSleeves(rows,p,m){
 if(!['walk','run','dash'].includes(m?.action))return;
 const arms=['L','R'].map(s=>[p['shoulder'+s],p['elbow'+s],p['hand'+s]]);
 for(const [i,row] of rows.entries()){
  const t=i/(rows.length-1);
  const offsets=arms.map(([a,b,h])=>{
   const push=Math.max(0,a[1]-b[1],(a[1]-h[1])*.81);
   return Math.min(8,push)*Math.sin(Math.min(1,t*1.42)*Math.PI*.62);
  });
  for(const pt of new Set([row.left,row.right,...row.segments.flatMap(s=>[s.left,s.right])])){
   const u=Math.max(0,Math.min(1,(pt[0]+6)/12));
   const push=offsets[0]*(1-u)+offsets[1]*u;
   pt[1]-=push;pt[2]+=push*.25*t;
  }
 }
}
