const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),label=process.argv.includes('--after')?'after':'before',out=path.join(root,'test-output','wheat-enemy-occlusion-native',label);fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-wheat-cover-')));app.commandLine.appendSwitch('mute-audio');const deadline=setTimeout(()=>app.exit(2),180000);
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});try{await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const result=await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;const api=wildboundPolishTest,{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{WILD_WHEAT_FIELDS,wildWheatProps}=await import('./src/wild-wheat-fields.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Wheat QA');g.persist=g.onSound=()=>{};g.spriteLibrary=api.assets.library;enterWildLands(g,{persistent:true});g.phase='play';g.sky.elapsed=180;const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);
 const f=WILD_WHEAT_FIELDS[0];Object.assign(p,{x:f.x-46,y:f.y-25,hp:100,maxHp:100,invuln:0,room:null,ui:null,moving:true,faceX:1,faceY:0});
 const crop=wildWheatProps(t.design,{left:f.x-350,right:f.x+350,top:f.y-200,bottom:f.y+200});
 // Actual authored field, no saved data; off-field actors earlier in registry
 // reproduce the original grass uniform-starvation seen in a busy world.
 g.scenery=crop;const mob=(kind,x,y,id)=>{const e={id,kind,x,y,hp:100,maxHp:100,speed:35,damage:8,faceX:0,faceY:1,moving:true,state:'walk',animationAction:'walk',group:900};g.configureCreature(e,false);return e;};
 const noise=Array.from({length:10},(_,i)=>mob('skeleton',f.x-170+i*34,f.y-163,g.nextId++));
 const a=mob('skeleton',f.x+30,f.y,g.nextId++),b=mob('elephant',f.x-60,f.y+46,g.nextId++);g.enemies=[...noise,a,b];
 const c=document.createElement('canvas');c.width=1240;c.height=780;document.body.append(c);const r=new Renderer(c,api.assets);r.cameraOverride={x:f.x,y:f.y,zoom:1.3};Object.assign(r.camera,r.cameraOverride);
 const images={},checks=[],{GrassFieldRenderer}=await import('./src/grass-field.mjs');let wheatSamples=[];const prior=GrassFieldRenderer.prototype.draw;
 GrassFieldRenderer.prototype.draw=function(...args){if(args[5]!=='wheat'||!this.gl)return prior.apply(this,args);const gl=this.gl,orig=gl.uniform4fv,samples=[];gl.uniform4fv=(loc,buf)=>{if(loc===this.uniforms.actors){const count=gl.getUniform(this.program,this.uniforms.actorCount);samples.push(Array.from(buf).slice(0,count*4));}return orig.call(gl,loc,buf);};try{return prior.apply(this,args);}finally{gl.uniform4fv=orig;wheatSamples=samples;}};
 function draw(name){r.trainScene=null;r.draw(g,.016,{sealCapture:true});const grass=r.railwayGrass,arr=Array.from(grass?.actorUniforms||[]);images[name]=c.toDataURL();checks.push({name,shader:t.shaderGrass,uniforms:arr,wheatSamples,actual:{player:[p.x,p.y],enemy:[a.x,a.y],large:[b.x,b.y]},cropCount:crop.length});}
 draw('crowded-field');for(let j=0;j<3;j++){g.time+=.16;g.moveActor(a,12,0);g.moveActor(b,0,-8);a.faceX=1;a.faceY=0;b.faceX=0;b.faceY=-1;draw('walking-'+j);}
 a.jumpHeight=32;draw('airborne');a.jumpHeight=0;g.moveActor(a,-24,0);draw('grounded-return');
 return {images,checks};})()`);
 for(const[n,v]of Object.entries(result.images))fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(v.split(',')[1],'base64'));delete result.images;
 if(label==='after'){for(const check of result.checks){const has=pt=>check.wheatSamples.some(v=>v.some((x,i)=>i%4===0&&Math.abs(x-pt[0])<1&&Math.abs(v[i+1]-pt[1])<1&&v[i+2]===1));if(!has(check.actual.player)||!has(check.actual.large)||(has(check.actual.enemy)===(check.name==='airborne')))throw Error('Missing crop body coverage '+check.name);}}
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...result,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...result,errors}));clearTimeout(deadline);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);clearTimeout(deadline);app.exit(1)}});
