import {observeBabblefishCritter} from './babblefish-emotes.mjs';
import {projectPoint,facingIndex} from './actor-projection.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {ravenPose,drawRavenWing} from './raven-art.mjs';
import {drawPirateParrot} from './pirate-parrot-art.mjs';
import {STATION_OWL_CAGE_SCALE,STATION_OWL_CAGE_FOOT_Y,STATION_OWL_CAGE_PERCH_HEIGHT} from './station-building.mjs';
const colors={ink:'#424c56',black:'#e9eadc',shade:'#a5b6bc',sheen:'#cbd6d0',glint:'#fff9e9'};
export const OWL_RENDER_SCALE=.8;
const owlLooks={
 snowy:{...colors,disk:'#fff9e9',feet:'#8f8470',eye:'#d8b84c',mark:'#82959c',beak:'#565447',size:1},
 hedwig:{...colors,disk:'#fff9e9',feet:'#8f8470',eye:'#e3ad51',mark:'#81919b',beak:'#565447',size:.9},
 pigwidgeon:{ink:'#41352d',black:'#9a7956',shade:'#675449',sheen:'#bb9970',glint:'#e9c493',
  disk:'#f0dec0',feet:'#94775c',eye:'#dba74d',mark:'#6d5344',beak:'#6f5947',barn:true,size:.67},
 spectacled:{ink:'#332a29',black:'#564136',shade:'#352e29',sheen:'#856957',glint:'#cfb387',disk:'#5a463a',feet:'#bd9d72',eye:'#e7aa46',mark:'#3e352d',beak:'#d4bba0',spectacles:true,size:.9},
 archimedes:{ink:'#41322c',black:'#95663f',shade:'#654833',sheen:'#b58555',glint:'#e1b881',
  disk:'#d5ad78',feet:'#957555',eye:'#ecab4b',mark:'#583e32',beak:'#584435',horns:true,size:1},
};
export function drawSnowyOwl(c,a,time=0,size=38,{reflection=false,rainHalo=null}={}){
 observeBabblefishCritter(c,a,{kind:a.owlVariant==='parrot'?'parrot':'snowy_owl',offset:size*.62+(a.owlHeight||0)});
 if(a.owlVariant==='parrot')return drawPirateParrot(c,a,time,size,{reflection,rainHalo});
 size*=OWL_RENDER_SCALE;
 const d=facingIndex(a.faceX||0,a.faceY??1),pose=ravenPose({...a,id:Number(a.visualSeed)||Number(a.id)||1,faction:null,hunterPet:false,raven:{phase:a.owlPhase||'perch',phaseTime:a.owlPhaseTime||0}},time),p=v=>projectPoint(v,d),near=d<=3?-1:1;
 const look=owlLooks[a.owlVariant]||owlLooks.snowy;
 const palette={body:look.black,shade:look.shade,light:look.glint,outline:look.ink};
 const shadow=Math.max(4,Math.round(7*size/38*look.size));
 c.save();c.translate(Math.round(a.x),Math.round(a.y));
 if(!reflection){c.fillStyle='#26343b44';c.fillRect(-shadow,-1,shadow*2,3);}c.restore();
 const body=c=>{c.save();c.translate(Math.round(a.x),Math.round(a.y));
 c.translate(0,-Math.round(a.owlHeight||0));c.scale(size/48*look.size,size/48*look.size);
 // Same articulated shoulder/elbow/wrist strokes as the raven. The owl has
 // a round body, short tail, broad facial disc and tucked hook beak.
 for(const side of [-1,1]){pixelLine(c,p([side*3,0,4]),p([side*3,1,1]),look.glint,3);pixelLine(c,p([side*3,1,0]),p([side*3,4,0]),look.feet);}
 pixelPolygon(c,[p([-5,-6,8]),p([-5,-16,4]),p([5,-16,4]),p([5,-6,8])],look.shade);
 drawRavenWing(c,p,-near,pose,false,look);
 pixelVolume(c,[0,0,13],7,8,8,d,palette);
 if(look.spectacles&&d!==4){pixelPolygon(c,[p([-5,5,17]),p([5,5,17]),p([6,5,12]),p([3,6,7]),p([-3,6,7]),p([-6,5,12])],'#c7a578');pixelLine(c,p([-4,6,17]),p([4,6,17]),'#e4c69a',1);}
 drawRavenWing(c,p,near,pose,true,look);
 const z=(pose.flight?18:24)+pose.headTilt,hy=pose.flight?8:5;
 if(look.horns)for(const side of [-1,1]){
  pixelPolygon(c,[p([side*2,hy+1,z+3]),p([side*7,hy-1,z+4]),p([side*8,hy-3,z+10]),p([side*5,hy,z+8])],look.ink);
  pixelLine(c,p([side*5,hy+1,z+5]),p([side*7,hy-2,z+8]),look.sheen,2);
 }
 pixelVolume(c,[0,hy,z],7,5,6,d,palette);
 if(a.hunterPet&&a.collar&&d!==4){
  pixelLine(c,p([-4,hy+4,z-6]),p([0,hy+5,z-7]),a.collar,2);
  pixelLine(c,p([0,hy+5,z-7]),p([4,hy+4,z-6]),a.collar,2);
 }
 if(d!==4){const disk=look.barn?[[-6,3],[-3,5],[0,3],[3,5],[6,3],[6,0],[0,-6],[-6,0]].map(([x,height])=>p([x,hy+4,z+height])):
  [p([-5,hy+4,z+3]),p([5,hy+4,z+3]),p([6,hy+4,z-2]),p([2,hy+5,z-5]),p([-2,hy+5,z-5]),p([-6,hy+4,z-2])];pixelPolygon(c,disk,look.disk);
 if(look.spectacles){for(const side of [-1,1]){if((d===2||d===3)&&side>0||(d===5||d===6)&&side<0)continue;const eye=p([side*3,hy+5,z+1]);c.fillStyle='#f0d8ab';c.fillRect(Math.round(eye.x)-3,Math.round(eye.y)-3,6,6);c.fillStyle='#5b473b';c.fillRect(Math.round(eye.x)-2,Math.round(eye.y)-2,4,4);}pixelLine(c,p([-1,hy+5,z-1]),p([1,hy+5,z-1]),'#f0d8ab');}
 for(const side of [-1,1]){if((d===2||d===3)&&side>0||(d===5||d===6)&&side<0)continue;const eye=p([side*3,hy+5,z+1]);c.fillStyle=look.eye;c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,3,3);c.fillStyle='#242f39';c.fillRect(Math.round(eye.x),Math.round(eye.y)-1,1,3);}
 pixelPolygon(c,[p([-1,hy+5,z-1]),p([1,hy+5,z-1]),p([0,hy+7,z-4])],look.beak);}
 for(const [x,y,z]of [[-4,-2,17],[3,-4,14],[-3,-2,10],[3,0,9]])pixelLine(c,p([x-1,y,z]),p([x+1,y,z-1]),look.mark);
 c.restore();return true;};return rainHalo?rainHalo.paintRainActor(c,a,size,body):body(c);}
