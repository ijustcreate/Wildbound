import test from 'node:test';
import assert from 'node:assert/strict';
import {articulatedShadowGeometry,articulatedLightVolumes,castArticulatedShadow} from '../src/articulated-shadow-geometry.mjs';
import {scorpionArtPose} from '../src/scorpion-pose.mjs';
import {propLightGeometry,worldLightField} from '../src/world-lighting.mjs';
const actor=kind=>({id:1,kind,x:100,y:100,faceX:1,faceY:0,hp:100,moving:true,step:3,state:'hunt'});
const spans=(a,time,dx,dy)=>{const result=[];castArticulatedShadow({rect:(...r)=>result.push(r)},a,time,dx,dy,2,{left:0,top:0,right:250,bottom:250});return result};
test('snake shadow follows all eight native facings and real locomotion/attack frames',()=>{
 const a=actor('snake'),frames=new Set();
 for(let i=0;i<8;i++){a.faceX=Math.cos(i*Math.PI/4);a.faceY=Math.sin(i*Math.PI/4);const p=articulatedShadowGeometry(a,1);assert.ok(p.length>=12);frames.add(JSON.stringify(spans(a,1,1,.2)));}
 assert.ok(frames.size>=7);
 const before=spans(a,1,1,.2);a.step+=9;assert.notDeepEqual(spans(a,2,1,.2),before);assert.notDeepEqual(spans(a,2,-1,-.2),spans(a,2,1,.2));
});
test('scorpion regular rig uses exact shared moving leg joints and raised sting tail',()=>{
 const a=actor('scorpion'),pose=scorpionArtPose(a,1);assert.equal(pose.legs.length,8);
 const walk=articulatedShadowGeometry(a,1);a.step+=9;assert.notDeepEqual(articulatedShadowGeometry(a,1),walk);
 const z=Math.max(...walk.map(p=>Math.max(p.a[2],p.b[2])));a.state='sting';const raised=articulatedShadowGeometry(a,1);assert.ok(Math.max(...raised.map(p=>Math.max(p.a[2],p.b[2])))>z);
 assert.equal(raised[0].a[2],pose.legs[0][0][2]*43/47*.82);
});
test('scorpion matriarch uses native rig directions and limb pose',()=>{
 const a=actor('scorpion_boss');const p=articulatedShadowGeometry(a,0);assert.ok(p.length>=30);
 a.faceX=0;a.faceY=-1;assert.notDeepEqual(articulatedShadowGeometry(a,1),p);
});
test('point-light field moves with real scorpion raised tail rather than an upright generic cylinder',()=>{
 const a=actor('scorpion'),s={x:70,y:80,height:30,radius:150},g={time:1,enemies:[a],players:[],scenery:[]};
 const old=worldLightField(g,[s]);assert.ok(old.volumes.length>2);assert.ok(old.volumes.every(v=>v.owner==='actor:1'));
 a.state='sting';g.time=2;const next=worldLightField(g,[s]);assert.ok(next.volumes.length>2);assert.notEqual(next.revision,old.revision);
 assert.ok(Math.max(...next.volumes.map(v=>v.maxZ))>Math.max(...old.volumes.map(v=>v.maxZ)));
 assert.equal(articulatedLightVolumes(actor('wolf'),1),null);
});
test('native rock geometry matches low sandstone and tall coastal cliffs including mined height; cactus retains five branches',()=>{
 const rock={id:'coast:1',kind:'rock',coastal:true,beachCliff:true,x:100,y:70,rootY:100,size:150};
 const h=p=>Math.max(...propLightGeometry(p).volumes.map(v=>v.maxZ));
 assert.ok(h(rock)>rock.size*.42);const before=h(rock);rock.maxChunks=10;rock.chipped=8;assert.ok(h(rock)<before);rock.depleted=true;assert.equal(propLightGeometry(rock).volumes.length,0);
 const sandstone={kind:'rock',x:100,y:70,rootY:100,size:64,_biome:'desert'};assert.equal(h(sandstone),42);assert.equal(propLightGeometry(sandstone).volumes.length,2);
 const cactus={kind:'cactus',size:64,x:100,y:70,rootY:100};assert.equal(propLightGeometry(cactus).volumes.length,5);assert.ok(propLightGeometry(cactus).volumes.some(v=>v.x<100)&&propLightGeometry(cactus).volumes.some(v=>v.x>100));
});
