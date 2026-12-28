import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Game} from '../src/core.mjs';
import {give} from '../src/items.mjs';
import {REAL_WORLD_PIXEL} from '../src/wildbound-desktop-items.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM,FELIX_ARCADE_HEARTH} from '../src/felix-arcade-layout.mjs';
import {ALLEY_SHOP_HEARTH,interactFlooHearth} from '../src/diagon-alley.mjs';
import {flooDialogueAction} from '../src/floo-travel.mjs';
import {MUSIC_TRACKS,expeditionMusicLevel,levelMusicPair,FELIX_ARCADE_MUSIC} from '../src/music.mjs';
import {AdaptiveMusic} from '../src/adaptive-music.mjs';
test('arcade room track is restricted to real Floo travel, does not override explicit/random choices',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Explorer');
 give(p.inventory,REAL_WORLD_PIXEL);give(p.inventory,'floo_powder',1);assert.ok(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM).ok);
 const room=expeditionMusicLevel(g);assert.equal(room,FELIX_ARCADE_ROOM);const pair=levelMusicPair(room);assert.strictEqual(pair.calm,FELIX_ARCADE_MUSIC);assert.strictEqual(pair.combat,pair.calm);
 assert.equal(levelMusicPair(room,'village-gate').calm.id,'village-gate');assert.equal(levelMusicPair(room,'random',()=>.9999).calm.id,MUSIC_TRACKS.at(-1).id);assert.ok(!MUSIC_TRACKS.includes(FELIX_ARCADE_MUSIC));
 g.trainTest.preparing=false;Object.assign(p,FELIX_ARCADE_HEARTH.approach);assert.ok(interactFlooHearth(g,p));flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,'floo:homestead');for(let i=0;i<9;i++)g.update(.05,{keyboard:{}});
 assert.notEqual(expeditionMusicLevel(g),room);assert.notEqual(levelMusicPair(expeditionMusicLevel(g)).calm.id,pair.calm.id);
});
test('one-room voice is audible at all intensity levels, cabinet duck, preview, mute and retirement are preserved',async()=>{
 const made=[],m=new AdaptiveMusic(file=>{const v={src:file,volume:0,paused:true,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},removeAttribute(){this.src=''},load(){}};made.push(v);return v});
 const update=(opts={},n=250)=>{for(let i=0;i<n;i++)m.update({enabled:true,volume:.4,...opts},.05)};
 m.setPair(levelMusicPair('felix-arcade'));m.resume();await Promise.resolve();update();assert.equal(m.voices.length,1);assert.ok(made[0].volume>.39&&!made[0].paused);
 update({intensity:1});assert.ok(made[0].volume>.39);update({duck:.2});assert.ok(made[0].volume>.079&&made[0].volume<.081);update({preview:true},1);assert.equal(made[0].volume,0);
 update({enabled:false},1);assert.ok(made[0].paused&&made[0].volume===0);update();await Promise.resolve();assert.ok(made[0].volume>.39&&!made[0].paused);
 m.setPair(levelMusicPair('forest'));update();assert.equal(m.voices.length,2);assert.ok(made[0].paused&&!made[0].src);m.dispose();
});
test('room music WAV is 48s, mono PCM, bounded signal with zero loop endpoints',()=>{
 const b=fs.readFileSync(new URL('../'+FELIX_ARCADE_MUSIC.file,import.meta.url));assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.readUInt16LE(22),1);assert.equal(b.readUInt32LE(24),24000);assert.equal(b.readUInt16LE(34),16);assert.equal((b.length-44)/48000,48);
 assert.equal(b.readInt16LE(44),0);assert.equal(b.readInt16LE(b.length-2),0);let max=0,sum=0;for(let i=44;i<b.length;i+=2){const s=b.readInt16LE(i)/32767;max=Math.max(max,Math.abs(s));sum+=s*s;}assert.ok(max>.45&&max<.65);const rms=Math.sqrt(sum/((b.length-44)/2));assert.ok(rms>.08&&rms<.2);
});
