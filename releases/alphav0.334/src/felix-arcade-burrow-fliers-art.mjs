// Native 14px Burrow flier sprites. Keep the authored tile centre, fit,
// pressure, collision and ghost phasing untouched. No atlas downsample.
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
export function drawBurrowFlier(c,a,id,x,y,time=0,action='idle'){
 if(id!=='bat'&&id!=='ghost')return false;
 const frame=(Math.floor(time*(id==='bat'?10:5)+(a.uid||0))%4+4)%4,dir=a.dir??0,side=dir===1||dir===3,flip=dir===1;
 const f=(u,v,w,h,col)=>rect(c,x+(flip?-u-w:u),y+v,w,h,col);
 const hurt=(a.pressure||0)>.45;
 if(id==='ghost'){
  const edge='#324c58',deep='#598889',mid='#8ec3b5',light='#d1e8cd',shine='#f1f4df',face='#25404a';
  // Broad hood and trailing scallops; face is intentionally built at pixel
  // scale rather than shrinking two atlas eyes into a single vague dot.
  const tail=[0,1,2,1][frame],offset=side?1:0;
  f(-3+offset,-6,6,1,edge);f(-5+offset,-5,10,2,edge);f(-6+offset,-3,12,7,edge);
  f(-4+offset,-5,8,2,light);f(-5+offset,-3,10,5,mid);f(-4+offset,-3,8,3,light);
  f(-3+offset,-4,5,1,shine);f(-4+offset,2,8,2,deep);f(-4+offset,3,3,2+(tail>1?1:0),mid);
  f(-1+offset,3,3,4-(tail>0?1:0),mid);f(2+offset,3,2,2+(tail>0?1:0),mid);
  f(-6+offset,1,2,2,mid);f(4+offset,1,2,2,light);
  if(dir===2){f(-3,-2,2,2,face);f(2,-2,1,2,face);f(-1,1,2,1,deep);}
  else if(side){f(0,-2,2,3,face);f(3,-2,1,2,face);f(1,-2,1,1,shine);f(2,1,2,1,face);}
  else{f(-3,-2,2,3,face);f(2,-2,2,3,face);f(-3,-2,1,1,shine);f(2,-2,1,1,shine);f(-1,2,3,1,face);}
  if(hurt||action==='attack')f(-1,1,2,2,face);
 }else{
  const ink='#312b43',shade='#5e436d',mem='#8d638b',lit='#b987a4',fur='#684762',eyes='#edc884';
  // Broad scalloped membrane with a recognizable wing finger/spar.
  // Each signed side uses a native 5px-wide authored pose (full span 15px).
  const poses=[
   [[-5,6,1],[-4,5,2],[-3,3,4],[-2,3,4],[-1,3,3],[0,3,2],[1,4,1]],
   [[-3,5,2],[-2,3,4],[-1,3,4],[0,3,4],[1,3,3],[2,4,1]],
   [[-2,3,2],[-1,3,3],[0,3,4],[1,3,4],[2,4,3],[3,5,2],[4,6,1]],
   [[-4,6,1],[-3,4,3],[-2,3,4],[-1,3,4],[0,3,3],[1,4,2],[2,5,1]]
  ];
  for(const sign of [-1,1]){
   const wing=(u,v,w,h,col)=>f(sign<0?-u-w:u,v,w,h,col);
   for(const [v,u,w] of poses[frame]){wing(u,v,w,1,w<3?shade:ink);if(w>=3)wing(u+1,v,w-2,1,mem);}
   // Highlight the top edge only, with dark fingers separating the membrane.
   const [vy,ux]=poses[frame][0];wing(ux,vy+1,1,1,lit);
   wing(4,frame===2?1:-1,1,1,lit);
  }
  f(-3,-3,6,6,ink);f(-2,-3,4,5,fur);f(-2,2,4,2,shade);f(-3,-5,2,2,ink);f(1,-5,2,2,ink);
  f(-2,-4,1,1,lit);f(1,-4,1,1,lit);f(-2,-2,4,1,mem);
  if(side){f(0,-2,2,1,eyes);f(2,0,2,1,ink);f(1,1,1,1,'#ddbd9c');}
  else if(dir===2){f(-2,-1,4,1,shade);}
  else{f(-2,-1,1,1,eyes);f(1,-1,1,1,eyes);f(-1,1,2,1,ink);if(action==='attack'||hurt)f(-1,2,2,1,'#dcbaac');}
 }
 return true;
}
