import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {HOGWARTS_CASTLE_PLANS,CASTLE_ROOFS} from '../src/hogwarts-castle-plans.mjs';
// Exercise the pure predicate in isolation, without the lazy floor caches.
function load(dir){
 const text=readFileSync(dir+'/src/hogwarts-castle.mjs','utf8');
 return Function('return '+text.match(/function contains\(shape, x, y\) \{[\s\S]*?\n\}/)[0])();
}
const baseline=load('dist/alphav0.158/Wildbound-win32-x64/resources/app'),candidate=load('.');
const shapes=[...new Set([...Object.values(HOGWARTS_CASTLE_PLANS).flatMap(p=>p.rooms),...CASTLE_ROOFS].map(r=>r.shape).filter(s=>s.points))];
assert(shapes.length);
let checks=0;
for(const s of shapes){
 function check(x,y){assert.equal(candidate(s,x,y),baseline(s,x,y));checks++}
 for(const [x,y] of s.points)for(const d of [-1e-6,0,1e-6]){check(x+d,y);check(x,y+d)}
 for(let y=s.y1;y<=s.y2;y++)for(let x=s.x1;x<=s.x2;x++)check(x,y);
}
function run(fn){
 const start=performance.now();let hits=0;
 for(const s of shapes)for(let y=s.y1;y<=s.y2;y++)for(let x=s.x1;x<=s.x2;x++)hits+=fn(s,x,y);
 return {ms:performance.now()-start,hits};
}
run(baseline);run(candidate);
const rows=[];
for(let i=0;i<9;i++){
 const [a,b]=i%2?[run(candidate),run(baseline)].reverse():[run(baseline),run(candidate)];
 assert.equal(a.hits,b.hits);rows.push([a.ms,b.ms]);
}
console.log(JSON.stringify({shapes:shapes.length,checks,rows}));
