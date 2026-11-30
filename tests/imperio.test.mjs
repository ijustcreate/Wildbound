import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {drawImperioWords} from '../src/imperio.mjs';

function start(){
 const game=new Game(()=>.42,{deferWorld:true});
 game.addPlayer('keyboard','Wizard');
 const [player]=game.players;
 game.phase='play';game.openingBoard=false;game.time=5;
 game.projectileBlocked=()=>false;
 game.moveActor=(actor,dx,dy)=>{actor.x+=dx;actor.y+=dy;return Math.hypot(dx,dy);};
 Object.assign(player,{x:511,y:500,faceX:1,faceY:0,hp:100,maxHp:100,mana:120,equipment:{hand1:'dark_lord_wand'}});
 const npc={id:843,x:600,y:500,hp:1,maxHp:1,npcId:'wanderer',kind:'player',faction:'neutral'};
 game.questNpcs=[npc];
 return {game,player,npc};
}

function words(game){
 const text=[];
 const context={save(){},restore(){},strokeText(){},fillText(s){text.push(s);}};
 drawImperioWords(context,game);
 return text;
}

test('an aimed Dark Lord wand casts the visible curse only at a clear neutral NPC',()=>{
 const {game,player,npc}=start();
 assert.ok(game.fireSpell(player,.4));
 assert.equal(game.spells[0].imperioTarget,undefined);
 game.spells=[];player.bowAiming=true;
 game.projectileBlocked=()=>true;
 assert.ok(game.fireSpell(player,.4));
 assert.equal(game.spells[0].imperioTarget,undefined);
 game.spells=[];game.projectileBlocked=()=>false;
 assert.ok(game.fireSpell(player,.4));
 assert.equal(game.spells[0].imperioTarget,npc.id);
 assert.deepEqual(words(game),['Imperio!']);
 for(let n=0;n<22;n++)game.tickProjectiles(1/60);
 assert.equal(npc.imperio?.phase,'bound');
 assert.equal(npc.imperio.until,game.time+60);
 assert.equal(npc.faction,'ally');
 assert.equal(npc.hp,1);
});

test('the controlled NPC follows, fights a nearby threat and flees after a minute',()=>{
 const {game,player,npc}=start();
 player.bowAiming=true;assert.ok(game.fireSpell(player,.4));
 for(let n=0;n<24;n++)game.tickProjectiles(1/60);
 const startX=npc.x;
 for(let n=0;n<25;n++){game.time+=1/60;game.tickProjectiles(1/60);}
 assert.ok(npc.x<startX-18,'moves toward the caster');
 const threat={id:844,kind:'slime',x:npc.x+29,y:npc.y,hp:45,maxHp:45,faction:'hostile'};
 game.enemies=[threat];
 game.tickProjectiles(1/60);
 assert.ok(threat.hp<45);
 assert.equal(threat.killedBy,player.id);
 assert.equal(npc.animationAction,'punch');
 const beforeBreak=npc.x;
 game.time=npc.imperio.until;
 game.tickProjectiles(1/30);
 assert.equal(npc.imperio.phase,'flee');
 assert.equal(npc.faction,'neutral');
 assert.ok(npc.x>beforeBreak);
 assert.deepEqual(words(game),['Ah, dark wizards!']);
 for(let n=0;n<640;n++){game.time+=1/60;game.tickProjectiles(1/60);}
 assert.equal(npc.imperio,undefined);
 assert.equal(npc.faction,'neutral');
});

test('releasing aim and attack together preserves the aimed cast',()=>{
 const {game,player,npc}=start();
 game.tickWeaponInput(player,{attack:true,block:true},{},.25);
 game.tickWeaponInput(player,{attack:false,block:false},{attack:true,block:true},1/60);
 assert.equal(game.spells[0]?.imperioTarget,npc.id);
 assert.equal(player.imperioAimOnRelease,undefined);
});
