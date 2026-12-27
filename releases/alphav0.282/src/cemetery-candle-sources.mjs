// Native grave candle light anchors mirror drawGraveyardProp's actual flames.
export function cemeteryCandleSources(p,time=0,dark=1){
 if(!p||p.kind!=='grave_candles'||p.depleted||p.destroyed||p.falling||dark<=0)return [];
 const scale=p.wildCemeteryScale||1,y=p.rootY??p.y;
 return (p.variant?[[-5,15],[4,17]]:[[-5,15]]).map(([dx,z],i)=>({
  owner:'cemetery-flame:'+p.id+':'+i,x:p.x+(dx+1)*scale,y,height:z*scale,
  radius:72,intensity:(p.variant?.42:.55)*dark,color:'#ffb970',flicker:.94+.06*Math.sin(time*9+p.x+dx)
 }));
}
