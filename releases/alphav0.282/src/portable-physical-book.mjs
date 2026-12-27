// Pixel Book physical reader port. Original material geometry and texture mapping
// were extracted from Felix's local Pixel Book script.js (see physical/PROVENANCE.md).
// A single in-memory read-only edition; no shelf, persistence, editor or audio.
import {PaperSurfaceRenderer,CanvasPaperSurfaceRenderer} from './journal-paper.mjs';
const assetsBase=new URL('../assets/portable-library/',import.meta.url);
const W=1000,H=680,SEGMENTS=30,PAGE_W=400,PAGE_H=350,CX=500,TOP=168,BOTTOM=560,BOARD_SEAM=464,SPINE_END=560;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t);},sine=t=>(1-Math.cos(Math.PI*clamp(t)))/2;
let materialsPromise,printFontPromise;
function loadPrintFont(){return printFontPromise??=(async()=>{const face=new FontFace("PixelBookAlagard", "url("+new URL("physical/alagard.ttf",assetsBase)+")");document.fonts.add(face);await face.load();})();}const globalBookBodySizes=new Map();
function loadMaterials(){
 if(materialsPromise)return materialsPromise;
 const refs={board:'physical/inside-board-v3.png',binding:'physical/open-spine-v3.png',stack:'physical/page-stack-v2.png',a:'page-a-v2.png',b:'page-b-v2.png',c:'physical/page-c-v2.png',front:'physical/outside-board-v3.png',closedSpine:'physical/closed-spine-v3.png'};
 materialsPromise=Promise.all(Object.entries(refs).map(async([name,path])=>{const img=new Image();img.src=new URL(path,assetsBase);await img.decode();return[name,img];})).then(entries=>Object.fromEntries(entries)).catch(error=>{materialsPromise=null;throw error});
 return materialsPromise;
}
export function createPhysicalBook({canvas,onPageChange,onDraw,onState,onError}={}){
 if(!canvas)throw Error('Physical book requires a canvas');
 const ctx=canvas.getContext('2d'),assets={},baseAssets={},textures=new Map(),shadedTextures=new Map();
 let record=null,bookContent={palette:{outside:'#9b382d',inside:'#b59b62',metal:'gold'}},pageCount=2,spread=0,motion=null,raf=0,drag=null,loaded=false,active=true,closedEdge=null,coverMotion=null,closedFlipMotion=null,queuedTurns=[],tocHitAreas=[],request=0;
 const spreadCount=()=>pageCount/2+1,turnDestination=()=>motion?.toSpread??spread+(motion?.direction||0),turningDistance=()=>motion?turnDestination()-spread:0;
 const physicalPageCount=()=>record?.sourcePageCount||record?.pages?.length||pageCount;
 const ClosedBooks3D={thickness:pages=>12+Math.min(200,Math.max(0,Number(pages)||28)*.12)};
 const bookWidthScale=()=>clamp((record?.format?.widthPt||612)/(record?.format?.heightPt||792),.55,1.2)/(400/392);
 const bookPage=n=>record?.pages?.[n]||{};
 const readingPageCount=()=>record?.pages.length||0;
 const pageRole=n=>bookPage(n).role||'body';
 const automaticFolio=n=>n+1;
 const coverContent=edge=>edge==='front'?{title:record?.title||'',font:'serif',placement:'center'}:{};
 const images=new Map();let lastRender={triangles:0,backend:'idle',turns:0};
 let bookmarkPage=0,coverReturnPage=null,focusMode=false,focusShift=null,edgeBookmark=null,ribbonHit=null;
 const userPage=()=>Math.min(Math.max(0,spread*2-1),Math.max(0,readingPageCount()-1));
 function assetImage(src){
   let entry=images.get(src);
   if(!entry){const image=new Image();entry={image,ready:false};images.set(src,entry);image.onload=()=>{entry.ready=true;if(loaded&&active){textures.clear();shadedTextures.clear();draw()}};image.onerror=()=>onError?.('Illustration unavailable');image.src=new URL(src,assetsBase);}
   return entry.ready?entry.image:null;
 }
 function wrap(p,text,size,width){p.font=size+'px Georgia,serif';const lines=[];let row='';for(const word of String(text||'').split(/\s+/).filter(Boolean)){const next=row?row+' '+word:word;if(row&&p.measureText(next).width>width){lines.push(row);row=word;}else row=next;}if(row)lines.push(row);return lines;}
 function text(p,text,x,y,size,color='#39291e',align='left',width=330){p.save();p.font=size+'px Georgia,serif';p.fillStyle=color;p.textAlign=align;p.textBaseline='top';p.fillText(text,x,y,width);p.restore();}
 function ornament(p,y){p.save();p.fillStyle='#967047';p.fillRect(133,y,48,1);p.fillRect(219,y,48,1);for(const[x,dy,w,h]of [[196,-4,8,8],[193,-1,14,2],[184,-1,3,3],[213,-1,3,3]])p.fillRect(x,y+dy,w,h);p.restore();}

 // Pixel Book's original adaptive word layout and fixed per-edition body size.
 const bookFontFamily=()=> 'Georgia,serif';
 const measuredWordWidths=new Map();
function layoutNovelText(text,p,preserveLines=false,height=282,fixedSize=null,composition=null){
  adaptPageTextContext(p);
  const starts=composition?.paragraphStarts,words=String(text).trim().split(/\s+/).filter(Boolean);
  const paragraphs=starts?.length?[0,...starts.filter(n=>n>0&&n<words.length),words.length].slice(0,-1).map((from,i,all)=>words.slice(from,i+1<all.length?all[i+1]:words.length)):
    (preserveLines?String(text).trim().split(/\n/):String(text).trim().split(/\n\s*\n/)).map(line=>line.trim().split(/\s+/).filter(Boolean));
  const bodyWidth=composition?.width||320;
  function fit(size){
    p.font=size+'px '+bookFontFamily();p.fontKerning='none';const lines=[],indents=[];
    const metricKey=p.font+':'+bookWidthScale();let widths=measuredWordWidths.get(metricKey);if(!widths){widths=new Map();if(measuredWordWidths.size>=64)measuredWordWidths.delete(measuredWordWidths.keys().next().value);measuredWordWidths.set(metricKey,widths);}
    const width=word=>{if(!widths.has(word))widths.set(word,p.measureText(word).width);return widths.get(word);},space=width(' ');
    for(const [index,words] of paragraphs.entries()){
      let line='',indent=!preserveLines&&index?size*1.15/bookWidthScale():0,lineWidth=indent;
      const push=()=>{lines.push(line);indents.push(indent);line='';indent=0;lineWidth=0;};
      const wrappedWords=words.flatMap(word=>{
        if(width(word)<=bodyWidth)return [word];
        const parts=[];let part='';for(const char of word){if(part&&width(part+char+'‐')>bodyWidth){parts.push(part+'‐');part='';}part+=char;}if(part)parts.push(part);return parts;
      });
      for(const word of wrappedWords){const wordWidth=width(word),next=lineWidth+(line?space:0)+wordWidth;if(line&&next>bodyWidth){push();line=word;lineWidth=wordWidth;}else{line=line?line+' '+word:word;lineWidth=next;}}
      if(line||preserveLines)push();
    }
    const metrics=p.measureText('Agjy'),lineHeight=Math.max(size*(preserveLines?1.24:1.38),metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent+(preserveLines?.5:.8));
    return{size,lineHeight,lines,indents};
  }
  if(fixedSize!==null)return fit(fixedSize);
  let low=8,high=64,best=fit(2);
  while(low<=high){const middle=Math.floor((low+high)/2),layout=fit(middle/4);if(layout.lines.length*layout.lineHeight<=height){best=layout;low=middle+1;}else high=middle-1;}
  return best;
}
 function contentBody(page){
   let body=String(page.body??page.text??'').trim(),removed=0,chapter=page.chapterOpening||'';
   if(chapter&&body.slice(0,chapter.length).toLowerCase()===chapter.toLowerCase()&&(!body.slice(chapter.length)||/^\s/.test(body.slice(chapter.length,chapter.length+1)))){body=body.slice(chapter.length).trimStart();removed=chapter.trim().split(/\s+/).length;}
   return {body,paragraphStarts:page.paragraphStarts?.map(i=>i-removed).filter(i=>i>0)};
 }
 function bodyTop(p,page,body){
   let y=22;
   if(page.chapterOpening)y+=wrap(p,page.chapterOpening,21,310).length*23+17;
   for(const figure of page.sourceFigures||[]){const maxHeight=body?Math.min(180,Math.max(72,(304-y)*.54)):Math.max(40,314-y),aspect=(figure.width||300)/(figure.height||480);y+=Math.min(maxHeight,306/aspect)+7;}
   return y;
 }
 function bookBodyFontSize(p){
   const key=record.id+':'+bookWidthScale();
   if(globalBookBodySizes.has(key))return globalBookBodySizes.get(key);
   const regions=record.pages.filter(page=>!page.titlePage&&!page.tocRows).map(page=>{const {body,paragraphStarts}=contentBody(page);return {page,body,paragraphStarts,height:316-bodyTop(p,page,body)};}).filter(x=>x.body&&x.height>15);
   regions.sort((a,b)=>(b.body.length+(b.page.preserveLines?b.body.split('\n').length*90:0))/b.height-(a.body.length+(a.page.preserveLines?a.body.split('\n').length*90:0))/a.height);
   let low=8,high=48,best=2;
   while(low<=high){const middle=Math.floor((low+high)/2),size=middle/4;const fits=regions.every(r=>{const l=layoutNovelText(r.body,p,!!r.page.preserveLines,r.height,size,{paragraphStarts:r.paragraphStarts,width:328});return l.lines.length*l.lineHeight<=r.height;});if(fits){best=size;low=middle+1;}else high=middle-1;}
   const readableBase=Math.max(7.25,best);globalBookBodySizes.set(key,readableBase);if(globalBookBodySizes.size>12)globalBookBodySizes.delete(globalBookBodySizes.keys().next().value);return readableBase;
 }
 function pageBody(p,page,n,y,space){
   const {body,paragraphStarts}=contentBody(page);if(!body)return;
   const region={paragraphStarts,width:328},height=Math.max(12,space-y);
   let layout=layoutNovelText(body,p,!!page.preserveLines,height,bookBodyFontSize(p),region);
   if(layout.lines.length*layout.lineHeight>height)layout=layoutNovelText(body,p,!!page.preserveLines,height,null,region);
   let x=36;
   if(page.preserveLines&&['divine-comedy','inferno-dore'].includes(record.id)){p.font=layout.size+'px '+bookFontFamily();x=(400-Math.max(0,...layout.lines.map(line=>p.measureText(line).width)))/2;}
   p.font=layout.size+'px '+bookFontFamily();p.fillStyle='#33251a';p.textAlign='left';p.textBaseline='top';
   layout.lines.forEach((line,i)=>p.fillText(line,x+(layout.indents[i]||0),y+i*layout.lineHeight,328-(layout.indents[i]||0)));
 }
 function viewport(number){
   if(textures.has(number))return textures.get(number);
   const surface=spriteSurface(PAGE_W*3,PAGE_H*3);surface.pageViewport=true;
   const p=surface.getContext('2d');adaptPageTextContext(p);p.scale(3,3);p.imageSmoothingEnabled=false;p.drawImage(paperSurface(number),0,0);
   const page=bookPage(number),body=contentBody(page).body;
   if(number>=readingPageCount()){textures.set(number,surface);return surface;}
   if(page.print){
     for(const [i,slot] of (page.figureSlots||[]).entries()){const f=page.sourceFigures?.[i],img=f&&assetImage(f.src);if(img)p.drawImage(img,slot.x,slot.y,slot.w,slot.h);}
     for(const command of page.print){
       if(command[0]==='text'){const [,str,x,y,size,color,align,max]=command;p.font=size+'px "PixelBookAlagard",Georgia,serif';p.fillStyle=color;p.textAlign=align;p.textBaseline='top';if(max==null)p.fillText(str,x,y);else p.fillText(str,x,y,max);}
       else if(command[0]==='rect'){const [,x,y,w,h,color]=command;p.fillStyle=color;p.fillRect(x,y,w,h);}
     }
   }else if(page.titlePage){
     const title=wrap(p,page.titlePage.title,30,315),authors=String(page.titlePage.author||record.author).split(/\n/);
     let y=106-title.length*12;title.forEach((line,i)=>text(p,line,200,y+i*34,30,'#553720','center',320));y+=title.length*34+18;
     ornament(p,y);authors.forEach((line,i)=>text(p,line,200,y+30+i*19,14,'#76532f','center',320));
   }else if(page.tocRows){
     const title=page.tocTitle||'Contents';text(p,title,200,27,23,'#553720','center');ornament(p,61);
     const step=Math.min(19,254/Math.max(1,page.tocRows.length));
     page.tocRows.forEach((row,i)=>{const y=76+i*step,x=38+(row.depth||0)*10; text(p,row.label,x,y,Math.min(11.5,step*.84),'#4d3421','left',300-(row.depth||0)*12);text(p,String(row.folio??row.target+1),361,y,Math.min(11.5,step*.84),'#8b623d','right',40);});
   }else{
     let y=22;
     if(page.chapterOpening){let h=wrap(p,page.chapterOpening,21,310);for(const line of h){text(p,line,200,y,21,'#553720','center',310);y+=23;}ornament(p,y+4);y+=17;}
     for(const figure of page.sourceFigures||[]){
       const picture=assetImage(figure.src),maxHeight=body?Math.min(180,Math.max(72,(304-y)*.54)):Math.max(40,314-y),aspect=(figure.width||300)/(figure.height||480);
       const h=Math.min(maxHeight,306/aspect),w=h*aspect;
       if(picture){p.save();p.globalCompositeOperation='multiply';p.imageSmoothingEnabled=true;p.drawImage(picture,200-w/2,y,w,h);p.restore();}
       else{text(p,'Illustration',200,y+h/2,11,'#866347','center');}
       y+=h+7;
     }
     if(body)pageBody(p,page,number,y,316);
     text(p,String(number+1),200,326,11,'#6c4b31','center',70);
   }
   if(textures.size>=12)textures.delete(textures.keys().next().value);
   textures.set(number,surface);return surface;
 }

function adaptPageTextContext(p,scale=bookWidthScale()){
  if(p.pageTextAdapter){p.pageTextScale=scale;return p;}p.pageTextAdapter=true;p.pageTextScale=scale;
  const measure=p.measureText.bind(p);
  p.measureText=text=>{const m=measure(text),s=p.pageTextScale;return new Proxy(m,{get:(target,key)=>{const value=Reflect.get(target,key,target);return ['width','actualBoundingBoxLeft','actualBoundingBoxRight'].includes(key)?value/s:value;}});};
  for(const name of ['fillText','strokeText']){
    const draw=p[name].bind(p);p[name]=(text,x,y,maxWidth)=>{p.save();p.translate(x,y);p.scale(1/p.pageTextScale,1);if(maxWidth===undefined)draw(text,0,0);else draw(text,0,0,maxWidth*p.pageTextScale);p.restore();};
  }
  return p;
}
const materialMasks=new WeakMap();
function liningRegion(source,data){
  const w=source.width,h=source.height,region=new Uint8Array(w*h),queue=new Uint32Array(w*h);
  const fabric=i=>{const n=i*4,r=data[n],g=data[n+1],b=data[n+2];return data[n+3]>80&&r>g*1.2&&b>g*1.01&&b>r*.36&&r>25;};
  const seed=Math.floor(h*.45)*w+Math.floor(w*.60);let head=0,tail=0;
  if(fabric(seed)){region[seed]=1;queue[tail++]=seed;}
  while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);for(const j of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(j>=0&&!region[j]&&fabric(j)){region[j]=1;queue[tail++]=j;}}
  // Fill the quilt's darker stitches inside its traced silhouette. The row
  // extents follow the sloped fabric edge instead of an axis-aligned inset.
  for(let y=0;y<h;y++){let a=w,b=-1;for(let x=0;x<w;x++)if(region[y*w+x]){a=Math.min(a,x);b=x;}if(b>=a)region.fill(1,y*w+a,y*w+b+1);}
  return region;
}

