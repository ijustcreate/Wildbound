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
export function dialogueDimensions(panel,{width,height,portrait=false,touch=false}){
 // Size once on content or viewport changes; natural height may grow, then
 // the single scrollable choice/context body fits the remaining safe area.
 const wantedWidth=Math.min(width,portrait?Math.max(1,width):panel.classList.contains('ud-rich')?400:330);
 const shell=panel.querySelector('.ud-shell');
 const narrow=portrait||wantedWidth<300;
 panel.classList.toggle('ud-narrow',narrow);
 panel.classList.toggle('ud-touch',touch);
 if(!shell)return {width:wantedWidth,height:Math.min(height,220)};
 panel.classList.add('ud-measuring');
 const savedHeight=panel.style.height,savedMax=panel.style.maxHeight;
 panel.style.width=wantedWidth+'px';panel.style.height='auto';panel.style.maxHeight='none';
 const natural=Math.ceil(panel.scrollHeight+panel.offsetHeight-panel.clientHeight);
 const speaker=panel.querySelector('.ud-speaker'),speakerNatural=Math.ceil(speaker?.scrollHeight||0);
 const footerHeight=panel.querySelector('.ud-footer')?.offsetHeight||0;
 const rowHeights=[...panel.querySelectorAll('.ud-choices button')].map(b=>b.offsetHeight),minChoice=Math.min(110,Math.max(touch?45:28,...rowHeights));
 panel.style.height=savedHeight;panel.style.maxHeight=savedMax;panel.classList.remove('ud-measuring');
 const cap=Math.max(1,Math.min(height,portrait?Math.max(180,height*.63):440));
 const fittedHeight=Math.max(1,Math.min(cap,Math.max(narrow?104:130,natural+6)));
 const speakerMax=fittedHeight>=natural?Math.max(narrow?72:44,speakerNatural+8):Math.max(narrow?72:38,fittedHeight-minChoice-footerHeight-38);
 panel.style.setProperty('--ud-speaker-max',speakerMax+'px');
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
