// Published references and lot-by-lot changes are in docs/design/MAPLE_COURT.md.
// Local +Y points out of the front door. Rotate footprints, never the camera.
export const directions=[[0,1],[-1,0],[0,-1],[1,0]];
export function cottagePlan({left,top,right,front,index,style,turn}){
 const [nx,ny]=directions[turn],walls=[],doors=[],rugs=[],furniture=[];
 const w=turn%2?front-top:right-left,h=turn%2?right-left:front-top;
 const point=(u,v)=>({x:(right+left)/2+(u-w/2)*ny+(v-h/2)*nx,y:(front+top)/2-(u-w/2)*nx+(v-h/2)*ny});
 function rect(u,v,a,b){
  const p=point(u+a/2,v+b/2),width=turn%2?b:a,height=turn%2?a:b;
  return {x:p.x-width/2,y:p.y-height/2,w:width,h:height};
 }
 function edge(vertical,fixed,start,end,holes=[]){
  const span=(a,b)=>vertical?rect(fixed,a,12,b-a):rect(a,fixed,b-a,12);
  for(const [a,b,kind] of holes){
   if(a>start)walls.push({...span(start,a),kind:'wall'});
   if(kind==='door')doors.push({...span(a,b),open:true});
   else walls.push({...span(a,b),kind:'window'});
   start=b;
  }
  if(end>start)walls.push({...span(start,end),kind:'wall'});
 }
 const entrance=[322,181,222,192,197,56,222,182][index];
 const door=x=>[x-24,x+24,'door'];
 const windows=[[w*.23|0,w*.23+40|0],[w-99,w-59]].filter(([a,b])=>b<entrance-33||a>entrance+33);
 edge(false,h-12,0,w,[...windows,door(entrance)].sort((a,b)=>a[0]-b[0]));
 edge(false,0,0,w,[[100,140],[w-105,w-65]]);
 for(const x of [0,w-12])edge(true,x,12,h-12,[[Math.floor(h*.48),Math.floor(h*.48)+40]]);
 const entry={...point(entrance,h),nx,ny};
 const prop=(kind,x,y,a,b,t=0,extra={})=>furniture.push({...rect(x,y,a,b),kind,artTurn:(turn+t)%4,surfaceItems:[],...extra});
 const rug=(x,y,a,b)=>rugs.push({...rect(x,y,a,b),kind:'rug',rugPattern:index%4});
 const divide=(y,a,b,...gaps)=>edge(false,y,a,b,gaps.map(door));
 const split=(x,a,b,...gaps)=>edge(true,x,a,b,gaps.map(door));
 function bedroom(x,y,width,height){
  const area=rect(x,y,width,height);
  const bx=area.x+(area.w-56)/2,by=area.y+18;
  rugs.push({x:bx-18,y:by-5,w:92,h:104,kind:'rug',rugPattern:(index+2)%4});
  furniture.push({kind:'bed',x:bx,y:by,w:56,h:82,artTurn:0});
  if(area.w>150)furniture.push({kind:'table',x:bx-30,y:by,w:24,h:24,lamp:true});
 }
 let bathroom;
 function bath(x,y,width,height){
  bathroom=rect(x,y,width,height);
  const {x:a,y:b,w:c,h:d}=bathroom;
  furniture.push({kind:'shower',x:a+c-58,y:b+5,w:52,h:80},{kind:'toilet',x:a+6,y:b+12,w:34,h:24,artTurn:3});
 }
 function kitchen(x,y,rotation=0){
  for(const [i,kind] of ['sink','counter','stove'].entries()){
   prop(kind,x+(rotation%2?0:i*32),y+(rotation%2?i*32:0),32,32,rotation,
    kind==='stove'?{surfaceItems:[{kind:'kettle'}]}:{});
  }
 }
 function lounge(x,y,wide=false){
  rug(x-6,y+6,102,100);
  prop('sofa',x,y,90,34);
  // The cabinet screen faces the sofa, opposite the sofa's seat direction.
  prop('table',x+17,y+67,56,30,2,{television:true});
  if(wide)prop('chair',x+104,y+55,22,22,1);
 }
 function dine(x,y){
  prop('table',x,y,62,38);
  for(const u of [x+4,x+36]){prop('chair',u,y-25,21,21);prop('chair',u,y+42,21,21,2);}
 }
 switch(index){
  case 0: // Full-width porch and private suite with dressing room.
   divide(222,12,w-12,322);split(398,12,222,169);
   divide(117,410,536,475);split(536,12,222,167);
   bedroom(32,18,210,175);prop('dresser',415,20,80,29);
   bath(548,12,168,210);
   kitchen(24,240);prop('counter',24,272,32,92,3);
   dine(173,319);lounge(493,249,true);prop('piano',615,398,86,34);
   prop('plant',60,410,24,24);prop('bookcase',218,21,84,29);
   // Twin beds share the rear suite and leave the hall to the bath clear.
   for(const x of [222,334]){rug(x-6,56,56,88);prop('bed',x,60,44,74);}
   break;
  case 1: // Living room opens into the eat-in kitchen, private rooms at right.
   split(216,12,h-12,106,290);divide(156,228,w-12);
   divide(344,228,w-12,316);bath(228,12,194,144);
   bedroom(228,168,194,176);prop('dresser',354,371,58,28);
   kitchen(20,20);prop('counter',20,52,32,52);dine(83,115);lounge(35,258);
   break;
  case 2: // Kitchen window on street, bathroom reached through the bedroom.
   divide(148,12,w-12,254);split(176,12,148,98);
   bath(12,12,164,136);bedroom(280,12,144,136);
   kitchen(25,h-48,2);prop('counter',25,h-110,32,62);lounge(310,184);
   prop('table',128,208,44,36);prop('chair',139,250,22,22,2);
   break;
  case 3: // Pantry hall between rear rooms and the breakfast bar.
   divide(146,12,w-12,151,265);split(211,12,146);
   bath(223,12,w-235,134);bedroom(14,12,156,134);
   prop('bookcase',20,160,70,26);kitchen(22,203);
   prop('counter',23,270,88,26,2);prop('chair',70,301,20,20,2);
   lounge(w-133,208);
   break;
  case 4: // Front kitchen, rear living room, side hall and front bedroom.
   split(218,12,h-12,47,230);divide(145,230,w-12);
   bath(230,12,w-242,133);for(const x of [18,63]){
    rug(w-x-39,h-98,42,78);
    furniture.push({kind:'bed',x:left+x,y:top+27,w:36,h:64,artTurn:0});
   }
   kitchen(20,h-49,2);prop('counter',20,h-107,32,58,3);
   lounge(36,20,true);prop('table',98,168,50,32);prop('chair',110,206,22,22,2);
   break;
  case 5: // Offset foyer, rear great room and narrow kitchen island.
   divide(205,92,w-12);split(84,217,h-12,275);split(186,217,h-12,252);
   bedroom(96,222,90,160);bath(198,217,w-210,h-229);
   lounge(25,28);kitchen(w-51,22,1);prop('counter',174,52,28,76,1);
   prop('chair',146,74,22,22,3);
   break;
  case 6: // Dining wing on left, central galley and deck-side sitting room.
   divide(166,12,w-12,62,245);split(184,12,166);
   bath(12,12,172,154);bedroom(236,12,184,154);
   kitchen(133,204,1);dine(24,249);lounge(w-139,221);
   prop('bookcase',w-111,h-54,82,26);break;
  case 7: // L kitchen, compact inner bath and an off-centre bedroom.
   divide(137,12,w-12,174);split(206,12,137,78);
   bedroom(232,12,132,125);bath(12,12,150,125);split(162,12,137,80);
   kitchen(20,h-50,2);prop('counter',20,h-114,32,64);lounge(261,167);break;
 }
 // Stock galley cabinets beside the world-left wall must meet its inner
 // face. Shift only near-wall fixtures, leaving islands, windows, and
 // the rotated neighboring kitchens at their authored coordinates.
 const galley=furniture.filter(f=>['sink','counter','stove'].includes(f.kind));
 const shifted=new Set();
 // Shift each contiguous horizontal run as a unit, so pushing its sink
 // against the wall cannot open a gap between the sink and countertop.
 const leftWall=walls.filter(q=>q.x===left&&q.w===12);
 for(const f of galley){
  const gap=f.x-(left+12);
  if(shifted.has(f)||gap<=0||gap>14)continue;
  const backed=leftWall.some(q=>q.y<=f.y&&q.y+q.h>=f.y+f.h)||
   leftWall.filter(q=>q.y<f.y+f.h&&q.y+q.h>f.y).reduce((n,q)=>n+Math.min(f.y+f.h,q.y+q.h)-Math.max(f.y,q.y),0)>=f.h;
  if(!backed)continue;
  const run=[f];let edge=f.x+f.w;
  for(;;){const next=galley.find(q=>!shifted.has(q)&&!run.includes(q)&&q.x===edge&&q.y===f.y&&q.h===f.h);if(!next)break;run.push(next);edge+=next.w;}
  for(const q of run){q.x-=gap;shifted.add(q);}
  if(run.length===1)f.artTurn=3;
 }
 const porch=index===0?rect(36,h,620,108):null;
 if(porch){
  for(const x of [38,638])for(const y of [h+2,h+90])prop('porch_post',x,y,16,16,0,{awningPostHeight:y<h+20?76:60,artTopPad:84});
  for(const x of [256,398])prop('porch_post',x,h+90,16,16,0,{awningPostHeight:60,artTopPad:84});
  for(const x of [76,590])prop('plant',x,h+58,22,22,0,{flowers:true});
  prop('chair',442,h+40,22,22,3);prop('chair',532,h+40,22,22,1);
  prop('plant',488,h+40,22,22,0,{flowers:true});
 }
 // Append new pieces so existing saves keep their original damage keys.
 if(index===4){
  furniture.push({kind:'bed',x:left+108,y:top+27,w:36,h:64,artTurn:0});
  prop('chair',72,173,21,21,3);prop('chair',153,173,21,21,1);
 }
 if(index===7){prop('table',109,168,44,36);prop('chair',80,176,22,22,3);}
 const dining=furniture.find(f=>f.kind==='table'&&!f.television&&!f.lamp)||
  furniture.find(f=>f.kind==='counter'&&Math.max(f.w,f.h)>70);
 dining.dining=true;
 // The three corner parcels have their gardens south of the house.
 // Append the cut pieces to keep all unrelated saved damage keys stable.
 const side=[3,6,7].includes(index);
 const offset=[322,176,248,60,181,172,336,72][index];
 const rear=side?{x:left+offset,y:front,nx:0,ny:1}:{...point(offset,0),nx:-nx,ny:-ny};
 const vertical=!!rear.nx,axis=vertical?'y':'x',size=vertical?'h':'w';
 const opening=side?{x:rear.x-24,y:front-12,w:48,h:12}:rect(offset-24,0,48,12);
 const wall=walls.find(f=>f.kind==='wall'&&f.x<=opening.x&&f.y<=opening.y&&
  f.x+f.w>=opening.x+opening.w&&f.y+f.h>=opening.y+opening.h);
 const end=opening[axis]+48;
 walls.push({...wall,[axis]:end,[size]:wall[axis]+wall[size]-end});
 wall[size]=opening[axis]-wall[axis];
 doors.push({...opening,open:true,garden:true});
 return {left,top,right,front,rear,cx:entry.x,index,style,turn,entry,porch,doors,rugs,walls,furniture,bathroom};
}
