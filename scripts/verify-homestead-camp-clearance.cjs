// Native isolated Homestead campsite layout check. Run from project root.
const fs=require('node:fs'),path=require('node:path'),{app,BrowserWindow}=require('electron');
const out=path.join(process.cwd(),'test-output','homestead-camp-clearance');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');
const name=process.argv.includes('--before')?'before':'after';
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1220,height:860,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});try{
 await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
 const data=await w.webContents.executeJavaScript('('+verify.toString()+')()');fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.image.split(',')[1],'base64'));delete data.image;fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{nativeWildProps,nativeWildWorld,nativeWildBiome},{WILD_WHEAT_FIELDS,wildWheatProps},{tentBlocked}]=await Promise.all([import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/wild-native-biomes.mjs'),import('./src/wild-wheat-fields.mjs'),import('./src/wild-campsite.mjs')]);
 const api=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Camp tester'),canvas=document.getElementById('game-canvas'),r=new Renderer(canvas,api.assets);
 g.phase='play';g.openingBoard=false;api.game=g;api.renderer=r;api.show('play');g.persist=g.onSound=()=>{};g.spriteLibrary=api.assets.library;if(api.paused)api.resume();
 if(!enterWildLands(g,{persistent:true}).ok)throw Error('native expedition not started');const t=g.trainTest;t.preparing=false;t.streamDisabled=true;t.terrainStream?.worker.terminate();delete t.terrainStream;Object.assign(p,{x:9020,y:7270,ui:null,hp:9000,maxHp:9000});
 const bounds={left:8840,top:6930,right:9410,bottom:7480},props=nativeWildProps(t,bounds),id='wild-native:surface:house:forest:5:4:wildbound:little-camp',camp=props.find(o=>o.id===id);if(!camp)throw Error('target camp not visible');
 const record=nativeWildWorld(t,9135,7215,'house'),raw=record.props.find(o=>o.id===id);
 r.cameraOverride={x:9120,y:7198,zoom:1.4};r.trainScene=null;r.draw(g,.016,{sealCapture:true});
 const candidate={...camp,y:camp.y+72,rootY:camp.rootY+72};
 const around=props.filter(o=>o!==camp&&Math.abs(o.x-camp.x)<110&&Math.abs((o.rootY??o.y)-camp.y)<150).map(o=>({id:o.id,kind:o.kind,x:o.x,y:o.y,rootY:o.rootY,size:o.size,tent:tentBlocked(candidate,o.x,o.rootY??o.y,Math.min(35,(o.size||20)*.25))}));
 const wheat=wildWheatProps(t.design,bounds).filter(o=>o.cropField==='south').map(o=>({x:o.x,rootY:o.rootY,size:o.size}));
 return {camp:{id:camp.id,x:camp.x,y:camp.y,rootY:camp.rootY,seed:camp.seed,size:camp.size,fireUntil:camp.fireUntil,biome:nativeWildBiome(t.design,camp.x,camp.rootY)},fields:WILD_WHEAT_FIELDS,raw:raw&&{x:raw.x,y:raw.y,rootY:raw.rootY},around,wheatBottom:Math.max(...wheat.map(p=>p.rootY)),image:canvas.toDataURL()};
}
