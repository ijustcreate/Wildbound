const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','portrait-physical-library-'+Date.now());fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:390,height:844,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>win.webContents.executeJavaScript(s),capture=async name=>fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG());
 const fixture=path.join(out,'fixture.html'),css=pathToFileURL(path.join(base,'src','portable-library-reader.css')).href,mod=pathToFileURL(path.join(base,'src','portable-library-reader.mjs')).href;
 fs.writeFileSync(fixture,`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:repeating-linear-gradient(120deg,#374f47 0 36px,#435d50 36px 75px);display:flex;justify-content:center;padding:5px}#host{width:min(1100px,100%);height:98dvh}</style><link rel="stylesheet" href="${css}"><div id="host"></div>`);
 const assert=(v,m)=>{if(!v)throw Error(m)};
 try{
 await win.loadFile(fixture);win.webContents.debugger.attach('1.3');
 const initial=await run(`(async()=>{const {createPortableLibraryReader}=await import(${JSON.stringify(mod)});const changed=[],modes=[],reader=createPortableLibraryReader({container:document.querySelector('#host'),onPageChange:(page,book)=>changed.push([page,book.id]),onModeChange:mode=>modes.push(mode)});window.audit={reader,changed,modes};
 if(!await reader.open('secret-garden',{page:23}))throw Error('Open failed '+reader.element.querySelector('.plr-state').textContent);
 return{page:reader.page,focus:reader.pageFocus,state:reader.physicalState,rect:reader.element.getBoundingClientRect().toJSON(),label:reader.element.querySelector('.plr-page-label').textContent};
 })()`);
 await wait(250);assert(initial.focus&&initial.page===23&&initial.state.focusMode,'wrong portrait mode '+JSON.stringify(initial));await wait(400);await capture('portrait-left');
 const metrics=await run(`(()=>{const e=audit.reader.element,v=e.querySelector('.plr-physical-view'),f=e.querySelector('.plr-footer'),tools=e.querySelector('.plr-physical-tools'),buttons=[...f.querySelectorAll('button')],c=e.querySelector('.plr-physical-canvas'),r=c.getBoundingClientRect(),b=audit.reader.physicalState.focusBounds;return{view:v.getBoundingClientRect().toJSON(),canvas:r.toJSON(),footer:f.getBoundingClientRect().toJSON(),toolsInFooter:f.contains(tools),buttonSizes:buttons.map(x=>[x.textContent,x.getBoundingClientRect().width,x.getBoundingClientRect().height]),focusProjected:{left:r.x+b.x*r.width/1000,right:r.x+(b.x+b.width)*r.width/1000,top:r.y+b.y*r.height/680,bottom:r.y+(b.y+b.height)*r.height/680},label:e.querySelector('.plr-page-label').textContent}})()`);
 assert(metrics.toolsInFooter,'tool bar still floating');assert(metrics.buttonSizes.every(x=>x[1]>=43&&x[2]>=43),'touch targets too small '+JSON.stringify(metrics.buttonSizes));
 assert(metrics.focusProjected.left>=metrics.view.left-2&&metrics.focusProjected.right<=metrics.view.right+2&&metrics.focusProjected.top>=metrics.view.top-2&&metrics.focusProjected.bottom<=metrics.view.bottom+2,'single page cut off '+JSON.stringify(metrics));
 const view=metrics.view,point=(x,y,id=1)=>({x:Math.round(x),y:Math.round(y),id,radiusX:4,radiusY:4,force:.8}),dispatch=(type,touchPoints)=>win.webContents.debugger.sendCommand('Input.dispatchTouchEvent',{type,touchPoints});
 async function swipe(dx,dy=0){
   const x=view.x+view.width*.5-dx*.5,y=view.y+view.height*.5-dy*.5;
   await dispatch('touchStart',[point(x,y)]);
   for(let i=1;i<=4;i++){await dispatch('touchMove',[point(x+dx*i/4,y+dy*i/4)]);await wait(17);}
   await dispatch('touchEnd',[]);
 }
 async function settled(page){
   for(let i=0;i<30;i++){await wait(250);const d=await run('({page:audit.reader.page,state:audit.reader.physicalState})');if(d.page===page&&!d.state.turning)return d.state;}
   throw Error('Page failed to settle '+page+' '+JSON.stringify(await run('({page:audit.reader.page,state:audit.reader.physicalState})')));
 }
 await swipe(-150);const right=await settled(24);assert(right.spread===initial.state.spread&&right.stats.turns===initial.state.stats.turns,'same-spread page changed physical sheet');await capture('portrait-right');
 await swipe(-150);let mid;
 for(let i=0;i<12;i++){await wait(90);const d=await run('audit.reader.physicalState');if(d.turning&&d.progress>0&&d.progress<.98){mid=d;await capture('portrait-real-curl');break;}}
 const crossed=await settled(25);assert(crossed.spread===right.spread+1&&crossed.stats.turns===right.stats.turns+1&&crossed.stats.triangles>0,'cross-spread swipe not a real curl');
 await swipe(150);const backRight=await settled(24);assert(backRight.spread===right.spread&&backRight.stats.turns===crossed.stats.turns+1,'backward exact-page curl failed');
 await swipe(150);const backLeft=await settled(23);assert(backLeft.spread===right.spread&&backLeft.stats.turns===backRight.stats.turns,'backward facing focus failed');
 // A vertical scroll-style swipe must not turn; when zoomed, horizontal swipe pans.
 await swipe(0,-130);await wait(180);assert(await run('audit.reader.page')===23,'vertical scroll turned a page');
 const x=view.x+view.width*.5,y=view.y+view.height*.5;
 await dispatch('touchStart',[point(x-45,y,1)]);await dispatch('touchStart',[point(x-45,y,1),point(x+45,y,2)]);
 await dispatch('touchMove',[point(x-82,y,1),point(x+82,y,2)]);await wait(80);await dispatch('touchEnd',[]);
 await wait(120);assert(await run("audit.reader.element.querySelector('.plr-physical-view').classList.contains('plr-zoomed')"),'Pinch zoom failed');await capture('portrait-pinched');
 const beforePan=await run("audit.reader.element.querySelector('.plr-physical-inner').style.left");await swipe(-110);await wait(200);const afterPan=await run("audit.reader.element.querySelector('.plr-physical-inner').style.left");assert(await run('audit.reader.page')===23,'zoom pan turned a page');assert(beforePan!==afterPan,'zoomed swipe failed to pan');
 await run("audit.reader.element.querySelector('.plr-fit').click()");await wait(100);
 win.setContentSize(1100,700);await wait(300);const wide=await run('({focus:audit.reader.pageFocus,page:audit.reader.page,state:audit.reader.physicalState})');assert(!wide.focus&&wide.page===23&&!wide.state.focusMode,'landscape resize changed source bookmark');await capture('landscape-two-leaves');
 await run("audit.reader.setMode('ereader')");assert(await run("audit.reader.mode==='ereader'&&audit.reader.page===23"),'E-reader lost bookmark');
 await run("audit.reader.setMode('book')");assert(await run("audit.reader.mode==='book'&&audit.reader.page===23"),'physical mode lost bookmark');
 win.setContentSize(390,844);await wait(300);assert(await run('audit.reader.pageFocus&&audit.reader.page===23'),'portrait resize lost bookmark or focus');await capture('portrait-resumed');
 const changes=await run('audit.changed');const modes=await run('audit.modes');assert(changes.map(x=>x[0]).join(',')==='24,25,24,23','unexpected bookmark commit '+JSON.stringify(changes));
  const savedMark=await run(`(async()=>{const r=audit.reader;r.toggleContents(true);const rows=[...r.element.querySelectorAll('.plr-contents-choice')];const mark=rows.find(x=>x.textContent.includes('Place bookmark'));if(!mark)throw Error('Missing bookmark choice');mark.click();r.goTo(29);r.toggleContents(true);const back=[...r.element.querySelectorAll('.plr-contents-choice')].find(x=>x.textContent.includes('Return to bookmark'));if(!back||!back.textContent.includes('24'))throw Error('Missing saved bookmark');back.click();if(r.page!==23||r.physicalState.edgeBookmark!==23)throw Error('Bookmark failed to return');r.goTo(29);const hit=r.physicalState.ribbonHit,canvas=r.element.querySelector('.plr-physical-canvas'),bounds=canvas.getBoundingClientRect();if(!hit)throw Error('Hidden edge bookmark missing');const pos={clientX:bounds.x+(hit.x+hit.w/2)*bounds.width/1000,clientY:bounds.y+(hit.y+hit.h/2)*bounds.height/680};canvas.dispatchEvent(new PointerEvent('pointerdown',{...pos,button:0,pointerId:19}));r.toggleContents(true);[...r.element.querySelectorAll('.plr-contents-choice')].find(x=>x.textContent.includes('Return to bookmark')).click();if(r.page!==23)throw Error('Bookmark return failed');return r.page;})()`);assert(savedMark===23,'bookmark return');await capture('portrait-bookmark-return');
 const result={initial,metrics,right,mid,crossed,backRight,backLeft,wide,changes,modes,beforePan,afterPan,savedMark,errors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({out,focus:initial.focus,metrics,mid:mid||null,crossed,changes,modes,errors}));app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack));console.error(e.stack);app.exit(1)}
});
