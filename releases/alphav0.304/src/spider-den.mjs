import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {biteTime,steerQueen,DROP_TIME,CLIMB_TIME,LAND_TIME} from './silk-queen-motion.mjs';
import {realmHash} from './realm-layout.mjs';
export const DEN='silkfall';
export const DEN_GATE={id:DEN,name:'Silkfall Cave',x:13744,y:4100,approach:{x:13744,y:4190}};
export const DEN_BOUNDS={left:6784,right:9216,top:3104,bottom:5856};
export const islands=[
 [8000,5510,190],[8420,5190,154],[8320,4810,162],[7650,4700,170],
 [7560,4300,155],[8030,4110,160],[8030,3660,410]
];
export const DECK_HALF=27;
export const bridges=islands.slice(1).map(([x,y],i)=>{
 const [a,b]=islands[i],length=Math.hypot(x-a,y-b);
 const start=islands[i][2]-40,end=length-islands[i+1][2]+40;
 return {a,b,length,dx:(x-a)/length,dy:(y-b)/length,start,span:Math.round(end-start),bend:[-8,6,7,-6,8,0][i]};
});
// Side galleries are carved into the limestone grid. The original spawn
// clearings stay open so a saved expedition can resume anywhere on the route.
const galleries=[
 [7790,5530,150,99],[7670,5480,105,112],[8090,5640,130,86],
 [8580,5230,170,115],[8700,5180,92,94],[8380,5290,100,95],
 [8440,4700,178,96],[8610,4640,128,122],[8270,4710,92,133],
 [7480,4740,205,126],[7290,4670,120,96],[7690,4830,124,92],
 [7390,4250,147,115],[7250,4190,115,132],[7610,4190,130,90],
 [8130,4120,150,86],[8290,4150,126,78],
 [7720,3560,214,148],[7600,3650,164,110],[7900,3340,163,108],
 [8320,3450,184,124],[8420,3670,226,142],[8600,3600,116,103],
];
// Offset the deck and its collision together. Each end meets the original landing.
export function bridgeBend(deck,u){
 if(!deck.bend||u<=0||u>=deck.span)return 0;
 const t=u/deck.span;
 return deck.bend*4*t*(1-t);
}
const cells=new Map();
function carve(x,y,rx,ry){
 for(let ty=Math.floor((y-ry-24)/32);ty<=(y+ry+24)/32;ty++){
  for(let tx=Math.floor((x-rx-24)/32);tx<=(x+rx+24)/32;tx++){
   const dx=(tx*32+16-x)/rx,dy=(ty*32+16-y)/ry;
   const ledge=12+9*Math.sin(tx*1.7+ty*.3)+11*Math.cos(ty*1.23-tx*.45);
   if(Math.sqrt(dx*dx+dy*dy)<1+ledge/rx)cells.set(ty*1024+tx,'cave_floor');
  }
 }
}
for(const [x,y,r] of islands)carve(x,y,r,r);
for(const gallery of galleries)carve(...gallery);
export const denFloor=(tx,ty)=>cells.has(ty*1024+tx);
function onDeck(x,y,r){
 return bridges.some(deck=>{
  const {a,b,length,dx,dy,start}=deck;
  const u=(x-a)*dx+(y-b)*dy;
  return u>=0&&u<=length&&Math.abs((y-b)*dx-(x-a)*dy-bridgeBend(deck,u-start))<=DECK_HALF-r;
 });
}
export function denTile(tx,ty){
 return denFloor(tx,ty)?'cave_floor':onDeck(tx*32+16,ty*32+16,0)?'bridge':'cave_void';
}
export function denBlocked(x,y,r=7){
 if(x<DEN_BOUNDS.left||x>DEN_BOUNDS.right||y<DEN_BOUNDS.top||y>DEN_BOUNDS.bottom)return true;
 if(onDeck(x,y,r))return false;
 return ![[-r,0],[r,0],[0,-r],[0,r]].every(([dx,dy])=>denFloor(Math.floor((x+dx)/32),Math.floor((y+dy)/32)));
}

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const center={x:8030,y:3660};
const nearest=(e,list)=>list.reduce((best,p)=>distance(e,p)<distance(e,best)?p:best);
function spider(g,x,y,queen=false){
 const hp=queen?540+180*(g.players.length-1):32;
 return {id:g.nextId++,x,y,hp,maxHp:hp,kind:'spider',skin:'spider',aiKind:'spider',
  denSpider:true,denQueen:queen,boss:queen,wave:0,faction:'enemy',state:'hunt',
  speed:queen?88:76,damage:queen?16:6,faceX:0,faceY:1,step:0,attack:0,flash:0,cooldown:.65,timer:0};
}
function summon(g,s,index,count){
 const [x,y,r]=islands[index];
 for(let i=0;i<count;i++){
  const angle=(s.serial++*2.4),wall=s.serial%2===0;
  const radius=r*(wall?.89:.57);
  const actor=spider(g,x+Math.cos(angle)*radius,y+Math.sin(angle)*radius);
  actor.brood=index===6;
  s.arrivals.push({actor,wall,angle,delay:i*.32,remaining:1.3});
 }
}
function hunt(g,e,players,dt){
 const target=nearest(e,players),d=distance(e,target)||1;
 e.flash=Math.max(0,e.flash-dt);e.cooldown-=dt;e.attack=Math.max(0,e.attack-dt);
 e.moving=false;
 if(e.landing>0){e.landing=Math.max(0,e.landing-dt);return;}
 if(e.denQueen&&e.attack>0)return;
 if(e.windup>0){
  e.windup-=dt;
  if(e.windup<=0){
   e.attack=.32;e.drive=0;
   if(damageDebug.enemy)traceCircle(g,'enemy',e.strike.x,e.strike.y,74,'Spider strike',e);
   for(const p of players)if(distance(p,e.strike)<74)g.hurt(p,e.damage,e);
   e.strike=null;e.cooldown=1.2-e.wave*.2;
  }
  return;
 }
 if(e.denQueen){
  const speed=(e.speed+e.wave*18)*Math.min(1,Math.max(0,(d-54)/24));
  steerQueen(e,target,dt,speed,(q,x,y)=>g.moveActor(q,x,y));
  const facing=(target.x-e.x)*e.faceX+(target.y-e.y)*e.faceY;
  if(e.cooldown<=0&&d<100&&facing>=.94*distance(e,target)){
   e.strike={x:target.x,y:target.y};e.windup=biteTime(e);
   e.queenSpeed=0;e.moving=false;
  }
  return;
 }
 e.faceX=(target.x-e.x)/d;e.faceY=(target.y-e.y)/d;
 if(d>25){
  const speed=e.speed+e.wave*18;
  g.moveActor(e,e.faceX*speed*dt,e.faceY*speed*dt);
 }
 if(e.cooldown<=0&&d<35){if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,35,'Spider bite',e);g.hurt(target,e.damage,e);e.attack=.22;e.cooldown=1.45;}
}
export const bundles=[1,3,5].map(i=>({x:islands[i][0]+42,y:islands[i][1]+22}));
export function bundleTarget(t,p){
 if(t.design.activeRoom!==DEN||p.ui||p.room||p.hp<=0)return -1;
 return bundles.findIndex((b,i)=>!t.silkBundles?.opened[i]&&distance(b,p)<58);
}
export function cutBundle(g,p){
 const t=g.trainTest,i=bundleTarget(t,p);
 if(i<0)return false;
 if(!t.silkBundles){
  const contents=['scout','neighbor','brood'];
  for(let j=2;j>0;j--){
   const k=Math.floor(Math.random()*(j+1));
   [contents[j],contents[k]]=[contents[k],contents[j]];
  }
  t.silkBundles={contents,opened:[]};
 }
 const s=t.silkBundles,b=bundles[i],kind=s.contents[i];
 s.opened[i]=true;s.reveal={i,until:t.time+6};
 if(kind==='brood'){
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   g.enemies.push({...spider(g,b.x+24*Math.cos(a),b.y+24*Math.sin(a)),spiderling:true,hp:6,maxHp:6,damage:2,speed:100});
  }
  t.notice='The silk splits. A swarm of spiderlings spills out!';
 }else if(kind==='neighbor'){
  p.hp=p.maxHp;
  t.notice='Otis Finch — I’ve been missing from Maple Court for days! Here, take my last tonic. Full health!';
 }else{
  p.coins+=8;
  t.notice='Scout — Six bridges and I still walked into that web. Take my purse! +8 coins';
 }
 t.noticeUntil=t.time+6;g.onSound?.('harvest',p);g.persist?.();return true;
}

