const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output/expedition-fit');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:900,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadURL('about:blank');w.webContents.debugger.attach('1.3');await w.webContents.debugger.sendCommand('Debugger.enable');await w.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.qaContext=ctx,false)'});
  const js=code=>w.webContents.executeJavaScript(code);
  await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await js('wildboundBoot.ready');
  await w.webContents.insertCSS('#lobby .expedition-menu,#lobby .expedition-menu *{transition:none!important}');
  await js(`(async()=>{
    const raf=requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(raf);
    const ctx=qaContext,g=ctx.game,l=ctx.playableLobby;
    g.players=[];l.reset();ctx.show('lobby');document.querySelector('.lobby-landing').hidden=true;
    window.addExplorer=()=>{
      const p=g.addPlayer('pad:'+g.players.length,'Explorer');
      l.sync();Object.assign(l.state.members.get(p.id),{spawned:true,panel:null});
      l.open(p,'environment');return l.nodes.get(p.id);
    };
    const panel=addExplorer();
    window.measureMenu=async mode=>{
      panel.querySelector('.expedition-'+mode).click();
      l.positionPanels();
      await Promise.all([...document.querySelectorAll('.expedition-skin')].map(i=>i.decode()));
      await new Promise(raf);
      const box=e=>e.getBoundingClientRect();
      for(const menu of document.querySelectorAll('.expedition-menu')){
        const frame=box(menu),classic=menu.classList.contains('is-classic');
        let last=box(menu.querySelector('.expedition-adventure-label')).bottom;
        for(const row of menu.querySelectorAll('.expedition-mode')){
          const r=box(row);
          if(r.top<last||r.bottom>frame.top+frame.height*(classic?.46:.67))throw Error('Mode outside parchment '+row.className);
          for(const child of row.children){
            const b=box(child);
            if(b.top<r.top-1||b.bottom>r.bottom+1||b.left<r.left||b.right>r.right+1)throw Error('Overflow '+child.className+' '+JSON.stringify([r,b]));
          }
          last=r.bottom;
        }
        if(classic&&last>box(menu.querySelector('.expedition-boundless')).top)throw Error('Switch overlap');
      }
      if(!panel.querySelector('.expedition-'+mode).matches('[aria-pressed=true]'))throw Error('Selection');
      const r=box(panel);return {x:Math.round(r.x),y:Math.round(r.y),width:Math.floor(r.width),height:Math.floor(r.height)};
    };
    panel.expeditionNavigate({y:1,accept:true});
    if(!panel.classList.contains('is-classic'))throw Error('Directional selection');
  })()`);
  for(const [width,height,pair] of [[1280,900,false],[800,600,false],[800,600,true]]){
    w.setContentSize(width,height);
    if(pair)await js('addExplorer();true');
    for(const mode of ['final','classic','wilds']){
      const rect=await js('measureMenu("'+mode+'")');
      await new Promise(resolve=>setTimeout(resolve,200));
      const file=width+'-'+(pair?'pair-':'')+mode+'.png';
      fs.writeFileSync(path.join(out,file),(await w.webContents.capturePage(rect)).toPNG());
      console.log(file,rect.width,rect.height);
    }
  }
  if(errors.length)throw Error(errors.join('\n'));
  app.exit(0);
 }catch(e){console.error(e,errors);app.exit(1)}
});
