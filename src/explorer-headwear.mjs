import {railwayRaster,railwayRasterReady} from './railway-raster-health.mjs';
// Half-unit pixels share the face trace's origin. Reflect the whole stamp, including trim.
const paints={
 safari_hat:'30282b 654532 b67b43 d6a66d c7a16e eed0a0',
 maple_straw_hat:'493027 785032 a6743a c8954e e5b866 f8db8a',
 maple_bowler_hat:'27232d 40333a 62464a 805c57 a68069 d5aa7c',
 marlow_hat:'302127 513326 795039 a57548 d3a565 f4cf87',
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
 if(railwayRasterReady(stamps.get(key)))return stamps.get(key);
 stamps.delete(key);
 const sheet=railwayRaster(64,48,'explorer-headwear').canvas;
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
  const reedwatch=id.startsWith('reedwatch_');
  const long=id==='warlock_hood'||id==='rasputin_hood';
  if(inside){
   shape(1,-12,5,-14,-6,-8,-14,9,-14,14,-5,12,5,6,10,0,11,-7,9);
   shape(0,-11,5,-11,-7,11,-7,11,5,5,9,-5,9);
  }else{
   for(let y=-18;y<=12;y++)for(let x=-16;x<=16;x++){
    const ridge=long?Math.abs(x-side*5)*.28:Math.abs(x)*.11;
    const width=y<-6?15.1*Math.sqrt(Math.max(0,1-((y+6)/12.5)**2)):14.5-Math.max(0,y)*.39;
    if(y<-18+ridge*.36)continue;
    if(Math.abs(x)>width||y>10.8-.036*(x+2*side)**2)continue;
    // Follow the brow, clear the eyes, then turn inward at the jaw.
    const offset=Math.abs(x+[0,6,10,0,0][v]);
    // Deepen the fabric at the forehead, easing back out near the eyes.
    const drop=reedwatch?Math.max(0,4-offset*.28):0;
    const brow=Math.max(0,-y-2+drop),jaw=Math.max(0,y-2);
    const lip=offset-(v===0?11.6:12.1)
      +brow*(.48+.056*brow)+jaw*jaw*.14;
    if(!rear&&lip<0)continue;
    let k=x>9||y>5?1:x>4||y>2?2:y<-14||x<-10?3:2;
    if(reedwatch&&!rear&&y<-2&&lip<3.5)k=lip<1?0:lip<2?1:3;
    else if(!rear&&lip<2.2)k=lip<.85?0:4;
    else if(y<-12&&x<-3)k=4;
    if(y===Math.floor(5-Math.abs(x)*.32)&& (rear||lip>3))k=3;
    put(x,y,k);
   }
   // A tapered return under the cheek, with a rolled fold at the nape.
   if(rear){
    shape(1,-13,1,-8,5,1,7,12,3,9,8,1,11,-7,9);
    shape(2,-12,2,-6,5,3,7,10,5,4,8,-5,7);
    shape(3,-10,4,-4,6,2,7,-6,6);
   }else{
    for(const sign of [-1,1]){
     if(v>0&&sign<0)continue;
     const shift=[0,5,9][v];
     const fold=(k,...coords)=>shape(k,...coords.map((n,i)=>i%2?n:sign*n-shift*Math.max(0,(14-n)/11)));
     fold(1,14,0,12,6,5,11,2,10,9,6);
     fold(2,14,0,11,6,4,10,10,4);
     fold(3,13,1,11,5,6,8,10,4);
     fold(4,11,3,10,6,7,7);
    }
   }
   if(long){
    const crest=Math.round(side*6);
    shape(2,crest-9,-15,crest,-21,crest+7,-14,crest,-13);
    shape(3,crest-8,-15,crest,-20,crest-2,-16);
   }else if(id==='leather_hood'){
    for(let x=-8;x<=8;x+=4)put(x,-15+Math.floor(Math.abs(x)/4),4);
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
    if(long){put(dx,dy-1,2);put(dx,dy,1);put(dx,dy+1,5);put(dx,dy+2,4)}
   }
  }
 }else if(id==='safari_hat'){
  const s=Math.round(-side*3),w=v===2?13:14;
  shape(0,s-w,-10,s-w,-17,s-9,-23,s-3,-26,s+5,-25,s+11,-21,s+w,-15,s+w,-9);
  shape(2,s-w+1,-11,s-w+1,-17,s-8,-22,s-3,-25,s+5,-24,s+10,-20,s+w-1,-15,s+w-1,-10);
  shape(3,s-w+2,-16,s-8,-22,s-3,-24,s+2,-24,s+4,-20,s+3,-14);
  shape(4,s-9,-21,s-3,-24,s+1,-24,s-4,-22);
  shape(1,s-1,-24,s+1,-23,s+3,-17,s+3,-12,s+2,-12,s+1,-18);
  shape(4,s-2,-24,s-1,-24,s+1,-18,s+1,-13,s,-13,s-1,-19);
  shape(1,s-w+1,-13,s+w-1,-13,s+w,-10,s-w,-10);
  shape(4,s-w+2,-13,s+w-2,-13,s+w-2,-12,s-w+2,-12);
  const b=Math.round(-side*4);
  shape(0,b-19,-11,b-14,-13,b+12,-13,b+19,-10,b+18,-7,b+10,-5,b-10,-5,b-19,-8);
  shape(2,b-18,-10,b-13,-12,b+11,-12,b+18,-10,b+16,-8,b+9,-7,b-10,-7,b-17,-9);
  shape(3,b-17,-10,b-12,-11,b+9,-11,b+14,-10,b+8,-9,b-10,-9);
  shape(4,b-16,-10,b-11,-11,b+2,-11,b+4,-10,b-10,-10);
  for(const x of [s-8,s-5]){put(x,-16,1);put(x,-15,3);}
  if(!rear){const pin=s-Math.round(side*8);shape(4,pin-2,-13,pin+2,-13,pin+2,-10,pin-2,-10);put(pin,-12,5);put(pin,-11,1);}
 }else if(['marlow_hat','maple_straw_hat','maple_bowler_hat'].includes(id)){
  // A felt crown with a turned brim. The brim shifts forward in profile.
  const shift=Math.round(-side*5),width=v===2?10:12;
  const rise=id==='maple_bowler_hat'?3:id==='maple_straw_hat'?-2:2;
  shape(0,shift-width,-9,shift-width+1,-16,shift-6,-21-rise,shift+2,-20-rise,shift+width-1,-17,shift+width,-9);
  shape(2,shift-width+1,-10,shift-width+2,-16,shift-5,-20-rise,shift+2,-19-rise,shift+width-2,-16,shift+width-1,-10);
  shape(3,shift-width+2,-15,shift-5,-19-rise,shift+1,-18,shift+width-3,-16,shift-1,-15);
  shape(4,shift-width+3,-16,shift-5,-19-rise,shift-1,-19-rise,shift-6,-17);
  shape(1,shift-width+1,-12,shift+width-1,-12,shift+width,-9,shift-width,-9);
  shape(3,shift-width+2,-12,shift+width-2,-12,shift+width-2,-11,shift-width+2,-11);
  const reach=v===2?17:19,off=Math.round(-side*3),curve=rear?-11:-7;
  shape(0,off-reach,-11,off-reach+4,-13,off-9,-10,off+9,-10,off+reach-3,-13,off+reach,-11,off+reach-3,-7,off+7,curve+2,off-9,curve+2,off-reach+2,-8);
  shape(2,off-reach+1,-11,off-reach+4,-12,off-8,-9,off+8,-9,off+reach-3,-12,off+reach-1,-11,off+reach-4,-8,off+7,curve,off-8,curve,off-reach+3,-9);
  shape(4,off-reach+2,-11,off-reach+5,-12,off-8,-10,off+3,-9,off-8,-9,off-reach+4,-10);
  if(id==='maple_straw_hat'){
   for(let x=shift-width+3;x<shift+width-2;x+=3){
    put(x,-15,3);put(x+1,-17,4);
   }
  }
  if(!rear){shape(4,shift-width+3,-12,shift-width+6,-12,shift-width+6,-10,shift-width+3,-10);put(shift-width+4,-12,5);}
 }else if(id==='robin_hat'){
  // The bycocket peaks over the brow. Fold the brim up at the
  // back, leaving the beak in front of the hairline in profile.
  const beak=-15-Math.round(side*7),peak=Math.round(6*side);
  shape(2,beak+2,-7,-10,-15,peak-3,-20,peak+4,-19,14,-13,14,-6);
  shape(3,beak+3,-8,-10,-15,peak-3,-19,peak+2,-18,-5,-12);
  shape(4,-12,-13,peak-3,-19,peak,-19,-7,-14);
  if(v===0||v===4){
   const mid=rear?-10:-5;
   shape(1,-16,-12,0,mid-2,16,-12,13,-4,0,mid+2,-13,-4);
   shape(3,-16,-13,0,mid-2,16,-13,12,-7,0,mid,-12,-7);
   shape(4,-16,-13,0,mid-2,16,-13,12,-10,0,mid-1,-12,-10);
  }else{
   shape(1,beak,-7,-5,-8,16,-14,13,-5,6,-4,-10,-4);
   shape(3,beak,-7,-4,-9,16,-15,13,-8,5,-6,-12,-6);
   shape(4,beak,-7,-4,-9,16,-15,11,-12,-6,-7);
   shape(2,beak,-7,-7,-6,6,-6,-7,-5);
  }
  // The brooch never moves. Bend the vane progressively along
  // the shaft, with the light edge following the same curve.
  const pin=Math.round(9*front+side*4),baseY=v===0?-8:-10;
  const flex=Math.max(-6,Math.min(6,swing));
  const vane=(u,w)=>[pin+(12*u+w)*(front<-.8?-1:1)+side*flex*u*u*.48,
                       baseY-15*u+flex*u*u+w*.65];
  const plume=(k,...pairs)=>shape(k,...pairs.flatMap(([u,w])=>vane(u,w)));
  plume('#852635',[0,0],[.46,-2],[.86,-1.4],[1,0],[.66,2],[.34,2],[.18,1]);
  plume('#dd4435',[.15,0],[.49,-1.5],[1,0],[.65,1],[.5,.3],[.45,1.6]);
  plume('#ffa359',[.2,0],[.55,-.8],[.92,0],[.5,0]);
  shape('#efb746',pin-2,baseY,pin,baseY-2,pin+2,baseY,pin,baseY+2);
  put(pin,baseY-1,5);
 }else if(id.endsWith('circlet')){
  const radius=v===0||v===4?9:10,gem=-Math.round(side*9);
  for(let x=-radius;x<=radius;x++){
   const y=Math.round(-8.5+Math.sqrt(1-(x/radius)**2)*1.35+.3*front);
   put(x,y,2);put(x,y-1,4);
  }
  if(!rear){
   const half=v===2?1.7:2.6;
   shape(4,gem-half,-8,gem,-11,gem+half,-8,gem,-5);
   shape(id==='moon_circlet'?'#267dab':'#b62b50',gem-half+1,-8,gem,-10,gem+half-1,-8,gem,-6);
   put(gem,-9,5);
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
  if(night){
   const x=Math.round(side*3);
   shape(1,x-6,-15,x-3,-20,x+4,-20,x+7,-14);
   shape(3,x-4,-16,x-2,-19,x+3,-19,x+4,-16);
   for(let sign of [-1,1]){
    if(!rear&&v===2&&sign<0)continue;
    shape(1,sign*11,-4,sign*14,-4,sign*14,3,sign*10,8,sign*9,2);
    shape(3,sign*10,-3,sign*12,-3,sign*11,5,sign*10,6);
    put(sign*11,0,5);
   }
  }else if(!horn){
   const x=Math.round(side*2);
   shape(2,x-3,-15,x,-20,x+4,-15,x+2,-9,x,-7);
   shape(4,x-2,-15,x,-19,x,-10);
   if(!rear){
    const px=Math.round(center*.85);
    shape(4,px-4,-7,px,-11,px+4,-7,px,-3);
    shape('#387b9e',px-2,-7,px,-10,px+2,-7,px,-5);
    put(px,-8,5);
   }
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
 if(typeof document==="undefined"||!c.drawImage||!paints[id]||inside&&!id.endsWith('_hood'))return;
 const m=c.__motion||{},phase=(m.phase||0)*Math.PI*2;
 const wind=m.wind??(m.action==='run'?1:m.action==='walk'?.4:0);
 const feather=id==='robin_hat';
 const flutter=Math.sin(phase*2-1.05)+.31*Math.sin(phase*4-2.4);
 const swing=feather?Math.round(Math.min(6,Math.max(-3,
   wind*2.6+flutter*(.65+1.65*wind)+Math.sin(phase-.6)*.7+(m.follow||0)*7))):
   id.endsWith('_hood')?Math.round(Math.sin(phase*(wind?2:1)-1.24)*(.57+wind*1.7)-wind*2.5-(m.follow||0)*4):0;
 const image=tile(id,Math.min(d,8-d),inside,m.tip??swing,c.__unlined);
 c.save();c.translate(h.x,h.y);if(d>4)c.scale(-1,1);c.imageSmoothingEnabled=false;
 c.drawImage(image,-16,-15,32,24);c.restore();
}

// Sweep a soft clearance volume down each sleeve. Keep the neckline pinned.
export function clearSleeves(rows,p,m){
 if(!['walk','run','dash','slash'].includes(m?.action))return;
 const slash=m.action==='slash';
 const legs=["L","R"].map(s=>[p["hip"+s],p["knee"+s],p["foot"+s]]);
 const arms=['L','R'].map(s=>[p['shoulder'+s],p['elbow'+s],p['hand'+s]]);
 for(const [i,row] of rows.entries()){
  const t=i/(rows.length-1);
  // The shoulder pins lead the turn. The hem takes longer to
  // reverse, then swings back once before the recovery pose.
  const phase=m.phase||0;
  const pulse=(center,width)=>Math.exp(-(((phase-center-.13*t)/width)**2));
  const envelope=slash?Math.sin(Math.PI*phase)**2:0;
  const sweep=envelope*(4*pulse(.23,.15)-5.5*pulse(.49,.14)+3*pulse(.71,.12));
  const flare=envelope*(3*pulse(.2,.2)+6*pulse(.47,.19));
  const offsets=arms.map(([a,b,h])=>{
   const push=Math.max(0,a[1]-b[1],(a[1]-h[1])*.81);
   return Math.min(8,push)*Math.sin(Math.min(1,t*1.42)*Math.PI*.62);
  });
  for(const pt of new Set([row.left,row.right,...row.segments.flatMap(s=>[s.left,s.right])])){
   const u=Math.max(0,Math.min(1,(pt[0]+6)/12));
   let push=offsets[0]*(1-u)+offsets[1]*u;
   // A raised heel or trailing calf catches the inside lining. Interpolate
   // along the shin and ease the lift out toward the opposite corner.
   for(let n=0;n<2;n++){
     const [hip,knee,foot]=legs[n];
     for(const [a,b] of [[hip,knee],[knee,foot]]){
       const dz=b[2]-a[2],v=Math.max(0,Math.min(1,(pt[2]-a[2])/(dz||.01)));
       const near=Math.max(0,1-Math.abs(pt[2]-a[2]-v*dz)/6);
       const weight=.45+.55*(n?u:1-u);
       push=Math.max(push,Math.min(9,pt[1]-a[1]-(b[1]-a[1])*v+2.8)*near*weight*t);
     }
   }
   // Keep the lower corners wrapped around the outside of the
   // hips instead of letting a swinging arm pull both edges away.
   const edge=2*u-1;
   const wrap=edge*edge*t*t;
   push*=1-.22*wrap;
   pt[0]+=edge*1.15*t*t+sweep*t*t;
   pt[1]-=push+flare*t*t*(1-.33*edge*edge)-1.1*wrap;
   pt[2]+=push*.18*t+flare*t*t*(.32+.17*edge)-wrap;
  }
 }
}

export const hasHeadwear=id=>Object.hasOwn(paints,id);

export function fitHood(id,item){
 if(hasHeadwear(id)||!item)return;
 const base=(item.artColor||item.color||'').match(/^#([0-9a-f]{6})$/i)?.[1]||'475364';
 const tint=k=>base.match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*k)).toString(16).padStart(2,'0')).join('');
 paints[id]=[tint(.4),tint(.68),base,tint(1.23),tint(1.58),'edd99b'].join(' ');
}
