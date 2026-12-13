const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','factions-result.txt');
fs.mkdirSync(path.dirname(out),{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wild-factions-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 try{
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript('('+scene+')()');
  fs.writeFileSync(out,result);app.exit(0);
 }catch(error){fs.writeFileSync(out,String(error.stack));app.exit(1);}
});
async function scene(){
 await wildboundBoot.ready;
 const [{Game},{enterWildLands},{spawnBoardCardActor,wildBiomeTargets},{avoidRivals}]=await Promise.all(
  ['core','wild-lands','wild-biome-spawns','monster-factions'].map(s=>import('./src/'+s+'.mjs')));
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Scout');
 g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true});
 g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 const results=[];
 function check(ok,label){if(!ok)throw Error(label+' '+JSON.stringify(g.enemies.map(e=>[e.kind,e.x,e.hp,e.state,e.animationAction,e.wildAwareOf])));results.push(label);}
 function spawn(kind,x){
  const e=spawnBoardCardActor(g,kind,{x,y:4800},kind,0);
  delete e.fromWildboundBoard;e.wildSpawnKey='test-'+e.id;return e;
 }
 function pair(a,b,spacing=30){
  g.enemies=[];Object.assign(p,{x:5700,y:4800,invuln:0});
  return [spawn(a,6000),spawn(b,6000+spacing)];
 }
 function tick(n){for(let i=0;i<n;i++){g.time+=1/60;g.trainTest.time+=1/60;g.tickCombatActors(1/60);}}
 const intact=e=>e.hp===e.maxHp;
 const [m,s]=pair('shore_goblin','skeleton_deckhand',60);
 m.merlockCampCenter={x:m.x,y:m.y};m.merlockCamp='test-camp';
 tick(150);
 check(!intact(m)&&!intact(s)&&!m.wildRetaliation&&!s.wildRetaliation,'Merlock and deckhand close and trade damage without player attribution');
 const allies=pair('skeleton','zombie');
 tick(120);check(allies.every(intact),'Undead ignore each other');
 const rivals=pair('wolf','skeleton',90);
 const v=avoidRivals(g,rivals[0],2,0);
 check(Math.abs(v.y)>0&&Math.abs(Math.hypot(v.x,v.y)-2)<1e-6,'Beast steers around undead without accelerating');
 const beasts=pair('wolf','skeleton');tick(120);check(beasts.every(e=>!intact(e)),'Beasts fight undead');
 const blocked=pair('shore_goblin','skeleton');
 const original=g.projectileBlocked;g.projectileBlocked=()=>true;
 tick(90);g.projectileBlocked=original;check(blocked.every(intact),'Walls block combat');
 const distant=pair('shore_goblin','skeleton');p.x=5100;tick(100);
 check(distant.every(intact),'No unattended fights');
 const close=pair('shore_goblin','skeleton');tick(10);
 check(close.every(e=>e.animationAction==='attack'),'Rivals start winding up');
 p.x=5990;const hp=p.hp;tick(180);
 check(close.every(e=>intact(e)&&e.wildAwareOf?.includes(p.id))&&p.hp<hp,'Player interrupts both swings and takes priority');
 const pet={id:123456,hp:10,x:p.x+1,y:p.y,pet:true};
 const targets=wildBiomeTargets(g,close[0],[pet,p]);
 check(targets.length===1&&targets[0]===p,'Visible human takes priority over a companion');
 const [guard,intruder]=pair('shore_goblin','skeleton');
 intruder.hp=1;tick(100);
 check(intruder.hp===0&&guard.animationAction!=='attack','Survivor leaves combat after a kill');
 return results.join('\n');
}
