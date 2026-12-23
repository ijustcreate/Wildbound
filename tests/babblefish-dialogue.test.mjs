import test from 'node:test';
import assert from 'node:assert/strict';
import {BABBLEFISH_DIALOGUE,BABBLEFISH_ALIASES,BABBLEFISH_PAIRS,BABBLEFISH_EMOTES,babblefishSpecies,babblefishLines} from '../src/babblefish-dialogue.mjs';
import {DIAGON_CRITTER_SPECIES} from '../src/diagon-critter-species.mjs';
import {GRAVEYARD_CRITTER_KINDS} from '../src/graveyard-ecology.mjs';
import {PEACEFUL_FAUNA_KINDS,WILD_FAUNA_KINDS} from '../src/wild-fauna-data.mjs';
import {REALM_FAUNA} from '../src/realm-life.mjs';
import {TAMABLE_KINDS,ADOPTABLE_SPIDER_KINDS} from '../src/hunter-pets.mjs';

test('all native voice pools have exactly 20 short original lines, except cats have 80',()=>{
 const all=[];
 for(const [species,lines]of Object.entries(BABBLEFISH_DIALOGUE)){
  assert.equal(lines.length,species==='cat'?80:20,species);
  assert.ok(lines.every(line=>line.length>=8&&line.length<=52),species);
  assert.ok(Object.isFrozen(lines),species);
  all.push(...lines);
 }
 assert.equal(new Set(all).size,all.length,'no duplicate text, even across species');
 assert.equal(all.length,1080);
});

test('native registrations, map wildlife and pets resolve to appropriate voices, including caught item aliases',()=>{
 const native=[...Object.keys(DIAGON_CRITTER_SPECIES),...GRAVEYARD_CRITTER_KINDS,...PEACEFUL_FAUNA_KINDS,...WILD_FAUNA_KINDS,...Object.values(REALM_FAUNA).flat(),...TAMABLE_KINDS,...ADOPTABLE_SPIDER_KINDS,
 'graveyard_cat','wizard_mouse','white_mouse','dragonfly','frog','fairy','bird','scavenger','crab','fish','gull','pelican','squirrel','sparrow','butterfly','silverfish','reedfish','trout','chocolate_frog','snowy_owl','great_owl','parrot','beholder','scooby_doo'];
 for(const kind of native){assert.ok(babblefishLines(kind).length>=20,kind);assert.equal(babblefishSpecies('caught_'+kind),babblefishSpecies(kind),kind);}
 for(const [alias,species] of Object.entries(BABBLEFISH_ALIASES))assert.equal(babblefishSpecies(alias),species,alias);
 assert.equal(babblefishSpecies({kind:'great_owl',owlVariant:'parrot'}),'parrot');
 assert.equal(babblefishSpecies({kind:'moonvein_butterfly',id:'candle-moth'}),'moth');
 assert.equal(babblefishSpecies({kind:'graveyard_cat',name:'Mrs. Norris'}),'cat');
 assert.equal(babblefishSpecies('player'),null);
});

test('contextual exchanges and emote cues reference known pools, all paired lines fit bubbles',()=>{
 assert.ok(Object.keys(BABBLEFISH_PAIRS).length>=30);
 for(const [key,exchanges]of Object.entries(BABBLEFISH_PAIRS)){
  assert.ok(key.split(':').every(species=>BABBLEFISH_DIALOGUE[species]),key);
  for(const pair of exchanges){assert.equal(pair.length,2,key);assert.ok(pair.every(line=>line.length<=52),key);}
 }
 for(const [species,emotes]of Object.entries(BABBLEFISH_EMOTES)){assert.ok(BABBLEFISH_DIALOGUE[species]);assert.ok(emotes.every(e=>['heart','happy','sleep','question','sad','surprise','sparkle'].includes(e)));}
});
