// Native pixel-rendered user-traced river stone. Art silhouette retains the
// actual submitted vertices; only the inner facet/moss shading is invented.
const cache=new Map();
export function traceStoneRaster(m){let result=cache.get(m.id);if(result)return result;
 const [left,top,right,bottom]=m.bounds,w=right-left+1,h=bottom-top+1;
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');
 const pts=m.polygon.map(([x,y])=>[x-left,y-top]);
 const rows=[];for(let y=0;y<h;y++){
  const cuts=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))cuts.push(a[0]+(y+.5-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
  cuts.sort((a,b)=>a-b);for(let i=0;i+1<cuts.length;i+=2)rows.push([Math.round(cuts[i]),y,Math.max(1,Math.round(cuts[i+1])-Math.round(cuts[i]))]);
 }
 // First establish the exact 1px-native silhouette. Every other operation
 // is masked by its alpha; art cannot expand the submitted contour.
 c.fillStyle='#47554c';for(const [x,y,n] of rows)c.fillRect(x,y,n,1);
 // Include the authored boundary itself with integer Bresenham segments.
 // This retains even narrow tips in the supplied outline, to native pixels.
 for(let i=0;i<pts.length;i++){let [x,y]=pts[i];const [tx,ty]=pts[(i+1)%pts.length],dx=Math.abs(tx-x),dy=-Math.abs(ty-y),sx=x<tx?1:-1,sy=y<ty?1:-1;let err=dx+dy;for(;;){c.fillRect(x,y,1,1);if(x===tx&&y===ty)break;const q=err*2;if(q>=dy){err+=dy;x+=sx;}if(q<=dx){err+=dx;y+=sy;}}}
 const shade=document.createElement('canvas');shade.width=w;shade.height=h;const d=shade.getContext('2d');
 const poly=(p,color)=>{d.fillStyle=color;d.beginPath();for(let i=0;i<p.length;i++)i?d.lineTo(p[i][0]*w,p[i][1]*h):d.moveTo(p[i][0]*w,p[i][1]*h);d.closePath();d.fill();};
 const bank=m.moss>0,colors=bank?['#777c62','#9b9d7c','#b1b18a','#657161','#506451','#5e784b']:['#697970','#969b87','#a9ab94','#576962','#416d65','#5e7654'];
 d.fillStyle=colors[0];d.fillRect(0,0,w,h);const shift=(m.variant%3-1)*.07;
 poly([[0,.13],[.32+shift,0],[.67,.07],[.95,.26],[.68,.54],[.37,.63],[0,.52]],colors[1]);
 poly([[.17,.16],[.33+shift,.05],[.67,.08],[.78,.22],[.49,.31],[.24,.35]],colors[2]);
 poly([[.95,.26],[1,.55],[.80,.92],[.48,.96],[.60,.65],[.68,.54]],colors[3]);
 poly([[0,.80],[.19,.88],[.51,.86],[.79,.78],[1,.69],[1,1],[0,1]],colors[4]);
 // Broad facet crack, restrained tiny chips and irregular moss ledge.
 poly([[.44+shift,.19],[.48+shift,.36],[.43+shift,.55],[.53+shift,.76],[.46+shift,.56],[.50+shift,.36]],'#5c695a');
 for(let i=0;i<Math.max(3,Math.floor(w/9));i++){const x=Math.round(w*(.12+((i*37+m.variant*11)%71)/100)),y=Math.round(h*(.18+((i*19+m.variant*5)%59)/100));d.fillStyle=i%3?'#8d9380':'#b6b49a';d.fillRect(x,y,2+i%2,1);}
 if(bank)for(let i=0;i<5;i++){const x=Math.round(w*(.08+i*.18)),y=Math.round(h*(.58+((i*7+m.variant*3)%18)/100)),ww=Math.max(2,Math.round(w*(.06+i%3*.025)));d.fillStyle='#506b44';d.fillRect(x,y,ww,3);d.fillStyle='#7c965a';d.fillRect(x+1,y-1,Math.max(1,ww-2),1);}
 c.save();c.globalCompositeOperation='source-in';c.drawImage(shade,0,0);c.restore();result={canvas:cv,left,top,rows};cache.set(m.id,result);return result;
}
export function drawMapleTracedRock(c,m){const r=traceStoneRaster(m);c.save();c.imageSmoothingEnabled=false;c.drawImage(r.canvas,r.left,r.top);c.restore();}
