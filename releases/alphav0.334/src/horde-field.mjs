// Reverse breadth-first search. Only an immutable occupancy snapshot crosses
// threads. A blocked or disconnected destination never yields a bogus step.
export function buildField({cells,width,goal,goals=[goal]}){
 const next=new Int32Array(cells.length).fill(-1),queue=new Int32Array(cells.length);
 let head=0,tail=0;
 for(const id of goals)if(cells[id]&&next[id]<0){queue[tail++]=id;next[id]=id;}
 while(head<tail){
  const id=queue[head++],col=id%width;
  for(const j of [col?id-1:-1,col<width-1?id+1:-1,id-width,id+width]){
   if(cells[j]&&next[j]===-1){next[j]=id;queue[tail++]=j;}
  }
 }
 return next;
}

