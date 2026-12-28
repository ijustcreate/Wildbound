const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','creature-shadows');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-shadow-rigs-')));app.disableHardwareAcceleration();app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1200,height:800,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');const data=await w.webContents.executeJavaScript('('+verify.toString()+')()');
 for(const [name,img]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(img.split(',')[1],'base64'));delete data.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...data,errors},null,2));console.log(JSON.stringify({...data,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {drawOutdoorSunShadows}=await import('./src/outdoor-lighting.mjs'),{Animator}=await import('./src/animation.mjs'),{drawProp}=await import('./src/environment.mjs'),{propLightGeometry,worldLightField}=await import('./src/world-lighting.mjs'),{articulatedShadowGeometry}=await import('./src/articulated-shadow-geometry.mjs'),{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{wildLandsProps}=await import('./src/wild-lands-art.mjs');
 const images={},checks=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 const animator=new Animator(wildboundPolishTest.assets),cv=document.createElement('canvas');cv.width=900;cv.height=750;const c=cv.getContext('2d');
 const entries=[{kind:'snake',snakeVariant:'rattlesnake',hp:100,radius:7},{kind:'scorpion',hp:100,radius:7},{kind:'scorpion_boss',hp:100,radius:12}, {kind:'rock',coastal:true,beachCliff:true,size:110},{kind:'rock',_biome:'desert',size:70},{kind:'cactus',_biome:'desert',size:70}];
 const cols=['Old generic shadow','Native pose / height shadow','Native shadow: new facing + time'];
 const spec={time:1.2,sky:{elapsed:40},players:[]};let measured=[];
 function oldProp(a){const k=a.kind==='cactus'?propLightGeometry(a):{volumes:[{x:a.x,y:a.rootY,rx:a.size*.44,ry:a.size*.2,minZ:0,maxZ:a.size*.42,shape:'ellipsoid'}]};return {...a,kind:'legacy',lightGeometry:k};}
 c.fillStyle='#151e25';c.fillRect(0,0,900,750);c.font='bold 14px Arial';c.fillStyle='#fff';cols.forEach((s,i)=>c.fillText(s,i*300+12,20));
 for(let row=0;row<entries.length;row++)for(let col=0;col<3;col++){
  const w=300,h=120,left=col*w,top=25+row*h,bounds={left,top,right:left+w,bottom:top+h},a={...entries[row],id:row+1,x:left+132,y:top+76,rootY:top+76,faceX:1,faceY:0,moving:true,step:col===2?16:4,state:row===1&&col===2?'sting':'hunt',sprite:entries[row].kind,procedural:true};
  if(col===2){a.faceX=0;a.faceY=-1;}
  const g={...spec,time:col===2?2.1:1.2,sky:{elapsed:col===2?265:40}};const actors=row<3?[col===0?{...a,kind:'legacy'}:a]:[],props=row>=3?[col===0?oldProp(a):a]:[];
  c.save();c.beginPath();c.rect(left,top,w,h);c.clip();c.fillStyle=row<3?'#88975c':'#d1af7d';c.fillRect(left,top,w,h);
  const start=performance.now();drawOutdoorSunShadows(c,g,props,actors,{strength:1,bounds,view:cv});measured.push(performance.now()-start);
  if(row<3)animator.draw(c,a,g.time,43);else drawProp(c,a,g.time,{generatedEnvironment:row===3?'beach':'desert'}, {dynamicShadows:true});
  c.font='12px Arial';c.fillStyle='#132126';c.fillText(row===3?'Beach cliff':row===4?'Desert sandstone':a.kind.replace('_',' '),left+8,top+14);
  c.restore();
 }
 images['native-shadow-comparison']=cv.toDataURL();
 for(const a of entries.slice(0,3)){const p={...a,id:2,x:0,y:0,faceX:1,faceY:0,moving:true,step:2,state:'hunt'};const before=articulatedShadowGeometry(p,1);p.faceX=0;p.faceY=-1;p.step=16;p.state=a.kind==='scorpion'?'sting':'hunt';const after=articulatedShadowGeometry(p,2);ok(before.length>4&&JSON.stringify(before)!==JSON.stringify(after),a.kind+' actual pose differs');}
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Shadow survey');g.phase='play';g.onSound=g.persist=()=>{};ok(enterWildLands(g,{persistent:true}).ok,'real Wild Lands session');g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;
 const screen=document.createElement('canvas');screen.style.cssText='position:fixed;inset:0;width:1200px;height:800px';document.body.append(screen);const r=new Renderer(screen,wildboundPolishTest.assets);r.setDynamicShadows(true);
 const props=wildLandsProps(g.trainTest,{left:8650,top:-1850,right:9480,bottom:-1300});const rock=props.find(q=>q.kind==='rock'&&q._biome==='desert'),cactus=props.find(q=>q.kind==='cactus');ok(rock&&cactus,'actual desert props available');
 Object.assign(p,{x:rock.x,y:rock.rootY+110,room:null,ui:null,inventory:[],equipment:{},swimming:false,hp:1000,maxHp:1000});
 const common={hp:100,maxHp:100,moving:true,state:'hunt',faceX:1,faceY:0,faction:'enemy',radius:8};g.enemies=[{...common,id:g.nextId++,x:p.x-80,y:p.y,kind:'snake',snakeVariant:'rattlesnake',step:9},{...common,id:g.nextId++,x:p.x+80,y:p.y,kind:'scorpion',step:6}];
 r.cameraOverride={x:p.x,y:p.y-30,zoom:1.5};g.sky.elapsed=40;g.time=4;r.draw(g,.016,{sealCapture:true});images['actual-desert-morning']=screen.toDataURL();g.sky.elapsed=265;g.time=5;g.enemies.forEach(a=>{a.faceX=0;a.faceY=-1;a.step+=10;});g.enemies[1].state='sting';r.draw(g,.016,{sealCapture:true});images['actual-desert-evening']=screen.toDataURL();ok(images['actual-desert-morning']!==images['actual-desert-evening'],'actual native renderer changes across sun direction/pose');
 // Actual scene with a lantern at the creature's side, then its opposite side.
 const torch=()=>({x:p.x-35,y:p.y-30,height:35,radius:150,color:'#ffaf63',intensity:1,owner:'test-lantern'});
 const probe=document.createElement('canvas');probe.width=260;probe.height=180;const pc=probe.getContext('2d'),sc={...common,id:100,kind:'scorpion',x:130,y:105,step:8};
 const light={ambient:0,sun:0,sources:[{...torch(),x:95,y:80}],field:null};
 function poseShot(name){pc.clearRect(0,0,260,180);pc.fillStyle='#384238';pc.fillRect(0,0,260,180);animator.lighting=light;animator.draw(pc,sc,1,80);images[name]=probe.toDataURL();}poseShot('scorpion-lamp-left');light.sources[0].x=165;poseShot('scorpion-lamp-right');ok(images['scorpion-lamp-left']!==images['scorpion-lamp-right'],'scorpion native sprite responds to opposing point light');
 const coast=wildLandsProps(g.trainTest,{left:6300,top:-8100,right:9700,bottom:-6500}).find(q=>q.kind==='rock'&&q.coastal&&q.beachCliff);
 if(coast){Object.assign(p,{x:coast.x,y:coast.rootY+120});g.enemies=[];r.cameraOverride={x:coast.x,y:coast.rootY-30,zoom:1.5};g.sky.elapsed=40;g.time=6;r.draw(g,.016,{sealCapture:true});images['actual-beach-morning']=screen.toDataURL();g.sky.elapsed=265;g.time=7;r.draw(g,.016,{sealCapture:true});images['actual-beach-evening']=screen.toDataURL();ok(images['actual-beach-morning']!==images['actual-beach-evening'],'actual coastal cliff shadows respond to sun');}
 const bench=document.createElement('canvas');bench.width=520;bench.height=360;const bc=bench.getContext('2d'),b={left:0,top:0,right:520,bottom:360};const crowd=Array.from({length:15},(_,i)=>({...common,id:50+i,kind:i%2?'snake':'scorpion',x:50+i%5*100,y:60+Math.floor(i/5)*100,step:i}));
 const times=[];for(let j=0;j<60;j++){spec.time=j/60;crowd.forEach(a=>a.step+=1);const st=performance.now();drawOutdoorSunShadows(bc,spec,[],crowd,{strength:1,bounds:b,view:bench});times.push(performance.now()-st);}times.sort((a,b)=>a-b);
 return {images,checks,shadowBench:{actors:15,frames:60,median:times[30],p95:times[57],max:times.at(-1)},captureMs:measured,rock:{x:rock.x,y:rock.rootY},cactus:{x:cactus.x,y:cactus.rootY}};
}
