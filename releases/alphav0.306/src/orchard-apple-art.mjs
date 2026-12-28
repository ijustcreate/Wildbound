// Orchard fruit is anchored in the native crown coordinate system. Five oak
// crowns formerly had three apples each; skip 1 or 2 per tree deterministically.
const noise=(x,y,seed=0)=>{let h=Math.imul(x+71,374761393)^Math.imul(y+37,668265263)^Math.imul(seed+9,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
export function orchardApples(crowns,index,seed){
 const count=crowns.length*3,omit=((Math.floor(seed)%count)+count)%count;
 const omitSecond=seed%2===0?(omit+Math.floor(count/2))%count:-1;
 const [cx,cy,rx,ry]=crowns[index],apples=[];
 for(let i=0;i<3;i++){
  if(index*3+i===omit||index*3+i===omitSecond)continue;
  apples.push({x:Math.round(cx+(noise(index,i,seed)-.5)*rx),y:Math.round(cy+(noise(i,index,seed+1)-.35)*ry)});
 }
 return apples;
}
export function paintOrchardApples(c,crowns,index,seed){
 for(const {x,y} of orchardApples(crowns,index,seed)){
  const r=(dx,dy,w,h,color)=>{c.fillStyle=color;c.fillRect(x+dx,y+dy,w,h);};
  r(0,-4,1,2,'#513a2c');
  r(-1,-2,3,1,'#a1422b');r(-2,-1,4,3,'#8b372b');r(-1,2,2,1,'#8b372b');
  r(-1,-1,2,2,'#c95639');r(-1,-2,1,1,'#e58c56');r(0,0,1,1,'#d76a41');
 }
}
