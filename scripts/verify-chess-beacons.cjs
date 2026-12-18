const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
const out=path.join(root,'test-output','chess-beacons');fs.mkdirSync(out,{recursive:true});
if(!process.versions.electron){
  const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
  const r=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{env,stdio:'inherit',timeout:120000});
  process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
  const w=new BrowserWindow({show:false,width:900,height:750,webPreferences:{backgroundThrottling:false}});
  w.webContents.setAudioMuted(true);
  const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
  const base=require('node:url').pathToFileURL(path.resolve(process.env.WILDBOUND_VERIFY_APP||root)+path.sep).href;
  const html=path.join(out,'preview.html');fs.writeFileSync(html,`<base href="${base}"><link rel="stylesheet" href="src/wildbound-chess.css"><body style="background:#182922"><dialog open class="wildbound-chess wb-chess-popup wb-endless-open"></dialog>`);
  await w.loadFile(html);
  const run=s=>w.webContents.executeJavaScript(s);
  await run(`(async()=>{
    const {EndlessChess}=await import('./src/wildbound-chess-endless.mjs');
    const {openEndless}=await import('./src/wildbound-chess-endless-ui.mjs');
    window.fixture=(stop,zoom,origin,mode)=>{
      window.view?.destroy();
      const g=new EndlessChess(41);g.units.clear();g.put('w','k',4,7);g.put('b','k',4,-15);
      if(mode==='wave'){
        g.units.clear();g.put('w','k',4,7);g.put('b','k',1,0);
        if(!g.play(g.put('w','r',1,4),1,0)||g.crowns!==1||g.units.size!==18)throw Error('capture spawn');
        if(!EndlessChess.load(g.save()))throw Error('wave reload');
      }
      if(mode==='highlights'){
        g.units.clear();g.terrain=()=>'';
        g.put('w','k',4,7);g.put('w','q',3,4);g.put('w','p',5,4);
        g.put('b','k',4,0);g.put('b','r',5,1);g.put('b','b',1,2);
      }
      window.view=openEndless({dialog:document.querySelector('dialog'),endlessWorld:g,
        hero:{field:{endlessChess:{view:{origin,focus:{x:4,y:7},stop,zoom,
          selected:mode==='highlights'?{x:3,y:4}:null,
          last:mode==='highlights'?{x:6,y:5,from:{x:6,y:3}}:null}}}},showThreats:true,
        teams:{w:{color:'Azure',undead:false},b:{color:'Crimson',undead:true}}},()=>{});
    };
  })()`);
  for(const [name,stop,zoom,origin,mode] of [
    ['north',0,1,{x:4,y:4}],['east',2,1,{x:4,y:4}],
    ['same-bearing',0,1,{x:4,y:45}],['far-rotated',3,2.5,{x:200,y:200}],
    ['wide',7,.55,{x:4,y:4}],['wave',0,1,{x:4,y:7},'wave'],
    ['highlights',0,1,{x:4,y:4},'highlights'],['highlights-rotated',1,1,{x:4,y:4},'highlights']]){
    await run(`fixture(${stop},${zoom},${JSON.stringify(origin)},${JSON.stringify(mode)})`);
    await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
    fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
  }
  await w.setSize(660,620);
  await run("fixture(0,1,{x:4,y:4},'highlights')");
  fs.writeFileSync(path.join(out,'compact.png'),(await w.webContents.capturePage()).toPNG());
  if(errors.length)throw Error(errors.join('\n'));
  console.log('Muted Electron: eight camera/highlight fixtures, compact view, king capture and wave reload passed.');app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
