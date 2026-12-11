const coal='#51312f',smoke='#796563';
const palette={r:'#983e33',o:'#d65a37',a:'#f28b49',g:'#ffb66c',h:'#ffe5a1'};
const tongues=[
  ['...r...','..ro...','..r....','..ro.r.','.roo.o.','.roaoa.','roaago.','roagghr','roaggor','.roror.','...r...'],
  ['..r....','..or...','...or..','..rorr.','..ro.o.','.rroao.','.roaag.','roaghgo','roaggor','.roorr.','.....r.'],
  ['....r..','....or.','...or..','.r.ro..','.o.ro..','.aoaor.','roaagor','roghgor','.roagg.','..roor.','..r.r..'],
];

function pixel(c,x,y,w,h,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}

function tongue(c,x,y,scale,frame,mirror){
  const rows=tongues[frame%tongues.length];
  for(const [j,row] of rows.entries()){
    for(let i=0;i<row.length;i++){
      const color=palette[row[i]];
      if(color)pixel(c,x+(mirror?3-i:i-3)*scale,y+(j-rows.length+1)*scale,scale,scale,color);
    }
  }
}

export function drawTreeFire(c,prop,base,time){
  const life=Math.max(prop.torchBurn||0,prop.cryptBurn||0);
  if(!life||prop.depleted||prop.falling||prop.fallen)return;
  const s=Math.min(1.55,Math.max(.8,(prop.size||75)/74));
  const x=base.x,y=base.y-2,seed=Math.abs(Math.floor(prop.x*.73+prop.y*.31));
  const phase=Math.floor(time*11)+seed,alpha=c.globalAlpha;
  c.save();
  c.globalAlpha=alpha*Math.min(1,life*3.5);
  pixel(c,x-5*s,y-1,8*s,2,coal);
  pixel(c,x-7*s,y+1,5*s,1,'#633c30');
  pixel(c,x+3*s,y+1,4*s,1,'#74462f');
  pixel(c,x-4*s,y,2,1,palette.o);
  pixel(c,x+3*s,y-1,2,1,palette.a);
  tongue(c,x+1*s,y-5*s,s*1.08,phase+1,false);
  tongue(c,x-4*s,y-1,s*.96,phase,true);
  tongue(c,x+5*s,y+1,s*.83,phase+2,false);

  for(let i=0;i<5;i++){
    const travel=(time*(18+i*2)+seed%13+i*7)%29;
    const drift=Math.sin(seed+i*1.93+travel*.13)*(2+travel*.16)+travel*.18;
    c.globalAlpha=alpha*Math.min(1,life*3.5)*(1-travel/32);
    pixel(c,x+drift*s,y-(8+travel)*s,i%3?1:2,i%2?2:1,i%2?palette.a:palette.g);
  }
  for(let i=0;i<3;i++){
    const travel=(time*15+seed%19+i*11)%34,drift=travel*.28+Math.sin(i+travel*.19)*2;
    c.globalAlpha=alpha*.43*Math.min(1,life*3.5,travel*.23)*(1-travel/34);
    const px=x+drift*s,py=y-(13+travel)*s;
    pixel(c,px-2,py,4+i,2,coal);
    pixel(c,px-1,py-1,3+i,2,smoke);
  }
  c.restore();
}
