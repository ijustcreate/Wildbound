import {shoreStrip} from '../../ocean-wash.mjs';

export function bankRibbon(path,{a,b},from,to){
 const point=(p,end,offset,line)=>{
  const [x,y,nx,ny]=p,cap=end*1.9;
  const px=Math.round(x+nx*offset-ny*cap),py=Math.round(y+ny*offset+nx*cap);
  if(line)path.lineTo(px,py);else path.moveTo(px,py);
 };
 point(a,-1,from,false);point(a,-1,to,true);point(b,1,to,true);point(b,1,from,true);path.closePath();
}

// round(sin(...)) can only select -1, 0 or 1. Generate the original
// integer vertices once, keeping path order, winding and endpoint caps.
export function prepareBankRun(run){
 const [x,y,nx,ny]=run.a;
 // The local block spans at most a few hundred pixels. Float32 keeps
 // integer world coordinates and the sign of rounded zero at the origin.
 const vertices=new Float32Array(run.bend?48:24);
 let i=0,left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 function point(px,py){
   vertices[i++]=px;vertices[i++]=py;
   left=Math.min(left,px);top=Math.min(top,py);
   right=Math.max(right,px);bottom=Math.max(bottom,py);
 }
 const sink={moveTo:point,lineTo:point,closePath(){}};
 for(let slip=-1;slip<=1;slip++)bankRibbon(sink,run,.8+slip,2+slip);
 if(run.bend)for(let slip=-1;slip<=1;slip++)shoreStrip(sink,x,y,nx,ny,5+slip,6+slip);
 return {vertices,x,y,left,top,right,bottom};
}

function append(path,p,i){
 path.moveTo(p[i],p[i+1]);
 path.lineTo(p[i+2],p[i+3]);
 path.lineTo(p[i+4],p[i+5]);
 path.lineTo(p[i+6],p[i+7]);
 path.closePath();
}

export function paintBankRun(rim,ripples,run,time){
 const {vertices:p,x,y}=run;
 const i=8*(1+Math.round(Math.sin(time*1.8+x*.161-y*.13)));
 append(rim,p,i);
 if(p.length===48&&Math.sin(time*1.35+x*.14+y*.091)>.31)append(ripples,p,i+24);
}

export function touchesBlock(r,x,y,size){
 return r.right>=x-1&&r.bottom>=y-1&&r.left<=x+size+1&&r.top<=y+size+1;
}

// A canvas may be an intermediate reflection or one split-screen pane.
// Its actual transform and backing size are the authority. Leave unusual
// compositing, filters, rotation and perspective on the original path.
export function bankViewport(c){
 if(!c.canvas||!c.getTransform||c.globalCompositeOperation!=='source-over'||
    c.filter!=='none'||c.shadowBlur||c.shadowOffsetX||c.shadowOffsetY)return null;
 const {a,b,c:skew,d,e,f}=c.getTransform();
 if(b!==0||skew!==0||!(a>0&&d>0)||!Number.isFinite(a+d+e+f))return null;
 return {left:(-2-e)/a,top:(-2-f)/d,right:(c.canvas.width+2-e)/a,bottom:(c.canvas.height+2-f)/d};
}
