// A tiny, self-contained platform game rendered into the lobby's television.
// World coordinates are pixels; terrain is generated from a repeatable sequence.
import {TV_SCENES,TV_CAVERN_SCENES,TV_SECTION_TILES,TV_SCENES_PER_LEVEL,tvSceneIndex} from './lobby-tv-levels.mjs';
import {drawLobbyController} from './lobby-controller-art.mjs';
import {drawControllerCable} from './lobby-controller-cable.mjs';
import {lobbyControllerGrip} from './lobby-scene.mjs';
import {LOBBY_TV} from './lobby-geometry.mjs';
const W=256,H=144,GROUND=120,TILE=16;
const COURSE_END=TV_SCENES_PER_LEVEL*TV_SECTION_TILES*TILE;
const FLAG_X=COURSE_END+17*TILE,CASTLE_X=COURSE_END+23*TILE;
import {drawKeep,drawShellback,drawValley,drawRunner,drawTurf,drawGem,drawCoin,drawStatus} from './jungle-jump-art.mjs';
const FIREBALL_SPEED=155,DASH_SPEED=238,DASH_DURATION=.16,DASH_COOLDOWN=1.8;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function cavernBricks(g,x,y,w,h){
 g.fillStyle='#062e39';g.fillRect(x,y,w,h);
 for(let row=0;row<h;row+=8)for(let col=-8;col<w;col+=16){const xx=x+col+(row%16?8:0),left=Math.max(x,xx),right=Math.min(x+w,xx+15);if(right<=left)continue;g.fillStyle='#167e8d';g.fillRect(left,y+row,right-left,Math.min(7,h-row));g.fillStyle='#71c4cb';g.fillRect(left,y+row,right-left,1);g.fillStyle='#329daa';g.fillRect(left,y+row,1,Math.min(6,h-row));g.fillStyle='#0b5365';g.fillRect(left,y+row+6,right-left,1);}
}
export class LobbyTelevision {
  constructor(seed=Math.floor(Math.random()*0xffffffff)){this.seed=seed;this.players=new Map();this.enemies=new Map();this.fireballs=[];this.powerups=new Map();this.broken=new Set();this.released=new Set();this.particles=[];this.notice=null;this.camera=0;this.time=0;this.started=false;this.completed=false;this.score=0;this.coins=0;this.collected=new Set();this.area='overworld';this.level=1;this.flagged=new Set();this.finishTimer=0;this.stageNotice=0;this.pipeCooldown=0;this.screen=null;this.controllers=[{x:721,y:225,owner:null},{x:849,y:225,owner:null}];}
  scene(section){const key=this.level+':'+this.seed;if(this.sceneCacheKey!==key){this.sceneCacheKey=key;this.sceneCache=new Map();}if(!this.sceneCache.has(section))this.sceneCache.set(section,(this.level===1?TV_SCENES:TV_CAVERN_SCENES)[tvSceneIndex(section,this.seed)]);return this.sceneCache.get(section);}
  join(id,requestedSlot){
    if(this.players.has(id))return true;
    if(this.players.size>=2)return false;
    const slot=requestedSlot===0||requestedSlot===1?requestedSlot:[0,1].find(n=>![...this.players.values()].some(p=>p.slot===n));
    if(slot===undefined||[...this.players.values()].some(p=>p.slot===slot))return false;
    this.started=true;
    const p={x:0,y:0,w:12,h:16,vx:0,vy:0,grounded:false,alive:true,respawn:0,jumpHeld:false,jumps:0,powered:false,fire:false,fireCooldown:0,invulnerable:1,dashCooldown:0,dashTime:0,dashHeld:false,slot};
    this.spawnPlayer(p);this.players.set(id,p);this.controllers[slot].owner=id;
    return true;
  }
  leave(id,ground){const p=this.players.get(id);if(p&&this.controllers){const pad=this.controllers[p.slot];if(ground){pad.x=ground.x;pad.y=ground.y+8;}pad.owner=null;}this.players.delete(id);}
  reset(){for(const pad of this.controllers)pad.owner=null;this.players.clear();this.enemies.clear();this.fireballs=[];this.powerups.clear();this.broken.clear();this.released.clear();this.collected.clear();this.particles=[];this.notice=null;this.camera=0;this.time=0;this.started=false;this.completed=false;this.score=0;this.coins=0;this.area='overworld';this.level=1;this.flagged.clear();this.finishTimer=0;this.stageNotice=0;this.returnState=null;this.pipeCooldown=0;}
  spawnPlayer(p){
    const blocks=this.blocks(this.camera+8,this.camera+W-12),preferred=this.camera+32+p.slot*16;
    // Choose a clear body rectangle on the play floor, never the minimum Y
    // of every overlapping solid (which incorrectly selected cavern roofs).
    const supports=blocks.filter(b=>b.kind==='ground').sort((a,b)=>Math.abs(a.x-preferred)-Math.abs(b.x-preferred));
    let spawn=null;
    for(const floor of supports){const body={x:clamp(floor.x+2,this.camera+4,this.camera+W-p.w-4),y:floor.y-p.h,w:p.w,h:p.h};if(!blocks.some(b=>overlap(body,b))){spawn=body;break;}}
    if(!spawn)for(const floor of blocks.filter(b=>b.kind!=='ceiling'&&b.y>=GROUND-64).sort((a,b)=>b.y-a.y)){const body={x:floor.x+2,y:floor.y-p.h,w:p.w,h:p.h};if(body.x>=this.camera&&body.x+body.w<=this.camera+W&&!blocks.some(b=>overlap(body,b))){spawn=body;break;}}
    Object.assign(p,{x:spawn?.x??preferred,y:spawn?.y??GROUND-p.h,vx:0,vy:0,alive:true,grounded:true,jumps:0,invulnerable:1,dashTime:0,dashCooldown:0,jumpQueue:0,chain:0});
  }
  terrain(column){
    if(this.area==='underground')return 'ground';
    if(column>=TV_SCENES_PER_LEVEL*TV_SECTION_TILES)return 'ground';
    if(column<12)return 'ground';
    return this.scene(Math.floor(column/TV_SECTION_TILES)).gaps.includes(column%TV_SECTION_TILES)?null:'ground';
  }
  blocks(start,end){
    const key=this.level+':'+this.area+':'+this.seed+':'+this.broken.size;
    if(this.blockCacheKey!==key||this.blockTerrain!==this.terrain||this.blockScene!==this.scene){this.blockCacheKey=key;this.blockTerrain=this.terrain;this.blockScene=this.scene;this.blockCache=new Map();}
    const range=Math.floor(start/TILE)+':'+Math.ceil(end/TILE);
    if(!this.blockCache.has(range)){if(this.blockCache.size>=96)this.blockCache.delete(this.blockCache.keys().next().value);this.blockCache.set(range,this.buildBlocks(start,end));}
    return this.blockCache.get(range);
  }
  buildBlocks(start,end){
    const result=[];
    if(this.area==='underground'){
      for(let x=0;x<W;x+=TILE)result.push({x,y:GROUND,w:TILE,h:24,kind:'ground',key:'u'+x});
      for(let x=0;x<W;x+=TILE)result.push({x,y:16,w:TILE,h:16,kind:'ceiling',key:'uc'+x});
      result.push({x:208,y:88,w:32,h:32,kind:'pipe',key:'exit',entrance:true});
      for(const x of [64,80,96,128,144,160])result.push({x,y:80,w:16,h:16,kind:'brick',key:'u-b'+x});
      return result.filter(b=>!this.broken.has(b.key));
    }
    for(let c=Math.floor(start/TILE)-1;c<=Math.ceil(end/TILE)+1;c++){
      if(c<0)continue;
      const base=c*TILE;
      if(this.terrain(c))result.push({x:base,y:GROUND,w:TILE,h:H-GROUND,kind:'ground',key:`g${c}`});
      if(c>=TV_SCENES_PER_LEVEL*TV_SECTION_TILES){
        const phase=c%TV_SECTION_TILES;
        const height=phase>=5&&phase<=11?(phase<=7?16:phase<=9?32:48):0;
        if(height)result.push({x:base,y:GROUND-height,w:TILE,h:height,kind:'hill',key:`hill:${c}`});
        continue;
      }
      const phase=c%TV_SECTION_TILES,scene=this.scene(Math.floor(c/TV_SECTION_TILES));
      if(this.level===2){const roof=scene.ceiling?.find(([at])=>at===phase),pillar=scene.pillars?.find(([at])=>at===phase);if(roof)result.push({x:base,y:roof[1],w:TILE,h:roof[2],kind:'ceiling',key:'roof:'+c});if(pillar)for(let row=0;row<pillar[1]/TILE;row++)result.push({x:base,y:GROUND-(row+1)*TILE,w:TILE,h:TILE,kind:'hill',breakable:true,key:'pillar:'+c+':'+row});}
      const brick=scene.bricks.find(b=>b[0]===phase),pipe=scene.pipes.find(b=>b[0]===phase);
      if(brick&&!this.broken.has(c))result.push({x:base,y:brick[1],w:TILE,h:TILE,kind:'brick',key:c});
      if(phase===scene.mushroom)result.push({x:base,y:scene.questionY,w:TILE,h:TILE,kind:'question',key:`question:${Math.floor(c/TV_SECTION_TILES)}`,section:Math.floor(c/TV_SECTION_TILES)});
      if(pipe){const offset=phase,index=scene.pipes.findIndex(([at])=>at===offset),section=Math.floor(c/TV_SECTION_TILES),ordinal=this.scenePipesBefore(section)+index,coinWorld=(ordinal+(this.seed>>>0))%3===0;
        result.push({x:base,y:GROUND-pipe[1],w:TILE,h:pipe[1],kind:'pipe',key:`p${c}`,entrance:true,coinWorld,coinCount:18+((section+index+(this.seed>>>1))%3)*6});}
    }
    return result.filter(b=>!this.broken.has(b.key));
  }
  spawnEnemies(){
    if(this.area==='underground')return;
    const first=Math.max(0,Math.floor(this.camera/(TILE*28))-1),last=Math.floor((this.camera+W+80)/(TILE*28))+1;
    for(let section=first;section<=Math.min(last,TV_SCENES_PER_LEVEL-1);section++)for(const offset of this.scene(section).enemies){
      const key=`${section}:${offset}`;
      if(!this.enemies.has(key))this.enemies.set(key,{x:(section*28+offset)*TILE,y:GROUND-12,w:13,h:12,vx:-21,vy:0,alive:true,kind:this.scene(section).specialEnemies.find(([at])=>at===offset)?.[1]||'goomba'});
    }
    for(let section=first;section<=Math.min(last,TV_SCENES_PER_LEVEL-1);section++)for(const [offset,height] of this.scene(section).pipes){
      // Keep piranha plants sparse and reproducible: one in each group of four
      // pipe positions across the current course, with the seed rotating which.
      const ordinal=this.scenePipesBefore(section)+this.scene(section).pipes.findIndex(([at])=>at===offset);
      if((ordinal+(this.seed>>>0))%4!==0)continue;
      const key=`plant:${section}:${offset}`;
      if(!this.enemies.has(key))this.enemies.set(key,{x:(section*28+offset)*TILE+2,y:GROUND-height-12,w:12,h:12,vx:0,vy:0,alive:true,kind:'piranha',pipeHeight:height,phase:(section*2.1+offset*.17)});
    }
  }
  scenePipesBefore(section){let total=0;for(let s=0;s<section;s++)total+=this.scene(s).pipes.length;return total;}
  pickups(preview=false){
    if(this.area==='underground'){
      const pipe=this.returnState.pipe,count=pipe.coinCount||24;
      // Center the final partial row. Clear the roof, brick shelves and exit.
      return Array.from({length:count},(_,i)=>{
        const row=Math.floor(i/10),size=Math.min(10,count-row*10);
        return {x:52+(10-size)*8+(i%10)*16,y:[104,64,40][row],w:7,h:10,kind:'coin',key:'room:'+pipe.key+':'+i};
      }).filter(item=>!this.collected.has(item.key));
    }
    const result=[],span=TV_SECTION_TILES*TILE;
    const first=Math.max(0,Math.floor(this.camera/span)),last=Math.floor((this.camera+W)/span);
    for(let s=first;s<=Math.min(last,TV_SCENES_PER_LEVEL-1);s++){
      const scene=this.scene(s),base=s*span;
      for(const [i,[x,y]] of scene.coins.entries()){
        result.push({x:base+x-4,y:y-5,w:7,h:10,kind:'coin',key:'coin:'+s+':'+i});
      }
      const [gx,gy]=scene.gem;
      result.push({x:base+gx-5,y:gy-6,w:10,h:12,kind:'gem',key:'gem:'+s});
      if(this.released.has(s)){
        const key=`powerup:${s}`;
        if(!this.powerups.has(key))this.powerups.set(key,{x:base+scene.mushroom*16+2,y:scene.questionY-14,w:12,h:14,kind:scene.powerup,key,vx:scene.powerup==='mushroom'?22:0,vy:scene.powerup==='mushroom'?-25:0,emerging:.35});
        if(!this.collected.has(key)){const item=this.powerups.get(key);if(item.emerging<=0)result.push({...item});
          else if(preview)result.push({...item,y:item.y+14*item.emerging/.35});}
      }
    }
    return result.filter(p=>!this.collected.has(p.key));
  }
  burst(x,y,color,count=6){
    for(let i=0;i<count;i++){
      const a=i*Math.PI*2/count;
      this.particles.push({x,y,vx:Math.cos(a)*44,vy:Math.sin(a)*38-32,life:.28,color});
    }
  }
  collect(p,item){
    this.collected.add(item.key);
    this.burst(item.x+item.w/2,item.y+5,item.kind==='gem'?'#83fff3':'#ffdf69');
    if(item.kind==='coin'){this.coins++;this.score+=10;return;}
    if(item.kind==='gem'){
      const complete=Array.from({length:TV_SCENES_PER_LEVEL},(_,i)=>this.collected.has('gem:'+i)).every(Boolean);
      this.score+=complete?1250:250;
      for(const runner of this.players.values()){
        runner.dashCooldown=0;
        runner.invulnerable=Math.max(runner.invulnerable,complete?6:2);
      }
      this.notice={text:complete?'ALL GEMS  +1250  SHIELD 6s':'+250  DASH READY  SHIELD 2s',life:1.25};
      return;
    }
    const bottom=p.y+p.h;
    if(!p.powered)p.x--;
    p.powered=true;p.fire=item.kind==='flower';p.w=14;p.h=p.crouching?16:20;p.y=bottom-p.h;
    p.invulnerable=Math.max(1,p.invulnerable);this.score+=p.fire?100:50;
  }
  usePipe(){
    if(this.area==='overworld')return;
    this.fireballs=[];this.particles=[];const saved=this.returnState;this.area='overworld';this.camera=saved.camera;this.enemies=saved.enemies;
    for(const p of this.players.values())Object.assign(p,{x:saved.pipe.x,y:saved.pipe.y-p.h,vx:0,vy:0,alive:true,grounded:true,jumps:0,invulnerable:Math.max(1,p.invulnerable),jumpQueue:0,chain:0,dashTime:0});
    this.returnState=null;this.pipeCooldown=.8;
  }
  enterPipe(pipe){
    for(const e of this.enemies.values())if(e.carrier!=null)e.carrier=null;
    this.fireballs=[];this.particles=[];this.returnState={camera:this.camera,enemies:this.enemies,pipe};this.area='underground';this.camera=0;this.enemies=new Map();this.pipeCooldown=.8;
    for(const p of this.players.values())Object.assign(p,{x:20+p.slot*16,y:GROUND-p.h,vx:0,vy:0,alive:true,grounded:true,jumps:0,invulnerable:Math.max(1,p.invulnerable),jumpQueue:0,chain:0,dashTime:0});
  }
  breakBrick(b){
    if(this.broken.has(b.key))return;
    this.broken.add(b.key);this.score+=25;
    for(let i=0;i<8;i++)this.particles.push({x:b.x+4+(i%3)*4,y:b.y+4+Math.floor(i/3)*4,vx:((i*17)%7-3)*19,vy:-52-(i%4)*17,life:.42+(i%3)*.06});
  }
  nextLevel(){
    if(this.level===2){this.completed=true;this.finishTimer=0;return;}
    this.fireballs=[];this.level=2;this.area='overworld';this.camera=0;this.enemies.clear();this.powerups.clear();this.broken.clear();this.released.clear();this.collected.clear();this.particles=[];this.notice=null;this.flagged.clear();this.finishTimer=0;this.stageNotice=2.4;this.pipeCooldown=0;
    for(const p of this.players.values())this.spawnPlayer(p);
  }
  tuck(e,id){
    e.face=Math.sign(e.vx)||1;
    e.y+=e.h-9;
    Object.assign(e,{kind:'shell',w:14,h:9,vx:0,vy:0,kickedBy:id,safeTimer:.16,wake:5,hits:0});
  }
  stepShell(e,dt,commands){
    if(e.carrier!=null){
      const p=this.players.get(e.carrier),input=commands[e.carrier];
      if(p?.alive){
        const dir=p.face||1;
        const target={x:dir>0?p.x+p.w:p.x-e.w,y:p.y+p.h-12,w:e.w,h:e.h};
        // Keep the last clear position if the carrier walks into a wall.
        if(target.x>=0&&!this.blocks(target.x,target.x+e.w).some(b=>overlap(target,b))){
          e.x=target.x;e.y=target.y;
          if(input?.run&&e.wake>0){e.wake-=dt;return;}
          if(!input?.down&&e.wake>0){e.vx=dir*148;e.vy=-35;}
        }
      }
      e.kickedBy=e.carrier;e.safeTimer=.2;e.carrier=null;
    }
    const oldX=e.x,speed=e.vx;
    this.move(e,dt,false,{breakSides:!!speed});
    if(speed&&Math.abs(e.x-(oldX+speed*dt))>.01){
      e.vx=-speed;e.safeTimer=0;
      this.burst(e.x+7,e.y+4,'#ffcb65',4);
    }
    if(e.y>H+24||e.x<this.camera-20||e.x>this.camera+W+20){e.alive=false;return;}
    e.safeTimer=Math.max(0,(e.safeTimer||0)-dt);
    if(e.vx){
      for(const other of this.enemies.values()){
        if(other===e||!other.alive||other.kind==='piranha'||!overlap(e,other))continue;
        other.alive=false;
        if(other.kind==='shell')e.alive=false;
        e.hits=Math.min(5,(e.hits||0)+1);this.score+=100*e.hits;
        this.burst(other.x+6,other.y+4,'#ffdf85');
        if(!e.alive)return;
      }
    }else{
      e.wake=(e.wake??5)-dt;
      if(e.wake<=0&&e.grounded){
        e.y-=3;Object.assign(e,{kind:'turtle',h:12,w:13,vx:21*(e.face||1)});
        return;
      }
    }
    for(const [id,p] of this.players){
      if(!p.alive||!overlap(p,e)||(id===e.kickedBy&&e.safeTimer>0))continue;
      const above=p.vy>0&&p.previousBottom<=e.y+3;
      if(above&&e.vx){
        this.tuck(e,id);p.vy=-148;p.jumps=1;p.grounded=false;
      }else if(!e.vx){
        if(!above&&commands[id]?.run&&![...this.enemies.values()].some(other=>other.carrier===id)){
          e.carrier=id;e.vy=0;this.notice={text:'RELEASE RUN TO THROW',life:1.4};return;
        }
        const dir=p.x+p.w/2<=e.x+7?1:-1;
        Object.assign(e,{vx:dir*148,kickedBy:id,safeTimer:.18});
        if(above){p.vy=-148;p.jumps=1;p.grounded=false;}
      }else if(!p.invulnerable&&!p.dashInvulnerable)this.damagePlayer(p);
      this.burst(e.x+7,e.y+4,'#fff6af',4);
      break;
    }
  }
  step(dt,commands={}){
    if(!this.players.size||this.completed)return;
    dt=Math.min(Math.max(dt,0),.05);this.time+=dt;this.pipeCooldown=Math.max(0,this.pipeCooldown-dt);this.stageNotice=Math.max(0,this.stageNotice-dt);
    if(this.notice)this.notice.life-=dt;
    for(const part of this.particles){part.x+=part.vx*dt;part.y+=part.vy*dt;part.vy+=210*dt;part.life-=dt;}
    this.particles=this.particles.filter(part=>part.life>0);
    if(this.finishTimer>0){this.finishTimer-=dt;if(this.finishTimer<=0){this.nextLevel();return;}}
    this.spawnEnemies();
    for(const p of this.players.values()){
      p.invulnerable=Math.max(0,p.invulnerable-dt);
      p.dashCooldown=Math.max(0,(p.dashCooldown||0)-dt);p.dashTime=Math.max(0,(p.dashTime||0)-dt);p.dashInvulnerable=Math.max(0,(p.dashInvulnerable||0)-dt);
    }
    if(this.area==='overworld')for(const item of this.powerups.values()){
      if(this.collected.has(item.key))continue;
      if(item.emerging>0){item.emerging=Math.max(0,item.emerging-dt);continue;}
      if(item.kind!=='mushroom')continue;
      const oldX=item.x,oldY=item.y;item.x+=item.vx*dt;
      const pipe=this.blocks(Math.min(oldX,item.x),Math.max(oldX,item.x)+item.w).find(b=>b.kind==='pipe'&&overlap(item,b));if(pipe){item.x=oldX;item.vx*=-1;}
      item.vy=Math.min(230,item.vy+360*dt);item.y+=item.vy*dt;
      const floor=this.blocks(item.x,item.x+item.w).filter(b=>['ground','hill','pipe','brick','question'].includes(b.kind)).find(b=>overlap(item,b)&&oldY+item.h<=b.y+4&&item.vy>=0);
      if(floor){item.y=floor.y-item.h;item.vy=0;}
    }
    for(const [id,p] of this.players){
      if(!p.alive){p.respawn-=dt;if(p.respawn<=0)this.spawnPlayer(p);continue;}
      p.fireCooldown=Math.max(0,(p.fireCooldown||0)-dt);
      const input=commands[id]||{},direction=(input.right?1:0)-(input.left?1:0);
      if(direction)p.face=direction;
      const down=!!input.down,shouldCrouch=!!p.powered&&down;
      if(shouldCrouch!==!!p.crouching){const bottom=p.y+p.h;p.crouching=shouldCrouch;p.w=shouldCrouch?14:(p.powered?14:12);p.h=shouldCrouch?16:(p.powered?20:16);p.y=bottom-p.h;}
      if(input.dash&&!p.dashHeld&&p.dashCooldown<=0){let dx=direction,dy=(input.up?-1:0)+(down?1:0);if(!dx&&!dy)dx=p.face||1;const len=Math.hypot(dx,dy)||1;p.dashX=dx/len;p.dashY=dy/len;p.dashTime=DASH_DURATION;p.dashCooldown=DASH_COOLDOWN;p.dashInvulnerable=DASH_DURATION;p.vy=p.dashY*DASH_SPEED;}
      p.dashHeld=!!input.dash;
      p.vx=this.flagged.has(id)?Math.min(80,Math.max(0,(CASTLE_X-p.x)*2)):p.dashTime>0?p.dashX*DASH_SPEED:direction*(input.run?105:72);
      p.jumpQueue=input.jump&&!p.jumpHeld ? .11 : Math.max(0,p.jumpQueue-dt);
      if(p.jumpQueue>0&&(p.grounded||p.jumps<2)){
        p.jumps=p.grounded?1:p.jumps+1;p.vy=input.jump?-188:-126;p.grounded=false;p.jumpQueue=0;
        this.burst(p.x+6,p.y+p.h,p.jumps===2?'#89fff0':'#ffe3b0',4);
      }
      if(!input.jump&&p.jumpHeld&&p.vy< -124&&!p.dashTime)p.vy=-124;
      p.jumpHeld=!!input.jump||!!input.joinHeld;
      // The left face button is a held fire control, just like the classic
      // Nintendo run/shoot rhythm: holding it repeatedly launches fireballs.
      if(input.attack&&p.fire&&p.fireCooldown<=0){
        this.fireballs.push({x:p.x+(p.face||1)*10,y:p.y+7,w:5,h:5,vx:(p.face||1)*FIREBALL_SPEED,vy:-35,life:2,owner:id});
        p.fireCooldown=.28;
      }
      if(p.dashTime>0&&Math.abs(p.dashY)>.35)p.vy=p.dashY*DASH_SPEED;
      p.previousBottom=p.y+p.h;
      const incoming=p.vy;
      this.move(p,dt,true);
      if(p.grounded){
        p.chain=0;
        if(incoming>110)this.burst(p.x+6,p.y+p.h,'#fff0c7',4);
      }
      p.x=Math.max(this.camera,Math.min(Math.min(this.camera+W,COURSE_END+TV_SECTION_TILES*TILE)-p.w,p.x));
      if(this.area==='overworld'&&!this.flagged.has(id)&&p.x+p.w>=FLAG_X&&p.y+p.h<=GROUND-12){this.flagged.add(id);if(!this.finishTimer)this.finishTimer=6;this.score+=500;}
      for(const item of this.pickups())if(overlap(p,item))this.collect(p,item);
      if(!this.pipeCooldown&&p.grounded&&(input.down||(this.area==='underground'&&input.up))){
        const pipe=this.blocks(p.x,p.x+p.w).find(b=>b.entrance&&p.x+p.w/2>=b.x&&p.x+p.w/2<=b.x+b.w&&Math.abs(p.y+p.h-b.y)<2);
        if(pipe){if(this.area==='underground')this.usePipe();else if(pipe.coinWorld)this.enterPipe(pipe);return;}
      }
      if(p.y>H+24)this.die(p);
    }
    for(const ball of this.fireballs){
      ball.vy=Math.min(230,ball.vy+410*dt);ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.life-=dt;
      if(ball.y>=GROUND-5){ball.y=GROUND-5;ball.vy=-112;ball.bounces=(ball.bounces||0)+1;}
      if(ball.y>H||ball.x<this.camera-20||ball.x>this.camera+W+20||this.blocks(ball.x,ball.x+4).some(b=>(b.kind==='ceiling'||b.kind==='pipe')&&overlap(ball,b))){ball.life=0;continue;}
      for(const enemy of this.enemies.values())if(enemy.alive&&enemy.kind!=='piranha'&&enemy.kind!=='shell'&&overlap(ball,{x:enemy.x,y:enemy.y,w:enemy.w,h:enemy.h})){enemy.alive=false;ball.life=0;this.score+=100;break;}
    }
    this.fireballs=this.fireballs.filter(b=>b.life>0);
    for(const enemy of this.enemies.values())if(enemy.alive){
      if(enemy.kind==='piranha'){
        enemy.y=GROUND-enemy.pipeHeight+2-Math.max(0,Math.sin(this.time*2.8+enemy.phase))*16;
        for(const p of this.players.values())if(p.alive&&overlap(p,enemy)&&!p.invulnerable)this.damagePlayer(p);
        continue;
      }
      if(enemy.kind==='shell'){this.stepShell(enemy,dt,commands);continue;}
      // Keep patrols near their authored encounters until the camera approaches.
      if(enemy.x>this.camera+W+32)continue;
      if(enemy.kind==='turtle'&&enemy.grounded){
        const toe=enemy.vx<0?enemy.x-1:enemy.x+enemy.w+1;
        if(!this.blocks(toe,toe).some(b=>b.x<=toe&&toe<b.x+b.w&&b.y===enemy.y+enemy.h))enemy.vx*=-1;
      }
      const oldX=enemy.x,speed=enemy.vx;this.move(enemy,dt,false);
      if(Math.abs(enemy.x-(oldX+speed*dt))>.01){enemy.vx=-speed;enemy.face=enemy.vx<0?-1:1;}
      if(enemy.y>H+20)enemy.alive=false;
      for(const [id,p] of this.players)if(p.alive&&overlap(p,enemy)){
        if(p.vy>15&&p.y+p.h-enemy.y<10){
          if(enemy.kind==='turtle')this.tuck(enemy,id);else enemy.alive=false;
          p.vy=p.jumpHeld?-205:-125;p.jumps=1;p.grounded=false;
          p.chain=Math.min(5,p.chain+1);this.score+=100*p.chain;
          if(p.chain>1)this.notice={text:'STOMP x'+p.chain+'  +'+100*p.chain,life:.8};
          this.burst(p.x+6,p.y+p.h,'#fff68d');break;}
        else if(!p.invulnerable&&!p.dashInvulnerable)this.damagePlayer(p);
      }
    }
    const alive=[...this.players.values()].filter(p=>p.alive);
    if(this.area==='overworld'&&alive.length){const leader=Math.max(...alive.map(p=>p.x)),back=alive.reduce((a,b)=>a.x<b.x?a:b);const follow=this.flagged.size?Math.max(...[...this.players].filter(([id])=>this.flagged.has(id)).map(([,p])=>p.x))-145:Math.min(leader-100,back.x-24);const target=Math.min(COURSE_END+TV_SECTION_TILES*TILE-W,Math.max(this.camera,follow));if(alive.length===1||this.flagged.size||back.x>this.camera+32)this.camera+=Math.min(180*dt,(target-this.camera)*(1-Math.exp(-dt*12)));}
    for(const [key,e] of this.enemies)if(e.x<this.camera-180)this.enemies.delete(key);
  }
  move(p,dt,breakBlocks,{breakSides=false}={}){
    const oldX=p.x;p.x=Math.max(0,p.x+p.vx*dt);
    for(const b of this.blocks(Math.min(oldX,p.x),Math.max(oldX,p.x)+p.w))if(overlap(p,b)){
      if(p.vx>0)p.x=b.x-p.w;else if(p.vx<0)p.x=b.x+b.w;
      if(breakSides&&(b.kind==='brick'||b.kind==='ceiling'||b.breakable))this.breakBrick(b);else if(breakSides&&b.kind==='question')this.released.add(b.section);
    }
    const oldTop=p.y,oldBottom=p.y+p.h;
    p.vy=Math.min(230,p.vy+460*dt);p.y+=p.vy*dt;p.grounded=false;
    for(const b of this.blocks(p.x,p.x+p.w))if(overlap(p,b)){
      if(p.vy>=0&&oldBottom<=b.y+3){p.y=b.y-p.h;p.vy=0;p.grounded=true;p.jumps=0;}
      else if(p.vy<0&&oldTop>=b.y+b.h-3){p.y=b.y+b.h;p.vy=0;if(breakBlocks&&(b.kind==='brick'||b.kind==='ceiling'||b.breakable))this.breakBrick(b);else if(b.kind==='question')this.released.add(b.section);}
    }
  }
  damagePlayer(p){if(p.fire){p.fire=false;p.invulnerable=1.5;p.vy=-90;return;}if(p.powered){p.powered=false;p.x++;p.y+=4;p.w=12;p.h=16;p.invulnerable=1.5;p.vy=-90;}else this.die(p);}
  die(p){if(!p.alive)return;p.alive=false;p.powered=false;p.fire=false;p.w=12;p.h=16;p.respawn=1.1;p.vx=0;p.vy=0;}
  draw(c,x,y,w,h){
    if(!this.screen){this.screen=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):Object.assign(document.createElement('canvas'),{width:W,height:H});}
    const g=this.screen.getContext('2d');g.imageSmoothingEnabled=false;
    const cavern=this.level===2||this.area==='underground';
    drawValley(g,this.camera,this.time,cavern);
    for(const b of this.blocks(this.camera,this.camera+W)){
      const sx=Math.round(b.x-this.camera);if(b.kind==='ceiling'){cavernBricks(g,sx,b.y,b.w,b.h);}
      else if(b.kind==='ground'){if(cavern)cavernBricks(g,sx,b.y,TILE,H-b.y);else drawTurf(g,sx,b.y,b.x/TILE);}
      else if(b.kind==='hill'){if(cavern)cavernBricks(g,sx,b.y,b.w,b.h);else{g.fillStyle='#55984b';g.fillRect(sx,b.y,b.w,b.h);g.fillStyle='#a2cf77';g.fillRect(sx,b.y,b.w,4);}}
      else if(b.kind==='brick'){if(cavern)cavernBricks(g,sx,b.y,TILE,TILE);else{g.fillStyle='#bd713f';g.fillRect(sx,b.y,TILE,TILE);g.fillStyle='#e5a75c';g.fillRect(sx+1,b.y+1,14,2);g.fillRect(sx+7,b.y+8,2,7);g.fillStyle='#754025';g.fillRect(sx,b.y+7,16,2);}}
      else if(b.kind==='question'){const used=this.released.has(b.section),reward=this.scene(b.section).powerup;g.fillStyle=used?'#6c6254':'#ab6925';g.fillRect(sx,b.y,TILE,TILE);g.fillStyle=used?'#8b806b':reward==='flower'?'#e64a3b':'#f4bc4e';g.fillRect(sx+1,b.y+1,14,2);g.fillRect(sx+1,b.y+1,2,14);g.fillStyle=used?'#413a34':'#55331d';g.fillRect(sx+13,b.y+3,2,11);g.fillRect(sx+3,b.y+13,11,2);if(!used){g.fillStyle='#fff0ad';g.fillRect(sx+5,b.y+4,6,2);g.fillRect(sx+9,b.y+6,2,3);g.fillRect(sx+6,b.y+8,4,2);g.fillRect(sx+6,b.y+11,3,2);}}
      else {g.fillStyle='#258c2c';g.fillRect(sx,b.y,b.w,b.h);g.fillStyle='#6ee143';g.fillRect(sx-2,b.y,b.w+4,6);g.fillStyle='#185b25';g.fillRect(sx+b.w-4,b.y+6,3,b.h-6);g.fillStyle='#e4f9ba';g.fillRect(sx+b.w/2-1,b.y+8,2,6);g.fillRect(sx+b.w/2-3,b.y+11,6,2);if(b.coinWorld){g.fillStyle='#122c36';g.fillRect(sx+b.w/2-2,b.y+3,4,4);g.fillStyle='#ffd94f';g.fillRect(sx+b.w/2-1,b.y+4,2,2);}}
    }
    if(this.area==='overworld'&&this.camera+W>FLAG_X-24){
      const fx=Math.round(FLAG_X-this.camera),cx=Math.round(CASTLE_X-this.camera);
      g.fillStyle='#eadba9';g.fillRect(fx,36,2,84);g.fillStyle=cavern?'#7bd7f7':'#db4d42';g.fillRect(fx+2,this.flagged.size?104:42,20,11);g.fillStyle='#fff8dd';g.fillRect(fx+8,this.flagged.size?107:45,5,4);
      drawKeep(g,cx,cavern,this.time);
    }
    for(const part of this.particles){const sx=Math.round(part.x-this.camera),sy=Math.round(part.y);if(part.color){g.fillStyle=part.color;g.fillRect(sx,sy,part.life>.14?2:1,2);continue;}g.fillStyle=cavern?'#85bff0':'#e7a46a';g.fillRect(sx,sy,3,3);g.fillStyle=cavern?'#294c80':'#8d4c2e';g.fillRect(sx+1,sy+2,2,2);}
    for(const item of this.pickups(true)){
      const sx=Math.round(item.x-this.camera),sy=Math.round(item.y);
      if(item.emerging>0){
        g.save();g.beginPath();g.rect(sx,0,14,this.scene(Math.floor(item.x/448)).questionY);g.clip();
      }
      if(item.kind==='coin')drawCoin(g,sx,sy,this.time+item.x*.003);
      else if(item.kind==='gem')drawGem(g,sx,sy,this.time);
      else if(item.kind==='flower'){g.fillStyle='#2f9c50';g.fillRect(sx+5,sy+6,2,8);g.fillStyle='#e94f4b';g.fillRect(sx+2,sy+1,8,6);g.fillStyle='#ffd75b';g.fillRect(sx+5,sy+3,3,3);}
      else{g.fillStyle='#f1d9a3';g.fillRect(sx+3,sy+7,7,7);g.fillStyle='#d84646';g.fillRect(sx,sy+3,12,6);g.fillRect(sx+2,sy,8,5);g.fillStyle='#fff3ce';g.fillRect(sx+2,sy+3,3,3);g.fillRect(sx+8,sy+4,3,3);g.fillStyle='#302737';g.fillRect(sx+5,sy+10,1,2);g.fillRect(sx+8,sy+10,1,2);}
      if(item.emerging>0)g.restore();
    }
    for(const ball of this.fireballs){const sx=Math.round(ball.x-this.camera),sy=Math.round(ball.y);g.fillStyle='#ffec82';g.fillRect(sx,sy,5,5);g.fillStyle='#e84c32';g.fillRect(sx+1,sy+4,3,2);}
    for(const e of this.enemies.values())if(e.alive&&e.kind!=='shell'&&e.kind!=='turtle'&&e.x>this.camera-16&&e.x<this.camera+W){const sx=Math.round(e.x-this.camera),sy=Math.round(e.y),stride=Math.floor(this.time*7)%2;if(e.kind==='piranha'){g.fillStyle='#2d8b45';g.fillRect(sx+5,sy+7,3,12);g.fillStyle='#d74948';g.fillRect(sx+1,sy+1,11,8);g.fillStyle='#fff0d0';g.fillRect(sx+3,sy+3,2,2);g.fillRect(sx+8,sy+3,2,2);g.fillStyle='#302438';g.fillRect(sx+5,sy+5,2,2);}else{g.fillStyle='#442b23';g.fillRect(sx-stride,sy+10,5,3);g.fillRect(sx+8+stride,sy+10,5,3);g.fillStyle='#ad6938';g.fillRect(sx,sy+3,13,7);g.fillRect(sx+3,sy,7,5);g.fillStyle='#fff2cf';g.fillRect(sx+2,sy+4,3,4);g.fillRect(sx+8,sy+4,3,4);g.fillStyle='#241d23';g.fillRect(sx+4,sy+5,1,3);g.fillRect(sx+8,sy+5,1,3);g.fillRect(sx+2,sy+3,4,1);g.fillRect(sx+7,sy+3,4,1);}}
    for(const e of this.enemies.values())if(e.alive&&e.x>this.camera-16&&e.x<this.camera+W){const sx=Math.round(e.x-this.camera),sy=Math.round(e.y),turtle=e.kind==='turtle'||e.kind==='shell';if(turtle)drawShellback(g,sx,sy,e,this.time);else if(e.kind==='piranha'&&e.y+e.h>=GROUND-e.pipeHeight){const pipeTop=GROUND-e.pipeHeight,px=Math.round(e.x-2-this.camera);g.fillStyle='#258c2c';g.fillRect(px,pipeTop,16,e.pipeHeight);g.fillStyle='#6ee143';g.fillRect(px-2,pipeTop,20,6);if(this.blocks(this.camera,this.camera+W).some(b=>b.kind==='pipe'&&b.coinWorld&&Math.round(b.x-this.camera)===px)){g.fillStyle='#122c36';g.fillRect(px+6,pipeTop+3,4,4);g.fillStyle='#ffd94f';g.fillRect(px+7,pipeTop+4,2,2);}}}
    // Only bonus entrances and the return pipe accept Down.
    for(const b of this.blocks(this.camera,this.camera+W))if(b.kind==='pipe'&&(b.coinWorld||this.area==='underground')){
      const x=Math.round(b.x+b.w/2-this.camera),y=b.y+9+Math.round(Math.sin(this.time*5));
      g.fillStyle='#123936';g.fillRect(x-5,y,10,10);
      g.fillStyle='#fff680';g.fillRect(x-1,y+1,2,5);
      for(let i=0;i<4;i++)g.fillRect(x-4+i,y+4+i,8-i*2,1);
    }
    for(const [id,p] of this.players)if(p.alive&&!(this.flagged.has(id)&&p.x>=CASTLE_X-9))drawRunner(g,p,this.camera,this.time);
    drawStatus(g,this,TV_SCENES_PER_LEVEL,DASH_COOLDOWN);
    if(this.finishTimer>0){g.fillStyle='#142942cb';g.fillRect(63,18,130,17);g.fillStyle='#fff3c9';g.font='bold 10px monospace';g.fillText(`FLAG! ${Math.ceil(this.finishTimer)}s`,87,30);}
    if(this.stageNotice>0){g.fillStyle='#112440df';g.fillRect(32,45,192,54);g.fillStyle='#fff3d4';g.textAlign='center';g.font='bold 21px monospace';g.fillText(`LEVEL 1-${this.level}`,128,78);g.textAlign='left';}
    if(!this.players.size){g.fillStyle='#10263bbd';g.fillRect(27,40,202,61);g.fillStyle='#fff3c9';g.textAlign='center';g.font='bold 13px monospace';g.fillText(this.started?'PAUSED':'JUNGLE JUMP',128,63);g.font='8px monospace';g.fillText('INTERACT TO PLAY',128,81);g.textAlign='left';}
    c.save();c.imageSmoothingEnabled=false;c.drawImage(this.screen,x,y,w,h);c.restore();
  }
}

