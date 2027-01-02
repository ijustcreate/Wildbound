import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {TWILIGHT_PYRAMID_CHAMBER as center} from './twilight-pyramid-layout.mjs';

// Same compass and sealed gate as the intact prism's chamber, but its golden
// prism shattered and the northern gate buried in a collapsed sand drift.
const face=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,color,points,w=1)=>{for(let i=1;i<points.length;i++)pixelLine(c,{x:points[i-1][0],y:points[i-1][1]},{x:points[i][0],y:points[i][1]},color,w);};
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
function canvas(w,h){const a=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas');a.width=w;a.height=h;return a;}
let sandCache,baseCache,shardCache;
function sand(){
 if(sandCache)return sandCache;
 const a=canvas(152,112),c=a.getContext('2d');c.translate(76,82);
 // The flow descends directly from the gate opening, not from a floating pile
 // on the path. Keep the surviving carved shoulders of the stone door visible.
 face(c,'#352b2085',[[-65,-20],[-44,-26],[-18,-26],[45,-13],[64,10],[56,23],[16,27],[-32,26],[-64,18]]);
 face(c,'#5a442b',[[-46,-60],[-31,-68],[-6,-70],[21,-66],[36,-52],[43,-35],[55,-21],[65,-4],[62,12],[45,20],[4,24],[-32,22],[-62,13],[-66,1],[-56,-14]]);
 face(c,'#987247',[[-42,-57],[-27,-65],[-5,-66],[18,-62],[33,-49],[41,-29],[53,-13],[61,2],[57,10],[43,16],[9,20],[-30,18],[-58,10],[-62,2],[-51,-20]]);
 face(c,'#bf965c',[[-40,-57],[-25,-64],[-4,-64],[15,-60],[25,-49],[25,-35],[7,-25],[-12,-20],[-30,-9],[-49,3],[-58,5],[-53,-10],[-46,-26]]);
 face(c,'#d0a76a',[[-32,-60],[-18,-64],[-1,-62],[11,-57],[17,-51],[4,-45],[-11,-47],[-24,-41],[-34,-30],[-42,-23],[-40,-40]]);
 face(c,'#a17a47',[[19,-57],[34,-47],[40,-31],[51,-17],[59,-1],[52,9],[33,12],[16,8],[8,-3],[17,-19],[28,-29],[26,-43]]);
 face(c,'#d1aa73',[[-42,-8],[-19,-20],[2,-23],[17,-29],[27,-31],[22,-18],[4,-10],[-9,0],[-28,9],[-49,11],[-58,7]]);
 face(c,'#b88b51',[[-15,2],[4,-9],[22,-16],[38,-20],[52,-8],[46,0],[30,4],[22,13],[-2,17],[-20,15]]);
 // Wind-carved overlapping ripples: sparse arcs read as sand at gameplay scale.
 for(const [color,pts] of [
 ['#f0c68a',[[-34,-48],[-23,-51],[-14,-55],[-6,-54]]],['#e5bb7a',[[-40,-26],[-28,-32],[-11,-38],[2,-39]]],
 ['#e9bc7d',[[-49,-5],[-34,-10],[-20,-16],[-5,-19]]],['#d9ab6a',[[32,-39],[34,-30],[42,-20],[48,-15]]],
 ['#8b653c',[[47,-8],[41,-4],[24,1],[19,6]]],['#e6ba7c',[[-31,12],[-13,9],[-3,5],[8,2]]],
 ['#6f522fd6',[[-48,13],[-35,17],[-12,20],[14,20],[35,17]]]])line(c,color,pts,1);
 // A handful of half-buried stone fragments at the foot, with distinct top
 // and shadow surfaces rather than noise over the entire room.
 for(const [x,y,w,h] of [[-47,10,12,6],[-27,19,10,5],[42,12,15,7],[28,20,8,4],[-57,-10,8,5]]){
  face(c,'#4e3e2c',[[x-2,y+h],[x+w+4,y+h],[x+w+7,y+2],[x+3,y]]);
  face(c,'#897765',[[x,y],[x+w-4,y-3],[x+w,y+2],[x+w-2,y+h],[x,y+h-1]]);
  face(c,'#c6ad85',[[x,y],[x+w-4,y-3],[x+w,y+2],[x+3,y+2]]);
 }
 for(let i=0;i<31;i++){const x=(i*41%124)-62,y=12+(i*19%12);rect(c,i%4?'#bd9761':'#725737',x,y,1+i%2,1);}
 sandCache=a;return a;
}
function base(){
 if(baseCache)return baseCache;
 const a=canvas(138,83),c=a.getContext('2d');c.translate(69,39);
 // A cracked compass ring and a grounded, light-worn crystal shatter site.
 face(c,'#32271f70',[[-48,8],[-36,-11],[-12,-16],[26,-13],[43,-4],[52,13],[39,24],[-6,29],[-40,23]]);
 for(const [color,pts] of [['#382e23',[[-19,-22],[-14,-13],[-26,-3],[-17,1],[-23,12],[-40,14]]],['#493727',[[0,-22],[2,-10],[-4,-1],[11,7],[10,21],[17,30]]],['#987749',[[3,-9],[-2,-1],[13,6],[12,20]]],
 ['#44352a',[[26,0],[37,5],[33,13],[46,18]]]])line(c,color,pts,1);
 for(const [x,y,w] of [[-29,5,7],[-12,-9,3],[16,-8,4],[32,9,5],[-26,18,3],[21,25,3]]){
  face(c,'#573e24',[[x-1,y+2],[x+w+2,y+2],[x+w,y-2],[x+2,y-4]]);
  face(c,'#b78739',[[x,y],[x+2,y-4],[x+w,y-2],[x+w-1,y+1]]);
  rect(c,'#e6ba63',x+2,y-3,2,1);
 }
 baseCache=a;return a;
}
function shards(){
 if(shardCache)return shardCache;
 const a=canvas(132,88),c=a.getContext('2d');c.translate(66,59);
 // Largest residual stump: interior cleavage is jagged and translucent,
 // not a complete standing crystal. Top break lies on the angled long facets.
 face(c,'#4b321d',[[-20,-2],[-27,-22],[-22,-41],[-13,-43],[-7,-35],[1,-42],[12,-35],[17,-14],[12,4],[-1,13]]);
 face(c,'#795122',[[-20,-4],[-25,-23],[-20,-39],[-12,-38],[-7,-31],[-2,3],[-3,10]]);
 face(c,'#bc8c37',[[-12,-38],[-7,-31],[1,-39],[9,-33],[11,-14],[4,3],[-3,10],[-2,-10]]);
 face(c,'#e4bb61',[[-19,-39],[-13,-41],[-7,-34],[1,-41],[11,-34],[5,-27],[-4,-29],[-9,-23],[-17,-29]]);
 face(c,'#f6db92',[[-18,-38],[-13,-39],[-7,-34],[-11,-29],[-16,-31]]);
 face(c,'#98702f',[[9,-33],[15,-14],[10,3],[-1,11],[4,3],[11,-14]]);
 face(c,'#e6bd64',[[-8,-27],[-4,-29],[-2,-12],[-4,0]]);
 line(c,'#5f3e1f',[[-14,-28],[-10,-18],[-8,-12],[-15,-7]]);
 line(c,'#ffe6a4',[[1,-38],[6,-34],[8,-22]],1);
 line(c,'#f1ca6a',[[-1,-16],[1,-5],[-2,1]],1);
 // The fallen crown is on its side: broad tapered shape with a broken root,
 // supporting contact shadow and a light-facing uninterrupted upper plane.
 face(c,'#3f2d1d80',[[0,6],[27,-3],[52,5],[54,11],[43,18],[14,20],[-5,15]]);
 face(c,'#5a3b1b',[[1,4],[10,-4],[16,-13],[26,-11],[36,-17],[49,-9],[53,0],[35,10],[17,17],[3,13]]);
 face(c,'#a2732b',[[3,5],[16,-11],[26,-8],[36,-15],[47,-9],[49,-3],[31,2],[17,13],[5,11]]);
 face(c,'#e4b753',[[16,-11],[25,-8],[35,-14],[46,-8],[31,-4],[20,4],[11,6]]);
 face(c,'#ffdfa0',[[21,-9],[26,-7],[35,-13],[40,-10],[29,-5]]);
 face(c,'#79501e',[[49,-3],[51,0],[35,10],[17,15],[11,12],[31,2]]);
 line(c,'#b58a38',[[12,-5],[14,1],[11,6],[16,9]],1);
 line(c,'#f1cc79',[[28,-3],[36,-5],[43,-7]],1);
 // Smaller irregular fragments at different ground elevations.
 for(const [x,y,shape] of [[-37,8,0],[13,22,1],[36,22,0]]){
  const pts=(p)=>p.map(([dx,dy])=>[x+dx,y+dy]);
  face(c,'#51361a',pts(shape?[[0,0],[-8,-7],[-3,-11],[5,-8],[9,-3],[3,4]]:[[-6,1],[-5,-9],[2,-13],[7,-6],[5,3]]));
  face(c,'#b58435',pts(shape?[[-7,-7],[-3,-10],[5,-7],[2,0],[-3,2]]:[[-5,-8],[2,-12],[4,-5],[0,2],[-5,0]]));
  face(c,'#efd07d',pts(shape?[[-3,-10],[5,-7],[1,-3]]:[[-5,-8],[2,-12],[4,-5],[-1,-6]]));
 }
 shardCache=a;return a;
}
export function drawSisterSand(c){
 c.drawImage(sand(),center.x-76,center.y-104-82);
}
export function drawSisterPrismGround(c,time){
 c.drawImage(base(),center.x-69,center.y-39);
 // Faint amber remnant; a bounded local light, not lingering Void mist.
 c.save();c.globalAlpha=.13+.035*Math.sin(time*2);c.globalCompositeOperation='screen';
 const gr=c.createRadialGradient(center.x,center.y,2,center.x,center.y,40);
 gr.addColorStop(0,'#e5b24eaa');gr.addColorStop(1,'#e5b24e00');c.fillStyle=gr;c.fillRect(center.x-40,center.y-40,80,80);c.restore();
}
export function drawSisterPrism(c,time){
 c.drawImage(shards(),center.x-66,center.y-59);
 // Gentle isolated glints on existing facets: no hovering/live prism orbit.
 for(let i=0;i<3;i++){
  const life=(time*.32+i*.37)%1,a=Math.max(0,Math.sin(life*Math.PI)*.5),x=center.x+[-3,35,-35][i],y=center.y+[-34,-10,-4][i];
  c.save();c.globalAlpha=a;rect(c,'#fff2bd',x,y,1,1);c.restore();
 }
}
