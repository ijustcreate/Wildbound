import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
// A smooth turtle carapace: lifted at the forehead, tapered over the nape,
// with a single longitudinal ridge instead of leaves or tiled scutes.
export function drawAlanTurtleHelmet(c, head, d) {
  const ox = Math.round(head.x), oy = Math.round(head.y);
  const pixel = (x, y, color) => {
    c.fillStyle = color;
    c.fillRect(ox + x, oy + y, 1, 1);
  };
  const ink = '#192c21', shade = '#294b30', body = '#3c633d';
  const light = '#668748', ridge = '#d3ad66', lip = '#b18b51';
  const side = d === 2 || d === 6;
  const back = d >= 3 && d <= 5;

  if (side) {
    // The long back edge follows the drawn low brim while the short front
    // rises near the face. Keep the crown near the front third of the shell.
    const facing = d === 2 ? -1 : 1;
    const top = [-7, -9, -10, -10, -10, -9, -8, -7, -6, -5, -4];
    for (let i = 0; i < top.length; i++) {
      const x = facing * (2 - i);
      for (let y = top[i]; y <= -3; y++) {
        const color = y === top[i] ? ink : y === -3 ? lip :
          y <= top[i] + 1 ? light : i > 9 ? shade : body;
        pixel(x, y, color);
      }
    }
    // One raised line runs continuously from front to back along the shell.
    for (let i = 1; i < top.length - 1; i++) {
      const x = facing * (2 - i), y = top[i] + 1;
      pixel(x, y, i > 7 ? light : ridge);
    }
    pixel(facing * 2, -7, ridge);
    for(const [i,y] of [[3,-7],[5,-6],[8,-5]]){pixel(facing*(2-i),y,'#ad8d55');pixel(facing*(1-i),y+1,'#ad8d55');}
    return true;
  }

  const halfWidths = [2, 4, 5, 6, 6, 6];
  for (let row = 0; row < halfWidths.length; row++) {
    const y = -10 + row, half = halfWidths[row];
    for (let x = -half; x <= half; x++) {
      const edge = Math.abs(x) === half;
      pixel(x, y, edge ? ink : row === 0 ? light :
        x < -half + 2 ? light : x > half - 2 ? shade : body);
    }
  }
  for (let x = -6; x <= 6; x++) pixel(x, -4, lip);
  // The center line faces the viewer front and back, and angles in the turns.
  const turn = d === 1 || d === 3 ? -1 : d === 5 || d === 7 ? 1 : 0;
  for (let row = 0; row < 5; row++) {
    const x = turn ? Math.round(turn * row / 3) : 0;
    pixel(x, -10 + row, row === 0 ? '#79945c' : ridge);
  }
  for(const side of [-1,1]){pixel(side*3,-8,'#c59d62');pixel(side*4,-7,'#a48b55');pixel(side*5,-6,'#a48b55');}
  if (back) {
    pixel(-4, -3, shade); pixel(-3, -3, shade);
    pixel(3, -3, shade); pixel(4, -3, shade);
  } else {
    pixel(turn, -4, ridge);
    pixel(turn, -3, light);
  }
  return true;
}

export function drawAlanLeafMantle(c,anchor,d,side){
 const s=side==='L'?-1:1,profile=d===2||d===6,back=d>=3&&d<=5,extent=profile?4:6,point=(x,y)=>({x:anchor.x+s*x,y:anchor.y+y}),leaf=(x,y,w,h,base,light)=>{
 const a=point(x,y),tip=point(x+w,y+h),left=point(x+w*.1,y+h*.56),right=point(x+w*.8,y+h*.12);
 pixelPolygon(c,[a,right,tip,left], '#263a24');pixelPolygon(c,[point(x+.3,y+.3),point(x+w*.72,y+h*.21),point(x+w-.6,y+h-.6),point(x+w*.2,y+h*.54)],base);pixelLine(c,a,tip,light,1);
 };
 leaf(-1,-2,extent,2.8,'#3e6637','#86a654');leaf(0,-1,extent-1,5.8,'#4f763a','#9eae58');leaf(-1,0,extent*.55,7,'#385e34','#74994d');
 if(!back&&side==='R'){pixelLine(c,point(-1,-1),point(2,0),'#c4a069',1);pixelPolygon(c,[point(0,1),point(2,0),point(3,3),point(1,4)],'#a9613c');}
}
export function drawAlanTunicDetails(c,p,d){
 const h=p.chest,w=p.pelvis,side=d===2||d===6,back=d>=3&&d<=5,flip=d===2||d===1||d===3?-1:1;
 const dot=(o,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(o.x+x),Math.round(o.y+y),w,h);};
 const at=(o,x,y)=>({x:o.x+x,y:o.y+y});
 for(const [x,fall]of [[-4,2],[-2,4],[0,3],[2,5]]){dot(w,x,1,2,fall,'#614127');dot(w,x,1,1,fall-1,'#b88b4c');dot(w,x,fall-1,1,1,'#d4ad6b');}
 if(!back){const a=at(h,side?flip:3,-1),b=at(w,side?flip:-3,0);pixelLine(c,a,b,'#402b20',3);pixelLine(c,a,b,'#805637',2);const q={x:(a.x+b.x)/2,y:(a.y+b.y)/2};dot(q,-1,-1,3,3,'#c9a46b');dot(q,0,0,1,1,'#563a25');dot(h,-3,2,2,2,'#a86b43');dot(h,-3,2,1,1,'#d5b275');}
 else{pixelLine(c,at(h,-3,0),at(w,3,0),'#67472e',2);}
}
