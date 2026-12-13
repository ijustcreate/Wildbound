const {app,nativeImage}=require('electron');
const fsp=require('node:fs/promises');
const path=require('node:path');

const cellSize=2;

function wallpaperColors(wallpaper,displays,bounds){
  const step=Math.max(cellSize,bounds.width/1024,bounds.height/768);
  const width=Math.ceil(bounds.width/step),height=Math.ceil(bounds.height/step);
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
  return painted?{bounds,width,height,data:pixels.buffer.slice(pixels.byteOffset,pixels.byteOffset+pixels.byteLength)}:null;
}

async function readWallpaper(){
  const file=path.join(app.getPath('appData'),'Microsoft','Windows','Themes','TranscodedWallpaper');
  const wallpaper=nativeImage.createFromBuffer(await fsp.readFile(file));
  if(wallpaper.isEmpty())return null;
  const sample=wallpaper.resize({width:960,quality:'good'});
  return {...sample.getSize(),bytes:sample.toBitmap()};
}

// Cache the whole desktop so each move only offsets the renderer crop.
function createNothingBackdrop({screen,gameWindow,loadWallpaper=readWallpaper}){
  let wallpaper,cached;
  return function backdrop(){
    if(gameWindow.isDestroyed())return null;
    const displays=screen.getAllDisplays();
    const areas=displays.map(d=>d.bounds);
    const x=Math.min(...areas.map(b=>b.x)),y=Math.min(...areas.map(b=>b.y));
    const bounds={x,y,width:Math.max(...areas.map(b=>b.x+b.width))-x,
      height:Math.max(...areas.map(b=>b.y+b.height))-y};
    const key=JSON.stringify([bounds,displays.map(({bounds})=>bounds)]);
    if(cached?.key!==key){
      wallpaper??=Promise.resolve().then(loadWallpaper).catch(()=>null);
      cached={key,data:wallpaper.then(image=>image?wallpaperColors(image,displays,bounds):null)};
    }
    return cached.data;
  };
}

module.exports={createNothingBackdrop};
