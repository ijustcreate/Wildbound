// Both head shapes supply their own mirrored pixel brush. The white
// edge stays opposite the gaze, even on a foreshortened eye.
export function paintExplorerEye(paint,x,y,w,gaze,look,brow){
  const lash='#281818',white=look.curseEyeColor?'#ffc0ad':'#fff9e9',iris=look.eyeColor||'#32804d';
  const pupil=look.curseEyeColor?'#bf2944':'#13231f',glint=look.curseEyeColor?'#ffadac':'#ffffff';
  if(look.squint&&!look.eyesClosed){
    // A lowered inner brow and a thin visible iris distinguish a hit from sleep.
    const inner=gaze>0?x+w-2:x;
    paint(x,y-1,w,1,brow);
    paint(inner,y,2,1,brow);
    paint(x,y+1,w,1,lash);
    paint(x,y+2,w,2,white);
    const inset=w===5?1:0;
    const left=gaze>0?x+w-2-inset:x+inset;
    paint(left,y+2,2,2,iris);
    paint(left,y+2,2,1,pupil);
    return;
  }
  if(w>=4){
    paint(x,y-2,1,1,brow);
    paint(x+1,y-3,w-2,1,brow);
    paint(x+w-1,y-2,1,1,brow);
  }else paint(x,y-2,w,1,brow);
  if(look.eyesClosed){
    paint(x,y+2,w,1,lash);
    return;
  }
  paint(x,y+1,w,4,white);
  const inset=w>=4?1:0;
  paint(x+inset,y,w-inset*2,1,lash);
  paint(x+(gaze<0?w-1:0),y+1,1,2,lash);
  const width=Math.min(3,w-1),left=x+(gaze<0?0:w-width);
  paint(left,y+1,width,4,iris);
  paint(left+(gaze<0?0:1),y+1,width-1,3,pupil);
  paint(left+(gaze<0?0:1),y+1,1,1,glint);
}
