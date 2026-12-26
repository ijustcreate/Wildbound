const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','elemental-channel');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-elemental-channel-')));app.disableHardwareAcceleration();app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);let errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
 const data=await w.webContents.executeJavaScript('('+verify.toString()+')()');
 for(const [name,img]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(img.split(',')[1],'base64'));delete data.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...data,errors},null,2));console.log(JSON.stringify({...data,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;const {directionVector}=await import('./src/player-motion.mjs'),{drawCreature,defaultCreatureMotion}=await import('./src/creature-motion.mjs'),{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{tickSpeciesCombat}=await import('./src/enemy-species-combat.mjs'),{actorWet}=await import('./src/wet-weather.mjs');
 const images={},checks=[];function ok(b,m){if(!b)throw Error(m);checks.push(m);}
 const contact=document.createElement('canvas');contact.width=8*96;contact.height=6*100;const cc=contact.getContext('2d');cc.imageSmoothingEnabled=false;cc.fillStyle='#263b3a';cc.fillRect(0,0,contact.width,contact.height);
 for(const [i,kind]of ['fire_elemental','water_elemental','water_elemental'].entries())for(let a=0;a<2;a++)for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d),m=defaultCreatureMotion(kind);cc.save();cc.translate(d*96+48,(i*2+a)*100+90);drawCreature(cc,{id:2,kind,hp:100,faceX,faceY,wildSpawnBiome:i===2?'ice':null,animationAction:a?'cast':'run',poseTime:.22},.42+a*.13,m);cc.restore();
 }images.facings=contact.toDataURL();
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Jet Survey');g.phase='play';g.onSound=g.persist=()=>{};if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wilds entry');g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;g.projectileBlocked=()=>false;
 Object.assign(p,{x:8790,y:2570,hp:1000,maxHp:1000,room:null,ui:null,inventory:[],equipment:{}});const e={id:g.nextId++,kind:'water_elemental',x:8970,y:2570,hp:1000,maxHp:1000,speed:40,damage:30,state:'hunt',cooldown:0,faceX:-1,faceY:0,group:12};
 g.configureCreature(e,false);e.cooldown=0;g.enemies=[e];let hits=0;g.hurt=(q,n)=>{q.hp-=n;hits++};
 const cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;width:1100px;height:720px';document.body.append(cv);const r=new Renderer(cv,wildboundPolishTest.assets);r.setDynamicShadows(false);r.cameraOverride={x:8880,y:2570,zoom:1.65};const draw=n=>{r.draw(g,.016,{sealCapture:true});images[n]=cv.toDataURL();};const step=()=>{g.time+=.02;tickSpeciesCombat(g,e,.02,[p]);};
 step();for(let i=0;i<35;i++)step();ok(e.speciesCombat.phase==='windup','visible actual windup');draw('windup');for(let i=0;i<27;i++)step();ok(e.speciesCombat.phase==='active'&&e.speciesCombat.channel,'actual channel active');ok(hits>0&&actorWet(g,p),'actual contact damage and wet character');draw('channel-impact');
 for(let i=0;i<75;i++){step();if(e.speciesCombat.phase==='recover')break;}ok(e.speciesCombat.phase==='recover','actual recovery');draw('recover');return {images,checks,hits};
}
