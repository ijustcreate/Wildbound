import {drawArcadeTitleArt} from './felix-arcade-title-art.mjs';
// Frog Crossing: original Wildbound arcade adaptation. Grid-direction boundary
// movement and repeating left/right log/car lane patterns adapted from Ania
// Kubow's MIT Frogger (2020), pinned commit 3c72a07db9b785f99dd4f5cc77589c699a5a79c3.
// License: docs/third-party/frog-crossing-kubow-license.md. No upstream art/audio.
import {crossingBugs,crossingBugPosition,crossingTireTracks} from './felix-arcade-frog-detail.mjs';
import {CROSSING_CARS,drawCrossingCar} from './felix-arcade-frog-car-art.mjs';
import {drawCrossingSquash} from './felix-arcade-frog-squash.mjs';
import {crossingFrogBreath,drawCrossingFrogBreath} from './felix-arcade-frog-breath.mjs';
export const CROSSING_WIDTH=384,CROSSING_HEIGHT=216,CROSSING_STAGES=5;
const COLS=13,ROWS=11,TW=26,TH=17,OX=23,OY=22,BW=COLS*TW,HOP_X=22,TONGUE_DURATION=.24,TONGUE_REACH=35;
export const CROSSING_NESTS=Object.freeze([1,3,6,9,11]);
const NESTS=CROSSING_NESTS;
const REGIONS=[
 {name:'MAPLE FORD',grass:'#426f44',grassLight:'#7a9c56',river:'#275e68',waterDeep:'#194452',ripple:'#4c8794',road:'#3d4349',stone:'#ae996c',accent:'#d8ed97'},
 {name:'EMBER FERRY',grass:'#4a7947',grassLight:'#8ab765',river:'#316f76',waterDeep:'#245565',ripple:'#67a5a2',road:'#444c4b',stone:'#b4a17c',accent:'#deef9b'},
 {name:'MOONSHORE',grass:'#415c65',grassLight:'#7799a0',river:'#294560',waterDeep:'#1c344d',ripple:'#4e7997',road:'#344052',stone:'#8eaab8',accent:'#b4deed'},
 {name:'WILLOW RAPIDS',grass:'#365e53',grassLight:'#7ca178',river:'#255c72',waterDeep:'#1c414f',ripple:'#639998',road:'#3e4b49',stone:'#aab08c',accent:'#bce4ad'},
 {name:'STARLIGHT BRIDGE',grass:'#4d586f',grassLight:'#8793b0',river:'#263c64',waterDeep:'#1b2c4a',ripple:'#6181a7',road:'#424255',stone:'#9ea6c5',accent:'#ded2ff'}
];

