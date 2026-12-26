import {PLAYER_HEIGHTS} from './player-height.mjs';
import { HAIR_STYLES, FACE_STYLES } from './appearance.mjs';
import { drawCreationPreview, creationFamily, creationButtonLabels, creationHelp, creationMenuButtons } from './creation-preview.mjs';
import { openControllerKeyboard } from './controller-keyboard.mjs';
import { characterNameError, suggestCharacterName } from './profiles.mjs';
import { spatialMenuNeighbor } from './menu-navigation.mjs';

export const CREATION_COLORS = [
  ['Ivory','#f2d6b3'], ['Sand','#d9ab76'], ['Copper','#a86c48'], ['Umber','#54372c'],
  ['Rose','#ba5867'], ['Ember','#dc814a'], ['Gold','#dec26a'], ['Moss','#829753'],
  ['Forest','#39745b'], ['Lagoon','#479d98'], ['Sky','#629fca'], ['Indigo','#6267ab'],
  ['Plum','#976692'], ['Silver','#d9d4ba'], ['Ink','#272c35'],
];
export function wheelColor(x,y,value=1) {
  const hue=(Math.atan2(y,x)/Math.PI/2+1)%1, saturation=Math.min(1,Math.hypot(x,y));
  const channel=n=>{const k=(n+hue*6)%6;return Math.round(255*value*(1-saturation*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');};
  return '#'+channel(5)+channel(3)+channel(1);
}
export function colorWheelPoint(color) {
  const [r,g,b]=color.slice(1).match(/../g).map(v=>parseInt(v,16)/255);
  const max=Math.max(r,g,b),delta=max-Math.min(r,g,b);
  const hue=delta===0?0:(max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4)*Math.PI/3;
  const saturation=max?delta/max:0;
  return {x:Math.cos(hue)*saturation,y:Math.sin(hue)*saturation,value:max};
}

export function buildCreationMenu({panel,state:s,profiles,presets,player,onCreate,onBack}) {
  panel.classList.add('creation-menu');
  panel.dataset.controllerFamily=creationFamily(player||{device:panel.dataset.ownerDevice});
  let menuButtons=creationMenuButtons(player||{device:panel.dataset.ownerDevice});
  const look=s.creationLook ||= structuredClone(presets[0]);
  s.creationName ??= suggestCharacterName(profiles.data.heroes);
  const body=document.createElement('div');body.className='creation-body';panel.append(body);
  const add=(label,fn,parent=body)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b;};
  const nameRow=document.createElement('div');nameRow.className='creation-name';body.append(nameRow);
  const input=document.createElement('input');input.value=s.creationName;input.maxLength=20;input.setAttribute('aria-label','Explorer name');input.oninput=()=>s.creationName=input.value;nameRow.append(input);
  add('Edit',()=>openControllerKeyboard(input),nameRow).setAttribute('aria-label','Edit explorer name');
  const nameRefresh=add('↻',()=>{input.value=s.creationName=suggestCharacterName(profiles.data.heroes);},nameRow);nameRefresh.className='creation-square';nameRefresh.setAttribute('aria-label','Suggest explorer name');
  const previewRow=document.createElement('div');previewRow.className='creation-preview-row';body.append(previewRow);
  const previewStage=document.createElement('div');previewStage.className='creation-preview-stage';previewRow.append(previewStage);
  const art=document.createElement('canvas');art.width=360;art.height=380;art.setAttribute('aria-label','Explorer appearance preview');previewStage.append(art);
  let previewDirection=0,previewMode='full';
  const preview=()=>{
    const width=art.clientWidth,height=art.clientHeight;
    if(width&&height&&(art.width!==width||art.height!==height)){art.width=width;art.height=height;}
    art.dataset.previewMode=previewMode;
    art.dataset.direction=String(previewDirection);
    drawCreationPreview(art.getContext('2d'),look,{width:art.width,height:art.height,mode:previewMode,direction:previewDirection,time:performance.now()/1000,scene:true});
  };
  const refreshers=[];
  const refresh=()=>{preview();refreshers.forEach(fn=>fn());};
  let popup=null,opener=null,popupFocus=0,wheel=null,carousel=null,colorEdit=null;
  const buttons=()=>[...(popup||body).querySelectorAll('button:not(.creation-back):not(:disabled)')].filter(b=>!b.closest('[hidden]'));
  const highlight=()=>{const list=buttons();let index=popup?popupFocus:s.focus;index=Math.max(0,Math.min(index,list.length-1));if(popup)popupFocus=index;else s.focus=index;panel.querySelectorAll('button').forEach(b=>b.classList.remove('lobby-focus'));list[index]?.classList.add('lobby-focus');list[index]?.scrollIntoView({block:'nearest'});};
  const close=({commit=false}={})=>{if(colorEdit&&!commit)look[colorEdit.key]=colorEdit.original;colorEdit=null;popup?.remove();popup=null;wheel=null;body.inert=false;refresh();const index=buttons().indexOf(opener);if(index>=0)s.focus=index;highlight();opener?.focus({preventScroll:true});};
  const finishStyle=(restoreFocus=true)=>{if(!carousel)return;const {trigger,controls}=carousel;controls.hidden=true;trigger.hidden=false;trigger.setAttribute('aria-expanded','false');variantCaption.hidden=true;carousel=null;previewMode='full';refresh();if(restoreFocus){s.focus=buttons().indexOf(trigger);highlight();trigger.focus({preventScroll:true});}};
  const positionColorPopup=()=>{if(!popup?.classList.contains('creation-color-popup'))return;const p=panel.getBoundingClientRect(),r=optionsColumn.getBoundingClientRect();Object.assign(popup.style,{left:(r.left-p.left-panel.clientLeft+panel.scrollLeft)+'px',top:(r.top-p.top-panel.clientTop+panel.scrollTop)+'px',width:r.width+'px',height:r.height+'px'});popup.style.setProperty('--creation-color-height',r.height+'px');};
  const previewColor=(key,color)=>{look[key]=color;refresh();popup?.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));};
  const open=(title,source)=>{
    finishStyle(false);popup?.remove();wheel=null;opener=source;body.inert=true;popupFocus=0;
    popup=document.createElement('div');popup.className='creation-popup creation-color-popup';popup.setAttribute('role','dialog');popup.setAttribute('aria-label',title);
    const h=document.createElement('h3');h.textContent=title;popup.append(h);panel.append(popup);positionColorPopup();return popup;
  };
  const showWheel=(key,source)=>{
    const box=open('Custom color',source),point=colorWheelPoint(look[key]);box.classList.add('creation-color-wheel-popup');
    const canvas=document.createElement('canvas');canvas.width=200;canvas.height=200;canvas.className='creation-wheel';canvas.setAttribute('aria-label','Color spectrum. Arrow keys move the pointer; Enter chooses.');box.append(canvas);
    const c=canvas.getContext('2d'),base=c.createImageData(200,200);
    const paint=()=>{
      for(let y=0;y<200;y++)for(let x=0;x<200;x++) {const dx=(x-100)/96,dy=(y-100)/96,i=(y*200+x)*4;if(Math.hypot(dx,dy)>1)continue;const color=wheelColor(dx,dy,1);base.data[i]=parseInt(color.slice(1,3),16);base.data[i+1]=parseInt(color.slice(3,5),16);base.data[i+2]=parseInt(color.slice(5,7),16);base.data[i+3]=255;}
      c.putImageData(base,0,0);c.beginPath();c.arc(100+point.x*96,100+point.y*96,5,0,Math.PI*2);c.lineWidth=4;c.strokeStyle='#172b27';c.stroke();c.lineWidth=2;c.strokeStyle='#ffffff';c.stroke();
      slider.value=String(Math.round(point.value*100));brightnessValue.textContent=slider.value+'%';
      slider.style.background='linear-gradient(to right, #000, '+wheelColor(point.x,point.y,1)+')';
      choose.style.setProperty('--swatch',wheelColor(point.x,point.y,point.value));
      previewColor(key,wheelColor(point.x,point.y,point.value));
    };
    const move=(x,y)=>{const length=Math.max(1,Math.hypot(x,y));point.x=x/length;point.y=y/length;paint();};
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);const r=canvas.getBoundingClientRect();move(((e.clientX-r.left)/r.width*200-100)/96,((e.clientY-r.top)/r.height*200-100)/96);};
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))canvas.onpointerdown(e);};
    const brightnessRow=document.createElement('div');brightnessRow.className='creation-brightness';box.append(brightnessRow);
    const brightness=add('Brightness',()=>{wheel.adjusting=!wheel.adjusting;brightness.setAttribute('aria-pressed',String(wheel.adjusting));},brightnessRow);brightness.setAttribute('aria-pressed','false');
    const brightnessValue=document.createElement('output');brightnessRow.append(brightnessValue);
    const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.setAttribute('aria-label','Color brightness');brightnessRow.append(slider);
    slider.oninput=()=>{point.value=Number(slider.value)/100;paint();};
    slider.onfocus=()=>{wheel.adjusting=true;brightness.setAttribute('aria-pressed','true');};
    slider.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();choose.click();}};
    const choose=add('Choose color',()=>{previewColor(key,wheelColor(point.x,point.y,point.value));close({commit:true});},box);choose.className='creation-color-row';
    const chip=document.createElement('i');choose.append(chip);
    add('Back to palette',()=>showPalette(key,source),box);
    const hint=document.createElement('p');hint.dataset.creationHelp='wheel';box.append(hint);updateLabels();
    wheel={adjusting:false,move:(x,y)=>{if(wheel.adjusting){point.value=Math.max(0,Math.min(1,point.value+(x||-y)*.05));paint();}else move(point.x+x*.06,point.y+y*.06);},accept:()=>{if(wheel.adjusting){wheel.adjusting=false;brightness.setAttribute('aria-pressed','false');choose.focus({preventScroll:true});}else choose.click();},back:()=>showPalette(key,source)};
    choose.onfocus=()=>{wheel.adjusting=false;brightness.setAttribute('aria-pressed','false');};
    paint();choose.focus({preventScroll:true});
  };
  const showPalette=(key,source)=>{
    if(!colorEdit)colorEdit={key,original:look[key]};
    const box=open(source.dataset.label,source),grid=document.createElement('div');grid.className='creation-palette';box.append(grid);
    for(const [name,color] of CREATION_COLORS){const b=add('',()=>{previewColor(key,color);close({commit:true});},grid);b.dataset.color=color;b.style.setProperty('--palette-color',color);b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(look[key]===color));b.title=name;b.onfocus=()=>previewColor(key,color);b.onpointerenter=()=>{popupFocus=buttons().indexOf(b);highlight();b.focus({preventScroll:true});previewColor(key,color);};}
    const rainbow=add('',()=>showWheel(key,source),grid);rainbow.className='creation-rainbow';rainbow.setAttribute('aria-label','Custom spectrum');rainbow.title='Custom spectrum';
    add('Cancel',()=>close(),box);const selected=CREATION_COLORS.findIndex(([,color])=>color===look[key]);popupFocus=selected<0?15:selected;highlight();buttons()[popupFocus].focus({preventScroll:true});
  };
  const optionsColumn=document.createElement('div');optionsColumn.className='creation-appearance-column';previewRow.append(optionsColumn);
  const colors=document.createElement('div');colors.className='creation-colors';optionsColumn.append(colors);
  for(const [key,label] of Object.entries({skin:'Skin',hairColor:'Hair color',shirt:'Shirt',pants:'Pants',shoes:'Shoes'})) {
    const b=add(label,()=>showPalette(key,b),colors);b.className='creation-color-row';b.dataset.label=label;
    const chip=document.createElement('i');chip.setAttribute('aria-hidden','true');b.append(chip);refreshers.push(()=>b.style.setProperty('--swatch',look[key]));
  }
  const variantCaption=document.createElement('output');variantCaption.className='creation-variant-caption';variantCaption.hidden=true;previewStage.append(variantCaption);
  const turns=document.createElement('div');turns.className='creation-stage-turns';previewStage.append(turns);
  const left=add('‹',()=>rotatePreview(-1),turns);left.setAttribute('aria-label','Rotate character view left');
  const leftHint=document.createElement('kbd');leftHint.setAttribute('aria-hidden','true');left.append(leftHint);
  const caption=document.createElement('span');caption.textContent='Rotate';turns.append(caption);
  const right=add('›',()=>rotatePreview(1),turns);right.setAttribute('aria-label','Rotate character view');right.title='Rotate character view right';
  const rightHint=document.createElement('kbd');rightHint.setAttribute('aria-hidden','true');right.prepend(rightHint);
  const select=(key,label,options,fallback)=>{
    const group=document.createElement('div');group.className='creation-inline-style';optionsColumn.append(group);
    const b=add('',()=>{if(carousel?.trigger===b){finishStyle();return;}finishStyle(false);controls.hidden=false;b.hidden=true;b.setAttribute('aria-expanded','true');previewMode=key==='heightLevel'?'full':key==='face'?'face':'hair';carousel={trigger:b,controls,step};updateChoice();refresh();s.focus=buttons().indexOf(previous);highlight();previous.focus({preventScroll:true});},group);
    b.setAttribute('aria-expanded','false');
    const copy=document.createElement('span');copy.className='creation-choice-copy';
    const labelText=document.createElement('span');labelText.textContent=label;
    const value=document.createElement('span');value.className='creation-choice-value';copy.append(labelText,value);
    const sample=document.createElement('canvas');sample.width=sample.height=28;sample.className='creation-choice-sample';sample.setAttribute('aria-hidden','true');
    b.append(copy,sample);
    const controls=document.createElement('div');controls.className='creation-style-carousel creation-inline-controls';controls.hidden=true;controls.setAttribute('role','group');controls.setAttribute('aria-label',label);group.append(controls);
    const step=delta=>{const index=Math.max(0,options.findIndex(([value])=>value===(look[key]||fallback)));const previous=look[key];look[key]=options[(index+delta+options.length)%options.length][0];if(key==='face'){const styles={beard:'fullbeard',stubble:'stubble',goatee:'goatee',long_beard:'longbeard'};if(styles[look.face])look.facialHair=styles[look.face];else if(styles[previous]===look.facialHair)look.facialHair='none';}updateChoice();refresh();};
    const previous=add('‹',()=>step(-1),controls);previous.setAttribute('aria-label','Previous '+label.toLowerCase());
    const count=document.createElement('small');count.className='creation-carousel-count';count.setAttribute('aria-live','polite');controls.append(count);
    const choiceName=document.createElement('span');choiceName.className='creation-carousel-name';
    const choiceNumber=document.createElement('span');count.append(choiceName,choiceNumber);
    const next=add('›',()=>step(1),controls);next.setAttribute('aria-label','Next '+label.toLowerCase());
    add('Done',()=>finishStyle(),controls).className='creation-inline-done';
    const updateChoice=()=>{
      const index=Math.max(0,options.findIndex(([value])=>value===(look[key]||fallback)));
      const name=options[index][1];
      choiceName.textContent=name+' · ';
      choiceNumber.textContent=`${index+1} / ${options.length}`;
      count.title=name;
      variantCaption.textContent=name;
      variantCaption.hidden=false;
    };
    refreshers.push(()=>{
      const name=(options.find(([id])=>id===(look[key]||fallback))||options[0])[1];
      value.textContent=name;
      b.setAttribute('aria-label',`${label}, ${name}`);
      drawCreationPreview(sample.getContext('2d'),look,{width:sample.width,height:sample.height,mode:key==='heightLevel'?'full':key==='face'?'face':'hair'});
    });
    b.className='creation-select-row';
  };
  select('heightLevel','Height',PLAYER_HEIGHTS,'3');
  select('hair','Hair style',Object.entries(HAIR_STYLES),'crop');
  select('face','Face details',Object.entries(FACE_STYLES),'classic');
  const error=document.createElement('p');error.className='lobby-error';error.setAttribute('role','alert');body.append(error);
  const footer=document.createElement('div');footer.className='creation-footer-actions';body.append(footer);
  const hardcore=add('Hardcore characters become ghosts',()=>{s.creationHardcore=!s.creationHardcore;hardcore.setAttribute('aria-pressed',String(s.creationHardcore));},body);
  hardcore.disabled=(profiles.data?.playtime?.wild||0)<3600;hardcore.title='Unlocked after one hour on Hard';
  hardcore.setAttribute('aria-pressed',String(!!s.creationHardcore));
  add('Create & join',()=>{const problem=characterNameError(input.value,profiles.data.heroes);if(problem){error.textContent=problem;return;}onCreate(input.value,look,!!s.creationHardcore&&!hardcore.disabled);s.creationHardcore=false;},footer).className='creation-primary';
  const guidance=document.createElement('div');guidance.className='creation-guidance';body.append(guidance);
  add('← Back',onBack,guidance).className='creation-back';
  const hint=document.createElement('small');hint.dataset.creationHelp='menu';guidance.append(hint);
  function updateLabels(){
    const family=panel.dataset.controllerFamily,n=creationButtonLabels(family,menuButtons);
    [leftHint.textContent,rightHint.textContent]=family==='keyboard'?['','']:n.rotate.split(' / ');
    panel.querySelectorAll('[data-creation-help]').forEach(q=>{
      q.textContent=q.dataset.creationHelp==='wheel'?`${n.move}: color · ${n.choose}: choose · ${n.back}: palette · ${n.adjust}: brightness`:creationHelp(family,false,menuButtons);
    });
  }
  const rotatePreview=delta=>{previewDirection=(previewDirection+delta+8)%8;refresh();};
  panel.highlightCreation=highlight;
  panel.updateControllerFamily=(family,buttons)=>{panel.dataset.controllerFamily=family;menuButtons=buttons||menuButtons;updateLabels();};
  panel.creationNavigate=({x=0,y=0,accept=false,back=false,adjust=false,rotate=0})=>{
    if(rotate){rotatePreview(rotate);return;}
    if(wheel){if(adjust)popup.querySelector('button').click();else if(back)wheel.back();else if(accept)wheel.accept();else if(x||y)wheel.move(x,y);return;}
    if(back){if(popup)close();else if(carousel)finishStyle();else onBack();return;}
    if(x||y){const list=buttons(),grid=popup?.querySelector('.creation-palette');let index=popup?popupFocus:s.focus;
      if(grid)index=y?Math.max(0,Math.min(16,index+y*4)):(index<16?Math.floor(index/4)*4+(index%4+x+4)%4:0);
      else if(carousel&&x&&(carousel.trigger===list[index]||carousel.controls.contains(list[index]))){carousel.step(x);return;}
      else if(!popup){const next=x<0&&optionsColumn.contains(list[index])?right:spatialMenuNeighbor(list,list[index],x,y);index=Math.max(0,list.indexOf(next));}
      else index=(index+(y||x)+list.length)%list.length;
      if(popup)popupFocus=index;else s.focus=index;highlight();if(grid){const color=list[index]?.dataset.color;if(color)previewColor(colorEdit.key,color);list[index]?.focus({preventScroll:true});}
    }
    if(accept)buttons()[popup?popupFocus:s.focus]?.click();
  };
  panel.addEventListener('focusin',e=>{const index=buttons().indexOf(e.target);if(index>=0){if(popup)popupFocus=index;else s.focus=index;highlight();}});
  // Trap Tab within this player's pop-up without blocking other controllers.
  panel.addEventListener('keydown',e=>{if(popup&&e.key==='Tab'){e.preventDefault();const list=[...popup.querySelectorAll('button,input[type=range]')],index=list.indexOf(document.activeElement);list[(index+(e.shiftKey?-1:1)+list.length)%list.length]?.focus();}});
  updateLabels();refresh();
  const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(positionColorPopup):null;sizeObserver?.observe(previewRow);sizeObserver?.observe(panel);
  let lastPreview=-Infinity;
  const animate=t=>{if(!panel.isConnected){sizeObserver?.disconnect();return;}if(t-lastPreview>100){positionColorPopup();preview();lastPreview=t;}requestAnimationFrame(animate);};
  requestAnimationFrame(animate);
}
