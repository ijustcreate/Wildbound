import assert from 'node:assert/strict';
import test from 'node:test';
import {drawGroundFootfall,groundedPatterCue,groundFootfallMaterial,GROUND_FOOTFALL_LIFE} from '../src/ground-footfalls.mjs';
import {drawTracks,tickTracks} from '../src/environment.mjs';

function recording(){
 const pixels=[];
 const c={globalAlpha:1,save(){},restore(){},translate(){},rotate(){},scale(){},
  fillRect(x,y,w,h){pixels.push({x,y,w,h,ink:this.fillStyle,alpha:this.globalAlpha});}};
 return {c,pixels};
}

test('small stamps follow the travel heading and the dust vanishes before the print',()=>{
 const mark={x:25,y:30,angle:0,foley:'dirt',running:true,dust:true,side:1};
 const fresh=recording(),old=recording(),stale=recording(),back=recording();
 drawGroundFootfall(fresh.c,mark,.12);
 drawGroundFootfall(old.c,mark,.80);
 drawGroundFootfall(stale.c,mark,GROUND_FOOTFALL_LIFE);
 drawGroundFootfall(back.c,{...mark,angle:Math.PI},.12);
 assert.equal(fresh.pixels.length,15);
 assert.equal(old.pixels.length,12);
 assert.equal(stale.pixels.length,0);
 assert.ok(fresh.pixels.at(-1).x<mark.x);
 assert.ok(back.pixels.at(-1).x>mark.x);
 assert.equal(fresh.c.globalAlpha,1);
 assert.ok(old.pixels[0].alpha<fresh.pixels[0].alpha);
});

test('only soft surfaces get a painted trail, with wet mud and hard floors distinguished',()=>{
 assert.equal(groundFootfallMaterial('grass',{trail:true}),'dirt');
 assert.equal(groundFootfallMaterial('grass',{sand:true}),'sand');
 assert.equal(groundFootfallMaterial('mud'),'mud');
 for(const tile of ['water','shallow','floodbridge','wood','ice','stone',undefined])
  assert.equal(groundFootfallMaterial(tile),null);
 const wet=recording();
 drawGroundFootfall(wet.c,{foley:'mud',angle:Math.PI/4,x:0,y:0,dust:true},.1);
 assert.equal(wet.pixels.length,12);
});

test('explorer tracks alternate at walking distance, stay local and skip mounts and jumps',()=>{
 const p={id:1,hp:10,x:160,y:160,walking:true};
 const g={time:0,players:[p],enemies:[],terrain:Array(2500).fill('dirt')};
 const move=(dx,dt=.10)=>{p.x+=dx;g.time+=dt;tickTracks(g);};
 move(0);move(17);move(17);
 assert.equal(g.footprints.length,2);
 assert.equal(g.footprints[0].y-p.y,-(g.footprints[1].y-p.y));
 assert.ok(g.footprints.every(f=>f.foley==='dirt'&&f.dust));
 const all=recording(),culled=recording();
 drawTracks(all.c,g);drawTracks(culled.c,g,()=>false);
 assert.ok(all.pixels.length>0);assert.equal(culled.pixels.length,0);
 p.jumpHeight=10;move(25);
 p.jumpHeight=0;p.broomMount={};move(25);
 delete p.broomMount;move(160);
 assert.equal(g.footprints.length,2);
 g.weather={type:'thunderstorm'};move(17);
 assert.equal(g.footprints.length,3);assert.equal(g.footprints.at(-1).dust,false);
 move(0,GROUND_FOOTFALL_LIFE+1);assert.equal(g.footprints.length,0);
});

test('patter reuses the terrain sample and has one short, limited cue per beat',()=>{
 const seed={files:['one','two'],gain:.13,rate:1,bus:'sfx'};
 const left=groundedPatterCue(seed,'dirt',1,true),right=groundedPatterCue(seed,'dirt',2,true);
 assert.equal(left.key,right.key);
 assert.equal(left.files,seed.files);
 assert.equal(left.bus,'sfx');
 assert.ok(left.gain<right.gain);
 assert.ok(left.rate>right.rate);
 assert.equal(left.maxDuration,.28);
 assert.equal(left.polyphony,4);
 assert.equal(groundedPatterCue(seed,'dirt',1,true,true).key,'diagon-step:dirt');
});
