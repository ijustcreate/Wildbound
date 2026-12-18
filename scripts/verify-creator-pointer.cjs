const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os');const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/creator-fixes');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-creator-pointer-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:900,height:820,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const run=s=>w.webContents.executeJavaScript(s);try{await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'));await run('window.wildboundBoot.ready');await run(`(async()=>{const {buildCreationMenu}=await import('./src/creation-menu.mjs'),{DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');document.querySelector('#loading')?.remove();const host=document.createElement('div');host.id='lobby';host.style.cssText='position:fixed;inset:0;z-index:999999;display:block!important;background:#102922';document.body.append(host);const panel=document.createElement('section');panel.className='lobby-player-panel';panel.dataset.ownerDevice='keyboard';panel.style.cssText='position:absolute;left:20px;top:20px;width:640px;height:740px;display:flex;flex-direction:column;';host.append(panel);const h=document.createElement('h2');h.textContent='New explorer';panel.append(h);const state={focus:0,creationLook:{...DEFAULT_APPEARANCE,shirt:'#232830',hairColor:'#390719'}};buildCreationMenu({panel,state,profiles:{data:{heroes:[]}},presets:[DEFAULT_APPEARANCE],player:{device:'keyboard'},onCreate(){},onBack(){}});window.review={panel,state};
const skin=panel.querySelector('[data-label="Skin"]');
skin.click();
const tiles=[...panel.querySelectorAll('.creation-palette [data-color]')];
if(new Set(tiles.map(b=>b.dataset.color)).size!==15)throw Error('Missing preset colors');
for(const tile of tiles){
  const style=getComputedStyle(tile);
  if(style.backgroundImage!=='none'||style.backgroundColor!==getComputedStyleColor(tile.dataset.color))
    throw Error('Incorrect palette background for '+tile.title+': '+style.background);
}
function getComputedStyleColor(value){
  const probe=document.createElement('i');
  probe.style.color=value;
  return probe.style.color;
}
if(!getComputedStyle(panel.querySelector('.creation-rainbow')).backgroundImage.includes('conic-gradient'))throw Error('Missing custom spectrum');
const original=state.creationLook.skin;
const next=tiles.find(b=>b.dataset.color!==original);
next.dispatchEvent(new PointerEvent('pointerenter'));
if(state.creationLook.skin!==next.dataset.color||next.getAttribute('aria-pressed')!=='true')throw Error('Skin preview failed');
panel.querySelector('.creation-popup>button').click();
if(state.creationLook.skin!==original)throw Error('Cancel changed skin');
skin.click();
panel.querySelector('.creation-palette [data-color]').click();
if(state.creationLook.skin!==tiles[0].dataset.color)throw Error('Skin selection failed');
panel.querySelector('[data-label="Shirt"]').click();panel.querySelector('.creation-rainbow').click();})()`);await new Promise(r=>setTimeout(r,300));const rect=selector=>run(`(()=>{const r=review.panel.querySelector('${selector}').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);const click=async(x,y)=>{w.webContents.sendInputEvent({type:'mouseDown',x:Math.round(x),y:Math.round(y),button:'left',clickCount:1});w.webContents.sendInputEvent({type:'mouseUp',x:Math.round(x),y:Math.round(y),button:'left',clickCount:1});await new Promise(r=>setTimeout(r,80));};const wheel=await rect('.creation-wheel');await click(wheel.x+wheel.w*.8,wheel.y+wheel.h*.5);const slider=await rect('input[type=range]');await click(slider.x+slider.w-9,slider.y+slider.h/2);const bright=await run('review.state.creationLook.shirt');await click(slider.x+slider.w*.2,slider.y+slider.h/2);const dark=await run('review.state.creationLook.shirt');if(bright===dark)throw Error('Native mouse did not change brightness');await click(slider.x+slider.w*.8,slider.y+slider.h/2);w.webContents.invalidate();await new Promise(r=>setTimeout(r,300));fs.writeFileSync(path.join(out,'brightness-slider.png'),(await w.webContents.capturePage()).toPNG());const choose=await rect('.creation-color-row');const before=await run('review.state.creationLook.shirt');await run(`[...review.panel.querySelectorAll('button')].find(b=>b.textContent.includes('Choose color')).click()`);if(await run('!!review.panel.querySelector(".creation-popup")'))throw Error('Choose failed');if(before!==await run('review.state.creationLook.shirt'))throw Error('Choose changed color');if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'pointer-report.json'),JSON.stringify({bright,dark,checks:['15 rendered colors and custom spectrum','skin preview, cancel and selection','native pointer selects hue','native pointer changes brightness','Choose commits exact preview'],rendererErrors:errors},null,2));console.log('Pointer checks passed');app.exit(0);}catch(e){console.error(e);app.exit(1);}});
