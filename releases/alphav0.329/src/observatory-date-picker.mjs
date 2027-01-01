// Gregorian calendar, no browser-native date widgets or external services.
// A conservative product range, not a claim that the ephemeris stops here.
export const OBSERVATORY_DATE_MIN=1800,OBSERVATORY_DATE_MAX=2100;
const PAGE=12;
export const OBSERVATORY_MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const pad=n=>String(n).padStart(2,'0');
export function calendarDays(year,month){
 if(!Number.isInteger(year)||!Number.isInteger(month)||month<1||month>12)throw new RangeError('Invalid calendar month');
 return [31,(year%4===0&&(year%100!==0||year%400===0))?29:28,31,30,31,30,31,31,30,31,30,31][month-1];
}
export function calendarGrid(year,month){
 const first=new Date(Date.UTC(year,month-1,1)).getUTCDay(),days=calendarDays(year,month);
 return Array.from({length:Math.ceil((first+days)/7)*7},(_,i)=>i<first||i>=first+days?null:i-first+1);
}
export function dateInObservatoryRange(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/.exec(String(value).trim());
 if(!m)return false;
 const [,y,mn,d,h='00',mm='00']=m,year=+y,month=+mn,day=+d;
 return year>=OBSERVATORY_DATE_MIN&&year<=OBSERVATORY_DATE_MAX&&month>=1&&month<=12&&day>=1&&day<=calendarDays(year,month)&&+h<=23&&+mm<=59;
}
export function calendarDraft(value,fallback='2000-01-01 12:00'){
 const valid=String(dateInObservatoryRange(value)?value:dateInObservatoryRange(fallback)?fallback:'2000-01-01 12:00').trim();
 const m=/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/.exec(valid);
 return {year:+m[1],month:+m[2],day:+m[3],hour:+(m[4]??12),minute:+(m[5]??0)};
}
export function calendarField(d){return `${d.year}-${pad(d.month)}-${pad(d.day)} ${pad(d.hour)}:${pad(d.minute)}`;}
export function calendarYearPage(year){return OBSERVATORY_DATE_MIN+Math.floor((clamp(year,OBSERVATORY_DATE_MIN,OBSERVATORY_DATE_MAX)-OBSERVATORY_DATE_MIN)/PAGE)*PAGE;}
export function calendarPageYears(start){return Array.from({length:PAGE},(_,i)=>start+i).filter(y=>y>=OBSERVATORY_DATE_MIN&&y<=OBSERVATORY_DATE_MAX);}
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=String(text);return e;};
export function createObservatoryDatePicker({onUse,onClose}){
 const panel=node('section','observatory-date-picker');panel.hidden=true;panel.setAttribute('aria-label','Choose a specific observing date');
 const title=node('h3','observatory-date-title'),summary=node('p','observatory-date-summary'),pages=node('div','observatory-date-pages'),grid=node('div','observatory-date-grid'),footer=node('div','observatory-date-footer');
 const b=(label,action,fn)=>{const e=node('button','',label);e.type='button';e.dataset.calendarAction=action;e.addEventListener('click',fn);return e;};
 let draft=null,stage='year',page=OBSERVATORY_DATE_MIN;let current=[],cols=3,use=null;
 const cancel=b('Cancel','cancel',()=>close()),back=b('Back','back',()=>previous()),prev=b('‹','page-prev',()=>movePage(-1)),next=b('›','page-next',()=>movePage(1));
 prev.setAttribute('aria-label','Previous years or month');next.setAttribute('aria-label','Next years or month');
 const pageLabel=node('strong','observatory-date-page-label');
 pages.append(prev,pageLabel,next);
 panel.append(title,summary,pages,grid,footer);
 function focus(target){target?.focus({preventScroll:true});target?.scrollIntoView?.({block:'nearest',inline:'nearest'});}
 function close(restore=true){if(panel.hidden)return false;panel.hidden=true;onClose?.(restore);return true;}
 function previous(){if(stage==='day'){stage='month';render(draft.month);return true;}if(stage==='month'){stage='year';page=calendarYearPage(draft.year);render(draft.year);return true;}return close();}
 function movePage(dir){
  if(stage==='year'){const n=clamp(page+dir*PAGE,OBSERVATORY_DATE_MIN,calendarYearPage(OBSERVATORY_DATE_MAX));if(n!==page){page=n;render(dir>0?page:Math.min(page+PAGE-1,OBSERVATORY_DATE_MAX));}}
  else if(stage==='month'){const y=clamp(draft.year+dir,OBSERVATORY_DATE_MIN,OBSERVATORY_DATE_MAX);if(y!==draft.year){draft.year=y;draft.day=Math.min(draft.day,calendarDays(y,draft.month));render(draft.month);}}
  else {const n=(draft.year-OBSERVATORY_DATE_MIN)*12+draft.month-1+dir,max=(OBSERVATORY_DATE_MAX-OBSERVATORY_DATE_MIN)*12+11;if(n<0||n>max)return;draft.year=OBSERVATORY_DATE_MIN+Math.floor(n/12);draft.month=n%12+1;draft.day=Math.min(draft.day,calendarDays(draft.year,draft.month));render(draft.day);}
 }
 function render(wanted){
  const values=stage==='year'?calendarPageYears(page):stage==='month'?Array.from({length:12},(_,i)=>i+1):calendarGrid(draft.year,draft.month);
  const selected=stage==='year'?draft.year:stage==='month'?draft.month:draft.day;
  title.textContent=stage==='year'?'Choose year':stage==='month'?'Choose month':'Choose day';
  summary.textContent=stage==='year'?`Dates ${OBSERVATORY_DATE_MIN}–${OBSERVATORY_DATE_MAX}`:stage==='month'?String(draft.year):`${OBSERVATORY_MONTHS[draft.month-1]} ${draft.year}`;
  pageLabel.textContent=stage==='year'?`${page}–${values.at(-1)}`:stage==='month'?String(draft.year):OBSERVATORY_MONTHS[draft.month-1];
  const atStart=stage==='year'?page===OBSERVATORY_DATE_MIN:stage==='month'?draft.year===OBSERVATORY_DATE_MIN:draft.year===OBSERVATORY_DATE_MIN&&draft.month===1;
  const atEnd=stage==='year'?page===calendarYearPage(OBSERVATORY_DATE_MAX):stage==='month'?draft.year===OBSERVATORY_DATE_MAX:draft.year===OBSERVATORY_DATE_MAX&&draft.month===12;
  prev.disabled=atStart;next.disabled=atEnd;panel.dataset.calendarStage=stage;
  grid.replaceChildren();footer.replaceChildren();cols=stage==='day'?7:3;current=[];
  if(stage==='day')for(const label of ['Su','Mo','Tu','We','Th','Fr','Sa'])grid.append(node('span','observatory-date-weekday',label));
  values.forEach((value,i)=>{
   if(value===null){grid.append(node('span','observatory-date-blank'));return;}
   const button=b(stage==='month'?OBSERVATORY_MONTHS[value-1]:value,stage+'-'+value,()=>{
    if(stage==='year'){draft.year=value;draft.day=Math.min(draft.day,calendarDays(draft.year,draft.month));stage='month';render(draft.month);}
    else if(stage==='month'){draft.month=value;draft.day=Math.min(draft.day,calendarDays(draft.year,draft.month));stage='day';render(draft.day);}
    else {draft.day=value;render(value);focus(use);}
   });
   button.dataset.calendarIndex=String(i);button.dataset.calendarValue=String(value);
   button.setAttribute('aria-pressed',String(value===selected));
   if(stage==='day')button.setAttribute('aria-label',`${OBSERVATORY_MONTHS[draft.month-1]} ${value}, ${draft.year}`);
   current.push(button);grid.append(button);
  });
  footer.append(cancel);
  if(stage!=='year')footer.append(back);
  use=null;
  if(stage==='day'){use=b('Use date','use',()=>{const value=calendarField(draft);close(false);onUse?.(value);});footer.append(use);}
  focus(current.find(e=>+e.dataset.calendarValue===wanted)||current.find(e=>+e.dataset.calendarValue===selected)||current[0]||cancel);
 }
 function open(value){
  draft=calendarDraft(value);stage='year';page=calendarYearPage(draft.year);panel.hidden=false;render(draft.year);
 }
 function key(code,shift=false){
  if(panel.hidden)return false;
  if(code==='Escape')return previous();
  if(code==='Tab'){const controls=[prev,next,...current,cancel,...(stage!=='year'?[back]:[]),...(use?[use]:[])].filter(e=>!e.disabled);const i=controls.indexOf(document.activeElement);focus(controls[(Math.max(0,i)+(shift?-1:1)+controls.length)%controls.length]);return true;}
  if(code==='PageUp'||code==='PageDown'){movePage(code==='PageUp'?-1:1);return true;}
  const focused=document.activeElement,idx=current.indexOf(focused);
  if(code==='Home'||code==='End'){focus(current[code==='Home'?0:current.length-1]);return true;}
  const delta={ArrowUp:-cols,ArrowDown:cols,ArrowLeft:-1,ArrowRight:1}[code];
  if(!delta)return false;
  const visible=[prev,next,...current,cancel,...(stage!=='year'?[back]:[]),...(use?[use]:[])].filter(e=>!e.disabled);
  if(idx>=0){
   const i=+focused.dataset.calendarIndex,target=i+delta;
   const nextCell=current.find(e=>+e.dataset.calendarIndex===target);
   if(nextCell){focus(nextCell);return true;}
   // At an empty date tile, search the nearest valid cell in that direction;
   // at the first/last row expose page buttons and footer instead.
   if(code==='ArrowUp'){focus(!prev.disabled?prev:next.disabled?current[0]:next);return true;}
   if(code==='ArrowDown'){focus(use||back||cancel);return true;}
  }
  const at=visible.indexOf(focused),direction=delta<0?-1:1;
  focus(visible[(Math.max(0,at)+direction+visible.length)%visible.length]);return true;
 }
 return {panel,open,cancel:close,back:previous,key,page:movePage,get isOpen(){return !panel.hidden;}};
}
