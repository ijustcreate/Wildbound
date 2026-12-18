import {paintInteriorMaterial} from './interior-materials.mjs';
import {hogwartsLocalPoint} from './hogwarts-coordinates.mjs';
import {ARTHUR_CROWN,ASTRAL_BRIDLE,paintMuseumRelic} from './museum-relic-items.mjs';
import {MUSEUM_EXHIBITS,EYE_JEWEL} from './museum-exhibits.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const gallery={x:936,y:1841,w:248,h:199};
const anchors=MUSEUM_EXHIBITS.map(hogwartsLocalPoint);
const stone=['#352f30','#665854','#74675e','#837568','#c0a687','#514a49'];
const recess=['#1d2931','#2c3a43','#34444b','#3b484d','#64716c','#24333d'];
const plate=['#392b2a','#825b3c','#ad8050','#e4bd79'];
let galleryFloor;

function fill(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
}

function shape(c,points,color){
  pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
}

function mark(c,x,y,hue){
  fill(c,x-1,y-4,3,9,hue);
  fill(c,x-4,y-1,9,3,hue);
  fill(c,x-1,y-1,3,3,'#e0ba79');
}

function arch(c,x,y){
  c.save();
  c.translate(x,y);
  shape(c,[[-34,0],[-33,-29],[-28,-45],[-18,-56],[-9,-60],[9,-60],[19,-55],[28,-46],[33,-29],[34,0]],'#343035');
  shape(c,[[-31,-3],[-30,-30],[-25,-45],[-16,-53],[-7,-57],[8,-57],[17,-52],[25,-45],[30,-30],[31,-3]],'#8e7766');
  shape(c,[[-29,-5],[-28,-28],[-23,-42],[-15,-50],[-6,-54],[7,-54],[15,-50],[23,-42],[28,-28],[29,-5]],'#65574f');
  shape(c,[[-24,0],[-24,-30],[-19,-41],[-13,-47],[-6,-50],[6,-50],[13,-47],[19,-41],[24,-30],[24,0]],'#28333a');
  for(let iy=-47;iy<0;iy++){
    const half=iy<-43?10:iy<-38?15:iy<-30?19:22;
    c.save();
    c.beginPath();
    c.rect(-half,iy,half*2,1);
    c.clip();
    paintInteriorMaterial(c,{x:-24,y:iy,w:48,h:1},'masonry',recess);
    c.restore();
  }
  for(const side of [-1,1]){
    for(const [ax,ay,bx,by] of [[25,-45,19,-41],[17,-53,13,-47],[30,-29,24,-29]]){
      pixelLine(c,{x:side*ax,y:ay},{x:side*bx,y:by},'#423b3a');
    }
    const pier=side<0?-33:25;
    paintInteriorMaterial(c,{x:pier,y:-31,w:8,h:29},'masonry',stone);
    fill(c,pier+1,-31,7,1,'#ae9275');
    fill(c,pier-1,-31,10,3,'#8c735f');
    fill(c,pier-2,-6,12,6,'#716155');
    fill(c,pier-2,-6,12,1,'#aa8d71');
  }
  shape(c,[[-5,-58],[5,-58],[4,-50],[-4,-50]],'#a1876c');
  fill(c,-4,-57,8,1,'#cfaf85');
  c.restore();
}

function lantern(c,x,y){
  c.save();
  c.translate(x,y);
  shape(c,[[-9,-11],[1,-17],[11,-11],[21,12],[17,29],[6,34],[-9,29],[-18,19],[-17,6]],'#d5a35412');
  shape(c,[[-6,-7],[5,-10],[10,-1],[11,11],[17,18],[11,24],[-10,23],[-12,11]],'#e4a85412');
  fill(c,-3,-12,6,16,'#47382f');
  fill(c,-1,-14,2,3,'#b7905d');
  fill(c,-4,-9,8,11,'#62432f');
  fill(c,-3,-8,6,9,'#d49047');
  fill(c,-2,-8,4,7,'#f1bc72');
  fill(c,-1,-7,2,6,'#ffe4a1');
  fill(c,-5,-9,10,1,'#b78450');
  fill(c,-5,1,10,2,'#7b5537');
  fill(c,-2,3,4,2,'#a77645');
  c.restore();
}

function runner(c){
  const border=[[963,1930],[1157,1930],[1168,1935],[1173,1944],[1173,1995],[1167,2007],[1153,2014],
    [1081,2014],[1081,2030],[1039,2030],[1039,2014],[967,2014],[953,2007],[947,1995],[947,1944],[952,1935]];
  c.save();
  c.beginPath();
  border.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();
  c.clip();
  fill(c,945,1929,230,104,'#372a32');
  c.translate(1060,1972);
  c.scale(.98,.94);
  c.translate(-1060,-1972);
  shape(c,border,'#975f45');
  c.translate(1060,1972);
  c.scale(.972,.9);
  c.translate(-1060,-1972);
  shape(c,border,'#613e45');
  for(let y=1937;y<2025;y+=4){
    for(let x=953+(y%8?2:0);x<1167;x+=7){
      fill(c,x,y,3,1,(x+y)%3?'#795055':'#4f343f');
    }
  }
  shape(c,[[979,1950],[1141,1950],[1151,1956],[1153,1964],[1153,1983],[1146,1993],[973,1993],
    [966,1985],[966,1960],[971,1953]],'#9a674d');
  shape(c,[[979,1952],[1141,1952],[1149,1958],[1151,1966],[1151,1982],[1145,1991],[974,1991],
    [968,1985],[968,1961],[973,1955]],'#393439');
  c.save();
  c.beginPath();
  [[979,1953],[1140,1953],[1149,1960],[1150,1981],[1144,1990],[975,1990],[969,1984],[969,1962],[974,1955]]
    .forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();
  c.clip();
  paintInteriorMaterial(c,{x:967,y:1952,w:186,h:42},'cement',stone);
  c.restore();
  for(const [x,y] of [[958,1971],[1161,1971],[983,1940],[1137,1940],[983,2003],[1137,2003],[1060,2021]])mark(c,x,y,'#a77653');
  c.restore();
}

