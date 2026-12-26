// One moving print per viewer. Both the posted miniature and the paper use the same pose.
const prints=new WeakMap();
export function gazettePrint(player,animator,time){
 const frame=Math.floor(time*12);
 let print=prints.get(player);
 if(print?.frame===frame)return print.canvas;
 if(!print){
  const canvas=document.createElement('canvas');canvas.width=300;canvas.height=124;
  print={canvas,c:canvas.getContext('2d',{willReadFrequently:true})};prints.set(player,print);
 }
 const {canvas,c}=print;
 print.frame=frame;
 const rect=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(Math.round(x),Math.round(y),w,h);};
 rect(0,0,300,124,'#dec799');
 for(let i=0;i<36;i++)rect((i*71-time*10%300+300)%300,7+i*31%82,17+i%9*4,1,'#c4a777');
 // Etched highland ridges and a sunburst around the Snitch.
 for(let j=0;j<48;j++){
  const angle=j*Math.PI/24;
  c.strokeStyle='#92744b69';c.lineWidth=.6;c.beginPath();
  c.moveTo(196+Math.cos(angle)*16,28+Math.sin(angle)*16);
  c.lineTo(196+Math.cos(angle)*124,28+Math.sin(angle)*124);c.stroke();
 }
 for(let x=0;x<300;x++){
  const h=Math.floor(41+12*Math.sin(x/19)+7*Math.sin(x/7)+4*Math.cos(x/4));
  rect(x,116-h,1,h,x%4===1?'#b69663':'#c2a879');
  if(x%5===0)rect(x,115-h,4,1,'#997548');
 }
 rect(0,92,300,32,'#ac9065');
 for(let i=0;i<43;i++){
  const x=i*7,y=85+Math.floor(Math.sin(i*.4)*7);
  rect(x,y,8,13,'#99805e');rect(x,y,7,2,'#715335');
  rect(x+2,y+3,2,3,'#d7ba88');
 }
 for(const x of [12,52,249,285]){
  const y=31+x%25;
  rect(x-8,y,17,57,'#896b49');
  for(let i=0;i<17;i+=6)rect(x-8+i,y,3,53,'#cdae78');
  for(let i=0;i<12;i++)rect(x-i,y-12+i,1+2*i,1,'#573f31');
  for(let j=0;j<6;j++){
   rect(x-10,y+j*8,21,2,'#58452e');
   rect(x-10,y+j*8+2,21,1,'#f3db9f');
   for(let k=-1;k<=1;k++)rect(x+5*k-1,y+j*8+3,3,4,'#3f3022');
  }
  for(let k=1;k<8;k++)rect(x-k,y-12+k*1.5,k,1,'#aa8456');
  rect(x,y-20,1,10,'#443326');rect(x,y-20,10,4,'#795332');
 }
 for(const [x,y] of [[206,65],[222,50],[238,69]]){
  rect(x,y,2,46,'#785d41');c.beginPath();c.arc(x+1,y,6,0,7);c.lineWidth=2;c.strokeStyle='#705036';c.stroke();
 }
 for(let i=0;i<8;i++)rect(0,100+i*3,300,1,'#806341');
 const sx=196+Math.sin(time*2)*10,sy=28+Math.cos(time*3)*5;
 rect(sx,sy,6,5,'#543a29');rect(sx+1,sy,3,3,'#ffedb1');
 for(const side of [-1,1])for(let j=0;j<8;j++)rect(sx+2+side*(j+3),sy-j*(.6+.45*Math.sin(time*13)),2,2,'#fff0c4');
 const rider={...player,id:'gazette-'+player.id,kind:'player',sprite:player.sprite||'player',
  x:137+Math.round(9*Math.sin(time*1.5)),y:104+Math.round(4*Math.sin(time*3)),jumpHeight:0,groundHeight:0,
  broomMount:{item:player.broomMount?.item||{type:'flying_broom'},time},animationAction:'broom_ride',
  moving:true,walking:false,movementGait:'run',faceX:1,faceY:0,attack:0,charge:0,dashTime:0,blocking:false};
 c.save();animator.draw(c,rider,time,102);c.restore();
 const pixels=c.getImageData(0,0,300,124),data=pixels.data;
 for(let i=0;i<data.length;i+=4){
  const v=(data[i]*3+data[i+1]*6+data[i+2])/10;
  const tone=Math.round((v+((i/4+i/1200|0)%2?4:-4))/14)*14;
  data[i]=24+tone*1.06;data[i+1]=14+tone*.94;data[i+2]=12+tone*.71;
 }
 c.putImageData(pixels,0,0);
 return canvas;
}
