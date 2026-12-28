import test from 'node:test';
import assert from 'node:assert/strict';
import {TWILIGHT_PYRAMID_CHAMBER as C,TWILIGHT_PYRAMID_ROOM as ROOM} from '../src/twilight-pyramid-layout.mjs';
import {voidPrismToneAt,VOID_PRISM_TONE_GAIN,VOID_PRISM_TONE_RADIUS,VOID_PRISM_PARTIALS} from '../src/void-prism-audio.mjs';
const hero=(id,dx=0,dy=0,extra={})=>({id,x:C.x+dx,y:C.y+dy,hp:100,twilightReality:true,wildLandsRoom:ROOM,...extra});
const game=players=>({phase:'play',trainTest:{design:{wildLands:true,activeRoom:ROOM},expeditionRoomActors:{}},players});
test('Prism emits a quiet fixed high resonance strongest at triangle, exact zero at radius',()=>{
 const p=hero(1),g=game([p]);
 const gains=[0,VOID_PRISM_TONE_RADIUS*.25,VOID_PRISM_TONE_RADIUS*.5,VOID_PRISM_TONE_RADIUS*.75,VOID_PRISM_TONE_RADIUS,VOID_PRISM_TONE_RADIUS+1].map(dx=>{p.x=C.x+dx;return voidPrismToneAt(g).gain;});
 assert.equal(gains[0],VOID_PRISM_TONE_GAIN);assert.equal(gains[2],VOID_PRISM_TONE_GAIN/2);
 assert.ok(gains[0]>gains[1]&&gains[1]>gains[2]&&gains[2]>gains[3]&&gains[3]>0);
 assert.equal(gains[4],0);assert.equal(gains[5],0);
 assert.ok(VOID_PRISM_PARTIALS.every(p=>p.frequency>1000&&p.frequency<1800));
 assert.ok(VOID_PRISM_PARTIALS.reduce((n,p)=>n+p.gain,0)*VOID_PRISM_TONE_GAIN<.04);
});
test('split listeners are isolated by exact prism room and Twilight reality; nearest eligible wins',()=>{
 const surface=hero(1,0,0,{wildLandsRoom:null}),sister=hero(2,0,0,{wildLandsRoom:'twilight-sister-prism'}),ordinary=hero(3,0,0,{twilightReality:false}),dead=hero(4,0,0,{hp:0}),far=hero(5,-100),near=hero(6,30);
 const g=game([surface,sister,ordinary,dead,far,near]);g.trainTest.design.activeRoom='twilight-maze';
 assert.equal(voidPrismToneAt(g).listenerId,6);assert.ok(voidPrismToneAt(g).pan<0);
 near.nothingDesktop=true;assert.equal(voidPrismToneAt(g).listenerId,5);assert.ok(voidPrismToneAt(g).pan>0);
 far.wildLandsRoom='twilight-maze';assert.equal(voidPrismToneAt(g).gain,0);
 g.phase='lobby';g.players=[hero(7)];assert.equal(voidPrismToneAt(g).gain,0);
});
