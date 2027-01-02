/** One presentational shell: adapters retain their domain actions, ownership and saves. */
const node=(tag,cls='')=>{const e=document.createElement(tag);e.className=cls;return e;};
export const universalDialoguePanel=p=>p?.classList.contains('universal-dialogue-panel');
export function mountUniversalDialogue(panel,{box=node('section'),portrait,heading,line,body=node('div'),choices,notice,footer,close,theme='',rich=false}){
  panel.classList.add('universal-dialogue-panel');
  panel.classList.toggle('ud-rich',rich);
  panel.classList.toggle('ud-travel',theme==='travel');
  panel.classList.toggle('ud-twilight',theme==='twilight');
  box.classList.add('ud-shell');box.setAttribute('role','dialog');
  if(!box.hasAttribute('aria-label'))box.setAttribute('aria-label',heading?.textContent||'Conversation');
  const speaker=node('div','ud-speaker'),copy=node('div','ud-copy');
  if(portrait){portrait.classList.add('ud-portrait');speaker.append(portrait);}
  else box.classList.add('ud-no-portrait');
  if(heading){heading.classList.add('ud-heading');copy.append(heading);}
  if(line){line.classList.add('ud-line');copy.append(line);}
  speaker.append(copy);
  body.classList.add('ud-content');
  if(choices){choices.classList.add('ud-choices');body.append(choices);}
  if(notice){notice.classList.add('ud-notice');body.append(notice);}
  box.replaceChildren(speaker,body);
  if(footer){footer.classList.add('ud-footer');box.append(footer);}
  if(close){close.classList.add('ud-close');close.setAttribute('aria-label',close.getAttribute('aria-label')||'End conversation');}
  panel.append(box);
  return box;
}
export function dialogueFooter(controls,verb='Reply',back='Close'){
 const e=node('small','ud-controls');
 e.textContent=[controls.select+' Choose',controls.accept+' '+verb,controls.close+' '+back].join(' · ');
 return e;
}
// Preserve the owner's read position when the same line rebuilds for selection.
function dialogueKey(panel){return [panel.querySelector('.ud-heading')?.textContent||'',panel.querySelector('.ud-line')?.textContent||''].join('\n');}
export function captureDialogueRead(panel){
 if(!universalDialoguePanel(panel))return null;
 return {key:dialogueKey(panel),copy:panel.querySelector('.ud-copy')?.scrollTop||0,choices:panel.querySelector('.ud-content')?.scrollTop||0};
}
export function restoreDialogueRead(panel,state){
 if(!state||!universalDialoguePanel(panel)||state.key!==dialogueKey(panel))return false;
 const copy=panel.querySelector('.ud-copy'),choices=panel.querySelector('.ud-content');
 if(copy)copy.scrollTop=state.copy;
 if(choices)choices.scrollTop=state.choices;
 return true;
}
export function revealDialogueChoice(panel,selected){
 if(!universalDialoguePanel(panel)||!selected)return false;
 const scroll=panel.querySelector('.ud-content');
 if(!scroll||!scroll.contains(selected)||scroll.scrollHeight<=scroll.clientHeight)return false;
 const view=scroll.getBoundingClientRect(),item=selected.getBoundingClientRect(),scale=scroll.offsetHeight?view.height/scroll.offsetHeight:1;
 if(!(scale>0))return false;
 if(item.height>view.height-6||item.top<view.top+3)scroll.scrollTop+=(item.top-view.top-3)/scale;
 else if(item.bottom>view.bottom-3)scroll.scrollTop+=(item.bottom-view.bottom+3)/scale;
 return true;
}
export function dialogueDimensions(panel,{width,height,portrait=false,touch=false}){
 const native=false,rich=panel.classList.contains('ud-rich');
 const wantedWidth=Math.min(width,portrait?width:native?(rich?640:620):(rich?480:400));
 const shell=panel.querySelector('.ud-shell'),narrow=portrait||wantedWidth<300;
 panel.classList.toggle('ud-narrow',narrow);panel.classList.toggle('ud-touch',touch);
 if(!shell)return {width:wantedWidth,height:Math.min(height,220)};
 panel.classList.add('ud-measuring');
 const savedHeight=panel.style.height,savedMax=panel.style.maxHeight;
 const speaker=panel.querySelector('.ud-speaker'),copy=panel.querySelector('.ud-copy'),picture=panel.querySelector('.ud-portrait');
 for(const node of [speaker,copy])node?.style.removeProperty('max-height');
 for(const key of ['width','height','max-height','flex-basis'])picture?.style.removeProperty(key);
 panel.style.width=wantedWidth+'px';panel.style.height='auto';panel.style.maxHeight='none';
 const natural=Math.ceil(panel.scrollHeight+panel.offsetHeight-panel.clientHeight),speakerNatural=Math.ceil(speaker?.scrollHeight||0);
 const footerHeight=panel.querySelector('.ud-footer')?.offsetHeight||0,rowHeights=[...panel.querySelectorAll('.ud-choices button')].map(b=>b.offsetHeight);
 panel.style.height=savedHeight;panel.style.maxHeight=savedMax;panel.classList.remove('ud-measuring');
 const cap=Math.max(1,Math.min(height,portrait?Math.max(180,height*.63):440));
 const minChoice=touch?45:native?38:30,rows=Math.min(3,rowHeights.length);
 const reserve=Math.min(native?180:144,rows*Math.min(64,Math.max(minChoice,...rowHeights))+Math.max(0,rows-1)*5);
 const portraitDefault=narrow?72:104;
 const minBudget=(picture?portraitDefault+7:60)+reserve+footerHeight+38;
 const desired=Math.max(native&&rowHeights.length?Math.min(340,cap):narrow?104:130,natural+6,minBudget);
 const fittedHeight=Math.max(1,Math.min(cap,desired)),bodyBudget=Math.max(0,fittedHeight-footerHeight-32);
 const speakerMax=Math.max(28,Math.min(native?176:150,Math.max(speakerNatural+8,picture?portraitDefault+7:28),bodyBudget-Math.min(reserve,Math.max(minChoice,bodyBudget-portraitDefault-8))));
 panel.style.setProperty('--ud-speaker-max',speakerMax+'px');
 speaker?.style.setProperty('max-height',speakerMax+'px','important');
 copy?.style.setProperty('max-height',Math.max(20,speakerMax-5)+'px','important');
 if(picture){
   const ph=Math.max(20,Math.min(portraitDefault,speakerMax-7)),pw=Math.max(20,Math.min(narrow?64:96,Math.floor(ph*(narrow?64/72:96/104))));
   picture.style.setProperty('width',pw+'px','important');picture.style.setProperty('height',ph+'px','important');picture.style.setProperty('max-height',ph+'px','important');picture.style.setProperty('flex-basis',pw+'px','important');
 }
 return {width:wantedWidth,height:fittedHeight};
}
export function dialoguePanelBox(panel,bounds,box,{solo=false,touch=false,dock='bottom'}={}){
 const portrait=(solo?bounds.width:box.width)<500&&(solo?bounds.height:box.height)>(solo?bounds.width:box.width);
 const roomW=solo?bounds.width-16:box.width,roomH=solo?bounds.height-32:box.height;
 const size=dialogueDimensions(panel,{width:Math.max(1,roomW),height:Math.max(1,roomH),portrait,touch:touch||portrait});
 const width=size.width,height=size.height;
 const x=solo?(portrait||dock==='bottom'?(bounds.width-width)/2:dock==='right'?bounds.width-width-12:12):box.x+(box.width-width)/2;
 const y=solo?Math.max(8,bounds.height-height-(portrait?18:12)):box.y+box.height-height;
 return {...box,x,y,width,height,side:solo?(portrait||dock==='bottom'?'bottom':dock):box.side};
}
