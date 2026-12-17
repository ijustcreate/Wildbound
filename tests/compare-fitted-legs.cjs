// Audits the exact painted half-unit leg tiles. The timing excludes the one
// readback at the end of each sheet. It isn't an estimate of gameplay FPS.
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'leg-check-')));
app.commandLine.appendSwitch('mute-audio');
async function compare(urls){
 await window.wildboundBoot.ready;
 const {playerPose,playerProjector,playerModelFor}=await import('./src/player-motion.mjs');
 const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const engines=await Promise.all(urls.map(url=>import(url)));
 const sheets=[];
 const cloth={light:'#ace3ca',body:'#648975',shadow:'#38274a',deep:'#263349'};
 for(const animationAction of ['idle','run','walk','jump_air','slash','dash']){
   const sheet=[];
   for(let d=0;d<8;d++)for(let j=0;j<16;j++){
     const actor={kind:'player',sprite:'player',hp:10,appearance:{...DEFAULT_APPEARANCE},equipment:{},
       faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),animationAction};
     const model=playerModelFor(actor);
     if(!model.clips[animationAction])throw Error('Missing '+animationAction);
     actor.playerFrame=j*model.clips[animationAction].length/16;
     const pose=playerPose(actor,.5,model),project=playerProjector(model);
     const p=Object.fromEntries(Object.entries(pose).map(([name,v])=>[name,project(v,d)]));
     sheet.push({p,kit:(j+2*d)%15,opts:{cloth,tailored:true,facing:d,legWidth:[.85,1,1.15,1][j%4]}});
   }
   sheets.push(sheet);
 }
 const pen=document.createElement('canvas').getContext('2d');
 pen.canvas.width=16*112;pen.canvas.height=8*112;
 const rows=urls.map(()=>({diff:0,visible:0,times:[],end:[]}));
 function run(index,sheet){
   const paint=engines[index].drawTurnaroundLeg;
   pen.resetTransform();pen.clearRect(0,0,pen.canvas.width,pen.canvas.height);
   const start=performance.now();
   for(const [i,{p,kit,opts}] of sheet.entries()){
     pen.__kit=kit;pen.__unlined=i%3!==0;
     pen.setTransform(2,0,0,2,56+i%16*112,56+(i>>4)*112);
     for(const side of ['L','R'])paint(pen,p,side,opts);
   }
   const time=performance.now()-start;
   const pixels=new Uint32Array(pen.getImageData(0,0,pen.canvas.width,pen.canvas.height).data.buffer);
   return {pixels,time,end:performance.now()-start};
 }
 for(let trial=-1;trial<5;trial++){
   const totals=urls.map(()=>({time:0,end:0}));
   for(const [s,sheet] of sheets.entries()){
     const images=[];
     for(let j=0;j<urls.length;j++){
       const k=(j+s+trial+urls.length)%urls.length;
       const {pixels,time,end}=run(k,sheet);
       images[k]=pixels;totals[k].time+=time;totals[k].end+=end;
     }
     if(trial===0)for(const [k,image] of images.entries()){
       let visible=0,diff=0;
       for(let i=0;i<image.length;i++){
         if(image[i])visible++;
         if(image[i]!==images[0][i])diff++;
       }
       if(!visible)throw Error('Blank sheet');
       rows[k].diff+=diff;rows[k].visible+=visible;
     }
   }
   if(trial>=0)for(const [j,total] of totals.entries()){
     rows[j].times.push(total.time);rows[j].end.push(total.end);
   }
 }
 return rows;
}
app.whenReady().then(async()=>{
 const verify=require('./fitted-reference.cjs')();
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const files=process.argv.slice(2).filter(s=>!s.startsWith('--'));
 if(files.length<2)throw Error('Pass two builds, source, or module paths');
 const urls=files.map(f=>pathToFileURL(path.resolve(root,f.endsWith('.mjs')?f:
   (f==='source'?'':'dist/'+f+'/Wildbound-win32-x64/resources/app/')+'src/explorer-turnaround-art.mjs')).href);
 const rows=await w.webContents.executeJavaScript('('+compare.toString()+')('+JSON.stringify(urls)+')');
 const report=path.join(out,'leg-check-'+Date.now()+'.json');
 verify();
 fs.writeFileSync(report,JSON.stringify({files,corrected:process.argv.includes('--fix-reference-tint'),rows},null,2));console.log(report);
 for(const [i,r] of rows.entries()){
   const median=a=>[...a].sort((x,y)=>x-y)[2].toFixed(1);
   console.log(files[i],r.visible,'painted pixels',r.diff,'changed, median submit',median(r.times),'ms with readback',median(r.end),'ms');
 }
 w.destroy();app.exit(rows.some(r=>r.diff)?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
setTimeout(()=>app.exit(2),110000);
