// Native 48px shield faces. Coordinates are relative to (24,24), with the
// light on the upper left. Each contour key gives a row and its half width.
const profiles={
 starter_shield:[[-18,10],[-17,13],[-15,16],[-12,17],[-3,17],[3,16],[8,13],[13,8],[17,2],[18,0]],
 shield:[[-20,2],[-19,6],[-16,13],[-14,16],[-11,17],[0,17],[6,15],[11,11],[16,5],[19,1],[20,0]],
 coffin_lid_shield:[[-21,6],[-12,16],[-10,17],[-7,17],[8,13],[20,10],[21,9]],
 iron_shield:[[-21,1],[-19,6],[-16,14],[-14,17],[-6,17],[2,15],[10,10],[18,3],[21,0]],
 skeleton_king_shield:[[-17,7],[-16,12],[-14,15],[-11,16],[0,16],[6,14],[12,9],[16,3],[17,0]],
 sun_shield:[[-21,1],[-18,7],[-17,14],[-16,18],[-13,19],[-5,19],[3,17],[10,13],[15,8],[21,0]],
 bastion_shield:[[-21,6],[-20,8],[-19,9],[-18,16],[-15,19],[7,19],[11,17],[17,9],[21,1]],
};
const faces=new Map();
function widths(id){
 const keys=profiles[id],rows=new Map();
 if(!keys){
  const radius=id==='moon_shield'?20:18;
  for(let y=-radius;y<=radius;y++)rows.set(y,Math.floor(Math.sqrt((radius+.3)**2-y*y)));
 }else{
  for(let i=1;i<keys.length;i++){
   const [y0,a]=keys[i-1],[y1,b]=keys[i];
   for(let y=y0;y<=y1;y++)rows.set(y,Math.round(a+(b-a)*(y-y0)/(y1-y0||1)));
  }
 }
 return rows;
}
function draw(id,ramp){
 const [deep,base,lit,low,rim,high,shine]=ramp.split(' ').map(v=>'#'+v);
 const ink=id==='coffin_lid_shield'?'#352c27':'#201c29';
 const rows=widths(id),grid=Array(48*48).fill(null);
 const inside=(x,y)=>Math.abs(x)<=(rows.get(y)??-1);
 const dot=(x,y,col)=>{if(inside(x,y))grid[(24+y)*48+24+x]=col};
 function bar(x,y,w,h,c){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c);
 }
 function disk(cx,cy,r,c){
  for(let y=-r;y<=r;y++){
   const w=Math.floor(Math.sqrt((r+.25)**2-y*y));
   bar(cx-w,cy+y,2*w+1,1,c);
  }
 }
 function gem(x,y,r,dark,mid,light){
  for(let v=-r;v<=r;v++){
   const w=r-Math.abs(v);
   bar(x-w,y+v,w*2+1,1,v<0?mid:dark);
   bar(x-w,y+v,w+1,1,v<0?light:mid);
  }
  dot(x-1,y-1,shine);
 }
 function rivet(x,y){
  disk(x,y,1,ink);dot(x,y-1,high);dot(x,y,shine);dot(x+1,y,rim);
 }
 function star(x,y,r,color){
  bar(x-r,y,2*r+1,1,color);bar(x,y-r,1,r*2+1,color);
  if(r>=3)bar(x-1,y-1,3,3,color);
  dot(x,y,shine);
 }
 const wood=['starter_shield','shield','coffin_lid_shield'].includes(id);
 for(const [y,w] of rows)for(let x=-w;x<=w;x++){
  // Count inward rings on the native grid, including the sloping shoulders.
  let ring=0;
  for(let k=1;k<=5;k++){
   let clear=true;
   for(let j=-k;j<=k&&clear;j++)clear=inside(Math.abs(x)+Math.round(Math.sqrt(k*k-j*j)),y+j);
   if(!clear)break;
   ring=k;
  }
  const light=x+y*.85,glint=Math.abs(x-y+5)<=2||Math.abs(x-y-16)<=1;
  let c=light<-7?lit:x>6||y>9?deep:base;
  if(wood){
   const plank=(x+24)%7;
   if(plank===0)c=deep;
   else if(plank===1||plank===4&&(y+x*3+60)%13<4)c=x<6?lit:base;
   else if(x<0&&plank>=4)c=base;
  }
  if(id==='iron_shield'||id==='bastion_shield'){
   if(Math.abs(x)===10)c=deep;
   if(Math.abs(x)===11)c=rim;
   if(x>0&&x<10)c=deep;
  }
  if(id==='sun_shield'&&Math.abs(x)<3)c=deep;
  if(ring===4)c=light>0?rim:low;
  if(id==='moon_shield'&&ring===4)c=light>0?low:rim;
  if(ring===3)c=deep;
  if(ring===2)c=glint?shine:light<0?rim:low;
  if(ring===1)c=glint||light<-10?shine:light<5?high:rim;
  if(!ring)c=ink;
  dot(x,y,c);
 }
 if(id==='starter_shield'){
  for(const x of [-11,11])for(const y of [-12,3])rivet(x,y);
  for(const y of [-10,6])bar(-5,y,11,1,low);
  gem(0,-2,10,ink,ink,ink);
  gem(0,-2,9,low,rim,high);
  gem(0,-2,6,deep,base,lit);
  disk(0,-2,4,ink);disk(0,-2,3,low);disk(0,-3,2,rim);
  bar(-2,-4,3,2,high);dot(-1,-4,shine);bar(-1,0,3,1,rim);
 }else if(id==='shield'){
  for(const x of [-12,12])for(const y of [-11,3])rivet(x,y);
  bar(-2,-9,5,22,deep);bar(-1,-9,3,20,rim);bar(-1,-9,1,20,high);
  for(const [top,r] of [[0,9],[-6,7],[-11,5]]){
   for(let i=0;i<=r;i++){
    const y=top+Math.floor(i*.83);
    for(const s of [-1,1]){
     bar(i*s,y,1,4,deep);bar(i*s,y,1,2,s<0?high:rim);
     if(i%3!==2)dot(i*s,y+2,low);
    }
   }
  }
  bar(-1,-10,2,20,rim);bar(-1,-10,1,20,high);
  star(0,-12,2,high);gem(0,10,3,low,rim,high);
 }else if(id==='coffin_lid_shield'){
  for(const [y,w] of [[-11,15],[10,11]]){
   bar(-w,y,w*2+1,5,ink);bar(-w,y+1,w*2+1,1,high);bar(-w,y+2,w*2+1,2,rim);
   for(const x of [2-w,w-2])rivet(x,y+2);
  }
  disk(0,-1,7,ink);disk(0,-2,6,rim);disk(-1,-3,5,high);
  bar(-4,1,9,6,ink);bar(-3,1,7,5,high);
  for(const x of [-3,3]){disk(x,-2,2,ink);dot(x,-2,'#83e5cf');}
  bar(-4,-4,2,1,low);bar(3,-4,2,1,low);
  bar(0,0,1,2,low);for(const x of [-2,0,2])bar(x,4,1,2,low);
  bar(-3,-7,5,1,shine);
 }else if(id==='iron_shield'){
  for(const x of [-12,12])for(const y of [-11,0])rivet(x,y);
  for(let y=-14;y<=12;y++){
   const w=y< -11?y+14:y<4?3:Math.floor((13-y)/3);
   bar(-w-1,y,w*2+3,1,ink);bar(-w,y,w*2+1,1,rim);bar(-w,y,w+1,1,high);dot(0,y,shine);
  }
  for(let x=-9;x<=9;x++){
   const y=-3-Math.floor(Math.abs(x)/3);
   bar(x,y,1,5,ink);bar(x,y,1,1,shine);bar(x,y+1,1,2,rim);
  }
  gem(0,-1,4,low,rim,shine);gem(0,-1,2,'#14425b','#3585a3','#acebec');
 }else if(id==='moon_shield'){
  // Two offset arcs leave a tapered crescent, with the field visible inside.
  for(let y=-11;y<=11;y++)for(let x=-12;x<=10;x++){
   const outer=Math.hypot(x+1,y),inner=Math.hypot(x-4,y+3);
   if(outer<=11.4&&inner>=9.4)dot(x,y,outer>10.6?rim:inner<10.6?shine:y>6?rim:y>2?high:shine);
  }
  star(6,-5,4,high);star(10,2,1,shine);star(-2,-13,1,shine);
  for(const s of [-1,1]){gem(17*s,0,2,low,rim,shine);gem(0,17*s,2,low,rim,shine);}
 }else if(id==='skeleton_king_shield'){
  for(const [x,y] of [[-10,-10],[10,-10],[-10,5],[10,5]])rivet(x,y);
  disk(0,-1,4,ink);disk(0,-1,3,rim);disk(-1,-2,2,high);dot(-1,-2,shine);
 }else if(id==='sun_shield'){
  for(const x of [-14,14])rivet(x,-12);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,len=i%3===0?13:11;
   for(let r=6;r<=len;r++){
    const x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r)-2;
    const w=r<9?1:0;
    bar(x-w,y-w,1+2*w,1+2*w,r<9?rim:high);
   }
  }
  disk(0,-2,7,low);disk(0,-2,6,high);disk(0,-2,5,rim);
  gem(0,-2,5,'#d94918',high,shine);star(0,-2,2,shine);
 }else if(id==='waykeeper_shield'){
  disk(0,0,10,deep);disk(0,0,9,rim);disk(0,0,8,base);
  for(const s of [-1,1])for(const t of [-1,1])rivet(s*10,t*10);
  for(let i=0;i<=13;i++){
   const w=Math.max(0,Math.floor((13-i)/3));
   for(const s of [-1,1])for(let x=-w;x<=w;x++){
    dot(x,i*s,x*s>=0?high:rim);dot(i*s,x,x*s>=0?rim:high);
   }
  }
  gem(0,0,5,ink,ink,ink);gem(0,0,4,'#097760','#47c8ad','#adffe4');
 }else if(id==='bastion_shield'){
  for(const x of [-14,14])for(const y of [-13,-2,7])rivet(x,y);
  bar(-9,-8,19,4,low);bar(-8,-4,17,13,rim);
  for(const x of [-9,-2,5]){bar(x,-12,5,5,rim);bar(x,-12,5,1,shine);bar(x,-11,1,4,high);}
  bar(-9,-7,19,1,high);bar(-8,-5,17,1,ink);bar(-7,-4,2,12,high);
  bar(-9,8,19,2,high);bar(-9,10,19,1,low);
  disk(0,1,4,deep);bar(-4,1,9,7,deep);
  gem(0,1,3,'#16728a','#33cdc5','#b5fff7');bar(-1,3,3,4,'#33cdc5');bar(0,3,1,3,shine);
 }
 return grid;
}
export function shieldFace(id,ramp){
 if(!faces.has(id))faces.set(id,draw(id,ramp));
 return faces.get(id);
}
