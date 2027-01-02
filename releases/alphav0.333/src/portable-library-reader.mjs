import {createPhysicalBook} from './portable-physical-book.mjs';
import {PORTABLE_LIBRARY_BOOKS,portableLibraryBook} from './portable-library-catalog.mjs';
export {PORTABLE_LIBRARY_BOOKS,portableLibraryBook};
const base = new URL('../assets/portable-library/',import.meta.url);
const cached = new Map();
export async function loadPortableLibraryBook(id) {
  const meta=portableLibraryBook(id);
  if(!meta)throw Error('Unknown library book');
  if(cached.has(meta.id))return cached.get(meta.id);
  const res=await fetch(new URL(meta.id+'.reading.json',base));
  if(!res.ok)throw Error('This edition is unavailable');
  const record=await res.json();
  if(record.id!==meta.id||record.sourcePageCount!==meta.pageCount||record.pages?.length!==record.pageCount)throw Error('This edition is incomplete');
  cached.set(meta.id,record);
  // Keep just the most recent two editions; artwork decodes only for open leaves.
  while(cached.size>2)cached.delete(cached.keys().next().value);
  return record;
}
const element=(tag,cls='',text='')=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(text)n.textContent=text;
  return n;
};
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
// Exact landscape H700 profile; normal desktop/mobile/split layouts retain
// their original chrome and page count. Also used by HeroUI's outer reader.
export function handheldReaderChrome(w,h,profile=globalThis.wildboundHandheld){
  return profile?.enabled===true&&w>=650&&w<=760&&h>=390&&h<=520&&w>h;
}
const button=(caption,action,cls='')=>{
  const n=element('button',cls,caption);n.type='button';n.addEventListener('click',action);return n;
};
const glyphs={bat:'◆',lightning:'ϟ',mirror:'◇',star:'✦',laurel:'❧',hourglass:'⧖',quill:'❧',flower:'✿',rose:'❀',flame:'♢'};
let readerCount=0,narrationOwner=null;
const defaultButtons={next:'Next',prev:'Previous',contents:'Contents',close:'Close book'};
function appendProse(parent,p,chapter) {
  let text=p.body??p.text??'',removedWords=0;
  if(chapter) {
    const start=text.trimStart();
    if(start.slice(0,chapter.length).toLowerCase()===chapter.toLowerCase()&&(!start.slice(chapter.length)||/^\s/.test(start.slice(chapter.length,chapter.length+1)))){text=start.slice(chapter.length).trimStart();removedWords=chapter.split(/\s+/).length;}
  }
  if(p.preserveLines) {
    if(text)parent.append(element('div','plr-verse',text));
    return;
  }
  // Pixel Book's imported paragraph-start indexes preserve the original prose
  // structure rather than reusing PDF line-wrap artefacts as new paragraphs.
  if(p.paragraphStarts?.length&&text.trim()) {
    const words=text.trim().split(/\s+/),bounds=[0,...p.paragraphStarts.map(i=>i-removedWords).filter(i=>Number.isInteger(i)&&i>0&&i<words.length),words.length];
    [...new Set(bounds)].sort((a,b)=>a-b).forEach((start,i,all)=>{
      if(i+1<all.length)parent.append(element('p','',words.slice(start,all[i+1]).join(' ')));
    });
  } else if(text.trim()) {
    for(const part of text.trim().split(/\n\s*\n/))parent.append(element('p','',part.replace(/\s*\n\s*/g,' ')));
  }
}
function pageLeaf(record,index,jump,showBlankNote=false) {
  const leaf=element('article','plr-leaf');
  if(!record.pages[index]){leaf.classList.add('plr-blank');return leaf;}
  leaf.dataset.page=String(index);
  const p=record.pages[index],body=element('div','plr-page-body');
  const header=element('div','plr-page-heading',record.title);
  leaf.append(header,body,element('div','plr-folio',String(index+1)));
  if(p.role==='title'&&p.titlePage){
    leaf.classList.add('plr-title-leaf');
    const title=element('div','plr-title-content');
    title.append(element('div','plr-title-ornament','✦'),element('h3','',p.titlePage.title),element('div','plr-author',p.titlePage.author||record.author),element('div','plr-title-ornament','❧'));
    body.append(title);
    return leaf;
  }
  if(p.role==='contents'&&p.tocRows) {
    body.append(element('h3','plr-chapter',p.tocTitle||'Contents'));
    for(const row of p.tocRows) {
      const item=button(row.label,()=>jump(row.target),'plr-toc-row');item.style.paddingInlineStart=(.4+(row.depth||0)*.5)+'em';
      item.append(element('span','plr-toc-folio',String(row.folio??row.target+1)));
      body.append(item);
    }
    return leaf;
  }
  const chapter=p.chapterOpening||record.contents?.find(c=>c.page===index)?.label;
  if(chapter)body.append(element('h3','plr-chapter',chapter));
  if(p.sourceFigures?.length) {
    body.classList.toggle('plr-art-only',!(p.body??p.text??'').trim());
    for(const figure of p.sourceFigures) {
      const art=element('figure','plr-illustration');
      const image=element('img');image.src=new URL(figure.src,base);image.alt=figure.alt||record.title+' illustration';
      image.loading='lazy';image.decoding='async';
      if(figure.width&&figure.height){image.width=figure.width;image.height=figure.height;}
      art.append(image);body.append(art);
    }
  }
  appendProse(body,p,chapter);
  if(showBlankNote&&!body.children.length){
    const empty=element('div','plr-empty-leaf-note');
    empty.append(element('strong','','Blank page in the original edition'),element('small','','Turn to the next page to continue.'));
    body.append(empty);
  }
  return leaf;
}
export function createPortableLibraryReader({container=document.body,onClose,onPageChange,loadBook=loadPortableLibraryBook,focusOnOpen=true,mode:initialMode='book',onModeChange}={}) {
  const root=element('section','plr-reader');
  root.id='portable-library-reader-'+(++readerCount);
  root.dataset.portableLibraryReader='true';
  root.hidden=true;root.tabIndex=0;
  root.setAttribute('role','region');root.setAttribute('aria-label','Portable library book');
  const header=element('header','plr-head'),cover=element('div','plr-cover-medallion'),heading=element('div','plr-heading'),title=element('h2'),author=element('div','plr-subtitle'),closeButton=button('×',()=>close(),'plr-close');
  closeButton.setAttribute('aria-label',defaultButtons.close);
  const modeButton=button('E-reader',()=>setMode(mode==='book'?'ereader':'book'),'plr-mode-toggle');modeButton.title='View mode (View / Select)';
  heading.append(title,author);header.append(cover,heading,modeButton,closeButton);
  const stage=element('div','plr-stage'),spread=element('div','plr-spread'),status=element('div','plr-state'),contentsPane=element('section','plr-contents');
  status.setAttribute('role','status');contentsPane.hidden=true;
  const physicalView=element('div','plr-physical-view'),physicalInner=element('div','plr-physical-inner'),physicalCanvas=element('canvas','plr-physical-canvas');physicalCanvas.width=1500;physicalCanvas.height=1020;physicalCanvas.setAttribute('aria-label','A physical book; drag a page corner to turn');
  physicalInner.append(physicalCanvas);physicalView.append(physicalInner);physicalView.hidden=true;
  const minus=button('−',()=>zoomBy(-.25),'plr-zoom-minus'),plus=button('+',()=>zoomBy(.25),'plr-zoom-plus'),pan=button('Pan',()=>togglePan(),'plr-pan'),reset=button('Fit',()=>setZoom(1),'plr-fit'),coverView=button('Cover',()=>physical?.showCover(),'plr-show-cover');minus.setAttribute('aria-label','Zoom out');plus.setAttribute('aria-label','Zoom in');
  coverView.title='Cover (X)';minus.title='Zoom out (LT)';plus.title='Zoom in (RT)';reset.title='Fit (right stick click)';pan.title='Pan with mouse or right stick';const physicalTools=element('div','plr-physical-tools');physicalTools.append(coverView,minus,plus,pan,reset);physicalTools.hidden=true;
  stage.append(spread,physicalView,status,contentsPane,physicalTools);
  const footer=element('footer','plr-footer'),prev=button('‹ Previous',()=>move(-1),'plr-control'),toc=button('Contents',()=>toggleContents(),'plr-control'),pageLabel=element('span','plr-page-label'),next=button('Next ›',()=>move(1),'plr-control');
  pageLabel.setAttribute('aria-live','polite');
  footer.append(prev,toc,pageLabel,next);
  const help=element('div','plr-help','Left / Right · Turn page  •  Up / Down · Read  •  Contents · Y / X  •  Back · Close');
  root.append(header,stage,footer,help);container.append(root);
  let active=false,record=null,selected=null,index=0,single=false,tocOpen=false,chapterCursor=0,request=0;
  let padFocus=null,padActive=false,triggerState=[{held:false,next:0},{held:false,next:0}],ereaderZoom=1,modeChoice=null,manualFocus=false,jumpOpen=false,jumpPage=0,jumpInput,jumpBox,focusChoice,readChoice,speedChoice,voiceChoice,voiceIndex=0,narrationSpeed=1,speaking=false,paused=false,speech=null;
  const speechVoices=()=>window.speechSynthesis?.getVoices().filter(v=>v.localService)||[];
  let localPageChange,localClose,localModeChange,localBookmarkChange,markedPage=null,markButton,returnMarkButton,axisX=0,axisY=0,priorButtons=[],blurResize,resizeTimer;
  let mode=initialMode==='ereader'?'ereader':'book',physical=null,zoom=1,panOn=false,panDrag=null,physicalToken=0,pageFocus=false,focusPanX=0,focusPanY=0,focusScale=0,focusZoom=1,gesture=null,pinch=null;
  const pointers=new Map();
  const padHelp='Up: view mode | Down: controls | LB/RB: pages | LT/RT: zoom | Y: tools | B: back/close';
  const readerHelp=help.textContent,physicalHelp='Drag a page corner · L / R turn · LT / RT zoom · Right stick pan · View mode · B close';
  const compactChrome=()=>root.classList.contains('plr-h700-compact');
  function syncHandheldChrome(){
    const compact=handheldReaderChrome(root.clientWidth,root.clientHeight);
    root.classList.toggle('plr-h700-compact',compact);
    return compact;
  }
  const wide=()=>root.clientWidth>=690&&!(mode==='ereader'&&compactChrome());
  const portraitPhysical=()=>root.clientWidth<690&&root.clientHeight>root.clientWidth*1.07;
  const portraitHelp='Swipe left or right · Pinch to zoom · Pan when zoomed';
  function refreshSize(){
    if(!active)return;
    const wasCompact=compactChrome(),compact=syncHandheldChrome(),isSingle=!wide();
    if(single!==isSingle||wasCompact!==compact){single=isSingle;if(mode==='ereader')render();}
    if(mode==='book'){syncPageFocus();fitPhysical();}else{updateHelp();fitEreader();}
  }
  if(typeof ResizeObserver!=='undefined') {
    blurResize=new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(refreshSize,0);});blurResize.observe(root);
  }
  function syncModeClass(){
    const real=mode==='book';syncHandheldChrome();single=!wide();if(!real){pageFocus=false;root.classList.remove('plr-page-focus');}root.classList.toggle('plr-physical-mode',real);root.classList.toggle('plr-one-page',!real&&single);root.dataset.readerMode=mode;
    modeButton.textContent=real?'E-reader':'Physical book';modeButton.setAttribute('aria-label',real?'Switch to E-reader':'Switch to physical book');
    // Only the physical view uses a unified bottom bar. E-reader keeps its
    // original navigation DOM and accessible controls.
    footer.append(physicalTools,help);coverView.hidden=pan.hidden=!real;
    syncZoomControls();updateHelp();
  }
  function stopPhysical(){
    physicalToken++;physical?.destroy();physical=null;physicalView.hidden=physicalTools.hidden=true;
    panDrag=null;panOn=false;gesture=pinch=null;pointers.clear();focusPanX=focusPanY=focusScale=0;physicalView.classList.remove('plr-panning');pan.setAttribute('aria-pressed','false');
  }

  function syncPageFocus(){
    const next=mode==='book'&&(portraitPhysical()||manualFocus);
    if(next!==pageFocus){
      pageFocus=next;root.classList.toggle('plr-page-focus',pageFocus);
      focusPanX=focusPanY=focusScale=0;gesture=pinch=null;pointers.clear();
      physical?.setFocusMode(pageFocus);
    }
    updateHelp();
  }
  function toggleFocus(){if(mode!=='book')return false;if(portraitPhysical())return false;manualFocus=!manualFocus;syncPageFocus();setZoom(1);return true;}
  function stopNarration(){if(narrationOwner===root){window.speechSynthesis?.cancel();narrationOwner=null;}speaking=paused=false;speech=null;}
  function speakPage(){if(!record||!active||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return false;
    const voices=speechVoices();if(!voices.length)return false;
    if(narrationOwner&&narrationOwner!==root)return false;
    const text=record.pages[index]?.body||record.pages[index]?.titlePage?.title;if(!text)return false;
    stopNarration();speech=new SpeechSynthesisUtterance(text);speech.voice=voices[voiceIndex%voices.length];speech.rate=narrationSpeed;
    speech.onend=speech.onerror=()=>{if(narrationOwner===root){narrationOwner=null;speaking=paused=false;speech=null;if(tocOpen)syncContents();}};
    narrationOwner=root;speaking=true;speechSynthesis.speak(speech);return true;
  }
  function toggleNarration(){if(speaking){if(paused){speechSynthesis.resume();paused=false;}else{speechSynthesis.pause();paused=true;}}else speakPage();syncContents();}
  function showJump(value=true){jumpOpen=!!value;jumpBox.hidden=!jumpOpen;if(jumpOpen){jumpPage=index+1;jumpInput.value=jumpPage;}else if(tocOpen)syncContents(true);}
  function jumpStep(amount){jumpPage=clamp(jumpPage+amount,1,record.pages.length);jumpInput.value=jumpPage;}
  function commitJump(){const n=clamp(Math.floor(Number(jumpInput.value)||1),1,record.pages.length);showJump(false);jump(n-1);}
  const sourcePage=leaf=>record?.pages?.[leaf]?.sourceRanges?.[0]?.page??leaf;
  const savedLeaf=(source,exact)=>Number.isInteger(exact)&&exact>=0&&exact<record.pages.length&&sourcePage(exact)===source?exact:record.firstSourcePage?.[source]??source;
  function notifyPage(){const visible=mode==='book'&&!pageFocus?(physical?.state()?.visibleEnd??index):mode==='ereader'&&!single?Math.min(record.pages.length-1,index+1):index;const lastSource=record.pages[visible]?.sourceRanges?.at(-1)?.page??sourcePage(visible);(localPageChange||onPageChange)?.(sourcePage(index),selected,{leaf:index,layout:record.layoutVersion||0,visible,seenSource:lastSource});}
  function labelPhysical(state){
    if(!record||!state)return;
    pageLabel.textContent=state.closed?'Cover':pageFocus?'Page '+(state.page+1)+' / '+record.pageCount:state.visibleStart===state.visibleEnd?'Page '+(state.visibleStart+1)+' / '+record.pageCount:'Pages '+(state.visibleStart+1)+'–'+(state.visibleEnd+1)+' / '+record.pageCount;
    prev.disabled=state.closed==='front'||pageFocus&&!state.closed&&state.page===0;
    next.disabled=state.closed==='back'||pageFocus&&!state.closed&&state.page===record.pageCount-1;repairPadFocus();
  }
  function fitPhysical(reposition=false,drawState=null){
    if(mode!=='book'||physicalView.hidden)return;
    const w=physicalView.clientWidth,h=physicalView.clientHeight;if(!w||!h)return;
    const state=drawState||physical?.state();
    if(pageFocus){
      physicalView.classList.remove('plr-fit-whole');
      const b=drawState?.focusBounds||state?.focusBounds||{cx:690,cy:380,width:360,height:510};
      const turning=drawState?.turning??state?.turning;
      const fit=Math.min(w/Math.max(1,b.width),h/Math.max(1,b.height))*.98;
      if(!turning||drawState?.coverTurning||state?.coverTurning||!focusScale||focusZoom!==zoom){focusScale=fit*zoom;focusZoom=zoom;}
      const scale=focusScale,width=1000*scale,height=680*scale;
      const dx=Math.max(0,(b.width*scale-w)/2+12),dy=Math.max(0,(b.height*scale-h)/2+12);
      if(zoom===1)focusPanX=focusPanY=0;
      else{focusPanX=clamp(focusPanX,-dx,dx);focusPanY=clamp(focusPanY,-dy,dy);}
      physicalInner.style.cssText='width:'+width+'px;height:'+height+'px;left:'+Math.round(w/2-b.cx*scale+focusPanX)+'px;top:'+Math.round(h/2-b.cy*scale+focusPanY)+'px;';
      physicalCanvas.style.width=width+'px';physicalCanvas.style.height=height+'px';physicalCanvas.style.marginTop='0';
      physicalView.scrollLeft=physicalView.scrollTop=0;
      return;
    }
    const bounds=state?.wholeBounds||{cx:500,cy:380,width:725,height:470};
    const fitted=Math.min(w/Math.max(1,bounds.width),h/Math.max(1,bounds.height))*.99,scale=fitted*zoom,canvasWidth=1000*scale,canvasHeight=680*scale;
    physicalView.classList.toggle('plr-fit-whole',zoom===1);
    if(zoom===1){
      physicalInner.style.cssText='width:'+canvasWidth+'px;height:'+canvasHeight+'px;left:'+Math.round(w/2-bounds.cx*scale)+'px;top:'+Math.round(h/2-bounds.cy*scale)+'px;';
      physicalView.scrollLeft=physicalView.scrollTop=0;
    }else{
      const x=physicalView.scrollWidth>0?(physicalView.scrollLeft+w/2)/physicalView.scrollWidth:bounds.cx/1000,y=physicalView.scrollHeight>0?(physicalView.scrollTop+h/2)/physicalView.scrollHeight:bounds.cy/680;
      physicalInner.style.cssText='width:'+canvasWidth+'px;height:'+canvasHeight+'px;margin:0 auto;';
      if(reposition){physicalView.scrollLeft=Math.max(0,x*physicalView.scrollWidth-w/2);physicalView.scrollTop=Math.max(0,y*physicalView.scrollHeight-h/2);}
    }
    physicalCanvas.style.width=canvasWidth+'px';physicalCanvas.style.height=canvasHeight+'px';physicalCanvas.style.marginTop='0';
  }
  function updateHelp(){
    // Existing positional actions, not new bindings. Correct physical
    // handheld labels while retaining desktop help.
    const h700=compactChrome();
    help.textContent=padActive&&h700?'↑ Mode · ↓ Controls · L1/R1 Page · L2/R2 Zoom · X Tools · A Back':padActive?padHelp:mode==='book'?(pageFocus?portraitHelp:physicalHelp):readerHelp;
    coverView.title=h700?'Cover (Y)':'Cover (X)';minus.title=h700?'Zoom out (L2)':'Zoom out (LT)';plus.title=h700?'Zoom in (R2)':'Zoom in (RT)';modeButton.title=h700?'View mode (Select / Start)':'View mode (View / Select)';
    root.dataset.padActive=String(padActive);
  }
  function activeZoom(){return mode==='book'?zoom:ereaderZoom;}
  function syncZoomControls(){
    const z=activeZoom();physicalView.classList.toggle('plr-zoomed',zoom>1);
    plus.disabled=z>=3;minus.disabled=z<=1;minus.textContent=mode==='ereader'?'A−':'−';plus.textContent=mode==='ereader'?'A+':'+';
    minus.setAttribute('aria-label',mode==='ereader'?'Decrease text size':'Zoom out');plus.setAttribute('aria-label',mode==='ereader'?'Increase text size':'Zoom in');
    reset.textContent=z===1?'Fit':Math.round(z*100)+'%';root.style.setProperty('--plr-ereader-zoom',String(ereaderZoom));root.style.setProperty('--plr-h700-text-size',Math.round(170*ereaderZoom)/10+'px');
    repairPadFocus();
  }
  function setZoom(value){
    const z=Math.round(clamp(value,1,3)*100)/100;
    if(mode==='ereader')ereaderZoom=z;
    else{zoom=z;physicalView.classList.toggle('plr-zoomed',zoom>1);fitPhysical(true);if(zoom===1&&panOn)togglePan(false);}
    syncZoomControls();
  }
  function zoomBy(delta){setZoom(activeZoom()+delta);}
  function togglePan(value=!panOn){panOn=!!value;physicalView.classList.toggle('plr-panning',panOn);pan.setAttribute('aria-pressed',String(panOn));return panOn;}
  function panBy(dx,dy){
    if(pageFocus){if(zoom>1){focusPanX-=dx;focusPanY-=dy;fitPhysical();}}
    else physicalView.scrollBy({left:dx,top:dy,behavior:'auto'});
  }
  function gesturesCapture(e){e.preventDefault();e.stopImmediatePropagation();}
  physicalView.addEventListener('pointerdown',e=>{
    if(mode!=='book')return;
    if(pageFocus){
      if(e.pointerType==='mouse'&&e.button!==0&&e.button!==1)return;
      const q={x:e.clientX,y:e.clientY,id:e.pointerId};
      pointers.set(e.pointerId,q);physicalView.setPointerCapture?.(e.pointerId);gesturesCapture(e);
      if(pointers.size>=2){const [a,b]=[...pointers.values()];gesture=null;pinch={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),zoom};return;}
      if(physical?.state()?.turning){gesture=null;return;}
      gesture={...q,lastX:q.x,lastY:q.y,pan:zoom>1||panOn||e.shiftKey||e.button===1};return;
    }
    if(!panOn&&!e.shiftKey&&e.button!==1)return;
    panDrag={id:e.pointerId,x:e.clientX,y:e.clientY,scrollX:physicalView.scrollLeft,scrollY:physicalView.scrollTop};physicalView.setPointerCapture?.(e.pointerId);gesturesCapture(e);
  },true);
  physicalView.addEventListener('pointermove',e=>{
    if(pageFocus&&pointers.has(e.pointerId)){
      const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,id:e.pointerId});gesturesCapture(e);
      if(pinch&&pointers.size>=2){const [a,b]=[...pointers.values()];setZoom(pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/pinch.distance);return;}
      if(!gesture||gesture.id!==e.pointerId)return;
      if(gesture.pan){panBy(old.x-e.clientX,old.y-e.clientY);}
      gesture.lastX=e.clientX;gesture.lastY=e.clientY;return;
    }
    if(!panDrag||e.pointerId!==panDrag.id)return;physicalView.scrollLeft=panDrag.scrollX+panDrag.x-e.clientX;physicalView.scrollTop=panDrag.scrollY+panDrag.y-e.clientY;gesturesCapture(e);
  },true);
  for(const event of ['pointerup','pointercancel'])physicalView.addEventListener(event,e=>{
    if(pageFocus&&pointers.has(e.pointerId)){
      pointers.delete(e.pointerId);gesturesCapture(e);
      if(pinch){if(pointers.size===0)pinch=null;gesture=null;return;}
      const current=gesture;gesture=null;
      if(event==='pointercancel'||!current||current.id!==e.pointerId||current.pan||zoom!==1)return;
      const dx=e.clientX-current.x,dy=e.clientY-current.y;
      if(Math.abs(dx)>=36&&Math.abs(dx)>Math.abs(dy)*1.25){move(dx<0?1:-1);return;}
      if(Math.hypot(dx,dy)<8){if(physical?.activateBookmark(e))return;if(physical?.state()?.closed)physical.turnPage(1);}
      return;
    }
    if(panDrag?.id===e.pointerId){panDrag=null;gesturesCapture(e);}
  },true);
  physicalView.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey){e.preventDefault();zoomBy(e.deltaY<0?.25:-.25);}
    else if(pageFocus&&zoom>1){e.preventDefault();panBy(e.deltaX,e.deltaY);}
  },{passive:false});
  spread.addEventListener('wheel',e=>{if(mode==='ereader'&&(e.ctrlKey||e.metaKey)){e.preventDefault();zoomBy(e.deltaY<0?.25:-.25);}},{passive:false});
  async function displayMode(){
    if(!record||!active)return false;syncModeClass();
    if(mode==='ereader'){stopPhysical();physicalTools.hidden=false;render();return true;}
    stopPhysical();const token=++physicalToken;spread.hidden=true;status.hidden=false;status.textContent='Opening the physical book…';pageLabel.textContent='';prev.disabled=next.disabled=true;toc.disabled=false;physicalView.hidden=false;physicalTools.hidden=false;syncPageFocus();setZoom(1);
    physical=createPhysicalBook({canvas:physicalCanvas,
      onPageChange:page=>{if(token!==physicalToken||!active||mode!=='book')return;if(page!==index)stopNarration();index=page;notifyPage();},
      onDraw:state=>{if(token!==physicalToken||!active||mode!=='book'||(!pageFocus&&zoom>1&&!state?.coverTurning))return;fitPhysical(false,state);},
      onState:state=>{if(token!==physicalToken||!record)return;labelPhysical(state);fitPhysical();},onError:message=>{if(token!==physicalToken||!active)return;status.hidden=false;status.textContent=message+' • ';status.append(button('Read in E-reader',()=>setMode('ereader'),'plr-control'));}});
    physical.setFocusMode(pageFocus);const ok=await physical.open(record,index);if(!active||token!==physicalToken||mode!=='book')return false;if(ok){physical.setBookmark(markedPage);status.hidden=true;syncContents();syncPageFocus();fitPhysical();labelPhysical(physical.state());return true;}return false;
  }
  async function setMode(value){const nextMode=value==='ereader'?'ereader':'book';if(!active)return false;if(mode===nextMode&&record)return true;mode=nextMode;tocOpen=false;setPadFocus(null);syncModeClass();(localModeChange||onModeChange)?.(mode);return record?displayMode():true;}
  function jump(page,direction=0,notify=true) {
    if(!record)return false;
    const n=clamp(Math.floor(Number(page)||0),0,record.pages.length-1);
    if(index===n&&!direction){toggleContents(false);return false;}
    stopNarration();index=n;tocOpen=false;if(mode==='book'){physical?.jump(n,false);syncContents();}else render(direction);
    if(notify)notifyPage();
    return true;
  }
  function move(direction){
    if(!record||tocOpen)return false;
    if(mode==='book'){if(pageFocus){focusPanX=focusPanY=0;return physical?.turnPage(direction)||false;}return physical?.turn(direction)||false;}
    const nextPage=index+direction*(single?1:2);
    if(direction>0&&index+(single?1:2)>=record.pages.length)return false;
    if(direction<0&&index===0)return false;
    return jump(nextPage,direction);
  }
  function syncContents(focus=false) {
    contentsPane.hidden=!tocOpen;
    toc.setAttribute('aria-expanded',String(tocOpen));
    if(!tocOpen){if(jumpBox)jumpBox.hidden=true;jumpOpen=false;return;}
    if(modeChoice)modeChoice.textContent=mode==='book'?'Switch to E-reader':'Switch to physical book';
    if(focusChoice){focusChoice.textContent=pageFocus?'Show whole spread':'Focus on one page';focusChoice.disabled=portraitPhysical()||mode!=='book';}if(readChoice){readChoice.textContent=speaking?(paused?'Resume reading aloud':'Pause reading aloud'):'Read this page aloud';readChoice.disabled=!speechVoices().length||(narrationOwner&&narrationOwner!==root);}if(speedChoice)speedChoice.textContent='Narration speed: '+narrationSpeed+'x';if(voiceChoice){const voices=speechVoices();voiceChoice.textContent='Narrator: '+(voices[voiceIndex%voices.length]?.name||'device voice unavailable');voiceChoice.disabled=!voices.length;}
    const rows=[...contentsPane.querySelectorAll('.plr-contents-choice')];if(markButton)markButton.textContent=markedPage===index?'Bookmark set on this page':'Place bookmark on page '+(index+1);if(returnMarkButton){returnMarkButton.textContent=Number.isInteger(markedPage)?'Return to bookmark · page '+(markedPage+1):'No fixed bookmark yet';returnMarkButton.disabled=!Number.isInteger(markedPage);}
    rows.forEach((b,i)=>{b.classList.toggle('plr-selected',i===chapterCursor);if(i===chapterCursor)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});
    if(focus){const chosen=rows[chapterCursor];chosen?.scrollIntoView({block:'nearest',inline:'nearest'});}
  }
  function toggleContents(value=!tocOpen) {
    if(!record)return false;
    tocOpen=!!value;setPadFocus(null);
    if(tocOpen) {
      chapterCursor=0;
      chapterCursor=clamp(chapterCursor,0,contentsPane.querySelectorAll('.plr-contents-choice').length-1);
    }
    syncContents(tocOpen);
    return tocOpen;
  }
  // Lay out actual portrait leaves inside the available safe viewport. The
  // page rectangle is never stretched into the surrounding game panel.
  function fitEreader(){
    if(!record||mode!=='ereader'||spread.hidden)return;
    if(compactChrome()){
      // E-reader is a scrolling text leaf, not a reduced paper simulation.
      // Fill the stage and retain the original leaf and page index.
      const w=stage.clientWidth-4,h=stage.clientHeight-4;if(w<=30||h<=30)return;
      spread.style.width=Math.floor(w)+'px';spread.style.height=Math.floor(h)+'px';
      spread.style.justifySelf='center';spread.style.alignSelf='center';return;
    }
    const raw=Number(record.format?.widthPt)/Number(record.format?.heightPt),ratio=Number.isFinite(raw)?clamp(raw,.55,.9):.72;
    const count=single?1:2,w=stage.clientWidth-8,h=stage.clientHeight-11;if(w<=30||h<=30)return;
    const frameX=18+(count-1),frameY=21;
    const leafW=Math.max(15,Math.min((w-frameX)/count,(h-frameY)*ratio)),leafH=leafW/ratio;
    spread.style.width=Math.floor(leafW*count+frameX)+'px';spread.style.height=Math.floor(leafH+frameY)+'px';
    spread.style.justifySelf='center';spread.style.alignSelf='center';
    root.style.setProperty('--plr-edition-ratio',String(ratio));
  }
  function render(direction=0) {
    if(!record||mode!=='ereader')return;
    root.classList.toggle('plr-one-page',single);
    spread.replaceChildren(pageLeaf(record,index,jump,compactChrome()));
    if(!single)spread.append(pageLeaf(record,index+1,jump,compactChrome()));
    if(direction&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const moving=spread.children[direction>0?Math.max(0,spread.children.length-1):0];
      moving?.animate?.([{transform:'perspective(900px) rotateY('+(-direction*12)+'deg)',opacity:.35,filter:'brightness(.75)'},{transform:'perspective(900px) rotateY(0)',opacity:1,filter:'brightness(1)'}],{duration:280,easing:'ease-out'});
    }
    const visibleEnd=Math.min(index+(single?1:2),record.pages.length);
    pageLabel.textContent=single||index+1===visibleEnd?('Page '+(index+1)+' / '+record.pages.length):('Pages '+(index+1)+'–'+visibleEnd+' / '+record.pages.length);
    prev.disabled=index===0;next.disabled=visibleEnd>=record.pages.length;toc.disabled=false;syncZoomControls();
    status.hidden=true;spread.hidden=false;fitEreader();syncContents();
  }
  async function open(bookId,options={}) {
    const meta=portableLibraryBook(bookId);
    if(!meta)return false;
    const token=++request;active=true;selected=meta;record=null;tocOpen=false;index=0;padActive=false;setPadFocus(null);axisX=axisY=0;priorButtons=[];triggerState=[{held:false,next:0},{held:false,next:0}];zoom=ereaderZoom=1;
    stopNarration();manualFocus=false;stopPhysical();localClose=options.onClose;localPageChange=options.onPageChange;localModeChange=options.onModeChange;localBookmarkChange=options.onBookmarkChange;markedPage=Number.isInteger(options.bookmark)?options.bookmark:null;mode=(options.mode??initialMode)==='ereader'?'ereader':'book';syncModeClass();
    root.hidden=false;syncHandheldChrome();updateHelp();
    root.style.setProperty('--plr-cover',meta.coverColor);
    title.textContent=meta.title;author.textContent=meta.author;cover.textContent=glyphs[meta.motif]||'✦';
    status.hidden=false;physicalView.hidden=physicalTools.hidden=true;status.textContent='Opening the book…';spread.hidden=true;
    contentsPane.hidden=true;pageLabel.textContent='';prev.disabled=toc.disabled=next.disabled=true;
    single=!wide();
    try{
      const result=await loadBook(meta.id);
      if(!active||token!==request)return false;
      if(!result?.pages||result.id!==meta.id||(result.sourcePageCount??result.pages.length)!==meta.pageCount)throw Error('Edition incomplete');
      record=result;index=clamp(savedLeaf(Math.floor(Number(options.page)||0),options.leaf),0,record.pages.length-1);if(markedPage!==null)markedPage=clamp(savedLeaf(markedPage,options.bookmarkLeaf),0,record.pages.length-1);
      contentsPane.replaceChildren(element('h3','','Contents & reading tools'));
      const list=element('div','plr-contents-list');
      list.append(button('First page',()=>jump(0),'plr-contents-choice'));
      markButton=button('Place bookmark',()=>{markedPage=index;physical?.setBookmark(index);localBookmarkChange?.(sourcePage(index),selected,{leaf:index,layout:record.layoutVersion||0});toggleContents(false);},'plr-contents-choice');returnMarkButton=button('Return to bookmark',()=>{if(Number.isInteger(markedPage))jump(markedPage);},'plr-contents-choice');list.append(markButton,returnMarkButton);const coverChoice=button('View cover',()=>{toggleContents(false);if(mode==='ereader')setMode('book').then(()=>physical?.showCover());else physical?.showCover();},'plr-contents-choice');list.append(coverChoice);focusChoice=button('Focus on one page',()=>{toggleContents(false);toggleFocus();},'plr-contents-choice');list.append(focusChoice);list.append(button('Go to page...',()=>showJump(true),'plr-contents-choice'));readChoice=button('Read this page aloud',toggleNarration,'plr-contents-choice');list.append(readChoice,button('Stop narration',()=>{stopNarration();syncContents();},'plr-contents-choice'));speedChoice=button('Narration speed: 1x',()=>{const speeds=[.75,1,1.25,1.5];narrationSpeed=speeds[(speeds.indexOf(narrationSpeed)+1)%speeds.length];if(speaking)speakPage();syncContents();},'plr-contents-choice');voiceChoice=button('Narrator',()=>{voiceIndex++;if(speaking)speakPage();syncContents();},'plr-contents-choice');list.append(speedChoice,voiceChoice);modeChoice=button('Switch reader mode',()=>setMode(mode==='book'?'ereader':'book'),'plr-contents-choice');list.append(modeChoice);
      for(const entry of record.contents||[])list.append(button(entry.label,()=>jump(entry.page),'plr-contents-choice'));
      jumpBox=element('div','plr-jump-box');jumpBox.hidden=true;jumpInput=element('input');jumpInput.type='number';jumpInput.min='1';jumpInput.max=String(record.pages.length);jumpInput.setAttribute('aria-label','Page number');jumpBox.append(element('label','','Go to page'),button('-10',()=>jumpStep(-10)),button('-1',()=>jumpStep(-1)),jumpInput,button('+1',()=>jumpStep(1)),button('+10',()=>jumpStep(10)),button('Go',commitJump),button('Cancel',()=>showJump(false)));const closeTools=button('Return to book',()=>toggleContents(false),'plr-control');closeTools.title='D-pad to choose, A select, B return';contentsPane.append(list,closeTools,jumpBox);
      const ok=await displayMode();if(!ok||!active||token!==request)return false;if(options.focusOnOpen??focusOnOpen)root.focus({preventScroll:true});return true;
    }catch(error){
      if(!active||token!==request)return false;
      status.textContent='Unable to open this book. ';
      status.append(button('Try again',()=>open(meta.id,options),'plr-control'));
      return false;
    }
  }
  function close(){
    if(!active)return false;
    stopNarration();setPadFocus(null);padActive=false;updateHelp();const meta=selected;active=false;request++;root.hidden=true;
    stopPhysical();record=null;selected=null;spread.replaceChildren();contentsPane.replaceChildren();
    tocOpen=false;const handler=localClose||onClose;
    localClose=localPageChange=localModeChange=null;handler?.(meta,index);
    return true;
  }
  function destroy(){stopNarration();stopPhysical();if(active){active=false;request++;record=null;selected=null;localClose=localPageChange=localModeChange=null;}blurResize?.disconnect();clearTimeout(resizeTimer);root.remove();}
  function scroll(direction) {
    if(mode==='book'){panBy(0,direction*80);return;}
    const bodies=[...spread.querySelectorAll('.plr-page-body')];
    if(direction<0)bodies.reverse();
    const body=bodies.find(b=>direction>0?b.scrollTop+b.clientHeight<b.scrollHeight-2:b.scrollTop>0);
    body?.scrollBy({top:direction*Math.max(62,body.clientHeight*.24),behavior:'auto'});
  }
  function chapterStep(direction){
    const rows=[...contentsPane.querySelectorAll('.plr-contents-choice')];for(let i=0;i<rows.length;i++){chapterCursor=(chapterCursor+direction+rows.length)%rows.length;if(!rows[chapterCursor].disabled)break;}syncContents(true);
  }
  function chooseChapter(){
    const row=contentsPane.querySelectorAll('.plr-contents-choice')[chapterCursor];if(row&&!row.disabled)row.click();
  }
  root.addEventListener('keydown',e=>{
    if(!active)return;
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(jumpOpen){showJump(false);return;}if(tocOpen)toggleContents(false);else close();return;}
    if(!record)return;
    if(jumpOpen){if(e.key==='Enter'){e.preventDefault();commitJump();}return;}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Home','End','t','T'].includes(e.key)){
      e.preventDefault();e.stopPropagation();
      if(e.key==='ArrowUp')tocOpen?chapterStep(-1):scroll(-1);
      else if(e.key==='ArrowDown')tocOpen?chapterStep(1):scroll(1);
      else if(e.key==='ArrowLeft'||e.key==='PageUp')move(-1);
      else if(e.key==='ArrowRight'||e.key==='PageDown')move(1);
      else if(e.key==='Home')jump(0);
      else if(e.key==='End')jump(Math.max(0,record.pages.length-(single?1:2)));
      else toggleContents();
    }else if(tocOpen&&(e.key==='Enter'||e.key===' ')&&e.target===root){e.preventDefault();e.stopPropagation();chooseChapter();}
  });
  function enabled(button){return !!button&&!button.disabled&&!button.hidden&&!!button.getClientRects().length;}
  const footerControls=()=>[prev,toc,next].filter(enabled);
  const toolControls=()=>[coverView,minus,plus,pan,reset].filter(enabled);
  const headerControls=()=>[modeButton,closeButton].filter(enabled);
  function setPadFocus(button){
    if(padFocus)padFocus.classList.remove('plr-pad-selected');
    padFocus=button&&enabled(button)?button:null;
    if(padFocus)padFocus.classList.add('plr-pad-selected');
    root.dataset.controllerFocus=padFocus?.getAttribute('aria-label')||padFocus?.textContent||'page';
  }
  function repairPadFocus(){
    if(!padFocus||enabled(padFocus))return;
    const group=physicalTools.contains(padFocus)?toolControls():footer.contains(padFocus)?footerControls():headerControls();
    const rect=padFocus.getBoundingClientRect();
    setPadFocus(group.sort((a,b)=>Math.abs(a.getBoundingClientRect().x-rect.x)-Math.abs(b.getBoundingClientRect().x-rect.x))[0]||null);
  }
  function focusNavigate(dir){
    if(!padFocus){if(dir==='up')setPadFocus(modeButton);else if(dir==='down')setPadFocus(enabled(toc)?toc:footerControls()[0]);return;}
    const inHead=header.contains(padFocus),inTools=physicalTools.contains(padFocus);
    if(dir==='left'||dir==='right'){
      const list=inHead?headerControls():[...footerControls(),...toolControls()],i=list.indexOf(padFocus);
      if(i>=0)setPadFocus(list[clamp(i+(dir==='left'?-1:1),0,list.length-1)]);
    }else if(dir==='up'){
      if(inTools)setPadFocus(enabled(toc)?toc:footerControls()[0]);else if(!inHead)setPadFocus(null);
    }else if(dir==='down'){
      if(inHead)setPadFocus(null);else if(!inTools){
        const group=toolControls();if(group.length){const x=padFocus.getBoundingClientRect().x;setPadFocus(group.sort((a,b)=>Math.abs(a.getBoundingClientRect().x-x)-Math.abs(b.getBoundingClientRect().x-x))[0]);}
      }
    }
  }
  function triggerStep(pad,index,now){
    const b=pad.buttons?.[index],state=triggerState[index-6],value=Number(b?.value)||0;
    const held=!!b?.pressed||value>(state.held?.22:.40);
    if(!held){state.held=false;state.next=0;return false;}
    if(!state.held){state.held=true;state.next=now+280;return true;}
    if(now>=state.next){state.next=now+125;return true;}
    return false;
  }
  function panReading(dx,dy){
    if(mode==='book'){panBy(dx,dy);return;}
    const bodies=[...spread.querySelectorAll('.plr-page-body')];if(dy<0)bodies.reverse();
    const body=bodies.find(b=>dy>0?b.scrollTop+b.clientHeight<b.scrollHeight-2:b.scrollTop>0);
    body?.scrollBy({top:dy,behavior:'auto'});
  }
  // Every reader instance owns only its supplied explorer controller. Keep
  // synthetic gamepad highlights local; never steal keyboard focus in co-op.
  function controller(pad,previous=priorButtons){
    if(!active||!pad)return false;
    const pressed=i=>!!pad.buttons?.[i]?.pressed&&!(typeof previous?.[i]==='object'?previous[i]?.pressed:previous?.[i]);
    const x=Math.abs(pad.axes?.[0]||0)>.55?Math.sign(pad.axes[0]):0;
    const y=Math.abs(pad.axes?.[1]||0)>.55?Math.sign(pad.axes[1]):0;
    const horizontal=Math.abs(pad.axes?.[0]||0)>=Math.abs(pad.axes?.[1]||0);
    const left=pressed(14)||horizontal&&x<0&&axisX>=0;
    const right=pressed(15)||horizontal&&x>0&&axisX<=0;
    const up=pressed(12)||!horizontal&&y<0&&axisY>=0,down=pressed(13)||!horizontal&&y>0&&axisY<=0;
    const lb=pressed(4),rb=pressed(5),now=performance.now(),lt=triggerStep(pad,6,now),rt=triggerStep(pad,7,now);
    axisX=x;axisY=y;priorButtons=(pad.buttons||[]).map(b=>!!b.pressed);
    if(!padActive&&(left||right||up||down||lt||rt||lb||rb||pad.buttons?.some(b=>b.pressed))){padActive=true;updateHelp();}
    if(pressed(1)){if(jumpOpen){showJump(false);return true;}if(tocOpen){toggleContents(false);return true;}if(padFocus){setPadFocus(null);return true;}close();return true;}
    if(!record)return true;
    if(jumpOpen){if(left||lb)jumpStep(-1);else if(right||rb)jumpStep(1);else if(up)jumpStep(10);else if(down)jumpStep(-10);else if(pressed(0))commitJump();return true;}
    if(pressed(8)||pressed(9)){setMode(mode==='book'?'ereader':'book');return true;}
    if(pressed(3)){toggleContents();return true;}
    if(pressed(2)){if(tocOpen){toggleContents(false);}else if(mode==='book'){setPadFocus(null);physical?.showCover();}else toggleContents();return true;}
    if(tocOpen){if(up)chapterStep(-1);else if(down)chapterStep(1);else if(pressed(0))chooseChapter();return true;}
    if(lt!==rt)zoomBy(lt?-.25:.25);
    if(pressed(10)&&mode==='book')toggleFocus();
    if(pressed(11))setZoom(1);
    const rx=pad.axes?.[2]||0,ry=pad.axes?.[3]||0;if(Math.abs(rx)>.22||Math.abs(ry)>.22)panReading(rx*12,ry*12);
    if(lb||rb){setPadFocus(null);move(lb?-1:1);return true;}
    if(padFocus){if(left)focusNavigate('left');else if(right)focusNavigate('right');else if(up)focusNavigate('up');else if(down)focusNavigate('down');else if(pressed(0)&&enabled(padFocus)){padFocus.click();repairPadFocus();}return true;}
    if(left)move(-1);else if(right)move(1);else if(up)focusNavigate('up');else if(down)focusNavigate('down');else if(pressed(0))move(1);
    return true;
  }
  return {open,close,destroy,controller,refreshSize,goTo:jump,move,toggleContents,setMode,get mode(){return mode;},get zoom(){return activeZoom();},get pageFocus(){return pageFocus&&mode==='book';},get physicalState(){return physical?.state()||null;},get active(){return active;},get book(){return selected;},get page(){return index;},get element(){return root;}};
}
