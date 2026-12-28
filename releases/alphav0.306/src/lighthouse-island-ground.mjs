// Rasterized surface colors stay on the actual lighthouse coast and shared path geometry.
const land=['#4b6d3b','#567b43','#63854a','#719550','#87a65c'];
const sand=['#bba17d','#c4ae87','#d2bd91','#dfca9e','#e5d2ac'];
const wet=['#857e67','#a59477','#b5a383'];
const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function lighthouseGroundSample(x,y,d,path=false){
 const broad=Math.sin(x*.047+y*.031)+.62*Math.sin(y*.079-x*.046)+.34*Math.sin((x+y)*.117);
 const grain=hash(x,y),coastWave=.009*Math.sin(x*.097+y*.055)+.005*Math.sin(y*.16-x*.11);
 const edge=d+coastWave;
 if(d>1.09)return null;
 if(edge>1.018)return {color:edge>1.06?'#61b4ac25':'#77c5b96b',type:'water',grain,broad};
 // Segmented seafoam at the swash line rather than a uniform bright ring.
 if(edge>.992){const broken=broad+.7*grain;return {color:broken>.5?'#d2ead6':broken>-.25?'#a3c9b3':'#99b8a1',type:'foam',grain,broad};}
 if(edge>.955)return {color:wet[clamp(Math.floor((grain+broad*.15)*3),0,2)],type:'wet',grain,broad};
 if(edge>.88)return {color:sand[clamp(Math.floor(2+broad*.85+grain*.7),0,4)],type:'sand',grain,broad};
 if(path)return {color:sand[clamp(Math.floor(1+broad*.5+grain),0,3)],type:'path',grain,broad};
 if(edge>.835&&broad<.1)return {color:grain>.5?'#a9a56c':'#8e965a',type:'transition',grain,broad};
 return {color:land[clamp(Math.floor(2+broad*.9+grain*.45),0,4)],type:'grass',grain,broad};
}
export function paintLighthouseGround(ctx,shoreRadius,stepX){
 const px=(col,x,y,w=3,h=3)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
 for(let y=-210;y<212;y+=3)for(let x=-246;x<190;x+=3){
   const d=shoreRadius(x,y),path=y>23&&y<171&&Math.abs(x-stepX(y))<13+hash(x,y)*5,s=lighthouseGroundSample(x,y,d,path);if(!s)continue;
   px(s.color,x,y);
   if(s.type==='grass'&&s.grain>.89&&s.broad>-.65&&d<.86){
     const h=2+Math.floor(hash(y,x)*3);px('#3e633a',x-1,y+1,4,1);px('#7d9d54',x,y-h,1,h+1);px('#a0b964',x+2,y-h+1,1,h);
     if(s.grain>.995&&s.broad>.6){px('#eee1b4',x,y-h-1,2,2);px('#a88953',x+1,y-h,1,1);}
   }else if((s.type==='sand'||s.type==='wet')&&s.grain>.92){
     px(s.type==='wet'?'#827d66':'#b49a72',x,y+1,2,1);if(s.grain>.975)px('#e5cc9d',x+1,y,2,1);
   }
 }
}
