/**
 * Ironwood Siege, Wildbound's original belt-scroll arcade adventure.
 * Adapted actor proximity and NPC pursuit from YokosukaJS physics.js/directors.js
 * (c) 2018 Allen Ussher, MIT, commit e5c2af9037d0ad3af88e1807aeb0b340c0809ddb.
 * Full notice: docs/licenses/FELIX-ARCADE-IRONWOOD-SIEGE-MIT.txt.
 * No upstream graphics, audio, branding or other assets included.
 */
import * as art from './felix-arcade-sprite-art.mjs';
export const IRONWOOD_WIDTH=384, IRONWOOD_HEIGHT=216;
const W=384,H=216,MIN_Y=128,MAX_Y=194,ARENA=448,MAX_STEP=1/60;
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),px=Math.round;
const choose=(rng,a)=>a[Math.min(a.length-1,Math.floor(rng()*a.length))];
const rng=seed=>{let n=(Number(seed)||0x14c72038)>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;}};
/** Adapted YokosukaJS f_ActorsTouching: enabled actors, self exclusion,
 * Euclidean distance on the ground; squash depth to respect belt rows. */
export function ironwoodContacts(actors){
 const result=new Map();
 actors.filter(a=>a.enabled!==false).forEach(actor=>{
  const touching=[];
  actors.filter(a=>a.enabled!==false).forEach(other=>{
   if(other.id===actor.id)return;
   const xd=(actor.x-other.x)**2,yd=((actor.y-other.y)*1.75)**2;
   if(Math.sqrt(xd+yd)<(actor.radius??9)+(other.radius??9))touching.push(other.id);
  });
  result.set(actor.id,touching);
 });
 return result;
}
/** Adaptation of YokosukaJS director's offset target, deadband and independent
 * ground-plane direction requests. Stable side slots replace its screen halves. */
