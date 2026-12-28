const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','dreamember-flare-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-flare-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const report=await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{dreamemberLanternSource}=await import('./src/iri-dream.mjs'),{visibleDreamLights}=await import('./src/dreamember-render.mjs'),{dreamemberFlarePose,drawDreamemberLensFlare}=await import('./src/dreamember-lens-flare.mjs'),{VOID_SISTER_ROOM}=await import('./src/void-maze-layout.mjs'),{TWILIGHT_PYRAMID_CHAMBER}=await import('./src/twilight-pyramid-layout.mjs');
 const checks=[],images={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m)},source={kind:'lantern',x:220,y:205,radius:150};
 const pos=dreamemberFlarePose(source,800,600,4),center=dreamemberFlarePose({...source,x:400,y:300},800,600,4),grown=dreamemberFlarePose({...source,radius:300},800,600,4);
 check(pos.ghosts.length===3&&pos.ghosts.every(g=>(g.x-source.x)*(300-source.y)===(g.y-source.y)*(400-source.x)||Math.abs((g.x-source.x)*95-(g.y-source.y)*180)<1e-6),'ghosts follow optical axis');check(center.ghosts.length===0&&grown.scale>pos.scale,'centered source and grown radius behavior');check(dreamemberFlarePose({...source,x:-3},800,600,4)===null&&dreamemberFlarePose({...source,kind:'candle'},800,600,4)===null,'offscreen/candle excluded');check(dreamemberFlarePose(source,800,600,4,true).pulse===dreamemberFlarePose(source,800,600,8,true).pulse,'reduced motion static');
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Flare QA');g.phase='play';g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;g.sky.elapsed=300;Object.assign(p,{hp:1000,maxHp:1000,room:null,ui:null,equipment:{feet:'moonwalker_shoes',hand1:'dreamember_lantern'},x:6200,y:4200});enableExpeditionLayers(g);p.twilightReality=true;p.wildLandsRoom=null;focusExpeditionLayer(g);g.enemies=[];g.time=g.trainTest.time=5.2;
 const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1100px;height:800px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);renderer.setDynamicShadows(false);
 function frame(name,centered=false){renderer.cameraOverride={x:p.x+(centered?0:67),y:p.y+(centered?0:38),zoom:.9};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});if(name)images[name]=cv.toDataURL();}
 for(let i=0;i<3;i++)frame();
 const proto=CanvasRenderingContext2D.prototype,original=proto.createRadialGradient;let calls=0,hide=false,flareTransforms=[];
 proto.createRadialGradient=function(...args){const grad=original.apply(this,args);if(this===renderer.ctx&&new Error().stack.includes('dreamember-lens-flare.mjs')){calls++;flareTransforms.push(this.getTransform());if(hide){const add=grad.addColorStop.bind(grad);grad.addColorStop=(at,color)=>add(at,'#00000000');}}return grad;};
 const pixels=()=>cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
 try{hide=true;frame('before');const before=pixels();hide=false;calls=0;frame('after');const after=pixels();let changed=0;for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>4)changed++;check(calls>=4&&changed>20,'native source lens flare visibly changes only local pixels '+JSON.stringify({calls,changed}));
 calls=0;frame('center',true);check(calls>=4,'centered player still receives source glint');
 const {setCelShading}=await import('./src/cel-shading.mjs');
 const emitter=(a=p,r=renderer)=>r.animator.twilightReality?.dreamemberEmitters.get(a.id);
 function anchorCheck(label,hand='R',a=p,r=renderer){
   const pose=emitter(a,r)?.get(hand);
   check(!!pose&&Number.isFinite(pose.x+pose.y),label+' actual wick reported');
   const source=dreamemberLanternSource(a),screen=visibleDreamLights(r.camera,r.viewport.w,r.viewport.h,[{...source,...pose}])[0];
   const matrix=r.ctx.getTransform(),x=matrix.a*screen.x+matrix.c*screen.y+matrix.e,y=matrix.b*screen.x+matrix.d*screen.y+matrix.f;
   check(flareTransforms.some(m=>Math.hypot(m.e-x,m.f-y)<1.5),label+' optical pin projects to wick');
   return {dx:pose.x-a.x,dy:pose.y-a.y};
 }
 const directions=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];
 const atlas=document.createElement('canvas');atlas.width=8*112;atlas.height=2*112;const pen=atlas.getContext('2d');
 const points=[];
 for(let hand=0;hand<2;hand++){
   p.equipment={feet:'moonwalker_shoes',[hand?'hand2':'hand1']:'dreamember_lantern'};
   for(let i=0;i<8;i++){
     const [faceX,faceY]=directions[i];Object.assign(p,{faceX,faceY,moving:false,step:i,animationAction:'idle'});
     g.time+=.12;flareTransforms=[];frame(undefined,true);
     const offset=anchorCheck('hand '+hand+' idle facing '+i,hand?'L':'R');points.push(offset);
     const px=cv.width/2-56,py=cv.height/2-78;
     pen.drawImage(cv,px,py,112,112,i*112,hand*112,112,112);
   }
 }
 images['eight-facing-two-hands']=atlas.toDataURL();
 check(new Set(points.map(p=>[Math.round(p.dx),Math.round(p.dy)].join(','))).size>=8,'facing and hand offsets are not body-centered constants');
 p.equipment={feet:'moonwalker_shoes',hand1:'dreamember_lantern'};Object.assign(p,{faceX:1,faceY:0,moving:true,animationAction:'walk',step:1});
 let motion=[];for(let i=0;i<5;i++){p.x+=8;p.step+=3;g.time+=.11;flareTransforms=[];frame();motion.push(anchorCheck('moving sample '+i));}
 check(new Set(motion.map(p=>[Math.round(p.dx),Math.round(p.dy)].join(','))).size>1,'animated walk wick moves with pose');
 Object.assign(p,{moving:false,animationAction:'idle',jumpHeight:25});flareTransforms=[];frame('airborne',true);anchorCheck('jump');
 p.jumpHeight=0;setCelShading(true);flareTransforms=[];frame('cel-shaded',true);anchorCheck('cel-shading');setCelShading(false);
 p.equipment.hand1='lantern';flareTransforms=[];frame();check(!emitter()?.size&&!flareTransforms.length,'switching away clears wick this same frame');
 p.equipment.hand1='dreamember_lantern';p.animationAction='sleep';flareTransforms=[];frame();check(!emitter()?.size&&!flareTransforms.length,'invisible stowed lantern does not flare');
 p.animationAction='idle';
 const q=g.addPlayer('pad:1','Partner');Object.assign(q,{x:p.x+220,y:p.y+100,hp:1000,maxHp:1000,room:null,ui:null,equipment:{hand2:'dreamember_lantern'},twilightReality:true,wildLandsRoom:null,faceX:-1,faceY:0});
 renderer.cameraOwnerIds=[p.id];frame();check(emitter(p)?.get('R')&&!emitter(q),'first split-camera owner has only their own emitter');
 renderer.cameraOwnerIds=[q.id];renderer.cameraOverride={x:q.x,y:q.y,zoom:.9};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});
 check(emitter(q)?.get('L')&&!emitter(p),'second split-camera owner gets separate wick');
 g.players=g.players.filter(a=>a!==q);renderer.cameraOwnerIds=null;focusExpeditionLayer(g);
 p.field={...p.field,mushroomRemaining:7};p.jumpHeight=30;const light=dreamemberLanternSource(p);check(light.radius===300&&light.y===p.y-60,'actual grown and airborne source coordinates');p.field.mushroomRemaining=0;p.jumpHeight=0;
 p.equipment.hand1='lantern';calls=0;frame('trail');check(calls===0,'ordinary Trail Lantern never receives flare');p.equipment.hand1='dreamember_lantern';
 p.swimming=true;p.diveDepth=.5;calls=0;frame('submerged');check(calls===0,'submerged Dreamember source does not flare');p.swimming=false;p.diveDepth=0;
 p.twilightReality=false;focusExpeditionLayer(g);calls=0;frame('ordinary');check(calls===0,'ordinary realm has no flare');
 p.twilightReality=true;p.wildLandsRoom=VOID_SISTER_ROOM;focusExpeditionLayer(g);Object.assign(p,{x:TWILIGHT_PYRAMID_CHAMBER.x,y:TWILIGHT_PYRAMID_CHAMBER.y+80});calls=0;frame('sister');check(calls===0,'sister chamber explicitly has no flare');
 return {checks,images,changed};
 }finally{proto.createRadialGradient=original;}
})()`);for(const [name,data]of Object.entries(report.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete report.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(report,errors);app.exit(errors.length?1:0)}catch(e){console.error(e,errors);app.exit(1)}});