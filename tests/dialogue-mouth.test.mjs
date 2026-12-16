import test from 'node:test';
import assert from 'node:assert/strict';
import {dialogueChoice,dialogueTurn,speechMouth,worldMouth} from '../src/dialogue-mouth.mjs';
import {drawTurnaroundFace} from '../src/explorer-turnaround-art.mjs';

const view={npc:{id:21,name:'Keeper'},text:'Hello, traveler.',choices:[{label:'Where now?',action:'node:road'}]};
const player=()=>({id:2,ui:{shop:'npc-dialogue',node:'start',index:0}});

test('mouth timing follows consonants, vowels, pauses and the end of the line',()=>{
 assert.deepEqual(['M','O','A',',',' '].map(text=>speechMouth(text,0)),[1,2,3,0,0]);
 assert.equal(speechMouth(view.text,10),0);
 assert.equal(speechMouth(view.text,-1),0);
});

test('only the speaker moves, a menu redraw does not restart speech, and closing clears it',()=>{
 const p=player(),party=[p];
 dialogueTurn(p,view,0);
 assert.ok(worldMouth(party,view.npc,0));
 assert.equal(worldMouth(party,p,0),0);
 dialogueChoice(p,'next');
 assert.equal(dialogueTurn(p,{...view},5).mouth,0);
 dialogueChoice(p,'use');
 p.ui.node='road';
 const answer={...view,text:'At the crossroads.'};
 assert.equal(dialogueTurn(p,answer,6).player,true);
 assert.ok(worldMouth(party,p,6));
 assert.equal(worldMouth(party,view.npc,6),0);
 assert.equal(dialogueTurn(p,answer,6.5).player,false);
 assert.ok(worldMouth(party,view.npc,6.5));
 p.ui=null;
 assert.equal(worldMouth(party,view.npc,6.5),0);
});

test('different players have independent speakers and disabled actions do not start replies',()=>{
 const p=player(),q=player();q.id=3;
 dialogueTurn(p,view,0);
 dialogueTurn(q,{...view,choices:[{...view.choices[0],disabled:true}]},0);
 dialogueChoice(p,'choice:0');dialogueChoice(q,'use');
 const next={...view,text:'Take care.'};
 assert.equal(dialogueTurn(p,next,2).player,true);
 assert.equal(dialogueTurn(q,next,2).player,false);
 assert.equal(dialogueTurn(p,view,10).player,false);
});

test('all mouth shapes are anchored on haired and bald faces and hidden from behind',()=>{
 const p={head:{x:0,y:0},mouth:{x:0,y:3.5}};
 for(const bald of [false,true])for(let d=0;d<8;d++){
  const marks=[0,1,2,3].map(speechMouth=>{
   const pixels=[];
   drawTurnaroundFace({fillRect(...args){pixels.push([...args,this.fillStyle])}},p,d,
    {skin:'#d9ab76',face:'glasses',speechMouth},id=>id==='mouth',bald);
   return JSON.stringify(pixels);
  });
  assert.equal(new Set(marks).size,d>=3&&d<=5?1:4);
 }
});