// Lock the warning, fall and damage to one world position at touchdown.
export function queenImpact(q){
 const rocks=[];
 for(let i=0;i<15;i++){
  const seed=q.wave*41+i,angle=i*2.4+q.wave;
  const distance=110+realmHash(seed,14)*78;
  const x=Math.round(q.x+Math.cos(angle)*distance),y=Math.round(q.y+Math.sin(angle)*distance*.84);
  const r=7+seed%8,radius=r+7;
  if(denBlocked(x,y,radius)||rocks.some(b=>Math.hypot(b.x-x,b.y-y)<b.radius+radius+6))continue;
  const warning=.05+i*.055,flight=.8+realmHash(seed,5)*.2;
  rocks.push({x,y,r,radius,seed,warning,flight,lands:warning+flight});
 }
 return {x:q.x,y:q.y,age:0,wave:q.wave,rocks};
}
function tickRockfall(g,s,players,dt){
 const hit=s.impact,previous=hit.age;
 hit.age+=dt;
 // Cross each impact instant once, including on a long frame.
 for(const rock of hit.rocks||[]){
  if(previous>=rock.lands||hit.age<rock.lands)continue;
  if(damageDebug.enemy)traceCircle(g,'enemy',rock.x,rock.y,rock.radius,'Falling rock impact',rock);
  for(const p of players)if(distance(p,rock)<=rock.radius)g.hurt(p,12,rock,{damageOrigin:hit.enemyDamageScene});
 }
 if(hit.age>2.7)s.impact=null;
}

