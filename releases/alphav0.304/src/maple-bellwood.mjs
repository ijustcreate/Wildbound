import {X,Y} from './maple-court.mjs';
import {bells} from './maple-woodland.mjs';
import {drawEasterButterfly} from './easter-butterflies.mjs';

const colors=['#f7ab4c','#74d7d5','#e393be'];
const symbols=[
 ['  #  ','  ## ','#####','#####',' +++ ',' +++ ','  +  '],
 ['      ','   ##+','  ### ','##++# ',' ###  ','  #   '],
 ['#   #','## ##','#+++#','  #  ',' # # ']
];
const lit=(mask,i)=>!!(mask&(1<<i));
const count=mask=>Number(lit(mask,0))+Number(lit(mask,1))+Number(lit(mask,2));
export function islandTarget(g,p){
 if(!g.trainTest?.finalGame||p.x<X(168)||p.y<Y(258))return;
 const state=g.trainTest.finalGame;
 for(const [u,v,name,i] of bells){
  if(Math.hypot(p.x-X(u),p.y-Y(v))>49)continue;
  const label=i===4?'READ TRAIL SIGN':i===3?state.bellwoodOpen?'PLAY MELODY':count(state.bellwood)===3?'OPEN CACHE':'CHECK CACHE':
   'RING '+name.toUpperCase()+' · '+count(state.bellwood)+'/3';
  return {island:i,label};
 }
}
function strike(g,p,i){
 g.onSound?.({synthesis:'lobby-bell',key:'bellwood-'+i,gain:.33,rate:[1,1.25,1.5][i]},p);
}
const notes=new WeakMap();
export function useIsland(g,p,i){
 const state=g.trainTest.finalGame;
 const say=text=>{g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+6;return true;};
 if(i===4)return say('Bellwood Island · Ring the three woodland chimes. Find the old oak where the trails meet.');
 if(i===3){
  if(count(state.bellwood)<3){
   const missing=['acorn by the river','sparrow on the north trail','butterfly in the south meadow'].filter((_,k)=>!lit(state.bellwood,k));
   return say('The oak is listening for the '+missing[0]+'.');
  }
  const opened=state.bellwoodOpen;
  if(!opened){state.bellwoodOpen=true;p.coins=(p.coins||0)+5;}
  notes.set(state,{i,start:g.time,next:1});
  strike(g,p,0);
  return say(opened?'The grove answers your song.':'The hollow oak opens! Five coins and a cloud of butterflies.');
 }
 state.bellwood=(state.bellwood||0)|(1<<i);
 notes.set(state,{i,start:g.time});
 strike(g,p,i);
 const n=count(state.bellwood);
 return say(bells[i][2]+' chime · '+n+'/3 · '+(n===3?'Open the cache beneath the old oak.':'Follow the curling path to the next chime.'));
}
export function tickBellwood(g){
 const state=g.trainTest.finalGame,n=notes.get(state);
 if(n?.i===3&&n.next<3&&g.time-n.start>=n.next*.34)strike(g,{x:X(212),y:Y(292)},n.next++);
}
function monument(c,i,mask,open,age,t){
 const ink='#352733',dark='#5d3830',wood='#915036',tan='#c77d44',edge='#f4c27a',gold='#dea646';
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const beam=(x,y,w,h)=>{
  r(x,y,w,h,ink);r(x+1,y+1,w-2,h-3,dark);r(x+2,y+1,w-4,h-5,wood);
  r(x+2,y+1,w-5,1,tan);r(x+2,y+2,1,h-6,tan);
 };
 r(-19,0,39,7,'#25213355');r(-14,-2,28,11,'#25213344');
 if(i===3){
  beam(-21,-16,42,22);
  for(let j=0;j<3;j++)r(-18,-11+j*5,36,1,dark);
  beam(-22,open?-33:-25,44,13);
  if(open){r(-19,-21,38,10,ink);r(-15,-17,29,4,dark);}
  for(const x of [-16,12]){r(x,-23,4,27,ink);r(x+1,-22,2,25,'#838981');r(x+1,-15,2,2,edge);}
  for(let j=0;j<3;j++){
   const x=j*7-9;r(x-1,-10,7,7,ink);r(x,-9,5,5,lit(mask,j)?colors[j]:dark);
   if(lit(mask,j))r(x,-9,3,2,'#fff2ac');
  }
  if(mask===7&&!open)for(let j=0;j<3;j++){
   const x=j*14-14,y=-28-(t*14+j*8)%22;r(x-2,y,5,1,edge);r(x,y-2,1,5,'#fffbd9');
  }
  return;
 }
 if(i===4){
  beam(-5,-52,10,57);beam(-23,-48,46,18);beam(-19,-30,38,14);
  for(let j=0;j<3;j++){r(-15+j*11,-44,7,6,colors[j]);r(-16+j*11,-38,9,2,edge);}
  r(-11,-24,21,2,edge);for(let j=0;j<5;j++)r(8+j,-28+j,2,10-j*2,edge);
  return;
 }
 for(const x of [-15,9]){beam(x,-39,7,44);r(x,-4,8,9,ink);r(x+1,-4,6,5,'#72766a');}
 beam(-19,-43,39,9);
 for(let row=0;row<7;row++){
  const w=22-3*row;
  r(-w,-44-2*row,w*2+1,4,ink);r(1-w,-44-2*row,w*2-1,2,row%2?'#48625a':'#607b67');
  r(1-w,-44-2*row,3,2,'#9eab74');
 }
 beam(-9,-54,19,17);
 symbols[i].forEach((row,y)=>[...row].forEach((v,x)=>{if(v!==' ')r(x*2-5,y*2-53,2,2,v==='+'?edge:colors[i]);}));
 const swing=age<2?Math.sin(age*15)*(2-age)*2:Math.sin(t*1.9+i);
 for(let j=-1;j<=1;j++){
  const x=j*6+swing,y=-29+Math.abs(j)*4;
  r(j*6,-35,1,11,dark);r(x-2,y,5,15,ink);r(x-1,y+1,3,12,lit(mask,i)?colors[i]:gold);
  r(x-1,y+1,1,11,edge);r(x-1,y+16,3,3,lit(mask,i)?colors[i]:tan);
 }
 if(lit(mask,i))for(let j=0;j<5;j++)r(19*Math.sin(t+j*4),-9-(t*12+j*11)%45,2,2,colors[i]);
}
export function drawBellwood(g,bounds,objects,mini){
 const state=g.trainTest?.finalGame,n=notes.get(state),t=g.time||0;
 for(const [u,v,,i] of bells){
  const x=X(u),y=Y(v);
  if(x<bounds.left-140||x>bounds.right+140||y<bounds.top-120||y>bounds.bottom+180)continue;
  const age=n?.i===i?t-n.start:Infinity;
  objects.push({depth:y+6,courtPaint:c=>{
   c.save();c.translate(x,y);monument(c,i,state?.bellwood||0,state?.bellwoodOpen,age,t);c.restore();
  }});
  if(i===3&&!mini&&age>=0&&age<7)for(let j=0;j<14;j++){
   const a=j*2.4+age*.85,r=8+age*16;
   objects.push({depth:y+120,courtPaint:c=>{
    c.save();c.globalAlpha*=Math.min(1,7-age);
    drawEasterButterfly(c,{x:x+r*Math.cos(a),y:y+r*.42*Math.sin(a),heading:Math.sin(a),altitude:20+age*12,phase:t*11+j,flying:true});c.restore();
   }});
  }
 }
}
