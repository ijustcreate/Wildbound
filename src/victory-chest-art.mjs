// Native world pixels; origin and footprint are shared by the board, homestead
// and TV reward chest. The lid's rear edge stays on the two hinges.
const poses=new Map();
export function paintVictoryChest(c,lid,loot,time,unopened){
 // Rasterize before fractional TV/report scaling so adjacent one-pixel rows
 // never acquire antialiased cracks. At most 66 small native poses are held.
 const frame=Math.round(Math.max(0,Math.min(1,lid))*32),key=frame*2+Number(!!loot);
 let sprite=poses.get(key);
 if(!sprite){
  sprite=document.createElement('canvas');sprite.width=sprite.height=64;
  const pen=sprite.getContext('2d');pen.translate(32,48);paintChestBody(pen,frame/32,loot);
  poses.set(key,sprite);
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(sprite,-32,-48);c.restore();
 if(unopened&&loot){
  for(let i=0;i<3;i++){
   const phase=(time*.65+i*.33)%1,alpha=Math.sin(phase*Math.PI)*.8;
   c.save();c.globalAlpha*=alpha;c.fillStyle='#ffdfa0';
   const x=[-29,25,7][i],y=Math.round(-17-phase*19);
   c.fillRect(x-1,y,3,1);c.fillRect(x,y-1,1,3);c.restore();
  }
 }
}
function paintChestBody(c,lid,loot){
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const ink='#292624',woodDark='#513427',wood='#815035',woodLight='#aa7046';
 const bronze='#79552e',gold='#bc8e46',light='#e6c276',shine='#ffdfa0';
 const a=Math.max(0,Math.min(1,lid));
 // Stepped contact shade and four short iron-bound feet.
 r(-24,8,48,6,'#17231d55');r(-29,10,58,3,'#17231d44');
 r(-21,7,7,6,ink);r(14,7,7,6,ink);r(-19,9,4,3,bronze);r(15,9,4,2,bronze);
 // Recessed well, rear rim and side walls, visible as the lid pivots back.
 r(-23,-22,46,30,ink);r(-21,-21,42,10,bronze);
 r(-19,-19,38,11,'#302e2a');r(-17,-17,34,9,'#422c29');
 r(-17,-17,34,2,'#211f22');
 if(loot&&a>.08){
  // Individual coin clusters sit inside the well, behind its front lip.
  for(const [x,y,w]of [[-14,-13,8],[-5,-15,9],[6,-13,8],[-10,-10,10],[1,-10,10]]){
   r(x,y,w,3,bronze);r(x,y,w-1,2,gold);r(x+1,y,w-3,1,shine);
  }
  r(9,-18,4,6,'#26463f');r(8,-16,6,3,'#3c917c');r(9,-17,3,3,'#88cbb0');r(10,-17,1,1,'#d4f3c7');
  r(-12,-17,4,4,'#744555');r(-11,-18,2,3,'#bc7181');r(-11,-18,1,1,'#f7b9a0');
 }
 // Front planks and the shaded right end give the body real thickness.
 r(-24,-10,48,19,ink);r(-22,-8,39,14,wood);r(17,-9,5,16,woodDark);
 r(-21,-7,37,4,woodLight);r(-21,-2,37,4,wood);r(-21,3,37,3,'#69402e');
 r(-21,-3,38,1,woodDark);r(-21,2,38,1,woodDark);
 r(-12,-6,8,1,'#c18750');r(3,-6,7,1,'#b37c47');r(-11,-1,6,1,'#9d6640');r(5,4,8,1,'#925b37');
 r(-8,-5,4,1,wood);r(7,0,4,1,woodDark);
 r(-23,-11,46,2,gold);r(-22,-11,43,1,light);r(-22,7,44,2,bronze);
 // Forged straps wrap onto the bottom rail; highlights face upper left.
 for(const x of [-20,14]){
  r(x,-10,6,18,bronze);r(x,-9,4,15,gold);r(x,-9,1,15,light);
  r(x+1,-6,2,2,woodDark);r(x+1,-6,1,1,shine);
  r(x+1,3,2,2,woodDark);r(x+1,3,1,1,light);
 }
 r(-22,6,43,1,gold);r(-21,6,8,1,light);
 // Lock escutcheon: dark socket, small teal enamel inset, single keyhole.
 r(-5,-9,10,12,ink);r(-4,-8,8,10,bronze);r(-4,-8,7,8,gold);
 r(-3,-8,5,1,shine);r(-3,-6,6,5,'#315a4a');r(-2,-6,3,1,'#63927a');
 r(-1,-5,2,2,'#212825');r(0,-3,1,2,'#212825');r(-2,1,4,1,light);
 // Hinged curved lid. Blend its bowed closed contour into the upright lid.
 const top=Math.round(-28-16*a),bottom=Math.round(-9-12*a),height=bottom-top;
 for(let row=0;row<=height;row++){
  const v=row/height,inset=Math.round((v<.12?4:v<.25?2:v>.94?1:0)*(1-a));
  const x=-25+inset,w=50-inset*2;
  r(x,top+row,w,1,ink);
  if(row===0||row===height)continue;
  const color=v<.18?'#ad7648':v<.42?'#925b38':v<.70?'#79462f':'#59362a';
  r(x+1,top+row,w-2,1,color);
  r(20-inset,top+row,4,1,woodDark);
  for(const bx of [-19,14]){
   r(bx,top+row,5,1,v<.35?light:v<.72?gold:bronze);
   r(bx,top+row,1,1,v<.5?shine:gold);
  }
 }
 // Broad stave seams follow the lid, with short grain clusters between them.
 for(const v of [.3,.65]){
  const y=Math.round(top+height*v);r(-13,y,27,1,woodDark);r(-12,y+1,25,1,woodLight);
 }
 r(-10,top+3,9,1,'#ce9257');r(3,top+4,7,1,woodLight);
 // The inside turns into view as the lid opens: recessed wine-red lining
 // and a little brass lozenge, kept quieter than the actual treasure.
 if(a>0){
  c.save();c.globalAlpha*=a;
  r(-13,top+2,27,height-4,bronze);r(-12,top+3,25,height-6,'#3f2930');
  r(-11,top+4,23,height-8,'#613c3b');r(-11,top+4,23,1,'#86514a');
  r(-11,bottom-5,23,1,'#30282b');
  const cy=Math.round((top+bottom)/2);
  r(-1,cy-3,2,1,gold);r(-2,cy-2,4,1,gold);r(-3,cy-1,6,2,bronze);
  r(-2,cy+1,4,1,bronze);r(-1,cy+2,2,1,bronze);r(-1,cy-1,2,2,'#a37846');
  c.restore();
 }
 r(-24,bottom-1,48,2,bronze);r(-23,bottom-1,45,1,gold);r(-22,bottom-1,9,1,light);
 // Moving hasp remains attached to the lid's front edge.
 r(-4,bottom-2,8,7,ink);r(-3,bottom-2,6,6,gold);r(-3,bottom-2,5,1,shine);
 r(-1,bottom,2,2,woodDark);
 if(a>.1){
  // Hinge barrels cover the fixed rear edge where the raised lid meets the well.
  for(const x of [-18,15]){r(x,-23,4,5,ink);r(x,-23,3,4,bronze);r(x,-23,3,1,light);}
 }
}