export function drawLobbyTelevision(c,tv,o){
  const x=o.x,y=o.y;
  c.save();c.translate(x,y+22);c.scale(LOBBY_TV.scale,LOBBY_TV.scale);c.translate(-x,-y-22);
  c.fillStyle='#17251e55';c.fillRect(x-72,y+19,157,10);
  // Broaden the picture area slightly and raise the cabinet's top cap, while
  // preserving the TV's original uniform pixel scale and floor footprint.
  c.fillStyle='#382a23';c.fillRect(x-80,y-94,160,116);
  c.fillStyle='#b28a5b';c.fillRect(x-76,y-72,152,89);
  c.fillStyle='#d0aa70';c.fillRect(x-77,y-92,154,20);
  c.fillStyle='#e4c48a';c.fillRect(x-78,y-94,156,3);c.fillRect(x-74,y-90,148,2);
  c.fillStyle='#785638';c.fillRect(x+66,y-72,10,89);
  c.fillStyle='#4a372a';c.fillRect(x-73,y+17,149,5);
  c.fillStyle='#282d30';c.fillRect(x-72,y-69,138,85);
  if(tv.started){
    // Emission belongs to the powered bezel, below the live screen draw.
    // Thus the game pixels remain byte-identical, including all HUD text.
    c.save();c.globalCompositeOperation='screen';
    c.translate(x-3,y-28);c.scale(1,.64);
    const bloom=c.createRadialGradient(0,0,36,0,0,102);
    bloom.addColorStop(0,'rgba(149,215,255,.44)');
    bloom.addColorStop(.62,'rgba(121,194,246,.31)');
    bloom.addColorStop(1,'rgba(96,170,241,0)');
    c.fillStyle=bloom;c.fillRect(-102,-102,204,204);c.restore();
    tv.draw(c,x-67,y-64,128,72);
  }
  else {c.fillStyle='#142638';c.fillRect(x-67,y-64,128,72);c.fillStyle='#456b6c';c.fillRect(x-63,y-59,120,2);c.fillRect(x-63,y+2,120,2);}
  c.fillStyle='#352e28';c.fillRect(x+68,y-57,7,42);c.fillStyle='#d9b96f';c.fillRect(x+70,y-50,3,4);c.fillRect(x+70,y-40,3,4);
  c.restore();
  c.fillStyle='#655242';c.fillRect(x-24,y+23,48,12);c.fillStyle='#b3a795';c.fillRect(x-21,y+21,42,10);
  c.fillStyle='#473e36';c.fillRect(x-16,y+25,11,3);c.fillRect(x+13,y+25,4,3);
  // Two sockets live on the front face of the console, not the TV screen.
  c.fillRect(x-12,y+30,5,3);c.fillRect(x+7,y+30,5,3);
}
export function drawLobbyControllers(c,tv,actors){
  for(const [slot,pad]of tv.controllers.entries()){
    const actor=pad.owner===null?null:actors.find(a=>a.id===pad.owner);
    const grip=actor?lobbyControllerGrip(actor,slot):pad;
    drawControllerCable(c,{x:785+(slot?9:-9),y:198},grip);
    if(!actor){c.fillStyle='#14221c44';c.fillRect(Math.round(pad.x-14),Math.round(pad.y+7),28,4);drawLobbyController(c,pad.x,pad.y,slot);}
  }
}
