const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'report-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 const web=win.webContents;
 web.setAudioMuted(true);
 const errors=[];
 web.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 for(const width of [1320,390]){
  win.setContentSize(width,850);
  await win.loadFile(path.resolve('docs/performance/index.html'));
  await web.executeJavaScript('Promise.all(Array.from(document.querySelectorAll("img[src]"),i=>i.decode()))');
  await new Promise(r=>setTimeout(r,400));
  fs.writeFileSync('test-output/performance-'+width+'.png',(await web.capturePage()).toPNG());
  console.log(await web.executeJavaScript('('+verify.toString()+')()'));
 }
 if(errors.length)throw Error(errors.join('\n'));
 app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
async function verify(){
 const click=q=>document.querySelector(q).click();
 function check(ok,msg){if(!ok)throw Error(msg)}
 check(document.documentElement.scrollWidth<=innerWidth,'overflow');
 check($('cards').children.length===4&&$('questions').children.length===13&&$('recent').querySelectorAll('tbody tr').length===8,'counts');
 click('[data-run="7"]');check($('run').value==='7'&&$('plot').children.length===360,'current walk');
 click('#controls button:nth-child(2)');check($('cards').children.length===2,'filter');
 $('sort').value='gain';$('sort').onchange();check(document.querySelector('article h3').textContent==='Staff Dormitories','sort');
 $('metric').value='p95';$('metric').onchange();
 click('article .shot');await $('full').decode();click('#builds button');await $('full').decode();
 check($('full').alt.endsWith('157'),'compare');
 click('#builds button:last-child');await $('full').decode();check($('full').alt.endsWith('159'),'latest');
 $('close').click();$('run').value='0';$('run').onchange();
 check($('plot').children.length===120&&$('sample').textContent.includes('34.30'),'plot');
 $('view').click();await $('full').decode();$('close').click();
 for(const src of Object.values(images).flat()){const img=new Image();img.src=src;await img.decode()}
 return [innerWidth,'passed'];
}
