import {drawWildRainbow,drawRainbowOptics,drawMoistLightScatter} from './rainbow-atmosphere.mjs';
import {beats,beatTime} from './pixel-beats.mjs';
import {drawWorldRain} from './rain-contacts.mjs';
import {wildHash,wildLandsGround} from './wild-lands-world.mjs';
import {easeWildWeather,wildCloudCover,wildWeatherAt} from './wild-weather.mjs';

const views=new WeakMap();
const clear={rain:0,snow:0};

function weatherViewer(g,renderer,camera){
 const owners=renderer.cameraOwnerIds;
 let nearest=null,best=Infinity;
 for(const p of g.players){
  if(p.hp<=0||p.spectator||p.disconnected||p.lobbyDisconnected||
   owners?.length&&!owners.includes(p.id))continue;
  const distance=(p.x-camera.x)**2+(p.y-camera.y)**2;
  if(distance<best){best=distance;nearest=p;}
 }
 return nearest;
}

function snow(c,camera,w,h,t,strength){
 const cell=49,left=camera.x*.53-w/2,top=camera.y*.53-h/2;
 const cx=Math.floor(left/cell),cy=Math.floor(top/cell);
 const columns=Math.ceil(w/cell)+2,rows=Math.ceil(h/cell)+2;
 c.fillStyle='#edf7f7';
 for(let j=-1;j<rows;j++)for(let i=-1;i<columns;i++){
  const col=cx+i,row=cy+j,seed=wildHash(col+510,row);
  if(seed>strength)continue;
  const rand=wildHash(col,row+677),phase=(t*(.19+rand*.23)+seed*47)%1;
  const drift=Math.sin(phase*6.28+rand*12)*8+phase*14;
  const x=Math.round(col*cell-left+rand*cell+drift),y=Math.round(row*cell-top+phase*68-20);
  const size=rand>.86?3:rand>.43?2:1;
  c.globalAlpha=Math.min(1,phase*8,(1-phase)*8)*(.36+rand*.46)*strength;
  c.fillRect(x,y,size,size);
  if(size===3){c.fillRect(x-1,y+1,5,1);c.fillRect(x+1,y-1,1,5);}
 }
}

const cloudRows = [
 [-3,-2,2],[-5,-4,5],[-6,-4,6],[-7,-2,6],[-7,-3,7],[-6,-2,7],[-6,-1,5],[-4,0,4],[-3,0,2],
];
const cloudWetByDesign = new WeakMap();

export function drawWildCloudShadows(c,g,bounds,waterAt){
 const d=g.trainTest?.design;
 if(!d?.wildLands||d.activeRoom||g.trainTest.wildLandsOverview)return;
 const cell=525, time=beatTime(g.sky?.elapsed||0,beats.cloud);
 const firstX=Math.floor((bounds.left-220)/cell),lastX=Math.floor((bounds.right+220)/cell);
 const firstY=Math.floor((bounds.top-170)/cell),lastY=Math.floor((bounds.bottom+170)/cell);
 if(!cloudWetByDesign.has(d))cloudWetByDesign.set(d,new Map());
 const wet=cloudWetByDesign.get(d);
 c.save();
 for(let gy=firstY;gy<=lastY;gy++)for(let gx=firstX;gx<=lastX;gx++){
  const seed=wildHash(gx+15,gy-13),x=gx*cell+seed*230,y=gy*cell+wildHash(gx+24,gy)*275;
  const density=wildCloudCover(g,wildLandsGround(d,x,y));
  if(density<.03||seed>.52+density*.28)continue;
  const size=19+Math.round(seed*9),drift=Math.round(Math.sin(gx*.3+gy+time*.025)*18);
  const shadow=[Math.round(x+drift),Math.round(y)], shade=Math.round(density*100)/100;
  const bands=[];
  for(let row=0;row<cloudRows.length;row++){
   const [left,split,right]=cloudRows[row];
   const py=Math.round(shadow[1]+(row-4)*size*.52),bottom=Math.round(shadow[1]+(row-3)*size*.52);
   for(let col=left;col<right;col++){
    const px=shadow[0]+col*size;
    if(px+size<bounds.left||px>bounds.right||bottom<bounds.top||py>bounds.bottom)continue;
    const tx=Math.floor((px+size*.5)/16),ty=Math.floor((py+size*.25)/16),key=tx+':'+ty;
    let reflected=wet.get(key);
    if(reflected===undefined){
     if(wet.size>=1536)wet.delete(wet.keys().next().value);
     reflected=waterAt(tx*16+8,ty*16+8);wet.set(key,reflected);
    }
    const band=Number(reflected)*2+Number(col>=split);
    (bands[band]??=new Path2D()).rect(px,py,size,bottom-py);
   }
  }
  // Fill shared edges once so adjacent pixel spans cannot darken each other.
  bands.forEach((path,band)=>{
   c.globalAlpha=(band>=2?.095:.19)*shade*(band%2?1:.75);
   c.fillStyle=band>=2?'#b0b4c9':'#29393c';c.fill(path);
  });
 }
 c.restore();
}

