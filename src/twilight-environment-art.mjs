import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const rect=(c,color,x,y,w=1,h=1)=>{
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
};
const line=(c,color,x,y,a,b,width)=>pixelLine(c,{x,y},{x:a,y:b},color,width);
const poly=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const fraction=n=>n-Math.floor(n);
const sample=(seed,index)=>fraction(Math.sin(seed*63.91+index*169.75)*21873.1546);

// The narrow edge joins the trunk; the wide edge shows the underside and gills.
const shelfRows=[
 '...sss...........',
 '..sshhhht........',
 '.ssthhhhttst.....',
 'ssdttttttthhhts..',
 'stttthhhttttttts.',
 'sdttttttttthhhhts',
 'sdbbbgggggleeeegs',
 '.sdbdbdbgbggggds.',
 '..ssdsddddddds...',
 '....ssssss.......',
];
const shelfPalette={s:'#251741',d:'#512c79',b:'#7440a0',g:'#9b54bf',t:'#b76ce1',h:'#d897f6',l:'#ecc2fc',e:'#deb0f7'};

function shelf(c,x,y,side,scale){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(side*scale,scale);
 poly(c,'#921ac94d',[[0,-5],[10,-8],[21,-3],[22,3],[17,7],[5,7],[0,3]]);
 for(const [row,marks] of shelfRows.entries())for(const [column,mark] of [...marks].entries()){
  if(mark!=='.')rect(c,shelfPalette[mark],column,row-4);
 }
 c.restore();
}

export function drawTwilightShelves(c,tree,stemAt){
 const seed=tree.x*.73+tree.y*.08;
 for(const index of [0,1,2]){
  const level=index===2?.43+sample(seed,5)*.12:.10+index*.13+sample(seed,index)*.065;
  const y=-Math.round(tree.height*level),stem=stemAt(y);
  // Door trees keep the surrounding bark and the first curve of the arch legible.
  const side=tree.portalDoor&&index<2 ? (tree.portalDoor.faceX>0?-1:1) : sample(seed,index+7)>.52?1:-1;
  const edge=side<0?stem.left:stem.right;
  const x=stem.x+side*(edge*.63-1),size=tree.rx/28;
  shelf(c,x,y,side,size);
  shelf(c,x+side*5,y+10,side,size*.65);
  if(index===0)shelf(c,x-side*8,y+18,side,size*.47);
 }
}

const leafPalettes=[
 ['#332353','#5b3d91','#9281ec','#c2b8ff'],
 ['#253055','#385ea9','#67b6df','#a1edf4'],
 ['#402456','#75419f','#b378de','#e4b1fa'],
];

export function drawTwilightGroundPlant(c,p){
 const {x,y,seed,size}=p,scale=Math.max(.72,Math.min(1.36,size/42));
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 poly(c,'#301f49b8',[[-22,2],[-16,-3],[-1,-6],[18,-4],[24,0],[16,6],[-9,8]]);
 for(const [blade,reach,lift] of [[0,-16,15],[1,11,18],[2,-15,23],[3,14,26],[4,1,30],[5,-7,17]]){
  const colors=leafPalettes[(seed+blade)%leafPalettes.length];
  const tip=reach+Math.round(sample(seed,blade)*5)-2,root=(blade%3-1)*2;
  const fold=Math.round(tip*.49),mid=-Math.round(lift*.56);
  poly(c,colors[0],[[root-2,1],[fold-4,mid],[tip-3,-lift+6],[tip,-lift-2],[tip+4,-lift+4],[fold+3,mid],[root+2,1]]);
  poly(c,colors[1],[[root,0],[fold-2,mid],[tip,-lift],[tip+2,-lift+5],[fold+1,mid]]);
  line(c,colors[2],tip,-lift+2,fold-1,mid,2);
  rect(c,colors[3],tip-1,-lift,2,2);
 }
 for(const [sx,sy] of [[-15,3],[-7,5],[10,4],[19,1]])rect(c,'#a16bdd',sx,sy,2,1);
 c.restore();
}

export function drawTwilightPlantWisps(c,p,time,tier){
 if(tier>=3)return;
 c.save();const opacity=c.globalAlpha*(1-tier*.28);
 for(const index of [0,1,2]){
  const phase=fraction(time*.2+sample(p.seed,index)),life=Math.sin(phase*Math.PI);
  const x=p.x+(sample(p.seed,index+4)-.5)*27+Math.sin(phase*5+index*3)*5;
  const y=p.y-12-phase*44;
  c.globalAlpha=life*opacity;
  rect(c,index===1?'#6495e5':'#9d70d8',x-2,y-1,5,3);
  rect(c,index===1?'#a8eaff':'#e9b7ff',x,y-1,2,3);
 }
 c.restore();
}

const spiral=Array.from({length:172},(_,i)=>{
 const phase=i/171,angle=phase*Math.PI*5.4-1.2,r=6+phase*108;
 return {x:Math.round(Math.cos(angle)*r),y:Math.round(Math.sin(angle)*r*.49)};
});

export function drawTwilightClearingSpiral(c,hub,time){
 c.save();c.translate(hub.x,hub.y);
 // Short dark cracks outline the old carved spiral. The pulse reveals its broken core.
 for(let i=1;i<spiral.length;i++)pixelLine(c,spiral[i-1],spiral[i],'#492162',5);
 for(let i=1;i<spiral.length;i++){
  const pulse=Math.sin(i*.098-time*2.1);
  pixelLine(c,spiral[i-1],spiral[i],pulse>.68?'#e8b1f9':pulse>-.24?'#b962e4':'#864cb8',2);
 }
 for(const index of [73,88,105,123,139,158,169]){
  const {x,y}=spiral[index],dx=Math.round(x*.11),dy=Math.round(y*.14);
  line(c,'#613887',x+dx-3,y+dy+3,x+dx+3,y+dy-3,3);
  rect(c,'#c37ae3',x+dx-1,y+dy,3,2);rect(c,'#d5a0e8',x+dx+2,y+dy-2,2,2);
 }
 c.restore();
}
