const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
app.setPath('userData',fs.mkdtempSync(path.join(out,'outline-test-')));
app.commandLine.appendSwitch('mute-audio');
async function probe(urls,batch=false,software=false){
 if(software){
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind.startsWith('webgl')?null:get.call(this,kind,...args);};
 }
 globalThis.__wildboundOutlineBatch=batch;
 const engines=await Promise.all(urls.map(u=>import(u)));
 const pen=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
 pen.canvas.width=pen.canvas.height=432;
 const tile=document.createElement('canvas');tile.width=tile.height=30;
 const t=tile.getContext('2d');t.fillStyle='#abe4d6ae';t.fillRect(4,2,20,26);
 const mismatches=[],pictures={},timings=[0,0];
 let cases=0,visible=0;
 for(const width of [0,1,1.5,2])for(let i=0;i<20;i++){
   function render(m,which){
     const start=performance.now();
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
       c.save();c.translate(3,-2);c.rotate(i*.13);
       c.beginPath();c.rect(-19,-28,34,53);c.rect(-7,-8,9,11);c.clip('evenodd');
       c.globalAlpha=.63;c.fillStyle='#779ac5c9';c.fillRect(-80,-80,160,160);layer('Leg R');
       c.save();c.translate(6,4);c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.clip();
       c.fillStyle='#ca9048';c.fillRect(-35,-35,70,70);layer('Arm L',{shoulderL:{x:2,y:-8}});
       c.restore();c.fillStyle='#826bafff';c.fillRect(0,3,12,12);layer('Cape');c.restore();
       c.fillStyle='#799fa2';c.fillRect(-200,40,165,10);layer('Outside buffer');
       c.drawImage(tile,17,-22,9,8);
     },i%2===0);
     if(width===2&&i===1)pictures[which]=pen.canvas.toDataURL();
     const pixels=new Uint32Array(pen.getImageData(0,0,432,432).data.buffer);
     timings[which]+=performance.now()-start;return pixels;
   }
   const [a,b]=engines.map(render);let diff=0;
   for(let k=0;k<a.length;k++){if(a[k])visible++;if(a[k]!==b[k])diff++;}
   cases++;if(diff)mismatches.push({width,i,diff});
 }
 return {cases,visible,mismatches,pictures,software,timings};
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false});w.webContents.setAudioMuted(true);
 const urls=process.argv.slice(-2).map(v=>pathToFileURL(v==='source'?path.join(root,'src/explorer-outline.mjs'):fs.existsSync(v)?path.resolve(v):path.join(root,'dist',v,'Wildbound-win32-x64/resources/app/src/explorer-outline.mjs')).href);
 const file=path.join(out,'outline-compare.html');fs.writeFileSync(file,'<!doctype html><title>Outline comparison</title>');
 await w.loadFile(file);
 const r=await w.webContents.executeJavaScript('('+probe.toString()+')('+JSON.stringify(urls)+','+(process.env.WILDBOUND_OUTLINE_BATCH==='1')+','+(process.env.WILDBOUND_OUTLINE_SOFTWARE==='1')+')');
 for(const [which,data] of Object.entries(r.pictures))fs.writeFileSync(path.join(out,'outline-comparison-'+which+'.png'),Buffer.from(data.split(',')[1],'base64'));
 delete r.pictures;
 console.log(JSON.stringify(r));w.destroy();app.exit(r.mismatches.length||!r.visible?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
