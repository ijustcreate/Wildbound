const {app,nativeImage}=require('electron');
const fsp=require('node:fs/promises');
const path=require('node:path');

const cellSize=10;
const page='data:text/html;charset=utf-8,'+encodeURIComponent(
  '<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent;overflow:hidden}canvas{position:absolute;inset:0;width:100%;height:100%;filter:blur(6px);opacity:.96}</style><canvas></canvas>',
);

function wallpaperColors(wallpaper,displays,bounds){
  const width=Math.ceil(bounds.width/cellSize),height=Math.ceil(bounds.height/cellSize);
  const pixels=Buffer.alloc(width*height*4);
  const images=displays.map(({bounds})=>{
    const scale=Math.max(bounds.width/wallpaper.width,bounds.height/wallpaper.height);
    const width=wallpaper.width*scale,height=wallpaper.height*scale;
    return {bounds,scale,left:bounds.x+(bounds.width-width)/2,top:bounds.y+(bounds.height-height)/2};
  });
  let painted=false;
  for(let row=0;row<height;row++){
    const y=bounds.y+(row+.5)*bounds.height/height;
    for(let col=0;col<width;col++){
      const x=bounds.x+(col+.5)*bounds.width/width;
      const image=images.find(({bounds:b})=>x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height);
      if(!image)continue;
      const px=Math.min(wallpaper.width-1,Math.floor((x-image.left)/image.scale));
      const py=Math.min(wallpaper.height-1,Math.floor((y-image.top)/image.scale));
      const start=(py*wallpaper.width+px)*4,offset=(row*width+col)*4;
      pixels[offset]=wallpaper.bytes[start+2];
      pixels[offset+1]=wallpaper.bytes[start+1];
      pixels[offset+2]=wallpaper.bytes[start];
      pixels[offset+3]=255;
      painted=true;
    }
  }
  return painted?{width,height,data:pixels.toString('base64')}:null;
}

async function readWallpaper(){
  const file=path.join(app.getPath('appData'),'Microsoft','Windows','Themes','TranscodedWallpaper');
  const wallpaper=nativeImage.createFromBuffer(await fsp.readFile(file));
  if(wallpaper.isEmpty())return null;
  const sample=wallpaper.resize({width:320,quality:'good'});
  return {...sample.getSize(),bytes:sample.toBitmap()};
}

// Cache the local wallpaper in content coordinates. The native region crops
// it as the camera pans, so shifting the aperture cannot expose stale pixels.
function createNothingBlur({BrowserWindow,screen,gameWindow,loadWallpaper=readWallpaper,onShown}){
  let overlay,state,wallpaper,pending=false,ready=false,disabled=false;
  let paintedKey,hasColors=false;
  const hide=()=>{
    if(overlay&&!overlay.isDestroyed())overlay.hide();
  };
  const active=()=>state&&gameWindow.isFocused()&&gameWindow.isVisible()&&!gameWindow.isMinimized();
  const show=()=>{
    if(!active()||!hasColors||paintedKey!==state.boundsKey||overlay.isVisible())return;
    overlay.showInactive();
    overlay.moveTop();
    onShown?.();
  };
  async function refresh(){
    if(!active()||!ready||pending||disabled||paintedKey===state.boundsKey)return;
    pending=true;
    const requested=state;
    const sample=wallpaper??=Promise.resolve().then(loadWallpaper).catch(()=>null);
    try {
      const image=await sample;
      if(!active()||!overlay||overlay.isDestroyed()||sample!==wallpaper||state.boundsKey!==requested.boundsKey)return;
      const colors=image?wallpaperColors(image,screen.getAllDisplays(),requested.bounds):null;
      if(colors){
        const {width,height,data}=colors;
        await overlay.webContents.executeJavaScript(`(() => {
          const c=document.querySelector('canvas');c.width=${width};c.height=${height};
          const bytes=Uint8ClampedArray.from(atob('${data}'),v=>v.charCodeAt(0));
          c.getContext('2d').putImageData(new ImageData(bytes,${width},${height}),0,0);
        })()`);
      }
      if(sample!==wallpaper||state?.boundsKey!==requested.boundsKey)return;
      paintedKey=requested.boundsKey;
      hasColors=!!colors;
      show();
    } catch {
      hide();
    } finally {
      pending=false;
      if(active()&&(sample!==wallpaper||state.boundsKey!==requested.boundsKey))refresh();
    }
  }
  function sync(){
    if(!active()||disabled){hide();return;}
    const {bounds,openings}=state;
    if(!overlay){
      overlay=new BrowserWindow({...bounds,frame:false,show:false,transparent:true,backgroundColor:'#00000000',
        focusable:false,skipTaskbar:true,hasShadow:false,resizable:false,fullscreenable:false,
        webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
      overlay.setIgnoreMouseEvents(true);
      overlay.setAlwaysOnTop(true,'floating');
      overlay.webContents.setAudioMuted(true);
      overlay.webContents.setWindowOpenHandler(()=>({action:'deny'}));
      overlay.webContents.on('will-navigate',event=>event.preventDefault());
      overlay.loadURL(page).then(()=>{ready=true;refresh();}).catch(()=>{disabled=true;hide();});
    }
    const currentBounds=overlay.getBounds();
    if(Object.keys(bounds).some(key=>currentBounds[key]!==bounds[key])){
      hide();
      overlay.setBounds(bounds);
    }
    overlay.setShape(openings);
    show();
    refresh();
  }
  return {
    update(bounds,openings){
      state=openings.length?{bounds,openings,boundsKey:JSON.stringify(bounds)}:null;
      sync();
    },
    clear(){state=null;wallpaper=undefined;paintedKey=undefined;hasColors=false;hide();},
    sync,
    dispose(){
      state=null;hide();
      if(overlay&&!overlay.isDestroyed())overlay.destroy();
      overlay=null;
    },
  };
}

module.exports={createNothingBlur};
