// Align the cabin cutaway with the Wayfarer's aft deck.
export const cabinPoint=(x,y)=>({x:.85*x+222.8,y:.68*y+.06*x+90});
export function withCabinProjection(c,paint){
 c.save();c.transform(.85,.06,0,.68,222.8,90);
 try{return paint();}finally{c.restore();}
}