function lightning(c,g,viewer,w,h,strength){
 if(!viewer||strength<.61)return;
 const time=g.sky?.elapsed||0,cycle=Math.floor(time/17),phase=time%17;
 const seed=wildHash((g.seed||0)+cycle,Math.floor(viewer.x/850)+Math.floor(viewer.y/850)*17);
 if(seed<.74||phase>1.1)return;
 const fade=Math.max(0,1-phase/.56)+Math.max(0,1-Math.abs(phase-.65)/.22)*.33;
 c.save();
 c.globalAlpha=.08*fade;
 c.fillStyle='#d7e2f2';c.fillRect(0,0,w,h);
 c.globalAlpha=.35*fade;
 c.strokeStyle='#ced8eb';c.lineWidth=1.4;c.beginPath();
 const x=Math.round(w*(.14+seed*.64));
 c.moveTo(x,-2);c.lineTo(x-8,15);c.lineTo(x+4,25);c.lineTo(x-5,40);c.lineTo(x+3,48);c.stroke();
 c.restore();
}

export function prepareWildWeather(g,renderer,camera,dt){
 const viewer=weatherViewer(g,renderer,camera),prior=views.get(renderer),target=wildWeatherAt(g,viewer);
 const value=easeWildWeather(prior?.game===g?prior:clear,target,dt);
 views.set(renderer,{game:g,...value});return {viewer,value};
}
export function drawWildGroundRain(c,g,camera,w,h,frame){
 if(frame?.viewer){drawWildRainbow(c,g,camera,w,h,frame.viewer);drawMoistLightScatter(c,g,camera,w,h,frame.viewer,frame.value.rain);}
 if(frame?.value.rain>=.015)drawWorldRain(c,g,camera,w,h,frame.value.rain,{layer:'ground'});
}
export function drawWildWeather(c,g,renderer,camera,w,h,dt,prepared){
 const {viewer,value}=prepared||prepareWildWeather(g,renderer,camera,dt);
 if(viewer)drawRainbowOptics(c,g,camera,w,h,viewer);
 if(value.rain<.015&&value.snow<.015)return;
 c.save();
 if(value.rain>=.015){
  c.globalAlpha=value.rain*.14;
  c.fillStyle='#2e4d60';c.fillRect(0,0,w,h);
  c.save();
  c.translate(w/2,h/2);c.scale(camera.zoom,camera.zoom);c.translate(-camera.x,-camera.y);
  drawWorldRain(c,g,camera,w,h,value.rain,{layer:prepared?'air':'all'});
  c.restore();
  lightning(c,g,viewer,w,h,value.rain);
 }
 if(value.snow>=.015)snow(c,camera,w,h,g.time||0,value.snow);
 c.restore();
}
