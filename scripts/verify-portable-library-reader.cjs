const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root;
const out=path.join(root,'test-output','portable-library-'+Date.now());fs.mkdirSync(out,{recursive:true});
app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:850,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=source=>win.webContents.executeJavaScript(source);
 const fixture=path.join(out,'fixture.html'),css=pathToFileURL(path.join(base,'src','portable-library-reader.css')).href,mod=pathToFileURL(path.join(base,'src','portable-library-reader.mjs')).href;
 fs.writeFileSync(fixture,`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#102c29;display:flex;align-items:flex-start;justify-content:center;gap:8px;padding:10px}#host{width:min(960px,100%)}#other{width:350px}#other:empty{display:none}</style><link rel="stylesheet" href="${css}"><div id="host"></div><div id="other"></div>`);
 const report=[];
 try{
  await win.loadFile(fixture);
  const setup=await run(`(async()=>{
   const {PORTABLE_LIBRARY_BOOKS:books,portableLibraryBook,createPortableLibraryReader,loadPortableLibraryBook}=await import(${JSON.stringify(mod)});
   const assert=(ok,label)=>{if(!ok)throw Error(label)};
   const host=document.querySelector('#host'),otherHost=document.querySelector('#other'),changes=[],closes=[];
   const reader=createPortableLibraryReader({mode:'ereader',container:host,onPageChange:(page,book)=>changes.push([page,book.id]),onClose:b=>closes.push(b.id)});
   const press=i=>{const pad={axes:[0,0],buttons:Array.from({length:16},(_,n)=>({pressed:n===i}))};reader.controller(pad,[]);reader.controller({axes:[0,0],buttons:[]},[]);};
   let pages=0,figures=0,checks=0;
   for(const b of books){
     assert(portableLibraryBook(b.itemId)===b,'item mapping '+b.id);
     const data=await loadPortableLibraryBook(b.id);
     assert(data.pages.length===b.pageCount,'wrong count '+b.id);
     assert(data.contents.every(c=>c.page>=0&&c.page<b.pageCount),'contents out of range '+b.id);
     pages+=data.pages.length;figures+=data.pages.flatMap(p=>p.sourceFigures||[]).length;
     assert(await reader.open(b.itemId),'open failed '+b.id);assert(reader.active&&reader.page===0,'bad open '+b.id);
     assert(reader.element.querySelector('.plr-heading h2').textContent===b.title,'wrong title');
     reader.goTo(b.pageCount-1);assert(reader.page===b.pageCount-1&&reader.element.querySelector('.plr-footer button:last-child').disabled,'last page '+b.id);
     assert(!reader.move(1),'exceeded last page '+b.id);press(14);
     assert(reader.page<b.pageCount-1,'previous did not move '+b.id);
     press(3);assert(!reader.element.querySelector('.plr-contents').hidden,'contents did not open');
     press(12);press(0);assert(reader.element.querySelector('.plr-contents').hidden,'chapter selection did not return');
     press(1);assert(!reader.active,'close failed '+b.id);
     checks+=11;
   }
   assert(books.length===10&&pages===2117&&figures===103,'missing collection');
   assert(closes.length===10,'close callbacks');
   await reader.open('inferno-dore',{page:4});
   const other=createPortableLibraryReader({mode:'ereader',container:otherHost});await other.open('secret-garden',{page:6});
   assert(reader.page===4&&other.page===6&&reader.book.id==='inferno-dore'&&other.book.id==='secret-garden','co-op reader collision');
   press(15);assert(reader.page>4&&other.page===6,'separate controller inputs failed');
   other.destroy();reader.close();
   assert(await reader.open('peter-pan',{page:11}),'bookmark open');
   assert(reader.page===11,'bookmark ignored');reader.close();
   window.audit={reader,books,host,assert,press};
   return {titles:books.length,pages,figures,checks:checks+5,callbacks:{changes:changes.length,closes:closes.length}};
  })()`);
  // Capture actual screenshot and exercise real pointer input at responsive sizes.
  for(const size of [{id:'desktop',w:1280,h:850,host:960},{id:'portrait',w:390,h:700,host:370},{id:'split',w:1280,h:800,host:560},{id:'short',w:960,h:455,host:620}]){
   win.setContentSize(size.w,size.h);
   await run(`(async()=>{audit.host.style.width='${size.host}px';await audit.reader.open('inferno-dore',{page:4});})()`);await wait(300);
   const metrics=await run(`(()=>{const {reader,assert}=audit,e=reader.element,r=e.getBoundingClientRect(),folio=e.querySelector('.plr-page-label'),p=e.querySelector('.plr-page-body'),next=e.querySelector('.plr-footer button:last-child'),b=next.getBoundingClientRect();assert(r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,'reader outside viewport '+JSON.stringify(r));assert(p.clientHeight>65,'no page space');assert(b.bottom<=innerHeight&&b.right<=innerWidth,'clipped controls');assert(e.querySelector('.plr-illustration img').naturalWidth>0,'illustration missing');return {bounds:r.toJSON(),pages:e.querySelectorAll('.plr-leaf').length,page:reader.page,bodyHeight:p.clientHeight,next:b.toJSON(),label:folio.textContent,touch:b.height};})()`);
   fs.writeFileSync(path.join(out,size.id+'-inferno.png'),(await win.webContents.capturePage()).toPNG());
   const x=Math.round(metrics.next.x+metrics.next.width/2),y=Math.round(metrics.next.y+metrics.next.height/2);
   win.webContents.sendInputEvent({type:'mouseDown',x,y,button:'left',clickCount:1});win.webContents.sendInputEvent({type:'mouseUp',x,y,button:'left',clickCount:1});
   await wait(350);
   const after=await run('audit.reader.page');if(after<=metrics.page)throw Error('Pointer page navigation failed at '+size.id);
   await run("(async()=>{await audit.reader.open('secret-garden',{page:6});})();");await wait(120);
   fs.writeFileSync(path.join(out,size.id+'-prose.png'),(await win.webContents.capturePage()).toPNG());
   report.push({...size,metrics,after});
   await run('audit.reader.close()');
  }
  const dataRoot=path.join(base,'assets','portable-library'),records=JSON.parse(fs.readFileSync(path.join(dataRoot,'illustration-provenance.json'),'utf8'));
  for(const plate of records){const actual=crypto.createHash('sha256').update(fs.readFileSync(path.join(dataRoot,plate.file))).digest('hex');if(actual!==plate.sha256)throw Error('Illustration changed '+plate.file);}
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({setup,report,plateHashes:records.length,errors},null,2));
  console.log(JSON.stringify({out,setup,screens:report.length,plateHashes:records.length,errors}));app.exit(errors.length?1:0);
 }catch(error){fs.writeFileSync(path.join(out,'error.txt'),String(error.stack));console.error(error.stack);app.exit(1);}
});
