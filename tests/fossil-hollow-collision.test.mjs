import test from 'node:test';
import assert from 'node:assert/strict';
import {FOSSIL_HOLLOW,fossilHollowBlocked} from '../src/fossil-hollow-art.mjs';

const point=(x,y)=>({x:FOSSIL_HOLLOW.x+3*x,y:FOSSIL_HOLLOW.y+3*y});
function blocked(x,y,living,height=0,from=null){
 const p=point(x,y);
 return fossilHollowBlocked(p.x,p.y,7,height,living,from);
}

test('Solid resting flank and muzzle leave a route behind the giant and under its antlers',()=>{
 assert.ok(blocked(-30,-3,true));
 assert.ok(blocked(81,37,true));
 assert.equal(blocked(-30,-24,true),false);
 assert.equal(blocked(75,-15,true),false);
 assert.equal(blocked(81,37,true,48),false);
});

test('The ordinary ribcage has solid front feet and an open approach to the ritual space',()=>{
 assert.ok(blocked(-12,20,false));
 for(let y=40;y>=-7;y--)assert.equal(blocked(-20,y,false),false,'gate at '+y);
 assert.equal(blocked(-30,-3,false),false);
 assert.ok(blocked(82,39,false));
});

test('An actor restored inside the jaw can move outward without crossing its near edge from outside',()=>{
 const inside=point(82,37);
 assert.equal(blocked(83,37,true,0,inside),false);
 assert.equal(blocked(82,37,true,0,point(83,37)),true);
 assert.equal(blocked(88,37,true,0,point(90,37)),true);
});
