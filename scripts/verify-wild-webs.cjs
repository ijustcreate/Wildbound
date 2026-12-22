const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
const baseline=process.argv.includes('--baseline');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const child=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,...process.argv.slice(2),'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000,windowsHide:true});process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');process.exit(child.status??1);}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/wild-webs',baseline?'baseline':'source');fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(out,'isolated-profile'));app.commandLine.appendSwitch('mute-audio');const timer=setTimeout(()=>app.exit(1),140000);
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}}),errors=[];win.webContents.setAudioMuted(true);win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});try{await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});const result=await win.webContents.executeJavaScript(`(${survey})(${baseline})`);for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete result.images;const report={...result,errors,muted:win.webContents.isAudioMuted()};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);}catch(e){console.error(e.stack);clearTimeout(timer);app.exit(1);}});
async function survey(baseline){
 await wildboundBoot.ready;window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{syncWildWebs},{drawGroundWeb,webRasterStats},{webSlow}]=await Promise.all([import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-biome-spawns.mjs'),import('./src/spider-web-art.mjs'),import('./src/expansion.mjs')]);
 const tools=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Web scout');g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;enterWildLands(g,{persistent:true,homeStart:true});tools.show('play');g.trainTest.preparing=false;g.trainTest.noticeUntil=0;g.sky.elapsed=120;
 const canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,tools.assets);tools.renderer=r;
 const x=6000,y=4800;Object.assign(p,{x:x+70,y:y+90,invuln:999});
 const brood=[{id:90001,kind:'spider',x:x-32,y:y-12,hp:70,maxHp:70},{id:90002,kind:'spider_egg',x:x+25,y:y+10,hp:24,maxHp:24,hatchIn:20}].map((e,i)=>({...e,group:'web-review',nestX:x,nestY:y,homeX:e.x,homeY:e.y,wildSpawnKey:'web-review:'+i,wildSpawnRoom:'surface',faceX:0,faceY:1,state:'idle',speed:0,damage:0}));
 g.enemies=brood;g.webs=[];syncWildWebs(g);const web=g.webs[0],images={},checks=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 const shot=name=>{r.trainScene=null;r.cameraOverride={x,y,zoom:1.7};r.draw(g,0,{sealCapture:true});images[name]=canvas.toDataURL();};
 shot('01-active');if(baseline)return {images,checks};
 r.trainScene=null;r.cameraOverride=null;r.draw(g,0);images['01-native-camera']=canvas.toDataURL();
 const raster=progress=>{const c=document.createElement('canvas');c.width=340;c.height=260;drawGroundWeb(c.getContext('2d'),{x:170,y:130,radius:145,clearProgress:progress});return c;};
 const intact=raster(0),half=raster(.5),gone=raster(1);images['silk-active']=intact.toDataURL();images['silk-half']=half.toDataURL();
 const data=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data,a=data(intact),b=data(half);let count=0,outerA=0,outerB=0,innerA=0,innerB=0;
 for(let yy=0;yy<intact.height;yy++)for(let xx=0;xx<intact.width;xx++){const i=(yy*intact.width+xx)*4+3,d=Math.hypot((xx-170)/144,(yy-130)/(144*.72));if(a[i])count++;if(d>.8){outerA+=a[i];outerB+=b[i];}if(d<.2){innerA+=a[i];innerB+=b[i];}}
 ok(count<10000,'silk leaves terrain transparent instead of a filled backing');ok(outerA>0&&outerB===0&&innerB>innerA*.9,'at halfway outer strands are gone while center silk remains');ok(!data(gone).some((v,i)=>i%4===3&&v),'final dissolve is fully transparent');
 brood[0].hp=0;syncWildWebs(g);ok(g.webs[0]===web&&!web.clearProgress,'last egg keeps the intact web');shot('02-last-egg');
 brood[1].hp=0;g.tickCombatActors(.05);g.trainTest.streamDisabled=true;g.update(.05,{keyboard:{}});
 ok(g.webs.includes(web)&&web.clearStartedAt!=null,'real Game update starts clearing after combat cleanup');ok(!webSlow(g,{x,y,kind:'human'}),'cleared silk no longer slows walking');
 const started=web.clearStartedAt;
 for(const [seconds,name]of [[2,'03-two-seconds'],[4,'04-four-seconds'],[6,'05-six-seconds'],[7.9,'06-last-center'],[8.1,'07-cleared']]){g.trainTest.time=started+seconds;g.update(.001,{keyboard:{}});shot(name);if(seconds<8)ok(g.webs.includes(web),'web persists at '+seconds+' seconds');}
 ok(!g.webs.some(w=>w.group===web.group),'web is removed after eight seconds');ok(webRasterStats().entries<=12,'raster cache stays bounded');
 return {images,checks,passed:checks.length,failed:0};
}