// Station cargo contract: integer clusters, a walnut tray, aged brass frame,
// dark warm outer contour, broad upper-left highlights. No stroked curves.
export function drawCagedSnowyOwl(c,a,time=0){return drawSnowyOwl(c,{...a,hp:1,faceX:0,faceY:1,owlPhase:'perch',owlHeight:STATION_OWL_CAGE_PERCH_HEIGHT},time,58*STATION_OWL_CAGE_SCALE);}
export function drawOwlCage(c,a,open=false,layer='front'){
 const x=Math.round(a.x),y=Math.round(a.y);
 const px=dx=>x+Math.round(dx*.84*STATION_OWL_CAGE_SCALE);
 const py=dy=>y+Math.round(STATION_OWL_CAGE_FOOT_Y+(dy*.76-STATION_OWL_CAGE_FOOT_Y)*STATION_OWL_CAGE_SCALE);
 const r=(dx,dy,w,h,color)=>{
  const left=px(dx),top=py(dy),width=px(dx+w)-left,height=py(dy+h)-top;
  if(width&&height){c.fillStyle=color;c.fillRect(left,top,width,height);}
 };
 const shape=(points,color)=>pixelPolygon(c,points.map(([dx,dy])=>({x:px(dx),y:py(dy)})),color);
 const ink='#35382f',shade='#786044',brass='#b7955e',light='#dfc58b';
 if(layer==='back'){
  r(-24,0,56,5,'#20352c44');
  shape([[-25,0],[-25,-44],[-22,-44],[-22,-54],[-17,-54],[-17,-60],[-10,-60],[-10,-65],[11,-65],[11,-61],[18,-61],[18,-55],[23,-55],[23,-45],[27,-45],[27,0]],ink);
  shape([[-20,-4],[-20,-43],[-17,-43],[-17,-51],[-11,-57],[10,-57],[17,-51],[21,-43],[21,-4]],'#263d3b');
  shape([[23,-44],[29,-49],[33,-43],[33,-3],[25,2],[25,-38]],shade);
  r(28,-39,3,35,'#ad8856');r(29,-37,1,29,'#c7a36a');
  for(const dx of [-14,-6,5,13])r(dx,-43,2,36,'#60694f');
  r(-18,-15,37,4,'#86603f');r(-16,-15,33,1,'#b9925c');
  return;
 }
 // Stepped arch and handle are resolved on the same native pixel grid as trunks.
 for(const [dx,dy,w,h]of [[-25,-45,5,43],[-22,-54,5,12],[-17,-60,6,8],[-11,-65,23,7],[10,-60,8,7],[17,-54,6,12],[22,-45,5,43]])r(dx,dy,w,h,ink);
 for(const [dx,dy,w,h]of [[-23,-44,3,41],[-20,-53,3,11],[-15,-58,5,5],[-9,-63,20,4],[11,-58,5,5],[18,-53,3,11],[23,-43,2,40]])r(dx,dy,w,h,brass);
 r(-23,-43,1,36,light);r(-20,-52,1,8,light);r(-14,-58,5,1,light);r(-9,-63,17,1,light);
 r(-7,-74,15,3,ink);r(-9,-71,4,9,ink);r(6,-71,4,9,ink);r(-5,-72,11,2,light);r(-7,-69,2,5,brass);r(7,-69,1,5,brass);
 // A broad tray shows its top, front and right planes; no fine wood grain.
 shape([[-27,-5],[-20,-10],[26,-10],[33,-5],[26,2],[-27,2]],ink);
 shape([[-23,-5],[-18,-8],[25,-8],[29,-5],[23,-2],[-23,-2]],'#bc9b67');
 r(-27,-2,53,7,ink);r(-25,-1,49,4,'#805a3b');r(-24,-1,47,1,'#b48b56');
 shape([[26,-2],[33,-6],[33,1],[26,5]],'#5a4935');r(-22,4,6,3,ink);r(17,4,6,3,ink);
 // Front door pivots at the right post. Open bars are foreshortened beyond it.
 if(open){
  shape([[24,-48],[42,-42],[42,-38],[24,-44]],ink);shape([[24,-9],[42,-3],[42,1],[24,-5]],ink);r(24,-46,3,40,ink);r(40,-41,3,40,ink);
  for(const dx of [26,33,40])r(dx,-39+(dx-26)/7*2,2,35,brass);
  shape([[25,-47],[41,-42],[41,-39],[25,-44]],light);
  shape([[25,-10],[41,-4],[41,-1],[25,-7]],shade);
  r(24,-41,4,6,light);r(24,-16,4,6,light);
 }else{
  for(const dx of [-18,-9,9,18]){r(dx,-44,3,38,shade);r(dx,-43,1,35,'#ceb27b');}
  r(-21,-11,44,3,brass);
  r(-19,-29,9,9,ink);r(-18,-28,7,6,'#d4af63');r(-16,-27,3,2,'#f1d993');r(-15,-25,2,3,'#69543b');
  r(20,-40,5,6,shade);r(20,-18,5,6,shade);r(21,-39,3,2,light);
 }
}
