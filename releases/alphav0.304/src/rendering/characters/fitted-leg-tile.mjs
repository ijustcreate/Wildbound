// A fitted leg is an opaque half-unit grid with transparent holes. Keep one
// scratch tile, never a collection of poses. Pixel order is native to the
// machine, so derive the 32-bit color through its RGBA byte view.
const palette=new Map();
const rgba=new Uint8Array(4),packed=new Uint32Array(rgba.buffer);
function encode(ink){
  const known=palette.get(ink);
  if(known!==undefined)return known;
  if(!/^#[0-9a-f]{6}$/i.test(ink))return null;
  const rgb=parseInt(ink.slice(1),16);
  rgba[0]=rgb>>16;
  rgba[1]=rgb>>8;
  rgba[2]=rgb;
  rgba[3]=255;
  if(palette.size>=256)palette.clear();
  palette.set(ink,packed[0]);
  return packed[0];
}

// In knee-relative coordinates each tapered segment fits a rotated
// rectangle. Intersect its bounding box with |dy*axis.x - dx*axis.y|
// <= halfWidth. Keep the entire box for nearly horizontal segments.
// Only reject empty space. The original sampler still decides every ink.
export function legRows(knee,thigh,shin,width,radius,left,w){
  if(!(width>.1&&thigh.length>.001&&shin.length>.001))return null;
  let x0,x1;
  function strip(axis,a,b,r){
    const lo=Math.min(a*axis.x,b*axis.x)-r*Math.abs(axis.y);
    const hi=Math.max(a*axis.x,b*axis.x)+r*Math.abs(axis.y);
    const top=Math.min(a*axis.y,b*axis.y)-r*Math.abs(axis.x);
    const bottom=Math.max(a*axis.y,b*axis.y)+r*Math.abs(axis.x);
    const tilted=Math.abs(axis.y)>.0001;
    const slope=tilted?axis.x/axis.y:0,pad=tilted?r/Math.abs(axis.y):Infinity;
    return y=>{
      if(y<top-1e-6||y>bottom+1e-6)return;
      const x=y*slope;
      x0=Math.min(x0,Math.max(lo,x-pad));
      x1=Math.max(x1,Math.min(hi,x+pad));
    };
  }
  const upper=strip(thigh,-thigh.length-1,0,radius+.23*width);
  // The shaft ends at length-.94. Include the round cuff centered
  // at length-1.08 even if it extends behind the knee.
  const ankle=shin.length-1.08,cuff=1.46*width;
  const lower=strip(shin,Math.min(0,ankle-cuff),Math.max(shin.length-.94,ankle+cuff),radius);
  return (y,row)=>{
    const dy=y-knee.y;
    x0=Math.abs(dy)<=radius?-radius:Infinity;
    x1=-x0;
    upper(dy);lower(dy);
    // Sample centers lie at (column + left + .5) / 2. Round out
    // with a small tolerance to keep exact boundary contacts.
    row.start=Math.max(0,Math.ceil(2*(knee.x+x0)-.50001)-left);
    row.end=Math.min(w,Math.floor(2*(knee.x+x1)-.49999)-left+1);
  };
}

let tile,words;
export function writeLegTile(pen,left,top,w,h,sample,span){
  // Leave unusual editor scales, CSS effects and non-browser contexts
  // to the original span painter. Limit the extra pixel buffer to 64 KiB.
  if(!pen.createImageData||!pen.putImageData||!(w>0&&h>0&&w<=128&&h<=128))return false;
  if(!tile||tile.width<w||tile.height<h){
    tile=pen.createImageData(Math.max(tile?.width||32,w),Math.max(tile?.height||48,h));
    words=new Uint32Array(tile.data.buffer);
  }
  // Clear skipped texels as well, including any ink from a wider pose.
  const row={start:0,end:w};
  if(span)words.fill(0,0,h*tile.width);
  let last=null,word=0;
  for(let y=0;y<h;y++){
    let i=y*tile.width;
    const cy=(top+y)*.5+.25;
    if(span){span(cy,row);i+=row.start;}
    for(let x=row.start;x<row.end;x++){
      const ink=sample((left+x)*.5+.25,cy);
      if(ink!==last){
        word=ink==null?0:encode(ink);
        if(word===null)return false;
        last=ink;
      }
      words[i++]=word;
    }
  }
  // Every texel including transparent space has been assigned. Upload
  // only the used rectangle after proving that the entire palette fits.
  pen.putImageData(tile,0,0,0,0,w,h);
  return true;
}
