import {walkPip} from './pip-walk.mjs';
import {cemeteryDoors} from './regions/cemetery/cemetery-doors.mjs';
import {spirits,spiritOffset} from './cemetery-spirit-motion.mjs';
import {lodge} from './keeper-cottage.mjs';
const homeward=[[3730,6310],[lodge.x,6310],[lodge.x,lodge.y+10]];
const outbound=[[lodge.x,6310],[3730,6310],[3560,6310]];
// The two walks meet at the rose border so a change in daylight never warps the pair.
const garden=[[3560,6288,3],[3618,6288,3],[3678,6288,3],[3618,6288,2]];
const patrol=[[3560,6310],[3730,6310],[3730,6060,2],[3730,6310],[3860,6310],[3860,6350,2],[3860,6310],[3500,6310],[3500,6288,2]];
export function keeperPair(t){
 return t.keeperPair??={
  man:{id:'keeper',name:'Silas',x:3500,y:6310,face:1,wait:0,tending:false},
  dog:{id:'dog',name:'Pip',x:3476,y:6310,face:1,faceX:1,faceY:0,distance:0,idle:0},
  index:0,route:garden,trail:[{x:3476,y:6310,walk:-24},{x:3500,y:6310,walk:0}],progress:-24,walk:0
 };
}
export function tendCemetery(t,dt,night,elapsed=0){
 const pair=keeperPair(t),{man,dog,trail}=pair;
 const clock=elapsed%480,rest=clock>=390||clock>=160&&clock<220;
 t.cemeteryNight=night;
 t.keeperAsleep=clock>=390;
 if(t.keeperHome){
  if(rest)return;
  t.keeperHome=false;
  Object.assign(pair,{index:0,route:outbound,trail:[],walk:0,pause:0});
  Object.assign(man,{x:lodge.x,y:lodge.y+18,wait:0});
  pair.excursion=null;pair.progress=0;pair.cooldown=1;
  Object.assign(dog,{gesture:null,x:lodge.x-12,y:lodge.y+10});
 }else if(!pair.walk&&pair.route!==outbound){
  if(rest){t.keeperHome=true;return;}
  if(night)pair.route=patrol;
 }
 man.moving=dog.moving=false;
 man.tending=false;man.searching=night;
 dog.idle+=dt;
 if(pair.pause>t.time)return;
 function follow(){
  const explore=!rest&&(pair.route===patrol||pair.route===garden);
  walkPip(pair,dt,explore,()=>cemeteryResidents(t,cemeteryDoors));
 }
 if(man.wait>0){
  follow();
  man.wait-=dt;
  man.tending=!night&&pair.route===garden;
  if(man.tending){man.face=man.x===3560?-1:1;man.faceX=man.face;man.faceY=-1;}
  return;
 }
 const [x,y,wait]=pair.route[pair.index];
 const dx=x-man.x,dy=y-man.y,d=Math.hypot(dx,dy),step=Math.min(dt*(night?23:28),d);
 if(d){
  if(Math.abs(dx)>1)man.face=Math.sign(dx);
  man.x+=dx*step/d;man.y+=dy*step/d;
  man.moving=true;man.faceX=dx/d;man.faceY=dy/d;
  pair.walk+=step;man.step=pair.walk*.13;
  if(!trail.length||pair.walk-trail.at(-1).walk>=2)trail.push({x:man.x,y:man.y,walk:pair.walk});
 }
 follow();
 if(d<=step){
  // Leave the patrol at the next junction instead of finishing a full lap at bedtime.
  if(rest&&pair.route===patrol&&y===6310){
   pair.route=homeward;pair.index=x>3730?1:0;
   man.wait=0;
   return;
  }
  man.wait=wait||0;
  if(++pair.index===pair.route.length){
   if(night!==(pair.route===patrol))man.wait=0;
   pair.index=0;
   if(pair.route===homeward){
    t.keeperHome=true;
    man.moving=dog.moving=false;
   }else pair.route=rest?homeward:night?patrol:garden;
  }
 }
}


