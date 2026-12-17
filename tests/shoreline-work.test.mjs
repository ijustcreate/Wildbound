import test from 'node:test';
import assert from 'node:assert/strict';
import {bankRibbon,prepareBankRun,paintBankRun,touchesBlock,bankViewport} from '../src/rendering/railway/bank-geometry.mjs';
import {shoreStrip} from '../src/ocean-wash.mjs';

function trace(){
  return {commands:[],moveTo(x,y){this.commands.push('M',x,y);},
    lineTo(x,y){this.commands.push('L',x,y);},closePath(){this.commands.push('Z');}};
}
test('all rounded shore and ripple phases preserve original commands at seams and negative positions',()=>{
  const old=[trace(),trace()],next=[trace(),trace()];
  for(let i=0;i<48;i++){
    const x=128*(i%3-1),y=40-i*2,nx=Math.cos(i),ny=Math.sin(i);
    const run={a:[x,y,nx,ny],b:[x-ny*16,y+nx*16,nx,ny],bend:i%3!==0};
    const prepared=prepareBankRun(run);
    for(let frame=0;frame<96;frame++){
      const t=frame/12,slip=Math.round(Math.sin(t*1.8+x*.161-y*.13));
      bankRibbon(old[0],run,.8+slip,2+slip);
      if(run.bend&&Math.sin(t*1.35+x*.14+y*.091)>.31)shoreStrip(old[1],x,y,nx,ny,5+slip,6+slip);
      paintBankRun(next[0],next[1],prepared,t);
    }
    assert.ok(touchesBlock(prepared,x-8,y-8,16));
    assert.ok(!touchesBlock(prepared,x+30,y+30,128));
  }
  assert.deepEqual(next[0].commands,old[0].commands);
  assert.deepEqual(next[1].commands,old[1].commands);
});

test('each camera and offscreen target gets its own conservative bounds',()=>{
  const c={canvas:{width:640,height:360},globalCompositeOperation:'source-over',filter:'none',
    getTransform:()=>({a:2,b:0,c:0,d:2,e:-200,f:60})};
  const view=bankViewport(c);
  assert.ok(touchesBlock(view,420,0,128));
  assert.ok(!touchesBlock(view,430,0,128));
  assert.ok(touchesBlock(view,0,0,128));
  assert.equal(bankViewport({...c,shadowOffsetX:30}),null);
  assert.equal(bankViewport({...c,filter:'blur(5px)'}),null);
  assert.equal(bankViewport({...c,getTransform:()=>({a:1,b:1,c:0,d:1,e:0,f:0})}),null);
  const distant=bankViewport({...c,getTransform:()=>({a:.5,b:0,c:0,d:.5,e:-4000,f:0})});
  assert.ok(!touchesBlock(distant,0,0,128));
  assert.ok(touchesBlock(distant,8000,0,128));
});
