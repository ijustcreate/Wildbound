const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','whale-retreat-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',path.join(out,'profile'));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:980,height:700,webPreferences:{offscreen:true,backgroundThrottling:false}}),errors=[];w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await w.webContents.executeJavaScript(`(async()=>{
 const {Game}=await import('./src/core.mjs');const {enterWildLands}=await import('./src/wild-lands.mjs');const {tickWhaleOcean,whaleShadowPose}=await import('./src/whale.mjs');const {drawOceanWhale,drawWhaleTransition}=await import('./src/whale-art.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');g.persist=()=>{};enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
 const initial={x:3400,y:-1600,swimming:true,hp:100,jumpHeight:0,room:null};Object.assign(p,initial);
 const assert=(v,m)=>{if(!v)throw Error(m)},advance=(n,options)=>{for(let i=0;i<n;i++)tickWhaleOcean(g,p,.1,options)};
 const canvas=document.createElement('canvas');canvas.width=680;canvas.height=480;const c=canvas.getContext('2d'),images={},samples=[];
 function snap(name,h){c.setTransform(1,0,0,1,0,0);c.fillStyle='#315966';c.fillRect(0,0,680,480);c.save();c.translate(340-p.x,240-p.y);drawOceanWhale(c,g);c.restore();
 const image=c.getImageData(0,0,680,480).data;let pixels=0,contrast=0;for(let i=0;i<image.length;i+=4){const v=Math.abs(image[i]-49)+Math.abs(image[i+1]-89)+Math.abs(image[i+2]-102);if(v>2)pixels++;contrast+=v;}
 samples.push({name,pixels,contrast,...whaleShadowPose(h),x:h.x,y:h.y});images[name]=canvas.toDataURL().split(',')[1];}
 advance(120);const h=p.whaleHunt,age=h.age;snap('approach',h);
 p.swimming=false;p.jumpHeight=15;advance(4);snap('submerging',h);assert(h.age===age&&p.whaleHunt===h,'hunt reset on jump');
 advance(12);snap('deep',h);assert(h.age===age&&p.whaleHunt===h,'hunt deleted out of reach');
 p.swimming=true;p.jumpHeight=0;advance(5);snap('reemerging',h);assert(h.age===age&&p.whaleHunt===h,'hunt did not resume identity');
 advance(15);snap('resuming',h);assert(h.age>age,'hunt timer stalled after reentry');
 assert(samples[0].contrast>samples[1].contrast&&samples[1].contrast>samples[2].contrast,'native shadow did not fade');assert(samples[2].contrast===0&&samples[3].contrast>0,'native shadow not submerged/reappearing');assert(samples[0].pixels>samples[1].pixels,'native shadow not shrinking');
 // Exercise real update at a dangerous age. The jump press is handled by the
 // train/world input entry point; it must not swallow before movement.
 Object.assign(p,{...initial});h.age=17.99;h.depth=0;h.retreating=false;p.whaleHunt=h;
 g.update(.05,{keyboard:{jump:true}});assert(p.room===null&&p.whaleHunt===h&&h.depth>0,'real input jump not protecting near-swallow');
 // Full screen black overlay must fade rather than remain stuck during escape.
 p.swimming=false;p.jumpHeight=19;advance(6);c.setTransform(1,0,0,1,0,0);c.fillStyle='#315966';c.fillRect(0,0,680,480);drawWhaleTransition(c,g,680,480);const px=c.getImageData(10,10,1,1).data;assert(px[0]===49&&px[1]===89&&px[2]===102,'retreat darkened full screen');
 return {images,samples,checks:['actual ocean update jump prevents swallow','same state across submerging and resuming','native pixel bounds and contrast fade','native full-screen swallow fade clears']};
 })()`);
 for(const [name,data] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));delete result.images;result.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(out,JSON.stringify(result));if(errors.length)throw Error(errors.join('\n'));app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),e.stack+'\n'+errors.join('\n'));console.error(e);app.exit(1)}
});
