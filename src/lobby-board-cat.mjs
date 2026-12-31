import {LOBBY_BOARD} from './lobby-board.mjs';
import {drawHoneyCat,drawCatTreatHearts,honeyCatMotion} from './honey-cat.mjs';
import {take} from './items.mjs';
import {poseAt} from './player-motion.mjs';
import {knownClassicAreas,characterWildsUnlocked} from './classic-discovery.mjs';
import {clearFrodoGaze,frodoSeatedHead,tickFrodoGaze} from './frodo-gaze.mjs';

// Frodo sleeps beneath the board, then trots to a safe west-side spot.
// Guide reach is strictly disjoint from the board radius of 100.
const home={x:LOBBY_BOARD.x+14,y:LOBBY_BOARD.y+43};
export const FRODO=Object.freeze({id:'board-cat',name:'Frodo',x:629,y:390,reach:27});
export const FRODO_HOME=Object.freeze(home);
export const FRODO_WAKE=.7,FRODO_LEAVE=8;
const center={x:LOBBY_BOARD.x+LOBBY_BOARD.w/2,y:LOBBY_BOARD.y+LOBBY_BOARD.h/2};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const frodoVisiting=s=>['visiting','visit-wait','visit-return'].includes(s?.stage);
export function newFrodo(){return {stage:'hidden',x:home.x,y:home.y,faceX:-1,faceY:0,wake:0,away:0,idleVisit:0,phase:0,moving:false,emote:'',emoteTime:0,hearts:0,elapsed:0,players:new Map()};}
export const frodoVisible=s=>!!s&&s.stage!=='hidden'&&s.stage!=='waiting';
export const frodoInteraction=s=>s?.stage==='active'&&dist(s,FRODO)<4?{...FRODO,x:s.x,y:s.y}:null;
export function frodoCanSpeak(s,member,station){const guide=frodoInteraction(s);return !!guide&&!!member?.spawned&&station?.id!=='board'&&dist(guide,member)<guide.reach;}
export function frodoEmote(s,emote='!'){s.emote=emote;s.emoteTime=1.6;}
function move(s,to,dt,speed){
 const gap=dist(s,to);
 if(gap<.05){s.x=to.x;s.y=to.y;s.moving=false;return true;}
 const dx=(to.x-s.x)/gap,dy=(to.y-s.y)/gap,step=Math.min(gap,dt*speed);
 s.x+=dx*step;s.y+=dy*step;s.faceX=dx;s.faceY=dy;s.phase+=step*.06;s.moving=step>0;if(s.moving)clearFrodoGaze(s);
 return step>=gap;
}
// Small bounded path search only when beginning an affection walk or visit;
// a ray is accepted only if every interpolated footprint is free.
function direct(a,b,blocked){
 const n=Math.max(1,Math.ceil(dist(a,b)/5));
 for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,6))return false;
 return true;
}
export function frodoRoute(a,b,blocked){
 if(direct(a,b,blocked))return [b];
 const cell=16,point=(i,j)=>({x:i*cell,y:j*cell});
 const [sx,sy]=[Math.round(a.x/cell),Math.round(a.y/cell)],key=(x,y)=>x+','+y,queue=[],seen=new Map();
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
  const x=sx+dx,y=sy+dy,p=point(x,y);if(!blocked(p.x,p.y,6)&&direct(a,p,blocked)){const k=key(x,y);seen.set(k,null);queue.push({x,y,k});}
 }
 for(let i=0;i<queue.length&&i<1600;i++){
  const at=queue[i],p=point(at.x,at.y);
  if(dist(p,b)<cell*2.6&&direct(p,b,blocked)){
   const path=[b];let k=at.k;while(k){const [x,y]=k.split(',').map(Number);path.unshift(point(x,y));k=seen.get(k);}
   return path;
  }
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=at.x+dx,y=at.y+dy,k=key(x,y),q=point(x,y);
   if(x<2||x>63||y<5||y>38||seen.has(k)||blocked(q.x,q.y,6)||!direct(p,q,blocked))continue;
   seen.set(k,at.k);queue.push({x,y,k});
  }
 }
 return null;
}
function follow(s,dt,speed=93){
 if(!s.path?.length)return true;
 if(move(s,s.path[0],dt,speed))s.path.shift();
 return !s.path.length;
}
function startPath(s,target,blocked){s.path=frodoRoute(s,target,blocked);return !!s.path;}
function toStand(s,blocked){
 s.stage='back-to-stand';s.affection=null;s.rub=0;
 if(!startPath(s,FRODO,blocked))s.moving=false;
}
export function tickFrodo(s,dt,party,{visitorTarget={x:365,y:151},visitingAllowed=false,guest=false,watchTV=false,blocked=()=>false,onPurr=()=>{}}={}){
 if(!(dt>0))return s;
 if(!['active','following','visit-wait'].includes(s.stage)||s.moving)clearFrodoGaze(s);
 s.elapsed+=dt;s.hearts=Math.max(0,s.hearts-dt);s.emoteTime=Math.max(0,s.emoteTime-dt);
 const talking=party.find(p=>p.panel==='board-cat'),nearby=party.filter(p=>dist(p,center)<=165||dist(p,FRODO)<=75),present=!!talking||nearby.length>0||guest||watchTV;
 const busy=party.some(p=>p.panel||p.ui||p.ready);
 const ids=new Set(party.map(p=>p.id));
 for(const id of s.players.keys())if(!ids.has(id))s.players.delete(id);
 for(const p of party){
  const old=s.players.get(p.id)||{x:p.x,y:p.y,idle:0,cooldown:0};
  old.cooldown=Math.max(0,old.cooldown-dt);
  old.idle=!busy&&!p.moving&&dist(p,old)<.75?old.idle+dt:0;
  old.x=p.x;old.y=p.y;s.players.set(p.id,old);
 }
 const pet=s.followOwner==null&&!busy&&!guest&&!frodoVisiting(s)&&party.find(p=>{const t=s.players.get(p.id);return t.idle>=4.5&&!t.cooldown&&!p.panel&&!p.ui&&!p.ready&&dist(p,FRODO)>35;});
 s.idleVisit=s.followOwner==null&&visitingAllowed&&!present&&!busy?s.idleVisit+dt:0;
 if(!frodoVisible(s)){
  s.wake=present||pet?s.wake+dt:0;s.stage=present||pet?'waiting':'hidden';s.moving=false;
  if(s.wake+1e-8>=FRODO_WAKE||s.idleVisit>=62){s.stage='emerging';s.x=home.x;s.y=home.y;s.wake=0;s.away=0;}
  return s;
 }
 if(s.stage==='emerging'){
  if(move(s,FRODO,dt,96)){s.stage='active';s.moving=false;if(present&&!watchTV)frodoEmote(s,guest?'Hello, Ashwick!':'Hello!');}
  return s;
 }
 if(s.stage==='returning'){
  if(present||pet||s.idleVisit>=62){s.stage='emerging';return s;}
  if(move(s,home,dt,100)){s.stage='hidden';s.moving=false;s.wake=0;s.away=0;}
  return s;
 }
 if(s.stage==='visiting'||s.stage==='visit-wait'){
  if(!visitingAllowed||busy||nearby.length){
   s.stage='visit-return';startPath(s,FRODO,blocked);return s;
  }
  if(s.stage==='visiting'&&follow(s,dt)){s.stage='visit-wait';s.wait=3;s.hearts=3;frodoEmote(s,'Hello, Ashwick!');}
  if(s.stage==='visit-wait'){s.moving=false;s.wait-=dt;const friend={id:'ashwick',x:visitorTarget.x-30,y:visitorTarget.y};tickFrodoGaze(s,dt,[friend],friend);if(s.wait<=0){s.stage='visit-return';startPath(s,FRODO,blocked);}}
  return s;
 }
 if(s.stage==='visit-return'||s.stage==='back-to-stand'){
  if(!s.path&& !startPath(s,FRODO,blocked))return s;
  if(follow(s,dt)){s.stage='active';s.idleVisit=0;s.moving=false;}
  return s;
 }
 if(s.stage==='approach'||s.stage==='rub'){
  const target=party.find(p=>p.id===s.affection?.id),t=target&&s.players.get(target.id);
  if(busy||!target||target.moving||dist(target,s.affection)>7||t?.idle<1){
   if(t)t.cooldown=Math.max(8,t.cooldown);toStand(s,blocked);return s;
  }
  if(s.stage==='approach'){
   if(follow(s,dt,88)){s.stage='rub';s.rub=1.8;s.hearts=3.2;t.cooldown=32;onPurr(s);}
  }else{
   s.rub-=dt;
   const x=target.x+s.affection.side*(14-4*Math.sin((1.8-s.rub)*5)),y=target.y+4*Math.sin((1.8-s.rub)*3);
   if(!blocked(x,y,6))move(s,{x,y},dt,36);
   if(s.rub<=0)toStand(s,blocked);
  }
  return s;
 }
  if(s.stage==='following'){
  const target=party.find(p=>p.id===s.followOwner);
  if(!target||s.elapsed>=s.followUntil){s.followOwner=null;toStand(s,blocked);return s;}
  if(target.panel||target.ui||target.ready||busy){s.moving=false;tickFrodoGaze(s,dt,[target],target);return s;}
  const gap=dist(s,target);
  if(gap>22){
   const u=Math.max(1,gap),spot={x:target.x+(s.x-target.x)*18/u,y:target.y+(s.y-target.y)*18/u};
   if(!blocked(spot.x,spot.y,6)&&direct(s,spot,blocked))move(s,spot,dt,115);
   else if(!s.followPlanAt||s.elapsed>=s.followPlanAt){s.followPlanAt=s.elapsed+.5;startPath(s,spot,blocked);}
   else if(s.path?.length)follow(s,dt,105);
  }else {s.moving=false;tickFrodoGaze(s,dt,[target],target);}
  return s;
 }
 if(s.stage==='active'){
  if(s.followOwner!=null&&!talking){s.stage='following';s.path=null;return s;}
  if(s.followOwner!=null&&s.elapsed>=s.followUntil)s.followOwner=null;
  if(guest)s.hearts=Math.max(s.hearts,.7);
  if(talking){s.moving=false;tickFrodoGaze(s,dt,nearby,talking);return s;}
  if(s.idleVisit>=62&&visitingAllowed&&startPath(s,visitorTarget,blocked)){
   s.stage='visiting';s.idleVisit=0;return s;
  }
  if(pet){
   const spots=[-1,1].map(side=>({x:pet.x+side*14,y:pet.y+2,side})).sort((a,b)=>dist(a,s)-dist(b,s));
   for(const spot of spots)if(!blocked(spot.x,spot.y,6)&&startPath(s,spot,blocked)){
    s.affection={id:pet.id,x:pet.x,y:pet.y,side:spot.side};s.stage='approach';return s;
   }
   s.players.get(pet.id).cooldown=8;
  }
  s.away=present?0:s.away+dt;
  if(s.away>=FRODO_LEAVE){s.stage='returning';s.moving=true;s.emoteTime=0;}
  else {s.moving=false;const guestTarget=guest&&!nearby.length?{id:'ashwick',x:664,y:390}:null;tickFrodoGaze(s,dt,nearby,guestTarget);}
 }
 return s;
}
const guideChoices=Object.freeze([
 {label:'How do I play?',action:'start'},
 {label:'What happens in Wildbound?',action:'wildbound'},
 {label:'What else can I play?',action:'modes'},
 {label:'Who is your little friend?',action:'ashwick'},
]);
export const hasFrodoTreat=p=>(p?.inventory||[]).some(i=>i?.type==='meat'&&i.qty>0);
export function offerFrodoTreat(s,p,g,onPurr=()=>{}){
 if(!p?.profileId||!hasFrodoTreat(p)||s.stage!=='active'||s.followOwner!=null||!take(p.inventory,'meat',1))return false;
 s.followOwner=p.id;s.followUntil=s.elapsed+15;s.hearts=3.2;frodoEmote(s,'Mrrp!');g.persist?.();onPurr(s);return true;
}
export function frodoView(p,topic='hello',s=null){
 const n=String(p?.name||'explorer').slice(0,25),level=Math.max(1,Math.floor(p?.level||1)),known=knownClassicAreas(p),wilds=characterWildsUnlocked(p);
 const veteran=level>1||wilds||known.length>0;
 const lines={
 treat:'Mrrp! A treat! Thank you. I shall pad beside you for a little while, but my little home is here beneath this board. I will not leave the lobby.',
 hello:veteran?'Mrrp! '+n+'! Level '+level+' already? My whiskers are impressed. I have kept the Gameboard warm for you. Need a little advice?':'Mrrp! Hello, '+n+'! I am Frodo. I live under this Gameboard. Big adventures start with little pawsteps! What would you like to know?',
 start:(veteran?'You know the ropes, but here is a refresher! ':'')+'Visit the Map table to choose Wildbound. Set difficulty and dice if you like, and check the Starter chest for supplies. Then interact with the Gameboard and choose Ready when your party is set.',
 wildbound:'Wildbound begins at the Homestead. Take turns rolling the living board, explore together, and face encounters. When it opens the Wilds, a whole world awaits. Keep close to your friends!',
 modes:(known.length?'You have discovered '+known.length+' Classic '+(known.length===1?'destination':'destinations')+'! ':'Discover places in Wildbound to unlock Classic destinations. ')+(wilds?'Your explorer has unlocked The Wilds. Your party must also qualify.':'Complete Wildbound or travel through its board portal to unlock The Wilds.')+' You can also visit the Arcade TV for a little game.',
 ashwick:'Professor Ashwick? Oh, he is my dearest little friend! He knows all about the Floo Network. Find him beside the fireplace. Sometimes we visit each other when the lobby is quiet.',
 };
  const choices=topic==='hello'?[...guideChoices]:guideChoices.filter(c=>c.action!==topic).concat({label:'Back to our chat',action:'hello'});
 if(hasFrodoTreat(p)&&s?.followOwner==null)choices.push({label:'Offer a meat treat',action:'treat'});
 return {text:lines[topic]||lines.hello,choices};
}
const actor=s=>({...s,hp:1,catCoat:'frodo-tabby',frodoHeadTurn:frodoSeatedHead(s).turn,frodoHeadLift:frodoSeatedHead(s).lift,treatHearts:s.hearts,moving:s.moving,idle:s.perchPose==='drape'||s.perchPose==='sleep'||s.friendPose==='sleep'?'sleep':s.moving?'walk':'sit',...(Number.isFinite(s.ballPaw)?{animationAction:'attack',playerFrame:s.ballPaw*(honeyCatMotion.clips.attack.length-1)}:{})});
export const FRODO_WORLD_SCALE=1.07;
const SPRITE_SIZE=64,SPRITE_X=32,SPRITE_Y=46;
let sprite,mask,drawn,drawnTime,drawnKey,points;
function frodoPose(s){
 if(s.perchPose!=='drape'&&s.perchPose!=='sleep'&&s.friendPose!=='sleep')return null;
 const pose=poseAt(honeyCatMotion,'sleep',honeyCatMotion.clips.sleep.length-1);
 if(s.perchPose==='drape'){
  pose.frontPawL[1]+=1.8;pose.frontPawL[2]-=3.7;pose.elbowL[2]-=1.6;
 }
 if(s.perchPose==='drape'||(s.perchPose==='sleep'&&s.furniturePlay?.tvWatch)){
  const flick=Math.sin((s.tailFlick||0)*Math.PI*2);pose.tailMid[0]+=flick;pose.tailTip[0]+=2.5*flick;pose.tailTip[2]+=1.3*Math.abs(flick);
 }
 return pose;
}
function frodoSprite(s,time){
 const gaze=frodoSeatedHead(s);
 const key=[s.faceX,s.faceY,gaze.turn,gaze.lift,s.moving,s.perchPose,s.friendPose,s.tailFlick,s.ballPaw].join('|');
 if(sprite&&drawn===s&&drawnTime===time&&drawnKey===key)return;
 if(!sprite){
  sprite=document.createElement('canvas');mask=document.createElement('canvas');
  for(const surface of [sprite,mask]){surface.width=SPRITE_SIZE;surface.height=SPRITE_SIZE;}
 }
 const sc=sprite.getContext('2d');sc.clearRect(0,0,SPRITE_SIZE,SPRITE_SIZE);sc.save();
 sc.imageSmoothingEnabled=false;sc.translate(SPRITE_X,SPRITE_Y);
 points=drawHoneyCat(sc,{...actor(s),treatHearts:0},time,honeyCatMotion,frodoPose(s));sc.restore();
 const mc=mask.getContext('2d');mc.globalCompositeOperation='source-over';mc.clearRect(0,0,SPRITE_SIZE,SPRITE_SIZE);
 mc.drawImage(sprite,0,0);mc.globalCompositeOperation='source-in';mc.fillStyle='#282321';mc.fillRect(0,0,SPRITE_SIZE,SPRITE_SIZE);mc.globalCompositeOperation='source-over';
 drawn=s;drawnTime=time;drawnKey=key;
}
function frodoSupport(s){
 const f=s.furniturePlay?.support;
 return f&&s.depthFloor!=null&&Math.abs((s.elevation||0)-(f.surfaceHeight||0))<.1?f:null;
}
// The animated silhouette itself casts the shadow, not a fixed rectangle.
// Ground projection precedes furniture; perched projection is clipped to
// the actual support and is painted immediately before the cat.
export function drawFrodoShadow(c,s,time,lighting,perched=false){
 if(!frodoVisible(s)||typeof document==='undefined')return;
 const support=frodoSupport(s);if(!!support!==perched)return;
 const surface=support?.surfaceHeight||0,lift=Math.max(0,(s.elevation||0)-surface);
 frodoSprite(s,time);
 const source=(lighting?.sources||[]).map(l=>{
  const h=l.height??36,dx=s.x-l.x,dy=s.y-l.y,d=Math.hypot(dx,dy,(s.elevation||0)+8-h);
  return {dx,dy,strength:Math.max(0,1-d/(l.radius||1))**2*(l.intensity??1)*(l.flicker??1)};
 }).sort((a,b)=>b.strength-a.strength)[0];
 const weight=Math.min(1,(source?.strength||0)*3),len=Math.hypot(source?.dx||0,source?.dy||0)||1;
 const dx=.7*(1-weight)+(source?.dx||0)/len*weight,dy=.55*(1-weight)+(source?.dy||0)/len*weight;
 c.save();c.imageSmoothingEnabled=false;
 if(support){c.beginPath();c.rect(support.x,support.y-surface,support.w,support.h);c.clip();}
 c.translate(Math.round(s.x+dx*(lift*.32+2)),Math.round(s.y-surface+dy*(lift*.32+2)+1));
 c.globalAlpha*=Math.max(.12,.28-lift*.0015);
 c.transform(FRODO_WORLD_SCALE,0,-dx*.52,-.22-dy*.24,0,0);
 c.drawImage(mask,-SPRITE_X,-SPRITE_Y);
 c.restore();
}
export function drawFrodo(c,s,time,talking=false,lighting=null){
 if(!frodoVisible(s))return;
 drawFrodoShadow(c,s,time,lighting,true);
 c.save();c.imageSmoothingEnabled=false;
 c.translate(Math.round(s.x),Math.round(s.y-(s.elevation||0)));
 c.scale(FRODO_WORLD_SCALE,FRODO_WORLD_SCALE);
 if(typeof document==='undefined'){drawHoneyCat(c,actor(s),time,honeyCatMotion,frodoPose(s));c.restore();return;}
 frodoSprite(s,time);
 // A one-pixel, partially translucent neutral edge, with no halo around
 // emotes or hearts. Paint the cached sprite over its four contour offsets.
 c.save();c.globalAlpha*=.48;
 for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1]])c.drawImage(mask,x-SPRITE_X,y-SPRITE_Y);
 c.restore();c.drawImage(sprite,-SPRITE_X,-SPRITE_Y);
 drawCatTreatHearts(c,actor(s),points);c.restore();
}
export function drawFrodoPortrait(c,speaking=false,t=0){
 c.save();c.imageSmoothingEnabled=false;c.translate(10,28);
 const a={hp:1,catCoat:'frodo-tabby',faceX:0,faceY:1,idle:'sit'};
 const pose=poseAt(honeyCatMotion,'sit',honeyCatMotion.clips.sit.length-1);
 if(speaking&&Math.floor(t*5)%2===0)pose.jaw[2]-=1.1;
 drawHoneyCat(c,a,t,honeyCatMotion,pose);c.restore();
}

// Cached tiny face frames avoid a full native canvas redraw for every frame.
let portraitFrames;
export function makeFrodoPortrait(){
 if(!portraitFrames){
  portraitFrames=[false,true].map(talk=>{const art=document.createElement('canvas');art.width=20;art.height=20;drawFrodoPortrait(art.getContext('2d'),talk,0);return art.toDataURL();});
 }
 const img=document.createElement('img');img.className='frodo-portrait-image';img.src=portraitFrames[0];img.alt='Frodo, tabby cat with a white face blaze and chest';img._frodoBegan=performance.now();img.draggable=false;
 return img;
}
export function tickFrodoPortrait(img,now){
 const age=now-img._frodoBegan,frame=age<1800&&Math.floor(age/175)%2?1:0;
 if(img._frodoFrame!==frame){img._frodoFrame=frame;img.src=portraitFrames[frame];}
}