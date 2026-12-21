import test from 'node:test';
import assert from 'node:assert/strict';
import {CHESS_VIGNETTES,createChessVignetteState,pickChessVignette} from '../src/wildbound-chess-vignettes.mjs';

const roles=['p','n','b','r','q'];
const actors=roles.flatMap(type=>Array.from({length:3},(_,i)=>({id:{type,i},type,side:'w'})));
const ids=actors.map(a=>a.id);

test('contains exactly 45 unique, reachable scenes with bounded choreography and short lines',()=>{
  assert.equal(CHESS_VIGNETTES.length,45);
  assert.equal(new Set(CHESS_VIGNETTES.map(c=>c.id)).size,45);
  for(const c of CHESS_VIGNETTES){
    assert.ok(['approach','gather','none'].includes(c.move));
    assert.equal(c.roles.length,c.beats.length);
    assert.equal(c.roles.length,c.move==='gather'?3:2);
    assert.ok(c.roles.every(r=>r==='*'||roles.includes(r)));
    assert.ok(c.beats.every(b=>b.emote&&b.text.length<=18),c.id);
  }
});

test('all 45 scenes can be selected, using real captured-piece roles',()=>{
  const seen=new Set();
  // More than one queen is possible after promotion; no actual king capture is needed.
  for(let seed=1;seed<=150;seed++){
    const state=createChessVignetteState(seed,{chance:1,initialDelay:0});
    for(let i=0;i<50;i++){
      const event=pickChessVignette(state,actors,i*50000);
      assert.ok(event.actors.every(a=>ids.includes(a.id)));
      assert.equal(new Set(event.actors.map(a=>a.id)).size,event.actors.length);
      seen.add(event.id);
    }
  }
  assert.deepEqual([...seen].sort(),CHESS_VIGNETTES.map(v=>v.id).sort());
});

test('requested queen comfort, knight hero worship, and bishop group prayer are role-specific',()=>{
  const choose=(desired,cast)=>{
    const state=createChessVignetteState(8291,{chance:1,initialDelay:0});
    for(let i=0;i<40;i++){
      const event=pickChessVignette(state,cast,i*50000);
      if(event?.id===desired)return event;
    }
  };
  const named=(id,type,side='w')=>({id,type,side});
  assert.deepEqual(choose('queen-comfort',[named('pawn','Pawn'),named('queen','Q')]).actors.map(a=>[a.id,a.emote]),[['pawn','sad'],['queen','heart']]);
  assert.deepEqual(choose('knight-idol',[named('pawn','P'),named('knight','Knight')]).actors.map(a=>a.id),['pawn','knight']);
  const prayer=choose('bishop-meditation',[named('bishop','B'),named('rook','R'),named('pawn','P')]);
  assert.equal(prayer.move,'gather');
  assert.equal(prayer.actors[0].id,'bishop');
  assert.deepEqual(new Set(prayer.actors.map(a=>a.id)),new Set(['bishop','rook','pawn']));
});

test('team casting, rarity, prior actors and recent scene limits stay independent of redraws',()=>{
  const s=createChessVignetteState(9520);
  const out=[];
  const full=actors.concat(actors.map(a=>({id:{...a.id},type:a.type,side:'b'})));
  for(let now=0;now<=1800000;now+=16){
    const event=pickChessVignette(s,full,now);
    if(!event)continue;
    allSameTeam(event,full);
    assert.ok(now>=6500);
    assert.ok(!out.slice(-6).some(x=>x.id===event.id));
    if(out.length)assert.ok(event.started-out.at(-1).started>=15000);
    for(const close of out.filter(x=>now-x.started<26000)){
      assert.ok(!close.actors.some(a=>event.actors.some(b=>a.id===b.id)));
    }
    out.push(event);
  }
  assert.ok(out.length>=10&&out.length<=52,out.length);
  function allSameTeam(e,roster){
    assert.equal(new Set(e.actors.map(a=>roster.find(r=>r.id===a.id).side)).size,1);
  }
});

test('never casts across teams and supports deterministic quiet and replay modes',()=>{
  const make=seed=>createChessVignetteState(seed,{chance:1,initialDelay:0});
  const opponents=[{id:1,type:'p',side:'w'},{id:2,type:'q',side:'b'}];
  assert.equal(pickChessVignette(make(6),opponents,0),null);
  const quiet=createChessVignetteState(7,{chance:0,initialDelay:0});
  assert.equal(pickChessVignette(quiet,actors,0),null);
  assert.deepEqual(pickChessVignette(make(11),actors,0),pickChessVignette(make(11),actors,0));
});