function spriteSurface(width,height) {
  const surface=document.createElement('canvas');surface.width=width;surface.height=height;return surface;
}

function mirroredSprite(source) {
  const surface=spriteSurface(source.width,source.height),p=surface.getContext('2d');
  p.translate(source.width,0);p.scale(-1,1);p.drawImage(source,0,0);return surface;
}

// Form a solid, flexible leather joint from the same tinted material as the
// boards. The previous pre-painted open-spine oval was a disconnected,
// oversized hole, even when the page block leaned over one of its edges.
// Keep the original quilt texture inside the joint, but carry the board's
// actual seam pixels across the head and tail. The spine is a continuous
// rounded leather strip, with a subdued stitched shoulder at either side.
function boundJoint(board,binding) {
  const w=SPINE_END-BOARD_SEAM,h=565,strip=spriteSurface(w,h),p=strip.getContext('2d');
  const edge=spriteSurface(48,h),e=edge.getContext('2d');
  e.imageSmoothingEnabled=false;e.drawImage(board,board.width-48,0,48,board.height,0,0,48,h);
  const seam=e.getImageData(0,0,48,h).data;
  const lining=spriteSurface(w,h),l=lining.getContext('2d');
  l.imageSmoothingEnabled=false;
  l.drawImage(binding,4,77,binding.width-8,385,0,65,w,420);
  const fabric=l.getImageData(0,0,w,h).data,frame=p.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/(w-1),d=Math.min(x,w-1-x),t=smooth(d/13);
    // The center is rounded and fractionally darker; the exact outermost
    // pixels remain identical to each adjacent board, including alpha.
    const bx=47-Math.min(38,Math.floor(d*.76)),j=(y*48+bx)*4,k=(y*w+x)*4;
    const inner=t*smooth((y-55)/18)*smooth((489-y)/24)*(fabric[k+3]/255);
    const crown=1-.10*Math.sin(Math.PI*u)+.18*Math.exp(-Math.pow((u-.32)/.24,2));
    const stitch=d>=5&&d<=7&&y>61&&y<484&&y%13<5;
    for(let c=0;c<3;c++){
      const material=mix(seam[j+c],fabric[k+c],inner*.84);
      frame.data[k+c]=clamp(material*mix(1,crown,t)+(stitch?[35,24,12][c]:0),0,255);
    }
    frame.data[k+3]=seam[j+3];
  }
  p.putImageData(frame,0,0);
  return strip;
}
function assembledCover(board,binding,hardwareOnly=false) {
  const surface=spriteSurface(1024,565),p=surface.getContext('2d');
  p.imageSmoothingEnabled=false;
  p.drawImage(board,0,0,BOARD_SEAM,565);
  if(!hardwareOnly)p.drawImage(boundJoint(board,binding),BOARD_SEAM,0);
  p.drawImage(mirroredSprite(board),SPINE_END,0,1024-SPINE_END,565);
  return surface;
}

function coverMaterialMask(source,kind,data) {
  if(materialMasks.has(source))return materialMasks.get(source);
  const mask=new Uint8Array(source.width*source.height*2);
  const fabric=kind==='board'?liningRegion(source,data):null;
  for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++) {
    const pixel=y*source.width+x,i=pixel*4,u=x/source.width,v=y/source.height;
    if(!data[i+3])continue;
    const r=data[i],g=data[i+1],b=data[i+2];
    let lining=0,metal=0;
    if(kind==='board')lining=fabric[pixel];
    if(kind==='binding')lining=smooth((y-58)/12)*smooth((485-y)/14);
    const corner=kind==='board'?u<.35&&(v<.25||v>.70):kind==='outside'?u>.77&&(v<.23||v>.76):false;
    // Hardware is identified only inside the corner guards, not by applying
    // a gold threshold to every warm highlight in the leather or lining.
    if(corner)metal=smooth((g/Math.max(1,r)-.57)/.16)*smooth((b/Math.max(1,r)-.30)/.24);
    if(kind==='symbols')metal=1;
    if(kind==='spine'||kind==='binding'&&(v<.14||v>.81)) {
      metal=Math.max(metal,smooth((g/Math.max(1,r)-.52)/.24)*smooth((.84-b/Math.max(1,g))/.22)*smooth((r-65)/55));
    }
    mask[pixel*2]=Math.round(lining*(1-metal)*255);mask[pixel*2+1]=Math.round(metal*255);
  }
  materialMasks.set(source,mask);return mask;
}

const tintedSpriteCache=new WeakMap();
function tintCoverSprite(source,kind,palette,hardwareOnly=false) {
  let cache=tintedSpriteCache.get(source);if(!cache){cache=new Map();tintedSpriteCache.set(source,cache);}
  const key=(kind==='symbols'?[kind,palette.metal]:[kind,palette.outside,palette.inside,palette.metal,hardwareOnly]).join(':');
  if(cache.has(key))return cache.get(key);
  const surface=document.createElement('canvas');surface.width=source.width;surface.height=source.height;
  const p=surface.getContext('2d',{willReadFrequently:true});p.drawImage(source,0,0);
  const frame=p.getImageData(0,0,surface.width,surface.height),data=frame.data;
  const mask=coverMaterialMask(source,kind,data);
  const rgb=hex=>[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16));
  const outside=rgb(palette.outside),inside=rgb(palette.inside),metal=rgb(palette.metal==='silver'?'#c4cfd8':'#d7af60');
  const luminance=color=>color[0]*.2126+color[1]*.7152+color[2]*.0722;
  const outsideReference=luminance([155,56,45]),insideReference=luminance([200,94,104]);
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2],alpha=data[i+3];if(alpha===0)continue;
    const pixel=i/4,liningWeight=mask[pixel*2]/255,metalWeight=mask[pixel*2+1]/255;
    if(hardwareOnly)data[i+3]=Math.round(alpha*metalWeight);
    const l=r*.2126+g*.7152+b*.0722;
    for(let c=0;c<3;c++) {
      const leather=palette.outside==='#9b382d'?data[i+c]:outside[c]*l/outsideReference;
      const fabric=palette.inside==='#c85e68'?data[i+c]:inside[c]*l/insideReference;
      const plated=metal[c]*l/180;
      data[i+c]=clamp(mix(mix(leather,fabric,liningWeight),plated,metalWeight),0,255);
    }
  }
  p.putImageData(frame,0,0);
  if(cache.size>=12)cache.delete(cache.keys().next().value);cache.set(key,surface);return surface;
}

const softenedStackCache=new WeakMap();
function softenedStack(source) {
  if(softenedStackCache.has(source))return softenedStackCache.get(source);
  const surface=spriteSurface(source.width,source.height),p=surface.getContext('2d');
  p.drawImage(source,0,0);const image=p.getImageData(0,0,source.width,source.height),data=image.data;
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue;
    const light=.28*data[i]+.59*data[i+1]+.13*data[i+2],tone=clamp(155+(light-155)*.76,0,255);
    data[i]=mix(data[i],tone*1.16,.55);data[i+1]=mix(data[i+1],tone*1.025,.55);data[i+2]=mix(data[i+2],tone*.78,.61);
  }
  p.putImageData(image,0,0);softenedStackCache.set(source,surface);return surface;
}
let appliedPaletteKey='';
function applyBookPalette(redraw=true) {
  if(!baseAssets.board)return;
  const palette=bookContent.palette;appliedPaletteKey=JSON.stringify(palette);
  assets.stack=softenedStack(baseAssets.stack);
  assets.board=tintCoverSprite(baseAssets.board,'board',palette);
  assets.binding=tintCoverSprite(baseAssets.binding,'binding',palette);
  assets.frame=assembledCover(assets.board,assets.binding);
  assets.insideFront=assets.board;assets.insideBack=mirroredSprite(assets.board);
  assets.front=tintCoverSprite(baseAssets.front,'outside',palette);assets.back=mirroredSprite(assets.front);
  assets.closedSpine=tintCoverSprite(baseAssets.closedSpine,'leather',palette);
  // Paper edges keep their warm natural color when the covers are recolored.
  const guards=tintCoverSprite(baseAssets.board,'board',palette,true);
  const empty=spriteSurface(128,565);assets.hardware=assembledCover(guards,empty,true);
  textures.clear();shadedTextures.clear();
  if(redraw)draw();
}

