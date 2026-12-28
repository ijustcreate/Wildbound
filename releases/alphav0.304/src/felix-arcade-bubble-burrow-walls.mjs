/** Bubble Burrow native cave-edge art. Continuous inset side corridors
 * represent horizontal wrap at every height; the stone jambs are background
 * scenery, never extra collision surfaces. Only existing platforms collide.
 */
export function drawBurrowCaveEdges(c,palette,{width=384,top=29,bottom=208,platforms=[]}={}){
 const t=palette,mid=t.wall,shadow=t.deep,dark=t.sky,light=t.edging;
 const rect=(x,y,w,h,color)=>{if(w>0&&h>0){c.fillStyle=color;c.fillRect(x,y,w,h);}};
 const poly=(points,color)=>{c.beginPath();c.fillStyle=color;points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
 // Ceiling is a connected stepped cavern vault with a recessed upper gap,
 // rather than a mathematically straight horizontal boundary.
 rect(0,top-4,width,5,shadow);
 for(let i=0;i<width;i+=24){
  const n=(i/24*7|0)%4;
  poly([[i,top-4],[i+24,top-4],[i+22,top+3+n],[i+15,top+4+n],[i+12,top+9+n],[i+7,top+6+n],[i,top+3]],mid);
  poly([[i,top-4],[i+24,top-4],[i+22,top-1],[i+8,top+1],[i,top+2]],shadow);
  rect(i+3,top+2,5,1,light);rect(i+11,top+3+n,3,1,shadow);
 }
 for(const side of [0,1]){
  // Mirror geometrically so both openings have exactly the same topology.
  const x=q=>side?width-q:q,rr=(a,y,w,h,col)=>rect(side?width-a-w:a,y,w,h,col),pp=(ps,col)=>poly(ps.map(([a,y])=>[x(a),y]),col);
  // Anchored rock face on the outer lip, and a full-height dark corridor
  // inside the jamb. Travel remains possible even between ledges.
  rr(0,top,19,bottom-top,shadow);
  rr(5,top+3,10,bottom-top-4,dark);
  rr(7,top+4,7,bottom-top-5,'#101b2e');
  for(let y=top+1,i=0;y<bottom-1;y+=16,i++){
   const h=Math.min(16,bottom-y),j=i%2?1:0;
   pp([[0,y],[4+j,y],[7,y+3],[6,y+h-4],[4,y+h],[0,y+h]],mid);
   rr(1,y+1,3+j,2,light);rr(3,y+5,2,h>8?3:1,shadow);
   rr(0,y+h-2,5,1,shadow);
   // Back jamb is a broken stone face away from walkable aperture.
   pp([[14,y+1],[18+j,y],[22+j,y+4],[20,y+h-4],[17,y+h],[14,y+h-2]],mid);
   pp([[17+j,y+2],[21+j,y+4],[19,y+6],[17,y+6]],shadow);
   rr(15,y+3,2,Math.min(6,h-4),shadow);
   rr(17+j,y+3,2,1,light);rr(19+j,y+5,1,3,shadow);
   rr(15,y+h-2,4,1,shadow);
  }
  // Recess arch crowns, repeated along the open vertical gallery. The
  // shadow opening is continuous; these ornament ribs are background depth.
  for(const y of [top+10,top+62,top+114,bottom-28]){
   pp([[3,y+10],[3,y+3],[7,y-2],[12,y-2],[16,y+3],[16,y+10],[14,y+9],[14,y+4],[11,y],[8,y],[5,y+4],[5,y+9]],mid);
   rr(6,y+1,2,1,light);rr(11,y+1,2,1,light);
   // Single modest direction rune set into the opening, not a solid door.
   pp([[7,y+13],[11,y+10],[11,y+16]],light);rr(11,y+12,2,2,light);
  }
  // Existing edge ledges seem to continue down the tunnel; all added stone
  // is behind the characters so it never occludes the wrap animation.
  for(const p of platforms){
   const joins=side?p.x+p.w>=width-17:p.x<=17;
   if(!joins)continue;
   rr(4,p.y+1,14,3,mid);rr(6,p.y,12,1,t.grass);
   rr(5,p.y+4,13,1,shadow);
  }
 }
 // Dark lower exit slots between real floor segments. The open gap is intact;
 // faceted sides read as depth, not invisible ground.
 const floor=platforms.filter(p=>p.y===199).sort((a,b)=>a.x-b.x);
 for(let i=0;i<floor.length-1;i++){
  const a=floor[i].x+floor[i].w,b=floor[i+1].x;if(b-a<6)continue;
  poly([[a,199],[a+4,199],[a+8,208],[a,208]],shadow);
  poly([[b-4,199],[b,199],[b,208],[b-8,208]],shadow);
 }
}
