import test from 'node:test';
import assert from 'node:assert/strict';
import {kingRimPoint} from '../src/wildbound-chess-beacons.mjs';
import {EndlessChess,distance} from '../src/wildbound-chess-endless.mjs';

test('King beacons hide inside the oval and preserve far bearings at every angle and zoom',()=>{
  assert.equal(kingRimPoint(0,0),null);
  assert.equal(kingRimPoint(100,-60),null);
  for(const zoom of [.55,1,2.5])for(let i=0;i<128;i++){
    const angle=i*Math.PI/64,x=Math.cos(angle)*10000*zoom,y=Math.sin(angle)*10000*zoom;
    const p=kingRimPoint(x,y);
    assert.ok(p);
    assert.ok(Math.abs(Math.hypot(p.x/287,p.y/164)-1)<1e-6);
    assert.ok(p.x*x>=0&&p.y*y>=0);
  }
});

test('Waves spawn 12-18 king steps away in varied directions without losing allies',()=>{
  const sectors=new Set(),radii=new Set();
  for(let seed=0;seed<160;seed++){
    const g=new EndlessChess(seed);g.units.clear();
    const king=g.put('w','k',-97,213),rook=g.put('w','r',-90,207);
    g.crowns=1;g.nextWave();
    const enemy=g.king('b'),d=distance(king,enemy);
    assert.ok(d>=12&&d<=18);radii.add(d);
    sectors.add(Math.round(Math.atan2(enemy.y-king.y,enemy.x-king.x)*4/Math.PI));
    assert.equal(g.at(rook.x,rook.y),rook);assert.equal(g.units.size,18);
    for(const u of g.units.values())if(u.side==='b')assert.equal(g.terrain(u.x,u.y),'');
    assert.deepEqual(EndlessChess.load(g.save()).save(),g.save());
  }
  assert.equal(radii.size,7);assert.ok(sectors.size>=8);
});
