// Solid train layers use integer scanlines. Write their spans into one
// reusable RGBA buffer, then upload once instead of dispatching thousands
// of tiny Canvas calls. The upload copies the bytes before the next layer.
let scratch=new Uint32Array(0);
const inks=new Map();
const littleEndian=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
export function solidPart(ctx,width,height,half,top){
 const length=width*height;
 if(!littleEndian||typeof ImageData==='undefined'||length>1024*1024)return null;
 if(scratch.length<length)scratch=new Uint32Array(Math.ceil(length/65536)*65536);
 else scratch.fill(0,0,length);
 const pixels=scratch;
 let ink=0,uploaded=false;
 function finish(){
  if(uploaded)return;
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer,0,length*4),width,height),0,0);
  uploaded=true;
 }
 return {
  globalAlpha:1,finish,
  set fillStyle(color){
   if(!uploaded){
    ink=inks.get(color);
    if(ink!==undefined)return;
    if(/^#[\da-f]{6}$/i.test(color)){
     const rgb=parseInt(color.slice(1),16);
     ink=(0xff000000|((rgb&255)<<16)|(rgb&0xff00)|(rgb>>>16))>>>0;
     if(inks.size>=1024)inks.clear();
     inks.set(color,ink);
     return;
    }
    // Preserve Canvas blending for translucent paint or a custom palette.
    finish();
   }
   ctx.fillStyle=color;
  },
  fillRect(x,y,w,h){
   if(uploaded){ctx.fillRect(x,y,w,h);return;}
   const left=Math.max(0,x+half),right=Math.min(width,x+half+w);
   if(right<=left)return;
   const end=Math.min(height,y+top+h)*width;
   for(let row=Math.max(0,y+top)*width;row<end;row+=width){
    if(right-left<=6){
     for(let i=row+left;i<row+right;i++)pixels[i]=ink;
    }else pixels.fill(ink,row+left,row+right);
   }
  }
 };
}
