import {carProject} from './car-projection.mjs';
import {drawPixelChatText} from './pixel-chat-font.mjs';

// Bodybuilder coordinates share the passenger chassis origin, track and wheelbase.
export function drawSundaeBody(c,v,glaze){
 const side=Math.sin(v.heading)>=0?1:-1;
 const ink='#283444',cream='#fff1ce',shade='#c9b08f',rose='#df4964',pink='#ff9190',blue='#247b88';
 const project=(x,y,z)=>carProject(v,x,y,z);
 const face=(points,color)=>{
  c.fillStyle=color;c.beginPath();
  points.forEach((p,i)=>{const q=project(...p);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});
  c.closePath();c.fill();
 };
 const plane=(x,y,w,h,z,color)=>face([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],color);
 const panel=(y,z,w,h,color,x=45)=>face([[side*x,y,z],[side*x,y+w,z],[side*x,y+w,z+h],[side*x,y,z+h],[side*x,y,z]],color);
 const end=(x,z,w,h,color,y=99)=>face([[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]],color);
 const label=(y,z,text,color)=>{
  const a=project(side*46,y,z),b=project(side*46,y-side,z);
  c.save();c.transform(b.x-a.x,b.y-a.y,0,1,a.x,a.y);drawPixelChatText(c,text,0,0,color);c.restore();
 };
 // Short bonnet, raked windshield, inset side glass and high cab.
 plane(-40,-96,80,30,25,cream);plane(-36,-92,72,3,26,shade);
 face([[-42,-80,25],[42,-80,25],[38,-62,65],[-38,-62,65]],ink);
 glaze([[-38,-78,29],[38,-78,29],[34,-63,62],[-34,-63,62]]);
 panel(-79,22,55,43,ink,42);panel(-77,23,51,40,cream,43);
 panel(-73,34,43,27,ink,44);
 const pane=[[side*45,-71,36],[side*45,-32,36],[side*45,-32,59],[side*45,-64,59]];
 glaze(pane,project(side*45,-51,36));
 panel(-77,24,39,2,'#d6bfa3');
 panel(-73,27,2,6,shade);
 panel(-32,25,1,9,shade);
 panel(-36,29,7,2,ink);panel(-77,43,7,8,ink,48);panel(-76,46,5,4,'#a2cbcd',49);
 plane(-41,-66,82,45,66,shade);plane(-40,-65,80,42,68,cream);
 plane(-38,-64,76,2,69,'#fffbe9');
 for(const x of [-35,33])plane(x,-62,2,34,69,'#e8d4af');
 for(const x of [-32,-16,0,16,32])plane(x-3,-62,6,3,70,'#e58749');
 if(v.cutaway)return;
 // Insulated box with ribbed rear doors, marker lights and a recessed side entry.
 end(-45,22,90,61,ink);end(-43,24,86,56,shade);
 for(const x of [-41,1]){
  end(x,29,40,48,cream,100);end(x+4,37,32,31,blue,101);
  end(x+6,39,28,27,'#3c515d',102);end(x+12,33,15,2,shade,102);
  end(x+13,73,12,3,rose,102);
 }
 panel(-26,22,125,64,ink);
 panel(-25,24,122,60,cream);
 panel(-25,24,122,5,blue);
 panel(-25,29,122,2,pink);
 panel(-25,79,122,4,rose);
 panel(-19,38,81,29,shade);
 panel(-17,40,77,25,ink);
 for(let i=0;i<3;i++){
  const y=-15+i*25;
  panel(y,42,23,20,'#426577');
  panel(y+1,57,21,4,'#678e99');
  panel(y+6,44,12,6,['#74d1b0','#eeb747',pink][i]);
  panel(y+8,50,8,2,cream);
 }
 panel(-21,37,85,3,blue,47);
 panel(67,22,27,51,ink);panel(69,23,23,48,rose);
 panel(71,39,19,29,v.stop?ink:blue);panel(74,31,6,2,cream);
 if(v.stop){
  panel(70,18,21,26,ink);
  for(let i=0;i<3;i++)plane(44+i*4,69,5,24,18-i*6,i===2?shade:cream);
 }
 label(24+25*side,77,'ICE CREAM',ink);
 for(let i=0;i<10;i++){
  const y=-19+i*8;
  face([[side*45,y,68],[side*45,y+8,68],[side*54,y+8,64],[side*54,y,64]],i%2?cream:rose);
  panel(y,60,8,4,i%2?shade:'#b63253',54);
 }
 plane(-46,-27,92,127,86,ink);plane(-45,-26,90,125,87,shade);
 plane(-42,-23,84,119,89,cream);
 for(const x of [-39,-33,31,37])plane(x,-20,2,112,90,'#e4cda7');
 plane(-20,67,40,19,91,shade);plane(-18,66,36,18,93,'#fff6df');
 for(let i=0;i<5;i++)plane(-13,69+i*3,26,1,94,'#798990');
 // Roof ornament with a stepped waffle cone and cherry.
 const a=project(0,20,90);
 c.save();c.translate(Math.round(a.x),Math.round(a.y));
 const b=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 b(-12,-4,24,6,shade);b(-9,-6,18,5,blue);
 for(let i=0;i<9;i++){
  b(-3-i,-7-i*2,6+i*2,2,'#ae5939');b(-2-i,-8-i*2,4+i*2,2,i%2?'#ef9951':'#ffca77');
 }
 for(const [y,w] of [[-27,14],[-32,13],[-36,10],[-40,6]]){
  b(-w,y,w*2,6,'#ac354e');b(-w+1,y,w*2-3,4,pink);b(-w+3,y,5,3,cream);
 }
 b(-2,-45,6,6,rose);b(-1,-45,2,2,cream);b(2,-48,2,4,ink);
 c.restore();
}
