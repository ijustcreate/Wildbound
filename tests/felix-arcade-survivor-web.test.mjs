import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame,PASSIVES} from '../src/felix-arcade-survivor.mjs';
import {HUNT_WEB,huntWebDuration,applyHuntWebRoot,tickHuntWeb,validHuntWeb} from '../src/felix-arcade-survivor-web.mjs';
const tick=(g,n=1,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
function fixture(rank=0,{wall=false}={}){
 const g=createSurvivorGame({seed:8});g.start();const d=g.exportSave(),e=d.enemies[0];
 d.wave=6;d.time=d.waveSeconds*5+1;d.waveBanner=0;d.spawnClock=d.burstClock=99;d.miniWaves=[3,5,6];d.p.hp=d.p.maxHp=600;d.p.inv=0;d.p.passives=rank?{slickboots:rank}:{};d.p.weapons=[{id:'sword',level:1,cd:99}];d.gems=[];d.projectiles=[];d.objectives=[];
 let x=d.p.x+85,y=d.p.y;
 if(wall){const b=g.inspect().buildings[0];d.p.x=b.x+b.w/2;d.p.y=b.y+16;x=b.x-26;y=d.p.y;}
 d.enemies=[{...e,id:'spider',mini:true,x,y,hp:205,maxHp:205,age:1,cast:0,warning:0,attack:0,slow:0}];assert(g.importSave(d));return g;
}
const webShot=d=>d.projectiles.find(b=>b.style==='enemy-web');
const waitShot=g=>{for(let i=0;i<120&&!webShot(g.exportSave());i++)tick(g);return webShot(g.exportSave());};
const waitDamage=g=>{const hp=g.getState().hp;for(let i=0;i<240&&g.getState().hp===hp;i++)tick(g);assert(g.getState().hp<hp);return g.exportSave();};
test('real Silk Matriarch visibly winds up then commits a slow web spit; hit roots about a second and movement/dash returns',()=>{
 const g=fixture();tick(g);assert(g.inspect().enemies[0].warning>.8);assert(!webShot(g.exportSave()));
 const shot=waitShot(g);assert(shot&&shot.hostile&&shot.r===HUNT_WEB.radius);assert(Math.abs(Math.hypot(shot.vx,shot.vy)-HUNT_WEB.speed)<.001);
 const d=waitDamage(g);assert(d.p.webRoot>.98&&d.p.webRoot<=1);assert.equal(g.getState().dashReady,false);const pos={x:d.p.x,y:d.p.y};
 const restored=createSurvivorGame();assert(restored.importSave(d));tick(restored,30,{x:-1,secondary:true});assert.equal(restored.inspect().player.x,pos.x);assert.equal(restored.inspect().player.y,pos.y);assert(restored.inspect().player.webRoot>.46);assert.equal(restored.exportSave().p.dash,0);
 const invalid=restored.exportSave();invalid.p.webRoot=99;assert(!restored.importSave(invalid));
 // Another real overlapping web during grace can cost HP but cannot extend root.
 const mid=restored.exportSave(),prior=mid.p.webRoot;mid.p.inv=0;mid.projectiles=[{...shot,uid:mid.uid+1,x:mid.p.x,y:mid.p.y-6,age:0,life:2,hit:[]}];assert(restored.importSave(mid));tick(restored,1,{x:-1});assert(restored.inspect().player.webRoot<prior);
 tick(restored,35,{x:-1});assert.equal(restored.inspect().player.webRoot,0);assert(restored.inspect().player.x<pos.x);assert(restored.getState().dashReady);
});
test('ranked waxed boots shorten the real web hit at tiers one/two and prevent root at three while damage remains',()=>{
 for(const rank of [1,2,3]){
  const g=fixture(rank);assert(waitShot(g));const s=waitDamage(g);assert.equal(s.p.webRoot,huntWebDuration(rank));assert(s.p.hp<600);
  if(rank===3)assert(g.getState().dashReady);else assert(!g.getState().dashReady);
 }
});
test('real fired web cannot root through an intact building wall; impacts only actual struck wall',()=>{
 const g=fixture(0,{wall:true});assert(waitShot(g));for(let i=0;i<240&&webShot(g.exportSave());i++)tick(g);
 assert(!webShot(g.exportSave()));assert.equal(g.getState().hp,600);assert.equal(g.inspect().player.webRoot,0);assert(g.inspect().wallDamage.length>=1);
});
test('web antidote is offered once ahead of boss and rank progression uses normal choice/item saves',()=>{
 const g=fixture();const d=g.exportSave();d.wave=5;d.time=d.waveSeconds*4+1;d.enemies=[];d.miniWaves=[3,5];d.xp=g.getState().xpNeeded;assert(g.importSave(d));tick(g);
 assert.equal(g.getState().mode,'upgrade');const card=g.getState().choices.find(c=>c.id==='p:slickboots');assert(card&&card.category==='ITEM'&&card.icon==='slickboots');assert(g.chooseUpgrade('p:slickboots'));assert.equal(g.getState().passives.slickboots,1);assert.equal(PASSIVES.slickboots.max,3);assert(g.exportSave().p.webOfferShown);
 const loaded=createSurvivorGame();assert(loaded.importSave(g.exportSave()));assert.equal(loaded.getState().passives.slickboots,1);
 const legacy=loaded.exportSave();delete legacy.p.webRoot;delete legacy.p.webGrace;delete legacy.p.webOfferShown;assert(loaded.importSave(legacy));assert.equal(loaded.inspect().player.webRoot,0);
});
test('root and anti-chain grace are bounded, and immunity does not make normal damage invulnerable',()=>{
 const p={passives:{},inv:0,dash:.2};assert.equal(applyHuntWebRoot(p),'root');assert.equal(p.webRoot,1);assert.equal(p.dash,0);tickHuntWeb(p,.5);assert.equal(applyHuntWebRoot(p),'grace');assert.equal(p.webRoot,.5);tickHuntWeb(p,2);assert.equal(p.webRoot,0);assert.equal(p.webGrace,0);
 p.passives.slickboots=3;p.inv=0;assert.equal(applyHuntWebRoot(p),'resist');assert.equal(p.webRoot,0);assert.equal(p.inv,0);assert(validHuntWeb(p));
});

test('an antidote selected during a paused root immediately shortens the remaining snare',()=>{
 const g=fixture();const d=g.exportSave();d.mode='upgrade';d.p.webRoot=.88;d.p.webGrace=2;d.choices=[{id:'w:wand',category:'SKILL',title:'Thorn Wand',description:'Test'},{id:'w:sword',category:'UPGRADE',title:'Wayfarer Blade',description:'Test'},{id:'p:slickboots',category:'ITEM',title:'Slick Boots',description:'Test'}];assert(g.importSave(d));assert(g.chooseUpgrade('p:slickboots'));assert.equal(g.getState().webRoot,.6);
});
