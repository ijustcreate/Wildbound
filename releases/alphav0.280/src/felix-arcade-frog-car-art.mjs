// Original native 1px three-quarter road silhouettes. Length remains exact
// collision length; raised cabin, hood/trunk and wheels use the same 16px lane.
import {RALLY_CARS} from './felix-arcade-rally-car-art.mjs';
export const CROSSING_CARS=Object.freeze([...RALLY_CARS.map(c=>({id:c.id,color:c.color,width:c.native.w,length:c.native.h})),{id:'diesel-truck',color:'#6ba0a1',width:100,length:220}].map(Object.freeze));
const shade=(c,m)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*m)).toString(16).padStart(2,'0')).join('');
function paintCrossingCar(c,o,screenX,y){
 const car=CROSSING_CARS[o.carIndex%14]||CROSSING_CARS[0],d=o.speed>0?1:-1,l=Math.round(o.len),px=Math.round(screenX),cy=Math.round(y);
 const body=car.color,lit=shade(body,1.22),side=shade(body,.79),dark=shade(body,.60),ink='#23313a',glass='#314c57',glint='#9cc1c3',model=car.id;
 const q=f=>Math.round(l*f);
 const raw=(x,yy,w,h,col)=>{const a=Math.max(0,Math.round(x)),b=Math.min(l,Math.round(x+w)),t=Math.max(0,Math.round(yy)),z=Math.min(16,Math.round(yy+h));if(b<=a||z<=t)return;c.fillStyle=col;c.fillRect(px+(d>0?a:l-b),cy+t,b-a,z-t)};
 const span=(a,b,yy,h,col)=>raw(a,yy,b-a,h,col);
 // Scan-converted polygon interiors stay pixel sharp, mirrored exactly.
 const poly=(pts,col)=>{let ymin=Math.floor(Math.min(...pts.map(p=>p[1]))),ymax=Math.ceil(Math.max(...pts.map(p=>p[1])));for(let yy=ymin;yy<ymax;yy++){const hits=[];for(let j=0;j<pts.length;j++){const a=pts[j],b=pts[(j+1)%pts.length],v=yy+.5;if((a[1]<=v&&b[1]>v)||(b[1]<=v&&a[1]>v))hits.push(a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]));}hits.sort((a,b)=>a-b);for(let j=0;j<hits.length;j+=2)span(Math.floor(hits[j]),Math.ceil(hits[j+1]),yy,1,col);}};
 const leftWheel=q(.19),rightWheel=q(.76),wheelXs=model==='diesel-truck'?[q(.13),q(.34),q(.79)]:[leftWheel,rightWheel];
 const coach=['rv','maple-sundae','mystery-machine'].includes(model),pickup=model.startsWith('pickup'),diesel=model==='diesel-truck',hover=model==='hover-car',sport=model==='time-machine';
 // Tire contact/separate shadow, far wheels masked by body planes.
 raw(2,14,l-4,1,'#242e34');raw(4,15,l-8,1,'#303940');
 if(!hover)for(const x of wheelXs){raw(x-2,5,5,2,'#18252c');raw(x-1,4,3,1,'#313b42');}
 if(hover){
  poly([[2,6],[q(.24),3],[q(.70),3],[l-2,6],[l,9],[l-3,12],[3,12],[0,9]],ink);
  poly([[3,6],[q(.24),4],[q(.70),4],[l-3,6],[l-2,9],[l-4,10],[4,10],[2,9]],body);
  poly([[q(.24),5],[q(.55),5],[q(.72),7],[q(.56),8],[q(.25),8]],'#3b586b');
  raw(q(.30),5,Math.max(2,q(.18)),1,glint);raw(4,9,l-8,1,'#a8e7d1');raw(5,12,4,1,'#88dccb');raw(l-9,12,4,1,'#88dccb');raw(l-3,8,2,1,'#fff0bf');raw(2,8,2,1,'#d76f69');return;
 }
 // Main lower chassis contour, independent of cabin height.
 const rear=coach||diesel?1:3,hood=coach||diesel?q(.87):sport?q(.76):q(.73);
 poly([[rear,6],[q(.18),5],[hood,5],[l-2,7],[l,9],[l-1,12],[l-4,13],[3,13],[0,11],[0,8]],ink);
 poly([[rear+1,7],[q(.20),6],[hood,6],[l-3,8],[l-2,10],[l-4,12],[3,12],[1,10],[1,8]],side);
 // Broad hood and rear deck: top and side separated by stepped shoulder.
 poly([[1,7],[q(.19),6],[hood,6],[l-3,7],[l-2,8],[q(.76),9],[3,9],[1,8]],body);
 span(q(.72),l-3,7,1,lit);span(3,q(.28),7,1,lit);span(4,l-4,11,1,dark);
 if(diesel){
  const cab=q(.72);poly([[2,2],[cab-2,2],[cab-1,3],[cab-1,11],[2,11],[1,10],[1,3]],ink);span(2,cab-2,3,7,'#b6a078');span(3,cab-3,3,2,'#d7bd8e');span(3,cab-2,9,1,'#837052');
  for(let i=5;i<cab-2;i+=5)raw(i,5,1,4,'#8b7959');
  poly([[cab,3],[l-5,3],[l-3,5],[l-2,8],[l-2,11],[cab,11]],ink);
  poly([[cab+1,4],[l-6,4],[l-4,6],[l-3,8],[l-3,10],[cab+1,10]],body);span(cab+1,l-6,4,1,lit);poly([[cab+2,5],[l-6,5],[l-4,7],[cab+2,7]],glass);raw(cab+2,5,Math.max(1,l-cab-8),1,glint);
  raw(l-2,8,1,2,'#e5e0b6');
 }else if(coach){
  const roof=model==='mystery-machine'?'#8fc7c9':'#e3d0ae',trim=model==='maple-sundae'?'#cf7384':model==='mystery-machine'?'#9dbb63':'#6e9a92',fore=q(.80);
  poly([[2,3],[4,1],[fore,1],[l-4,3],[l-2,6],[l-1,9],[l-3,12],[3,12],[1,10],[1,4]],ink);
  poly([[3,3],[5,2],[fore-1,2],[l-5,4],[l-3,7],[l-4,10],[3,10]],roof);
  span(4,fore-1,2,2,shade(roof,1.13));span(3,l-4,8,2,trim);
  poly([[fore-2,3],[l-5,4],[l-4,6],[fore-2,6]],glass);raw(fore-2,3,2,1,glint);
  if(model==='maple-sundae'){span(q(.20),q(.48),4,4,'#986f5d');span(q(.23),q(.45),5,2,'#efd5ae');raw(q(.27),3,2,1,'#c86772');}
  else if(model==='rv'){span(q(.18),q(.38),4,3,'#627d82');span(q(.45),q(.58),4,3,'#627d82');raw(q(.18),4,4,1,glint);}
  else {const f=q(.34);raw(f,5,3,3,'#e5a04c');raw(f-1,6,5,1,'#e5a04c');raw(f+1,6,1,1,'#f8dd8d');}
 }else{
  // An articulated stepped roof silhouette instead of a rectangle. Separate
  // windshield slope, roof plane, side glass and low trunk/hood.
  const a=pickup?q(.45):sport?q(.29):q(.25),b=pickup?q(.72):sport?q(.69):q(.65);
  if(pickup){poly([[2,5],[a-1,5],[a-1,9],[2,9]],ink);span(3,a-2,6,2,'#455451');span(3,a-2,6,1,lit);for(let i=5;i<a-2;i+=4)raw(i,7,1,1,'#253b41');}
  const roofY=sport?3:1;
  poly([[a-4,7],[a,roofY+2],[a+2,roofY],[b-2,roofY],[b+1,roofY+2],[b+5,7],[b+2,9],[a-3,9]],ink);
  poly([[a-2,6],[a+1,roofY+2],[a+3,roofY+1],[b-2,roofY+1],[b+1,roofY+3],[b+3,6],[b,8],[a-1,8]],body);
  span(a+3,b-2,roofY+1,1,lit);
  // A narrow, slanted windshield and side passenger windows. The roof
  // receives light, the side glass remains dark and inset below it.
  poly([[b-1,roofY+2],[b+1,roofY+3],[b+3,6],[b-1,6]],glass);
  raw(b-1,roofY+2,1,Math.max(1,5-roofY),glint);
  poly([[a+1,4],[b-2,4],[b,7],[a-1,7]],glass);
  raw(a+1,4,Math.max(1,b-a-3),1,glint);raw(q((a+b)/(2*l)),4,1,3,ink);
  span(a-1,b+1,8,1,lit);
  if(sport){span(2,a-2,5,2,'#4e5962');raw(4,5,Math.max(1,a-6),1,'#68adbc');span(3,l-4,10,1,'#8ac7d3');}
  raw(q(.54),10,2,1,shade(body,1.10));
 }
 // Near wheels interrupt the lower body; round arches, tread and hubs,
 // not square stickers. One or two pixels of tire and shadow remain below.
 for(const cx of wheelXs){
  raw(cx-3,10,7,3,ink);raw(cx-2,9,5,5,'#151f26');raw(cx-1,14,3,1,'#151f26');
  raw(cx-2,11,1,2,'#344046');raw(cx+2,11,1,2,'#344046');raw(cx-1,11,3,2,'#647176');raw(cx,11,1,1,'#b6b9a8');
 }
 raw(l-2,8,2,1,'#f9e7b5');raw(l-2,11,1,1,'#9ea2a0');raw(0,8,2,1,'#d76f69');raw(1,11,1,1,'#a95551');
}
// Cache the tiny original raster per exact lane length and heading. Native
// gameplay blits one 16px sprite, not scan-converting polygons every frame.
// Headless tests still exercise the exact drawing calls.
const sprites=new Map();
export function drawCrossingCar(c,o,screenX,y,time){
 const l=Math.round(o.len),index=o.carIndex%14,d=o.speed>0?1:-1,key=index+':'+l+':'+d;
 let tile=sprites.get(key);
 if(!tile&&typeof c.drawImage==='function'&&typeof OffscreenCanvas==='function'){
  tile=new OffscreenCanvas(l,16);paintCrossingCar(tile.getContext('2d'),o,0,0);
  if(sprites.size>=128)sprites.delete(sprites.keys().next().value);sprites.set(key,tile);
 }
 if(tile&&typeof c.drawImage==='function')c.drawImage(tile,Math.round(screenX),Math.round(y));
 else paintCrossingCar(c,o,screenX,y);
 if(CROSSING_CARS[index]?.id==='diesel-truck')for(let i=1;i<=3;i++){
  const phase=(time*3+i*.31)%1;c.globalAlpha=(1-phase)*.22;c.fillStyle='#a9afa9';c.fillRect(Math.round((d>0?screenX:screenX+l)-d*(5+i*5+phase*8)),Math.round(y)+8-Math.round(phase*3),2+Math.floor(phase*3),2);c.globalAlpha=1;
 }
}