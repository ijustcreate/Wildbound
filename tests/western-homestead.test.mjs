import test from 'node:test';
import assert from 'node:assert/strict';
import {wildHomestead,withFrontierHome,frontierHome,wildHomesteadPoolAt,wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {westernHomeView,westernExteriorWall,westernRoofColors} from '../src/western-homestead-art.mjs';
test('Western skin preserves the authored house and board and dries the pool',()=>{
 const design={wildLands:true},t={design,finalGame:{neighborhood:true}},home=wildHomestead(design);
 const original=home.floors.map(f=>f.roofColors),pool=home.pools[0],x=pool.x+1,y=pool.y+1;
 assert.equal(wildHomesteadPoolAt(design,x,y),true);
 const skin=westernHomeView(home);
 assert.equal(westernHomeView(home),skin);
 assert.equal(skin.board,home.board);
 assert.equal(skin.walls,home.walls);
 assert.ok(skin.floors.every(f=>f.roofColors===westernRoofColors));
 assert.deepEqual(home.floors.map(f=>f.roofColors),original);
 assert.ok(home.walls.some(w=>westernExteriorWall(w,home)));
 withFrontierHome(t,true,()=>{
  assert.ok(frontierHome(design));assert.equal(wildHomesteadPoolAt(design,x,y),false);
  assert.equal(wildHomesteadBoardTable(design),home.board);
 });
 assert.equal(frontierHome(design),false);
 assert.equal(wildHomesteadPoolAt(design,x,y),true);
});
