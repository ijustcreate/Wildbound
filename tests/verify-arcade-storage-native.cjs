const{app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),out=path.join(root,'test-output','arcade-storage-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-arcade-storage-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const r=await w.webContents.executeJavaScript(`(async()=>{await wildboundBoot.ready;
 const{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{give}=await import('./src/items.mjs'),{enterWildLandsByFloo}=await import('./src/lobby-floo.mjs'),{FELIX_ARCADE_ROOM}=await import('./src/felix-arcade-layout.mjs'),{expeditionRoom}=await import('./src/expedition-player-layers.mjs');
 const g=new Game(()=>.42,{deferWorld:true});g.persist=g.onSound=()=>{};const p=g.addPlayer('keyboard','P1'),q=g.addPlayer('pad:0','P2');give(p.inventory,'floo_powder',2);for(const h of [p,q])give(h.inventory,'real_world_pixel');if(!enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM,[p,q]).ok)throw Error('Floo denied');g.trainTest.preparing=false;delete g.portalTransition;
 Object.assign(p,{x:245,y:118,faceX:1,faceY:0});Object.assign(q,{x:245,y:248,faceX:-1,faceY:0});
 const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=800;document.body.append(canvas);const renderer=new Renderer(canvas,wildboundPolishTest.assets);const images={},checks=[];const {HeroUI}=await import('./src/hero-ui.mjs');const host=document.createElement('div');document.body.append(host);const ui=new HeroUI(host);
 const check=(b,m)=>{if(!b)throw Error(m);checks.push(m)};const snap=n=>{for(let i=0;i<20;i++)renderer.draw(g,.05);images[n]=canvas.toDataURL()};const update=(h,inputs={},n=1)=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:h===p?inputs:{},'pad:0':h===q?inputs:{}})};
 snap('before');
 for(const [i,h]of [p,q].entries()){update(h,{portal:true});update(h);const door=g.portals.find(d=>d.owner===h.id);check(door?.railwayScene===FELIX_ARCADE_ROOM,'player '+i+' summons scene-local portal');snap('open-'+i);const dx=door.x-h.x,dy=door.y-h.y,len=Math.hypot(dx,dy);for(let j=0;j<30&&!h.room;j++)update(h,{x:dx/len,y:dy/len});check(h.room===door.id,'player '+i+' walks in');check((h===p?q:p).room==null,'other player remains outside');snap('inside-'+i);ui.draw(g,renderer,h.id);const roomCanvas=ui.panels.get(h.id)?.querySelector('canvas.room-view');check(!!roomCanvas,'actual private storage UI visible for player '+i);images['private-room-'+i]=roomCanvas.toDataURL();const old=h.roomX;update(h,{x:1},4);check(h.roomX!==old,'storage controls respond');update(h);update(h,{portal:true});update(h);check(h.room==null&&expeditionRoom(g,h)===FELIX_ARCADE_ROOM&&Math.hypot(h.x-door.x,h.y-door.y)<3,'player '+i+' returns safely to arcade');snap('returned-'+i)}
 return {images,checks};
 })()`);
 for(const[n,data]of Object.entries(r.images))fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(data.split(',')[1],'base64'));delete r.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...r,errors},null,2));console.log(r.checks,errors);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
