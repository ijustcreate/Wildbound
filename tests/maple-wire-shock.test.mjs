import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {shockContact,spans,tip} from '../src/maple-power.mjs';

test('live wire shocks scale to maximum health across damage rolls', t=>{
 const random=t.mock.method(Math,'random');
 const g=new Game(()=>.5);
 g.addPlayer('keyboard','Scout');g.addPlayer('pad:0','Ember');g.start();
 const [p,ally]=g.players;
 g.time=10;g.trainTest={design:{},finalGame:{courtDamage:{'pole:2':{destroyed:true,brokenAt:0}}}};
 const q=tip(g,spans[2],0,1);
 g.moveActor=()=>{};
 for(const maxHp of [60,100,250])for(const roll of [0,.5,.999999]){
  random.mock.mockImplementation(()=>roll);
  Object.assign(p,{x:q.x,y:q.y,maxHp,hp:maxHp,invuln:0,stun:0,wireSafeUntil:0,guardWardTime:2,field:{boon:'guardian'}});
  Object.assign(ally,{x:q.x,y:q.y,blocking:true});
  shockContact(g,p);
  assert.ok(Math.abs((maxHp-p.hp)-maxHp*(.15+roll*.15))<1e-8);
  assert.equal(p.stun,1);
  const hp=p.hp;
  p.invuln=0;p.stun=0;
  shockContact(g,p);
  assert.equal(p.hp,hp);
 }
});
