import test from 'node:test';
import assert from 'node:assert/strict';
import {enemyTelegraph} from '../src/enemy-telegraphs.mjs';
import {tickReedShark} from '../src/reed-shark-encounters.mjs';
import {defaultReedSharkMotion,reedSharkAction,reedSharkMotions,replaceReedSharkMotion} from '../src/reed-shark-motion.mjs';

const kind='reed_shark_mako';
const actor=()=>({id:1,kind,x:300,y:300,hp:58,damage:10,speed:73,faceX:1,faceY:0,state:'idle'});

function encounter(surface='grass'){
 const shark=actor(),player={id:2,x:344,y:300,hp:100};
 const game={
  time:0,terrain:Array(2500).fill(surface),wall:false,hits:0,traps:[],effects:[],
  projectileBlocked(x){return this.wall&&x>=320;},
  moveActor(e,dx,dy){
   if(this.wall&&e.x+dx>=320)return 0;
   e.x+=dx;e.y+=dy;
   return Math.hypot(dx,dy);
  },
  hurt(p,amount){this.hits++;p.hp-=amount;},
 };
 function tick(steps=1){
  for(let step=0;step<steps;step++){
   game.time+=.02;
   tickReedShark(game,shark,[player],.02);
  }
 }
 return {shark,player,game,tick};
}

test('the pounce locks its landing, jumps and deals one hit before recovering',()=>{
 const {shark,player,game,tick}=encounter();
 tick();
 const tell=enemyTelegraph(shark);
 assert.equal(tell.shape,'circle');
 assert.equal(reedSharkAction(shark),'windup');
 assert.equal(shark.x,300);
 tick(34);
 assert.equal(reedSharkAction(shark),'pounce');
 assert.ok(shark.jumpHeight>0);
 assert.ok(shark.x>300);
 assert.equal(game.hits,0);
 tick(28);
 assert.equal(reedSharkAction(shark),'recover');
 assert.equal(shark.jumpHeight,0);
 assert.equal(game.hits,1);
 assert.equal(player.hp,90);
 assert.ok(Math.abs(shark.x-tell.x)<1);
});

test('a sidestep escapes the marked landing and a new barrier stops the lunge',()=>{
 const dodge=encounter();
 dodge.tick();
 dodge.player.y+=55;
 dodge.tick(55);
 assert.equal(dodge.game.hits,0);
 assert.equal(dodge.shark.y,300);
 const wall=encounter();
 wall.tick();
 wall.game.wall=true;
 wall.tick(55);
 assert.equal(wall.game.hits,0);
 assert.ok(wall.shark.x<320);
 assert.equal(wall.shark.jumpHeight,0);
});

test('a pounce can bite across the normal gap left by solid body collision',()=>{
 const {shark,player,game,tick}=encounter();
 player.x=331;
 game.moveActor=function(e,dx,dy){
  if(e.x+dx>307)return 0;
  e.x+=dx;e.y+=dy;
  return Math.hypot(dx,dy);
 };
 tick(55);
 assert.equal(game.hits,1);
 assert.ok(shark.x<=307);
 assert.equal(shark.jumpHeight,0);
});

test('Reed Sharks swim in water and fall back to swimming idle',()=>{
 const {shark,player,game,tick}=encounter('water');
 player.x=372;
 tick();
 assert.equal(reedSharkAction(shark),'swim');
 assert.ok(shark.x>300);
 assert.equal(enemyTelegraph(shark),null);
 tickReedShark(game,shark,[],.02);
 assert.equal(reedSharkAction(shark),'swim_idle');
});

test('older editable rigs receive new clips and retain custom keys',()=>{
 const defaults=defaultReedSharkMotion(kind),old=structuredClone(defaults);
 for(const clip of ['swim','swim_idle','jump','windup','pounce','recover','hurt'])delete old.clips[clip];
 old.clips.walk.keys[0].joints.fin[0]=4;
 try{
  replaceReedSharkMotion(kind,old);
  assert.equal(reedSharkMotions[kind].clips.walk.keys[0].joints.fin[0],4);
  for(const clip of ['swim','swim_idle','jump','pounce','hurt'])assert.ok(reedSharkMotions[kind].clips[clip]);
 }finally{
  replaceReedSharkMotion(kind,defaults);
 }
});