const paperSheets=new Map(),paperBottoms=new WeakMap();
function paperSurface(number) {
  const key=((number%6)+6)%6;
  if(paperSheets.has(key))return paperSheets.get(key);
  const surface=document.createElement('canvas');surface.width=PAGE_W;surface.height=PAGE_H;
  const p=surface.getContext('2d');p.imageSmoothingEnabled=false;
  p.fillStyle='#f6e9b5';p.fillRect(number%2!==0?16:0,12,PAGE_W-16,PAGE_H-24);
  const tile=assets[['a','b','c'][((number%3)+3)%3]];
  p.save();if(number%2===0){p.translate(PAGE_W,0);p.scale(-1,1);}
  p.drawImage(tile,5,8,tile.width-28,tile.height-16,0,0,PAGE_W,PAGE_H);p.restore();
  paperSheets.set(key,surface);return surface;
}
function paperBottomV(number,side,u) {
  const surface=paperSurface(number);
  if(!paperBottoms.has(surface)) {
    const pixels=surface.getContext('2d').getImageData(0,0,PAGE_W,PAGE_H).data,profile=[];
    for(let x=0;x<PAGE_W;x++) {
      let y=PAGE_H-1;while(y>=0&&pixels[(y*PAGE_W+x)*4+3]<180)y--;
      profile[x]=(y>=0?y+1:PAGE_H-12)/PAGE_H;
    }
    paperBottoms.set(surface,profile);
  }
  const column=Math.round(clamp(side<0?1-u:u)*(PAGE_W-1));
  return paperBottoms.get(surface)[column];
}
function litViewport(number,chain,side,turnShade=0) {
  const base=viewport(number);
  if(!shadedTextures.has(number)) {
    const c=document.createElement('canvas');c.width=base.width;c.height=base.height;c.pageViewport=true;if(shadedTextures.size>=24)shadedTextures.delete(shadedTextures.keys().next().value);shadedTextures.set(number,c);
  }
  const surface=shadedTextures.get(number),p=surface.getContext('2d');
  const slope=Math.atan2(Math.abs(chain[1].z-chain[0].z),Math.abs(chain[1].x-chain[0].x));
  const lightingKey=side+':'+slope+':'+turnShade+':'+(chain[0].sheet?chain.map(p=>p.z.toFixed(2)).join(','):'');
  if(surface.lightingBase===base&&surface.lightingKey===lightingKey)return surface;
  surface.lightingBase=base;surface.lightingKey=lightingKey;
  p.setTransform(base.width/PAGE_W,0,0,base.height/PAGE_H,0,0);
  p.clearRect(0,0,PAGE_W,PAGE_H);p.drawImage(base,0,0,PAGE_W,PAGE_H);
  const light=p.createLinearGradient(0,0,PAGE_W,0);
  for(let i=0;i<=30;i++) {
    const distance=side<0?1-i/30:i/30;
    const index=Math.min(SEGMENTS-1,Math.floor(distance*SEGMENTS)),a=chain[index],b=chain[index+1];
    const curveShade=chain[0].sheet ? .115*Math.abs(b.z-a.z)/Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z)):0;
    const alpha=clamp((.24+.14*clamp(slope/(Math.PI/6)))*Math.exp(-distance*13)+.04*distance*distance+turnShade+curveShade,0,.52);
    light.addColorStop(i/30,`rgba(63,22,40,${alpha})`);
  }
  p.globalCompositeOperation='source-atop';p.fillStyle=light;p.fillRect(0,0,PAGE_W,PAGE_H);p.globalCompositeOperation='source-over';
  return surface;
}

const pageElevation=z=>z*1.7/(1+Math.max(0,z)/145);
const elevationZ=e=>145*e/(246.5-e);
const pageBlockDepth=amount=>{
  const leaves=pageCount/2;
  // The displayed top leaf is not a stack beneath itself. One landed leaf
  // has no underlying block; the second leaf introduces the first layer.
  return 27*clamp((clamp(amount)*leaves-1)/Math.max(1,leaves-1))*pageThickness();
};
const bindingRoll=amount=>.10+.55*smooth(clamp(amount)/.25)+.35*smooth((clamp(amount)-.70)/.30);
const bindingFlex=()=>clamp(Math.sqrt(pageThickness()),.2,1);
const bindingRadius=amount=>(.18+.08*smooth(amount))*bindingFlex();
const bindingRise=(amount,u)=>{
  const t=clamp(u/bindingRadius(amount));
  return mix(smooth(t),Math.sin(Math.PI/2*t),bindingRoll(amount));
};
const bindingHingeDepth=amount=>{const near=Math.min(clamp(amount),1-clamp(amount));return pageBlockDepth(near)*.22+7*bindingFlex()*(1-smooth(near/.18));};
const layerDepth=(amount,u)=>mix(bindingHingeDepth(amount),pageBlockDepth(amount),bindingRise(amount,u));

// One shared profile controls both the leaf and the block underneath it. The
// stack sits on the board; adding pages raises its surface rather than pushing
// a separate side strip down through the corner hardware.
function resting(side, amount) {
  const chain=[{x:0,z:elevationZ(bindingHingeDepth(amount)),u:0}];
  let x=0;
  for(let i=0;i<SEGMENTS;i++) {
    const u=(i+1)/SEGMENTS;
    const thin=1-smooth(clamp(amount)/.18);
    // A few leaves drape over the binding lip and settle onto the board;
    // they are not a miniature rigid copy of the full page block.
    const lift=mix(8*bindingRise(amount,u),1.8*smooth(u/.2),thin)*bindingFlex();
    const z=elevationZ(layerDepth(amount,u)+lift);
    const dz=z-chain.at(-1).z,segment=PAGE_W/SEGMENTS;
    x+=Math.sqrt(Math.max(segment*segment*.25,segment*segment-dz*dz));
    // At a full block the endpaper rolls down into the hinge, with a steep
    // binding tangent that eases into the flat leaf, rather than a flat seam.
    // Zero horizontal tangent at the hinge, then unit tangent at the flat
    // leaf. Unlike a quarter-circle parametrization, this joins C1 smoothly.
    const radius=bindingRadius(amount),t=clamp(u/radius);
    const rolledX=u<radius?PAGE_W*radius*t*t*(2-t):PAGE_W*u;
    chain.push({x:side*mix(x,rolledX,bindingRoll(amount)),z,u});
  }
  // Equal material distances must occupy equal texture widths. The former
  // spline parameter sped up near the binding, locally magnifying lettering.
  const distances=[0];for(let i=1;i<chain.length;i++)distances.push(distances[i-1]+Math.hypot(chain[i].x-chain[i-1].x,chain[i].z-chain[i-1].z));
  const total=distances.at(-1);let index=0;
  return Array.from({length:SEGMENTS+1},(_,i)=>{
    const distance=total*i/SEGMENTS;while(index<SEGMENTS-1&&distances[index+1]<distance)index++;
    const t=(distance-distances[index])/(distances[index+1]-distances[index]||1);
    return{x:mix(chain[index].x,chain[index+1].x,t),z:mix(chain[index].z,chain[index+1].z,t),u:i/SEGMENTS,profileU:mix(chain[index].u,chain[index+1].u,t)};
  });
}

// A smoothly varying developable bend spreads curvature through the sheet.
// Sampling is analytic in material coordinates, shared by art, text and inserts.
const TURN_ROWS=24,TURN_HEIGHT=BOTTOM-TOP;
// A page is a single sheet, so a release blend must never let two distant
// material sections occupy the same point. Test each vertical material row
// for crossings in the fold plane, then compare the interpolated height to
// ignore harmless crossings that pass above/below one another.
function pageCurveSelfIntersects(sheet,rows=8,columns=36){
  const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
  for(let row=0;row<=rows;row++){
    const v=row/rows,points=Array.from({length:columns+1},(_,i)=>sheet.evaluate(i/columns,v));
    for(let i=0;i<columns-1;i++)for(let j=i+2;j<columns;j++){
      const a=points[i],b=points[i+1],c=points[j],d=points[j+1];
      if((Math.max(a.x,b.x)<Math.min(c.x,d.x)-.01)||(Math.max(c.x,d.x)<Math.min(a.x,b.x)-.01)||
         (Math.max(a.z,b.z)<Math.min(c.z,d.z)-.01)||(Math.max(c.z,d.z)<Math.min(a.z,b.z)-.01))continue;
      const abC=orient(a,b,c),abD=orient(a,b,d),cdA=orient(c,d,a),cdB=orient(c,d,b);
      if(abC*abD>=-1e-8||cdA*cdB>=-1e-8)continue;
      const den=(b.x-a.x)*(d.z-c.z)-(b.z-a.z)*(d.x-c.x);
      if(Math.abs(den)<1e-8)continue;
      const t=((c.x-a.x)*(d.z-c.z)-(c.z-a.z)*(d.x-c.x))/den;
      const s=((c.x-a.x)*(b.z-a.z)-(c.z-a.z)*(b.x-a.x))/den;
      const ya=mix(a.y,b.y,t),yb=mix(c.y,d.y,s);
      if(Math.abs(ya-yb)<1.5)return true;
    }
  }
  return false;
}
let paperSurfaceRenderer=null,paperSurfaceFrame=false;
function paperRenderer(){
  if(!paperSurfaceRenderer){try{paperSurfaceRenderer=new PaperSurfaceRenderer();}catch{paperSurfaceRenderer=null;}}
  if(!paperSurfaceRenderer?.ready)paperSurfaceRenderer=new CanvasPaperSurfaceRenderer();
  return paperSurfaceRenderer;
}
const surfaceDepth=p=>p.y*.82+pageElevation(p.z);
function surfaceVertex(p){
  const q=projectSheetPoint(p);return {...q,depth:surfaceDepth(p),light:p.light??1};
}
function turnChain(direction,progress) {
  const sourceAmount=direction<0?spread/(spreadCount()-1):1-spread/(spreadCount()-1);
  const targetSpread=motion?.direction===direction?turnDestination():spread+direction;
  const targetAmount=direction>0?targetSpread/(spreadCount()-1):1-targetSpread/(spreadCount()-1);
  const grab=motion?.direction===direction?motion.grab:null,release=grab?.release??1;
  const key=[direction,progress,spread,targetSpread,grab?.diagonal,grab?.pitch,release,grab?.lag,grab?.hand?.x,grab?.hand?.y].join(':');
  if(motion?.sheetCache?.key===key)return motion.sheetCache.chain;
  let supports=motion?.supports;
  if(!supports||supports.direction!==direction||supports.spread!==spread||supports.targetSpread!==targetSpread){
    supports={direction,spread,targetSpread,from:resting(direction,clamp(sourceAmount)),to:resting(-direction,clamp(targetAmount))};
    if(motion)motion.supports=supports;
  }
  const {from,to}=supports;
  const blend=smooth(progress),lengths=[];
  if(!supports.startSlopes){supports.startSlopes=from.slice(0,-1).map((p,i)=>Math.atan2(from[i+1].z-p.z,Math.abs(from[i+1].x-p.x)));supports.endSlopes=to.slice(0,-1).map((p,i)=>Math.atan2(to[i+1].z-p.z,Math.abs(to[i+1].x-p.x)));}
  for(let i=0;i<SEGMENTS;i++)lengths.push(mix(Math.hypot(from[i+1].x-from[i].x,from[i+1].z-from[i].z),Math.hypot(to[i+1].x-to[i].x,to[i+1].z-to[i].z),blend));
  // Keep the turn concentrated at its moving crease. A full-leaf width made
  // every material column edge-on at once, crushing cover art into a ribbon.
  // A page turns over a broad rolling bend, not a razor-thin hinge. A wider
  // transition keeps the sheet visibly curved instead of standing edge-on as
  // a narrow wall for most of a slow drag.
  const envelope=Math.sin(Math.PI*progress),length=lengths.reduce((a,b)=>a+b,0),width=12+84*envelope*envelope;
  const center=mix(length+width*.65,-width*.65,progress);
  const min=-320,step=3,count=Math.ceil((length+900-min)/step),table=[{x:min,z:0}];
  const peel=smooth(progress/.34),land=smooth((progress-.80)/.20),turnRadians=Math.PI-.14*envelope;
  for(let i=1;i<=count;i++){
    const q=min+(i-.5)*step,t=(q-center)/width;
    const roll=mix(mix(0,turnRadians*(.5+.5*Math.tanh(t)),peel),Math.PI,land);
    const index=Math.min(SEGMENTS-1,Math.floor(clamp(q/length)*SEGMENTS));
    const startSlope=supports.startSlopes[index],endSlope=supports.endSlopes[index];
    // Every tangent stays inside one open half-plane. Its projection on
    // the turn axis is strictly positive, so the material curve cannot loop
    // or cross itself. Apply this to every integrated segment, not a sparse
    // after-the-fact collision sample.
    const axis=Math.PI*progress,limit=Math.PI/2-.08;
    const angle=clamp(roll+mix(startSlope,-endSlope,roll/Math.PI)+.075*envelope*smooth((t-1)/2),axis-limit,axis+limit);
    const last=table[i-1];table.push({x:last.x+Math.cos(angle)*step,z:last.z+Math.sin(angle)*step});
  }
  const bend=q=>{const f=clamp((q-min)/step,0,count-.00001),i=Math.floor(f),t=f-i;return{x:mix(table[i].x,table[i+1].x,t),z:mix(table[i].z,table[i+1].z,t)};};
  // Diagonal curvature changes phase across material rows. A global shear
  // along the separating coordinate lets the free paper follow vertical pulls
  // without moving the sewn edge. The inverse row coordinate is exactly
  // (y - pitch * separation) / TURN_HEIGHT, so rows cannot collide.
  const tilt=clamp(grab?.diagonal||0,-.12,.12)*release*envelope;
  const pitch=clamp(grab?.pitch||0,-.18,.18)*release*envelope;
  const axis=Math.PI*progress,hinge=elevationZ(bindingHingeDepth(bookState().fraction));
  const evaluate=(u,v)=>{
    if(progress<=0||progress>=1){const p=sampleItemChain(progress<=0?from:to,u);return{x:p.x,y:v*TURN_HEIGHT,z:p.z};}
    const materialX=u*length,skew=(v-.5)*TURN_HEIGHT*tilt,anchor=bend(skew),fold=bend(materialX+skew);
    const x=direction*(fold.x-anchor.x),z=hinge+fold.z-anchor.z;
    const separation=direction*x*Math.cos(axis)+(z-hinge)*Math.sin(axis);
    return {x,y:v*TURN_HEIGHT+pitch*separation,z};
  };
  const sheet={lengths,progress,direction,evaluate,tilt,pitch,axis,hinge,width,center,releaseWeight:release};
  Object.defineProperty(sheet,'grid',{get(){const grid=Array.from({length:TURN_ROWS+1},(_,r)=>Array.from({length:SEGMENTS+1},(_,i)=>evaluate(i/SEGMENTS,r/TURN_ROWS)));Object.defineProperty(sheet,'grid',{value:grid});return grid;},configurable:true});
  const chain=Array.from({length:SEGMENTS+1},(_,i)=>{const p=evaluate(i/SEGMENTS,.5);return{x:p.x,z:p.z,u:i/SEGMENTS,sheet};});
  if(motion)motion.sheetCache={key,chain};return chain;
}
function sheetSample(sheet,u,v) {
  // Extrapolate the actual edge tangent for free card overhangs.
  const cu=clamp(u),cv=clamp(v),p=sheet.evaluate(cu,cv);
  if(u!==cu){const a=sheet.evaluate(cu===0?.002:.998,cv),sign=cu===0?-1:1;
    for(const k of ['x','y','z'])p[k]+=(p[k]-a[k])*(u-cu)*sign/.002;}
  if(v!==cv){const a=sheet.evaluate(cu,cv===0?.002:.998),sign=cv===0?-1:1;
    for(const k of ['x','y','z'])p[k]+=(p[k]-a[k])*(v-cv)*sign/.002;}
  return p;
}
function pageBindingAnchor(v) {
  // The sewing follows the page block across the flexible spine as leaves
  // move between boards. At either end it meets that board's inner joint.
  return coverPoint(mix(BOARD_SEAM,SPINE_END,bookState().fraction),40+445*pagePerspective(v).vertical);
}
function projectSheetPoint(p,state=bookState(),widthScale=bookWidthScale()) {
  const v=p.y/TURN_HEIGHT,perspective=pagePerspective(v),anchor=pageBindingAnchor(v);
  const elevation=pageElevation(p.z)-bindingHingeDepth(state.fraction);
  return{x:anchor.x+p.x*perspective.scale*widthScale,
    y:anchor.y-elevation*(.40+.24*perspective.vertical)};
}
function pagePerspective(v) {
  const depth=1/.95-1,scale=1/(1+depth*(1-v));
  return {scale,vertical:v*scale,hinge:scale*(1+depth*.5)};
}