export const CROSSING_LANES=[null,{kind:'log',dir:1,speed:39,length:67,space:115},{kind:'turtle',dir:-1,speed:30,length:61,space:105},{kind:'log',dir:1,speed:48,length:98,space:151},{kind:'log',dir:-1,speed:27,length:78,space:127},null,{kind:'cart',dir:1,speed:43,length:39,space:111},{kind:'cart',dir:-1,speed:62,length:30,space:126},{kind:'cart',dir:1,speed:68,length:43,space:138},{kind:'cart',dir:-1,speed:35,length:56,space:151},null];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const wrap=(v,w)=>((v%w)+w)%w;
function rng(seed){let n=seed>>>0;const f=()=>{n=(n+0x6d2b79f5)|0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296};f.state=()=>n>>>0;return f;}
// Adapted grid bounds switch from kubowania/Frogger app.js; continuous lane
// carry is handled separately to permit moving platforms rather than DOM cells.
export function crossingDestination(x,row,dir){switch(dir){case 'left':x=Math.max(TW/2,x-HOP_X);break;case 'right':x=Math.min(BW-TW/2,x+HOP_X);break;case 'up':row=Math.max(0,row-1);break;case 'down':row=Math.min(ROWS-1,row+1);break;}return {x,row}}
export function crossingLaneObjects(lane,row,t,stage){
 if(!lane)return [];const level=clamp(stage|0,1,CROSSING_STAGES)-1,kind=stage===1&&lane.kind==='turtle'?'log':lane.kind;
 const speed=lane.dir*lane.speed*(lane.kind==='cart'?[.65,.78,.90,1,1.10][level]:[.68,.75,.84,.94,1.04][level]);
 const length=lane.length-(level>=3&&kind==='log'&&row%2?level-1:0);
 const space=kind==='cart'?Math.round(lane.space*[2.56,1.94,1.54,1.27,1.08][level]):lane.space;
 const phase=t*speed+row*37;
 let a=[];for(let j=-2;j<=Math.ceil(BW/space)+2;j++){let x=wrap(phase,space)+j*space,stable=j-Math.floor(phase/space),carIndex=wrap(row*7+stable*5+(stage-1)*3,14);
  const car=CROSSING_CARS[carIndex],len=kind==='cart'?Math.round(Math.min(space-24,car.id==='diesel-truck'?43:clamp(car.length/car.width*12*Math.pow(length/42,.26),18,35))):length;
  const canDive=kind==='turtle'&&stage>=3&&wrap(stable+row+stage,3)===0;
  const dive=canDive?wrap(t+row+stable*2,8):0;
  if(x+len>=-4&&x<=BW+4)a.push({x,len,speed,kind,id:row*10000+stable,carIndex,submerged:canDive&&dive>6.4,warning:canDive&&dive>5.55&&dive<=6.4});
 }return a;
}
function hit(a,b,r=5){return a>=b.x-r&&a<=b.x+b.len+r;}
const frogPal={g:'#266c4b',G:'#91df7b',W:'#eaf6c9',k:'#16233a',l:'#d5e781'};
function pixels(c,pattern,palette,x,y,s=1){for(let j=0;j<pattern.length;j++)for(let i=0;i<pattern[j].length;i++){const color=palette[pattern[j][i]];if(color){c.fillStyle=color;c.fillRect(Math.round(x+i*s),Math.round(y+j*s),s,s)}}}
export function createFrogCrossingGame({canvas=null,seed=12345,highScore=0,onStateChange=null,onSound=null,onAmbience=null}={}){
 let c=canvas?.getContext?.('2d')||null,random=rng(seed),mode='title',stage=1,score=0,best=Math.max(0,highScore|0),lives=3,filled=[],x=(6.5)*TW,row=10,clock=35,time=0,hop=0,fromX=x,fromRow=row,dirHeld='',repeat=0,lastAction=false,freeze=0,notice='',noticeTime=0,maxAdvance=10,age=0,done=false,fx=[],facing='up',bonusHomes=0,bugs=[],tongue=0,tongueFacing='up',tongueHit=false,bonusBugs=0,freezeReason='',waterGain=0,lastWaterGain=0,trafficCue=0,ambienceRefresh=0,companion=null,companionAttempts=0,nextCompanion=0,companionHeart=null,bonusCompanions=0,stageTransition=null;
 function state(){return {mode,score,highScore:Math.max(best,score),stage,lives,level:stage,totalStages:CROSSING_STAGES,stageName:REGIONS[stage-1].name,clock,filled:filled.length,totalNests:NESTS.length,homes:(stage-1)*NESTS.length+filled.length,totalHomes:CROSSING_STAGES*NESTS.length,bonusHomes,bonusBugs,bonusCompanions,resultDetail:mode==='lost'?notice:mode==='won'?'ALL NESTS SAFE!':'',tongueReady:tongue<=0}}
 function emit(){onStateChange?.(state())}
 function sound(id){try{onSound?.(id)}catch{}}
 function ambience(level){try{onAmbience?.(level)}catch{}}
 function stopAmbience(){waterGain=lastWaterGain=ambienceRefresh=0;ambience(0);}
 function setMode(m){if(mode!==m){mode=m;if(m!=='playing')stopAmbience();emit()}}
 function updateAmbience(dt){
  const target=row<=4?1:row===5?.58:row===6?.18:0;
  waterGain+=(target-waterGain)*Math.min(1,dt*2.4);
  if(target===0&&waterGain<.02)waterGain=0;ambienceRefresh-=dt;if(Math.abs(waterGain-lastWaterGain)>.018||(waterGain===0&&lastWaterGain!==0)||(waterGain>0&&ambienceRefresh<=0)){lastWaterGain=waterGain;ambienceRefresh=.18;ambience(waterGain);}
  trafficCue=Math.max(0,trafficCue-dt);
  if(row>=5&&!freeze&&trafficCue<=0){
    for(let ar=Math.max(6,row-1);ar<=Math.min(9,row+1);ar++){
      const nearby=crossingLaneObjects(CROSSING_LANES[ar],ar,time,stage).some(o=>x>=o.x-25&&x<=o.x+o.len+25);
      if(nearby){sound('car-near');trafficCue=.8;break;}
    }
  }
 }
 function resetFrog(){x=6.5*TW;row=10;fromX=x;fromRow=row;hop=0;clock=35;maxAdvance=10;dirHeld='';repeat=0;lastAction=false;facing='up';tongue=0;tongueHit=false;freezeReason='';}
 function reset(){stopAmbience();trafficCue=0;random=rng(seed);stage=1;score=0;lives=3;filled=[];time=0;freeze=0;notice='';noticeTime=0;fx=[];bonusHomes=0;bonusBugs=0;bonusCompanions=0;stageTransition=null;companionHeart=null;resetCompanion();resetBugs();resetFrog();sound('frog-start');setMode('playing');emit()}
 function start(){if(mode==='title')reset()};function restart(){reset()};
 function continueRun(){if(done||mode!=='lost')return false;lives=3;freeze=0;fx=[];resetFrog();notice='CONTINUE!';noticeTime=.85;sound('frog-start');setMode('playing');emit();return true;}function setPaused(p){if(p&&mode==='playing'){dirHeld='';lastAction=false;setMode('paused')}else if(!p&&mode==='paused'){dirHeld='';lastAction=false;setMode('playing')}}
 function resetBugs(){bugs=crossingBugs(seed,stage);}
 function bugPosition(b){return crossingBugPosition(b,time);}
 function resetCompanion(){companion=null;companionAttempts=0;nextCompanion=4.5+((Math.imul(Number(seed)||1,31)+stage*17)>>>0)%35*.1;}
 function updateCompanion(dt){
  if(companionHeart){companionHeart.t=Math.max(0,companionHeart.t-dt);if(!companionHeart.t)companionHeart=null;}
  if(!companion&&companionAttempts<2&&time>=nextCompanion&&!freeze){
   // Prefer a log near the player, but choose an actually visible native log
   // with ample space so the companion is reachable, never on water or turtles.
   const options=[];
   for(const rr of [4,3,1])for(const o of crossingLaneObjects(CROSSING_LANES[rr],rr,time,stage)){
    if(o.kind==='log'&&o.x+o.len*.5>34&&o.x+o.len*.5<BW-34)options.push({row:rr,platformId:o.id,x:o.x+o.len*.5,offset:o.len*.5,dist:Math.hypot(o.x+o.len*.5-x,(rr-row)*TH)});
   }
   options.sort((a,b)=>a.dist-b.dist||a.platformId-b.platformId);
   if(options.length){const o=options[0];companion={status:'waiting',row:o.row,platformId:o.platformId,x:o.x,offset:o.offset};companionAttempts++;}
   else nextCompanion=time+.75;
  }
  if(companion?.status!=='waiting')return;
  const o=crossingLaneObjects(CROSSING_LANES[companion.row],companion.row,time,stage).find(q=>q.id===companion.platformId&&q.kind==='log');
  if(!o){companion=null;nextCompanion=time+3.5;return;}
  companion.x=o.x+companion.offset;
  if(companion.x<5||companion.x>BW-5){companion=null;nextCompanion=time+3.5;return;}
  if(!freeze&&hop>0&&row===companion.row&&Math.abs(frogPosition().x-companion.x)<14&&hop<.10){
   companion.status='riding';sound('frog-friend');notice='HITCHHIKER!';noticeTime=.85;emit();
  }
 }
 function frogPosition(){const f=hop/.15;return {x:hop?fromX+(x-fromX)*(1-f):x,y:(hop?fromRow+(row-fromRow)*(1-f):row)*TH+TH/2-3-(hop?Math.round(Math.sin(f*Math.PI)*5):0)}}
 const tongueVector=()=>tongueFacing==='up'?{x:0,y:-1}:tongueFacing==='down'?{x:0,y:1}:tongueFacing==='left'?{x:-1,y:0}:{x:1,y:0};
 function tongueLength(){return Math.sin(Math.PI*(1-tongue/TONGUE_DURATION))*TONGUE_REACH;}
 function updateTongue(dt){
   if(tongue<=0)return;tongue=Math.max(0,tongue-dt);if(tongueHit||tongue<=0)return;
   const p=frogPosition(),v=tongueVector(),reach=tongueLength();
   let nearest=null,dist=Infinity;for(const b of bugs){if(b.caught)continue;const q=bugPosition(b),dx=q.x-p.x,dy=q.y-p.y,along=dx*v.x+dy*v.y,side=Math.abs(dx*v.y-dy*v.x);
    if(along>5&&along<=reach+3&&side<6&&along<dist){nearest=b;dist=along;}}
   if(nearest){nearest.caught=true;tongueHit=true;sound('frog-bug');bonusBugs++;score+=[60,100,80][nearest.kind];best=Math.max(best,score);const q=bugPosition(nearest);particles(OX+q.x,OY+q.y,'#f8e7a0',6);notice='BUG +'+[60,100,80][nearest.kind];noticeTime=.75;emit();}
 }
 function particles(cx,cy,color,count=15){for(let i=0;i<count;i++){let a=random()*Math.PI*2,s=10+random()*35;fx.push({x:cx,y:cy,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.3+random()*.25,color});}}
 function die(reason){if(freeze)return;if(companion?.status==='riding')companion.status='lost';const water=reason==='SPLASH!'||reason==='MIND THE CURRENT';freezeReason=water?'water':reason==='WATCH THE ROAD'?'car':'other';tongue=0;const py=OY+row*TH+TH/2;if(water){sound('splash');particles(OX+x,py,'#bdeaff',12);particles(OX+x,py,'#f3fcff',9);particles(OX+x,py,'#60abc9',8);}else{sound(freezeReason==='car'?'frog-car-hit':'frog-timeout');particles(OX+x,py,'#ff9871');}lives--;best=Math.max(best,score);notice=reason;noticeTime=1.1;freeze=.65;emit();if(lives<=0){sound('frog-loss');setMode('lost');}}
 function home(){const col=Math.floor(x/TW),n=NESTS.indexOf(col);if(n<0||filled.includes(n)){die('POND IS FULL');return}filled.push(n);sound('home-arrive');const bonus=n===Math.floor(time/4)%NESTS.length;score+=250+Math.floor(clock)*5+(bonus?180:0);if(bonus)bonusHomes++;const escorted=companion?.status==='riding';if(escorted){companion.status='delivered';bonusCompanions++;score+=300;companionHeart={nest:n,t:1.15};}particles(OX+x,OY+TH/2,'#d5ef91');best=Math.max(best,score);notice=escorted?'FRIEND SAFE +300':bonus?'FIREFLY HOME +180':'SAFE AT HOME!';noticeTime=.85;freeze=.58;freezeReason='home';tongue=0;if(filled.length===NESTS.length){score+=750*stage;best=Math.max(best,score);if(stage>=CROSSING_STAGES){sound('frog-win');setMode('won');emit();return}sound('frog-stage');stageTransition={stage,time,filled:[...filled],bugs:bugs.map(b=>({...b})),heart:companionHeart?{...companionHeart}:null,t:.72};stage++;filled=[];notice=REGIONS[stage-1].name;noticeTime=1.4;time=0;freeze=.72;companionHeart=null;resetCompanion();resetBugs();}emit()}
 function move(dir){if(hop>0||freeze)return;let dest=crossingDestination(x,row,dir);if(dest.x===x&&dest.row===row)return;fromX=x;fromRow=row;facing=dir;x=dest.x;row=dest.row;hop=.15;sound('frog-hop');if(row<maxAdvance){score+=10*(maxAdvance-row);maxAdvance=row;}}
 function landing(dt){
  const lane=CROSSING_LANES[row];
  if(row===0){home();return}
  if(!lane)return;
  const objects=crossingLaneObjects(lane,row,time,stage);
  if(lane.kind==='cart'){if(objects.some(o=>hit(x,o,4)))die('WATCH THE ROAD');}
  else{const platform=objects.find(o=>!o.submerged&&hit(x,o,-3));if(!platform){die('SPLASH!');return}x+=platform.speed*dt;if(x<4||x>BW-4)die('MIND THE CURRENT');}
 }
 function update(dt,input={}){if(done)return;dt=clamp(+dt||0,0,.05);age+=dt;if(mode!=='playing'){if(mode==='lost'&&freezeReason==='car'&&freeze>0){time+=dt;freeze=Math.max(0,freeze-dt);fx=fx.filter(p=>{p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t>0});}return;}if(stageTransition){stageTransition.t=Math.max(0,stageTransition.t-dt);freeze=stageTransition.t;if(!stageTransition.t){stageTransition=null;resetFrog();}return;}time+=dt;updateAmbience(dt);noticeTime=Math.max(0,noticeTime-dt);fx=fx.filter(p=>{p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t>0});if(freeze){updateCompanion(dt);freeze=Math.max(0,freeze-dt);if(!freeze)resetFrog();return}clock-=dt;if(clock<=0){die('TIME UP');return}const previous=hop;hop=Math.max(0,hop-dt-1e-9);const justLanded=previous>0&&hop===0;if(justLanded){landing(dt);if(freeze||mode!=='playing')return;sound('frog-land');}let d='';let ix=+input.x||0,iy=+input.y||0;if(Math.max(Math.abs(ix),Math.abs(iy))>.45)d=Math.abs(ix)>Math.abs(iy)?(ix>0?'right':'left'):(iy>0?'down':'up');const act=!!input.action;if(act&&!lastAction&&tongue<=0){sound('frog-tongue');tongue=TONGUE_DURATION;tongueFacing=d||facing;tongueHit=false;}lastAction=act;if(d!==dirHeld){dirHeld=d;repeat=0;if(d)move(d);}else if(d){repeat-=dt;if(repeat<=0&&hop===0){move(d);repeat=.15;}}updateTongue(dt);updateCompanion(dt);if(hop>0||justLanded)return;landing(dt);}
 function text(s,x,y,col='#d7e4c9',size=9,align='left'){c.fillStyle=col;c.font=`bold ${size}px monospace`;c.textAlign=align;c.textBaseline='top';c.fillText(s,Math.round(x),Math.round(y));}
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
 function drawFrog(px,py,scale=2,dir='up',jump=0,breath=0){
  const pattern=dir==='up'?['..gggg..','.gGGGGg.','gWWGGWWg','gWkGGkWg','.gGllGg.','ggGGGGgg','g.gggg.g','...gg...']:dir==='down'?['...gg...','.gGGGGg.','ggGllGgg','gWGGGGWg','gWkGGkWg','.gGGGGg.','gggggggg','g.gggg.g']:['...ggg..','..gGGgg.','gGGGWWg.','ggGGWkg.','.gGllGgg','ggGGGGgg','g.ggg.g.','..gg.g..'];
  const shape=dir==='left'?pattern.map(l=>[...l].reverse().join('')):pattern;
  if(breath)drawCrossingFrogBreath(c,shape,frogPal,px-4*scale,py-4*scale-jump,scale,breath);else pixels(c,shape,frogPal,px-4*scale,py-4*scale-jump,scale);
 }
 function drawCompanion(px,py,dir='up',scale=2,breath=0){
  const pal={g:'#24555c',G:'#65c3bb',W:'#edf5cf',k:'#243446',l:'#a1e1cd',r:'#a94f78',R:'#f5a9bc',b:'#ffdee1'};
  const pat=dir==='up'?['..grRg..','.gGbrRg.','gWWGGWWg','gWkGGkWg','.gGllGg.','ggGGGGgg','g.gggg.g','...gg...']:
   dir==='down'?['..grRg..','.gGbrRg.','ggGllGgg','gWGGGGWg','gWkGGkWg','.gGGGGg.','gggggggg','g.gggg.g']:
   ['..rRgg..','.rbrGgg.','gGGGWWg.','ggGGWkg.','.gGllGgg','ggGGGGgg','g.ggg.g.','..gg.g..'];
  const shape=dir==='left'?pat.map(l=>[...l].reverse().join('')):pat;
  if(breath)drawCrossingFrogBreath(c,shape,pal,Math.round(px)-4*scale,Math.round(py)-4*scale,scale,breath);else pixels(c,shape,pal,Math.round(px)-4*scale,Math.round(py)-4*scale,scale);
 }
 function drawCompanionHeart(){
  if(!companionHeart)return;const {nest,t}=companionHeart,p=OX+NESTS[nest]*TW+TW/2+6,y=OY+8;
  c.globalAlpha=Math.min(1,t*3);drawCompanion(p,y,'down');
  const hy=Math.max(OY-1,y-11-Math.round((1.15-t)*3));
  rect(p-3,hy,2,2,'#f485a2');rect(p+1,hy,2,2,'#f485a2');rect(p-3,hy+2,6,1,'#e76589');rect(p-2,hy+3,4,1,'#e76589');rect(p-1,hy+4,2,1,'#e76589');c.globalAlpha=1;
 }
 function drawLaneObject(o,y){
  const px=OX+o.x,l=o.len,d=o.speed>0?1:-1;
  if(o.kind==='cart'){drawCrossingCar(c,o,px,y,time);return;}
  if(o.kind==='turtle'){
   const count=3;
   for(let k=0;k<count;k++){
    const q=px+k*(l/count);const w=l/count;
    if(o.submerged){rect(q+2,y+7,w-4,1,'#527e8d');rect(q+5,y+9,w-10,1,'#3d6779');continue;}
    rect(q+1,y+7,w-2,6,'#193d47');rect(q+2,y+5,w-4,7,'#25503e');rect(q+4,y+3,w-8,8,o.warning?'#b7a05c':'#658e55');
    rect(q+6,y+4,w-12,2,'#a6b96b');rect(q+5,y+7,2,2,'#497947');rect(q+w-7,y+7,2,2,'#497947');rect(q+(d>0?w-4:0),y+6,4,4,'#8cba66');
    if(o.warning){rect(q+1,y+1,2,1,'#bce3d7');rect(q+w-3,y+12,2,1,'#bce3d7');}
   }return;
  }
  rect(px+1,y+12,l-2,2,'#193f46');rect(px,y+3,l,10,'#48382d');rect(px+2,y+2,l-4,10,'#916442');rect(px+4,y+3,l-8,3,'#cb9563');rect(px+4,y+9,l-8,2,'#6b482f');
  for(let i=12;i<l-6;i+=16){rect(px+i,y+6,6,1,'#6e4b35');rect(px+i+3,y+7,2,1,'#a77950');}
  for(const end of [px+1,px+l-6]){rect(end,y+3,5,8,'#c99e6c');rect(end+1,y+4,3,6,'#ac774b');rect(end+2,y+6,1,3,'#63452f');}
 }
 function drawBoard(sceneOnly=false){
  const t=REGIONS[stage-1];
  rect(0,0,384,216,'#121f2a');rect(12,19,360,194,'#253a3c');rect(OX-4,OY-4,BW+8,ROWS*TH+8,'#152a31');rect(OX-2,OY-2,BW+4,ROWS*TH+4,t.stone);
  c.save();c.beginPath();c.rect(OX,OY,BW,ROWS*TH);c.clip();
  for(let r=0;r<ROWS;r++){
   let yy=OY+r*TH,lane=CROSSING_LANES[r];
   if(!lane){
    // Ground is one connected grass field, with native low-contrast patches
    // crossing tile boundaries instead of isolated shaded props.
    rect(OX,yy,BW,TH,r===0?t.river:t.grass);
    if(r!==0){rect(OX,yy+TH-2,BW,2,'#294c3d');
      for(let j=0;j<25;j++){const p=OX+wrap(j*27+7*r,BW),dy=2+(j*7+r)%11,w=7+(j*3)%10;
       const darker=j%3!==0?'#365c40':'#34553f';
       // Broken moss clusters, tiny rooted blades and warm tips rather than
       // filled rectangles. Their density varies at native one-pixel scale.
       rect(p,yy+dy,w,2,darker);rect(p+2,yy+dy-1,w-4,1,darker);rect(p+3,yy+dy+2,w-5,1,darker);
       for(let k=0;k<3;k++){const gx=p+2+k*3,gy=yy+dy-1+(j+k)%2;
         rect(gx,gy,1,3,darker);rect(gx-1,gy+1,1,1,darker);
         rect(gx,gy-1,1,2,t.grassLight);rect(gx+1,gy,1,1,t.grassLight);
       }
       if(j%7===0)rect(p+3,yy+dy-2,1,1,t.accent);
       if(j%4===0){rect(p+8,yy+dy+1,1,2,'#9ab06d');rect(p+7,yy+dy,1,1,t.grassLight);}
      }
    }
   }else if(lane.kind==='cart'){
    rect(OX,yy,BW,TH,t.road);
    for(let j=0;j<COLS;j++){rect(OX+j*TW+6,yy+TH-2,10,1,'#c0a45d');if((j+r)%3===0)rect(OX+j*TW+17,yy+5,3,1,'#57616a');}
   }else{
    rect(OX,yy,BW,TH,r%2?t.waterDeep:t.river);
    for(let j=0;j<15;j++){let p=OX+wrap(j*37+(lane.dir*time*7),BW);rect(p,yy+3+(j%3)*4,9,1,t.ripple);rect(p+2,yy+4+(j%3)*4,4,1,t.river);}
    if(r===1){for(const j of NESTS){let q=OX+j*TW;rect(q+5,yy,16,1,t.river);rect(q+10,yy,6,1,t.ripple);}}
    else if(r===4){rect(OX,yy+TH-2,BW,2,t.river);for(let j=0;j<COLS;j++)rect(OX+j*TW+3,yy+TH-1,8,1,t.ripple);}
   }
   const moving=crossingLaneObjects(lane,r,time,stage);
   if(lane?.kind==='cart'){
    // Road-death squash is behind the tires/vehicle, not on top of it.
    if(!sceneOnly&&freezeReason==='car'&&freeze>0&&r===row)drawCrossingSquash(c,OX+x,yy+TH/2,freeze);
    for(const o of moving)for(const mark of crossingTireTracks(o,CROSSING_CARS[o.carIndex],OX+o.x,yy)){
     c.globalAlpha=mark.alpha;rect(mark.x,mark.y,mark.w,mark.h,'#111a24');
    }
    c.globalAlpha=1;
   }
   for(const o of moving)drawLaneObject(o,yy);
  }
  // Open south mouths smoothly continue river water; grass only forms the
  // north bank and narrow land fingers between the five welcoming alcoves.
  rect(OX,OY,BW,2,t.grass);
  for(let j=0;j<COLS;j++)if(!NESTS.includes(j)){const p=OX+j*TW;rect(p,OY+2,TW,8,t.grass);rect(p+1,OY+10,TW-2,2,t.grass);rect(p+3,OY+2,12,1,t.grassLight);}
  for(let i=0;i<NESTS.length;i++){let p=OX+NESTS[i]*TW,occupied=filled.includes(i),bonus=!occupied&&i===Math.floor(time/4)%NESTS.length;
   rect(p+1,OY+2,24,TH-2,t.waterDeep);rect(p+2,OY+13,22,4,t.river);
   const leaf=occupied?'#8fb86c':'#79a458';rect(p+3,OY+7,21,6,'#274d3b');rect(p+5,OY+5,17,10,'#284b3d');rect(p+8,OY+4,11,12,'#284b3d');rect(p+4,OY+7,19,5,leaf);rect(p+6,OY+5,15,9,leaf);rect(p+9,OY+4,9,11,leaf);
   rect(p+10,OY+5,7,1,'#c5d391');rect(p+7,OY+7,2,5,'#abc579');rect(p+17,OY+9,6,3,t.waterDeep);rect(p+15,OY+10,3,1,t.waterDeep);rect(p+10,OY+9,4,1,'#447147');
   if(occupied)drawFrog(p+TW/2-(companionHeart?.nest===i?6:0),OY+8,2,'down');
   else if(bonus){rect(p+11,OY+6,4,5,'#c7a967');rect(p+12,OY+7,2,3,'#fff4aa');rect(p+8,OY+8,1,1,'#eada91');rect(p+17,OY+8,1,1,'#eada91');}
  }
  if(companion?.status==='waiting')drawCompanion(OX+companion.x,OY+companion.row*TH+TH/2-2);
  drawCompanionHeart();
  for(const b of bugs){if(b.caught)continue;const q=bugPosition(b),bx=OX+q.x,by=OY+q.y,flap=Math.floor(time*9+b.phase)%2;
    const col=['#ebd985','#a8c9ef','#cfb4ea'][b.kind];rect(bx-1,by-1,3,3,'#2d3d40');rect(bx,by-1,1,3,col);
    rect(bx-3,by-(flap?3:2),2,2,col);rect(bx+2,by-(flap?3:2),2,2,col);rect(bx,by,1,1,'#fff4c9');
  }
  if(mode!=='lost'&&!(freeze&&(freezeReason==='water'||freezeReason==='home'||freezeReason==='car'))){
   const progress=hop/.15,px=clamp(OX+(hop?fromX+(x-fromX)*(1-progress):x),OX+3,OX+BW-3),py=OY+(hop?fromRow+(row-fromRow)*(1-progress):row)*TH+TH/2;
   const lift=hop?Math.round(Math.sin(progress*Math.PI)*5):0,ride=companion?.status==='riding';
   rect(px-6,py+4,12,2,'#153627');
   const riderX=px+(facing==='left'?7:facing==='right'?-7:4),riderY=py-8-lift;
   // Facing down, the player sits nearer to the viewer; all other facings
   // paint the teal hitchhiker atop the rear haunches. Both hop as one.
   const idleBreath=ride&&!hop&&!freeze?crossingFrogBreath(time):0,companionBreath=ride&&!hop&&!freeze?crossingFrogBreath(time,.23):0;
   if(ride&&facing==='down')drawCompanion(riderX,riderY,facing,2,companionBreath);
   drawFrog(px,py,2,facing,lift,idleBreath);
   if(ride&&facing!=='down')drawCompanion(riderX,riderY,facing,2,companionBreath);
   if(tongue>0){const p=frogPosition(),v=tongueVector(),len=tongueLength(),a=OX+p.x,b=OY+p.y;
     for(let i=4;i<=len;i+=2)rect(a+v.x*i-1,b+v.y*i-1,2,2,'#dc879a');rect(a+v.x*len-2,b+v.y*len-1,4,3,'#f9b2be');rect(a+v.x*len-1,b+v.y*len-1,2,1,'#fff0d1');}
  }else if(freezeReason==='water'&&freeze>0){
   const py=OY+row*TH+TH/2,rad=Math.max(3,Math.round((1-freeze/.65)*13)),px=OX+x;
   rect(px-rad,py-1,2,2,'#d1ecfa');rect(px+rad-1,py-1,2,2,'#d1ecfa');rect(px-rad/2,py-4,rad,1,'#84c2de');rect(px-rad/2,py+3,rad,1,'#84c2de');
  }
  for(let p of fx)rect(p.x,p.y,2,2,p.color);c.restore();
  if(sceneOnly)return;drawHUD();
 }
 function drawHUD(){const t=REGIONS[stage-1];
  text('SCORE '+String(score).padStart(5,'0'),23,2,'#f2c77a',9);
  text(t.name+' '+stage+'/'+CROSSING_STAGES,192,2,t.accent,9,'center');
  text('LIVES '+lives,361,2,'#ffb17e',9,'right');
  text('BUGS '+bonusBugs,23,12,'#a9d7b3',8);text(noticeTime>0?notice:'A: TONGUE',192,12,'#d8e7bc',8,'center');
  text('TIME '+Math.ceil(Math.max(0,clock)),361,12,'#a1d9ca',8,'right');
  rect(117,20,150,1,'#31454a');rect(117,20,150*clamp(clock/35,0,1),1,clock<8?'#f0a379':'#83dba0');
 }
 function exportSave(){return {version:1,game:'frog-crossing',mode,stage,score,best,lives,filled:[...filled],x,row,clock,time,hop,fromX,fromRow,freeze,notice,noticeTime,maxAdvance,age,facing,bonusHomes,bonusBugs,bugs,tongue,tongueFacing,tongueHit,freezeReason,companion:companion?{...companion}:null,companionAttempts,nextCompanion,companionHeart:companionHeart?{...companionHeart}:null,bonusCompanions,stageTransition:stageTransition?JSON.parse(JSON.stringify(stageTransition)):null,rng:random.state()};}
 function importSave(v){
  const nums=['stage','score','best','lives','x','row','clock','time','hop','fromX','fromRow','freeze','noticeTime','maxAdvance','age','rng','bonusHomes'];
  if(done||!v||v.version!==1||v.game!=='frog-crossing'||!['playing','paused','won','lost'].includes(v.mode)||nums.some(k=>!Number.isFinite(v[k]))||!Number.isInteger(v.stage)||v.stage<1||v.stage>CROSSING_STAGES||!Number.isInteger(v.row)||v.row<0||v.row>10||!Number.isInteger(v.lives)||v.lives<0||v.lives>3||v.x<0||v.x>BW||v.fromX<0||v.fromX>BW||!Number.isInteger(v.fromRow)||v.fromRow<0||v.fromRow>10||v.hop<0||v.hop>.15||!Array.isArray(v.filled)||v.filled.length>NESTS.length||new Set(v.filled).size!==v.filled.length||v.filled.some(n=>!Number.isInteger(n)||n<0||n>=NESTS.length)||!['up','down','left','right'].includes(v.facing))return false;
  if(v.bugs!==undefined&&(!Array.isArray(v.bugs)||v.bugs.length>8||v.bugs.some(b=>!b||!Number.isInteger(b.id)||![b.x,b.row,b.phase].every(Number.isFinite)||b.x<0||b.x>BW||b.row<0||b.row>10||![0,1,2].includes(b.kind)||typeof b.caught!=='boolean')))return false;
  if(v.tongue!==undefined&&(!Number.isFinite(v.tongue)||v.tongue<0||v.tongue>TONGUE_DURATION||!['up','down','left','right'].includes(v.tongueFacing)))return false;
  if(v.companion!=null&&(!['waiting','riding','delivered','lost'].includes(v.companion.status)||![v.companion.row,v.companion.platformId,v.companion.x,v.companion.offset].every(Number.isFinite)||![1,3,4].includes(v.companion.row)||v.companion.offset<0||v.companion.offset>160||v.companion.x<0||v.companion.x>BW))return false;
  if(v.companionAttempts!==undefined&&(!Number.isInteger(v.companionAttempts)||v.companionAttempts<0||v.companionAttempts>2))return false;
  if(v.nextCompanion!==undefined&&(!Number.isFinite(v.nextCompanion)||v.nextCompanion<0))return false;
  if(v.companionHeart!=null&&(!Number.isInteger(v.companionHeart.nest)||v.companionHeart.nest<0||v.companionHeart.nest>=NESTS.length||!Number.isFinite(v.companionHeart.t)||v.companionHeart.t<=0||v.companionHeart.t>1.15))return false;
  if(v.bonusCompanions!==undefined&&(!Number.isInteger(v.bonusCompanions)||v.bonusCompanions<0||v.bonusCompanions>CROSSING_STAGES))return false;
  if(v.stageTransition!=null&&(!Number.isInteger(v.stageTransition.stage)||v.stageTransition.stage!==v.stage-1||v.stageTransition.stage<1||!Number.isFinite(v.stageTransition.time)||!Number.isFinite(v.stageTransition.t)||v.stageTransition.t<=0||v.stageTransition.t>.72||!Array.isArray(v.stageTransition.filled)||v.stageTransition.filled.length!==NESTS.length||v.stageTransition.filled.some(n=>!Number.isInteger(n)||n<0||n>=NESTS.length)||!Array.isArray(v.stageTransition.bugs)||v.stageTransition.bugs.length>8))return false;
  ({mode,stage,score,lives,x,row,clock,time,hop,fromX,fromRow,freeze,noticeTime,maxAdvance,age,facing,bonusHomes}=v);
  resetCompanion();stageTransition=v.stageTransition?JSON.parse(JSON.stringify(v.stageTransition)):null;companion=v.companion?{...v.companion}:null;companionAttempts=v.companionAttempts??0;nextCompanion=v.nextCompanion??nextCompanion;companionHeart=v.companionHeart?{...v.companionHeart}:null;bonusCompanions=v.bonusCompanions??0;
  bonusBugs=Number.isInteger(v.bonusBugs)&&v.bonusBugs>=0?v.bonusBugs:0;resetBugs();if(v.bugs)bugs=v.bugs.map(b=>({...b}));
  tongue=v.tongue||0;tongueFacing=v.tongueFacing||facing;tongueHit=!!v.tongueHit;freezeReason=freeze&&v.notice==='WATCH THE ROAD'?'car':['water','home','other','car'].includes(v.freezeReason)?v.freezeReason:(freeze&&['SPLASH!','MIND THE CURRENT'].includes(v.notice)?'water':'');best=Math.max(best,v.best,score);filled=[...v.filled];notice=typeof v.notice==='string'?v.notice.slice(0,32):'';random=rng(v.rng);fx=[];dirHeld='';repeat=0;lastAction=false;trafficCue=0;stopAmbience();emit();return true;
 }
 function drawStageTransition(){
  const tr=stageTransition,raw=1-tr.t/.72,ease=raw*raw*(3-2*raw),shift=Math.round(ROWS*TH*ease);
  const current={stage,time,filled,bugs,companion,companionHeart};
  rect(0,0,384,216,'#121f2a');rect(OX-4,OY-4,BW+8,ROWS*TH+8,'#152a31');
  c.save();c.beginPath();c.rect(OX,OY,BW,ROWS*TH);c.clip();
  // The next street arrives from above; the completed homes travel down and
  // behind the player. Both scenes stay at the exact native board scale.
  c.save();c.translate(0,shift);c.beginPath();c.rect(OX,OY,BW,ROWS*TH);c.clip();
  stage=tr.stage;time=tr.time;filled=tr.filled;bugs=tr.bugs;companion=null;companionHeart=tr.heart?{...tr.heart,t:Math.max(.25,tr.t)}:null;drawBoard(true);
  c.restore();
  ({stage,time,filled,bugs,companion,companionHeart}=current);
  c.save();c.translate(0,shift-ROWS*TH);c.beginPath();c.rect(OX,OY,BW,ROWS*TH);c.clip();drawBoard(true);drawFrog(OX+6.5*TW,OY+10*TH+TH/2,2,'up');c.restore();c.restore();
  drawHUD();
 }
 function draw(){if(!c)return;c.imageSmoothingEnabled=false;if(mode==='title'){drawArcadeTitleArt(c,'frog-crossing',age);return true;}if(stageTransition){drawStageTransition();if(mode==='playing')return;}else drawBoard();if(mode!=='playing'&&!(mode==='lost'&&freezeReason==='car'&&freeze>0)){rect(54,59,276,99,'#102a2f');rect(57,62,270,93,'#2d5145');rect(60,65,264,87,'#172e30');const title=mode==='title'?'FROG CROSSING':mode==='paused'?'PAUSED':mode==='won'?'ALL NESTS SAFE!':'GAME OVER';text(title,192,74,'#cceaa1',20,'center');text(mode==='title'?'HOP WITH DIRECTIONS - A CATCHES BUGS':mode==='paused'?'CONTINUE YOUR CROSSING':'SCORE '+score,192,100,'#f1bf7d',8,'center');text(mode==='title'?'5 STAGES - 3 LIVES':mode==='lost'?'TRY THE CROSSING AGAIN':'BEST '+best,192,113,'#a4c4b0',9,'center');if(mode!=='title')text(mode==='paused'?'PRESS START TO RESUME':'PRESS START TO PLAY AGAIN',192,138,'#d5f0b3',10,'center');}}
 function dispose(){stopAmbience();done=true;c=null;fx=[];bugs=[];}
 return Object.freeze({getState:state,start,restart,continueRun,setPaused,update,draw,dispose,exportSave,importSave,inspect:()=>({x,row,time,hop,freeze,filled:[...filled],notice,freezeReason,tongue,tongueFacing,companion:companion?{...companion}:null,companionHeart:companionHeart?{...companionHeart}:null,stageTransition:stageTransition?{stage:stageTransition.stage,t:stageTransition.t}:null,bugs:bugs.map(b=>({...b,...bugPosition(b)})),particles:fx.map(p=>({...p})),objects:crossingLaneObjects(CROSSING_LANES[row],row,time,stage)})});
}
