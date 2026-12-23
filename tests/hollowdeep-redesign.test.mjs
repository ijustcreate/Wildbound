import test from 'node:test';import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';
import {wildLandsTravel,wildLandsInteract,wildLandsBlocked,WILD_LANDS_EXIT} from '../src/wild-lands-world.mjs';
import {nativeWildTile,nativeWildProps} from '../src/wild-native-biomes.mjs';
import {hollowdeepContourDistance} from '../src/hollowdeep-contour.mjs';
import {HOLLOWDEEP_CHAMBERS,hollowdeepGalleryAt} from '../src/hollowdeep-gallery.mjs';
import {HOLLOWDEEP_PROP_SITES,HOLLOWDEEP_PROPS} from '../src/hollowdeep-props.mjs';
import {realmFootprint} from '../src/realm-world.mjs';
const setup=()=>{const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.start();g.persist=()=>{};enterWildLands(g,{persistent:true});wildLandsTravel(g,'caverns');wildLandsInteract(g,p);const t=g.trainTest;t.streamDisabled=true;assert.equal(t.design.activeRoom,'caverns');return{g,p,t};};
test('new authored Hollowdeep chambers all connect to entrance on existing dry cell topology, with the boss core dry',()=>{
 const {t}=setup();const snap=n=>Math.floor(n/32)*32+16;const key=(x,y)=>`${x}:${y}`;
 const q=[[snap(WILD_LANDS_EXIT.x),snap(WILD_LANDS_EXIT.y-150)]],visited=new Set([key(...q[0])]);
 for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[32,0],[-32,0],[0,32],[0,-32]]){const nx=x+dx,ny=y+dy,k=key(nx,ny);if(nx<6530||nx>9470||ny<3930||ny>5870||visited.has(k)||nativeWildTile(t,nx,ny)!=='cave_floor')continue;visited.add(k);q.push([nx,ny]);}}
 for(const chamber of HOLLOWDEEP_CHAMBERS)assert.ok(visited.has(key(snap(chamber.x),snap(chamber.y))),chamber.name);
 assert.ok(visited.size>3400);for(let i=0;i<48;i++){const x=8000+Math.cos(i*Math.PI/24)*215,y=4800+Math.sin(i*Math.PI/24)*215;assert.equal(nativeWildTile(t,x,y),'cave_floor');assert.equal(wildLandsBlocked(t.design,x,y,t,8),false);}
});
test('rounded edge does not change any original solid or open cell centre, and visually scoops off square tile corners',()=>{
 const open=(x,y)=>x<0||y<0;
 for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)assert.equal(hollowdeepContourDistance(x*32+16,y*32+16,open)<0,open(x,y));
 const differences=[];for(let y=-16;y<48;y+=2)for(let x=-16;x<48;x+=2)if((hollowdeepContourDistance(x,y,open)<0)!==open(Math.floor(x/32),Math.floor(y/32)))differences.push([x,y]);assert.ok(differences.length>15);
});
test('all eleven authored realm props are accepted once on dry floor with correct collision footprints',()=>{
 const {t}=setup();const props=nativeWildProps(t,{left:6530,top:3930,right:9470,bottom:5870}).filter(p=>p.hollowdeepAuthored);assert.equal(props.length,11);assert.equal(new Set(props.map(p=>p.id)).size,11);
 for(const [kind,x,y]of HOLLOWDEEP_PROP_SITES){const p=props.find(q=>q.kind===kind),d=HOLLOWDEEP_PROPS[kind];assert.ok(p,kind);assert.equal(nativeWildTile(t,x,y),'cave_floor',kind);const b=realmFootprint(p);if(d.class==='small')assert.equal(b,null);else {assert.equal(b.w,d.collisionWidth);assert.equal(b.h,d.collisionDepth);assert.equal(nativeWildTile(t,b.x+3,b.y+3),'cave_floor',kind);assert.equal(nativeWildTile(t,b.x+b.w-3,b.y+b.h-3),'cave_floor',kind);}}
});
