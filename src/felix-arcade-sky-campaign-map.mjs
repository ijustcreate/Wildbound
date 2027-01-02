// Shared five-sortie geography, different atlas/flight-chart visual treatment.
export const SKY_CAMPAIGN_MAP_SECONDS=4.2;
export const SKY_CAMPAIGN_NODES=Object.freeze([
 {x:42,y:139,label:'BRINEBELL',sub:'COAST'},
 {x:111,y:83,label:'REDWOOD',sub:'STRAIT'},
 {x:177,y:128,label:'EMBER',sub:'ISLES'},
 {x:246,y:65,label:'FROSTMERE',sub:'PASS'},
 {x:327,y:106,label:'STARLIGHT',sub:'REEF'}
].map(Object.freeze));
const coast=[[[13,129],[31,111],[60,115],[75,129],[70,150],[52,163],[21,156]],[[77,77],[81,57],[105,43],[136,52],[148,71],[133,99],[96,105]],[[146,140],[157,117],[169,108],[184,109],[204,123],[211,145],[192,156],[160,159]],[[215,71],[221,42],[246,33],[264,43],[279,64],[263,90],[239,91]],[[297,93],[311,76],[327,78],[341,67],[359,90],[366,119],[346,143],[319,134],[300,117]]];
function shoreline(p,index){
 const out=[];p.forEach(([x,y],i)=>{const [xx,yy]=p[(i+1)%p.length],dx=xx-x,dy=yy-y,len=Math.hypot(dx,dy)||1;
  out.push([x,y]);for(const t of [.28,.63]){const n=((i*7+index*11+Math.round(t*10))%5)-2;out.push([Math.round(x+dx*t+dy/len*n*1.3),Math.round(y+dy*t-dx/len*n*1.3)]);}
 });return out;
}
const small=[[[65,86],[71,81],[75,88],[71,91]],[[137,133],[141,127],[147,136],[142,139]],[[205,106],[211,99],[216,104],[212,111]],[[285,104],[291,101],[291,110],[285,113]],[[352,148],[358,145],[361,151],[355,154]]];
const pathPoints=[SKY_CAMPAIGN_NODES[0],[66,119],[86,96],SKY_CAMPAIGN_NODES[1],[131,99],[152,117],SKY_CAMPAIGN_NODES[2],[200,103],[219,80],SKY_CAMPAIGN_NODES[3],[275,75],[297,95],SKY_CAMPAIGN_NODES[4]];
const pt=o=>Array.isArray(o)?o:[o.x,o.y];
const poly=(c,p,fill,stroke=null)=>{c.beginPath();p.forEach((o,i)=>{const [x,y]=pt(o);if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}};
const line=(c,p,col,w=1)=>{c.beginPath();p.forEach((o,i)=>{const [x,y]=pt(o);i?c.lineTo(x,y):c.moveTo(x,y)});c.strokeStyle=col;c.lineWidth=w;c.stroke();};
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const txt=(c,s,x,y,col,size=8,align='center')=>{c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);};
const ring=(c,x,y,r,col,fill)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}c.strokeStyle=col;c.lineWidth=1.5;c.stroke();};
const atlasColors=['#a9a16d','#78896a','#b28e65','#c1c1a9','#a09e9f'],chartColors=['#acbca2','#9bac9c','#b9b1a0','#c8d2cc','#9ba9b1'];
const loc=[[[29,126],[56,152]],[[91,68],[98,55],[131,88],[129,62]],[[164,141],[190,140]],[[230,56],[244,45],[265,69]],[[308,115],[344,99],[335,129]]];
function forest(c,x,y,chart){poly(c,[[x,y-6],[x-4,y],[x-2,y],[x-5,y+3],[x+5,y+3],[x+2,y],[x+4,y]],chart?'#527e7c':'#52674e');rect(c,x,y+3,1,2,'#665747');}
function mount(c,x,y,chart,ice=false){poly(c,[[x-8,y+3],[x-2,y-6],[x+3,y+2],[x+6,y-3],[x+10,y+3]],chart?'#71929c':ice?'#929a92':'#8d725b',chart?'#5e7e89':'#766a56');poly(c,[[x-6,y],[x-2,y-6],[x+2,y],[x-1,y-1]],ice?'#eff0d5':chart?'#c4d4d0':'#e4d2a9');}
function fort(c,x,y,chart){rect(c,x-5,y-4,10,6,chart?'#829ca1':'#ad8660');for(const a of [-5,3])rect(c,x+a,y-6,2,2,chart?'#61828b':'#8f674b');rect(c,x-1,y-1,2,3,'#3f4d4b');}
function background(c,chart){
 const water=chart?'#637f91':'#b4bfa0',ink=chart?'#476777':'#8e8264',land=chart?chartColors:atlasColors;
 rect(c,0,0,384,216,chart?'#233b4e':'#43382e');rect(c,5,5,374,206,chart?'#bacac7':'#e2cda4');rect(c,9,31,366,144,water);
 if(chart){for(let x=17;x<375;x+=23)line(c,[[x,31],[x,175]],'#7993a0');for(let y=40;y<175;y+=19)line(c,[[9,y],[375,y]],'#7993a0');for(let i=0;i<5;i++)txt(c,String(10+i*10),16+i*84,32,'#355868',6,'left');}
 else{for(let i=0;i<57;i++){const x=16+(i*43)%350,y=38+(i*29)%130;line(c,[[x-3,y+1],[x,y],[x+1,y],[x+4,y+1]],'#95a485');}}
 for(const [i,p] of coast.entries()){
  const [cx,cy]=pt(SKY_CAMPAIGN_NODES[i]),shore=shoreline(p,i);poly(c,shore.map(([x,y])=>[cx+(x-cx)*1.075,cy+(y-cy)*1.075]),chart?'#b7c9c5':'#93a58a');
  poly(c,shore,land[i],ink);
  if(chart){const q=shore.map(([x,y])=>[cx+(x-cx)*.78,cy+(y-cy)*.78]);poly(c,q,null,'#8ca6a5');}
 }
 for(const q of small)poly(c,q,chart?'#a2bbaf':'#aaad7a',ink);
 for(const [x,y] of [[21,141],[61,139],[87,82],[119,94],[145,74]])forest(c,x,y,chart);
 for(const [x,y] of [[156,132],[199,146],[226,77],[253,80]])mount(c,x,y,chart,x>213);
 for(const [x,y] of [[315,94],[350,120],[329,83]]){line(c,[[x-3,y+2],[x,y-2],[x+3,y+2]],chart?'#507487':'#725f7a');rect(c,x,y,1,1,ink);}
 loc[0].forEach(([x,y])=>fort(c,x,y,chart));
 loc[1].forEach(([x,y])=>forest(c,x,y,chart));loc[2].forEach(([x,y])=>mount(c,x,y,chart));loc[3].forEach(([x,y])=>mount(c,x,y,chart,true));
 loc[4].forEach(([x,y])=>{poly(c,[[x,y-5],[x+4,y],[x,y+5],[x-4,y]],chart?'#547d8f':'#807688',ink);line(c,[[x-4,y],[x+4,y]],'#d8d7b9');});
 const cx=35,cy=49;ring(c,cx,cy,9,ink,null);poly(c,[[cx,cy-12],[cx+3,cy],[cx,cy+8],[cx-3,cy]],chart?'#374f63':'#846450');txt(c,'N',cx,cy-18,ink,6);
 for(const [x,y,dx,dy] of [[9,7,1,1],[375,7,-1,1],[9,209,1,-1],[375,209,-1,-1]]){line(c,[[x,y+dy*7],[x,y],[x+dx*11,y]],ink,1);rect(c,x+dx*3,y+dy*3,1,1,ink);}
 if(chart){txt(c,'AIR ROUTE / SECTOR 01',14,18,'#4b6574',7,'left');txt(c,'NW / 5 SORTIES',370,18,'#4b6574',7,'right');}
 else{txt(c,'ATLAS OF THE WILD SKIES',14,18,'#826c4b',7,'left');txt(c,'A RIDER’S JOURNEY',370,18,'#826c4b',7,'right');}
}
const cache=new Map();
function paintBackground(c,chart){
 const key=chart?'planes':'dragons';let img=cache.get(key);
 if(!img&&typeof document!=='undefined'){img=document.createElement('canvas');img.width=384;img.height=216;const p=img.getContext('2d');if(p){background(p,chart);cache.set(key,img);}else img=null;}
 if(img)c.drawImage(img,0,0);else background(c,chart);
}
export function drawSkyCampaignMap(c,{theme='dragons',stage=1,remaining=0,stageName='',completed=stage-1}={}){
 c.save();c.imageSmoothingEnabled=false;const chart=theme==='planes';paintBackground(c,chart);
 const ink=chart?'#263e4c':'#4d4533',bright=chart?'#f6e9aa':'#fff0b9',accent=chart?'#e6d28a':'#c18947',done=chart?'#4f8176':'#627b51';
 c.setLineDash([3,3]);line(c,pathPoints,chart?'#395b72':'#7b694c',2);c.setLineDash([]);
 if(completed>0)line(c,pathPoints.slice(0,completed*3+1),done,2);
 for(const [i,n] of SKY_CAMPAIGN_NODES.entries()){
  const active=i===stage-1,clear=i<completed;
  if(active){ring(c,n.x,n.y,9+Math.sin(remaining*5)*1.4,bright,null);ring(c,n.x,n.y,10,accent,null);}
  ring(c,n.x,n.y,6,ink,clear?done:active?accent:chart?'#758e9a':'#cbb78f');
  txt(c,clear?'✓':String(i+1),n.x,n.y-4,clear?bright:active?'#372b28':ink,8);
  const labelY=n.y+(i===0||i===2||i===4?10:-24),fill=chart?'#d3ded2':'#e8d5aa';
  rect(c,n.x-27,labelY-1,54,15,fill);txt(c,n.label,n.x,labelY,ink,7);txt(c,n.sub,n.x,labelY+7,ink,6);
 }
 rect(c,10,178,364,28,chart?'#304c5e':'#5e4b39');txt(c,(chart?'SORTIE ':'CHAPTER ')+stage+' / 5 — '+stageName,192,181,bright,10);
 txt(c,'A / ENTER / TAP TO FLY     '+Math.max(1,Math.ceil(remaining))+'s',192,197,chart?'#bacfd1':'#e2ca9a',7);c.restore();
}
export function skyCampaignMapHit(x,y,stage){const n=SKY_CAMPAIGN_NODES[stage-1];return !!n&&((Math.hypot(x-n.x,y-n.y)<=22)||(x>=10&&x<=374&&y>=178&&y<=206));}
