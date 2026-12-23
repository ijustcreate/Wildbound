import test from 'node:test';
import assert from 'node:assert/strict';
import {houseRoofDepth,houseRoofSubjects,maskHouseRoofFog} from '../src/house-roof.mjs';

const floor={x:100,y:200,w:360,h:260};
const wing={x:460,y:330,w:180,h:130};
function game(players=[],extra={}){return {house:{floors:[floor,wing],walls:[],doors:[],vehicles:[],...extra},players,time:0};}

test('visible roofs sort by the front wall, not sprite height or screen-space eave',()=>{
 const roofs=houseRoofSubjects(game());
 const r=roofs.find(r=>r.geometry.floor===floor);
 assert.equal(r.depth,460.5);
 assert.equal(houseRoofDepth(wing),460.5);
 const order=[{tag:'front RV',depth:500},{tag:'giant hero',depth:461},{tag:'behind RV',depth:190},{tag:'normal player',depth:479},{tag:'wall',depth:460},{tag:'roof',depth:r.depth}].sort((a,b)=>a.depth-b.depth);
 assert.deepEqual(order.map(o=>o.tag),['behind RV','wall','roof','giant hero','normal player','front RV']);
 assert.ok(r.geometry.bounds.y<floor.y);
 assert.ok(houseRoofSubjects(game(),()=>false).length===0);
});
test('standing within a floor cuts away only that wing, a room-bound player does not',()=>{
 const outside={x:260,y:470,hp:30};
 const interior={x:200,y:250,hp:30};
 assert.equal(houseRoofSubjects(game([outside])).length,2);
 assert.deepEqual(houseRoofSubjects(game([interior])).map(r=>r.geometry.floor),[wing]);
 assert.equal(houseRoofSubjects(game([{...interior,room:'crypt'}])).length,2);
 assert.equal(houseRoofSubjects(game([{...interior,hp:0}])).length,2);
});
test('garage roof remains cut away for a vehicle occupying its open exit',()=>{
 const door={kind:'garage',open:true,x:180,y:450,w:100,h:10};
 const v={x:230,y:480,w:96,h:144,heading:0};
 assert.equal(houseRoofSubjects(game([],{doors:[door],vehicles:[v]})).length,1);
 assert.equal(houseRoofSubjects(game([],{doors:[{...door,open:false}],vehicles:[v]})).length,2);
 assert.equal(houseRoofSubjects(game([],{doors:[door],vehicles:[{...v,y:630}]})).length,2);
});
test('fog mask punches only roof geometry and excludes broken roof holes',()=>{
 const calls=[];
 const c={save(){},restore(){},beginPath(){},moveTo(x,y){calls.push(['move',x,y]);},lineTo(){},closePath(){},rect(...args){calls.push(['rect',...args])},clip(v){calls.push(['clip',v])},fill(){calls.push(['fill',this.fillStyle]);}};
 const geometry=houseRoofSubjects(game()).find(r=>r.geometry.floor===floor).geometry;
 const damaged={...geometry,damage:{cols:2,rows:2,holes:[{i:1,j:1}]}};
 maskHouseRoofFog(c,[damaged]);
 assert.ok(calls.some(c=>c[0]==='clip'&&c[1]==='evenodd'));
 assert.equal(calls.filter(c=>c[0]==='rect').length,2);
 assert.ok(calls.some(c=>c[0]==='move'&&c[1]===floor.x-12&&c[2]===floor.y-54));
 assert.equal(calls.filter(c=>c[0]==='fill').length,1);
});