export function cemeteryResidents(t,doors){
 const {man,dog}=keeperPair(t),time=t.time||0;
 const people=t.keeperHome?[]:[man,dog];
 for(const [i,door] of doors.entries()){
  const duet=t.cemeteryStory?.love===3&&t.cemeteryNight&&(i===0||i===2);
  const home=duet?doors[0]:door;
  const {x,y,face}=spiritOffset(i,time,duet);
  people.push({id:i,name:spirits[i].name,x:home.x+x,y:home.y+y,duet,face});
 }
 return people;
}

export function cemeteryPerson(t,p,doors){
 if(p.x<1900||p.x>4500||p.y<5000||p.y>7000)return;
 let found,best=44;
 for(const person of cemeteryResidents(t,doors)){
  const d=Math.hypot(person.x-p.x,person.y-p.y);
  if(d<best){best=d;found=person;}
 }
 if(found)return {person:found,label:(found.id==='dog'?'PET ':'TALK TO ')+found.name.toUpperCase()};
}

export function cemeteryConversation(t,person){
 const s=t.cemeteryStory??={};
 const {id}=person;
 if(id==='keeper'||id==='dog'){
  if(person.home){
   if(person.asleep)return 'Silas is fast asleep. His lantern is out until morning.';
   if(id==='dog'){keeperPair(t).dog.wag=t.time+4;return 'Pip opens one eye, gives your hand a sleepy lick and curls up again.';}
   return 'Silas: Come warm your hands. I made that basket from willow by the graves. Pip picked the spot.';
  }
  t.keeperPair.pause=t.time+4;
  if(id==='dog'){person.wag=t.time+4;return 'Pip leans into your hand. His tail taps your boots.';}
  return t.cemeteryNight?'Silas: Take my arm if the fog gets thick. Pip knows the way home to Ivy.':
   'Silas: Our cottage is east of the roses. Pick a few roses, dear. Leave the buds for tomorrow.';
 }
 if(id===3){
  if(!s.shell){s.shell=1;return 'Maris: I stole Kit’s singing shell. Saltwind is open. Find it on my bier, then take it east to Nightjar.';}
  if(s.shell===1)return 'Maris: The shell is in my folded hands. Try the stone bier at the back of Saltwind.';
  if(s.shell===2)return 'Maris: Take the shell east to Kit at Nightjar. Tell him I missed the sea.';
  return 'Maris: Kit plays our old tune every evening. The tide has finally come in.';
 }
 if(id===4){
  if(s.shell===2){s.shell=3;return 'Kit: My shell! Hear that? Two notes for home. I’ll play them for Maris every evening.';}
  return s.shell===3?'Kit: Put your ear to it. Even the gulls are singing.':'Kit: Maris took my shell to her grave. She’s west of here at Saltwind.';
 }
 if(id===1)return 'Iris: Nell waits at Westwatch, Bram at Bellweather. The tunnels below Ivy lead west and east to them.';
 if(id===0){
  if(!s.love){s.love=1;return 'Nell: I kept our last dance free. Ask Bram at Bellweather, east through the crypts, if he still has my card.';}
  if(s.love===1)return 'Nell: Take my invitation east to Bram at Bellweather. Tell him my feet no longer ache.';
  if(s.love===2){s.love=3;return 'Nell: He kept it all these years? Come back to Westwatch at night. We’ll dance until dawn.';}
  return person.duet?'Nell: I used to count the steps. Now I count the stars.':'Nell: Bram comes here to Westwatch every night.';
 }
 if(s.love===1){s.love=2;return 'Bram: Her dance card? Here, still in my breast pocket. Take it back west to Nell. My answer is yes.';}
 if(s.love===2)return 'Bram: Please carry my answer west to Nell at Westwatch.';
 if(s.love===3)return person.duet?'Bram: One, two, three. One, two, forever.':'Bram: When the sun goes down I meet Nell at Westwatch.';
 return 'Bram: I rang the bells at every wedding but my own. Is Nell still at Westwatch, to the west?';
}
