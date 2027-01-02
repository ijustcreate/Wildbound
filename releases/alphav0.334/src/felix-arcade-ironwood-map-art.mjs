// Original 384x216 cartographic pixels. Landmarks reflect actual 25 stage IDs.
// Art only: no stage, save, selection, or route graph changes.
const ink='#655749',rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
function line(c,x1,y1,x2,y2,color,w=1){const d=Math.max(1,Math.abs(x2-x1),Math.abs(y2-y1));for(let i=0;i<=d;i++)rect(c,x1+(x2-x1)*i/d,y1+(y2-y1)*i/d,w,w,color)}
function pine(c,x,y,h=22,p=['#58513e','#657851','#9ca36c']){rect(c,x-1,y-5,3,6,p[0]);for(let k=0;k<4;k++){const a=Math.round(h*(k+1)/9);rect(c,x-a,y-h+k*4,a*2+1,5,p[1]);rect(c,x-a+1,y-h+k*4,a,2,p[2])}}
function oak(c,x,y,p=['#655440','#748151','#a7ac6c']){rect(c,x-2,y-10,4,13,p[0]);rect(c,x-8,y-14,17,9,p[1]);rect(c,x-5,y-19,11,16,p[1]);rect(c,x-5,y-16,9,4,p[2]);rect(c,x-9,y-11,8,3,p[2])}
function rock(c,x,y,w=12,p=['#817869','#b9ae8e','#dfd2a5']){rect(c,x-w/2+2,y-7,w-4,8,p[0]);rect(c,x-w/2,y-4,w,5,p[0]);rect(c,x-w/2+2,y-6,w-4,3,p[1]);rect(c,x-w/2+3,y-6,Math.max(2,w/3),1,p[2])}
function tree(c,x,y,h=24){const p='#786478',d='#54475c',l='#a18a8f';rect(c,x-2,y-h+6,4,h-4,d);line(c,x,y-8,x-10,y-17,p,2);line(c,x-10,y-17,x-11,y-23,p,2);line(c,x,y-13,x+10,y-22,p,2);line(c,x+8,y-20,x+13,y-19,p,1);line(c,x,y-17,x+2,y-h,p,2);rect(c,x-1,y-h+7,1,h-7,l);line(c,x,y,x-7,y+2,d,2);line(c,x,y,x+7,y+2,d,2)}
function roof(c,x,y,w,col='#8c6255'){for(let i=0;i<Math.ceil(w/2);i++)rect(c,x-i,y+i,2*i+1,1,col)}
function tower(c,x,y,{w=12,h=22,col='#8e8072',light='#c1aa84',dark='#62564d',top='merlon'}={}){rect(c,x-w/2,y-h,w,h,col);rect(c,x-w/2,y-h,2,h,light);rect(c,x+w/2-2,y-h,2,h,dark);if(top==='roof')roof(c,x,y-h-Math.floor(w/2),w+4,dark);else{rect(c,x-w/2-1,y-h-3,w+2,3,dark);for(let i=-w/2;i<w/2;i+=5)rect(c,x+i,y-h-6,3,5,light)}rect(c,x-1,y-h+5,3,5,dark);rect(c,x-2,y-4,5,4,dark);for(let yy=y-h+9;yy<y-3;yy+=5)rect(c,x-w/2+3,yy,4,1,light)}
function arch(c,x,y,w=23,h=15){rect(c,x-w/2,y-h,w,h,'#8c8173');rect(c,x-w/2,y-h, w,3,'#bbb097');rect(c,x-w/2,y-h,2,h,'#bbaa8a');rect(c,x-5,y-9,10,9,'#625b4d');rect(c,x-3,y-12,6,3,'#625b4d');for(let i=-w/2+4;i<w/2-3;i+=5)rect(c,x+i,y-h+5,3,1,'#c2b498')}
function flame(c,x,y){rect(c,x-3,y-2,7,2,'#8b5a47');rect(c,x-2,y-6,5,5,'#bd784d');rect(c,x,y-10,2,8,'#d9ac5e');rect(c,x-1,y-4,3,3,'#eed28c')}
function flag(c,x,y,col='#9b6950'){rect(c,x,y-15,1,15,ink);rect(c,x+1,y-15,8,5,col);rect(c,x+1,y-9,5,1,'#c9a77a')}
function tent(c,x,y){roof(c,x,y-15,22,'#655d49');roof(c,x,y-13,21,'#a88d5c');rect(c,x-9,y-3,19,4,'#89764f');roof(c,x,y-8,9,'#5e5845');rect(c,x-3,y-3,7,3,'#5e5845');flag(c,x+14,y,'#66816a')}
function bridge(c,x,y){rect(c,x-17,y-3,35,6,'#7f7157');rect(c,x-17,y-5,35,2,'#bd9b67');for(let n=-15;n<17;n+=5){rect(c,x+n,y-6,2,8,'#9c8159');rect(c,x+n,y-2,3,1,'#d1b380')}}
function wall(c,x,y,w){rect(c,x-w/2,y-10,w,11,'#8b786d');rect(c,x-w/2,y-12,w,3,'#b3a087');for(let i=-w/2;i<w/2;i+=6){rect(c,x+i,y-15,3,4,'#a18e78');rect(c,x+i+1,y-5,4,1,'#c0a98b')}}
function marsh(c,x,y){rect(c,x-11,y-1,23,4,'#9aaca2');rect(c,x-8,y-2,15,1,'#b7beb0');for(let i=-8;i<10;i+=6){line(c,x+i,y,x+i-2,y-6,'#778360',1);line(c,x+i,y,x+i+2,y-5,'#778360',1)}}
function canyon(c,x,y){for(let i=0;i<3;i++){rect(c,x-17+i*3,y-6-i*5,34-i*6,5,['#a78a70','#b39b76','#c7b086'][i]);rect(c,x-15+i*3,y-7-i*5,30-i*6,1,'#d5bf91')}}
function keep(c,x,y,grand=false){wall(c,x,y,grand?34:30);tower(c,x-17,y,{h:grand?27:19,w:10});tower(c,x+17,y,{h:grand?27:19,w:10});tower(c,x,y,{h:grand?34:26,w:15,top:'roof',dark:'#654e54'});rect(c,x-4,y-6,9,7,'#56494a');flag(c,x+17,y-(grand?27:19),'#935a60')}
function stageLandmark(c,id,x,y,i){
 switch(id){
 case 'bramble-road':oak(c,x-13,y);pine(c,x+11,y,20);line(c,x-8,y+2,x+7,y-4,'#75664a',2);break;
 case 'pine-path':pine(c,x-15,y,18);pine(c,x,y,29);pine(c,x+15,y,22);break;
 case 'wolf-hollow':rock(c,x-7,y,22);rock(c,x+9,y,19);rect(c,x-6,y-6,12,7,'#5d5b4f');rect(c,x-4,y-10,8,5,'#5d5b4f');pine(c,x+18,y,19);break;
 case 'rangers-rest':tent(c,x,y);pine(c,x-18,y,23);break;
 case 'fang-grove':oak(c,x-15,y);oak(c,x+15,y);rock(c,x,y,15);flag(c,x,y-6,'#9b6f4e');break;
 case 'stone-ford':marsh(c,x,y+2);bridge(c,x,y-3);rock(c,x+20,y,9);break;
 case 'ruined-crossing':arch(c,x-8,y,18,18);rock(c,x+12,y,13);break;
 case 'fallen-abbey':tower(c,x-12,y,{h:22,w:10,top:'roof'});arch(c,x+4,y,24,19);rect(c,x+2,y-16,3,5,'#615951');break;
 case 'cinder-steps':canyon(c,x,y);flame(c,x-16,y-3);flame(c,x+14,y-8);break;
 case 'ash-spire':tower(c,x,y,{w:13,h:27,col:'#927a70',dark:'#6e5c59',top:'roof'});flame(c,x-12,y);rock(c,x+17,y,12);break;
 case 'roots-night':tree(c,x-13,y,25);tree(c,x+10,y,28);break;
 case 'mire-trail':marsh(c,x-10,y);marsh(c,x+12,y+1);tree(c,x,y,20);break;
 case 'moon-briar':tree(c,x-13,y,23);tree(c,x+13,y,25);rect(c,x-5,y-18,9,9,'#b7a9a1');rect(c,x-2,y-20,7,3,'#b7a9a1');rect(c,x+1,y-18,6,7,'#cbbd9d');break;
 case 'thorn-court':tree(c,x-15,y,20);arch(c,x,y,17,15);tree(c,x+16,y,25);break;
 case 'root-heart':tree(c,x,y,30);line(c,x-3,y-10,x-17,y+2,'#655970',3);line(c,x+2,y-10,x+18,y+2,'#655970',3);rect(c,x-3,y-18,6,7,'#a68c9d');rect(c,x-1,y-17,2,3,'#ccb7b0');break;
 case 'sentry-bridge':bridge(c,x,y+1);tower(c,x-19,y,{w:10,h:17});flag(c,x+14,y);break;
 case 'smoke-pass':canyon(c,x,y);flame(c,x-7,y-12);line(c,x-6,y-18,x+4,y-29,'#b4a396',2);line(c,x+4,y-29,x+13,y-30,'#b4a396',2);break;
 case 'watchtower':tower(c,x,y,{w:13,h:25});flag(c,x,y-24);rock(c,x+15,y,9);break;
 case 'siege-yard':rect(c,x-15,y-2,30,3,'#7f6850');line(c,x-11,y-3,x+10,y-20,'#8c7555',3);line(c,x-6,y-4,x-5,y-13,'#9b815d',3);rect(c,x-13,y-3,7,6,'#7a6655');rect(c,x+6,y-3,7,6,'#7a6655');flame(c,x+14,y-17);break;
 case 'outer-gate':wall(c,x,y,36);tower(c,x-17,y,{h:20,w:10});tower(c,x+17,y,{h:20,w:10});arch(c,x,y,20,15);break;
 case 'banner-hall':wall(c,x,y,29);roof(c,x,y-25,32,'#80606a');rect(c,x-11,y-10,5,8,'#a96863');rect(c,x+6,y-10,5,8,'#a96863');rect(c,x-3,y-6,6,7,'#65504e');break;
 case 'sunken-vault':rock(c,x-14,y,16);rock(c,x+13,y,17);arch(c,x,y,18,12);rect(c,x-2,y-9,4,4,'#b8a583');break;
 case 'iron-stairs':for(let j=0;j<4;j++){rect(c,x-19+j*5,y-4-j*5,39-j*10,5,'#978579');rect(c,x-19+j*5,y-4-j*5,39-j*10,1,'#c2af8f')}flag(c,x+10,y-19);break;
 case 'throne-approach':wall(c,x,y,33);tower(c,x-12,y,{w:10,h:20,top:'roof'});tower(c,x+12,y,{w:10,h:20,top:'roof'});flag(c,x,y-11,'#9c6573');break;
 case 'ironwood-keep':keep(c,x,y,true);break;
 default:if(i===0)pine(c,x,y);else rock(c,x,y);
 }
}
// Muted paper washes and small thematic environmental marks remain subordinate to route and node UI.
const WASH=['#c6c59a','#c4b9a1','#c3b3ac','#cbb3a2'];
export function drawIronwoodMapTerrain(c,nodes,stages){
 for(let i=0;i<nodes.length;i++){const n=nodes[i],x=n.x,biome=Math.max(0,Math.min(3,n.biome)),left=x-32;
  // A joined paper wash, with ragged contour edges instead of a rigid tile grid.
  for(let j=0;j<9;j++){const yy=65+j*10,ww=75+((i*13+j*9)%9),edge=12+Math.min(8,j===0||j===8?8:0);
   const lo=Math.max(edge,Math.round(left-5+(80-ww)/2)),hi=Math.min(372-edge,lo+ww);
   rect(c,lo,yy,hi-lo,10,WASH[biome]);
  }
  for(let j=0;j<7;j++){const xx=left+5+(i*31+j*23)%53,yy=134+(i*11+j*7)%20;if(biome===0){if(j%3===0)pine(c,xx,yy,8+(i+j)%5);else rect(c,xx,yy,3,1,'#a5aa78');}
   else if(biome===1){if(j%3===0)rock(c,xx,yy,8);else rect(c,xx,yy,4,1,'#ac9e84');}
   else if(biome===2){if(j%3===0)marsh(c,xx,yy);else rect(c,xx,yy,3,1,'#b0a0a1');}
   else{rect(c,xx,yy,4,2,'#a98d7c');rect(c,xx,yy,3,1,'#d4bea1');}}
  // The first row sits closer to the region title. Keep tall landmarks
  // within its banner clearance; all markers/stars remain on the native grid.
  c.save();c.translate(x,n.y-16);if(n.y<110)c.scale(1,.69);stageLandmark(c,n.id,0,0,i);c.restore();
 }
 // Actual first two river-region stages / guarded causeway have flowing water below their silhouettes.
 for(const n of nodes){if(!['stone-ford','ruined-crossing','sentry-bridge'].includes(n.id))continue;let x=n.x-26,y=133;for(let k=0;k<5;k++){rect(c,x+k*10,y+k%2*3,11,3,'#91a9a1');rect(c,x+k*10,y+k%2*3,7,1,'#b4c0a8')}}
}
export function ironwoodMapPathColor(biome,unlocked){return unlocked?['#587653','#796d55','#775d77','#815c57'][biome]||'#587653':'#948265'}
