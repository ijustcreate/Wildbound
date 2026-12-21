const {app,BrowserWindow,net,session}=require('electron');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'paint-lab-')));
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
async function trial(urls,rounds,live,trace,isolated,cast){
 if(!isolated)await window.wildboundBoot.ready;
 const {drawReedwatchActor,readyReedwatchCast}=await import('./src/reedwatch-art.mjs');
 if(isolated){
   const {playerMotion,replacePlayerMotion,upgradePlayerToNative,defaultNativePlayerMotion}=await import('./src/player-motion.mjs');
   const {widenHumanoidStance}=await import('./src/humanoid-chat-update.mjs');
   const data=await (await fetch('./authored/rigs.json')).json();
   if(data.player)replacePlayerMotion(data.player);
   replacePlayerMotion(data.player?upgradePlayerToNative(playerMotion):defaultNativePlayerMotion());
   widenHumanoidStance(playerMotion);
 }
 if(!await readyReedwatchCast())throw Error('Incomplete humanoid sheets');
 const {REEDWATCH_CAST}=await import('./src/reedwatch-layout.mjs');
 const mods=await Promise.all(urls.map(u=>import(u)));
 const {withPlayerPoseCache}=await import('./src/player-motion.mjs');
 const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const animators=[];
 if(cast){
   const {Animator}=await import('./src/animation.mjs');
   for(const _ of mods)animators.push(new Animator({}));
 }
 const original=await import('./src/explorer-outline.mjs');
 let c=document.createElement('canvas').getContext('2d');
 c.canvas.width=live?1762:1280;c.canvas.height=live?938:640;
 if(live){
   Object.assign(c.canvas.style,{position:'fixed',inset:'0',background:'#21363e',zIndex:'99999'});
   document.body.appendChild(c.canvas);
 }
 let stats;
 const proto=CanvasRenderingContext2D.prototype,copy=proto.drawImage;
 proto.drawImage=function(src,...args){
   if(stats&&src instanceof HTMLCanvasElement){
     stats.copies++;stats.area+=args.length===8?args[2]*args[3]:src.width*src.height;
   }
   return copy.call(this,src,...args);
 };
 const results=mods.map(()=>({samples:[],diff:0}));
 function batch(j,k,compare=true){
   c.clearRect(0,0,1280,640);
   const data=stats={paint:0,stamp:0,total:0,copies:0,area:0,layers:0,actors:0,legs:0};
   if(mods[j].drawTurnaroundLeg)globalThis.labLeg=(...args)=>{
     data.legs++;
     return mods[j].drawTurnaroundLeg(...args);
   };
   globalThis.labOutline=(target,paint,large)=>{
     const t=performance.now();
     data.actors++;
     const value=(mods[j].drawOutlinedExplorer||original.drawOutlinedExplorer)(target,pen=>{
       const stamp=pen.__assembledLayer;
       pen.__assembledLayer=(...args)=>{
         const a=performance.now();data.layers++;stamp(...args);data.stamp+=performance.now()-a;
       };
       const a=performance.now(),v=paint(pen);data.paint+=performance.now()-a;return v;
     },large);
     data.total+=performance.now()-t;return value;
   };
   if(trace)performance.mark('Wildbound.paint.start.'+j+'.'+k);
   const start=performance.now();
   if(cast){
     const animator=animators[j],time=(k+2)/6;
     animator.scenePass=true;
     const party=[1,2].map(id=>({id,sprite:'player',x:380+id*140+k,y:520,hp:10,moving:true,step:k*.42,
       faceX:0,faceY:1,appearance:{...DEFAULT_APPEARANCE},equipment:id===1?{head:'greyhaven_starwatch_hat'}:{}}));
     withPlayerPoseCache(()=>{
       for(const p of party)animator.drawPlayerShadow(c,p,time);
       for(const [i,a] of REEDWATCH_CAST.entries()){
         const actor={...a,x:80+180*(i%6),y:120+190*Math.floor(i/6)};
         if(k===9&&i===1)actor.speechMouth='open';
         drawReedwatchActor(c,actor,time,actor,animator);
       }
       for(const p of party)animator.draw(c,p,time);
     });
     animator.scenePoses.clear();animator.localPose=null;animator.scenePass=false;
   }else for(let i=0;i<10;i++){
     c.save();c.translate(128+i%5*256,170+320*Math.floor(i/5));c.scale(3,3);
     drawReedwatchActor(c,{...REEDWATCH_CAST[i],x:0,y:0},.28+k*.13);
     c.restore();
   }
   stats=null;globalThis.labOutline=null;globalThis.labLeg=null;
   if(mods[j].drawTurnaroundLeg&&!data.legs)throw Error('Leg comparison did not reach the painter');
   data.submit=performance.now()-start;
   if(trace)performance.mark('Wildbound.paint.submitted.'+j+'.'+k);
   const pixels=compare?new Uint32Array(c.getImageData(0,0,1280,640).data.buffer):null;
   data.end=performance.now()-start;
   if(trace)performance.mark('Wildbound.paint.end.'+j+'.'+k);
   data.finish=data.total-data.paint;data.art=data.paint-data.stamp;
   if(!data.actors||compare&&!pixels.some(Boolean))throw Error('No outlined actors');
   if(k>=0)results[j].samples.push(data);
   return pixels;
 }
 if(live){
   // Avoid readback until after the trial. A canvas may change its backing
   // store on frequent reads. Rotate the order and use identical animation times.
   let last;
   for(let r=-1;r<rounds;r++)for(let i=0;i<mods.length;i++){
     const j=(i+r+mods.length)%mods.length;
     for(let k=-2;k<6;k++){
       await new Promise(requestAnimationFrame);
       const start=performance.now();
       const visible=!document.hidden,focused=document.hasFocus();
       batch(j,8*r+k+16,false);
       const row=results[j].samples.at(-1);
       row.visible=visible;row.focused=focused;
       row.interval=start-last;
       last=start;
       if(k<0||r<0)results[j].samples.pop();
     }
   }
   // A separate destination prevents the first read from changing the
   // live canvas backing store midway through a paired comparison.
   c=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
   c.canvas.width=1280;c.canvas.height=640;
   for(let j=0;j<mods.length;j++){batch(j,16);results[j].samples.pop();}
   for(let k=0;k<6;k++){
     const images=mods.map((_,j)=>batch(j,k+16));
     for(const r of results)r.samples.pop();
     for(let j=1;j<images.length;j++)for(let i=0;i<images[0].length;i++)
       if(images[j][i]!==images[0][i])results[j].diff++;
   }
   return results;
 }
 // Warm every shader and scratch surface before comparing timings.
 for(let j=0;j<mods.length;j++){batch(j,-2);batch(j,-1);}
 const fingerprints=[];
 for(let k=0;k<rounds;k++){
   const images=[];
   for(let i=0;i<mods.length;i++){
     const j=(k+i)%mods.length;
     images[j]=batch(j,k);
   }
   for(let j=1;j<images.length;j++)for(let i=0;i<images[0].length;i++)
     if(images[j][i]!==images[0][i])results[j].diff++;
   const digest=await crypto.subtle.digest('SHA-256',images[0]);
   fingerprints.push(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join(''));
   await new Promise(r=>setTimeout(r,0));
 }
 results[0].fingerprints=fingerprints;
 return results;
}
app.whenReady().then(async()=>{
 const live=process.argv.includes('--live');
 const isolated=process.argv.includes('--isolated');
 const documentURL=pathToFileURL(path.join(root,'index.html'));
 const w=new BrowserWindow({show:false,width:1775,height:975,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const entry=pathToFileURL(path.join(root,'src/player-motion.mjs')).href;
 // Route the real paint closure to interchangeable renderers in this window only.
 session.defaultSession.protocol.handle('file',req=>{
   if(isolated&&req.url.split('?')[0]===documentURL.href)
     return new Response('<!doctype html><title>Wildbound paint lab</title>',{headers:{'Content-Type':'text/html'}});
   if(req.url===entry){
     // Only this comparison window opts back into the old layer compositor.
     const src=fs.readFileSync(path.join(root,'src/player-motion.mjs'),'utf8').replace(
       '    if(fit?.tailored)c.imageSmoothingEnabled=false;',
       `    if(fit?.tailored&&globalThis.labOutline&&!previous[3]&&!c.__partPass&&!actor._collectItemBody){
        return globalThis.labOutline(c,pen=>paintPlayer(pen,actor,time,model,suppliedPose,restModel),
          !!(actor.equipment?.hand1||actor.equipment?.hand2||actor.equipment?.head||actor.reviewFall));
       }
       if(fit?.tailored)c.imageSmoothingEnabled=false;`);
     const code=src.replace('turnaround?drawTurnaroundLeg:','turnaround?(globalThis.labLeg||drawTurnaroundLeg):');
     return new Response(code,{headers:{'Content-Type':'text/javascript'}});
   }
   return net.fetch(req,{bypassCustomProtocolHandlers:true});
 });
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const files=process.argv.slice(2).filter(f=>!f.startsWith('--'));
 const urls=files.map(f=>pathToFileURL(path.resolve(root,f)).href);
 if(live){w.show();w.focus();w.webContents.focus();}
 const tracing=process.argv.includes('--trace')&&require('electron').contentTracing;
 if(tracing){
   if(!isolated)await w.webContents.executeJavaScript('window.wildboundBoot.ready.then(()=>true)');
   await tracing.startRecording({included_categories:['blink.user_timing','gpu','gpu.service','viz','cc','skia','toplevel','disabled-by-default-skia','disabled-by-default-gpu.service']});
 }
 const rounds=Number(process.argv.find(a=>a.startsWith('--rounds='))?.split('=')[1]??(process.argv.includes('--quick')?3:7));
 if(!files.length||!Number.isInteger(rounds)||rounds<1||rounds>100)throw Error('Pass painter modules and 1 to 100 rounds');
 const cast=process.argv.includes('--cast');
 const args=JSON.stringify(urls)+','+rounds+','+live+','+!!tracing+','+isolated+','+cast;
 const rows=await w.webContents.executeJavaScript('('+trial.toString()+')('+args+')');
 if(tracing)console.log('Trace:',await tracing.stopRecording(path.join(out,'paint-trace-'+Date.now()+'.json')));
 const record=JSON.stringify({files,isolated,cast,rounds,rows},null,2);
 const file=path.join(out,(live?'paint-live-':'paint-lab-')+Date.now()+'.json');
 fs.writeFileSync(file,record);
 if(!live)fs.writeFileSync(path.join(out,'paint-lab.json'),record);
 console.log('Report',file);
 for(const [j,r] of rows.entries()){
   const median=k=>r.samples.map(a=>a[k]).sort((x,y)=>x-y)[r.samples.length>>1];
   console.log(path.basename(files[j]),'diff',r.diff,'unfocused',r.samples.filter(s=>live&&(!s.visible||!s.focused)).length,...[live?'interval':'end','submit','art','stamp','finish','copies','area','actors','layers'].map(k=>k+'='+median(k).toFixed(1)));
 }
 w.destroy();app.exit(rows.some(r=>r.diff||live&&r.samples.some(s=>!s.visible||!s.focused))?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
setTimeout(()=>app.exit(2),60000);
