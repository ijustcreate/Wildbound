const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','physical-library-'+Date.now());fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:1280,height:850,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);
const errors=[],report=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
let run=s=>win.webContents.executeJavaScript(s);
const fixture=path.join(out,'fixture.html'),css=pathToFileURL(path.join(base,'src','portable-library-reader.css')).href,mod=pathToFileURL(path.join(base,'src','portable-library-reader.mjs')).href;
fs.writeFileSync(fixture,`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:repeating-linear-gradient(120deg,#374f47 0 36px,#435d50 36px 75px);display:flex;justify-content:center;gap:8px;padding:10px}#host{width:min(1150px,100%)}</style><link rel="stylesheet" href="${css}"><div id="host"></div>`);
const capture=async name=>fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG());
try{await win.loadFile(fixture);
const setup=await run(`(async()=>{
 const {createPortableLibraryReader,PORTABLE_LIBRARY_BOOKS}=await import(${JSON.stringify(mod)});
 const changes=[],modes=[],reader=createPortableLibraryReader({container:document.querySelector('#host'),onPageChange:(page,book)=>changes.push([page,book.id]),onModeChange:mode=>modes.push(mode)}),assert=(x,m)=>{if(!x)throw Error(m)};
 const ok=await reader.open('secret-garden',{page:23});assert(ok,'Physical open failed '+reader.element.querySelector('.plr-state').textContent);
 assert(reader.mode==='book'&&reader.page===23&&reader.physicalState.page===23,'Default or bookmark mismatch');
 const canvas=reader.element.querySelector('.plr-physical-canvas'),c=canvas.getContext('2d'),d=c.getImageData(0,0,canvas.width,canvas.height).data;
 let opaque=0,transparent=0;for(let i=3;i<d.length;i+=4){if(d[i]>200)opaque++;else if(d[i]===0)transparent++;}
 assert(opaque>200000&&transparent>100000,'Physical artwork/transparent backdrop missing '+opaque+'/'+transparent);
 window.audit={reader,canvas,changes,modes,assert,books:PORTABLE_LIBRARY_BOOKS};return {opaque,transparent,state:reader.physicalState};
})()`);
await wait(200);await capture('desktop-book');
const rect=await run('audit.canvas.getBoundingClientRect().toJSON()');
const px=x=>Math.round(rect.x+rect.width*x/1000),py=y=>Math.round(rect.y+rect.height*y/680);
const send=(type,x,y)=>win.webContents.sendInputEvent({type,x:px(x),y:py(y),button:'left',buttons:type==='mouseUp'?[]:['left'],clickCount:1});
send('mouseDown',780,485);await wait(100);send('mouseMove',620,425);await wait(350);
let mid=await run('audit.reader.physicalState');if(!mid.turning||mid.progress<=0||mid.progress>=1)throw Error('Real drag did not produce intermediate curl '+JSON.stringify(mid));if(await run('audit.reader.page')!==23)throw Error('Bookmark updated before release');
await capture('intermediate-curl');
send('mouseMove',295,470);await wait(240);send('mouseUp',295,470);await wait(1600);
let settled=await run('audit.reader.physicalState');if(settled.turning||settled.page<=23)throw Error('Turn did not commit '+JSON.stringify(settled));
await capture('settled-book');
const mode=await run(`(async()=>{const {reader,assert,changes,modes}=audit,p=reader.page;await reader.setMode('ereader');assert(reader.mode==='ereader'&&reader.page===p,'bookmark lost in E-reader');await reader.setMode('book');assert(reader.mode==='book'&&reader.page===p&&reader.physicalState.page===p,'bookmark lost restoring physical');reader.goTo(23);assert(reader.page===23&&reader.physicalState.page===23,'exact page jump');return {mode:reader.mode,page:reader.page,changes,modes};})()`);
await capture('physical-restored');
for(const size of [{id:'portrait',w:390,h:700,host:370},{id:'short',w:960,h:455,host:800}]){
 win.setContentSize(size.w,size.h);await run(`(async()=>{document.querySelector('#host').style.width='${size.host}px';await audit.reader.open('inferno-dore',{page:4});})()`);await wait(350);
 const metrics=await run(`(()=>{const e=audit.reader.element,r=e.getBoundingClientRect(),button=e.querySelector('.plr-mode-toggle').getBoundingClientRect(),canvas=e.querySelector('.plr-physical-canvas').getBoundingClientRect();audit.assert(r.right<=innerWidth+2&&r.bottom<=innerHeight+2,'root clipped '+JSON.stringify(r));audit.assert(button.right<=innerWidth&&button.top>=0,'mode toggle clipped');audit.assert(canvas.width>200&&canvas.height>100,'canvas too small');return{r:r.toJSON(),button:button.toJSON(),canvas:canvas.toJSON(),state:audit.reader.physicalState};})()`);
 await capture(size.id+'-book');await run("audit.reader.element.querySelector('.plr-zoom-plus').click()");await wait(80);await capture(size.id+'-zoom');await run("audit.reader.element.querySelector('.plr-fit').click()");
 await run("audit.reader.setMode('ereader')");await wait(80);await capture(size.id+'-ereader');report.push({size,metrics});
}
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({setup,mid,settled,mode,report,errors},null,2));console.log(JSON.stringify({out,setup,mid,settled,mode,layout:report.length,errors}));app.exit(errors.length?1:0);
}catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack));console.error(e.stack);app.exit(1)}
});
