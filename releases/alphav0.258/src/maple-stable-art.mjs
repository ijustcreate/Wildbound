import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';

// The eave, sill and hitch retain the original stable ground anchor.
export function drawReedStable(c,p){
 const ink='#34272a',deep='#49302b',red='#874634',lit='#b86b43',trim='#e0ae70';
 const r=(col,x,y,w,h)=>{if(w>0&&h>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}};
 const poly=(col,pts)=>{
  const min=Math.ceil(Math.min(...pts.map(p=>p[1]))),max=Math.floor(Math.max(...pts.map(p=>p[1])));
  for(let y=min;y<=max;y++){
   const cuts=[];
   for(let i=0,j=pts.length-1;i<pts.length;j=i++){
    const [a,b]=pts[i],[u,v]=pts[j];
    if((b>y+.5)!==(v>y+.5))cuts.push(a+(u-a)*(y+.5-b)/(v-b));
   }
   cuts.sort((a,b)=>a-b);
   for(let i=0;i+1<cuts.length;i+=2)r(col,Math.ceil(cuts[i]),y,Math.ceil(cuts[i+1])-Math.ceil(cuts[i]),1);
  }
 };
 c.save();c.translate(Math.round(p.x),Math.round(p.y));
 r('#38322b55',-95,-6,198,18);r(deep,-91,-13,182,17);
 for(let x=-88;x<88;x+=18){r('#916044',x,-10,16,8);r('#c39461',x,-10,14,2);}
 // Right return, visible beneath the projecting eave.
 poly(ink,[[85,-92],[111,-120],[111,-36],[88,-8]]);
 poly('#66382e',[[89,-91],[108,-113],[108,-39],[89,-14]]);
 for(let y=-89;y<-18;y+=10){poly('#985538',[[90,y],[108,y-21],[108,y-17],[90,y+3]]);}
 r(ink,-90,-96,180,85);r(red,-86,-92,172,78);
 for(let y=-88,row=0;y<-15;y+=9,row++){
  r(row%3===0?'#a45436':red,-85,y,170,7);
  r(lit,-84,y,168,1);r(deep,-85,y+7,170,2);
  for(let x=-76+row%2*11;x<82;x+=27){r('#68382c',x,y+2,5,1);r('#c37a4c',x+6,y+2,2,1);}
 }
 // Recessed stall bays, beams, hay racks and hinged lower doors.
 for(const [n,x] of [-79,-25,29].entries()){
  r(ink,x-2,-85,48,70);r('#39282a',x+2,-81,40,61);
  r('#5e3b2b',x+3,-79,37,44);
  for(let y=-77;y<-40;y+=8){r('#795034',x+4,y,34,2);r('#34262a',x+4,y+3,34,1);}
  r('#80552e',x+5,-48,34,11);r('#bc8a3c',x+7,-47,30,6);
  for(let j=0;j<8;j++)r(j%3?'#e5b75e':'#f1ce7e',x+8+j*3,-49+(j*7+n)%4,3,2);
  for(let j=0;j<5;j++){r('#573c2e',x+7+j*7,-43,2,8);r(trim,x+7+j*7,-43,1,6);}
  r(ink,x,-32,44,18);
  for(let j=0;j<5;j++){r(j%2?'#965236':'#a95d3b',x+2+j*8,-30,7,14);r(lit,x+2+j*8,-30,1,11);}
  poly('#d09a61',[[x+3,-18],[x+5,-22],[x+38,-30],[x+40,-27]]);
  r(deep,x+1,-30,42,3);r(trim,x+2,-30,40,1);
  for(const yy of [-27,-19]){r('#413434',x+1,yy,8,3);r('#9c9580',x+3,yy,2,2);}
  r('#55423a',x+35,-25,5,4);r('#c6ad78',x+35,-25,3,1);
 }
 for(const x of [-89,-33,21,81]){
  r(ink,x,-96,9,84);r('#a86d43',x+2,-94,5,80);r(trim,x+2,-92,1,76);
  r('#574038',x-1,-20,11,7);r('#c39a69',x,-20,9,2);
 }
 // Gambrel roof with a slate side and hand-laid cedar courses.
 poly(ink,[[86,-91],[98,-123],[104,-151],[115,-124],[110,-96],[90,-85]]);
 poly('#53534c',[[89,-92],[99,-122],[104,-146],[112,-124],[108,-98]]);
 for(let j=0;j<5;j++)r('#747366',101+j,-116+j*4,6,1);
 const edge=(t)=>({y:Math.round(-92-56*t),l:Math.round(-99+24*t),r:Math.round(96+10*t)});
 poly(ink,[[-101,-91],[-76,-151],[106,-151],[99,-91]]);
 for(let row=0;row<14;row++){
  const a=edge(row/14),b=edge((row+1)/14);
  poly(row%3===0?'#654232':row%3===1?'#79503a':'#704734',[[a.l,a.y],[a.r,a.y],[b.r,b.y],[b.l,b.y]]);
  r('#a16e4a',a.l,a.y-1,a.r-a.l,1);
  for(let x=a.l+7+(row%2)*7;x<a.r-5;x+=15){
   r('#432e29',x,a.y-3,2,3);r('#b47c50',x+2,a.y-3,4,1);
  }
 }
 r(ink,-102,-94,202,5);r(trim,-99,-93,196,2);
 r(ink,-76,-152,184,4);r('#b88756',-74,-152,180,2);
 // Painted sign on lintel.
 r(ink,-42,-88,84,15);r('#76503a',-40,-87,80,12);
 r(trim,-38,-86,76,1);
 const title='REED STABLE';
 drawPixelChatText(c,title,-Math.floor(pixelChatTextWidth(title)/2),-83,'#f6d397');
 // Trough with a dark basin and light on the water.
 r(ink,-111,-13,28,16);r('#94613e',-109,-10,24,11);
 r('#4a6662',-110,-15,28,5);r('#a6c7a7',-106,-14,17,2);
 for(const x of [54,92,130]){
  r(ink,x-4,-34,8,39);r('#a87345',x-2,-32,4,36);r(trim,x-4,-35,8,3);
 }
 r(ink,51,-29,82,8);r('#a36b42',52,-28,80,4);r(trim,53,-28,78,1);
 for(const x of [58,96,124]){r('#3f3935',x,-23,7,7);r('#b7a17b',x+1,-22,5,4);r('#654733',x+2,-21,3,2);}
 // Twenty-three fixed stall details, attached to the visible surfaces.
 for(const d of stableDetails)drawStableDetail(c,d,r,poly);
 c.restore();
}
const stableDetails=[
 [-72,-71,'peg'],[-61,-68,'rope'],[-45,-73,'peg'],[-70,-56,'brush'],[-49,-54,'bucket'],[-64,-39,'hay'],
 [-18,-72,'peg'],[-7,-66,'rope'],[9,-73,'peg'],[-15,-54,'brush'],[6,-53,'bucket'],[-10,-38,'hay'],
 [36,-72,'peg'],[47,-67,'rope'],[63,-73,'peg'],[39,-54,'brush'],[60,-53,'bucket'],[44,-38,'hay'],
 [-84,-58,'peg'],[-29,-58,'peg'],[25,-58,'peg'],[84,-58,'peg'],[76,-22,'latch']
];
function drawStableDetail(c,[x,y,k],r,poly){
 if(k==='peg'){r('#38292a',x,y,4,5);r('#cfaa74',x,y,2,2);}
 if(k==='rope'){for(let i=0;i<3;i++){r('#3e2c28',x+i*2,y,3,10);r('#c89b57',x+i*2,y+1,1,7);}r('#e6bb72',x,y,6,2);}
 if(k==='brush'){r('#482e27',x,y,10,5);r('#a46d39',x+1,y,8,2);r('#d5a75d',x+2,y+3,6,2);}
 if(k==='bucket'){poly('#3d3330',[[x,y],[x+8,y],[x+7,y+7],[x+1,y+7]]);r('#826448',x+1,y+1,6,4);r('#b5a483',x,y+1,8,1);}
 if(k==='hay'){r('#e1b653',x,y,9,2);r('#a77b32',x+2,y+2,8,2);}
 if(k==='latch'){r('#4a3930',x,y,8,3);r('#d6a65b',x+2,y,4,1);}
}
