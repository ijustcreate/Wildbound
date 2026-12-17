const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
app.setPath('userData',fs.mkdtempSync(path.join(out,'outline-test-')));
app.commandLine.appendSwitch('mute-audio');
async function probe(urls){
 const engines=await Promise.all(urls.map(u=>import(u)));
 const pen=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 pen.canvas.width=pen.canvas.height=432;
 const tile=document.createElement('canvas');tile.width=tile.height=30;
 const t=tile.getContext('2d');t.fillStyle='#abe4d6ae';t.fillRect(4,2,20,26);
 const mismatches=[];
 let cases=0,visible=0;
 for(const width of [0,1,1.5,2])for(let i=0;i<20;i++){
   function render(m){
     m.setOutlineWidth(width);
     pen.resetTransform();pen.clearRect(0,0,432,432);pen.setTransform(3,0,0,3,216,252);
     m.drawOutlinedExplorer(pen,c=>{
       const layer=c.__assembledLayer;
       c.fillStyle='#a54b51';c.fillRect(-24,-14,44,25);layer('Body and pelvis');
       c.save();c.translate(i-10,6);c.rotate(i*.72);c.scale(-1.25,.72);
       c.fillStyle='#65ac9adc';c.fillRect(-5,-25,14,43);
       c.drawImage(tile,0,2,18,20,5,-18,9,14);c.restore();
       layer('Arm R',{shoulderR:{x:2,y:-8}});
       layer('Empty');
       c.save();c.fillStyle='#ace793';c.fillRect(2,2,4,4);
       if(i%4===0)c.filter='blur(4px)';
       if(i%4===1){c.shadowOffsetX=-17;c.shadowBlur=7;c.shadowColor='#c988ed';}
       c.fillRect(-32,-6,6,6);c.restore();layer('Hair');
       c.save();c.beginPath();c.arc(0,-8,6,0,Math.PI*2);c.fill();c.restore();layer('Head');
       c.fillRect(i-51,17,7,5);layer('Leg L');
       c.drawImage(tile,17,-22,9,8);
     },i%2===0);
     return new Uint32Array(pen.getImageData(0,0,432,432).data.buffer);
   }
   const [a,b]=engines.map(render);let diff=0;
   for(let k=0;k<a.length;k++){if(a[k])visible++;if(a[k]!==b[k])diff++;}
   cases++;if(diff)mismatches.push({width,i,diff});
 }
 return {cases,visible,mismatches};
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false});w.webContents.setAudioMuted(true);
 const urls=process.argv.slice(-2).map(v=>pathToFileURL(v==='source'?path.join(root,'src/explorer-outline.mjs'):path.join(root,'dist',v,'Wildbound-win32-x64/resources/app/src/explorer-outline.mjs')).href);
 const file=path.join(out,'outline-compare.html');fs.writeFileSync(file,'<!doctype html><title>Outline comparison</title>');
 await w.loadFile(file);
 const r=await w.webContents.executeJavaScript('('+probe.toString()+')('+JSON.stringify(urls)+')');
 console.log(JSON.stringify(r));w.destroy();app.exit(r.mismatches.length||!r.visible?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
