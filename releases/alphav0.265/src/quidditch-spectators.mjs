import {facingIndex} from './player-motion.mjs';
import {QUIDDITCH_TEAMS} from './quidditch-layout.mjs';

const LOOKS=[
 ['#a97152','#3e2f2b','#7a5748'],['#d4a078','#4d362f','#59665b'],
 ['#916047','#292725','#6c576d'],['#e0b38b','#c09357','#56586c'],
 ['#b18468','#8d432d','#806443'],['#754b37','#292b2b','#587069'],
];
const WATCH_INTERVAL=.42;
const CHEER_EVENTS=new Set(['goal','throw','quaffle-caught','stagger','snitch-caught','finish']);
const sprites=new Map();

export class PitchCrowd{
 constructor(){this.groups=new Map();this.stands=new Map();}
 begin(match,riders){
  if(this.match!==match){this.groups.clear();this.stands.clear();this.match=match;}
  this.pickRiders=riders;this.riders=null;
  this.stats={stands:0,groupsSampled:0,comparisons:0,spectators:0,cheering:0};
 }
 watch(stand,side,time){
  if(!this.riders){
   this.riders=this.pickRiders();this.visibleIds=new Set(this.riders.map(rider=>rider.id));
  }
  const key=stand.team+':'+stand.index+':'+side,prev=this.groups.get(key);
  const tick=Math.floor((time+stand.index*.071+side*.113+(stand.team==='gold'?0:.17))/WATCH_INTERVAL);
  if(prev?.tick===tick&&(prev.player==null?!this.riders.length:this.visibleIds.has(prev.player)))return prev.direction;
  const x=stand.x+(side?1:-1)*stand.width*.22,y=stand.y-29;
  let direction=stand.south?4:0,player=null,best=Infinity;
  this.stats.groupsSampled++;
  for(const rider of this.riders){
   this.stats.comparisons++;
   const dx=rider.x-x,dy=rider.y-(rider.jumpHeight||0)-y,distance=dx*dx+dy*dy;
   if(distance<best){best=distance;direction=facingIndex(dx,dy);player=rider.id;}
  }
  this.groups.set(key,{tick,direction,player});
  return direction;
 }
 reaction(stand){
  const match=this.match;if(!match)return null;
  const key=stand.team+':'+stand.index,serial=match.nextEvent??0;
  let state=this.stands.get(key);
  if(!state||state.serial!==serial){
   let event=null;
   const range=520+stand.width/2;
   for(let i=match.events.length-1;i>=Math.max(0,match.events.length-6);i--){
    const item=match.events[i];
    if(match.time-item.at>1.65)break;
    if(CHEER_EVENTS.has(item.type)&&(item.x-stand.x)**2+(item.y-stand.y)**2<range*range){event=item;break;}
   }
   state={serial,event};this.stands.set(key,state);
  }
  return state.event&&match.time-state.event.at<1.5?state.event:null;
 }
}

const block=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function paintSpectator(c,d,look,team,cheer){
 const [skin,hair,jacket]=LOOKS[look%6],scarf=QUIDDITCH_TEAMS[team].color;
 const side=d===2||d===6,back=d>=3&&d<=5,turn=d>=1&&d<=3?-1:d>=5&&d<=7?1:0;
 const [house,trim]=[['#b04138','#ffc760'],['#386956','#c3dbce'],['#345787','#c59a65'],['#daa643','#423437']][Math.floor(look/6)];
 const ink='#29232c',wide=side?4:6,h=look%4;
 const r=(x,y,w,h,color)=>block(c,x,y,w,h,color);
 // Seated boots and a folded robe, with a separate sleeve silhouette.
 for(const sign of [-1,1]){
  const x=sign*4-2;
  r(x,-8,4,7,ink);r(x+1,-7,2,4,'#554751');r(x+turn,-2,5,2,'#211e28');
 }
 r(-wide,-17,wide*2,11,ink);r(1-wide,-16,wide*2-3,9,'#40384a');
 r(1-wide,-15,2,7,'#64576a');r(-2,-15,4,7,jacket);
 if(!back){r(turn-2,-16,4,3,'#e6d5ad');r(turn,-14,1,5,trim);}
 for(const sign of [-1,1]){
  const x=sign*wide-1,up=cheer&&(sign===1||h===0);
  r(x,up?-21:-15,3,7,ink);r(x,up?-20:-14,2,5,'#524754');
  r(x,up?-21:-10,3,1,house);r(x,up?-23:-9,2,2,skin);
 }
 r(-5,-18,10,3,house);r(-4,-17,2,2,trim);r(2,-17,2,2,trim);
 r(2,-15,3,6,house);r(2,-12,3,2,trim);r(2,-9,3,1,scarf);
 const head=(x,y,w,h,color)=>r(turn+x,y,w,h,color);
 head(-5,-25,10,6,ink);head(-4,-26,8,9,hair);
 if(!back){
  head(-3+turn,-23,7,5,skin);head(-2+turn,-18,5,1,skin);
  head(-3+turn,-23,7,1,'#6b362e55');
  head(side?turn*2:turn-1,-21,1,2,ink);if(!side)head(turn+2,-21,1,2,ink);
  head(-3,-21,1,2,'#ffdfa644');head(3,-19,1,1,'#af554866');
  head(1+turn,-18,2,1,'#8c5044');
 }
 head(-4,-25,8,2,hair);head(-4,-24,2,4,hair);head(-2,-24,3,2,hair);
 head(-3,-26,4,1,'#ffffff36');
 if(look%5===0){
  head(-6,-24,13,1,ink);head(-4,-26,9,2,'#3d3548');head(-3,-28,6,2,'#54485d');
  head(-2,-30,4,2,ink);head(-4,-31,4,2,ink);head(-4,-25,8,1,trim);
 }else if(h===1){head(-5,-24,2,9,hair);head(4,-24,2,9,hair);}
 if(h===2){head(-5,-25,10,2,house);head(-4,-27,8,2,trim);head(-1,-28,3,1,house);}
 if(h===3){head(-4,-27,5,2,hair);head(2,-26,3,3,hair);head(-5,-25,3,3,hair);}
}

export function drawPitchSpectator(c,x,y,d,look,team,cheer){
 const key=[d,look,team,Number(cheer)].join('/');
 let image=sprites.get(key);
 if(!image){
  image=typeof OffscreenCanvas==='function'?new OffscreenCanvas(24,35):typeof document!=='undefined'?document.createElement('canvas'):null;
  if(image){
   image.width=24;image.height=35;
   const pen=image.getContext('2d');pen.translate(12,32);
   paintSpectator(pen,d,look,team,cheer);sprites.set(key,image);
  }
 }
 const px=Math.round(x),py=Math.round(y);
 if(image)c.drawImage(image,px-12,py-32);
 else{c.save();c.translate(px,py);paintSpectator(c,d,look,team,cheer);c.restore();}
}
