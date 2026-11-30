import assert from 'node:assert/strict';
import test from 'node:test';
import {HOGWARTS_FLOORS,hogwartsCastleBlocked,hogwartsCastleRoomAt,hogwartsCastleRoomDisplayName,hogwartsThemedProps} from '../src/hogwarts-castle.mjs';
import {HOGWARTS_THEMED_ROOMS} from '../src/hogwarts-themed-props.mjs';
import {paintHogwartsThemedProp} from '../src/hogwarts-themed-prop-art.mjs';

const STEP=4;

function walkableFromStair(floor) {
  const {width,height,ports}=HOGWARTS_FLOORS[floor];
  const columns=width/STEP,rows=height/STEP;
  const cells=new Uint8Array(columns*rows),queue=[];
  const admit=(x,y)=>{
    if(x<0||x>=columns||y<0||y>=rows) return;
    const cell=y*columns+x;
    if(cells[cell]) return;
    if(hogwartsCastleBlocked(floor,x*STEP+2,y*STEP+2,9)) { cells[cell]=1; return; }
    cells[cell]=2;
    queue.push(cell);
  };
  for(const {arrival} of ports) admit(Math.floor(arrival.x/STEP),Math.floor(arrival.y/STEP));
  for(let i=0;i<queue.length;i++){
    const cell=queue[i],x=cell%columns,y=Math.floor(cell/columns);
    admit(x+1,y);admit(x-1,y);admit(x,y+1);admit(x,y-1);
  }
  return point=>cells[Math.floor(point.y/STEP)*columns+Math.floor(point.x/STEP)]===2;
}

function renderedPixels(prop,time,active=false) {
  const pixels=[];
  let scale=2,left=0,top=0;
  const transforms=[];
  const pen={
    save(){transforms.push({scale,left,top});},
    restore(){({scale,left,top}=transforms.pop());},
    translate(x,y){left+=x*scale;top+=y*scale;},
    scale(x){scale*=x;},
    fillRect(x,y,w,h){
      const x1=Math.round(left+x*scale),y1=Math.round(top+y*scale);
      const x2=Math.round(left+(x+w)*scale),y2=Math.round(top+(y+h)*scale);
      for(let row=y1;row<y2;row++)for(let col=x1;col<x2;col++)pixels[row*144+col]=this.fillStyle;
    }
  };
  paintHogwartsThemedProp(pen,{...prop,center:{x:36,y:48},altitude:0,angle:0},time,active);
  return pixels.join(',');
}

test('14 Hogwarts themed rooms place their fixtures and preserve a reachable interaction',()=>{
  const floors=new Map(Object.keys(HOGWARTS_FLOORS).map(id=>[id,walkableFromStair(id)]));
  assert.equal(HOGWARTS_THEMED_ROOMS.length,14);
  const ids=new Set(),names=new Set();
  for(const {floor,room,props:definitions} of HOGWARTS_THEMED_ROOMS){
    const props=hogwartsThemedProps(floor).filter(prop=>prop.room===room);
    assert.deepEqual(props.map(prop=>prop.id),definitions.map(prop=>prop.id),room);
    assert.equal(props.length,['Classroom B','Classroom D'].includes(room)?6:13,room);
    for(const prop of props){
      ids.add(prop.id);names.add(prop.name);
      assert.equal(hogwartsCastleRoomAt(floor,prop.center.x*2,prop.center.y*2),room,prop.name);
    }
    const interactive=props.filter(prop=>prop.interaction);
    assert.equal(interactive.length,1,room);
    const [{anchor,name}]=interactive;
    assert.equal(hogwartsCastleBlocked(floor,anchor.x,anchor.y,9),false,name);
    assert.ok(floors.get(floor)(anchor),`${room} interaction is reachable from a stair or entrance`);
  }
  assert.equal(ids.size,168);
  assert.equal(names.size,168);
});

test('the 42 room animations and 14 triggered responses change the actual pixel art',()=>{
  let animated=0,interactive=0;
  for(const {floor,room} of HOGWARTS_THEMED_ROOMS){
    const props=hogwartsThemedProps(floor).filter(prop=>prop.room===room);
    assert.equal(props.filter(prop=>prop.animation).length,3,room);
    for(const prop of props){
      const idle=renderedPixels(prop,0);
      if(prop.animation){
        const frames=Array.from({length:16},(_,i)=>renderedPixels(prop,i/8));
        assert.ok(frames.some(frame=>frame!==idle),`${prop.name} changes on screen`);
        animated++;
      }
      if(prop.interaction){
        assert.notEqual(renderedPixels(prop,0,true),idle,`${prop.name} shows active feedback`);
        interactive++;
      }
    }
  }
  assert.equal(animated,42);
  assert.equal(interactive,14);
});

test('Hogwarts displays named subjects while stable room identifiers remain available to existing routes',()=>{
 const floor='hogwarts-floor-2';
 const identities=[['Classroom A','Transfiguration Classroom',289,800],['Classroom B','Defence Classroom',289,893],
  ['Classroom C','Charms Classroom',457,800],['Classroom D','Arithmancy Classroom',457,893]];
 for(const [id,name,x,y] of identities){
  assert.equal(hogwartsCastleRoomAt(floor,x*2,y*2),id);
  assert.equal(hogwartsCastleRoomDisplayName(floor,x*2,y*2),name);
 }
});
