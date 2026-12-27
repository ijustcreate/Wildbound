const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root),out=path.join(root,'test-output','book-binding-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-binding-')));app.commandLine.appendSwitch('mute-audio');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{
const w=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);
const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
const run=s=>w.webContents.executeJavaScript(s);
const mod=pathToFileURL(path.join(base,'src','portable-library-reader.mjs')).href,fixture=path.join(out,'fixture.html'),css=pathToFileURL(path.join(base,'src','portable-library-reader.css')).href;
fs.writeFileSync(fixture,`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#273c35;display:flex;justify-content:center}#host{width:1100px;height:98dvh}</style><link rel="stylesheet" href="${css}"><div id="host"></div>`);
const capture=async label=>{const data=await run("reader.element.querySelector('canvas').toDataURL('image/png')");fs.writeFileSync(path.join(out,label+'.png'),Buffer.from(data.split(',')[1],'base64'));};
const checks=[];
try{
await w.loadFile(fixture);
await run(`(async()=>{const {createPortableLibraryReader,loadPortableLibraryBook}=await import(${JSON.stringify(mod)});window.loadEdition=loadPortableLibraryBook;window.reader=createPortableLibraryReader({container:document.querySelector('#host')});if(!await reader.open('dracula',{page:23}))throw Error('initial open failed');})()`);
for(const [book,page,label] of [['dracula',0,'front'],['dracula',23,'early'],['dracula',254,'middle'],['dracula',508,'end'],['frankenstein',132,'green-middle'],['secret-garden',23,'garden-early']]){
 await run(`(async()=>{if(!await reader.open('${book}',{page:${page}}))throw Error('open failed');window.edition=await loadEdition('${book}');const expected=edition.firstSourcePage?.[${page}]??${page};if(reader.page!==expected||reader.physicalState.page!==expected)throw Error('source/leaf page changed');})()`);
 // Check actual rendered pixels at the lower leather joint. The leather
 // cap may deform with the spread but must not expose a transparent gap.
 await wait(120);
 const solid=await run(`(()=>{const c=reader.element.querySelector('canvas'),ctx=c.getContext('2d'),state=reader.physicalState,frac=state.spread/(Math.ceil(edition.pages.length/2)),rise=Math.sin(Math.PI*frac)*17,y=Math.round((134+520/565*490-rise+2)*c.height/680);let opaque=0,total=0;for(let dx=-15;dx<=15;dx+=3){const x=Math.round((500+dx)*c.width/1000),a=ctx.getImageData(x,y,1,1).data[3];if(a>220)opaque++;total++;}return{opaque,total};})()`);
 if(solid.opaque!==solid.total)throw Error('Discontinuous binding '+label+' '+JSON.stringify(solid));
 await capture(label);
 checks.push({book,page,label,state:await run('reader.physicalState')});
}
await run("reader.goTo(23)");const rect=await run("reader.element.querySelector('canvas').getBoundingClientRect().toJSON()");
const mouse=(type,x,y)=>w.webContents.sendInputEvent({type,x:Math.round(rect.x+rect.width*x/1000),y:Math.round(rect.y+rect.height*y/680),button:'left',clickCount:1});
mouse('mouseDown',755,480);await wait(80);mouse('mouseMove',600,450);await wait(300);const curling=await run('reader.physicalState');if(!curling.turning||curling.progress<=0||curling.progress>=1)throw Error('curl not in progress '+JSON.stringify(curling));await capture('curl');mouse('mouseMove',310,470);await wait(80);mouse('mouseUp',310,470);for(let i=0;i<30&&await run('reader.physicalState.turning');i++)await wait(150);const settled=await run('reader.physicalState');if(settled.turning||settled.page<=23)throw Error('page turn failed');await capture('settled');
w.setContentSize(390,844);await run("document.querySelector('#host').style.width='390px'");await wait(300);await capture('portrait');
const portrait=await run('reader.physicalState');if(!portrait.focusMode||portrait.page!==settled.page)throw Error('portrait lost page');
w.setContentSize(1280,850);await run("document.querySelector('#host').style.width='1100px'");await wait(300);
const beforeClose=await run('reader.page');
await run("reader.element.querySelector('.plr-show-cover').click()");
for(let i=0;i<30&&await run('reader.physicalState.turning');i++)await wait(150);
const closed=await run('reader.physicalState');if(closed.closed!=='front')throw Error('cover did not close '+JSON.stringify(closed));await capture('closed');
await run("reader.move(1)");
for(let i=0;i<30&&await run('reader.physicalState.turning');i++)await wait(150);
const reopened=await run('reader.physicalState');if(reopened.closed||reopened.page!==beforeClose)throw Error('cover reopen lost reading position');await capture('reopened');
fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,curling,settled,portrait,errors},null,2));console.log(out,checks.length,'spreads, curl, settle, portrait',errors);app.exit(errors.length?1:0);
}catch(e){fs.writeFileSync(path.join(out,'error.txt'),e.stack+'\n'+errors.join('\n'));console.error(e.stack);app.exit(1);}
});