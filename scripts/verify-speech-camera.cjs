const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'speech-check-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:800,height:600});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',(_,level,msg)=>{if(level===3)errors.push(msg);});
 await win.loadFile(path.resolve(__dirname,'../index.html'),{query:{tools:'1'}});
 await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {drawWorldSpeech,withTwilightSpeech}=await import('./src/pixel-chat.mjs');
  const canvas=document.createElement('canvas');canvas.width=800;canvas.height=400;
  const c=canvas.getContext('2d');
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const report=[];
  for(const width of [800,300]){
   const height=300,zoom=2;
   const frame=(pan)=>{
    const left=pan/zoom;
    c.setTransform(zoom,0,0,zoom,-pan,0);
    const b=drawWorldSpeech(c,{text:'Did you bring snacks?',anchorX:width/4,anchorY:90,
     bounds:{left,top:0,right:left+width/zoom,bottom:height/zoom}});
    const x=(b.x-left)*zoom;
    check(x>=0&&x+b.w*zoom<=width&&b.y>=0&&b.y+b.h<=height/zoom,'clipped');
    check(b.y+b.h<b.anchorY,'speaker covered');
    return {x,w:b.w*zoom,h:b.h*zoom};
   };
   const first=frame(0);
   let last=first;
   for(let pan=1;pan<width/2;pan++){
    const next=frame(pan);
    if(pan<=16)check(next.x===first.x,'small pan moved text');
    check(Math.abs(next.x-last.x)<=1.26,'jump on pan');
    last=next;
   }
   check(first.h<50,'oversized');
   report.push({width,first,last});
  }
  c.resetTransform();
  const vertical=y=>drawWorldSpeech(c,{width:320,height:240,anchorX:160,anchorY:y,text:'Hello there!'});
  const start=vertical(140);
  for(let y=130;y<=155;y++){
   const b=vertical(y);
   check(b.y===start.y&&b.y+b.h<y,'vertical jitter');
  }
  const opts={width:320,height:240,anchorX:160,anchorY:145,name:'Conductor',text:'Welcome aboard!',preferSide:true};
  const a=drawWorldSpeech(c,opts);
  c.translate(320,0);
  const b=withTwilightSpeech(c,true,()=>drawWorldSpeech(c,opts));
  c.resetTransform();
  const d=drawWorldSpeech(c,{...opts,anchorX:165});
  check(a.x===d.x&&a.y===d.y&&b.lines.join(' ')!==d.lines.join(' '),'pane isolation');
  return report;
 })()`);
 console.log(JSON.stringify({result,errors}));
 app.exit(errors.length?1:0);
}).catch(e=>{console.error(e);app.exit(1);});
