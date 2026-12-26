// Native King art contract covers both side-facing profiles and real timer
// vocabulary; tests use a strict recording context without DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import {drawIronwoodKing,ironwoodKingPose} from '../src/felix-arcade-ironwood-king-art.mjs';
const base={type:'golem',hp:660,maxHp:660,phase:'approach',timer:.5,anim:1.7,dir:1};
function raster(a,dead=false){
 let stack=0,tx=0,ty=0,sx=1,pix=new Map();
 const c={save(){stack++},restore(){stack--},translate(x,y){tx=x;ty=y},scale(x,y){sx=x;assert.equal(y,1)},fillRect(x,y,w,h){for(const n of [x,y,w,h])assert(Number.isInteger(n));assert(w>0&&h>0);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let xx=tx+(sx===1?x+i:-x-i-1),yy=ty+y+j;assert(xx>=-65&&xx<=65&&yy>=-90&&yy<=15,'native pose clips');pix.set(xx+','+yy,this.fillStyle);}}};
 assert(drawIronwoodKing(c,{actor:a,x:0,y:0,def:{wind:.95},dead,flash:a.flash>0}));assert.equal(stack,0);assert(pix.size>750);
 return pix;
}
test('profile mirror, native pixels and no other atlas dependency',()=>{
 const r=raster(base),l=raster({...base,dir:-1});assert.equal(r.size,l.size);
 for(const [xy,c] of r){const [x,y]=xy.split(',').map(Number);assert.equal(l.get((-x-1)+','+y),c);}
 assert(new Set(r.values()).size>=12,'distinct material faces');
});
test('actual timing generates distinct held idle, all walk keys, windup, strike, recovery and hurt',()=>{
 const fixtures=[base,...Array.from({length:8},(_,i)=>({...base,moving:true,anim:i/8})),{...base,phase:'windup',timer:.42},{...base,phase:'strike',timer:.12},{...base,phase:'recover',timer:.45},{...base,flash:.2,stun:.12}];
 const hashes=fixtures.map(a=>[...raster(a)].sort().join('|'));assert(new Set(hashes).size>=11);
 const w=ironwoodKingPose(fixtures[9],{wind:.95}),s=ironwoodKingPose(fixtures[10],{wind:.95});
 assert.equal(w.action,'windup');assert(w.near[1]<-37);assert.equal(s.action,'strike');assert(s.near[0]>23);
});
test('rage and charge preserve distinct visual and movement anticipation; collapsed death follows life',()=>{
 assert.equal(ironwoodKingPose({...base,hp:230,phase:'windup',timer:.25}).rage,true);
 const charge={...base,hp:140,phase:'strike',timer:.3};assert.equal(ironwoodKingPose(charge).action,'charge');
 assert.notDeepEqual(raster(charge),raster({...base,phase:'strike',timer:.12}));
 const corpse={...base,hp:0,life:.2};assert.equal(ironwoodKingPose(corpse,{},true).action,'death');assert.notDeepEqual(raster(corpse,true),raster(base));
});
