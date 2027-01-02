// Shield faces are attached to the same left-hand socket, not screen-space
// billboards. Preserve the painted front, turn the wood construction to the
// camera from behind, and show a genuine narrow rim in profile.
export const chessShieldWoodPalette=Object.freeze({
  c:'#4a3028', C:'#70452e', e:'#9e6640', E:'#bc8954',
  j:'#352a2c', J:'#77513c', f:'#b69a79', F:'#dfc29a'
});
const cached=new WeakMap();
const get=(rows,x,y)=>rows[y]?.[x]??'.';
const inside=(rows,x,y)=>get(rows,x,y)!=='.';
function rear(rows,rim){
  const w=rows[0].length,h=rows.length, cx=w>>1,cy=h>>1;
  return rows.map((row,y)=>[...row].map((key,x)=>{
    if(key==='.'||key==='#')return key;
    // The inner face uses the same outline and construction as its front.
    const border=!inside(rows,x-2,y)||!inside(rows,x+2,y)||!inside(rows,x,y-2)||!inside(rows,x,y+2);
    if(border)return x+y<cx+cy-2?rim[0]:rim[1];
    const dx=x-cx,dy=y-cy,plank=(x+1)%4;
    let color=plank===0?'c':plank===1?'E':plank===2?'e':'C';
    if(dy>3||dx>3)color=plank===0?'c':plank===1?'e':'C';
    // Two short stave grain marks, never the front heraldry.
    if(plank===2&&(y===3||y===h-5))color='C';
    // Broad leather forearm strap and smaller grip, with riveted mounts.
    // The small grip crosses the actual hand socket at the middle of the face.
    if(Math.abs(dx)<= (w>=17?4:3) && (dy===-2||dy===-1||dy===3)){
      color=dy===-2?'J':'j';
      if(Math.abs(dx)===(w>=17?4:3))color='f';
    }
    if(Math.abs(dx)<=1&&(dy===0||dy===1))color=dx===0?'F':'f';
    if(Math.abs(dx)===2&&dy>=0&&dy<=1)color='j';
    return color;
  }).join(''));
}
function edge(rows,rim){
  const cx=rows[0].length>>1;
  return rows.map(row=>{
    const span=[...row].filter(s=>s!=='.').length;
    return span<=3?'..#..':span<=7?'.#'+rim[1]+'#.':'#'+rim[0]+'C'+rim[1]+'#';
  });
}
function diagonal(rows,angle){
  const width=rows[0].length,height=rows.length, cx=(width-1)/2,cy=(height-1)/2;
  const cos=Math.abs(Math.cos(angle)),sin=Math.sin(angle),half=Math.ceil(cx*cos),extra=Math.ceil(cx*Math.abs(sin)*.30);
  const result=[];
  for(let y=-Math.ceil(cy)-extra;y<=Math.floor(cy)+extra;y++){
    let line='';for(let x=-half;x<=half;x++){
      const u=x/cos,v=y-u*sin*.30;
      line+=get(rows,Math.round(u+cx),Math.round(v+cy));
    }result.push(line);
  }
  return result;
}
export function chessShieldView(front,direction,rim=['G','g']){
  const d=((Math.round(direction??0)%8)+8)%8, key=d+':'+rim.join('');
  let map=cached.get(front);if(!map){map=new Map();cached.set(front,map)}
  if(map.has(key))return map.get(key);
  const angle=d*Math.PI/4,face=d===2||d===6?'edge':d>=3&&d<=5?'back':'front';
  let rows=face==='edge'?edge(front,rim):face==='back'?rear(front,rim):front;
  if(d%2)rows=diagonal(rows,angle);
  const result=Object.freeze({rows,face});map.set(key,result);return result;
}
