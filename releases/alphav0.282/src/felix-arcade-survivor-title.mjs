// Original 384x216 pixel marquee, matched to Midnight Hunt's Alpine Spark art.
// A quiet graveyard lane frames the real Wildbound atlas hero and enemies.
import {drawHuntEquippedHero} from './felix-arcade-survivor-gear.mjs';
const W=384,H=216;
const posterHero=Object.freeze({weapons:[{id:'sword',level:1}],visualWeapon:'sword',passives:{}});
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function poly(c,points,color){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath?.();c.fill();}
function disc(c,x,y,r,color){for(let yy=-r;yy<=r;yy++){const width=Math.floor(Math.sqrt(r*r-yy*yy));rect(c,x-width,y+yy,width*2+1,1,color);}}
function pine(c,x,y,h,w,colors,lean=0){
 const [dark,mid,light]=colors;rect(c,x-2,y-h*.43,4,h*.43,dark);poly(c,[[x-3,y-3],[x-8,y],[x+8,y],[x+3,y-4]],dark);
 for(let i=3;i>=0;i--){const top=y-h+i*h*.205,base=top+h*.40,span=w*(.25+i*.25),tip=x+lean*(1-i*.23);
  poly(c,[[tip,top],[tip-span*.41,top+h*.15],[tip-span*.32,top+h*.15],[x-span,base-3],[x-span*.66,base],[x+span*.66,base],[x+span,base-3],[tip+span*.35,top+h*.15],[tip+span*.42,top+h*.15]],dark);
  poly(c,[[tip,top+2],[tip-span*.26,top+h*.17],[tip-span*.18,top+h*.17],[x-span*.75,base-5],[x-span*.48,base-1],[tip,base-7],[x+span*.18,base-5]],mid);
  if(i<3){rect(c,x-span*.35,base-7,span*.35,1,light);rect(c,x-span*.20,base-10,span*.30,1,light);}
 }
}
function grave(c,x,y,w,h,light=false){
 const shadow='#101e2d',stone='#334951',mid=light?'#78968a':'#516b6b',lit=light?'#b1bba1':'#78968a';
 poly(c,[[x-w/2-2,y],[x-w/2-2,y-h+5],[x-4,y-h],[x+3,y-h],[x+w/2+2,y-h+5],[x+w/2+2,y]],shadow);
 poly(c,[[x-w/2,y-1],[x-w/2,y-h+6],[x-3,y-h+2],[x+3,y-h+2],[x+w/2,y-h+6],[x+w/2,y-1]],stone);
 poly(c,[[x-w/2+1,y-3],[x-w/2+1,y-h+6],[x-3,y-h+3],[x+2,y-h+3],[x+w/2-2,y-h+6],[x+w/2-2,y-3]],mid);rect(c,x-w/2+1,y-h+7,1,h-10,lit);
 rect(c,x-w/2-3,y-2,w+6,3,shadow);rect(c,x-w/2-1,y-3,w+2,1,mid);
 if(w>10){rect(c,x-1,y-h+8,2,6,stone);rect(c,x-3,y-h+10,6,1,stone);}
}
function deadTree(c,x,y,flip=1){const X=n=>x+n*flip;
 poly(c,[[X(-12),y],[X(-5),y-21],[X(-6),y-55],[X(-1),y-79],[X(4),y-92],[X(8),y-80],[X(7),y-54],[X(13),y-25],[X(20),y]],'#0c1723');
 poly(c,[[X(-2),y-61],[X(-20),y-73],[X(-33),y-76],[X(-40),y-91],[X(-30),y-85],[X(-25),y-85],[X(-15),y-78],[X(4),y-72]],'#0c1723');
 poly(c,[[X(5),y-56],[X(18),y-72],[X(30),y-75],[X(37),y-88],[X(40),y-87],[X(34),y-70],[X(24),y-64],[X(12),y-45]],'#0c1723');
 poly(c,[[X(-7),y-3],[X(-2),y-31],[X(-1),y-60],[X(3),y-76],[X(4),y-51],[X(8),y-22],[X(11),y-3]],'#1b2b34');rect(c,X(-1),y-43,2,14,'#31494a');rect(c,X(2),y-21,2,8,'#31494a');
 poly(c,[[X(-5),y-4],[X(-20),y+2],[X(-29),y+7],[X(-11),y+4],[X(11),y+5],[X(26),y+8],[X(17),y+1]],'#0c1723');
}
function backdrop(c){
 rect(c,0,0,W,H,'#111827');rect(c,0,0,W,54,'#101a2d');rect(c,0,54,W,51,'#213342');rect(c,0,105,W,111,'#283d3c');
 // Stepped clouds, moon rim, sparse stars. Moonlight is the only top-left light.
 for(const [x,y,w,h] of [[0,27,22,3],[24,24,23,2],[40,86,55,3],[86,88,24,2],[266,37,46,3],[305,32,53,4],[343,43,38,3],[219,81,66,3],[188,84,43,2]])rect(c,x,y,w,h,'#2e4350');
 for(const [x,y] of [[8,9],[34,16],[132,12],[246,8],[280,16],[333,11],[363,23],[316,50]]){rect(c,x,y,1,1,'#9cbbc2');}
 disc(c,61,53,37,'#203e50');disc(c,61,53,33,'#315466');disc(c,61,53,29,'#b4c9b8');disc(c,61,53,27,'#e6dfb7');
 for(const [x,y,r] of [[48,43,5],[75,61,7],[58,68,3],[77,38,4],[44,60,3]]){disc(c,x,y,r,'#c5c8ac');rect(c,x-r+2,y-r+1,r+2,1,'#a1b6aa');}
 // Distant ridge and pines vary in height/width, lower contrast at depth.
 poly(c,[[0,114],[22,96],[55,94],[82,102],[112,92],[133,101],[158,89],[187,102],[217,87],[246,105],[276,91],[311,98],[340,88],[384,103],[384,149],[0,149]],'#203944');
 for(let i=0;i<17;i++){const x=7+i*24,h=30+(i*19)%46,y=130+(i%3)*4;pine(c,x,y,h,12+(i*7)%7,['#182c39','#274653','#31505a'],i%2?-2:3);}
 for(const [x,y,w] of [[13,113,61],[55,119,47],[263,113,59],[313,118,55]]){rect(c,x,y,w,2,'#3c59694a');rect(c,x+8,y+2,w-14,1,'#71898b22');}
 for(const [x,y,h,w,l] of [[20,144,57,14,-4],[117,150,49,12,2],[272,150,54,13,-3],[359,143,57,14,3]])pine(c,x,y,h,w,['#142c37','#365457','#56736b'],l);
 // Broken wall and gateway frame the path. Worn stone silhouettes remain
 // quiet in the central menu field and much more defined in the side pockets.
 rect(c,0,124,128,11,'#172934');rect(c,256,124,128,11,'#172934');
 for(let i=0;i<9;i++){const x=i*15;rect(c,x,124+(i%3),12,6,'#3a5158');rect(c,x,124+(i%3),11,1,'#60757a');rect(c,260+x,124+(i%2),12,6,'#3a5158');rect(c,260+x,124+(i%2),11,1,'#60757a');}
 for(const x of [139,245]){rect(c,x-8,104,16,37,'#14252f');rect(c,x-5,101,11,36,'#456268');rect(c,x-4,102,2,32,'#80938a');rect(c,x-9,100,18,4,'#243a42');rect(c,x-8,100,16,1,'#78928b');const d=x<192?1:-1;poly(c,[[x-8*d,104],[x+3*d,94],[x+15*d,91],[x+19*d,96],[x+9*d,101],[x+5*d,109]],'#243a42');rect(c,x+7*d-4,95,8,1,'#536f72');rect(c,x-2,130,5,1,'#6d8b7d');}
 poly(c,[[0,216],[0,164],[64,152],[112,148],[145,138],[163,130],[220,130],[246,139],[286,148],[347,159],[384,172],[384,216]],'#233331');
 poly(c,[[103,216],[123,190],[143,164],[164,140],[174,130],[210,130],[222,142],[248,167],[265,191],[284,216]],'#3a4844');
 poly(c,[[122,216],[142,183],[165,146],[179,132],[205,132],[220,150],[242,185],[264,216]],'#53534b');
 // Broken slabs and grass clumps grouped on the banks rather than random noise.
 for(const [x,y,w] of [[122,176,16],[144,157,10],[268,184,17],[251,160,11],[105,197,20],[284,211,22],[168,138,8],[218,146,11]]){poly(c,[[x,y],[x+w-2,y-2],[x+w,y+1],[x+4,y+3]],'#283637');rect(c,x+2,y-1,w-6,1,'#768276');}
 for(const [x,y] of [[26,145],[43,169],[98,156],[127,198],[258,195],[284,155],[350,143],[315,199],[26,207],[358,211]]){rect(c,x-4,y,8,2,'#172926');rect(c,x,y-5,1,6,'#637e60');rect(c,x-2,y-3,2,1,'#466e57');rect(c,x+2,y-2,2,1,'#7b9070');}
 // Fixed cemetery foreground. Not symmetric: staggered y/depth and sizes.
 for(const [x,y,w,h] of [[32,153,10,20],[104,145,13,24],[282,153,10,18],[348,158,13,24],[22,181,13,29],[112,183,11,20],[267,189,14,27],[367,197,12,25]])grave(c,x,y,w,h,x===104||x===267);
 deadTree(c,9,203,1);deadTree(c,376,213,-1);
 rect(c,0,H-4,W,4,'#0d1921');
 logo(c,'MIDNIGHT',24,3,['#111827','#97765c','#c3a879','#f3dca3','#fff4cd']);
 logo(c,'HUNT',57,4,['#111827','#486a73','#82a9a3','#bdd7b5','#f2eed2']);
 rect(c,117,99,150,1,'#547675');rect(c,130,101,124,1,'#274650');
}
let cached=null;
function scenery(c){if(!cached&&typeof OffscreenCanvas==='function'){cached=new OffscreenCanvas(W,H);const g=cached.getContext('2d');g.imageSmoothingEnabled=false;backdrop(g);}if(cached)c.drawImage(cached,0,0);else backdrop(c);}
const glyph={M:['1100011','1110111','1111111','1101011','1100011','1100011','1100011','1100011','1100011'],I:['11111','01110','01110','01110','01110','01110','01110','01110','11111'],D:['1111100','1111110','1100011','1100011','1100011','1100011','1100011','1111110','1111100'],N:['1100011','1110011','1110011','1101011','1101011','1100111','1100111','1100011','1100011'],G:['0111110','1111111','1100000','1100000','1101111','1100011','1100011','1111111','0111110'],H:['1100011','1100011','1100011','1111111','1111111','1100011','1100011','1100011','1100011'],T:['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100'],U:['1100011','1100011','1100011','1100011','1100011','1100011','1100011','1111111','0111110']};
function logo(c,word,y,scale,colors){let cols=[...word].reduce((sum,k)=>sum+glyph[k][0].length+1,0)-1,x=Math.round((W-cols*scale)/2),points=[];
 for(const k of word){const g=glyph[k];for(let r=0;r<9;r++)for(let j=0;j<g[r].length;j++)if(g[r][j]==='1')points.push([x+j*scale,y+r*scale,r]);x+=(g[0].length+1)*scale;}
 for(const [x,y] of points)rect(c,x-1,y-1,scale+3,scale+4,colors[0]);
 const set=new Set(points.map(([x,y])=>x+':'+y));
 for(const [x,y,r] of points){rect(c,x,y,scale,scale,r<3?colors[3]:r<6?colors[2]:colors[1]);if(!set.has(x+':'+(y-scale)))rect(c,x,y,scale,1,colors[4]);if(!set.has((x-scale)+':'+y))rect(c,x,y,1,scale,colors[3]);if(!set.has(x+':'+(y+scale)))rect(c,x,y+scale-1,scale,1,colors[1]);}
}
export function drawMidnightHuntTitle(c,{time=0,drawSprite,text,spriteError=false}={}){
 scenery(c);const frame=Math.floor(time*4)%4;
 // Native Alpine Spark identities: the hero alone has warm highlights. Its
 // 3x presentation is an intentional poster scale, not a gameplay rescale.
 drawSprite?.(c,'ghost',310,96,2,'idle',frame,2.0);drawSprite?.(c,'bat',103,100,6,'walk',frame,1.5);
 drawSprite?.(c,'beholder',325,153,2,'idle',frame,2.25);
 for(const [x,y,r] of [[37,190,10],[342,203,16],[78,201,17]]){rect(c,x-r+3,y-2,r*2-6,5,'#0c1924bb');rect(c,x-r,y,r*2,2,'#0c192488');}
 drawSprite?.(c,'skeleton',37,188,6,'idle',frame,2.0);drawSprite?.(c,'wolf',342,201,2,'walk',frame,2.0);
 drawHuntEquippedHero(c,posterHero,{x:78,y:199,dir:6,action:'attack',frame:1,scale:3,drawBase:()=>drawSprite?.(c,'hero',78,199,6,'attack',1,3)});
 // Subtle firefly/lantern glow clustered away from the menu.
 const glint=Math.floor(time*3)%2;for(const [x,y] of [[39,129],[115,130],[268,113],[349,119]]){rect(c,x-1,y,3,1,'#bd9c69');rect(c,x,y-1,1,3,glint?'#f7d9a0':'#dcc38c');}
 text?.(c,'SURVIVE THE THIRTEEN WAVES',192,106,'#d9debd',1,'center');
 if(spriteError)text?.(c,'SPRITE LOAD FAILED',192,207,'#e9a899',1,'center');
}
