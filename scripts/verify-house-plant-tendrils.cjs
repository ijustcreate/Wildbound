const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source';
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-house-vines-')));
app.commandLine.appendSwitch('mute-audio');app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:760,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),168000);
 try{await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
 const data=await win.webContents.executeJavaScript('('+verify.toString()+')()');
 const out=path.join(root,'test-output','house-plant-tendrils',label);fs.mkdirSync(out,{recursive:true});
 for(const [name,image]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
 delete data.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{wildBoardCards},{beginBoardEncounter},{wildHomestead},{findHouseTendrilPath},{clearShot},{expeditionCreatureRenderSize}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-board-cards.mjs'),import('./src/wild-board-encounters.mjs'),import('./src/wild-homestead-layout.mjs'),import('./src/house-plant-tendrils.mjs'),import('./src/navigation.mjs'),import('./src/expedition-render-size.mjs')]);
 const m=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Vine tester'),canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,m.assets),checks=[],images={};
 const ok=(v,s)=>{if(!v)throw Error(s+' after '+checks.join(' | '));checks.push(s)};
 m.game=g;m.renderer=r;m.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=m.assets.library;if(m.paused)m.resume();
 ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'Actual Wildbound starter adventure');
 g.trainTest.preparing=false;g.trainTest.finalGame.opened=true;const house=wildHomestead(g.trainTest.design),s=g.trainTest.homesteadBoard={pawns:[{id:p.id,device:p.device,name:p.name,color:p.color,hp:p.hp,progress:0,boardProgress:0,rolls:0}],turnOrder:[],turn:0,round:1,locked:false,roll:null,rollCooldown:0,event:null},home={x:p.x,y:p.y};
 const q=beginBoardEncounter(g,s,wildBoardCards.find(c=>c.id==='wild-11'),home,p.id,home);
 const e=g.enemies.find(a=>a.group===q.group&&a.kind==='carnivorous_flower');ok(e,'Actual board event spawns native hungry bloom');
 Object.assign(e,{boardPlantRole:'giant',vineTendrilCount:3,boardPlantScale:1.7,plantVariant:'maw'});p.hp=p.maxHp=9000;p.invuln=0;
 // Use native floor cells in adjacent rooms. Require a blocked direct segment
 // and a real collision-clear routed alternative through an open doorway.
 const cells=[];for(const z of house.floorZones||[])for(let x=z.x+16;x<z.x+z.w-12;x+=24)for(let y=z.y+16;y<z.y+z.h-12;y+=24)if(!g.blocked(x,y,8,false,false,false,0))cells.push({x,y});
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 let pair;for(const a of cells.filter(a=>distance(a,e)<140)){for(const b of cells.filter(b=>distance(a,b)>95&&distance(a,b)<260)){if(clearShot(g,a,b,5))continue;const path=findHouseTendrilPath(g,e,a,b,440);if(path.length>=3&&distance(path.at(-1),b)<2){pair={a,b,path};break;}}if(pair)break;}
 ok(pair,'Actual furnished house has routed path around wall through clearance');
 Object.assign(e,pair.a);Object.assign(p,pair.b);g.enemies=g.enemies.filter(a=>a===e||a.faction==='ally');g.openingBoard=false;
 const frame=name=>{r.cameraOverride={x:(e.x+p.x)/2,y:(e.y+p.y)/2,zoom:1.6};r.trainScene=null;r.draw(g,.016,{sealCapture:true});images[name]=canvas.toDataURL();};
 frame('01-native-bloom-before');
 const advance=n=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:{}});};
 advance(65);const vines=e.houseVines;ok(vines?.length===3,'Actual combat tick grows exactly three giant vines');
 ok(vines.filter(v=>v.path.length>2).length>=2,'Independent giant vines are extended');ok(expeditionCreatureRenderSize(e)>43,'Native giant renderer larger');
 const v=vines.find(v=>v.path.length>4&&['grow','probe','holding'].includes(v.phase))||vines.find(v=>v.path.length>4);
 ok(v,'Native vine follows turn');for(const a of vines)for(let i=1;i<a.path.length;i++)for(let j=0;j<=5;j++){const x=a.path[i-1].x+(a.path[i].x-a.path[i-1].x)*j/5,y=a.path[i-1].y+(a.path[i].y-a.path[i-1].y)*j/5;ok(!g.blocked(x,y,4,false,false,false,0),'segment clear '+i+' '+j);}
 frame('02-native-extended');
 let hit;for(const q of v.path.slice(2,-2)){for(let i=0;i<12;i++){const a=i*Math.PI/6,loc={x:q.x+Math.cos(a)*25,y:q.y+Math.sin(a)*25};if(!g.blocked(loc.x,loc.y,8,false,false,false,0)&&clearShot(g,loc,q,2)){hit={loc,q};break;}}if(hit)break;}
 ok(hit,'Actual clear player position adjacent to vine');Object.assign(p,hit.loc,{faceX:(hit.q.x-hit.loc.x)/25,faceY:(hit.q.y-hit.loc.y)/25});p.equipment.hand1='sword';p.attack=0;p.cooldown=0;
 ok(g.attack(p),'Actual sword attack starts');for(let i=0;i<15&&!v.fragment;i++)advance(1);
 ok(v.fragment&&v.phase==='retract','Native sword cuts vine, separate fragment and retract');frame('03-cut');
 const len=v.length;advance(7);ok(v.length<len,'Connected end retracts');frame('04-shrivelling');
 advance(35);ok(!v.fragment,'Detached vine shrivels away');
 advance(80);ok(v.cycle>1,'Root can regrow another vine');frame('05-regrowth');
 return {checks:checks.filter(x=>!x.startsWith('segment clear')),segmentChecks:checks.filter(x=>x.startsWith('segment clear')).length,images};
}

