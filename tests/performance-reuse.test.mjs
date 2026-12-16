import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../src/render.mjs';
import {buildShadowMask,rayMarchShadow} from '../src/realtime-shadows.mjs';
import {worldLightField} from '../src/world-lighting.mjs';

test('loot selection is shared for prompts, including empty and occupied selections',()=>{
  let searches=0,widths=0;
  const labels=[];
  const ctx=new Proxy({
    measureText(text){widths++;return {width:text.length*5};},
    fillText(text){labels.push(text);}
  },{get:(obj,key)=>obj[key]??(()=>{})});
  const renderer=Object.assign(Object.create(Renderer.prototype),{ctx,camera:{x:100,y:100,zoom:1},showLootDetails:true});
  const hero={id:1,hp:100,x:100,y:100,inventory:[],input:'keyboard'};
  const loot={id:42,type:'arrow',qty:1,x:102,y:100,source:'Cache test'};
  let selected=loot;
  const game={players:[hero],phase:'play',time:1,nearbyLoot(){searches++;return selected;}};
  function frame(){
    renderer.drawLootItems(game,400,300,[],false);
    renderer.lootPrompts(game,400,300);
  }
  frame();frame();
  assert.equal(searches,2);assert.equal(widths,3);
  assert.equal(labels.filter(t=>t===loot.source).length,2);
  selected=null;frame();
  assert.equal(searches,3);assert.equal(labels.length,6);
  hero.ui={};frame();assert.equal(searches,3);
  hero.ui=null;selected=loot;loot.source='New label';frame();
  assert.equal(widths,4);assert.ok(labels.includes(loot.source));
});

test('prepared rays retain exact scalar intersections around half-cell boundaries',()=>{
  const m={width:37,height:27,cellSize:2,raySteps:18,bias:3,darkness:.45};
  const plane=k=>Uint8Array.from({length:m.width*m.height},(_,i)=>i*k%73);
  const planes={ground:plane(7),detail:plane(13),back:plane(19)};
  for(const azimuth of [0,30,60,90,120,150,225,270,330])for(const soft of [false,true]){
    const elevation=33,angle=azimuth*Math.PI/180;
    const mask=buildShadowMask(m,{planes,azimuth,elevation,soft});
    for(let i=0;i<mask.length;i++){
      const strength=rayMarchShadow(m,planes,i%m.width,Math.floor(i/m.width),{
        dx:Math.cos(angle),dy:Math.sin(angle),elevation:elevation*Math.PI/180,soft
      });
      assert.equal(mask[i],Math.round(m.darkness*255*strength));
    }
  }
});

test('same-frame light reuse responds to moving actors and in-place source changes',()=>{
  const game={time:2,players:[],scenery:[],enemies:[{x:50,y:60,hp:1,id:2}]};
  const sources=[{x:80,y:80,radius:200}];
  const first=worldLightField(game,sources);
  assert.equal(worldLightField(game,sources),first);
  game.enemies[0].x+=20;
  const moved=worldLightField(game,sources);
  assert.notEqual(moved,first);
  sources[0].radius+=20;
  assert.notEqual(worldLightField(game,sources),moved);
});