export function ironwoodPursuit(actor,target,side,reach=22,deadband=3){
 const tx=target.x+side*reach,ty=target.y;
 const dx=tx-actor.x,dy=ty-actor.y;
 const x=Math.abs(dx)>deadband?Math.sign(dx):0;
 const y=Math.abs(dy)>deadband?Math.sign(dy):0;
 const len=Math.hypot(x,y)||1;return {x:x/len,y:y/len};
}
export function ironwoodMove(input={}){
 let x=Number(input.x)||0,y=Number(input.y)||0;
 if(!Number.isFinite(x)||!Number.isFinite(y))return {x:0,y:0};
 const m=Math.hypot(x,y);if(m<.1)return {x:0,y:0};const k=Math.min(1,m)/m;return {x:x*k,y:y*k};
}
const ENEMIES={
 skeleton:{name:'BONE GUARD',hp:37,speed:33,dmg:8,wind:.38,reach:23,score:100,scale:1.5,style:'melee'},
 zombie:{name:'SHAMBLER',hp:62,speed:22,dmg:11,wind:.64,reach:25,score:150,scale:1.65,style:'tank'},
 slime:{name:'MIRE OOZE',hp:24,speed:28,dmg:7,wind:.46,reach:19,score:80,scale:1.45,style:'melee'},
 bat:{name:'DUSKBAT',hp:23,speed:43,dmg:6,wind:.28,reach:22,score:90,scale:1.25,style:'pounce'},
 spider:{name:'THORN SPIDER',hp:37,speed:38,dmg:9,wind:.30,reach:27,score:135,scale:1.4,style:'pounce'},
 wolf:{name:'BRAMBLE WOLF',hp:43,speed:47,dmg:12,wind:.37,reach:33,score:150,scale:1.6,style:'pounce'},
 ghost:{name:'RUIN WRAITH',hp:45,speed:29,dmg:11,wind:.54,reach:28,score:160,scale:1.5,style:'melee'},
 imp:{name:'EMBER IMP',hp:34,speed:30,dmg:9,wind:.56,reach:90,score:175,scale:1.4,style:'ranged'},
 werewolf:{name:'MOON RAIDER',hp:85,speed:38,dmg:15,wind:.45,reach:30,score:260,scale:1.9,style:'pounce'},
 skeleton_wizard:{name:'ASH MAGUS',hp:64,speed:24,dmg:12,wind:.8,reach:100,score:275,scale:1.6,style:'ranged'},
 tree_ent:{name:'ROOT WARDEN',hp:123,speed:17,dmg:17,wind:.86,reach:35,score:360,scale:2.25,style:'tank'},
 golem:{name:'IRONWOOD KING',hp:660,speed:25,dmg:21,wind:.95,reach:38,score:1500,scale:2.9,style:'boss'},
 beholder:{name:'GATEKEEPER',hp:120,speed:24,dmg:15,wind:.75,reach:80,score:450,scale:2,style:'ranged'},
};
export const IRONWOOD_STAGES=Object.freeze([
 {title:'01  BRAMBLE ROAD',sub:'Break the bone patrol',palette:['#223c38','#335546','#53745a','#2b4539','#7d7850','#a18a5a'],waves:[['skeleton','skeleton','slime'],['zombie','skeleton','bat']]},
 {title:'02  RUINED CROSSING',sub:'Clear the cursed ruins',palette:['#293640','#47565b','#70756c','#354447','#89806b','#b19a73'],waves:[['spider','wolf','ghost'],['imp','zombie','wolf']]},
 {title:'03  ROOTS OF NIGHT',sub:'Cut through the wardens',palette:['#252c3e','#414158','#5f5366','#383940','#76665e','#99846c'],waves:[['werewolf','skeleton_wizard','skeleton'],['tree_ent','ghost','spider']]},
 {title:'04  IRONWOOD KEEP',sub:'Defeat the Ironwood King',palette:['#33283c','#534052','#80605c','#4c3a40','#8b6f5f','#c39a6a'],waves:[['beholder','werewolf','imp'],['golem']]},
].map(Object.freeze));
const ATTACKS=[
 {time:.29,active:.105,damage:18,reach:37,depth:18,knock:37},
 {time:.32,active:.12,damage:22,reach:42,depth:19,knock:50},
 {time:.43,active:.15,damage:34,reach:46,depth:22,knock:94},
];
const MOTION={heavy:{time:.57,active:.22,damage:43,reach:50,depth:30,knock:105},dodge:{time:.4,active:.18,damage:24,reach:29,depth:19,knock:62}};
function rect(ctx,x,y,w,h,c){if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(px(x),px(y),Math.max(1,px(w)),Math.max(1,px(h)));}
function label(ctx,s,x,y,color='#eee2b0',size=8,align='left'){
 ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='top';ctx.fillStyle='#171e20';ctx.fillText(s,px(x)+1,px(y)+1);ctx.fillStyle=color;ctx.fillText(s,px(x),px(y));
}
function ellipse(ctx,x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(px(x),px(y),Math.max(1,rx),Math.max(1,ry),0,0,Math.PI*2);ctx.fill();}
function line(ctx,x,y,x2,y2,c,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(px(x)+.5,px(y)+.5);ctx.lineTo(px(x2)+.5,px(y2)+.5);ctx.stroke();}
function actorFallback(ctx,id,x,y,dir,scale,flash){
 const colors={hero:'#8bb56c',skeleton:'#d8cfab',zombie:'#75916f',slime:'#78c77d',bat:'#80769c',spider:'#94695b',wolf:'#b0a18e',ghost:'#a0caec',imp:'#d97458',werewolf:'#936f50',skeleton_wizard:'#a78ecc',tree_ent:'#7e9e51',golem:'#7c8592',beholder:'#d39374'};
 const c=flash?'#fff4cd':colors[id]||'#b7bd9d',s=scale;
 rect(ctx,x-5*s,y-19*s,10*s,9*s,'#25252e');rect(ctx,x-4*s,y-18*s,8*s,6*s,c);rect(ctx,x-4*s,y-10*s,8*s,7*s,c);
 rect(ctx,x-5*s,y-3*s,4*s,3*s,'#25252e');rect(ctx,x+1*s,y-3*s,4*s,3*s,'#25252e');rect(ctx,x+(dir===6?2:-3)*s,y-16*s,2*s,2*s,'#f8ebbc');
}
export function createIronwoodSiegeGame({canvas=null,seed=0x14c72038,highScore=0,onStateChange=null,onHighScore=null,assets=null,rules={}}={}){
 const initialSeed=Number(seed)||0x14c72038;
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 let atlas=assets?.atlas||assets?.sprites||null,tiles=assets?.terrain||null,disposed=false;
 const pending=[];if(!atlas&&canvas)pending.push(art.loadArcadeSpriteAtlas().then(v=>{if(!disposed)atlas=v;}));
 if(!tiles&&canvas)pending.push(art.loadArcadeTerrainAtlas().then(v=>{if(!disposed)tiles=v;}));
 const assetsReady=Promise.allSettled(pending);
 const stageData=rules.stages||IRONWOOD_STAGES;
 let random=rng(initialSeed),mode='title',player=null,enemies=[],drops=[],bolts=[],fx=[],corpses=[],time=0,score=0,kills=0,high=Math.max(0,Math.floor(Number(highScore)||0)),stage=0,wave=0,gateOpen=false,waveClock=0,camera=0,shake=0,hitStop=0,uid=0,banner=0,attract=0,stateSig='',wasX=false,buffer=0,pendingX=0;
 let terrain=[];function buildTerrain(){
  terrain=stageData.map((s,i)=>{const rr=rng(initialSeed+i*7919),data=[];
   for(let n=0;n<120;n++)data.push({x:i*ARENA+rr()*ARENA,y:114+rr()*93,k:Math.floor(rr()*8),size:1+Math.floor(rr()*3)});
   return data;
  });
 }buildTerrain();
 function getState(){
  const boss=enemies.find(e=>e.type==='golem');
  return {title:'IRONWOOD SIEGE',mode,score,highScore:high,time,kills,stage:stage+1,totalStages:stageData.length,wave:wave+1,totalWaves:stageData[stage]?.waves.length||2,waveName:stageData[stage]?.title||'IRONWOOD KEEP',hp:player?.hp??100,maxHp:100,gateOpen,bossHp:boss?.hp||0,bossMaxHp:boss?.maxHp||0,energy:player?Math.round(player.stamina):100,level:stage+1};
 }
 function snapshot(){return {state:getState(),player:player?{...player,attack:player.attack?{...player.attack,hit:[...player.attack.hit]}:null}:null,enemies:enemies.map(e=>({...e})),drops:drops.map(e=>({...e})),camera,hitStop,bolts:bolts.map(e=>({...e}))};}
 function notify(force=false){if(disposed||!onStateChange)return;const s=getState(),sig=JSON.stringify([s.mode,s.stage,s.wave,s.score,s.hp,s.kills,s.gateOpen,s.bossHp,Math.floor(s.time),s.energy]);if(force||sig!==stateSig){stateSig=sig;onStateChange(s);}}
 function spawn(type,index,count){
  const d=ENEMIES[type]||ENEMIES.skeleton,start=stage*ARENA;
  const fromLeft=wave>0&&index===0&&type!=='golem';const x=fromLeft?start+27:Math.min(start+ARENA-26,player.x+135+index*32);
  enemies.push({id:++uid,type,x,y:MIN_Y+12+(index*23+Math.floor(random()*10))%(MAX_Y-MIN_Y-12),radius:10*d.scale/1.5,hp:d.hp,maxHp:d.hp,dir:fromLeft?1:-1,slot:fromLeft?-1:1,phase:'approach',timer:.5+index*.31,cd:.6+index*.34,flash:0,stun:0,kx:0,ky:0,moving:false,anim:random()*2,attackHit:false});
 }
 function spawnWave(){const list=stageData[stage].waves[wave];enemies=[];for(let i=0;i<list.length;i++)spawn(list[i],i,list.length);waveClock=0;banner=1.8;}
 function start(newSeed=initialSeed){
  if(disposed)return false;random=rng(newSeed);mode='playing';player={id:0,x:55,y:166,radius:11,hp:100,dir:1,stamina:100,inv:0,attack:null,combo:0,comboWindow:0,heavyCd:0,dodgeCd:0,hurt:0,moving:false,anim:0,kx:0,ky:0};
  enemies=[];drops=[];bolts=[];fx=[];corpses=[];time=score=kills=stage=wave=camera=hitStop=shake=buffer=pendingX=uid=0;gateOpen=false;waveClock=0;wasX=false;banner=2.6;spawnWave();notify(true);return true;
 }
 function restart(){return start(initialSeed);}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){mode='paused';notify(true);return true;}if(!v&&mode==='paused'){mode='playing';wasX=false;notify(true);return true;}return false;}
 function finish(win){if(mode==='won'||mode==='lost')return;mode=win?'won':'lost';if(win)score+=1000+Math.round(player.hp)*10;high=Math.max(high,score);onHighScore?.({score,highScore:high,won:win,time});notify(true);}
 function effect(x,y,c,count=8,kind='spark'){
  for(let i=0;i<count&&fx.length<120;i++){const angle=random()*Math.PI*2,speed=32+random()*95;fx.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.18+random()*.24,max:.45,c,kind});}
 }
 function floating(x,y,value,c){if(fx.length<120)fx.push({x,y,vx:0,vy:-30,life:.7,max:.7,c,kind:'text',value:String(value)});}
 function hitEnemy(e,move){
  if(e.hp<=0||move.hit.has(e.id))return;move.hit.add(e.id);
  const d=ENEMIES[e.type],amount=move.damage,boss=e.type==='golem';e.hp=Math.max(0,e.hp-amount);e.stun=boss?0:.22;e.flash=.18;
  const dir=Math.sign(e.x-player.x)||player.dir;e.kx=dir*move.knock*(e.type==='golem'?.18:1);e.ky=Math.sign(e.y-player.y)*move.knock*.19;if(!boss){e.phase='approach';e.cd=Math.max(e.cd,.34);e.timer=.12;}
  score+=10;hitStop=Math.max(hitStop,move.kind==='heavy'||move.combo===2?.073:.043);shake=Math.max(shake,move.kind==='heavy'?4:2);
  effect(e.x,e.y-18*d.scale,'#f4dc8b',move.kind==='heavy'?14:7);floating(e.x,e.y-27*d.scale,amount,'#ffe4a0');
  if(e.hp<=0){
   kills++;score+=d.score;corpses.push({...e,life:.7});effect(e.x,e.y-8,'#95bc83',10);
   // A defeated heavy foe or every third kill leaves useful loot; guaranteed
   // tonic after each stage makes every remaining encounter recoverable.
   if(e.type!=='golem'&&(kills%3===0||d.style==='tank'||d.style==='boss'))drops.push({x:e.x,y:e.y,kind:'heal',life:30});
   else drops.push({x:e.x,y:e.y,kind:'coin',life:22});
  }
  high=Math.max(high,score);
 }
 function hurt(amount,sourceX){
  if(player.inv>0||mode!=='playing')return false;player.hp=Math.max(0,player.hp-amount);player.inv=.82;player.hurt=.27;player.attack=null;player.combo=0;player.kx=(Math.sign(player.x-sourceX)||-player.dir)*72;shake=4;hitStop=.065;effect(player.x,player.y-18,'#fd9580',10);floating(player.x,player.y-38,'-'+amount,'#ffc2a3');if(player.hp<=0)finish(false);return true;
 }
 function startAttack(kind,v){
  const p=player;if(p.attack||p.hurt>0)return false;
  if(kind==='dodge'){
   if(p.stamina<18||p.dodgeCd>0)return false;p.stamina-=18;p.dodgeCd=.85;p.inv=.48;const vx=v.x||0,vy=v.y||0;if(Math.abs(vx)>.1)p.dir=Math.sign(vx);
   p.attack={...MOTION.dodge,kind,elapsed:0,hit:new Set(),vx,vy,combo:-1};p.combo=0;p.comboWindow=0;effect(p.x,p.y,'#beae83',6,'dust');return true;
  }
  if(kind==='heavy'){
   if(p.stamina<28||p.heavyCd>0)return false;p.stamina-=28;p.heavyCd=1.35;p.inv=.32;p.attack={...MOTION.heavy,kind,elapsed:0,hit:new Set(),combo:-1};p.combo=0;p.comboWindow=0;return true;
  }
  const i=p.comboWindow>0?p.combo:0;p.attack={...ATTACKS[i],kind:'light',elapsed:0,hit:new Set(),combo:i};p.combo=(i+1)%3;p.comboWindow=1;return true;
 }
 function checkAttack(move){
  if(move.elapsed<move.active||move.elapsed>move.active+.095)return;
  for(const e of enemies){
   if(e.hp<=0)continue;const dx=e.x-player.x,dy=Math.abs(e.y-player.y);
   const facing=move.kind==='heavy'||move.kind==='dodge'||dx*player.dir>=-8;
   if(facing&&Math.abs(dx)<=move.reach+e.radius*.35&&dy<=move.depth)hitEnemy(e,move);
  }
 }
 function step(dt,input){
  if(mode!=='playing')return;attract+=dt;
  if(hitStop>0){hitStop=Math.max(0,hitStop-dt);return;}
  time+=dt;const p=player,v=ironwoodMove(input),A=!!(input.fire||input.action),xEdge=pendingX>0;pendingX=Math.max(0,pendingX-dt);
  p.inv=Math.max(0,p.inv-dt);p.hurt=Math.max(0,p.hurt-dt);p.heavyCd=Math.max(0,p.heavyCd-dt);p.dodgeCd=Math.max(0,p.dodgeCd-dt);p.comboWindow=Math.max(0,p.comboWindow-dt);
  p.stamina=Math.min(100,p.stamina+dt*22);if(A)buffer=.19;else buffer=Math.max(0,buffer-dt);
  if(p.hurt===0&&!p.attack&&Math.abs(v.x)>.1)p.dir=Math.sign(v.x);
  if(xEdge){
   const moving=Math.hypot(v.x,v.y)>.1;
   if(!p.attack){if(startAttack(moving?'dodge':'heavy',v))pendingX=0;}
   else if(p.attack.kind==='light'&&p.attack.elapsed>p.attack.active+.035){p.attack=null;if(startAttack(moving?'dodge':'heavy',v))pendingX=0;}
  }
  if(!p.attack&&p.hurt===0&&buffer>0){startAttack('light',v);buffer=0;}
  let walk=1;p.moving=false;
  if(p.attack){const m=p.attack;m.elapsed+=dt;walk=m.kind==='dodge'?0:m.kind==='heavy'?.05:.14;
   if(m.kind==='dodge'){const pace=175*(1-.47*m.elapsed/m.time);p.x+=m.vx*pace*dt;p.y+=m.vy*pace*.69*dt;if(random()<.45)effect(p.x,p.y,'#b4ac8a',1,'dust');}
   else if(m.kind==='light'&&m.elapsed<m.active)p.x+=p.dir*10*dt;
   checkAttack(m);if(m.elapsed>=m.time)p.attack=null;
  }
  if(p.hurt>0)walk=0;
  if(walk>0){p.x+=v.x*80*dt*walk;p.y+=v.y*58*dt*walk;p.moving=Math.hypot(v.x,v.y)>.1&&walk>.4;}
  p.x+=p.kx*dt;p.ky=0;p.kx*=Math.max(0,1-11*dt);p.anim+=dt;
  const left=stage*ARENA+15,right=(stage+1)*ARENA-17;
  p.x=clamp(p.x,left,gateOpen&&stage<stageData.length-1?right+38:right);p.y=clamp(p.y,MIN_Y,MAX_Y);
  const contact=ironwoodContacts([p,...enemies.filter(e=>e.hp>0)]);
  for(const e of enemies){
   if(e.hp<=0)continue;
   const d=ENEMIES[e.type];e.anim+=dt;e.flash=Math.max(0,e.flash-dt);e.cd=Math.max(0,e.cd-dt);e.stun=Math.max(0,e.stun-dt);e.moving=false;
   e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=Math.max(0,1-dt*8);e.ky*=Math.max(0,1-dt*8);
   if(e.stun<=0){
    const dx=p.x-e.x,dy=p.y-e.y,dist=Math.hypot(dx,dy*1.65);
    if(e.phase==='approach'){
     e.dir=Math.sign(dx)||e.dir;
     // Retain upstream target offset and axis deadband while allowing ranged
     // enemies to keep distance and melee enemies to surround the Explorer.
     let optimal=d.style==='ranged'?64:d.reach-5;const mv=ironwoodPursuit(e,p,e.x<p.x?-1:1,optimal,4);
     if(dist>d.reach-4||Math.abs(dy)>11){e.x+=mv.x*d.speed*dt;e.y+=mv.y*d.speed*.75*dt;e.moving=true;}
     else if(e.cd<=0){e.phase='windup';e.timer=d.wind*(e.type==='golem'&&e.hp<e.maxHp*.46?.66:1);e.attackHit=false;e.targetX=p.x;e.targetY=p.y;}
    }else if(e.phase==='windup'){
     e.timer-=dt;
     if(e.timer<=0){
      e.phase='strike';e.timer=d.style==='pounce'?.23:d.style==='boss'?.27:.14;
      if(d.style==='ranged'){const angle=Math.atan2((e.targetY-e.y)*1.4,e.targetX-e.x);bolts.push({x:e.x,y:e.y,vx:Math.cos(angle)*97,vy:Math.sin(angle)*69,life:1.65,damage:d.dmg,color:e.type==='imp'?'#ff9662':'#d0adfc'});e.attackHit=true;}
      else if(d.style==='boss'){effect(e.x,e.y,'#e7b677',24,'dust');shake=4;if(e.hp<e.maxHp*.46){const aim=Math.sign(e.targetX-e.x)||e.dir;for(const lane of [-1,0,1])bolts.push({x:e.x,y:e.y+lane*10,vx:aim*115,vy:lane*18,life:1.2,damage:13,color:'#f7ae71'});}}
     }
    }else if(e.phase==='strike'){
     if(d.style==='pounce')e.x+=e.dir*d.speed*2.4*dt;
     if(!e.attackHit&&Math.abs(p.x-e.x)<=d.reach+5&&Math.abs(p.y-e.y)<(d.style==='boss'?30:15)&&(d.style==='boss'||(p.x-e.x)*e.dir>=-9)){hurt(d.dmg,e.x);e.attackHit=true;}
     e.timer-=dt;if(e.timer<=0){e.phase='recover';e.timer=d.style==='boss'?.74:.52;}
    }else{e.timer-=dt;if(e.timer<=0){e.phase='approach';e.cd=.75+random()*.65;}}
   }
   for(const id of contact.get(e.id)||[]){if(id===0)continue;const other=enemies.find(o=>o.id===id);if(!other)continue;const ddx=e.x-other.x,ddy=e.y-other.y;if(Math.abs(ddx)+Math.abs(ddy)>.1){e.x+=Math.sign(ddx)*8*dt;e.y+=Math.sign(ddy)*5*dt;}}
   e.x=clamp(e.x,left,right);e.y=clamp(e.y,MIN_Y,MAX_Y);
  }
  enemies=enemies.filter(e=>e.hp>0);
  for(const b of bolts){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;if(Math.abs(b.x-p.x)<10&&Math.abs(b.y-p.y)<10){hurt(b.damage,b.x-b.vx*.1);b.life=0;effect(b.x,b.y-8,b.color,5);}}
  bolts=bolts.filter(b=>b.life>0&&b.x>left&&b.x<right&&b.y>MIN_Y-5&&b.y<MAX_Y+5);
  for(const d of drops){d.life-=dt;if(Math.abs(d.x-p.x)<17&&Math.abs(d.y-p.y)<13){d.life=0;if(d.kind==='heal'){p.hp=Math.min(100,p.hp+28);floating(p.x,p.y-32,'+28','#b7f2b0');}else{score+=45;high=Math.max(high,score);floating(p.x,p.y-30,'+45','#ffdd8d');}effect(d.x,d.y-3,'#e8d78e',7);}}
  drops=drops.filter(d=>d.life>0);
  for(const f of fx){f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.kind!=='text')f.vy+=65*dt;}fx=fx.filter(f=>f.life>0);for(const c of corpses)c.life-=dt;corpses=corpses.filter(c=>c.life>0);
  shake=Math.max(0,shake-dt*18);banner=Math.max(0,banner-dt);
  if(mode!=='playing')return;
  if(enemies.length===0&&!gateOpen){
   waveClock+=dt;
   if(waveClock>1.1){if(wave+1<stageData[stage].waves.length){wave++;spawnWave();}
    else if(stage===stageData.length-1){finish(true);}
    else{gateOpen=true;bolts=[];drops.push({x:right-20,y:166,kind:'heal',life:50});banner=2.5;}}
  }
  if(gateOpen&&mode==='playing'&&p.x>=right+27&&stage+1<stageData.length){
   stage++;wave=0;gateOpen=false;p.x=stage*ARENA+45;bolts=[];corpses=[];drops=[];spawnWave();banner=2.5;score+=300;high=Math.max(high,score);
  }
  const worldMax=stageData.length*ARENA-W;
  const desired=clamp(p.x-145,0,Math.max(0,worldMax));camera+=(desired-camera)*Math.min(1,dt*6);
 }
 function update(dt,input={}){
  if(disposed)return false;dt=clamp(Number(dt)||0,0,.125);
  if(mode==='title'){attract+=dt;return true;}if(mode!=='playing')return false;
  // Host can call at any refresh rate; never step combat by more than 1/60s.
  // X edge kept through all substeps; A hold may naturally buffer the combo.
  const X=!!input.secondary;if(X&&!wasX)pendingX=.18;wasX=X;
  while(dt>0.000001&&mode==='playing'){const d=Math.min(MAX_STEP,dt);step(d,input);dt-=d;}
  notify();return true;
 }
