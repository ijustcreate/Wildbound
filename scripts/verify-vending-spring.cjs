const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','vending-spring-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.setPath('userData',path.join(out,'profile'));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:780,webPreferences:{backgroundThrottling:false}}),errors=[];win.webContents.setAudioMuted(true);
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const run=s=>win.webContents.executeJavaScript(s);
 const capture=async name=>{const [w,h]=win.getContentSize();win.setContentSize(w+4,h+4);await new Promise(r=>setTimeout(r,100));win.setContentSize(w,h);await new Promise(r=>setTimeout(r,140));await run('vendingUIQA.draw()');await new Promise(r=>setTimeout(r,80));fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG());const png=await run(`(()=>{const p=vendingUIQA.panel,c=p.querySelector('.vending-canvas'),o=p.querySelector('.vending-falling'),x=document.createElement('canvas');x.width=360;x.height=520;const g=x.getContext('2d');g.drawImage(c,0,0);g.drawImage(o,0,0);return x.toDataURL().split(',')[1];})()`);fs.writeFileSync(path.join(out,name+'-native.png'),Buffer.from(png,'base64'));};
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await run('window.wildboundBoot.ready');await new Promise(r=>setTimeout(r,500));
  const controls=[];for(const family of ['xbox','switch'])controls.push(await run("verifyVendingUI('"+family+"')"));
  await run('(async()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(raf);})()');
  const start=await run(`(()=>{const {p,g,panel,draw}=vendingUIQA;p.vendingOrders=[];p.coins=1000;p.vendingStock[0].qty=5;draw();const b=panel.querySelector('.vending-slots button');const gold=p.coins,stock=p.vendingStock[0].qty;b.click();draw();const o=p.vendingOrders[0];if(!o||p.coins!==gold-10||p.vendingStock[0].qty!==stock-1)throw Error('transaction did not charge exactly once');if(g.collectVending(p,o.id))throw Error('early collect');return {id:o.id,gold:p.coins,stock:p.vendingStock[0].qty};})()`);
  const poses=[];
  for(const t of [0,.15,.34,.56,.67,.85,1.05,1.23,1.3,1.42,1.55]){
   const pose=await run(`(async()=>{const {p,panel,draw}=vendingUIQA,{vendingPose}=await import('./src/vending-motion.mjs');p.vendingOrders[0].elapsed=${t};draw();const canvas=panel.querySelector('.vending-canvas'),overlay=panel.querySelector('.vending-falling');const data=canvas.getContext('2d').getImageData(46,67,56,38).data;let hash=2166136261;for(const n of data)hash=Math.imul(hash^n,16777619)>>>0;const px=overlay.getContext('2d').getImageData(0,0,360,520).data;let visible=0;for(let n=3;n<px.length;n+=4)if(px[n])visible++;return {elapsed:${t},...vendingPose(0,${t}),hash,visible};})()`);
   poses.push(pose);await capture('frame-'+Math.round(t*1000));
  }
  if(new Set(poses.filter(p=>p.stage==='push').map(p=>p.hash)).size<4)throw Error('Coil/push pixels are not rotating');
  if(poses.some(p=>(p.stage==='push'||p.stage==='chute')&&p.visible))throw Error('Double image/incorrect chute mask');
  if(poses.filter(p=>p.stage==='fall'||p.stage==='tray').some(p=>p.visible===0))throw Error('Falling/tray item invisible');
  const collection=await run(`(()=>{const {p,g,panel,draw}=vendingUIQA;const o=p.vendingOrders[0],gold=p.coins,stock=p.vendingStock[0].qty;for(let i=0;i<3;i++)g.update(.05,{});draw();if(!o.ready)throw Error('Order not ready after real update');panel.querySelector('.vending-tray button').click();draw();if(p.vendingOrders.length||p.coins!==gold||p.vendingStock[0].qty!==stock||g.collectVending(p,o.id))throw Error('Invalid single collection');return 'real update completes order, collect exactly once without extra payment';})()`);
  win.setContentSize(400,700);await new Promise(r=>setTimeout(r,180));await run(`(()=>{const {p,panel,draw}=vendingUIQA;panel.querySelector('.vending-slots button:last-child').click();p.vendingOrders[0].elapsed=.34;draw();const c=panel.querySelector('.vending-canvas').getBoundingClientRect(),b=panel.querySelector('.vending-slots button:last-child').getBoundingClientRect();if(b.bottom>c.bottom||b.right>c.right||c.right>innerWidth+1||c.bottom>innerHeight+1)throw Error('Mobile last bay outside cabinet');})()`);await capture('portrait-push');
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({controls,start,poses,collection,errors},null,2));if(errors.length)throw Error(errors.join('\n'));app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),e.stack+'\n'+errors.join('\n'));app.exit(1)}
});
