const ink='#19202a',brass='#db9b4c',cream='#ffedb7';
const colors=[
 ['#38406c','#7ca6e5','#c8eeff'],
 ['#633967','#ed91bc','#ffe5e7'],
 ['#63415c','#e8ad60','#fff7c6'],
 ['#215262','#75dac1','#d9fff4'],
 ['#483775','#b59bef','#f8e6ff']
];
function halo(c,x,y,r,color){
 const light=c.createRadialGradient(x,y,0,x,y,r);
 light.addColorStop(0,color+'98');light.addColorStop(.5,color+'3a');light.addColorStop(1,color+'00');
 c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
}
const swing=(a,t)=>Math.round(Math.sin(t*(a.moving?9:2))*(a.moving?2:1));
export function residentLights(people,dark,time){
 if(!dark)return [];
 return people.filter(a=>a.id!=='dog').map(a=>{
  const lamp=a.id==='keeper';
  return {owner:'churchyard:'+a.id,x:a.x+(lamp?a.face*(11+swing(a,time)):0),y:a.y,
   height:lamp?13:20,radius:lamp?164:85,intensity:dark*(lamp?.98:.38),
   color:lamp?'#ffb353':colors[a.id][1],flicker:.96+.04*Math.sin(time*8)};
 });
}
function keeper(c,r,a,t,dark){
 const step=a.moving?Math.round(2*Math.sin(t*10)):0;
 const bend=a.tending?Math.round(2+2*Math.sin(t*4)):0;
 const skin='#e6a26c',coat='#695043',edge='#a97b4e',wool='#b44434';
 for(const side of [-1,1]){
  const x=side*2+side*step;
  r(x-2,-9,4,8,ink);r(x-1,-8,2,5,'#455056');
  r(x-2,-3,5,3,ink);r(x-1,-3,3,1,'#915d45');
 }
 c.translate(bend,Math.abs(step)===2?-1:bend);
 // Long ash shaft, D grip and steel blade.
 const sx=a.tending?9:-9,sy=a.tending?-20+Math.round(Math.sin(t*4)*3):-5;
 if(!a.home){
 const grip=a.tending?sy-14:sy-25;
 r(sx-1,grip+2,3,sy-grip-3,ink);r(sx,grip+4,1,sy-grip-7,edge);
 r(sx-2,grip,5,5,ink);r(sx-1,grip+1,3,2,edge);r(sx,grip+1,1,2,ink);
 r(sx-3,sy-4,7,6,ink);r(sx-2,sy+2,5,1,ink);r(sx-1,sy+3,3,1,ink);
 r(sx-2,sy-3,5,4,'#748698');r(sx-2,sy-3,1,4,'#c4d3ca');r(sx,sy-2,1,4,'#435260');
 }
 r(-6,-20,12,14,ink);r(-7,-12,14,6,ink);r(-5,-19,10,11,coat);
 r(-6,-11,12,4,coat);r(-5,-19,3,9,edge);r(1,-18,2,12,ink);
 r(-2,-15,2,1,brass);r(-2,-11,2,1,brass);r(-5,-10,3,1,ink);
 r(-7,-29,13,10,ink);r(-6,-28,12,8,skin);r(-6,-26,3,6,'#b4a590');
 r(-5,-22,10,4,'#d5c6aa');r(-3,-19,6,2,'#babeac');r(-3,-21,7,2,cream);r(0,-21,2,1,'#774638');
 for(const x of [-2,4]){r(x,-26,2,1,cream);r(x,-24,1,2,ink);}
 r(1,-23,3,2,'#ca704a');
 r(-6,-32,11,5,ink);r(-5,-33,9,2,ink);r(-5,-31,8,2,'#495255');
 r(-6,-29,11,1,edge);r(-8,-28,16,2,ink);r(-5,-27,11,1,'#716453');
 r(-5,-19,10,2,wool);r(-4,-19,7,1,'#f17746');r(-4,-18,2,5,wool);
 r(-8,-18,4,6,ink);r(-7,-17,2,4,edge);r(-8,-13,3,2,skin);
 r(5,-19,5,5,ink);r(5,-18,4,3,edge);r(8,-19,3,3,skin);
 if(a.home){
  r(8,-21,6,6,cream);r(8,-21,6,2,coat);r(13,-20,3,3,cream);
  r(10,-25-Math.round(Math.sin(t*2)),1,3,'#ffe6c693');
 }else if(a.tending){
  r(7,-23,4,5,ink);r(8,-22,2,4,skin);
  for(let i=0;i<4;i++)r(10+i,sy-Math.round(3*Math.abs(Math.sin(t*4+i))),1,1,i%2?edge:'#644b36');
 }else{
  const x=11+swing(a,t);
  r(x-2,-20,5,5,ink);r(x-1,-19,3,3,coat);r(x-3,-16,7,7,ink);
  r(x-2,-15,5,5,'#ce6129');r(x-1,-15,3,4,brass);r(x-3,-16,7,1,brass);
  if(dark>.05){halo(c,x,-13,24,'#ff9d38');r(x-1,-14,3,4,cream);r(x,-15,1,4,'#ffffff');}
 }
}
function hound(r,a,t){
 const wag=a.wag>t,step=a.moving?Math.round(Math.sin(t*14)*2):0;
 const fur='#ac613b',ear='#61382c';
 for(const x of [-6,3])for(const side of [-1,1]){
  const u=x+step*side+side;
  r(u,-6,3,6,ink);r(u+1,-5,1,4,side===1?fur:ear);r(u+1,-2,2,1,cream);
 }
 for(let i=0;i<6;i++){
  const y=-9-Math.round(i*(.6+.5*Math.sin(t*(wag?19:6))));
  r(-7-i,y,3,3,ink);r(-7-i,y+1,2,1,i>3?cream:fur);
 }
 r(-8,-11,16,8,ink);r(-7,-10,14,6,fur);r(-4,-10,7,4,ear);r(3,-9,4,5,cream);
 const y=step||wag?-17:-15+Math.round(2*Math.sin(t*3));
 r(3,y,9,9,ink);r(4,y+1,7,7,fur);r(8,y+1,2,5,cream);
 r(9,y+4,6,4,ink);r(9,y+4,4,3,cream);r(10,y+3,1,1,ink);
 r(2,y+2,4,8,ink);r(3,y+3,2,6,ear);r(4,y+8,6,2,'#ba3930');r(8,y+9,2,2,brass);
 if(wag)r(11,y+8,2,2,'#ff8891');
}
function spirit(c,r,a,t){
 const [shade,mid,light]=colors[a.id],wave=Math.sin(t*2+a.id);
 halo(c,0,-17,27,mid);
 c.translate(0,-3+Math.round(wave*2));
 c.globalAlpha*=.86;
 for(let i=-7;i<=7;i++){
  const length=13+Math.round(2*Math.sin(i*1.1+t*3))-Math.abs(i>>1);
  r(i,-16,1,length,shade);r(i,-15,1,length-2,i%4===0?light:mid);
  r(i,-16+length,1,1,light);
 }
 r(-6,-20,12,9,shade);r(-5,-19,10,6,mid);r(-4,-20,8,2,light);
 r(-3,-18,5,2,shade);r(-1,-16,2,1,light);r(-5,-14,10,1,shade);
 r(-6,-29,12,8,shade);r(-4,-31,8,11,shade);r(-5,-28,10,7,mid);
 r(-3,-28,8,5,light);r(-2,-23,6,2,light);
 r(-5,-26,2,4,mid);r(-4,-29,7,2,mid);
 for(const x of [-2,3]){r(x,-26,2,3,shade);r(x,-26,1,1,'#fff');}
 r(0,-22,2,1,shade);
 const hand=-17+Math.round(wave*2);
 r(-8,-20,3,7,shade);r(-8,-15,3,3,light);
 r(6,-20,3,6,mid);r(8,hand,3,3,light);
 switch(a.id){
  case 0: // Veil and folding fan
   r(-8,-30,3,14,mid);r(-9,-24,1,10,light);r(-6,-32,11,3,light);
   r(-7,-31,3,3,mid);r(-6,-31,1,1,light);
   for(let i=-4;i<=4;i++)r(10+i,hand-6+Math.abs(i),1,6-Math.abs(i),i%2?light:mid);
   break;
  case 1: // Briar crown and climbing roses
   r(-7,-31,13,3,shade);
   for(const [x,y] of [[-7,-32],[-2,-34],[3,-32],[9,hand-5]]){
    r(x,y,4,4,'#be426d');r(x+1,y,2,2,light);
   }
   r(10,hand-1,1,5,'#80d297');break;
  case 2: // Bell ringer
   r(-6,-35,10,6,shade);r(-8,-30,15,2,shade);r(-6,-32,10,2,mid);
   r(-2,-20,5,2,shade);r(9,hand+2,3,4,mid);r(8,hand+5,5,2,light);r(10,hand+7,1,1,mid);break;
  case 3: // Sea captain
   r(-8,-32,15,4,shade);r(-5,-34,10,3,mid);r(-2,-33,3,3,light);
   r(-4,-22,8,4,mid);r(-2,-18,4,2,light);
   r(10,hand-7,1,12,light);r(8,hand-6,5,3,mid);break;
  case 4: // Nightjar's wandering minstrel
   r(-7,-32,11,3,mid);r(-6,-34,6,2,shade);r(-8,-36,2,6,light);
   r(-5,-16,8,7,shade);r(-4,-15,6,5,light);r(-2,-14,3,3,shade);
   for(let i=0;i<10;i++)r(i,-13-Math.floor(i/2),2,2,shade);break;
 }
 for(let i=0;i<3;i++){
  const y=-10-((t*8+i*12)%36),x=12+Math.round(4*Math.sin(i+t));
  r(x,Math.round(y),1,1,light);
  if(a.duet||a.id===4){r(x+1,Math.round(y)-3,1,4,light);r(x+2,Math.round(y)-3,1,1,light);}
 }
}
export function drawCemeteryResident(c,a,t,dark){
 c.save();c.translate(Math.round(a.x),Math.round(a.y));c.scale(a.face,1);
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 r(-8,-2,16,3,'#0d18245c');r(-6,-3,12,5,'#0d182433');
 if(a.id==='keeper')keeper(c,r,a,t,dark);
 else if(a.id==='dog'&&a.home){
  const breath=Math.round(Math.sin(t*2)*.7);
  r(-13,-9,26,10,ink);r(-11,-11+breath,20,10,'#ac613b');
  r(-5,-10+breath,11,6,'#61382c');r(2,-9,10,8,'#ac613b');
  r(5,-6,9,5,cream);r(12,-6,3,3,ink);r(7,-7,3,1,ink);
  r(1,-9,4,8,'#512e26');r(-9,-4,10,3,cream);
  if(a.wag>t)r(8,-8,1,2,ink);
 }
 else if(a.id==='dog')hound(r,a,t);
 else spirit(c,r,a,t);
 c.restore();
}
