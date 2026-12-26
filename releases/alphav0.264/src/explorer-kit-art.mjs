import {robeTrianglePainter} from './rendering/characters/robe-coverage.mjs';

// Ink, sleeve and panel colors stay in the Explorer's half-unit pixel grid.
// Each row is jacket, breeches, boots, secondary fabric, trim, bright edge, shadow, tabard device.
const sets=[null,
 ['82929b','484957','413943','465573','c3cbd0','f4e1aa','303342','ggggggg/gvvivvg/gvvivvg/.gvivg./.gvivg./..gig../...g...'],
 ['d69946','544155','573736','a23f2c','ffcc61','fff4af','663426','...h.../.g.g.g./..hhh../ghhihhg/..hhh../.g.g.g./...g...'],
 ['426650','534236','3b2c28','28443d','b87843','f0c576','222d2b','....hhg/...hggg/..hggg./.hggg../.ggg.../gg...../g......'],
 ['b67b43','71604a','49372d','785133','c7a16e','e8c68a','3b2d2a','...g.../..gvg../.gwhvg./gvhhhvg/.gvhwg./..gvg../...g...'],
 ['ac4236','543335','452633','691f33','f29231','ffe389','441f29','...g.../...hg../.g.hh../.hghhg./ghhhhig/.ghhig./..ggg..'],
 ['3c7583','494052','4b3127','e8d1a3','b36646','ffda83','263345','gg...gg/ghg.ghg/.ggggg./..ggg../...g.../...g.../..ggg..'],
 ['634775','383044','302939','39294c','af8ad0','82ebd6','251c34','...g.../..ghg../.ghvhg./ggvhvgg/.ghvhg./..ghg../...g...'],
 ['8e6448','54443f','433330','453936','d3b989','ffebbd','33272b','.ghhhg./ghhhhhg/giihiig/.ggigg./..hhh../..gig../.......'],
 ['526794','393751','302d49','303459','98c6dd','ecfbf8','1c294b','..ghhg./.ghg.../ghg..../ghg..h./ghg..../.ghg.../..ghhg.'],
 ['bb3c3d','7d2731','36282b','722938','dfcda8','fff1d4','58202a','...h.../.g.h.g./..ghg../hhhhhhh/..ghg../.g.h.g./...h...'],
 ['497674','37404b','322f35','253b45','bf9150','f6cd81','1b3239','..g.g../..h.h../.ghhhg./ghhihhg/.ghhhg./..h.h../..g.g..'],
 ['844354','3f3549','332936','482841','e48b57','ffe38f','321e32','h.....h/.g...g./..g.g../...h.../..gig../.gh.hg./.g...g.'],
 ['825337','48543f','433329','533929','c29258','f0d598','332921','g.....g/gg...gg/.gg.gg./..ghg../...g.../..ggg../...h...'],
 ['353541','686672','2d2530','252431','ac4144','f4ce70','1d1e29',''],
 ['39416c','383956','332d44','242542','919adc','ffe5a6','1e1b36','...h.../.g.h.g./..ghg../hhhhhhh/..ghg../.g.h.g./...h...'],
 ['337467','303e48','392f32','1e4848','d9a65a','fff0ab','193536','..hhh../.hg.gh./.hg.gh./..hhh../...g.../...gg../...g...'],
 ['833544','4e2c39','3a2629','52243a','e88141','ffdd7d','341d2c','...h.../..hh.../.ghh.g./.ghhhg./ghhhhg./.ghhg../..gg...']
];
export function lookFor(index){
 const [shirt,pants,shoes]=sets[index];
 return {shirt:'#'+shirt,pants:'#'+pants,shoes:'#'+shoes};
}
// A second pass shades existing highlights on the far leg. Ignore the
// CSS prefix or the first channel becomes NaN and Canvas keeps the last ink.
const tint=(hex,s)=>'#'+hex.replace(/^#/,'').match(/../g).map(x=>Math.min(255,Math.round(parseInt(x,16)*s)).toString(16).padStart(2,'0')).join('');
const cache=new Map();
export function clothTile(c,name,rows,palette,width,flip){
 const index=(name.startsWith('boot')?c.__boots:/^(trouser|thigh|calf)/.test(name)?c.__pants:name==='cuff'&&c.__gloves?c.__gloves:name==='shoulderCap'&&c.__shoulders?c.__shoulders:c.__kit)??c.__kit;
 const n=styles.get(index)??index;
 if(!n||name==='palm')return [rows,palette,width];
 const k=index+'|'+flip+'|'+name+'|'+c.__unlined+'|'+JSON.stringify(palette);
 let art=cache.get(k);
 const plate=[1,2,9,11].includes(n),robe=n>=14||[5,7,8,10,12].includes(n);
 const arm=['sleeve','shoulderCap'].includes(name);
 if(!art){
 const [base,pants,boot,alt,trim,glow,ink,device]=sets[index];
 const grid=rows.map(r=>[...r]),w=grid[0].length,h=grid.length;
 const ramp={...palette,v:'#'+alt,g:'#'+trim,h:'#'+glow,i:'#'+ink,w:tint(alt,1.28),j:tint(base,.66),m:tint(base,.51)};
 const put=(x,y,ch)=>{if(grid[y]?.[x]&&grid[y][x]!=='.'&&grid[y][x]!=='k')grid[y][x]=ch};
 const band=(y,ch)=>{for(let x=0;x<w;x++)put(x,y,ch)};
 if(/^(field|jacket|fitted)/.test(name)){
   const rear=/Back/.test(name),profile=/Side|Profile/.test(name),turn=/Turn/.test(name);
   // Cylindrical panels. Wrap the buckle, seams and back yoke together.
   const center=(w-1)/2+(turn?(rear?3.1:-3.1):0);
   const scale=turn?.72:1,mark=device.split('/');
   const belt=h-5;
   for(let y=1;y<h;y++)for(let x=0;x<w;x++){
     if('.knm'.includes(grid[y][x]))continue;
     const u=Math.round((x-center)/scale),a=Math.abs(u),v=Math.round((y-1)*14/(belt-2));
     let ch=null;
     if(y>=belt-1&&y<=belt+1){
       ch=y===belt?'t':'i';
       if(!rear&&!profile&&a<=2)ch=y===belt&&a<2?'d':a===2&&y===belt?'h':'g';
       if((profile&&Math.abs(x-6)<3)||(!profile&&a===5))ch=y===belt?'g':'d';
       if([5,7,12].includes(n)&&a>2)ch=y===belt?'g':'v';
     }else if(y>belt+1){
       ch=plate?(a<3?'v':'s'):robe?(a===2?'g':'v'):'s';
     }else if(profile||a>6){
       const edge=profile?x:Math.abs(u)-6;
       ch=edge%5===1?'j':edge%5===2?'s':null;
       if(v<4)ch=plate?'l':'v';
       if(v===4)ch=plate?'i':'s';
       if(v>8&&v<14&&[3,4,8,13].includes(n)&&edge>=3&&edge<=8)
         ch=v===9?'g':v===10||edge===3||edge===8?'i':'t';
     }else if(rear){
       if(v<3+Math.floor((6-a)/2))ch=v<2?'s':'v';
       if(v===3+Math.floor((6-a)/2))ch=plate||robe?'g':'j';
       if(plate&&v>6)ch=a===0?'s':v===10||v===13?'j':u<0?'l':'b';
       if(robe&&v>=6)ch=a<4?'v':a===4?'g':null;
       if(n===3||n===13||n===8){
         const l=u*(flip?-1:1)+(n===13?1:-1)*(v-7)*.72;
         if(Math.abs(l)<1.45)ch=Math.abs(l)<.81?'t':'i';
       }
       if([4,6,11].includes(n)&&a<=4&&v>4&&v<14)
         ch=a===4||v===13?'i':v===5?'g':v===8?'d':v===9&&a===0?'h':v<8?'t':'v';
       if(robe&&v>=6){
         // The back of the hood tapers between the blades.
         const hood=5-Math.floor((v-6)*.82);
         if(a<=hood)ch=a===hood?(n===10?'g':'j'):u<0?'b':'s';
         if(n!==10&&v===12&&a===0)ch='g';
       }
     }else{
       if(plate){
         ch=a<=3?'v':a===4?'j':u<0?'l':'b';
         if(v===2||v===3)ch=v===2?'g':'i';
         if(v>=11&&a>=4)ch=v%2?'s':'l';
       }else if(robe){
         if(a<=3)ch='v';
         if(a===4)ch='g';
         if(v<4&&a+v<=6)ch=a+v===6?'h':'s';
       }else if(n===6){
         ch=a<Math.max(1,5-v*.52)?'v':a===0?'i':null;
         if(a===1&&v>7&&v%3===0)ch='h';
       }else if(n===4){
         if(a===0)ch='j';
         if(a>=2&&a<=5&&v>=7&&v<=12)ch=v===7?'g':v===8||v===12?'j':v===9&&a===3?'h':'s';
         if(v>=2&&v<=5&&a===6-v)ch=u<0?'g':'v';
       }else {
         const line=u*(flip?-1:1)+(n===3?1:-1)*(v-7)*.83;
         if(Math.abs(line)<1.64)ch=Math.abs(line)<.95?'t':'i';
         if(n===13&&Math.abs(line)<1.2)ch='t';
         if(a<=1&&v>=6&&v<=8)ch=v===7&&a===0?'d':'g';
       }
       if(v<3&&a<=4-v)ch=a===4-v?'g':'i';
       if(n!==14&&(plate||robe)&&a<=3&&v>=5&&v<=11&&mark[v-5][u+3]!=='.')ch=mark[v-5][u+3];
       if(n===10&&(a<=1||v<3))ch=u<0?'g':'h';
       if(n===10&&a===0&&(v===6||v===10))ch='i';
     }
     if(n>=14){
       if(n===14){
         ramp.f='#e5e2d3';ramp.r='#8e303c';ramp.z='#8a8390';
         ch=u<0?'b':'s';
         if(!profile&&!rear){
           if(a<=2)ch=v<6?'f':'z';
           if(v<3&&a<=4)ch='f';
           if(v>=3&&v<=6&&a===6-v)ch='l';
           if(a===3)ch='i';
           if((u===0||u===-1)&&v>=2&&v<=10)ch=v===(u===0?4:5)||v===(u===0?8:9)?'h':'r';
           if(v<7&&a===5-Math.floor(v/3))ch='l';
           if(u>=3&&u<=5&&v>=6&&v<=8)ch=v===6||u===4&&v===8?'h':'r';
         }else if(rear&&v<8&&a<7-v)ch=v+a===6?'l':'v';
         if(profile)ch=x<4?'l':'s';
       }else if(y>=belt-1)ch=y===belt?'g':a<=2?'v':'b';
     }
     if(ch)put(x,y,ch);
   }
 }else if(arm){
   if(plate||n===7||n===8){
     for(let y=1;y<6;y++)for(let x=0;x<w;x++)put(x,y,y===5?'i':y===4?'g':x<3?'l':x>w-4?'s':'b');
     put(3,2,'h');put(w-3,2,'g');band(6,'v');
   }else{
     band(2,n===10?'h':'l');band(h-3,'j');
     if([4,6,12].includes(n))band(h-2,'g');
     if(n===13||n===3)for(let y=3;y<h-2;y++)put(3,y,'v');
   }
 }else if(name==='cuff'){
   for(let y=3;y<h-1;y++)band(y,y===3?'i':y===4||y===h-2?(n===10?'h':'g'):plate?'b':n===10?'g':'v');
   put(3,5,plate?'l':'w');
   if(n===14){band(3,'s');band(4,'b');band(5,'b');band(6,'b');band(7,'v');band(8,'l')}
 }else if(name.startsWith('boot')){
   band(1,n===9||n===2||n===11?'g':'s');
   if(n!==14)put(3,2,'g');
 }else if(name==='thigh'||name==='calf'){
   if(name==='calf'){
     band(2,plate?'g':'v');band(3,plate?'l':'s');
     if(n===10)band(3,'h');
     if(plate)for(let j=4;j<h-2;j++)put(3,j,'l');
   }else if(robe){band(2,'v');band(3,'g')}
   else if(n===3||n===4||n===13){band(3,'d');put(3,3,'g')}
 }
 art=[grid.map(row=>row.join('')),ramp];
 cache.set(k,art);
 }
 return [...art,width*(arm&&plate?1.14:arm&&robe?1.06:1)];
}

// Surface marks run along the local bone axes, never across a knee fold.
function legArt(row,n){
 if(!row)return;
 const [coat,pants,boots,lining,trim,light,ink]=row;
 const plate=[1,2,9,11].includes(n),tails=[5,7,8,10,12].includes(n);
 return [1,.79].map(amount=>{
  const [body,shade,boot,leather,edge,accent,rim,deep,metal]=[coat,lining,boots,tint(boots,1.33),trim,light,ink,tint(boots,.68),tint(coat,1.21)].map(hex=>tint(hex,amount));
  return (u,v,high,low,r,rear,profile,thigh)=>{
   if(thigh){
     if(tails){
       const cut=(n===10?.64:.51)+Math.abs(u)*.085;
       if(high>cut)return high<cut+.09?edge:u<-.8?shade:body;
     }else if((n===3||n===4||n===13)&&high>.49&&high<.62)return u>.65&&!rear?edge:boot;
     else if(plate&&high>.78)return high>.86?shade:rim;
   }
   if(plate&&r<1.6&&!rear&&high<.21&&low<.22)return r>1.28?rim:u<-.28?metal:body;
   if(!thigh&&low>(plate?.23:n===6?.65:.46)){
     const top=plate?.23:n===6?.65:.46;
     if(low<top+.07)return deep;
     if(low<top+.16)return n===10?accent:plate?edge:leather;
     if(plate)return rear?boot:v<-.72?shade:v<.1?metal:v<.9?body:rim;
     if(!rear&&low>.72&&low<.8&&v>.2)return n===3||n===13?edge:leather;
     return v<-.82?deep:v<-.28&&!profile?leather:boot;
   }
  };
 });
}
const legs=sets.map(legArt),styles=new Map(),registered=new Map();
export function material(id,style,color,trim){
 if(registered.has(id))return registered.get(id);
 const base=color?.match(/^#([a-f0-9]{6})$/i)?.[1]||sets[style][0];
 const edge=trim?.match(/^#([a-f0-9]{6})$/i)?.[1]||sets[style][4];
 const shade=f=>tint(base,f).slice(1);
 const row=[base,base,base,shade(.66),edge,tint(edge,1.31).slice(1),shade(.39),sets[style][7]];
 const key=sets.push(row)-1;
 styles.set(key,style);legs[key]=legArt(row,style);registered.set(id,key);return key;
}
export function legDetails(n,near){return legs[n]?.[near?0:1]}

// The visible half of an elliptical skirt, laid out around the two thighs.
// Sample the curved bottom independently from the waist. Front seams part
// around the leading knee and the back carries the trailing weight.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
export function hasRobePanels(id){
 const style=styles.get(id)??id;
 return style>=14||style===5||style===7;
}
export function robePanels(c,p,d){
 const id=c.__kit;if(!hasRobePanels(id)||c.__separate&&c.__strand!==-1)return;
 const [body,,,fold,trim,,ink]=sets[id],school=(styles.get(id)??id)===14;
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const waist=mid(p.hipL,p.hipR),knee=mid(p.kneeL,p.kneeR);
 const rot=d*Math.PI/4,cs=Math.cos(rot),sn=Math.sin(rot);
 const move=c.__motion||{},run=move.action==='run',walk=move.action==='walk';
 const gait=run||walk,flow=run?1:walk?.45:move.action==='dash'?1.2:0;
 const a=gait?0:Math.atan2(waist.x-knee.x,knee.y-waist.y);
 const cos=Math.cos(a),sin=Math.sin(a);
 const local=q=>({x:(q.x-waist.x)*cos+(q.y-waist.y)*sin,y:(q.y-waist.y)*cos-(q.x-waist.x)*sin,depth:q.depth});
 const legs=[local(p.kneeL),local(p.kneeR)];

 const cycle=(move.phase||0)*Math.PI*2;
 const slack=Math.sin(cycle*2-.85)*flow;
 const height=run?8.7:walk?10.3:clamp(local(knee).y+1.5,5,11);
 const radius=5.9-.95*Math.abs(sn);
 const tones=[ink,fold,body,tint(body,1.21),trim,tint(body,.82),tint(fold,.83)].map(x=>x.startsWith('#')?x:'#'+x);
 // Cross sections run from the left silhouette to the right. Project the
 // round edge in the same shallow perspective as the Explorer camera.
 // The drape changes down the skirt, but each column is attached to
 // the same point between the knees for all 21 samples along its length.
 const count=32,back=Math.max(0,-cs);
 const columns=Array.from({length:count+1},(_,i)=>{
   const u=i*2/count-1;
   const depth=Math.sqrt(Math.max(0,1-u*u));
   const lateral=u*cs+depth*sn,forward=depth*cs-u*sn;
   const w=clamp(.5+lateral*1.65,0,1);
   const foot={x:mix(legs[0].x,legs[1].x,w),y:mix(legs[0].y,legs[1].y,w)};
   const support=clamp((Math.abs(foot.x)-2)*.19,0,1);
   const lead=Math.max(0,forward);
   const rear=Math.max(0,-forward);
   const lift=clamp(9.3-foot.y,0,5);
   const falloff=1-Math.abs(u);
   const crease=Math.cos(3.2*Math.PI*lateral);
   const reach=clamp((u<0?-Math.min(legs[0].x,legs[1].x):Math.max(legs[0].x,legs[1].x))-3,0,6);
   const wrap=u*reach*.92+(foot.x-u*3)*.17;
   // The front edge rides the leading shin. Only the trailing fabric
   // gets the full wind displacement, leaving room for the knee.
   // Seen from behind, let the trailing panel cover the high knee.
   // Keep the side edge near the hip as the free hem blows outward.
   const leading=Math.max(0,-sn*u);
   const clearance=u*leading*Math.min(2.7,reach*.43+lift*.29);
   const scoop=lead*Math.pow(1-Math.abs(lateral),2)*(school?3.1:2);
   const drop=depth*1.75+.82*rear-.63*u*u-scoop
     -lift*(.34+.3*support+.23*lead)-rear*flow*(1.9-back*1.25)+.4*crease+.45*slack+falloff*.2;
   return {u,lateral,forward,lead,wrap,clearance,crease,drop};
 });
 // The pleat direction does not change down a resting skirt.
 for(let i=0;i<count;i++){
   const q=columns[i],l=(q.lateral+columns[i+1].lateral)*.5;
   q.ridgeAngle=l*3.2*Math.PI;
   q.ridge=slack===0?Math.cos(q.ridgeAngle):0;
   q.seam=Math.abs(l);
   q.front=cs>-.5&&q.forward>.52;
 }
 const projectRow=(row,t)=>{
   const tip=t*t;
   for(let i=0;i<=count;i++){
     const {u,lead,wrap,clearance,crease,drop}=columns[i];
     const wind=sn*flow*(3.6+slack)*tip*(1-.94*lead)*(1-.42*back);
     row[i].x=u*(radius+(1.34+.85*back)*t)+wrap*t+clearance*t+wind+sn*.45*t+u*crease*.24*tip;
     row[i].y=-2+(height+2)*t+tip*drop;
   }
 };
 c.save();c.translate(waist.x,waist.y);c.rotate(a);
 const grid=c.__pixelGrid?.();
 // Fill in half-unit pixels with no antialiased triangle boundaries.
 const triangle=robeTrianglePainter(c,tones,grid);
 let last=columns.map(()=>({x:0,y:0})),next=columns.map(()=>({x:0,y:0}));
 projectRow(last,0);
 for(let j=1;j<=20;j++){
   const t=j/20;
   projectRow(next,t);
   const gap=((school?.19:.105)+.10*flow*Math.min(1,Math.abs(legs[0].y-legs[1].y)/4))*Math.pow(t,1.8);
   for(let i=0;i<count;i++){
     const {front,seam,ridgeAngle,ridge:rest}=columns[i];
     if(front&&seam<gap&&t>.34)continue;
     const ridge=slack===0?rest:Math.cos(ridgeAngle+.3*slack*t);
     const border=i===0||i===count-1||j===20;
     let color=ridge<-.59?1:ridge>.79?3:2;
     if(i>count-4||i<2)color=5;
     if(front&&seam<gap+.09)color=school?1:4;
     if(j===19)color=school?5:4;
     if(border)color=c.__unlined?5:0;
     triangle(last[i],last[i+1],next[i+1],color);
     triangle(last[i],next[i+1],next[i],color);
   }
   const swap=last;last=next;next=swap;
 }
 grid?.finish();
 c.restore();
}

// Local axes follow the shoulder line and the direction of the chest.
// A strand is a sequence of equal-length links with increasing phase lag.
export const scarves={
 ruby:['Crimson & gold','#942e3d','#eeb953','#571e32','#ca5050'],
 forest:['Green & silver','#28634d','#c8d6c9','#14392f','#448367'],
 lake:['Blue & bronze','#324e89','#d4a26a','#192c56','#5075af'],
 honey:['Gold & black','#e0a73d','#373237','#74411d','#ffcf62'],
 snow:['Winter cream','#dfd1b0','#ac5451','#826451','#fff1ce']
};
export function scarfLayer(c,p,d){
 const m=c.__motion||{},colors=Array.isArray(m.scarf)?m.scarf:scarves[m.scarf];
 if(!colors)return;
 const [,base,trim,dark,bright]=colors;
 const root={x:(p.shoulderL.x+p.shoulderR.x)/2,y:(p.shoulderL.y+p.shoulderR.y)/2};
 const angle=Math.atan2(root.x-p.pelvis.x,p.pelvis.y-root.y);
 const s=Math.sin(d*Math.PI/4),f=Math.cos(d*Math.PI/4);
 const run=m.action==='run',walk=m.action==='walk',dash=m.action==='dash';
 const t=m.phase*2*Math.PI,wind=m.wind??(run?1:walk?.35:dash?.92:0);
 const wave=run||walk?2*t:t;
 const rim=c.__unlined?dark:'#30222b';
 c.save();c.translate(root.x,root.y+.45);c.rotate(angle);
 const dot=(x,y,w,h,color)=>{
   c.fillStyle=color;c.fillRect(Math.round(x*2)*.5,Math.round(y*2)*.5,w,h);
 };
 const radius=4.85-.95*Math.abs(s);
 const knot=1.72*f+1.75*s;
 // Keep both tails in the space between the sleeves. Project forearms
 // into the same chest frame as the cloth before finding the inside edge.
 const arms=[];
 if(!c.__separate)for(const side of ['L','R']){
   const local=a=>{
     const x=a.x-root.x,y=a.y-root.y-.45;
     return [x*Math.cos(angle)+y*Math.sin(angle),y*Math.cos(angle)-x*Math.sin(angle)];
   };
   const shoulder=local(p['shoulder'+side]),elbow=local(p['elbow'+side]),hand=local(p['hand'+side]);
   arms.push([shoulder,elbow],[elbow,hand]);
 }
 // Ends drape over the shoulder instead of emerging from the chin.
 for(let strand=0;strand<2;strand++){
   if(c.__separate&&strand!==c.__strand)continue;
   const steps=strand?19:26,lag=strand?.67:0;
   let x=knot+(strand?-.45:.45)*f,y=.3;
   const path=[];
   for(let j=0;j<steps;j++){
     const u=j/(steps-1);
     const inertia=m.tails?.[strand];
     const drift=inertia?clamp(inertia.z*.24,0,1.1):wind;
     const drive=clamp(drift+(m.follow||0)*u,-.2,1.26);
     const curl=Math.sin(wave-4.6*u+lag)*(.05+drive*.34)+Math.sin(wave*2-6*u+lag)*drive*.12;
     const lift=drive*(strand?1.12:1.42)+.33*drive*Math.sin(3.1*u+lag)+curl*u;
     const outward=(strand?-.25:.28)+.1*Math.sin(t-3*u+lag)+drive*.24*Math.cos(wave-3.8*u+lag);
     // Behind the wearer, the tails clear the sleeves and ride
     // down the outside of the cape. Project the lifted length onto
     // that surface so an end-on strand still shows its woven tip.
     const rear=Math.max(0,-f);
     const side=f*outward+s*Math.sin(lift);
     x+=.5*side;y+=.5*(Math.cos(lift)*.96-.16*f*Math.sin(lift));
     if(rear>.5){
       const flutter=Math.sin(wave-3*u+lag);
       y+=.5*rear*drive*(.63+(strand?.15:-.06)+.12*flutter);
       x+=.5*rear*drive*((strand?.16:-.14)+.7*outward);
     }else if(f>.5){
       const limit=3.32+Math.abs(s)*1.4;
       let left=-limit,right=limit;
       for(const [a,b] of arms){
         const v=clamp((y-a[1])/(b[1]-a[1]||.001),0,1);
         const ax=mix(a[0],b[0],v),dy=Math.abs(y-mix(a[1],b[1],v));
         const clearance=3.7*Math.max(0,1-dy*.32);
         if(ax>1.8)right=Math.min(right,Math.max(.35,ax-clearance));
         if(ax< -1.8)left=Math.max(left,Math.min(-.35,ax+clearance));
       }
       x=mix(x,clamp(x,left,right),Math.abs(f)**3*.7);
     }
     path.push([x,y]);
   }
   const width=strand?1.75:2.1;
   for(let pass=0;pass<2;pass++)path.forEach(([x,y],j)=>{
     const stripe=(steps-j===4||steps-j===5||steps-j===9);
     const size=pass?width-.5:width+.5;
     dot(x-size/2,y-size/2,size,size,pass?(stripe?trim:strand?base:j%14<5?base:bright):rim);
   });
 }
 if(c.__separate&&c.__strand!=null){c.restore();return}
 // Ring follows the curved neckline. Keep the bottom edge visible below
 // the jaw and carry the two woven stripes around the rear.
 for(let j=-Math.round(2*radius);j<=Math.round(2*radius);j++){
   const x=j*.5,u=x/radius,z=Math.sqrt(Math.max(0,1-u*u));
   const drop=.35+z*(1.05+.38*f)+.12*x*f;
   const longitude=Math.atan2(u,z)+d*Math.PI/4;
   const stripe=Math.abs(Math.cos(3*longitude+.64))<.28;
   dot(x,drop-2.9,.5,4.1,rim);
   dot(x,drop-2.5,.5,3.15,stripe?trim:Math.abs(u)>.8?dark:base);
   if(!stripe)dot(x,drop-1.95,.5,.7,bright);
 }
 dot(knot-1.35,-.25,2.7,2.6,dark);
 dot(knot-1,.15,2,1.4,base);
 dot(knot-.9,.3,.65,1.3,trim);
 c.restore();
}
