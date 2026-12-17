import test from 'node:test';
import assert from 'node:assert/strict';
import {legDetails,material} from '../src/explorer-kit-art.mjs';
import {legRows,writeLegTile} from '../src/rendering/characters/fitted-leg-tile.mjs';

test('projected rows retain both strips, knee and cuff over the full bend range',t=>{
  const axis=(angle,length)=>({x:Math.cos(angle),y:Math.sin(angle),length});
  let total=0,visited=0,live=0;
  const knee={x:.25,y:-.25};
  assert.equal(legRows(knee,axis(0,.001),axis(0,6),1,2,-10,20),null);
  for(const width of [.5,1,1.4])for(let i=0;i<24;i++)for(let j=0;j<24;j++){
    const a=axis(i*Math.PI/12,7.5),b=axis(j*Math.PI/12+1e-8,6.25);
    const radius=(1.79+.10*Math.max(0,Math.min(1,1-a.x*b.x-a.y*b.y)))*width;
    const left=Math.floor(2*(knee.x+Math.min(0,-a.x*a.length,b.x*b.length)-2.1*width-.5));
    const top=Math.floor(2*(knee.y+Math.min(0,-a.y*a.length,b.y*b.length)-2.1*width-.5));
    const w=Math.ceil(2*(knee.x+Math.max(0,-a.x*a.length,b.x*b.length)+2.1*width+.5))-left;
    const h=Math.ceil(2*(knee.y+Math.max(0,-a.y*a.length,b.y*b.length)+2.1*width+.5))-top;
    const rows=legRows(knee,a,b,width,radius,left,w),row={};
    for(let y=0;y<h;y++){
      const cy=(top+y+.5)/2,dy=cy-knee.y;
      rows(cy,row);
      for(let x=0;x<w;x++){
        const dx=(left+x+.5)/2-knee.x;
        const up=-dx*a.x-dy*a.y,down=dx*b.x+dy*b.y;
        const u=dx*a.y-dy*a.x,v=dx*b.y-dy*b.x;
        const inside=x>=row.start&&x<row.end;
        total++;if(inside)visited++;
        if((up>=0&&up<=a.length+1&&Math.abs(u)<=radius+.23*width)||
           (down>=0&&down<=b.length-.94&&Math.abs(v)<=radius)||
           Math.hypot(dx,dy)<=radius||Math.hypot(v,down-b.length+1.08)<=1.46*width){
          live++;
          if(!inside)assert.fail(JSON.stringify({width,i,j,x,y,row}));
        }
      }
    }
  }
  t.diagnostic(JSON.stringify({total,visited,live}));
  assert.ok(live>0&&visited<.7*total);
});

test('reused leg tile writes RGBA and transparent holes, including row starts',()=>{
  const writes=[];
  const pen={
    createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData(tile,x,y,sx,sy,w,h){
      assert.deepEqual([x,y,sx,sy],[0,0,0,0]);
      writes.push(Array.from({length:h},(_,i)=>Array.from(tile.data.slice(i*tile.width*4,(i*tile.width+w)*4))));
    }
  };
  assert.ok(writeLegTile(pen,0,0,64,64,()=>'#123456'));
  assert.ok(writeLegTile(pen,-2,0,2,2,(x,y)=>x===-.75&&y===.25?'#FED012':null));
  assert.deepEqual(writes[1],[[254,208,18,255,0,0,0,0],[0,0,0,0,0,0,0,0]]);
  assert.ok(writeLegTile(pen,0,0,2,2,()=>'#123456',(y,row)=>{
    row.start=y<.5?1:2;row.end=2;
  }));
  assert.deepEqual(writes[2],[[0,0,0,0,18,52,86,255],[0,0,0,0,0,0,0,0]]);
  assert.equal(writeLegTile(pen,0,0,2,2,x=>x>.5?'rgba(0,0,0,.5)':'#ffffff'),false);
  assert.equal(writeLegTile(pen,0,0,129,1,()=>null),false);
  assert.equal(writeLegTile({},0,0,1,1,()=>null),false);
  assert.equal(writes.length,3);
});

test('near and far knee metal and boot highlights stay valid after two tints',()=>{
  const steel=legDetails(1,true),far=legDetails(1,false);
  assert.equal(steel(-1,0,0,0,0,false,false,false),'#9db1bc');
  assert.equal(far(-1,0,0,0,0,false,false,false),'#7c8c95');
  const deep=steel(0,0,0,.25,3,false,false,false);
  assert.equal(deep,'#2c272e');
});

test('fitted legs never pass invalid colors to Canvas, including custom kits',()=>{
  for(let style=1;style<=14;style++){
    const custom=material('ink-test-'+style,style,'#54876c','#ffa680');
    for(const kit of [style,custom])for(const near of [true,false]){
      const sample=legDetails(kit,near);
      for(const thigh of [true,false])for(const rear of [true,false]){
        for(const u of [-1,0,1])for(let i=0;i<=40;i++){
          const color=sample(u,u,i/40,i/40,1,rear,false,thigh);
          if(color!=null)assert.match(color,/^#[0-9a-f]{6}$/i);
        }
      }
    }
  }
});