function project(point,v,state=bookState(),widthScale=bookWidthScale()) {
  if(point.sheet)return projectSheetPoint(sheetSample(point.sheet,point.u,v),state,widthScale);
  return projectSheetPoint({x:point.x,y:v*TURN_HEIGHT,z:point.z},state,widthScale);
}

const openSpineScale=()=>clamp(.30+.70*ClosedBooks3D.thickness(physicalPageCount(bookContent))/ClosedBooks3D.thickness(320),.42,1.32);
function bookState() {
  const fraction=clamp((spread+turningDistance()*sine(motion?.progress||0))/(spreadCount()-1));
  const coverShift=Math.sin((fraction-.5)*Math.PI)*7;
  const halfSpine=(512-BOARD_SEAM)/1024*940*openSpineScale();
  const shift=(2*fraction-1)*halfSpine*.975+coverShift*Math.pow(BOARD_SEAM/512,3);
  return {fraction,rise:Math.sin(Math.PI*fraction)*17,shift,coverShift};
}

function coverPoint(x,y) {
  const s=bookState(),nearSpine=Math.pow(1-Math.abs(x-512)/512,3);
  const half=SPINE_END-512,relative=x-512,scale=openSpineScale();
  // Resize the flexible binding, translating rigid boards with its seams.
  // This is shared by artwork, hardware, cover hinges and inside inserts.
  const mapped=Math.abs(relative)<=half?relative*scale:Math.sign(relative)*(half*scale+(Math.abs(relative)-half)*bookWidthScale());
  const dx=mapped/1024*940;
  const point={x:CX+dx*(1-.025*(1-y/565))+s.coverShift*nearSpine,y:134+y/565*490-s.rise*nearSpine};
  if(x>BOARD_SEAM&&x<SPINE_END) {
    // A flexible spine between two rigid boards. The cubic bow has zero
    // slope at either seam, so neither end tears away from the cover edge.
    const u=(x-BOARD_SEAM)/(SPINE_END-BOARD_SEAM),v=y/565,bow=16*u*u*(1-u)*(1-u);
    point.x+=(1-2*s.fraction)*7*bow*Math.sin(Math.PI*v);
    point.y+=bow*(1.4+smooth((v-.82)/.18)*2.8);
  }
  return point;
}

function cover(rect={x:0,y:0,w:1024,h:565},texture=assets.frame) {
  ctx.save();
  const outline=[];
  const cuts=[...new Set([...Array.from({length:31},(_,i)=>rect.x+rect.w*i/30),...Array.from({length:9},(_,i)=>mix(BOARD_SEAM,SPINE_END,i/8)).filter(x=>x>rect.x&&x<rect.x+rect.w)])].sort((a,b)=>a-b);
  for(const x of cuts)outline.push(coverPoint(x,rect.y));
  for(const x of cuts.slice().reverse())outline.push(coverPoint(x,rect.y+rect.h));
  path(outline);ctx.clip();
  const rows=rect.h>100&&rect.x<SPINE_END&&rect.x+rect.w>BOARD_SEAM?8:1;
  for(let row=0;row<rows;row++)for(let i=0;i<cuts.length-1;i++) {
    const x0=cuts[i],x1=cuts[i+1];
    const y0=rect.y+rect.h*row/rows,y1=rect.y+rect.h*(row+1)/rows;
    quad(texture,[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}],
      [coverPoint(x0,y0),coverPoint(x1,y0),coverPoint(x1,y1),coverPoint(x0,y1)]);
  }
  ctx.restore();
}

// The woven endbands sit inside the leather case at the head and tail of
// the sewn book block. They move with the flexible case, not with the free
// corner of a page. The actual page meshes occlude them naturally.
function paintBindingEndbands() {
  const width=SPINE_END-BOARD_SEAM,span=width*(.34+.18*clamp(pageThickness()));
  const center=clamp(mix(BOARD_SEAM,SPINE_END,bookState().fraction),BOARD_SEAM+span/2,SPINE_END-span/2);
  const left=center-span/2,right=center+span/2;
  for(const [y0,y1] of [[34,41],[477,486]]) {
    const endCurve=x=>2.7*Math.sin(Math.PI*clamp((x-left)/span));
    const q=(x,y)=>coverPoint(x,y+endCurve(x));
    const strip=(a,b,c,d,color)=>{
      ctx.fillStyle=color;path([q(a,c),q(b,c),q(b,d),q(a,d)]);ctx.fill();
    };
    const count=18;
    for(let i=0;i<count;i++){
      const a=mix(left,right,i/count),b=mix(left,right,(i+1)/count);
      strip(a,b,y0-1,y1,coverInk(.48));
      strip(a,b,y0+1,y1-1,i%4===0?'#a37b59':i%4===1?'#c9ac80':i%4===2?'#ad8b62':'#bd9d71');
      strip(a,b,y0,y0+1,'#d7bd92');
    }
  }
}
function path(points) {
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  points.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
}

// Affine texture mapping per triangle. Both page text and paper use these UVs.
function triangle(image,src,dst,target=ctx) {
  const ctx=target;
  const [s0,s1,s2]=src,[d0,d1,d2]=dst;
  const det=s0.x*(s1.y-s2.y)+s1.x*(s2.y-s0.y)+s2.x*(s0.y-s1.y);
  const area=(d1.x-d0.x)*(d2.y-d0.y)-(d1.y-d0.y)*(d2.x-d0.x);
  if(Math.abs(area)<.015) return;
  const a=(d0.x*(s1.y-s2.y)+d1.x*(s2.y-s0.y)+d2.x*(s0.y-s1.y))/det;
  const c=(d0.x*(s2.x-s1.x)+d1.x*(s0.x-s2.x)+d2.x*(s1.x-s0.x))/det;
  const e=(d0.x*(s1.x*s2.y-s2.x*s1.y)+d1.x*(s2.x*s0.y-s0.x*s2.y)+d2.x*(s0.x*s1.y-s1.x*s0.y))/det;
  const b=(d0.y*(s1.y-s2.y)+d1.y*(s2.y-s0.y)+d2.y*(s0.y-s1.y))/det;
  const d=(d0.y*(s2.x-s1.x)+d1.y*(s0.x-s2.x)+d2.y*(s1.x-s0.x))/det;
  const f=(d0.y*(s1.x*s2.y-s2.x*s1.y)+d1.y*(s2.x*s0.y-s0.x*s2.y)+d2.y*(s0.x*s1.y-s1.x*s0.y))/det;
  ctx.save();
  // Expand along edge normals rather than centroid rays. Skinny triangles
  // need a true horizontal overlap or their antialiased edges form stripes.
  const sign=Math.sign(area);
  const normals=dst.map((p,i)=>{const q=dst[(i+1)%3],dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1;return{x:sign*dy/l,y:-sign*dx/l};});
  const clip=dst.map((p,i)=>{const a=normals[(i+2)%3],b=normals[i],den=Math.max(.001,1+a.x*b.x+a.y*b.y);return{x:p.x+(a.x+b.x)*.65/den,y:p.y+(a.y+b.y)*.65/den};});
  ctx.beginPath();ctx.moveTo(clip[0].x,clip[0].y);clip.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
  ctx.clip();ctx.transform(a,b,c,d,e,f);ctx.drawImage(image,0,0);ctx.restore();
}

function quad(image,uv,points,target=ctx) {
  triangle(image,[uv[0],uv[1],uv[2]],[points[0],points[1],points[2]],target);
  triangle(image,[uv[0],uv[2],uv[3]],[points[0],points[2],points[3]],target);
}

