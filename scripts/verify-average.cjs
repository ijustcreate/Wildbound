const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'test-output/scale-site/dist');
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/scale-qa-')));if(!process.env.WILD_GPU)app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const server=http.createServer((req,res)=>{const name=decodeURIComponent(req.url.split('?')[0]);const file=path.resolve(dir,'.'+(name==='/'?'/index.html':name));if(!file.startsWith(dir+path.sep)){res.writeHead(403);return res.end()}fs.readFile(file,(e,b)=>{if(e){res.writeHead(404);return res.end()}res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(b)})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const win=new BrowserWindow({show:false,width:1000,height:800,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error'&&!e.message.includes('fonts.googleapis'))errors.push(e.message)});
 try{await win.loadURL('http://127.0.0.1:'+server.address().port); const checks=await win.webContents.executeJavaScript(`(async()=>{
 const $=s=>document.querySelector(s),wait=async()=>{for(let i=0;i<50;i++){if($('article').dataset.ready===$('#clip').value&&$('#clip').value)return;await new Promise(r=>setTimeout(r,50))}throw Error('load '+document.body.innerText+' '+document.querySelector('article').dataset.ready)};
 await wait();$('#play').click();
 const {Outline}=await import('./outline.js'),effect=new Outline();
 const probe=document.createElement('canvas');probe.width=probe.height=16;
 const out=probe.getContext('2d'),raw=effect.begin(16);
 raw.fillStyle='#c86432';raw.fillRect(3,3,5,10);raw.fillStyle='#32c864';raw.fillRect(8,3,5,10);
 effect.darkness=.5;effect.finish(out);
 const pixel=(x,y)=>Array.from(out.getImageData(x,y,1,1).data).join();
 if(pixel(3,6)!=='100,50,25,255'||pixel(12,6)!=='25,100,50,255'||pixel(7,6)!=='200,100,50,255'||pixel(8,6)!=='50,200,100,255'||pixel(2,5)!=='0,0,0,0')throw Error('Edge shader '+pixel(3,6));
 const engine=probe.dataset.engine;
 const map=effect.parts.map;
 map.fillStyle='rgb(32,12,0)';map.fillRect(3,3,5,10);
 map.fillStyle='rgb(128,24,0)';map.fillRect(8,3,5,10);
 effect.finish(out);
 if(pixel(7,6)!=='200,100,50,255'||pixel(8,6)!=='28,112,56,255')throw Error('Foreground stroke '+pixel(8,6));
 map.fillStyle='rgb(128,12,0)';map.fillRect(3,3,5,10);
 effect.finish(out);
 if(pixel(7,6)!=='200,100,50,255'||pixel(8,6)!=='50,200,100,255')throw Error('Elbow seam');
 
 effect.render=null;
 map.fillStyle='rgb(32,12,0)';map.fillRect(3,3,5,10);
 effect.finish(out);
 if(pixel(7,6)!=='200,100,50,255'||pixel(8,6)!=='28,112,56,255')throw Error('CPU foreground');
 map.clearRect(0,0,16,16);
 out.clearRect(0,0,16,16);effect.finish(out);
 if(pixel(3,6)!=='100,50,25,255'||pixel(12,6)!=='25,100,50,255')throw Error('CPU outline');
 const trio=document.querySelectorAll('figure canvas'),sample=(i=2)=>trio[i].getContext('2d').getImageData(0,0,152,126).data.join(),v1=sample(1);
 const mask=()=>trio[2].getContext('2d').getImageData(0,0,152,152).data.filter((v,i)=>i%4===3);
 const baseMask=mask();
 const variants=new Set([sample()]);
 for(const w of [0,2,1]){$('#stroke').value=w;$('#stroke').onchange();variants.add(sample());{const other=mask(),n=other.findIndex((x,i)=>(x>=128)!==(baseMask[i]>=128));if(n>=0)throw Error("Stroke changed shape "+[n,n%152,other[n],baseMask[n],w,trio[2].width])}}
 if(variants.size!==3||sample(1)!==v1)throw Error('width');
 const f=+$('input').value;$('#next').click();if(+$('input').value!==(f+1)%120)throw Error('step');$('#prev').click();if(+$('input').value!==f)throw Error('back');
 for(const o of $('#clip').options){if(o.value==='ragdoll')continue;
 $('#clip').value=o.value;$('#clip').onchange();await wait();
 const [a,m,b,v3]=document.querySelectorAll('figure canvas');
 $('#zoom').click();if(m.width!==76)throw Error('face view');$('#zoom').click();
 const views=new Set();
 for(let i=0;i<8;i++){
 $('#left').click();views.add($('#view').textContent);
 if(new Set([a,m,b,v3].map(c=>c.toDataURL())).size!==4)throw Error('same '+o.value);
 }
 if(views.size!==8)throw Error('views');
 if(o.value==='walk'){
   if(+$('input').max!==23)throw Error('V3 walk timing');
   const steps=new Set();
   for(let i=0;i<24;i++){
     $('input').value=i;$('input').oninput();steps.add(v3.toDataURL());
   }
   if(steps.size!==24)throw Error('Repeated V3 walk');
 }
 if(o.value==='dash'){
   if(+$('input').max!==11)throw Error('dash duration');
   const samples=new Set();
   for(let f=0;f<12;f++){
     $('input').value=f;$('input').oninput();
     samples.add(m.toDataURL());
     for(const c of [a,m,b,v3])if(!c.getContext('2d').getImageData(0,0,152,120).data.some(x=>x))throw Error('Empty dash frame');
   }
   if(samples.size!==12)throw Error('Repeated dash pose');
 }
 $('input').value=$('input').max;$('input').oninput();$('#next').click();if(+$('input').value!==0)throw Error('wrap');
 }
 $('#clip').value='idle';$('#clip').onchange();await wait();
 $('#play').click();await new Promise(r=>setTimeout(r,200));$('#play').click();if(!+$('input').value)throw Error('play');
 return [engine+' + CPU local stroke + foreground order + elbow seam + widths','11 clips','8 angles','distinct quartets','play/pause','both steps','scrub and wrap']})()`);
 fs.writeFileSync(path.join(root,'test-output/scale-desktop.png'),(await win.webContents.capturePage()).toPNG()); await win.webContents.executeJavaScript("document.querySelector('#zoom').click()");
 await new Promise(r=>setTimeout(r,150));
 fs.writeFileSync(path.join(root,'test-output/scale-face.png'),(await win.webContents.capturePage()).toPNG());
 await win.webContents.executeJavaScript("document.querySelector('#zoom').click()");
 const run=code=>win.webContents.executeJavaScript(code);
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function capture(name){
   await wait(100);
   fs.writeFileSync(path.join(root,'test-output/scale-'+name+'.png'),(await win.webContents.capturePage()).toPNG());
 }
 await run("document.querySelector('#left').click();document.querySelector('#left').click();true");
 await capture('overlap');
 for(const action of ['walk','run','collapse']){
   await run("document.querySelector('#clip').value='"+action+"';document.querySelector('#clip').dispatchEvent(new Event('change'));true");
   for(let i=0;i<100;i++){if(await run("document.querySelector('article').dataset.ready==='"+action+"'"))break;await wait(40)}
   await run("document.querySelector('input').value="+(action==='collapse'?34:0)+";document.querySelector('input').oninput()");
   await capture(action+'-side');
 }
 await run("document.querySelector('#right').click();document.querySelector('#right').click();true");
 for(const action of ['sleep','knockdown','collapse','ragdoll']){
   await run("document.querySelector('#clip').value='"+action+"';document.querySelector('#clip').dispatchEvent(new Event('change'));true");
   for(let i=0;i<100;i++){if(await run("document.querySelector('article').dataset.ready==='"+action+"'"))break;await wait(40)}
   if(!await run("document.querySelector('article').dataset.ready==='"+action+"'"))throw Error(action);
   if(action!=='ragdoll')await run("let s"+action+"=document.querySelector('input');s"+action+".value=s"+action+".max;s"+action+".oninput()");
   await capture(action);
 }
 checks.push(await run(`(async()=>{
   const {Doll}=await import('./doll.js');
   const {dolls}=await (await fetch('./capture.json')).json();
   let count=0;
   for(const fit of Object.values(dolls))for(let d=0;d<8;d++){
     const sim=new Doll(fit,null,d),turns=new Set();
     for(let k=0;k<540;k++){
       if(k===180)sim.grab(sim.torso.x,sim.torso.y);
       if(k>=180&&k<360)sim.move(96+65*Math.sin(k*.043),66+38*Math.cos(k*.082));
       if(k===360)sim.release();
       sim.tick();count++;turns.add(sim.facing(sim.yaw));
       for(const j of sim.joints){
         const a=j.b.a-j.parent.a;
         if(!(a>=j.low-1e-5&&a<=j.high+1e-5))throw Error('bad joint');
       }
     }
     if(turns.size<3)throw Error('flat torso '+d);
     const saved=sim.snapshot();sim.tick();sim.restore(saved);
     if(JSON.stringify(saved)!==JSON.stringify(sim.snapshot()))throw Error('replay');
   }
   return count+' joint and facing steps, all rigs + replay';
 })()`));
 await wait(1050);
 await capture('rest');
 const send=(type,x,y)=>win.webContents.sendInputEvent({type,x:Math.round(x),y:Math.round(y),button:'left',clickCount:1,modifiers:type==='mouseMove'?['leftButton']:[]});
 const hit=await run(`(()=>{
 const m=document.querySelectorAll('figure canvas')[1],p=m.getBoundingClientRect(),data=m.getContext('2d').getImageData(0,0,192,192).data;
 for(let y=10;y<164;y++)for(let x=10;x<182;x++)if(data[(y*192+x)*4+3]>220)return [p.left+x*p.width/192,p.top+(y+3)*p.height/192,p.top+p.height*.23,p.left+p.width*.6]
 })()`);
 if(!hit)throw Error('no doll');
 const [x,y,up,end]=hit;send('mouseDown',x,y);
 for(let i=1;i<=20;i++){send('mouseMove',x+(end-x)*i/20,y+(up-y)*i/20);await wait(22)}
 await capture('held');
 const top=await run("(()=>{const data=document.querySelectorAll('figure canvas')[1].getContext('2d').getImageData(0,0,192,192).data;return Math.floor(data.findIndex((x,i)=>i%4===3&&x>200)/768)})()");
 send('mouseUp',end,up);if(top>68)throw Error('drag missed '+top);
 await wait(1500);await capture('released');
 await run("document.querySelector('#reset').click();document.querySelector('#play').click();document.querySelector('#next').click();true");
 checks.push('ragdoll grab, lift, release, reset, step');
 await win.loadURL('http://127.0.0.1:'+server.address().port+'/?clip=punch&view=side&slow=1');
 await new Promise(r=>setTimeout(r,500));
 if(!await win.webContents.executeJavaScript("document.querySelector('article').dataset.ready==='punch' && document.querySelector('#view').textContent==='Left' && +document.querySelector('#speed').value===.5"))throw Error('clip links');
 checks.push('12 dash frames and side-view punch link');
 win.setSize(390,844);await new Promise(r=>setTimeout(r,200));const mobile=await win.webContents.executeJavaScript('({width:innerWidth,scroll:document.documentElement.scrollWidth})');if(mobile.scroll>mobile.width)throw Error('Mobile horizontal overflow '+JSON.stringify(mobile));checks.push('390px layout without horizontal overflow');fs.writeFileSync(path.join(root,'test-output/scale-mobile.png'),(await win.webContents.capturePage()).toPNG());
 fs.writeFileSync(path.join(root,'test-output/scale-qa.json'),JSON.stringify({checks,errors,mobile},null,2));console.log(JSON.stringify({checks,errors}));server.close();app.exit(errors.length?1:0)
 }catch(e){fs.writeFileSync(path.join(root,'test-output/scale-qa-error.txt'),String(e.stack)+'\n'+JSON.stringify(errors));fs.writeFileSync(path.join(root,'test-output/scale-error.png'),(await win.webContents.capturePage()).toPNG());console.error(e,errors);server.close();app.exit(1)}
});



