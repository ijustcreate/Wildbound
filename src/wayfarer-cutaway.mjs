// Align the cabin cutaway with the Wayfarer's aft deck.
export const cabinPoint=(x,y)=>({x:1.36*x-14,y:1.13*y+.04*x+35});
export function withCabinProjection(c,paint){
 c.save();c.transform(1.36,.04,0,1.13,-14,35);
 try{return paint();}finally{c.restore();}
}