const GLYPHS={
 'A':['01110','10001','10001','11111','10001','10001','10001'],'B':['11110','10001','10001','11110','10001','10001','11110'],
 'C':['01111','10000','10000','10000','10000','10000','01111'],'D':['11110','10001','10001','10001','10001','10001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],'F':['11111','10000','10000','11110','10000','10000','10000'],
 'G':['01111','10000','10000','10111','10001','10001','01111'],'H':['10001','10001','10001','11111','10001','10001','10001'],
 'I':['111','010','010','010','010','010','111'],'J':['00111','00010','00010','00010','10010','10010','01100'],
 'K':['10001','10010','10100','11000','10100','10010','10001'],'L':['10000','10000','10000','10000','10000','10000','11111'],
 'M':['10001','11011','10101','10101','10001','10001','10001'],'N':['10001','11001','10101','10011','10001','10001','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],'P':['11110','10001','10001','11110','10000','10000','10000'],
 'Q':['01110','10001','10001','10001','10101','10010','01101'],'R':['11110','10001','10001','11110','10100','10010','10001'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['10001','10001','10001','10001','10001','10001','01110'],'V':['10001','10001','10001','10001','10001','01010','00100'],
 'W':['10001','10001','10001','10101','10101','11011','10001'],'X':['10001','10001','01010','00100','01010','10001','10001'],
 'Y':['10001','10001','01010','00100','00100','00100','00100'],'Z':['11111','00001','00010','00100','01000','10000','11111'],
 '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],
 '2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],
 '6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
 ':':['0','1','1','0','1','1','0'],'/':['00001','00001','00010','00100','01000','10000','10000'],
 '-':['000','000','000','111','000','000','000'],'+':['000','010','010','111','010','010','000'],
 '.':['0','0','0','0','0','1','1'],'!':['1','1','1','1','1','0','1'],'?':['11110','00001','00001','00110','00100','00000','00100'],
 ' ':['000','000','000','000','000','000','000'],"'":['1','1','0','0','0','0','0'],'%':['11001','11010','00010','00100','01000','01011','10011']};
function textWidth(str,size=1){return [...String(str).toUpperCase()].reduce((w,c)=>w+((GLYPHS[c]||GLYPHS['?'])[0].length+1)*size,0)-size}
function pixText(ctx,str,x,y,color='#f2eccb',size=1,align='left'){
 str=String(str).toUpperCase();if(align==='center')x-=textWidth(str,size)/2;if(align==='right')x-=textWidth(str,size);x=px(x);y=px(y);
 ctx.fillStyle=color;for(const c of str){const g=GLYPHS[c]||GLYPHS['?'];for(let r=0;r<7;r++)for(let k=0;k<g[r].length;k++)if(g[r][k]==='1')ctx.fillRect(x+k*size,y+r*size,size,size);x+=(g[0].length+1)*size}
}
 function polygon(points,c){ctx.beginPath();ctx.moveTo(px(points[0][0]),px(points[0][1]));for(const [x,y] of points.slice(1))ctx.lineTo(px(x),px(y));ctx.closePath();ctx.fillStyle=c;ctx.fill();}
 function tree(x,y,s,shade,foliage,detail){
  // Hand-stepped irregular tiers and little highlight clusters give the pine
  // a pixel-art canopy rather than a flat triangular icon.
  rect(ctx,x-4*s,y-40*s,8*s,40*s,shade);rect(ctx,x-1*s,y-37*s,2*s,36*s,detail);
  polygon([[x-7*s,y-3*s],[x-2*s,y-12*s],[x+1*s,y-17*s],[x+4*s,y-12*s],[x+9*s,y-3*s]],shade);
  polygon([[x-25*s,y-13*s],[x-17*s,y-21*s],[x-22*s,y-21*s],[x-12*s,y-31*s],[x-17*s,y-31*s],[x-7*s,y-43*s],[x-12*s,y-43*s],[x-4*s,y-54*s],[x-7*s,y-54*s],[x,y-73*s],[x+7*s,y-53*s],[x+4*s,y-53*s],[x+13*s,y-41*s],[x+7*s,y-41*s],[x+20*s,y-29*s],[x+13*s,y-27*s],[x+26*s,y-15*s],[x+16*s,y-12*s],[x+8*s,y-12*s],[x+4*s,y-9*s],[x-8*s,y-13*s]],foliage);
  // Scumbled clusters are anchored to each canopy and remain stationary.
  for(let n=0;n<8;n++){
   const yy=y-(20+n*5.5)*s,wide=(24-n*2.35)*s;
   rect(ctx,x-wide+((n*7)%5)*s,yy,Math.max(2,wide*.65),2*s,detail);
   rect(ctx,x-wide*.62,yy-2*s,Math.max(2,wide*.29),2*s,detail);
   rect(ctx,x+wide*.16,yy+4*s,Math.max(2,wide*.37),2*s,shade);
  }
  rect(ctx,x-10*s,y-1*s,20*s,2*s,shade);
 }
 function ruin(x,y,s,shade,light){
  polygon([[x,y],[x,y-51*s],[x+6*s,y-51*s],[x+6*s,y-61*s],[x+19*s,y-61*s],[x+19*s,y-49*s],[x+29*s,y-49*s],[x+29*s,y]],shade);
  rect(ctx,x+2*s,y-50*s,3*s,47*s,light);for(let v=0;v<5;v++){rect(ctx,x+5*s,y-8*s-v*9*s,22*s,1*s,light);rect(ctx,x+10*s+(v%2)*8*s,y-8*s-v*9*s,1*s,8*s,light);}
 }
 function background(cam,st){
  const data=stageData[Math.min(stageData.length-1,st)]||IRONWOOD_STAGES[st%4],colors=data.palette||IRONWOOD_STAGES[st%4].palette;
  const [sky,mist,hill,shadow,earth,path]=colors;
  rect(ctx,0,0,W,H,sky);
  for(let i=0;i<10;i++)rect(ctx,0,30+i*7,W,7,i<4?sky:i<7?mist:hill);
  // Strata, a round pixel moon and an ever-moving silhouette ridge.
  const moonX=285-(cam*.027)%180;ellipse(ctx,moonX,52,20,20,st>=2?'#d9aa92':'#e3c78c');
  for(const [dx,dy,sz] of [[-9,-6,4],[4,-11,3],[9,3,5],[-3,10,3]]){rect(ctx,moonX+dx,52+dy,sz,2,st>=2?'#c29386':'#cfb481');}
  for(let j=-1;j<8;j++){
   const x=j*91-(cam*.12%91);const r=Math.sin(j*1.8+st)*10;
   polygon([[x-40,116],[x-29,98+r],[x-17,82+r],[x-8,85+r],[x+7,61+r],[x+20,43+r],[x+27,57+r],[x+32,55+r],[x+42,72+r],[x+55,74-r],[x+66,58-r],[x+78,77-r],[x+109,116]],mist);
   polygon([[x-37,116],[x-18,101+r],[x-9,92+r],[x+4,86+r],[x+12,71+r],[x+24,77+r],[x+37,90+r],[x+47,88+r],[x+64,84-r],[x+78,91-r],[x+105,116]],hill);
  }
  for(let j=-2;j<11;j++){
   const x=j*47-(cam*.37%47),s=.63+(j%3+3)%3*.13;
   if(st===1||st===3){ruin(x,118,s,shadow,mist);if(j%3===0)tree(x+20,119,s*.75,shadow,mist,hill);}
   else tree(x,119,s,shadow,mist,st===2?'#575064':hill);
  }
  // Near plane: native Wildbound Atlas pine, fern, fern/stone props between
  // parallax silhouettes. Everything is original game-owned art.
  for(let j=-1;j<9;j++){
   const x=j*58-(cam*.63%58),yy=112+((j*9+st*3)%7);
   if(st===1||st===3){
    ruin(x,yy,.65,shadow,hill);
    if(j%2===0){rect(ctx,x+8,yy-35,36,6,'#8a7b64');rect(ctx,x+8,yy-37,35,2,hill);rect(ctx,x+22,yy-35,5,6,shadow);}
    if(st===3&&j%3===1){rect(ctx,x+17,yy-59,20,59,shadow);rect(ctx,x+22,yy-54,9,15,'#2e2d39');rect(ctx,x+15,yy-61,24,6,hill);for(let q=0;q<3;q++)rect(ctx,x+16+q*9,yy-66,6,6,hill);rect(ctx,x+24,yy-26,4,11,'#be825e');}
   }else{
    tree(x,yy,.83+(j%2)*.18,'#263b32',shadow,hill);
    if(tiles&&j%3===1)art.drawArcadeTile(ctx,tiles,{id:st===0?'pine':'tree',x:x-13,y:yy-46,scale:3});
   }
   if(tiles)art.drawArcadeTile(ctx,tiles,{id:j%2?'fern':'bush',x:x-18,y:yy-14,scale:1.5});
  }
  rect(ctx,0,114,W,102,earth);
  // Ordered horizontal rows and staggered pixel highlights convey perspective
  // without busy repeating textures; the playable ground has a clear silhouette.
  for(let j=0;j<7;j++){const yy=114+j*14;rect(ctx,0,yy,W,j===0?4:1,j===0?shadow:'#645f4d');}
  rect(ctx,0,120,W,76,path);rect(ctx,0,121,W,2,'#cfaa76');rect(ctx,0,192,W,5,'#6d614d');rect(ctx,0,197,W,19,shadow);
  // Original lightly weathered track: scattered broad strokes and sandstone
  // seams, clipped to preserve readable combat lanes.
  for(let j=0;j<9;j++){const x=j*52-(cam%52),y=126+(j*19+st*7)%57;
   if(st===1||st===3){rect(ctx,x,y,34,1,'#9a866a');rect(ctx,x+7,y+12,29,1,'#b5a087');rect(ctx,x+8,y,1,5,'#9d896d');}
   else {rect(ctx,x,y,19,1,'#b89f73');rect(ctx,x+7,y+1,5,1,'#c4ad82');rect(ctx,x+31,y+8,11,1,'#8e7f5c');}
  }
  for(let k=0;k<stageData.length;k++){for(const d of terrain[k]){
   const sx=d.x-cam;if(sx<-20||sx>W+20)continue;
   if(d.y<124){if(tiles&&d.k===2)art.drawArcadeTile(ctx,tiles,{id:'moss_stones',x:sx,y:d.y-12,scale:1});else rect(ctx,sx,d.y,2+d.size,1,'#a29a6c');}
   else if(d.y<192){
    if(d.k===0)rect(ctx,sx,d.y,3+d.size*2,1,'#877554');
    else if(d.k===1)rect(ctx,sx,d.y,2+d.size,1,'#d1b187');
    else if(d.k===2){rect(ctx,sx,d.y,5,2,'#807360');rect(ctx,sx+1,d.y-1,4,1,'#c4b394');}
    else if(d.k===3&&d.y>181&&tiles)art.drawArcadeTile(ctx,tiles,{id:'sprigs',x:sx,y:d.y-13,scale:1});
    else if(d.k===4){rect(ctx,sx,d.y,1,2,'#8f805f');rect(ctx,sx+2,d.y+2,1,1,'#d0ae7f');}
   }else{rect(ctx,sx,d.y,2*d.size,2,'#708061');if(tiles&&d.k===4)art.drawArcadeTile(ctx,tiles,{id:'fern',x:sx,y:d.y-15,scale:1});}
  }}
  // Encounter boundary arch and rune lanterns. Turns verdigris after clearing.
  const gateX=(st+1)*ARENA-17-cam;if(st<stageData.length-1&&gateX>-25&&gateX<W+30){
   rect(ctx,gateX-4,104,8,92,'#554336');rect(ctx,gateX-3,104,3,92,'#a58f65');rect(ctx,gateX-7,106,14,5,'#e1c28b');
   if(!gateOpen){for(let k=0;k<5;k++)rect(ctx,gateX-11+k*5,118,3,74,'#544e44');rect(ctx,gateX-12,137,24,5,'#986a55');}
   else{rect(ctx,gateX-9,111,17,5,'#6ebd99');pixText(ctx,'GO >',gateX-8,89,'#d0f4ae',1,'center');}
  }
  const lamp=stage*ARENA+64-cam;
  if(tiles&&lamp>=-30&&lamp<W+20){art.drawArcadeTile(ctx,tiles,{id:'lantern',x:lamp,y:98,scale:1.5});}
 }
 function sprite(id,actor,cam,dead=false){
  const type=actor.type||'hero',d=ENEMIES[type],scale=d?.scale||1.75,x=actor.x-cam,y=actor.y;
  ellipse(ctx,x,y+1,9*scale,3.5,'#594d3c');if(!dead)ellipse(ctx,x,y,7*scale,2.4,'#4f4b3f');
  let action='idle',frame=Math.floor((actor.anim||attract)*4),flash=actor.flash>0;
  if(dead){action='death';frame=Math.floor((.7-actor.life)*6);ctx.globalAlpha=clamp(actor.life*3,0,1);}
  else if(actor.attack){action='attack';frame=Math.min(3,Math.floor(actor.attack.elapsed/actor.attack.time*4));}
  else if(actor.phase==='windup'){action='attack';frame=0;}
  else if(actor.phase==='strike'){action='attack';frame=2;}
  else if(actor.moving){action='walk';frame=Math.floor(actor.anim*10);}
  if(id==='hero'&&actor.hurt>0)flash=true;
  if(id==='hero'&&actor.inv>0&&Math.floor(actor.inv*22)%3===1)ctx.globalAlpha=.62;
  let direction=(actor.dir||1)>0?6:2;
  if(id==='hero'&&actor.attack?.kind==='dodge'&&Math.abs(actor.attack.vy)>Math.abs(actor.attack.vx))direction=actor.attack.vy>0?0:4;
  if(!dead&&actor.phase==='windup'){
   // Colored ground line and held first attack pose show timing and lane.
   ellipse(ctx,x,y,Math.max(8,actor.radius+3),4,'#aa744f');
   const span=d?.reach||22;line(ctx,x,y-1,x+(actor.dir||1)*span,y-1,'#f4c878');
   if(actor.type==='golem'){ellipse(ctx,x,y,29,10,'#bc754e');ellipse(ctx,x,y,23,7,'#e5aa68');}
  }
  const rendered=art.drawArcadeSprite(ctx,atlas,{id:type,x,y,direction,action,frame,scale,flash});
  if(!rendered)actorFallback(ctx,type,x,y,direction,scale,flash);
  ctx.globalAlpha=1;
  if(!dead&&d&&type!=='golem'&&actor.hp<actor.maxHp){const width=Math.max(15,22*scale);rect(ctx,x-width/2,y-32*scale,width,3,'#423039');rect(ctx,x-width/2+1,y-32*scale+1,(width-2)*actor.hp/actor.maxHp,1,'#e2a47f');}
  if(id==='hero'&&!dead){
   const f=actor.dir||1;const handX=x+f*10,handY=y-17;const m=actor.attack;
   if(m&&m.kind!=='dodge'){
    const t=clamp(m.elapsed/m.time,0,1),angle=(-1.25+t*2.7)*f;
    const tipX=handX+Math.cos(angle)*f*19,tipY=handY+Math.sin(angle)*19;
    if(m.elapsed>=m.active-.02&&m.elapsed<=m.active+.13){
     // Big asymmetric sweeping crescent, with an inner warm core.
     for(let j=0;j<8;j++){const q=-1.25+j*.32,rad=(m.kind==='heavy'?43:30)-j*.9,xx=x+f*Math.cos(q)*rad,yy=y-10+Math.sin(q)*rad*.62;rect(ctx,xx,yy,5,2,j<3?'#d0b772':'#fff0ae');}
     if(m.kind==='heavy'){for(let j=0;j<12;j++){const q=j*Math.PI/6;rect(ctx,x+Math.cos(q)*36,y-8+Math.sin(q)*18,5,2,j%2?'#e0b671':'#fff1b0');}}
    }
    line(ctx,handX,handY,tipX,tipY,'#392c30',4);line(ctx,handX,handY,tipX,tipY,'#f2e3b5',2);rect(ctx,handX-2,handY-1,5,3,'#a97241');
   }else{line(ctx,handX,handY,handX+f*8,handY+13,'#45353a',3);line(ctx,handX,handY,handX+f*8,handY+13,'#c9c6a5',1);}
  }
 }
 function dropSprite(d,cam){
  const x=d.x-cam,y=d.y,hop=2+Math.sin(time*5+d.x)*1.5;ellipse(ctx,x,y+1,5,2,'#58493a');
  if(d.kind==='heal'){rect(ctx,x-3,y-11-hop,6,9,'#4a3c42');rect(ctx,x-2,y-10-hop,4,7,'#dd7c83');rect(ctx,x-1,y-10-hop,2,5,'#f7ae98');rect(ctx,x-2,y-13-hop,4,3,'#e6d197');}
  else{ellipse(ctx,x,y-6-hop,4,5,'#755134');ellipse(ctx,x,y-6-hop,3,4,'#eac16e');rect(ctx,x-1,y-9-hop,1,5,'#fff0a2');}
 }
 function hud(){
  rect(ctx,0,0,W,30,'#17232b');rect(ctx,0,28,W,2,'#be9567');rect(ctx,7,5,12,17,'#56483b');rect(ctx,8,6,10,15,'#cdab76');
  if(atlas)art.drawArcadeSprite(ctx,atlas,{id:'hero',x:13,y:21,direction:0,action:'idle',frame:0,scale:.65});
  pixText(ctx,'EXPLORER',24,4,'#f0dfb3');rect(ctx,24,13,105,7,'#5c393c');rect(ctx,25,14,103*(player?.hp??100)/100,5,'#c96359');rect(ctx,25,14,103*(player?.hp??100)/100,1,'#f0ac86');
  pixText(ctx,'HP '+Math.ceil(player?.hp??100),132,13,'#f6d0a2');
  rect(ctx,24,22,105,3,'#34464b');rect(ctx,24,22,105*(player?.stamina??100)/100,3,'#82c5a5');
  pixText(ctx,'STAGE '+(stage+1)+'/'+stageData.length,190,5,'#efdaab');
  pixText(ctx,'SCORE '+String(score).padStart(6,'0'),376,5,'#ffe4a6',1,'right');
  pixText(ctx,'BEST '+String(high).padStart(6,'0'),376,17,'#a5b7b2',1,'right');
  if(mode==='playing'){
   const boss=enemies.find(e=>e.type==='golem');
   if(boss){rect(ctx,90,40,204,13,'#392e37');pixText(ctx,'IRONWOOD KING',192,42,'#f4d9aa',1,'center');rect(ctx,92,51,200,4,'#69474b');rect(ctx,92,51,200*boss.hp/boss.maxHp,4,'#de825e');}
   else pixText(ctx,'WAVE '+(wave+1)+'/'+stageData[stage].waves.length+'   FOES '+enemies.length,192,34,'#f6e6b4',1,'center');
  }
  rect(ctx,0,208,W,8,'#17232b');
  pixText(ctx,'A  COMBO   X  SWEEP / MOVE+X DODGE',192,208,'#d6dac0',1,'center');
 }
 function card(title,sub,footer){
  rect(ctx,50,54,284,108,'#17282c');rect(ctx,52,56,280,104,'#c5a36e');rect(ctx,54,58,276,100,'#24403d');
  rect(ctx,60,64,264,88,'#203431');for(const xx of [60,319])for(const yy of [64,147])rect(ctx,xx,yy,5,5,'#dfbd83');
  pixText(ctx,title,192,75,'#f8da8f',2,'center');pixText(ctx,sub,192,105,'#d3e4c0',1,'center');pixText(ctx,footer,192,131,'#fff1bc',1,'center');
 }
 function draw(){
  if(disposed||!ctx)return false;ctx.save();ctx.imageSmoothingEnabled=false;
  let cx=mode==='title'?Math.sin(attract*.13)*25+10:camera;
  if(shake>0&&mode==='playing')cx+=Math.sin(time*94)*shake;
  background(cx,stage);
  if(mode==='title'){
   for(const [type,x,y,dir] of [['skeleton',295,170,-1],['golem',345,172,-1],['wolf',247,182,-1],['hero',92,184,1]])sprite(type,{type,x,y,dir,anim:attract,moving:false},cx);
   hud();card('IRONWOOD SIEGE','THE KING HAS SEALED THE WILDS','PRESS A TO START');ctx.restore();return true;
  }
  for(const d of drops)dropSprite(d,cx);
  const actors=[...corpses.map(e=>({id:e.type,e,dead:true})),...enemies.map(e=>({id:e.type,e,dead:false})),{id:'hero',e:player,dead:false}].filter(a=>a.e).sort((a,b)=>a.e.y-b.e.y);
  for(const a of actors)sprite(a.id,a.e,cx,a.dead);
  for(const b of bolts){const x=b.x-cx;ellipse(ctx,x,b.y-12,6,3,b.color);rect(ctx,x-1,b.y-14,3,3,'#fff6cf');}
  for(const f of fx){ctx.globalAlpha=clamp(f.life*4,0,1);const x=f.x-cx;if(f.kind==='text')pixText(ctx,f.value,x,f.y,f.c,1,'center');else if(f.kind==='dust')rect(ctx,x,f.y,3,2,f.c);else rect(ctx,x,f.y,2,2,f.c);}ctx.globalAlpha=1;
  if(gateOpen&&mode==='playing'){const blink=Math.floor(time*4)%2;pixText(ctx,'CLEAR!  GO EAST >',192,65,blink?'#ffe39b':'#d3edae',1,'center');}
  else if(banner>0&&mode==='playing'&&!enemies.some(e=>e.type==='golem')){rect(ctx,75,51,234,22,'#293c3c');rect(ctx,75,51,234,1,'#cfa873');pixText(ctx,stageData[stage]?.title||'ROAD',192,55,'#f9dca4',1,'center');pixText(ctx,stageData[stage]?.sub||'Fight!',192,65,'#d4e6c9',1,'center');}
  hud();
  if(mode==='paused')card('PAUSED','THE ROAD CAN WAIT','PRESS A TO RESUME');
  if(mode==='lost')card('FALLEN','SCORE '+String(score).padStart(6,'0'),'PRESS A TO TRY AGAIN');
  if(mode==='won')card('SIEGE BROKEN','SCORE '+String(score).padStart(6,'0'),'PRESS A TO PLAY AGAIN');
  ctx.restore();return true;
 }
 function dispose(){disposed=true;enemies=[];drops=[];bolts=[];fx=[];corpses=[];ctx=null;atlas=tiles=null;return true;}
 notify(true);
 return Object.freeze({start,restart,setPaused,dispose,draw,update,getState,assetsReady,snapshot});
}
