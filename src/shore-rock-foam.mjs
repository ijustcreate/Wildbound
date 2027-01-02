/** World-pixel foam that follows the visible ground foot of a shore rock.
 * Test individual shoreline points rather than the center, since a rocky
 * bank can have its center on dry land and its ocean face in water. */
export function shoreRockFoam(rock,time,wetAt){
 if(!rock||rock.kind!=='rock'||!rock.coastal||rock.depleted||rock.falling)return [];
 const x=rock.x,y=rock.rootY??rock.y+rock.size*.19;
 const rx=Math.max(rock.beachFootprint?.[0]||0,rock.size*.31);
 const depth=Math.max(rock.beachFootprint?.[1]||0,rock.size*(rock.beachCliff?.27:.22));
 const cy=y-depth*.5,ry=depth*.5;
 const tide=.5+.5*Math.sin(time*.9+x*.047+y*.019);
 const pts=[],count=40;
 for(let i=0;i<count;i++){
  const a=i*Math.PI*2/count,shape=1+.045*Math.sin(a*5+x*.1)+.025*Math.cos(a*9+y*.07);
  const crest=3+tide*5+Math.sin(a*6-time*1.35+x*.04)*1.8;
  const wx=x+Math.cos(a)*(rx*shape+crest),wy=cy+Math.sin(a)*(ry*shape+crest*.65);
  if(!wetAt(wx,wy))continue;
  const detail=Math.sin(a*7+x*.02)+Math.cos(a*11-time*.8);
  if(detail<-.85)continue;
  pts.push({x:Math.round(wx),y:Math.round(wy),w:detail>.6?5:3,h:tide>.55?2:1,bright:detail>.15});
 }
 return pts;
}
export function drawShoreRockFoam(c,rocks,bounds,time,wetAt){
 if(!rocks?.length)return;
 const {left,top,right,bottom}=bounds;
 c.save();
 for(const rock of rocks){
  if(!rock?.coastal||rock.kind!=='rock')continue;
  const y=rock.rootY??rock.y+rock.size*.19,extent=rock.size*.55+10;
  if(rock.x+extent<left||rock.x-extent>right||y+extent<top||y-extent>bottom)continue;
  for(const s of shoreRockFoam(rock,time,wetAt)){
   c.fillStyle=s.bright?'#fff7daf2':'#f7efd198';c.fillRect(s.x,s.y,s.w,s.h);
  }
 }
 c.restore();
}