import {noise} from './wildbound-chess-endless.mjs';
import {kingRimPoint} from './wildbound-chess-beacons.mjs';
import {CHESS_TILE_WIDTH,CHESS_TILE_HEIGHT} from './wildbound-chess-view.mjs';
import {drawMeadowPatch} from './meadow-art.mjs';
import {paintPineTier} from './forest-pine-art.mjs';
import {ellipse} from './player-motion.mjs';
const tiles=new Map();
function sprite(w,h,paint){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  paint(canvas.getContext('2d'));
  return canvas;
}
export function grass(x,y,seed){
  const tone=(x+y)&1,variant=noise(seed,x,y)%12,key=variant*2+tone;
  if(!tiles.has(key)){
    const patch=sprite(80,56,c=>drawMeadowPatch(c,0,0,80,56,variant+17));
    tiles.set(key,sprite(20,14,c=>{
      c.drawImage(patch,0,0,20,14);
      c.fillStyle=tone?'#19463080':'#e3ee888c';
      c.fillRect(0,0,20,14);
    }));
  }
  return tiles.get(key);
}
const pines=['#162d27','#1c3e30','#1d4b33','#245d3c','#377747','#57944a','#86b557','#c4d868'];
export function obstacle(kind,v){
  const id=kind+v;
  const tree=kind==='tree';
  if(!tiles.has(id))tiles.set(id,sprite(tree?76:40,tree?82:42,c=>{
    if(tree){
      c.fillStyle='#302720';c.fillRect(33,42,10,36);c.fillRect(30,75,16,3);
      c.fillStyle='#965533';c.fillRect(34,49,6,27);c.fillRect(32,75,4,2);
      c.fillStyle='#df9752';c.fillRect(35,56,2,16);
      for(let j=0;j<5;j++)paintPineTier(c,38,54-j*10,30-j*5,11,pines,v+j,{top:j===4});
    }else{
      const shades=['#263835','#48575a','#78817e','#a6a99a','#ded9b0'];
      const poly=(i,coords)=>{
        c.fillStyle=shades[i];c.beginPath();
        for(const [x,y] of coords)c.lineTo(x,y);
        c.fill();
      };
      poly(0,[[4,34],[7,24],[15,17],[24,16],[33,23],[35,34],[27,39],[10,38]]);
      poly(1,[[6,33],[12,23],[24,18],[31,24],[33,33],[25,37],[11,36]]);
      poly(2,[[6,32],[8,25],[16,18],[24,18],[19,33],[11,36]]);
      poly(3,[[8,25],[16,18],[24,18],[28,23],[17,28]]);
      poly(4,[[9,25],[16,18],[23,18],[15,21]]);
      ellipse(c,29,35,5,3,shades[2]);ellipse(c,28,33,3,1,shades[4]);
      c.fillStyle='#83ad4d';c.fillRect(12+v,23,5,2);c.fillRect(11+v,25,3,3);
    }
  }));
  return tiles.get(id);
}

export function tabletop(cx,cy,rxTable,ryTable,shallow=false){
  const wood=sprite(cx*2,cy*2,c=>{
    function disc(dx,dy,drop,paint){
      if(shallow)drop=Math.round(drop*.5);
      const rx=rxTable+dx,ry=ryTable+dy;
      for(let y=-ry;y<=ry;y++){
        const span=Math.round(rx*Math.sqrt(1-(y/ry)**2));
        c.fillStyle=paint;c.fillRect(cx-span,cy+y+drop,span*2,1);
      }
    }
    disc(17,10,15,'#30221e');
    disc(16,9,13,'#614032');
    disc(16,9,10,'#8c593b');
    disc(16,9,8,'#50362b');
    disc(16,9,6,'#9f6743');
    disc(17,10,1,'#402d24');
    disc(15,8,0,'#b3794d');
    disc(13,7,0,'#ebc68a');
    disc(11,6,0,'#c69867');
    disc(4,3,0,'#754732');
    disc(2,1,0,'#3e3523');
  });
  // Reuse the turned wood and repaint the joints and compass only when
  // the angle changes. The different stones identify all eight bearings.
  const stones=[
    ['#226251','#73cbaa'],['#984922','#ffa753'],['#214585','#63cfff'],['#693779','#ca8ded'],
    ['#41602d','#bbd961'],['#98662b','#ffdf64'],['#902c37','#ff6870'],['#29667b','#93e9e0']
  ];
  const frame=document.createElement('canvas');
  frame.width=wood.width;frame.height=wood.height;
  const c=frame.getContext('2d');
  let previous;
  return (angle=0)=>{
    if(angle===previous)return frame;
    c.clearRect(0,0,frame.width,frame.height);
    c.drawImage(wood,0,0);
    for(let i=0;i<32;i++){
      // A ray twelve squares long always crosses the lip. Use the same
      // foreshortening, taper and intersection as the offscreen crowns.
      const t=i*Math.PI/16+angle;
      const rim=kingRimPoint(12*CHESS_TILE_WIDTH*Math.cos(t),12*CHESS_TILE_HEIGHT*Math.sin(t));
      const u=rim.x/287,v=rim.y/164;
      const x=Math.round(cx+(rxTable+9)*u),y=Math.round(cy+(ryTable+5)*v);
      if(v>.01){
        const lip=Math.round(cy+(ryTable+9)*v)+(shallow?4:9);
        const edge=Math.round(cx+(rxTable+16)*u);
        c.fillStyle='#4b3026';c.fillRect(edge-1,lip-5,2,10);
        c.fillStyle='#cd945e';c.fillRect(edge+1,lip-4,1,7);
      }
      if(i%4===0){
        const [dark,light]=stones[i/4];
        for(const [r,paint] of [[6,'#553123'],[5,'#ecc180'],[4,dark],[3,light]]){
          c.fillStyle=paint;
          for(let j=-r;j<=r;j++){
            const half=r-Math.abs(j);
            c.fillRect(x-half,y+j,2*half+1,1);
          }
        }
        c.fillStyle='#fff4bd';c.fillRect(x-1,y-2,2,2);
        continue;
      }
      c.fillStyle='#6a4430';c.fillRect(x-2,y-1,5,4);
      c.fillStyle='#f4cf8e';c.fillRect(x-1,y-1,3,3);
      c.fillStyle='#fff2bc';c.fillRect(x-1,y-1,2,1);
    }
    previous=angle;
    return frame;
  };
}
