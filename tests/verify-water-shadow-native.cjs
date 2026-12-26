const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','water-shadow-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-water-shadow-')));app.disableHardwareAcceleration();app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');const data=await w.webContents.executeJavaScript('('+verify.toString()+')()');
 for(const [name,img]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(img.split(',')[1],'base64'));delete data.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...data,errors},null,2));console.log(JSON.stringify({...data,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {waterShadowPaths,paintShadowWithWater,shadowWaterContact}=await import('./src/water-shadow-composite.mjs'),{drawOutdoorSunShadows}=await import('./src/outdoor-lighting.mjs'),{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{wildLandsSurfaceAt}=await import('./src/wild-lands-world.mjs');
 const images={},checks=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 const cv=document.createElement('canvas');cv.width=360;cv.height=210;const c=cv.getContext('2d'),b={left:0,top:0,right:360,bottom:210},wet=new Path2D(),shallow=new Path2D();
 wet.rect(120,0,240,210);shallow.rect(120,0,60,210);const paths=waterShadowPaths(wet,shallow);
 const bg=()=>{c.fillStyle='#78955e';c.fillRect(0,0,120,210);c.fillStyle='#69a9a4';c.fillRect(120,0,60,210);c.fillStyle='#45858e';c.fillRect(180,0,180,210);};
 const mask=document.createElement('canvas');mask.width=360;mask.height=210;const mc=mask.getContext('2d');mc.fillStyle='#172d39';mc.beginPath();mc.moveTo(65,30);mc.lineTo(295,35);mc.lineTo(330,100);mc.lineTo(260,185);mc.lineTo(75,180);mc.closePath();mc.fill();
 const shadow=()=>{c.globalAlpha*=.34;c.drawImage(mask,0,0);};
 bg();c.save();shadow();c.restore();const before=c.getImageData(0,0,360,210).data;images['mask-before']=cv.toDataURL();
 bg();paintShadowWithWater(c,paths,b,2.3,()=>{c.save();shadow();c.restore();});const after=c.getImageData(0,0,360,210).data;images['mask-after']=cv.toDataURL();
 let landDiff=0,wetDiff=0,maxLandDelta=0,samples=[];for(let y=0;y<210;y++)for(let x=0;x<360;x++)for(let k=0;k<4;k++){const i=(y*360+x)*4+k;if(before[i]!==after[i]){if(x<120){landDiff++;maxLandDelta=Math.max(maxLandDelta,Math.abs(before[i]-after[i]));if(samples.length<12)samples.push([x,y,k,before[i],after[i]]);}else wetDiff++;}}
 ok(maxLandDelta<=1,'dry native raster shadow color unchanged within canvas alpha rounding: '+JSON.stringify({landDiff,maxLandDelta,samples}));ok(wetDiff>1000,'actual wet shadow changed');
 const pix=(a,x,y)=>a[(y*360+x)*4+1];ok(pix(after,150,90)>pix(before,150,90),'shallow shadow lighter');ok(pix(after,225,90)>pix(before,225,90),'deep shadow lighter');
 bg();paintShadowWithWater(c,paths,b,3.6,()=>{c.save();shadow();c.restore();});const next=c.getImageData(0,0,360,210).data;let phaseDiff=0;for(let y=0;y<210;y++)for(let x=120;x<360;x++){const i=(y*360+x)*4;if(after[i]!==next[i])phaseDiff++;}ok(phaseDiff>20,'water edge moves at new phase');images['mask-next-phase']=cv.toDataURL();
 // True native procedural tree caster, crossing the depth mask at low sun.
 const tree={id:'native-shore-tree',kind:'tree',procedural:true,size:104,x:92,y:84,rootY:112,forestSeed:42},sunGame={time:2.3,seed:42,sky:{elapsed:20},players:[]};
 bg();drawOutdoorSunShadows(c,sunGame,[tree],[],{strength:1,bounds:b,view:cv});let tb=c.getImageData(0,0,360,210).data;images['tree-before']=cv.toDataURL();
 bg();drawOutdoorSunShadows(c,sunGame,[tree],[],{strength:1,bounds:b,view:cv,waterPaths:paths});let ta=c.getImageData(0,0,360,210).data;images['tree-after']=cv.toDataURL();
 let treeLand=0,treeWet=0;for(let y=0;y<210;y++)for(let x=0;x<360;x++){const i=(y*360+x)*4;if(tb[i]!==ta[i])x<120?treeLand++:treeWet++;}
 ok(treeLand===0&&treeWet>20,'true native tree shadow changes only over water: '+JSON.stringify({treeLand,treeWet}));
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Shore survey');g.phase='play';g.onSound=g.persist=()=>{};if(!enterWildLands(g,{persistent:true}).ok)throw Error('wilds entry');g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;g.enemies=[];g.sky.elapsed=95;
 const d=g.trainTest.design;let best=null;
 for(let y=5250;y<=6000&&!best;y+=16)for(let x=15000;x<=16100;x+=16){if(wildLandsSurfaceAt(d,x,y)!=='grass')continue;for(const [dx,dy] of [[32,0],[-32,0],[0,32],[0,-32]]){const s=wildLandsSurfaceAt(d,x+dx,y+dy);if(s==='shallow'||s==='water'){best={x,y,dx,dy};break;}}if(best)break;}
 ok(best,'actual native shoreline found');
 Object.assign(p,{x:best.x+best.dx*.6,y:best.y+best.dy*.6,room:null,ui:null,inventory:[],equipment:{},swimming:false,hp:1000,maxHp:1000});const screen=document.createElement('canvas');screen.style.cssText='position:fixed;inset:0;width:1100px;height:720px';document.body.append(screen);
 const r=new Renderer(screen,wildboundPolishTest.assets);r.setDynamicShadows(true);r.cameraOverride={x:best.x,y:best.y,zoom:1.4};let stored=null,on=false;Object.defineProperty(r,'waterShadowPaths',{configurable:true,get(){return on?stored:null},set(v){stored=v}});
 const draw=n=>{r.draw(g,.016,{sealCapture:true});images[n]=screen.toDataURL();};
 draw('wilds-before');ok(stored?.wet,'actual native wild water coverage available');on=true;draw('wilds-after');ok(images['wilds-before']!==images['wilds-after'],'actual renderer changed');
 // Show the exact normal native projected player shadow, separately from scenery.
 const ac=document.createElement('canvas');ac.width=360;ac.height=210;const a=ac.getContext('2d');
 const paintBg=()=>{a.fillStyle='#69a9a4';a.fillRect(0,0,360,210);a.fillStyle='#78955e';a.fillRect(0,0,120,210);a.fillStyle='#45858e';a.fillRect(180,0,180,210);};
 const actor={...p,x:155,y:115,faceX:1,faceY:0,swimming:false,player:true};paintBg();r.animator.drawPlayerShadow(a,actor,2.3,48,{x:155,y:115,alpha:.4},215);images['player-before']=ac.toDataURL();
 paintBg();r.animator.drawPlayerShadow(a,actor,2.3,48,{x:155,y:115,alpha:.4,projectShadow:shadowWaterContact(paths,155,115,2.3,48)},215);images['player-after']=ac.toDataURL();ok(images['player-before']!==images['player-after'],'actual projected player shadow lightens and ripples');
 return {images,checks,landDiff,wetDiff,phaseDiff,treeLand,treeWet,best};
}
