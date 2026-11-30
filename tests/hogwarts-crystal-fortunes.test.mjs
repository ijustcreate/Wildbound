import assert from 'node:assert/strict';
import test from 'node:test';
import {HOGWARTS_CRYSTAL_FORTUNES,drawHogwartsCrystalFortune} from '../src/hogwarts-crystal-fortunes.mjs';

test('all fifty crystal fortunes are distinct and reachable with the game random source',()=>{
  const pool=HOGWARTS_CRYSTAL_FORTUNES;
  assert.equal(pool.length,50);
  assert.equal(new Set(pool).size,50);
  assert.ok(pool.every(line=>line.trim()===line&&line.length>0&&line.length<=120));
  for (const [i,line] of pool.entries()) assert.equal(drawHogwartsCrystalFortune(()=> (i+.5)/pool.length),line);
});

test('a repeat reading can reach every fortune except the previous one without rerolling',()=>{
  const pool=HOGWARTS_CRYSTAL_FORTUNES;
  for (const [last,previous] of pool.entries()) {
    const expected=pool.filter((_,i)=>i!==last);
    let rolls=0;
    const choices=expected.map((_,i)=>drawHogwartsCrystalFortune(()=>{
      rolls++;
      return (i+.5)/expected.length;
    },previous));
    assert.equal(rolls,expected.length);
    assert.deepEqual(choices,expected);
  }
});