export function drawMuseumGalleryFloor(c){
  if(!galleryFloor){
    galleryFloor=document.createElement('canvas');
    galleryFloor.width=gallery.w;
    galleryFloor.height=gallery.h;
    const layer=galleryFloor.getContext('2d');
    layer.imageSmoothingEnabled=false;
    layer.translate(-gallery.x,-gallery.y);
    runner(layer);
    for(const {x} of anchors.slice(0,3))arch(layer,x,1903);
    for(const x of [953,1024,1096,1167])lantern(layer,x,1876);
  }
  c.drawImage(galleryFloor,gallery.x,gallery.y);
}

function pedestal(c){
  shape(c,[[-23,-4],[-20,-9],[20,-9],[24,-3],[22,6],[-22,6]],'#20242b82');
  fill(c,-17,-17,34,19,'#3b2d2c');
  paintInteriorMaterial(c,{x:-15,y:-16,w:30,h:16},'panel',['#422f28','#553c31','#684939','#775744','#ad8059','#73513c']);
  fill(c,-13,-15,26,8,'#3b3437');
  fill(c,-12,-14,24,6,'#544449');
  fill(c,-9,-13,18,4,'#433b40');
  fill(c,-19,-19,38,4,plate[0]);
  fill(c,-19,-20,38,2,plate[2]);
  fill(c,-17,-20,34,1,plate[3]);
  fill(c,-17,-3,34,4,plate[1]);
  fill(c,-15,-2,30,1,plate[2]);
  fill(c,-18,1,36,2,plate[0]);
  fill(c,-5,-13,10,5,'#9d744d');
  fill(c,-4,-12,8,3,'#cda76e');
  fill(c,-2,-11,4,1,'#6c5040');
}

function mount(c,type){
  if(type===ARTHUR_CROWN){
    shape(c,[[-20,-22],[-15,-27],[15,-27],[20,-22],[16,-19],[-16,-19]],'#272a43');
    shape(c,[[-18,-22],[-14,-26],[13,-26],[17,-22],[13,-20],[-13,-20]],'#474968');
    fill(c,-11,-25,6,1,'#656484');
    fill(c,5,-24,7,1,'#595a78');
    fill(c,-15,-20,30,1,'#a88456');
    fill(c,-18,-20,2,3,'#d2a761');
    fill(c,16,-20,2,3,'#d2a761');
  }else if(type===ASTRAL_BRIDLE){
    shape(c,[[-10,-23],[-6,-25],[6,-25],[10,-23],[10,-20],[-10,-20]],'#805b46');
    fill(c,-6,-24,12,1,'#c99d65');
    fill(c,6,-42,3,19,'#815a46');
    fill(c,6,-42,1,18,'#bd8a58');
    fill(c,-3,-43,12,2,'#a77751');
    fill(c,-4,-43,4,1,'#d2a467');
  }else{
    shape(c,[[-19,-22],[-16,-27],[16,-27],[19,-22],[16,-19],[-17,-19]],'#6f6153');
    shape(c,[[-16,-23],[-13,-26],[15,-26],[17,-22],[-14,-21]],'#a28d70');
    fill(c,-14,-22,29,1,'#c7b397');
    fill(c,-16,-20,32,1,'#403834');
  }
}

export function drawMuseumExhibit(c,exhibit){
  const {x,y}=hogwartsLocalPoint(exhibit);
  c.save();
  c.translate(x,y);
  pedestal(c);
  mount(c,exhibit.type);
  if(!exhibit.holder){
    c.save();
    c.translate(-15,exhibit.type===ASTRAL_BRIDLE?-47:-48);
    c.scale(1.25,1.25);
    if(exhibit.type===EYE_JEWEL){
      const colors={k:'#331e49',v:'#7841a3',l:'#c481ff',w:'#fff7dd',g:'#f6bc53',t:'#45e3be'};
      c.translate(1,1);c.scale(2,2);
      ['...kkkkk...','..klwwlvk..','.klwlllvvk.','kllgggggvvk','kvgwtktwgvk','kvgwtktwgvk','kvvgggggvvk','.kvvllvvkk.','..kvvlvvk..','...kkvkk...','.....k.....'].forEach((row,y)=>{
        [...row].forEach((key,x)=>{if(colors[key])fill(c,x,y,1,1,colors[key]);});
      });
    }else paintMuseumRelic(c,exhibit.type);
    c.restore();
  }
  if(exhibit.labeled){
    fill(c,-28,7,56,10,'#3d302b');
    fill(c,-27,8,54,8,'#d6c2a5');
    c.fillStyle='#3f302c';
    c.textAlign='center';
    c.font='5px sans-serif';
    c.fillText('temporarily removed',0,14);
  }
  c.restore();
}

export { arch as drawMuseumArch, lantern as drawGalleryLantern };