export function tickDen(g,dt){
 const players=g.players.filter(p=>p.hp>0&&!p.room);
 if(!players.length)return;
 const s=g.trainTest.spiderDen??={phase:'approach',arrivals:[],serial:0,next:0};
 if(s.impact)tickRockfall(g,s,players,dt);

 const party=players.filter(p=>distance(p,center)<420);
 const queen=g.enemies.find(e=>e.denQueen);
 if(s.phase==='ground'&&(!queen||queen.hp<=0)){
  s.phase='clear';s.arrivals=[];g.message('The Silk Queen falls. The walls are still.');return;
 }
 for(const e of g.enemies){
  if(!e.denSpider||e.denQueen||e.hp<=0)continue;
  if(players.every(p=>distance(e,p)>680)){e.escaped=true;continue;}
  hunt(g,e,players,dt);
 }
 if(s.phase==='clear')return;
 s.arrivals=s.arrivals.filter(a=>{
  if(a.delay>0){a.delay-=dt;return true;}
  a.remaining-=dt;
  if(a.remaining>0)return true;
  g.enemies.push(a.actor);return false;
 });
 if(s.phase==='approach'){
  if(party.length){
   g.enemies.push(spider(g,center.x,center.y-100,true));s.phase='ground';
   g.message('Silk Queen • Watch the floor for her strikes.');
  }else if((s.next-=dt)<=0){
   const index=islands.findIndex(([x,y,r],i)=>i<6&&players.some(p=>Math.hypot(x-p.x,y-p.y)<r+100));
   if(index>=0&&g.enemies.filter(e=>e.denSpider&&e.hp>0).length+s.arrivals.length<9){
    summon(g,s,index,4);s.next=4.5;
   }
  }
  return;
 }
 if(!party.length)return;
 if(s.phase==='ground'){
  if(queen.wave<2&&queen.hp<=queen.maxHp*(2-queen.wave)/3){
   // Only grounded spiders participate in targeting, status effects and loot.
   g.enemies=g.enemies.filter(e=>e!==queen);
   queen.wave++;queen.strike=null;queen.windup=queen.flash=queen.landing=queen.attack=0;
   s.climber=queen;s.phase='flee';s.timer=0;
   g.message('She’s climbing! Cut through the brood.');
  }else hunt(g,queen,party,dt);
  return;
 }
 const q=s.climber;
 s.timer+=dt;
 if(s.phase==='flee'){
  const ledge={x:center.x,y:center.y-382};
  steerQueen(q,ledge,dt,210,(a,x,y)=>{a.x+=x;a.y+=y;},true);
  if(distance(q,ledge)<1){s.phase='climb';s.timer=0;q.queenSpeed=0;q.faceX=0;q.faceY=-1;}
 }else if(s.phase==='climb'){
  if(s.timer>=CLIMB_TIME){s.phase='brood';s.timer=0;summon(g,s,6,5+q.wave*2);}
 }else if(s.phase==='brood'&&!s.arrivals.length&&
    (!g.enemies.some(e=>e.brood&&e.hp>0)||s.timer>14)){
  const target=nearest(center,party),scale=Math.min(1,345/(distance(center,target)||1));
  q.x=center.x+(target.x-center.x)*scale;q.y=center.y+(target.y-center.y)*scale;
  q.faceX=0;q.faceY=1;q.moving=false;s.phase='drop';s.timer=0;
  g.message('Move out of her shadow!');
 }else if(s.phase==='drop'&&s.timer>=DROP_TIME){
  if(damageDebug.enemy)traceCircle(g,'enemy',q.x,q.y,108,'Spider queen landing',q);
  for(const p of players)if(distance(p,q)<108)g.hurt(p,26,q);
  s.impact=queenImpact(q);s.impact.enemyDamageScene=hostileDamageScene(g,q);
  q.cooldown=1.4;q.landing=LAND_TIME;q.drive=0;g.enemies.push(q);s.climber=null;s.phase='ground';
 }
}
