// Both head shapes supply their own mirrored pixel brush. The white
// edge stays opposite the gaze, even on a foreshortened eye.
export function paintExplorerEye(paint,x,y,w,gaze,look,brow){
  const lash='#281818',white='#fff9e9',iris=look.eyeColor||'#32804d';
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
  paint(left+(gaze<0?0:1),y+1,width-1,3,'#13231f');
  paint(left+(gaze<0?0:1),y+1,1,1,'#ffffff');
}