// At a shared screen pixel, larger page-v is nearer the reading camera.
// Rasterize the actual projected sheet, including overlapping curl strips,
// rather than assuming a card drawn last must be in front of every strip.
function mesh(chain,texture,side,extraShade=0,backTexture=null,rowsOverride=null) {
  if(chain[0].sheet&&backTexture&&paperRenderer().ready){
    const renderer=paperRenderer();paperSurfaceFrame=renderer.begin(canvas.width,canvas.height);
    const sheet=chain[0].sheet;
    renderer.surface(texture,backTexture,side,renderer.gpu?96:24,renderer.gpu?48:12,(u,v)=>{
      const p=sheetSample(sheet,u,v),a=sheetSample(sheet,u-.002,v),b=sheetSample(sheet,u+.002,v);
      const slope=Math.abs(b.z-a.z)/Math.max(.001,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));
      const hingeSlope=Math.atan2(Math.abs(chain[1].z-chain[0].z),Math.abs(chain[1].x-chain[0].x));
      const shade=(.24+.14*clamp(hingeSlope/(Math.PI/6)))*Math.exp(-u*13)+.04*u*u+.065*Math.sin(Math.PI*sheet.progress)+.115*slope;
      const q=surfaceVertex(p);q.light=1-clamp(shade,0,.52);return q;
    });return;
  }
  ctx.save();
  // Project each material vertex once, keeping the six readable texture rows.
  const rows=rowsOverride??(backTexture?32:texture.pageViewport||texture.width===PAGE_W&&texture.height===PAGE_H?6:1);
  const state=bookState(),widthScale=bookWidthScale();
  const grid=Array.from({length:rows+1},(_,row)=>chain.map(point=>project(point,row/rows,state,widthScale)));
  const silhouette=[...grid[0],...grid[rows].slice().reverse()];
  if(backTexture) {
    // A curled sheet projects overlapping front/back strips. An outline clip
    // cancels those opposite windings and cuts holes through the paper.
    // Build the union from consistently wound strip quads instead.
    ctx.beginPath();
    for(let i=0;i<SEGMENTS;i++)for(let row=0;row<rows;row++) {
      const points=[grid[row][i],grid[row][i+1],grid[row+1][i+1],grid[row+1][i]];
      let area=0;points.forEach((p,j)=>{const q=points[(j+1)%4];area+=p.x*q.y-q.x*p.y;});
      if(area<0)points.reverse();
      ctx.moveTo(points[0].x,points[0].y);points.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
    }
    ctx.clip();
  } else {path(silhouette);ctx.clip();}
  // The silhouette includes the slanted hinge. A vertical half-book clip
  // would cut the binding edge off a correctly foreshortened resting leaf.
  for(let i=0;i<SEGMENTS;i++) {
    const a=chain[i],b=chain[i+1];

    for(let row=0;row<rows;row++){
      const isBack=backTexture&&(grid[row][i+1].x-grid[row][i].x+grid[row+1][i+1].x-grid[row+1][i].x)*side<0;
      const faceSide=isBack?-side:side,face=isBack?backTexture:texture;
      const tw=face.width,th=face.height;
      const u0=(faceSide<0?1-a.u:a.u)*tw,u1=(faceSide<0?1-b.u:b.u)*tw;
      ctx.imageSmoothingEnabled=face.width>PAGE_W&&!!face.pageViewport;
      const v0=row/rows,v1=(row+1)/rows;
      quad(face,[{x:u0,y:v0*th},{x:u1,y:v0*th},{x:u1,y:v1*th},{x:u0,y:v1*th}],
        [grid[row][i],grid[row][i+1],grid[row+1][i+1],grid[row+1][i]]);

    }
  }
  if(extraShade>0) {
    const outline=silhouette;
    ctx.fillStyle=`rgba(63,22,40,${extraShade})`;path(outline);ctx.fill();
  }
  ctx.restore();
}

function stacks(chain,side,amount,number=side>0?0:1) {
  const load=clamp(amount),depth=pageBlockDepth(load),state=bookState();
  if(depth<.0001)return;
  const foreEdge=side*(depth*.30+Math.max(0,side*(state.coverShift-state.shift)));
  const upper=(p,v)=>project(p,v*paperBottomV(number,side,p.u));
  const lower=(p,v)=>{
    const edgeV=v*paperBottomV(number,side,p.u),point=upper(p,v),perspective=pagePerspective(edgeV);
    return {x:point.x+foreEdge*p.u*perspective.scale,y:point.y+layerDepth(load,p.profileU??p.u)*mix(.40,.64,perspective.vertical)};
  };
  // Surface leaves are contained inside the common block, not painted across
  // its front face. All layers use the same projected depth and outer corner.
  const leafCount=Math.min(5,Math.ceil(Math.max(0,load*pageCount/2-1)));
  for(let k=leafCount;k>=1;k--) {
    const fraction=k/(leafCount+1);
    const under=chain.map(p=>({...p,x:p.x+foreEdge*fraction*p.u,
      z:elevationZ(pageElevation(p.z)-layerDepth(load,p.profileU??p.u)*fraction)}));
    // Only the mostly occluded paper grain uses a lighter mesh in motion.
    // Visible lettering, art, stack ribbons and the idle view stay full detail.
    mesh(under,paperSurface(number+side*2*k),side,.05,null,motion?1:null);
  }
  // The vertical fore-edge and bottom ribbon meet at the exact same point.
  // Keep the strip's painted curl out of its UV range; the spline supplies
  // the curl, while the flat painted rows supply the individual page layers.
  const edge=chain.at(-1),texture=assets.stack;
  // The sprite's dark end caps are not page layers. Crop them out on both
  // faces, and share the exact same UV column along their common corner.
  const stackUV={left:texture.width*.08,right:texture.width*.92,top:texture.height*.10,bottom:texture.height*.90};
  // Clip the two faces as one continuous L-shaped surface. Triangle overlap
  // must cover the shared corner, but never extend beyond the outer outline.
  ctx.save();path([...chain.map(p=>upper(p,1)),upper(edge,0),lower(edge,0),...chain.slice().reverse().map(p=>lower(p,1))]);ctx.clip();
  for(let row=0;row<6;row++){
    const v0=row/6,v1=(row+1)/6,u0=mix(stackUV.left,stackUV.right,v0),u1=mix(stackUV.left,stackUV.right,v1);
    ctx.fillStyle='#ad7d3d';path([upper(edge,v0),upper(edge,v1),lower(edge,v1),lower(edge,v0)]);ctx.fill();
    quad(assets.stack,[{x:u0,y:stackUV.top},{x:u1,y:stackUV.top},{x:u1,y:stackUV.bottom},{x:u0,y:stackUV.bottom}],
      [upper(edge,v0),upper(edge,v1),lower(edge,v1),lower(edge,v0)]);
  }
  for(let i=0;i<SEGMENTS;i++) {
    const a=chain[i],b=chain[i+1],pa=upper(a,1),pb=upper(b,1);
    const lowerA=lower(a,1),lowerB=lower(b,1);
    const u0=mix(stackUV.left,stackUV.right,a.u),u1=mix(stackUV.left,stackUV.right,b.u);
    ctx.fillStyle='#ad7d3d';path([pa,pb,lowerB,lowerA]);ctx.fill();
    quad(assets.stack,[{x:u0,y:stackUV.top},{x:u1,y:stackUV.top},{x:u1,y:stackUV.bottom},{x:u0,y:stackUV.bottom}],
      [pa,pb,lowerB,lowerA]);
  }
  ctx.restore();
}

function castShadowFallback(turning,receiving) {
  if(!turning[0].sheet)return;
  const sheet=turning[0].sheet;
  const rows=Math.abs(sheet.grid[0].at(-1).y)>0.01?6:1;
  // Separate height-aware footprints for each row follow an oblique curl.
  // A broad elevated shadow softens; contact tightens without a dark wedge.
  for(let row=0;row<rows;row++){
    const v=(row+.5)/rows,values=[],gaps=[];
    const occluder=turning.map(p=>sheetSample(sheet,p.u,v));
    for(let i=0;i<=SEGMENTS;i++){
      const receiver=receiving[i];let gap=Infinity;
      for(let j=0;j<SEGMENTS;j++){
        const a=occluder[j],b=occluder[j+1];
        const ax=a.x+a.z*.10,bx=b.x+b.z*.10;
        if(receiver.x<Math.min(ax,bx)||receiver.x>Math.max(ax,bx))continue;
        const t=clamp((receiver.x-ax)/(bx-ax||1e-6)),height=mix(a.z,b.z,t)-receiver.z;
        if(height>1)gap=Math.min(gap,height);
      }
      gaps.push(gap);values.push(Number.isFinite(gap) ? .29*Math.exp(-gap/85)*smooth(gap/6):0);
    }
    const a=project(receiving[0],v),b=project(receiving.at(-1),v),gradient=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
    values.forEach((alpha,i)=>{
      const softness=Number.isFinite(gaps[i])?clamp(gaps[i]/100)*.5:.5;
      const blurred=(values[Math.max(0,i-1)]+alpha*2+values[Math.min(SEGMENTS,i+1)])/4;
      gradient.addColorStop(i/SEGMENTS,`rgba(55,35,24,${mix(alpha,blurred,softness)})`);
    });
    path([...receiving.map(p=>project(p,row/rows)),...receiving.slice().reverse().map(p=>project(p,(row+1)/rows))]);
    ctx.fillStyle=gradient;ctx.fill();
  }
}

const opaqueBoundsCache=new WeakMap();
let spineTitleCache=null;

function opaqueBounds(source) {
  if(opaqueBoundsCache.has(source))return opaqueBoundsCache.get(source);
  const surface=spriteSurface(source.width,source.height),p=surface.getContext('2d');p.drawImage(source,0,0);
  const pixels=p.getImageData(0,0,source.width,source.height).data;
  let left=source.width,top=source.height,right=0,bottom=0;
  for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++)if(pixels[(y*source.width+x)*4+3]>180){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const bounds={left,top,right:right+1,bottom:bottom+1};opaqueBoundsCache.set(source,bounds);return bounds;
}

function drawInside(side) {
  // The exposed lining is the same board already used beneath the paper.
  // Reuse that plane instead of swapping in a second framed cover image.
  cover({x:side<0?0:512,y:0,w:512,h:565});
}

function pageThickness() {
  // Paper grows linearly with the leaf count. Board thickness is separate:
  // a pamphlet must not inherit a novel-sized page block or binding radius.
  return clamp(physicalPageCount(bookContent)/320,.025,2.2);
}

function redrawInsideCorner(side) {
  cover({x:side<0?0:912,y:400,w:112,h:165},assets.hardware);
}

function closedBookLayers(points,amount) {
  const visibility=smooth((amount-.72)/.28);
  const depth=(12+22*pageThickness())*visibility;
  const farBoard=points.map(p=>({x:p.x,y:p.y+depth+5*visibility}));
  // The page block is seated between two parallel boards. Its lower edge is
  // the same line as the upper edge, translated in depth, never a wedge.
  const a=points[3].x<points[2].x?points[3]:points[2];
  const b=points[3].x<points[2].x?points[2]:points[3];
  const inset=Math.min(.08,12/Math.max(1,b.x-a.x));
  const left={x:mix(a.x,b.x,inset),y:mix(a.y,b.y,inset)-2*visibility};
  const right={x:mix(a.x,b.x,1-inset),y:mix(a.y,b.y,1-inset)-2*visibility};
  return {visibility,depth,farBoard,paper:[left,right,{x:right.x,y:right.y+depth},{x:left.x,y:left.y+depth}]};
}

