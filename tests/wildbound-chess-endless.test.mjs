import test from 'node:test';
import assert from 'node:assert/strict';
import {EndlessChess,distance} from '../src/wildbound-chess-endless.mjs';

test('Endless opens with normal ranks and streams the same negative and positive chunks',()=>{
  const g=new EndlessChess(41);
  assert.equal(g.units.size,32);
  assert.equal(Array.from({length:8},(_,x)=>g.at(x,0).piece).join(''),'rnbqkbnr');
  assert.equal(Array.from({length:8},(_,x)=>g.at(x,7).piece).join(''),'RNBQKBNR');
  for(let x=0;x<8;x++)for(let y=0;y<8;y++)assert.equal(g.terrain(x,y),'');
  const cells=Array.from({length:500},(_,i)=>g.terrain(-i*13,i*11));
  assert.ok(cells.includes('tree')&&cells.includes('rock'));
  assert.deepEqual(cells,cells.map((_,i)=>g.terrain(-i*13,i*11)));
  assert.ok(g.chunks.size<=64);
});

test('Endless sliders stop at their range or first obstacle and knights jump',()=>{
  const g=new EndlessChess(42);
  g.terrain=()=>'';
  for(const [role,range] of [['q',10],['r',7],['b',7]]){
    g.units.clear();
    const u=g.put('w',role,0,0);
    assert.equal(Math.max(...g.moves(u).map(m=>distance(m,u))),range);
  }
  g.units.clear();
  g.terrain=(x,y)=>x===1?'rock':y===1?'tree':'';
  const queen=g.put('w','q',0,0);
  assert.ok(g.moves(queen).every(m=>m.x<=0&&m.y<=0));
  assert.ok(g.moves(g.put('w','n',0,2)).some(m=>m.x===2&&m.y===3));
});

test('Pawns move in four directions, take only diagonally, never promote and sprint independently',()=>{
  const g=new EndlessChess(44);g.units.clear();g.terrain=()=>'';
  const a=g.put('w','p',0,2),b=g.put('w','p',5,5);
  assert.equal(g.moves(a).length,8);
  g.put('b','n',1,2);g.put('b','q',1,1);
  assert.deepEqual(g.moves(a).filter(m=>m.target).map(m=>m.target.role),['q']);
  assert.ok(!g.moves(a).some(m=>m.x===2));
  assert.ok(g.play(a,0,0));
  assert.equal(a.role,'p');
  for(g.round=2;g.round<=4;g.round++){
    assert.equal(g.cooldown(a),5-g.round);
    assert.equal(g.cooldown(b),0);
    assert.ok(g.moves(a).every(m=>distance(a,m)===1));
  }
  assert.equal(g.cooldown(a),0);
});

test('King captures allow one recovery then spawn the next army without overwriting allies',()=>{
  const g=new EndlessChess(45);
  g.units.clear();g.put('w','k',4,7);
  const rook=g.put('w','r',1,4);
  g.put('b','k',1,0);g.lost.push({role:'n',slot:1},{role:'q',slot:3});
  assert.ok(g.play(rook,1,0));
  assert.equal(g.crowns,1);
  assert.equal(g.recover,true);
  assert.equal(g.restore(2),false);
  assert.equal(g.restore(1),true);
  assert.equal(g.restore(3),false);
  assert.equal(g.at(1,0),rook);
  assert.ok(g.king('b'));
  assert.equal(g.units.size,19);
  assert.deepEqual(g.lost,[{role:'q',slot:3}]);
  for(const u of g.units.values())assert.equal(g.terrain(u.x,u.y),'');
  g.units.clear();g.put('w','k',0,0);g.put('b','k',6,6);g.put('b','r',0,1);
  g.turn='b';g.reply();
  assert.ok(g.over);
  assert.equal(g.at(0,0).side,'b');
});

test('Endless saves detach, preserve the pending reply and reconstruct distant terrain',()=>{
  const g=new EndlessChess(123);
  g.play(g.at(4,6),4,4);
  const snapshot=g.save(), restored=EndlessChess.load(JSON.parse(JSON.stringify(snapshot)));
  assert.equal(restored.turn,'b');
  assert.equal(restored.cooldown(restored.at(4,4)),4);
  assert.equal(restored.terrain(-1025,226),g.terrain(-1025,226));
  restored.reply();g.reply();
  assert.deepEqual(restored.save(),g.save());
  assert.equal(snapshot.turn,'b');
  assert.equal(restored.reply(),null);
  assert.equal(EndlessChess.load({...snapshot,units:[]}),null);
  assert.equal(EndlessChess.load({...snapshot,version:99}),null);
});

test('A loaded reward is redeemable once and cleared terrain and defeat survive reload',()=>{
  const g=new EndlessChess(25);
  g.units.clear();g.put('w','k',4,7);g.put('b','k',0,0);g.lost.push({role:'b',slot:2});
  g.play(g.put('w','r',0,1),0,0);
  const reward=EndlessChess.load(g.save());
  assert.ok(reward.restore(2));
  assert.ok(!reward.restore(2));
  assert.deepEqual(EndlessChess.load(reward.save()).save(),reward.save());
  g.units.clear();g.recover=false;g.put('w','k',0,0);g.put('b','k',0,1);
  g.turn='b';g.reply();
  assert.equal(EndlessChess.load(g.save()).over,true);
});

test('Endless highlights evaluate the landing square after a capture or discovered attack',()=>{
  const g=new EndlessChess(9);
  g.units.clear();
  g.put('w','k',0,5);
  const rook=g.put('w','r',4,4),checker=g.put('b','r',0,4);
  g.put('b','k',6,1);
  const before=g.save();
  const hints=g.moveHints(rook),checkers=new Set();
  g.threats('w',checkers);
  assert.deepEqual([...checkers],[checker]);
  assert.ok(hints.find(m=>m.x===6&&m.y===4).threatened);
  assert.ok(!hints.find(m=>m.target===checker).threatened);
  assert.deepEqual(g.save(),before);
  g.put('b','b',2,2);
  assert.ok(g.moveHints(rook).find(m=>m.target===checker).threatened);
});
