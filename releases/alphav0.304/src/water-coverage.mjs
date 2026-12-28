// Native tiles arrive in row-major order. Join touching horizontal runs
// before submitting them to Canvas, then coalesce identical rows vertically.
// Keep non-grid paths (river mouths, pools) intact alongside the runs.
export class WaterCoverage {
 constructor(){
  this.rows=new Map();
  this.path=new Path2D();
 }
 addPath(path){this.path.addPath(path);}
 addRuns(runs){
  for(const [x,y,w,h] of runs){
   for(let row=y;row<y+h;row+=2){
    let spans=this.rows.get(row);
    if(!spans)this.rows.set(row,spans=[]);
    if(spans.length&&spans[spans.length-1]===x)spans[spans.length-1]=x+w;
    else spans.push(x,x+w);
   }
  }
 }
 finish(){
  let prev,top,bottom;
  const flush=()=>{
   if(prev)for(let i=0;i<prev.length;i+=2)this.path.rect(prev[i],top,prev[i+1]-prev[i],bottom-top);
  };
  for(const y of [...this.rows.keys()].sort((a,b)=>a-b)){
   const spans=this.rows.get(y);
   if(y!==bottom||spans.length!==prev.length||spans.some((v,i)=>v!==prev[i])){
    flush();top=y;prev=spans;
   }
   bottom=y+2;
  }
  flush();
  this.rows.clear();
  return this.path;
 }
}