// The visible leather is governed by the source book's physical thickness,
// not the expanded readable leaf count. The rounded back wraps over the
// actual front/back boards: no separate floating cylinder.
function closedSpineWidth(depth){return clamp(9+depth*.53,13,46);}
function drawClosedBinding(points,layers,side,amount){
 const visibility=smooth((amount-.5)/.5);if(visibility<=0)return;
 const top=points[0],bottom=points[3],depth=layers.depth,farDepth=depth+5*layers.visibility;
 const width=closedSpineWidth(12+22*pageThickness())*visibility,overlap=Math.min(6,width*.32),cap=Math.min(5,width*.24);
 const x=(base,n)=>base+side*n;
 ctx.save();
 // A continuous leather joint below the board and textured spine: its
 // far end meets the back board and hides any page block gap.
 const shape=[{x:x(top.x,-overlap),y:top.y},
  {x:x(top.x,width-cap),y:top.y+1},{x:x(top.x,width),y:top.y+cap+1},
  {x:x(bottom.x,width),y:bottom.y+farDepth-cap},
  {x:x(bottom.x,width-cap),y:bottom.y+farDepth},
  {x:x(bottom.x,-overlap),y:bottom.y+farDepth},
  {x:x(bottom.x,-overlap),y:bottom.y}];
 const gradient=ctx.createLinearGradient(x(top.x,width),top.y,x(top.x,-overlap),top.y);
 gradient.addColorStop(0,coverInk(.39));gradient.addColorStop(.27,coverInk(.78));gradient.addColorStop(.66,coverInk(.91));gradient.addColorStop(1,coverInk(.52));
 ctx.fillStyle=gradient;path(shape);ctx.fill();ctx.strokeStyle=coverInk(.34);ctx.lineWidth=1.4;ctx.stroke();
 const spine=assets.closedSpine,b=opaqueBounds(spine),u0=side<0?b.left:b.right,u1=side<0?b.right:b.left;
 const pts=[{x:x(top.x,width),y:top.y+1},{x:x(top.x,-overlap),y:top.y+1},
  {x:x(bottom.x,-overlap),y:bottom.y+farDepth-1},{x:x(bottom.x,width),y:bottom.y+farDepth-1}];
 quad(spine,[{x:u0,y:b.top},{x:u1,y:b.top},{x:u1,y:b.bottom},{x:u0,y:b.bottom}],pts);
 // A very narrow raised hinge visually runs into the cover rather than
 // leaving a black vertical gutter between two unrelated sprites.
 quad(assets.front,[{x:0,y:20},{x:14,y:20},{x:14,y:assets.front.height-20},{x:0,y:assets.front.height-20}],
  [{x:x(top.x,3),y:top.y+4},{x:x(top.x,-overlap),y:top.y+4},{x:x(bottom.x,-overlap),y:bottom.y+farDepth-4},{x:x(bottom.x,3),y:bottom.y+farDepth-4}]);
 ctx.restore();
}
// Both rigid boards and the single page block share a moving sewing hinge.
// In the old cover scene the front board moved to the opposite seam while
// the exposed book stayed on the original seam, and a second paper stack
// was painted on the lifting board. The receiving leaf must instead ride
// the moving hinge and the page-block edge remains on the stationary board.
function coverPose(edge,amount) {
  const side=edge==='front'?-1:1,receiving=-side;
  const seam=side<0?BOARD_SEAM:SPINE_END,targetSeam=side<0?SPINE_END:BOARD_SEAM;
  const outer=side<0?1024:0,openOuter=side<0?0:1024;
  const depthAlpha=smooth((amount-.72)/.28),closedLift=20*depthAlpha;
  const closedCenter=(coverPoint(targetSeam,565).x+coverPoint(outer,565).x)/2;
  const translateX=(CX-closedCenter)*amount,translateY=-closedLift;
  const angle=Math.PI*amount,lift=115*Math.sin(angle),hinge=mix(seam,targetSeam,amount);
  const hingeTop=coverPoint(hinge,0),hingeBottom=coverPoint(hinge,565);
  const openTop=coverPoint(seam,0),openBottom=coverPoint(seam,565);
  const outerTop=coverPoint(outer,0),outerBottom=coverPoint(outer,565);
  const topWidth=Math.abs(coverPoint(openOuter,0).x-openTop.x),bottomWidth=Math.abs(coverPoint(openOuter,565).x-openBottom.x);
  const points=[hingeTop,{x:hingeTop.x+side*topWidth*Math.cos(angle),y:134-lift},
    {x:hingeBottom.x+side*bottomWidth*Math.cos(angle),y:624-lift},hingeBottom];
  // Keep the actual paper fore-edge and opposite board fixed relative to
  // one another, reducing the projected width as the binding flexes shut.
  // The seam endpoints map exactly to the moving board's endpoints.
  const sx=(outerBottom.x-hingeBottom.x)/(outerBottom.x-openBottom.x);
  const sy=(hingeBottom.y-hingeTop.y)/(openBottom.y-openTop.y);
  const skew=((hingeBottom.x-sx*openBottom.x)-(hingeTop.x-sx*openTop.x))/(openBottom.y-openTop.y);
  const tx=hingeTop.x-sx*openTop.x-skew*openTop.y,ty=hingeTop.y-sy*openTop.y;
  const warp=p=>({x:sx*p.x+skew*p.y+tx,y:sy*p.y+ty});
  // The compact page-edge representation belongs to the receiving board;
  // never tilt it with the front cover or draw it as a second book.
  const stationary=[hingeTop,outerTop,outerBottom,hingeBottom];
  const layers=closedBookLayers(stationary,amount);
  return {side,receiving,edge,amount,depthAlpha,translateX,translateY,points,stationary,layers,sx,sy,skew,tx,ty,warp,outer};
}
function coverSceneBounds() {
  const pose=coverPose(coverMotion?.edge||closedEdge||'front',coverMotion?.amount??1);
  const {amount,side,receiving,points,layers,stationary,warp,translateX,translateY,outer}=pose;
  const vertices=[...points,...stationary];
  if(amount<.995){
    const chain=resting(receiving,1);
    for(const p of chain)for(const v of [0,1])vertices.push(warp(project(p,v)));
    for(const y of [0,565])vertices.push(warp(coverPoint(outer,y)));
  }
  if(layers.visibility>0)vertices.push(...layers.farBoard,...layers.paper);
  const spine=closedSpineWidth(12+22*pageThickness())*smooth((amount-.5)/.5);
  vertices.push({x:stationary[0].x+side*spine,y:stationary[0].y},
    {x:stationary[3].x+side*spine,y:stationary[3].y+layers.depth+5*layers.visibility});
  const xs=vertices.map(p=>p.x+translateX),ys=vertices.map(p=>p.y+translateY);
  const x=Math.min(...xs)-9,y=Math.min(...ys)-7,right=Math.max(...xs)+9,bottom=Math.max(...ys)+15;
  return {x,y,width:right-x,height:bottom-y,cx:(x+right)/2,cy:(y+bottom)/2,side:0};
}
function drawCoverScene() {
  const edge=coverMotion?coverMotion.edge:closedFlipMotion?(closedFlipMotion.progress<.5?closedFlipMotion.from:closedFlipMotion.to):closedEdge;
  const amount=coverMotion?coverMotion.amount:1,pose=coverPose(edge,amount);
  const {side,receiving,depthAlpha,translateX,translateY,points,stationary,layers,sx,sy,skew,tx,ty}=pose;
  ctx.save();
  if(closedFlipMotion){const squash=Math.max(.025,Math.abs(Math.cos(Math.PI*closedFlipMotion.progress)));ctx.translate(CX,0);ctx.scale(squash,1);ctx.translate(-CX,0);}
  ctx.translate(translateX,translateY);
  // The closed material skin replaces the actual open receiving board
  // only during the last narrow angle of the cover's travel. Keep its
  // lower board and paper edge on the same alpha, so neither is ever
  // visible as a detached strip beneath the real page block.
  const closedAlpha=smooth((amount-.95)/.05);
  if(closedAlpha>0) {
    ctx.save();ctx.globalAlpha=closedAlpha;
    const farImage=edge==='front'?assets.back:assets.front,bounds=opaqueBounds(farImage);
    quad(farImage,[{x:bounds.left,y:bounds.top},{x:bounds.right,y:bounds.top},
      {x:bounds.right,y:bounds.bottom},{x:bounds.left,y:bounds.bottom}],layers.farBoard);
    ctx.fillStyle='#d9a45d';path(layers.paper);ctx.fill();
    const paperBounds=opaqueBounds(assets.stack),paperInset=assets.stack.width*.018;
    quad(assets.stack,[{x:paperBounds.left+paperInset,y:paperBounds.top+3},{x:paperBounds.right-paperInset,y:paperBounds.top+3},
      {x:paperBounds.right-paperInset,y:paperBounds.bottom-3},{x:paperBounds.left+paperInset,y:paperBounds.bottom-3}],layers.paper);
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha=1-smooth((amount-.95)/.05);
  ctx.transform(sx,0,skew,sy,tx,ty);
  cover({x:receiving<0?0:512,y:0,w:512,h:565});
  cover({x:BOARD_SEAM,y:0,w:SPINE_END-BOARD_SEAM,h:565});paintBindingEndbands();
  const chain=resting(receiving,1),number=edge==='front'?0:pageCount-1;
  stacks(chain,receiving,1);mesh(chain,litViewport(number,chain,receiving),receiving);
  ctx.restore();
  // The binding is attached to the stationary hinge, not the free edge.
  if(amount>.5)drawClosedBinding(stationary,{...layers,depth:layers.depth*closedAlpha,visibility:layers.visibility*closedAlpha},side,amount);
  const outside=amount>=.5,faceSide=outside?-side:side;
  const image=outside?(edge==='front'?assets.front:assets.back):(edge==='front'?assets.insideFront:assets.insideBack);
  const bounds=outside?opaqueBounds(image):{left:0,top:0,right:image.width,bottom:image.height};
  const minU=bounds.left,maxU=bounds.right,u0=faceSide<0?maxU:minU,u1=faceSide<0?minU:maxU;
  quad(image,[{x:u0,y:bounds.top},{x:u1,y:bounds.top},{x:u1,y:bounds.bottom},{x:u0,y:bounds.bottom}],points);
  if(outside)paintCoverCustomization(edge,points);
  ctx.restore();
}

function bilerp(points,u,v) {
  const top={x:mix(points[0].x,points[1].x,u),y:mix(points[0].y,points[1].y,u)};
  const bottom={x:mix(points[3].x,points[2].x,u),y:mix(points[3].y,points[2].y,u)};
  return {x:mix(top.x,bottom.x,v),y:mix(top.y,bottom.y,v)};
}

function metalInk(){return bookContent.palette.metal==='silver'?'#dce6ee':'#f0cd82';}
function coverInk(shade=1,color=bookContent.palette.outside) {
  return `rgb(${[1,3,5].map(index=>Math.round(clamp(parseInt(color.slice(index,index+2),16)*shade,0,255))).join(',')})`;
}

function paintCoverCustomization(edge,points) {
  const cover=coverContent(edge),placement=cover.placement||'center';
  const title=String(cover.title||'').trim();
  const symbol=Number.isInteger(cover.symbol)?cover.symbol:-1;
  const titleV=placement==='top'?.25:placement==='bottom'?.76:.46;
  if(symbol>=0&&symbol<36) {
    const cell=assets.symbols.width/6,col=symbol%6,row=Math.floor(symbol/6),pad=cell*.045;
    const u0=.34,u1=.66,v0=title? (placement==='center'?.67:.47):.34,v1=title? v0+.25:.66;
    quad(assets.symbols,[{x:col*cell+pad,y:row*cell+pad},{x:(col+1)*cell-pad,y:row*cell+pad},
      {x:(col+1)*cell-pad,y:(row+1)*cell-pad},{x:col*cell+pad,y:(row+1)*cell-pad}],
      [bilerp(points,u0,v0),bilerp(points,u1,v0),bilerp(points,u1,v1),bilerp(points,u0,v1)]);
  }
  if(!title)return;
  const lettering=document.createElement('canvas');lettering.width=400;lettering.height=84;
  const pen=lettering.getContext('2d');
  const families={serif:'Georgia, serif',pixel:'monospace',script:'cursive'};
  let size=cover.font==='pixel'?31:cover.font==='script'?36:34;
  pen.textAlign='center';pen.textBaseline='middle';
  do {pen.font=`${size}px ${families[cover.font]||families.serif}`;if(pen.measureText(title).width<=370)break;size--;} while(size>14);
  pen.lineJoin='round';pen.strokeStyle='rgba(46,21,23,.95)';pen.lineWidth=4;pen.strokeText(title,200,43,370);
  pen.fillStyle=metalInk();pen.shadowColor=bookContent.palette.metal==='silver'?'#414a55':'#6d351e';pen.shadowBlur=4;pen.fillText(title,200,43,370);
  const v0=titleV-.085,v1=titleV+.085,u0=.13,u1=.87;
  quad(lettering,[{x:0,y:0},{x:400,y:0},{x:400,y:84},{x:0,y:84}],
    [bilerp(points,u0,v0),bilerp(points,u1,v0),bilerp(points,u1,v1),bilerp(points,u0,v1)]);
}

function sampleChain(chain,u) {
  const f=clamp(u)*SEGMENTS,i=Math.min(SEGMENTS-1,Math.floor(f)),t=f-i;
  return {x:mix(chain[i].x,chain[i+1].x,t),z:mix(chain[i].z,chain[i+1].z,t),u,sheet:chain[i].sheet};
}

function sampleItemChain(chain,u) {
  if(u>=0&&u<=1)return sampleChain(chain,u);
  const a=u<0?chain[0]:chain[SEGMENTS-1],b=u<0?chain[1]:chain[SEGMENTS];
  const t=(u-a.u)/(b.u-a.u);
  return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),u,sheet:a.sheet};
}

