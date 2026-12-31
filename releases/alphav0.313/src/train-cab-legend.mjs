// Compact, stable Canvas HUD. Full/handheld frame has one strip; only a
// genuinely narrow split pane wraps. No DOM scaling or device/global remap.
function paneRegion(w,h,cell){
 if(!cell?.poly?.length)return {cx:w/2,top:Math.max(24,Math.min(48,h*.13)),width:w-12};
 const poly=cell.poly.map(p=>({x:p.x-cell.x,y:p.y-cell.y}));let sum=0,x=0,y=0;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],cross=a.x*b.y-b.x*a.y;sum+=cross;x+=(a.x+b.x)*cross;y+=(a.y+b.y)*cross;}
 const cx=Math.abs(sum)>1e-6?x/(3*sum):w/2,cy=Math.abs(sum)>1e-6?y/(3*sum):h/2;
 let radius=Infinity;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];radius=Math.min(radius,Math.abs((cx-a.x)*(b.y-a.y)-(cy-a.y)*(b.x-a.x))/Math.max(.001,Math.hypot(b.x-a.x,b.y-a.y)));}
 const size=Math.max(24,radius*1.414);
 return {cx,top:Math.max(5,cy-size/2+4),width:Math.min(w-8,size)};
}
const parts=text=>String(text||'').split(/\s*·\s*/u).filter(Boolean);
export function drawTrainCabLegend(ctx,text,w,h,cell=null){
 if(!text||w<40||h<32)return null;
 const {cx,top,width}=paneRegion(w,h,cell),padding=5,gap=8,rowH=10;
 ctx.save();ctx.font='bold 7px monospace';ctx.textBaseline='middle';ctx.textAlign='left';
 const rows=[];let row=[],used=0;
 for(const label of parts(text)){
  const span=Math.ceil(ctx.measureText(label).width);
  if(row.length&&used+gap+span>width-2*padding){rows.push({row,used});row=[];used=0;}
  if(row.length)used+=gap;row.push({label,span});used+=span;
 }
 if(row.length)rows.push({row,used});
 if(!rows.length){ctx.restore();return null;}
 const bw=Math.min(width,Math.max(...rows.map(r=>r.used))+2*padding),bh=rows.length*rowH+6;
 const left=Math.round(Math.max(2,Math.min(w-bw-2,cx-bw/2))),y=Math.round(Math.max(2,Math.min(h-bh-2,top)));
 ctx.fillStyle='#10241ee8';ctx.fillRect(left,y,bw,bh);
 ctx.strokeStyle='#759a81';ctx.lineWidth=1;ctx.strokeRect(left+.5,y+.5,bw-1,bh-1);
 for(let i=0;i<rows.length;i++){
  const r=rows[i],yy=y+3+rowH/2+i*rowH;let xx=left+Math.max(padding,(bw-r.used)/2);
  for(const [j,{label,span}] of r.row.entries()){
   if(j){ctx.fillStyle='#789686';ctx.fillRect(Math.round(xx-gap/2),Math.round(yy),1,1);}
   const at=label.lastIndexOf(' '),key=at>0?label.slice(0,at):label,action=label.slice(at+1);
   const keyWidth=ctx.measureText(key+' ').width;
   // Tiny panes remain clipped within the actual framed strip, not the rest
   // of the world view; each instruction still retains its full label.
   ctx.save();ctx.beginPath();ctx.rect(left+2,yy-rowH/2,bw-4,rowH);ctx.clip();
   ctx.fillStyle='#f4d495';ctx.fillText(key,xx,yy);
   ctx.fillStyle='#d9e9d9';ctx.fillText(action,xx+keyWidth,yy);ctx.restore();
   xx+=span+gap;
  }
 }
 ctx.restore();return {x:left,y,w:bw,h:bh,rows:rows.length};
}
