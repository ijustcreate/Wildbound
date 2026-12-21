import test from 'node:test';
import assert from 'node:assert/strict';
import {chessIdle} from '../src/wildbound-chess-armies.mjs';
import {chessRailCell,spectatorsAt} from '../src/wildbound-chess-crowd.mjs';
import {chessView,safeChessSpectatorAnchor} from '../src/wildbound-chess-view.mjs';

test('idle phases stay bounded and do not restart together',()=>{
  for(let time=0;time<60000;time+=65){
    const phases=Array.from({length:96},(_,id)=>chessIdle(time,id));
    assert.ok(phases.every(p=>p>=0&&p<1));
    assert.ok(new Set(phases).size>=9);
    assert.ok(phases.filter((p,id)=>p<chessIdle(time+65,id)).length<75);
  }
});

test('meadow rails keep every captured foot inside the grass fade',()=>{
  for(const portrait of [true,false])for(const rx of [171,210,246]){
    const ry=portrait?152:116;
    const bounds={left:-72,right:464,top:-44,bottom:314,meadow:{rx,ry}};
    for(let i=0;i<16;i++){
      const view=chessView(i*Math.PI/8,portrait);
      for(const side of ['w','b'])for(let seat=0;seat<15;seat++){
        const [sx,sy]=view.point(...chessRailCell(side,seat));
        const [x,y]=safeChessSpectatorAnchor(sx,sy+7,bounds);
        assert.ok(Math.hypot((x-196)/rx,(y-135)/ry)<.90);
      }
    }
  }
});

test('only the regular victim disappears from a mixed Wizard lineup',()=>{
  const state={teams:{w:{regular:true},b:{}},spectators:{w:[{capture:'Q'}],b:[{capture:'p'}]},
    arrivals:new Map(),drawnView:chessView()};
  assert.deepEqual(spectatorsAt(state,5000,null).map(p=>p.piece),['p']);
  state.teams={w:{},b:{regular:true}};
  assert.deepEqual(spectatorsAt(state,5000,null).map(p=>p.piece),['Q']);
});
