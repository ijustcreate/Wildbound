import test from 'node:test';
import assert from 'node:assert/strict';
import {chessMoveCues,synthesizeChess,tickChessAudio} from '../src/wildbound-chess-audio.mjs';
const context={sampleRate:22050,createBuffer(_,length){const wave=new Float32Array(length);return {getChannelData:()=>wave}}};
test('regular move, capture, wizard cast and finish have distinct bounded marks',()=>{
 assert.deepEqual(chessMoveCues({duration:225}),[[0,'slide'],[225,'set']]);
 assert.deepEqual(chessMoveCues({capture:'P',duration:225}),[[0,'slide'],[225,'take']]);
 assert.deepEqual(chessMoveCues({wizard:true,cast:true,capture:'P',hit:500,occupy:1650,duration:2310,notation:'Bxf7+'}),[[0,'cast'],[500,'spellHit'],[1650,'rise'],[2310,'check']]);
});
test('synthesized samples are bounded, quiet at boundaries and reproducible',()=>{
 const names=['slide','set','take','march','charge','cast','spellHit','clash','rise','greet','formation','check'];
 for(const name of names){
   const wave=synthesizeChess(context,'chess-'+name).getChannelData();
   assert.ok(wave.length<=context.sampleRate*.4);
   assert.ok(wave.every(x=>Number.isFinite(x)&&Math.abs(x)<=1));
   assert.ok(Math.abs(wave[0])<1e-6&&Math.abs(wave.at(-1))<.004);
   assert.ok(wave.some(x=>Math.abs(x)>.12));
   assert.deepEqual(wave,synthesizeChess(context,'chess-'+name).getChannelData());
 }
});
test('healthy redraws play one cue per mark; stale frames do not backlog',()=>{
 const played=[],audio={play(cue){assert.equal(cue.bus,'sfx');assert.equal(cue.spatial,false);played.push(cue.key);}};
 const motion={started:0,duration:225};
 for(const now of [0,16,80,226,229,300])tickChessAudio(audio,motion,null,now);
 assert.deepEqual(played,['chess-slide','chess-set']);
 const ceremony={started:350};
 for(const now of [350,930,931,1720,1750])tickChessAudio(audio,null,ceremony,now);
 assert.deepEqual(played.slice(-3),['chess-march','chess-greet','chess-formation']);
 const stale={started:20,duration:225};
 tickChessAudio(audio,stale,null,2000);
 assert.equal(played.length,5);
});
