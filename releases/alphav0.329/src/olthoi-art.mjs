// Native environmental Shellreef props only. Obsolete creature sprites retired.
const round=Math.round;
function paintPoly(c,pts,fill,edge){c.beginPath();for(let i=0;i<pts.length;i++){const [x,y]=pts[i];if(i)c.lineTo(round(x),round(y));else c.moveTo(round(x),round(y));}c.closePath();if(edge){c.strokeStyle=edge;c.lineWidth=1.5;c.lineJoin='round';c.stroke();}c.fillStyle=fill;c.fill();}
function stone(c,x,y,rx,ry,colors,flip=1){const [edge,dark,base,light,high]=colors;
 paintPoly(c,[[x-rx,y-ry*.35],[x-rx*.7,y-ry*.8],[x,y-ry],[x+rx*.64,y-ry*.77],[x+rx,y-ry*.22],[x+rx*.84,y+ry*.56],[x+rx*.24,y+ry],[x-rx*.55,y+ry*.83],[x-rx,y+ry*.22]],dark,edge);
 paintPoly(c,[[x-rx*.77,y-ry*.35],[x-rx*.48,y-ry*.75],[x+rx*.4,y-ry*.7],[x+rx*.64,y-ry*.15],[x+rx*.38,y+ry*.43],[x-rx*.42,y+ry*.51],[x-rx*.76,y+ry*.1]],base);
 paintPoly(c,[[x-rx*.72,y-ry*.34],[x-rx*.42,y-ry*.72],[x+rx*.23,y-ry*.74],[x+rx*.06,y-ry*.35],[x-rx*.32,y-ry*.12]],light);
 paintPoly(c,[[x-rx*.52,y-ry*.49],[x-rx*.27,y-ry*.72],[x+rx*.06,y-ry*.65],[x-rx*.15,y-ry*.42]],high);
}
// Authored burrow silhouettes: wide rock/chitin lip, dark recess with layered
// floor, ochre resin ridges and eggs attached to the bank.
export function drawOlthoiIslandProp(c,p,time=0){if(!['olthoi_burrow','olthoi_egg_clutch','olthoi_shell_scatter'].includes(p.kind))return false;
 c.save();c.translate(round(p.x),round(p.rootY??p.y));const k=p.size/72;c.scale(k,k);
 const colors=['#292b28','#51483e','#746b50','#ac9663','#c7b381'];
 if(p.kind==='olthoi_shell_scatter'){
  const hues=['#5c6044','#8c8257','#b6a575','#d6c397'];
  for(const [x,y,w] of [[-24,0,9],[-9,-6,12],[5,1,7],[18,-8,10],[25,4,5],[-10,8,6]]){
   paintPoly(c,[[x-w*.5,y],[x-w*.4,y-w*.35],[x+w*.1,y-w*.6],[x+w*.5,y-w*.3],[x+w*.5,y+w*.25],[x,y+w*.35]],hues[1],hues[0]);
   c.fillStyle=hues[2];c.fillRect(x-w*.3,y-w*.3,w*.4,2);c.fillStyle=hues[3];c.fillRect(x,y-w*.3,2,1);
  }
 }else if(p.kind==='olthoi_burrow'){
  paintPoly(c,[[-37,0],[-36,-12],[-30,-24],[-21,-35],[-12,-37],[-3,-42],[10,-38],[25,-29],[33,-17],[37,0]],colors[1],colors[0]);
  paintPoly(c,[[-33,-12],[-22,-31],[-3,-38],[14,-33],[28,-20],[26,-10],[10,-12],[-9,-9]],colors[2]);
  paintPoly(c,[[-30,-8],[-19,-26],[-9,-24],[-6,-13],[-12,0],[-32,0]],colors[3],colors[0]);
  paintPoly(c,[[11,0],[7,-16],[17,-26],[28,-21],[33,-5],[36,0]],colors[2],colors[0]);
  paintPoly(c,[[-19,1],[-18,-10],[-12,-22],[-2,-27],[9,-22],[18,-10],[20,1]],'#171919','#3c342e');
  paintPoly(c,[[-17,1],[-15,-8],[-9,-16],[-2,-18],[8,-13],[14,1]],'#20251f');
  paintPoly(c,[[-23,0],[-16,-5],[8,-5],[20,0],[23,4],[-25,4]],'#6f6547');
  for(const [x,y,w,h] of [[-25,-20,6,3],[-18,-30,7,3],[-4,-34,8,3],[11,-28,6,3],[24,-15,5,3],[-25,-7,4,3]]){c.fillStyle=colors[4];c.fillRect(x,y,w,h);}
  for(const [x,y,w,h] of [[-30,-17,4,7],[-22,-25,3,4],[-12,-34,4,3],[4,-35,3,5],[16,-25,4,5],[21,-17,3,4],[28,-8,4,5]]){
   c.fillStyle='#514b38';c.fillRect(x,y,w,h);c.fillStyle='#9b895e';c.fillRect(x+1,y+1,Math.max(1,w-2),1);
  }
  for(const [x,y] of [[-34,2],[-28,5],[-30,-5],[30,2],[26,6]]){c.fillStyle='#53613c';c.fillRect(x,y-6,2,7);c.fillStyle='#819052';c.fillRect(x-2,y-5,2,3);c.fillRect(x+2,y-7,1,5);}
  for(const [x,y] of [[-32,-2],[-25,6],[27,5],[32,-4]]){c.fillStyle='#9a895a';c.fillRect(x,y,4,2);}
 }else{
  paintPoly(c,[[-32,1],[-18,-12],[1,-15],[23,-9],[31,2],[14,7],[-19,7]],'#665846','#38392d');
  const egg=['#4d5440','#879069','#b7c49a','#d8e1b0','#eff0cf'];
  for(const [x,y,r] of [[-19,-6,8],[-6,-12,10],[9,-8,10],[21,-3,7],[-6,1,7]])stone(c,x,y,r,r*1.04,egg);
  c.fillStyle='#a2b47c';c.fillRect(-11,-17,3,4);c.fillRect(11,-13,2,4);
 }
 c.restore();return true;
}
