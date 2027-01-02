// Native lighthouse machine fixture, retaining the -72..28 x -54..14
// envelope of the original belt drive. Warm brass/copper, dark painted iron,
// compact wear clusters and actual rotating drive state.
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,color,points)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();};
const oval=(c,color,x,y,rx,ry)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();};
function line(c,color,x,y,u,v,w=2){
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
 for(let i=0;i<=n;i++)rect(c,color,x+(u-x)*i/n,y+(v-y)*i/n,w,w);
}
function pulley(c,x,y,r,time,powered){
 const a=powered?Math.floor(time*12)*.23:0;
 oval(c,'#1d202a',x+1,y+2,r+2,r+2);
 oval(c,'#865440',x,y,r+1,r+1);
 oval(c,'#e5bc78',x,y-1,r,r);
 oval(c,'#69553f',x,y,r-2,r-2);
 oval(c,'#2e3b42',x,y,r-4,r-4);
 for(let n=0;n<(r>9?6:4);n++){
  const angle=a+n*Math.PI*2/(r>9?6:4),ux=Math.cos(angle),uy=Math.sin(angle);
  line(c,'#ac8459',x+ux*2,y+uy*2,x+ux*(r-3),y+uy*(r-3),2);
  rect(c,'#e5c38b',x+ux*(r-4),y+uy*(r-4),2,1);
 }
 oval(c,'#b58b55',x,y,4,4);rect(c,'#edd29b',x-2,y-3,3,2);rect(c,'#483a34',x+1,y+1,2,2);
}
export function drawLighthouseGenerator(c,powered,time=0){
 c.save();oval(c,'#25232e70',-31,7,43,10);
 // Machine plinth: receding upper plane and solid cast feet on the floor.
 poly(c,'#333239',[[-74,-2],[-5,-2],[4,5],[-67,5]]);
 rect(c,'#28272f',-70,5,72,8);rect(c,'#686259',-68,4,68,2);
 for(const x of [-68,-14]){rect(c,'#24232b',x,10,10,4);rect(c,'#aca18b',x,10,8,1);}
 // Copper elbow and collars, tucked behind the drive and anchored to wall.
 poly(c,'#212a32',[[-12,-43],[19,-43],[19,-54],[29,-54],[29,-32],[-12,-32]]);
 rect(c,'#6f4638',-11,-41,32,8);rect(c,'#b87550',-11,-41,30,5);
 rect(c,'#d69b62',-11,-41,32,2);rect(c,'#7d4a35',20,-53,7,17);
 rect(c,'#cf925d',20,-53,3,16);rect(c,'#e5bd85',16,-55,14,3);
 for(const x of [-4,9,19]){rect(c,'#50362f',x,-43,5,12);rect(c,'#d6a46b',x+1,-42,2,10);}
 // Receding lid, iron casing, contrasting recessed access panel.
 poly(c,'#1d242e',[[-73,-36],[-64,-44],[-8,-44],[2,-36],[2,7],[-73,7]]);
 poly(c,'#84908c',[[-71,-36],[-64,-42],[-9,-42],[-1,-36]]);
 rect(c,'#3d565d',-70,-36,68,40);rect(c,'#74908a',-69,-35,2,38);
 rect(c,'#314249',-67,-32,61,31);rect(c,'#273038',-67,-1,61,4);
 rect(c,'#ad9b75',-68,4,64,1);
 // Finned motor housing, end cap, small intake and bolts.
 rect(c,'#232b32',-65,-28,24,24);poly(c,'#5b7779',[[-65,-28],[-59,-34],[-45,-34],[-40,-28]]);
 for(let y=-27;y<=-7;y+=4){rect(c,'#526c70',-64,y,19,3);rect(c,'#9fa89a',-64,y,16,1);}
 rect(c,'#8f6e50',-45,-30,4,24);rect(c,'#427276',-66,-28,2,22);
 for(const x of [-68,-4])for(const y of [-34,1]){rect(c,'#b5ab91',x,y,2,2);rect(c,'#473d35',x+1,y+1,1,1);}
 // Drive belt is either visibly loose/broken or restored and in contact.
 const ax=-48,ay=-21,bx=-26,by=-19;
 if(powered){
  line(c,'#24232d',ax,ay-7,bx,by-15,3);line(c,'#827154',ax,ay-8,bx,by-16,1);
  line(c,'#24232d',ax,ay+7,bx,by+15,3);line(c,'#9d8668',ax,ay+6,bx,by+14,1);
 }else{
  line(c,'#302b2d',ax,ay-7,-38,-30,3);line(c,'#8b6549',-38,-30,-35,-26,2);
  line(c,'#302b2d',-32,-30,bx,by-15,3);
  line(c,'#302b2d',ax,ay+7,-36,by+19,3);line(c,'#302b2d',-36,by+19,bx,by+15,3);
  rect(c,'#c58a60',-36,-27,2,2);
 }
 pulley(c,ax,ay,7,time,powered);pulley(c,bx,by,14,time*.65,powered);
 // Brass control housing: gauge and red/green status signal.
 rect(c,'#272a30',-14,-36,11,15);rect(c,'#90734e',-13,-36,10,2);
 oval(c,'#473b35',-8,-29,5,5);oval(c,'#e2c38c',-8,-29,4,4);
 line(c,'#454248',-8,-29,powered?-6:-10,powered?-32:-31,1);
 rect(c,'#23232b',-13,-10,10,8);rect(c,powered?'#6dd997':'#bd6545',-11,-9,6,5);
 rect(c,powered?'#d4ffca':'#edb779',-10,-9,3,1);
 // Irregular restrained chips on old steel and copper; no animated noise.
 for(const [x,y] of [[-68,-21],[-69,-5],[-58,-3],[-7,-3],[-4,-17],[-16,-39]])rect(c,'#a18968',x,y,2,1);
 if(powered){const phase=(time*.8)%1;c.globalAlpha*=.42*(1-phase);rect(c,'#c8e6ce',22,-57-Math.floor(phase*6),3,2);}
 c.restore();
}