function pageAt(point) {
  const hinge=CX+bookState().shift,side=point.x>hinge?1:-1,number=side>0?spread*2:spread*2-1;
  const atFrontInside=side<0&&spread===0,atBackInside=side>0&&spread===spreadCount()-1;
  const cover=atFrontInside||atBackInside;
  const pageNumber=atFrontInside?-1:atBackInside?pageCount:number;
  if(point.y<TOP-85||point.y>(cover?BOTTOM+60:BOTTOM+18))return null;
  const distance=Math.abs(point.x-hinge);
  if(distance<(cover?24:8)||distance>(cover?472:PAGE_W+18))return null;
  if(!cover&&(pageNumber<0||pageNumber>=pageCount))return null;
  return {side,number:pageNumber,cover};
}
function pageGrabCoordinates(pointer,side){
  const amount=side<0?spread/(spreadCount()-1):1-spread/(spreadCount()-1),chain=resting(side,amount);
  let u=.75,v=.5;
  // Invert the displayed, curved page rather than using the canvas rectangle:
  // this also works with portrait trims, zoom and an uneven page block.
  for(let n=0;n<10;n++){
    const q=project(sampleChain(chain,u),v),a=project(sampleChain(chain,Math.min(.9999,u+.001)),v),b=project(sampleChain(chain,u),v+.001);
    const ax=(a.x-q.x)/.001,ay=(a.y-q.y)/.001,bx=(b.x-q.x)/.001,by=(b.y-q.y)/.001,det=ax*by-ay*bx;
    if(Math.abs(det)<.001)break;
    u=clamp(u+((pointer.x-q.x)*by-(pointer.y-q.y)*bx)/det,.025,.998);
    v=clamp(v+(ax*(pointer.y-q.y)-ay*(pointer.x-q.x))/det,0,1);
  }
  return {u,v};
}
function updateManualPageTurn(pointer){
  const grab=motion.grab;if(!grab)return;
  const now=performance.now(),dt=Math.max(16,now-(grab.lastTime||now));
  const velocity=clamp((pointer.x-(grab.lastX??pointer.x))*grab.direction/dt,-1,1);
  grab.lag=mix(grab.lag||0,velocity*.1,.3);grab.lastTime=now;grab.lastX=pointer.x;
  // The hand may pull just beyond the trim for a natural overhang, but a
  // generous off-page target made the sheet stand taller than the book.
  grab.hand={x:pointer.x,y:clamp(pointer.y,TOP-24,BOTTOM+14)};
  // Vertical movement tilts the rolling bend and shifts its free material.
  // Both terms fade at the flat endpoints and share the release envelope.
  if(grab.originY===undefined)grab.originY=drag?.y??pointer.y;
  const verticalPull=pointer.y-grab.originY;
  grab.diagonal=clamp(verticalPull/450,-.12,.12);
  grab.pitch=clamp(verticalPull/320,-.18,.18);
  // Horizontal progress is solved on that same diagonal surface.
  let low=0,high=1;
  for(let i=0;i<15;i++){
    const mid=(low+high)/2;
    motion.progress=mid;
    const q=project(sampleChain(turnChain(motion.direction,mid),grab.u),grab.v);
    if((q.x-grab.hand.x)*motion.direction>0)low=mid;else high=mid;
  }
  motion.progress=(low+high)/2;
  const chain=turnChain(motion.direction,motion.progress),held=project(sampleChain(chain,grab.u),grab.v);
  grab.resistance=Math.hypot(held.x-grab.hand.x,held.y-grab.hand.y);
}

 function registerReadOnlyContents(n,chain,side){
   const data=bookPage(n),rows=data.tocLayout||data.tocRows;if(!rows?.length)return;
   const step=Math.min(19,254/rows.length);
   rows.forEach((row,i)=>{
      const x=row.x??38+(row.depth||0)*10,y=row.y??76+i*step,w=row.w??(361-x),h=row.h??step;
      const pts=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([a,b])=>project(sampleChain(chain,side<0?1-a/PAGE_W:a/PAGE_W),b/PAGE_H));
      const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y);tocHitAreas.push({target:row.target,x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)});
   });
 }

 function focusSideFor(page=bookmarkPage,atSpread=spread){return page===atSpread*2?1:-1;}
 function leafFrame(side){
   const amount=side<0?spread/(spreadCount()-1):1-spread/(spreadCount()-1),chain=resting(side,clamp(amount));
   const outer=side<0?0:1024,seam=side<0?SPINE_END:BOARD_SEAM;
   const pts=[coverPoint(outer,0),coverPoint(outer,565),coverPoint(seam,0),coverPoint(seam,565),
     ...chain.map(q=>project(q,0)),...chain.map(q=>project(q,1))];
   const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y);
   // Keep the bevel, paper block and a small margin around the selected leaf.
   const left=Math.min(...xs)-7,right=Math.max(...xs)+7,top=Math.min(...ys)-3,bottom=Math.max(...ys)+20;
   return {x:left,y:top,width:right-left,height:bottom-top,cx:(left+right)/2,cy:(top+bottom)/2,side};
 }
 function focusBounds(){
   if(coverMotion||closedEdge)return coverSceneBounds();
   const side=focusSideFor(),a=leafFrame(side);
   if(!motion&&!focusShift)return a;
   const targetSide=motion?-motion.direction:focusSideFor(focusShift.to),b=leafFrame(targetSide),t=sine(motion?.progress??focusShift?.progress??0);
   const cx=mix(a.cx,b.cx,t),cy=mix(a.cy,b.cy,t),width=Math.max(a.width,b.width),height=Math.max(a.height,b.height);
   return {x:cx-width/2,y:cy-height/2,width,height,cx,cy,side:t<.5?a.side:b.side};
 }
 function wholeBounds(){
   if(coverMotion||closedEdge)return coverSceneBounds();
   const a=leafFrame(-1),b=leafFrame(1);
   let left=Math.min(a.x,b.x),right=Math.max(a.x+a.width,b.x+b.width);
   // The opaque cover/paper occupies a tighter, known region than the
   // transparent 1000x680 material canvas. Keep a small shadow margin.
   let top=Math.min(a.y,b.y)+5,bottom=Math.max(a.y+a.height,b.y+b.height)-9;
   if(motion){const chain=turnChain(motion.direction,motion.progress);
     for(let u=0;u<=16;u++)for(let v=0;v<=8;v++){
       const q=project(sampleChain(chain,u/16),v/8);
       left=Math.min(left,q.x-9);right=Math.max(right,q.x+9);top=Math.min(top,q.y-10);bottom=Math.max(bottom,q.y+10);
     }
   }
   return {x:left,y:top,width:right-left,height:bottom-top,cx:(left+right)/2,cy:(top+bottom)/2};
 }
 function clipFocusedLeaf(){
   // Include the complete selected board and flexible spine. The boundary
   // now falls at the opposite board joint, not across the selected leaf.
   const side=focusSideFor(),seam=side<0?SPINE_END:BOARD_SEAM;
   const top=coverPoint(seam,0),bottom=coverPoint(seam,565),edge=side>0?W+100:-100;
   path([{x:top.x,y:-100},top,bottom,{x:bottom.x,y:H+100},{x:edge,y:H+100},{x:edge,y:-100}]);ctx.clip();
 }
 function paintRibbon(chain,side,hidden=false){
   // Same material-coordinate edge mount used for Pixel Book inserts. A
   // hidden mark follows its real depth in the stack, not screen position.
   const u=.24,wide=.045,v=hidden?1.005:.925;
   const a=project(sampleChain(chain,u),v),c=project(sampleChain(chain,u+wide),v);
   const b={x:a.x+side*1.5,y:a.y+(hidden?22:50)},d={x:c.x+side*1.5,y:c.y+(hidden?22:50)};
   const tip={x:(b.x+d.x)/2,y:(b.y+d.y)/2-5},g=ctx.createLinearGradient(a.x,a.y,c.x,c.y);
   g.addColorStop(0,'#4c1e2d');g.addColorStop(.32,'#a6424d');g.addColorStop(.70,'#84303e');g.addColorStop(1,'#4e1a29');
   ctx.save();ctx.shadowColor='#21141588';ctx.shadowOffsetY=2;ctx.shadowBlur=2;ctx.fillStyle=g;path([a,c,d,tip,b]);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.strokeStyle='#d1a24f';ctx.lineWidth=.75;ctx.stroke();
   ctx.strokeStyle='#ecbf70';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(mix(a.x,c.x,.22),mix(a.y,c.y,.22)+2);ctx.lineTo(mix(b.x,d.x,.22),mix(b.y,d.y,.22)-5);ctx.moveTo(mix(a.x,c.x,.78),mix(a.y,c.y,.78)+2);ctx.lineTo(mix(b.x,d.x,.78),mix(b.y,d.y,.78)-5);ctx.stroke();ctx.restore();
   const xs=[a.x,c.x,b.x,d.x],ys=[a.y,c.y,b.y,d.y];ribbonHit={x:Math.min(...xs)-5,y:Math.min(...ys)-4,w:Math.max(...xs)-Math.min(...xs)+10,h:Math.max(...ys)-Math.min(...ys)+8};
 }
 function ribbonAt(event){if(!ribbonHit||motion||coverMotion||focusShift)return false;const p=grabPoint(event),b=ribbonHit;return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;}
 function activateBookmark(event){if(!ribbonAt(event))return false;if(Number.isInteger(edgeBookmark)&&edgeBookmark!==bookmarkPage)jump(edgeBookmark);return true;}
 function notifyView(){
   onDraw?.({turning:!!motion||!!focusShift||!!coverMotion,coverTurning:!!coverMotion,coverAmount:coverMotion?.amount??(closedEdge?1:0),progress:motion?.progress??focusShift?.progress??0,spread,
     focusBounds:focusBounds(),wholeBounds:wholeBounds(),backend:lastRender.backend,triangles:lastRender.triangles});
 }
 function draw(){
   if(!loaded||!active)return;
   tocHitAreas=[];ribbonHit=null;paperSurfaceFrame=false;
   ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
   ctx.clearRect(0,0,W,H);ctx.imageSmoothingEnabled=false;
   if(appliedPaletteKey!==JSON.stringify(bookContent.palette))applyBookPalette(false);
   const focused=focusMode&&!motion&&!focusShift&&!coverMotion&&!closedEdge;
   ctx.save();if(focused)clipFocusedLeaf();
   ctx.save();ctx.fillStyle='rgba(0,0,0,.40)';ctx.shadowColor='#000a';ctx.shadowBlur=12;
   const half=focused?leafFrame(focusSideFor()):null;
   ctx.beginPath();ctx.ellipse(half?half.cx:500,594,half?half.width*.44:(closedEdge?220:430)*bookWidthScale(),23,0,0,Math.PI*2);ctx.fill();ctx.restore();
   if(coverMotion||closedEdge){drawCoverScene();ctx.restore();notifyView();return;}
   cover();paintBindingEndbands();
   const p=motion?motion.progress:0,fractional=spread+turningDistance()*sine(p);
   const left=resting(-1,clamp(fractional/(spreadCount()-1))),right=resting(1,clamp(1-fractional/(spreadCount()-1)));
   let leftNumber=spread*2-1,rightNumber=spread*2;
   if(motion){if(motion.direction===1)rightNumber=turnDestination()*2;else leftNumber=turnDestination()*2-1;}
   if(leftNumber<0)drawInside(-1);if(rightNumber>=pageCount)drawInside(1);
   if(leftNumber>=0&&(!focused||focusSideFor()<0))stacks(left,-1,clamp(fractional/(spreadCount()-1)),leftNumber);
   if(rightNumber<pageCount&&(!focused||focusSideFor()>0))stacks(right,1,clamp(1-fractional/(spreadCount()-1)),rightNumber);
   if(leftNumber>=0&&(!focused||focusSideFor()<0)){mesh(left,litViewport(leftNumber,left,-1),-1);registerReadOnlyContents(leftNumber,left,-1);}
   if(rightNumber<pageCount&&(!focused||focusSideFor()>0)){mesh(right,litViewport(rightNumber,right,1),1);registerReadOnlyContents(rightNumber,right,1);}
   if(motion){
      const chain=turnChain(motion.direction,motion.progress);
      castShadowFallback(chain,left);castShadowFallback(chain,right);
      const front=motion.direction===1?spread*2:spread*2-1,back=motion.direction===1?turnDestination()*2-1:turnDestination()*2;
      mesh(chain,viewport(front),motion.direction,0,viewport(back));
      if(paperSurfaceFrame){const renderer=paperRenderer();renderer.composite(ctx);lastRender={...renderer.stats,turns:lastRender.turns||0};paperSurfaceFrame=false;}
   }
   // The board is already behind the page block. Do not repaint its lower rim across the sewn paper edge.
   if(leftNumber<0)redrawInsideCorner(-1);if(rightNumber>=pageCount)redrawInsideCorner(1);
   if(!motion&&!focusShift){
     const mark=Number.isInteger(edgeBookmark)?edgeBookmark:bookmarkPage;
     const markedSide=mark===leftNumber?-1:mark===rightNumber?1:mark<spread*2?-1:1;
     const side=focused?focusSideFor():markedSide;
     const top=side<0?left:right,visible=mark===(side<0?leftNumber:rightNumber);
     if(visible)paintRibbon(top,side);
     else if(Number.isInteger(edgeBookmark)){
       const load=side<0?fractional/(spreadCount()-1):1-fractional/(spreadCount()-1),leaf=Math.floor(mark/2),leaves=pageCount/2;
       const fraction=side<0?clamp((leaf+.5)/Math.max(1,spread)):clamp((leaves-leaf-.5)/Math.max(1,leaves-spread));
       const depth=pageBlockDepth(load),book=bookState(),fore=side*(depth*.30+Math.max(0,side*(book.coverShift-book.shift)));
       const chain=top.map(p=>({...p,x:p.x+fore*(1-fraction)*p.u,z:elevationZ(pageElevation(p.z)-layerDepth(load,p.u)*(1-fraction))}));
       paintRibbon(chain,side,true);
     }
   }
   ctx.restore();notifyView();
 }
 function state(){return {page:bookmarkPage,visibleStart:Math.min(Math.max(0,readingPageCount()-1),Math.max(0,spread*2-1)),visibleEnd:Math.min(readingPageCount()-1,spread*2),atStart:spread===0,atEnd:spread>=spreadCount()-1,closed:closedEdge,trimWidth:Math.min(.98,(coverPoint(1024,565).x-coverPoint(0,565).x)/1000+.04),turning:!!motion||!!coverMotion||!!focusShift,coverTurning:!!coverMotion,coverAmount:coverMotion?.amount??(closedEdge?1:0),spread,focusBounds:focusBounds(),wholeBounds:wholeBounds(),focusMode,progress:motion?.progress??focusShift?.progress??0,stats:{...lastRender}};}
 function publish(){onState?.(state());}
 function finish(commit){
   if(!motion)return;
   if(commit){const target=motion.targetPage;spread=turnDestination();bookmarkPage=Number.isInteger(target)?target:userPage();lastRender.turns=(lastRender.turns||0)+1;}
   motion=null;raf=0;draw();publish();
   if(commit)onPageChange?.(bookmarkPage);
   if(queuedTurns.length){const d=queuedTurns.shift();begin(d);}
 }
 function settle(commit=true){
   if(!motion)return;
   for(const n of [spread*2-1,spread*2,turnDestination()*2-1,turnDestination()*2])if(n>=0&&n<pageCount)viewport(n);
   const start=motion.progress,target=commit?1:0,duration=Math.max(120,520*Math.max(.17,Math.abs(target-start))*(motion.grab?1.26:1));
   let time=null;const frame=now=>{
      if(!active||!motion)return;
      if(time===null)time=now;
      const t=clamp((now-time)/duration),travel=smooth(t);
      if(motion.grab)motion.grab.release=1-smooth(t);
      motion.progress=mix(start,target,travel);draw();
      if(t<1)raf=requestAnimationFrame(frame);else finish(commit);
   };
   raf=requestAnimationFrame(frame);
 }
 function animateCover(edge,closing){
   if(motion||coverMotion||!loaded)return false;
   let time=null;coverMotion={edge,amount:closing?0:1};
   const frame=now=>{if(!active||!coverMotion)return;if(time===null)time=now;const t=clamp((now-time)/440);coverMotion.amount=closing?sine(t):1-sine(t);draw();if(t<1)raf=requestAnimationFrame(frame);else{coverMotion=null;closedEdge=closing?edge:null;raf=0;if(!closing&&coverReturnPage!==null){spread=clamp(Math.ceil(coverReturnPage/2),0,spreadCount()-1);coverReturnPage=null;}draw();publish();}};
   raf=requestAnimationFrame(frame);return true;
 }
 function begin(direction,manual=false){
   if(!loaded||coverMotion||focusShift)return false;
   if(motion){if(!manual&&queuedTurns.length<4)queuedTurns.push(direction);return !manual;}
   if(closedEdge){if(closedEdge==='front'&&direction<0||closedEdge==='back'&&direction>0)return false;return animateCover(closedEdge,false);}
   if(spread===0&&direction<0)return animateCover('front',true);
   if(spread===spreadCount()-1&&direction>0)return animateCover('back',true);
   if(spread+direction<0||spread+direction>=spreadCount())return false;
   motion={direction,progress:0};if(!manual)settle(true);return true;
 }
 function jump(page,notify=true){
   if(!record)return false;
   if(raf)cancelAnimationFrame(raf);raf=0;motion=null;coverMotion=null;closedEdge=null;coverReturnPage=null;focusShift=null;drag=null;queuedTurns=[];
   const n=clamp(Math.floor(Number(page)||0),0,readingPageCount()-1);bookmarkPage=n;spread=clamp(Math.ceil(n/2),0,spreadCount()-1);draw();publish();
   if(notify)onPageChange?.(n);return true;
 }
 function grabPoint(event){const r=canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*W/r.width,y:(event.clientY-r.top)*H/r.height};}
 function down(e){
   if(!loaded||!active||focusMode||e.button!==0)return;
   if(closedEdge){animateCover(closedEdge,false);e.preventDefault();return;}
   if(motion||coverMotion)return;
   if(activateBookmark(e)){e.preventDefault();return;}
   const p=grabPoint(e),toc=tocHitAreas.find(a=>p.x>=a.x&&p.x<=a.x+a.w&&p.y>=a.y&&p.y<=a.y+a.h);
   if(toc){jump(toc.target);e.preventDefault();return;}
   const leaf=pageAt(p);if(!leaf||Math.abs(p.x-pageBindingAnchor(.5).x)<65)return;
   if(leaf.cover){if((leaf.side<0&&spread===0)||(leaf.side>0&&spread===spreadCount()-1))animateCover(leaf.side<0?'front':'back',true);return;}
   if(!begin(leaf.side,true)||!motion)return;
   motion.grab={...pageGrabCoordinates(p,leaf.side),direction:leaf.side,release:1,originY:p.y,lastX:p.x,lastTime:performance.now()};
   drag={x:p.x,y:p.y,direction:leaf.side,moved:false,pointerId:e.pointerId};
   canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor='grabbing';e.preventDefault();
 }
 function move(e){if(!drag||!motion)return;const p=grabPoint(e),delta=(drag.x-p.x)*drag.direction;if(Math.hypot(delta,p.y-drag.y)>5)drag.moved=true;if(!drag.moved)return;updateManualPageTurn(p);draw();e.preventDefault();}
 function up(e){if(!drag||!motion)return;const g=motion.grab,chain=g?turnChain(motion.direction,motion.progress):null,held=g?project(sampleChain(chain,g.u),g.v):null;const crossed=held&&motion.direction*(held.x-pageBindingAnchor(g?.v??.5).x)<-6;
   const commit=!drag.moved||crossed||motion.progress+clamp(g?.lag??0,-.12,.12)*.5>.48;if(!drag.moved)delete motion.grab;drag=null;canvas.style.cursor='grab';settle(commit);e.preventDefault();}
 function cancel(){if(drag&&motion){drag=null;canvas.style.cursor='grab';settle(false);}}
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',cancel);
 async function open(data,page=0){
    const token=++request;active=true;loaded=false;record=data;
    pageCount=Math.max(2,Math.ceil(data.pages.length/2)*2);bookmarkPage=clamp(Math.floor(Number(page)||0),0,data.pages.length-1);spread=clamp(Math.ceil(page/2),0,spreadCount()-1);bookContent={palette:{outside:data.coverColor||'#9b382d',inside:'#b59b62',metal:'gold'}};
    try{if(data.layoutVersion)await loadPrintFont();Object.assign(baseAssets,await loadMaterials());if(!active||token!==request)return false;
       Object.assign(assets,baseAssets);
       canvas.width=1500;canvas.height=1020;
       loaded=true;applyBookPalette(false);draw();publish();return true;
    }catch(e){if(active&&token===request)onError?.(e.message);return false;}
 }
 function destroy(){
   active=false;loaded=false;request++;if(raf)cancelAnimationFrame(raf);raf=0;motion=null;coverMotion=null;focusShift=null;drag=null;queuedTurns=[];
   canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',cancel);
   for(const renderer of [paperSurfaceRenderer]){if(renderer?.gl)renderer.gl.getExtension('WEBGL_lose_context')?.loseContext();}
   textures.clear();shadedTextures.clear();images.clear();measuredWordWidths.clear();
 }

 function setFocusMode(value){
   const next=!!value;if(next===focusMode)return false;
   focusMode=next;
   if(!loaded)return true;
   // A resize never edits the saved page. Stop a transient camera-only slide
   // if changing orientation, then redraw the same physical spread.
   if(focusShift){if(raf)cancelAnimationFrame(raf);raf=0;focusShift=null;}
   draw();publish();return true;
 }
 function turnPage(direction){
   if(!loaded||motion||coverMotion||focusShift)return false;
   if(closedEdge)return begin(direction);
   const target=bookmarkPage+Math.sign(direction);
   if(target<0||target>=readingPageCount())return false;
   const targetSpread=Math.ceil(target/2);
   if(targetSpread!==spread){
     motion={direction:Math.sign(targetSpread-spread),targetPage:target,progress:0};
     settle(true);return true;
   }
   if(!focusMode){bookmarkPage=target;draw();publish();onPageChange?.(target);return true;}
   focusShift={to:target,progress:0};draw();
   let start=null;const frame=now=>{
     if(!active||!focusShift)return;
     if(start===null)start=now;const t=clamp((now-start)/210);
     focusShift.progress=t;notifyView();
     if(t<1)raf=requestAnimationFrame(frame);
     else{bookmarkPage=focusShift.to;focusShift=null;raf=0;draw();publish();onPageChange?.(bookmarkPage);}
   };
   raf=requestAnimationFrame(frame);return true;
 }
 return {open,jump,turn:begin,turnPage,setFocusMode,destroy,state,draw,activateBookmark,setBookmark(page){edgeBookmark=Number.isInteger(page)?clamp(page,0,readingPageCount()-1):null;draw();},showCover(){if(!loaded||motion||coverMotion||focusShift||closedEdge)return false;coverReturnPage=bookmarkPage;spread=0;return animateCover('front',true);}};
}
