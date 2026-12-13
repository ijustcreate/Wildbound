// Start node scripts/item-review.cjs first. Run this with the repository's Electron.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-review-')));
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:1280,height:850,useContentSize:true});
  const wc=win.webContents;
  wc.setAudioMuted(true);
  const run=code=>wc.executeJavaScript(code);
  const load=async()=>{
    await win.loadURL('http://127.0.0.1:4387/');
    for(let i=0;i<150;i++){
      if(await run("!!document.querySelector('.card canvas')"))return;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    throw Error('Item library did not load');
  };
  await load();
  console.log(await run(`(async()=>{
    const {ITEMS}=await import('/src/items.mjs');
    const $=id=>document.getElementById(id);
    const cards=[...document.querySelectorAll('.card')];
    if(cards.length!==Object.keys(ITEMS).length)throw Error('Missing items');
    let previews=0;
    for(const card of cards){
      const canvas=card.querySelector('canvas');
      if(!canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some(Boolean))throw Error(card.dataset.id);
      card.click();
      if($('name').textContent!==ITEMS[card.dataset.id].name)throw Error('Selection failed');
      if(!$('turn').hidden)previews++;
    }
    cards[0].click();
    const angles=new Set();
    for(let i=0;i<8;i++){angles.add($('angle').textContent);$('right').click()}
    if(angles.size!==8||$('angle').textContent!=='Front')throw Error('Rotation');
    $('icon').click();
    if(!$('turn').hidden)throw Error('Icon switch');
    $('model').click();
    $('stars').children[3].click();
    $('note').value='Fit check';
    $('note').dispatchEvent(new Event('input'));
    $('advance').click();
    if($('note').value)throw Error('Leaked note');
    $('status').value='done';
    $('status').dispatchEvent(new Event('change'));
    if($('list').children.length!==1)throw Error('Filter');
    return {icons:cards.length,previews};
  })()`));
  win.setContentSize(390,844);
  await load();
  const ok=await run(`document.getElementById('note').value==='Fit check' &&
    document.querySelectorAll('#stars .on').length===4 &&
    document.documentElement.scrollWidth<=innerWidth`);
  if(!ok)throw Error('Mobile sizing or persistence');
  const sets=await run(`(async()=>{
    const {outfits}=await import('/src/atelier-sets.mjs');
    const $=id=>document.getElementById(id);
    $('type').value='sets';
    $('type').dispatchEvent(new Event('change'));
    if($('list').children.length!==15)throw Error('New sets filter');
    for(const gear of outfits){
      document.querySelector('[data-id="'+gear.head+'"]').click();
      $('model').click();
      const solo=$('hero').toDataURL();
      $('set').click();
      if(solo===$('hero').toDataURL())throw Error('No outfit '+gear.head);
      const views=new Set();
      for(let i=0;i<8;i++){views.add($('hero').toDataURL());$('right').click()}
      if(views.size!==8)throw Error('Duplicate view '+gear.head);
    }
    return outfits.length;
  })()`);
  console.log(sets+' full sets verified');
  console.log('Review checks passed');
  app.quit();
}).catch(error=>{console.error(error);app.exit(1)});

