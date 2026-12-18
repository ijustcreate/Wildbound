import test from 'node:test';
import assert from 'node:assert/strict';
import {unitProfile,movementMark} from '../src/wildbound-chess-card.mjs';

test('pawn cards distinguish opening moves from renewable sprints and diagonal captures',()=>{
  for(const [piece,row,dir] of [['P',6,-1],['p',1,1]]){
    const first=unitProfile(piece,false,false,row);
    assert.equal(movementMark(first,0,dir),'step');
    assert.equal(movementMark(first,0,-dir),undefined);
    assert.equal(movementMark(first,1,dir),'take');
    assert.equal(movementMark(first,0,dir*2),'boost');
    assert.equal(unitProfile(piece,false,false,row+dir).ability,'Used');
    for(const turns of [3,2,1,0]){
      const pawn=unitProfile(piece,true,true,row,turns);
      assert.equal(pawn.unavailable,turns>0);
      assert.equal(movementMark(pawn,-2,0),turns?'spent':'boost');
      assert.equal(movementMark(pawn,1,-1),'take');
      assert.equal(movementMark(pawn,1,1),'take');
    }
  }
});

test('both army profiles have distinct voices and show their role patterns',()=>{
  const names=new Set();
  for(const role of 'pnbrqk'){
    const live=unitProfile(role.toUpperCase(),false,true,1),dead=unitProfile(role,true,true,1);
    assert.equal(dead.name,unitProfile(role,false,true,1).name);
    names.add(live.name);names.add(dead.name);
    assert.notEqual(live.quote,dead.quote);
    assert.equal(live.range,({q:10,r:7,b:7})[role]);
    assert.equal(unitProfile(role,false,false,1).range,null);
    let count=0;
    for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)if(movementMark(live,x,y)==='step')count++;
    assert.equal(count,({p:4,n:8,b:8,r:8,q:16,k:8})[role]);
  }
  assert.equal(names.size,12);
});

import {persona,originalSlot,ranks} from '../src/wildbound-chess-roster.mjs';
import {WildboundChess,chessIndex} from '../src/wildbound-chess.mjs';
import {EndlessChess} from '../src/wildbound-chess-endless.mjs';

test('32 distinct identities and 16 distinct pawn voices even with matching army skins',()=>{
  const names=new Set(),quotes=new Set(),fatigue=new Set(),danger=new Set();
  for(const side of ['w','b'])for(let i=0;i<16;i++){
    const piece=side==='w'?ranks[i].toUpperCase():ranks[i];
    const person=unitProfile(piece,false,true,3,0,i);
    assert.equal(person.name,unitProfile(piece,true,true,3,0,i).name);
    names.add(person.name);quotes.add(person.quote);danger.add(person.danger);
    if(i>=8)fatigue.add(unitProfile(piece,true,true,3,2,i).quote);
  }
  assert.deepEqual([names.size,quotes.size,danger.size,fatigue.size],[32,32,32,16]);
});

test('regular identities follow castling, pawn file changes, review, save and promotion',()=>{
  const game=new WildboundChess();
  for(const move of ['e2e4','d7d5','e4d5','g8f6','g1f3','e7e6','f1e2','f8e7','e1g1']){
    assert.ok(game.move({from:chessIndex(move.slice(0,2)),to:chessIndex(move.slice(2))}),move);
  }
  assert.equal(originalSlot(game,chessIndex('f1')),7);
  game.undo();
  assert.equal(originalSlot(game,chessIndex('h1')),7);
  game.redo();
  const saved=new WildboundChess(game.save());
  assert.equal(originalSlot(saved,chessIndex('g1')),4);
  assert.equal(originalSlot(saved,chessIndex('d5')),12);
  assert.equal(originalSlot({cursor:2,moves:[{from:49,to:9},{from:9,to:0,promote:'q'}]},0),9);
});

test('Endless remembers which of two fallen pawns was revived and migrates old saves',()=>{
  const g=new EndlessChess(33);
  g.units.clear();g.put('w','k',4,7);g.put('w','r',4,5);
  g.put('b','k',4,0);g.put('b','r',0,1);
  g.put('w','p',0,2,12);g.put('w','p',0,3,13);
  for(const y of [2,3]){
    g.turn='b';assert.ok(g.play(g.at(0,y-1),0,y));
  }
  g.play(g.at(4,5),4,0);
  const loaded=EndlessChess.load(JSON.parse(JSON.stringify(g.save())));
  assert.equal(loaded.lost.length,2);
  assert.ok(loaded.restore(13));
  const again=EndlessChess.load(loaded.save());
  assert.equal(again.lost[0].slot,12);
  const pawn=[...again.units.values()].find(u=>u.side==='w'&&u.role==='p');
  assert.equal(persona(pawn.side,pawn.slot).name,'Bram');
  const old=new EndlessChess(12).save();
  old.version=1;old.lost=['p'];
  old.units=old.units.filter(u=>u.side!=='w'||u.slot!==11);
  for(const u of old.units)delete u.slot;
  const migrated=EndlessChess.load(old);
  assert.equal(migrated.lost[0].slot,11);
  assert.deepEqual(EndlessChess.load(migrated.save()).save(),migrated.save());
});
