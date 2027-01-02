import {TAROT_CARDS} from './tarot-card-data.mjs';
import {TAROT_SYMBOL_GUIDE} from './tarot-symbol-guide.mjs';
import {TAROT_WITCH,TAROT_SPREADS,TAROT_DEAL_MS,tarotDealDuration,synthesizeTarot,tarotCanReflect,tarotSymbolIncluded} from './tarot-reading.mjs';
const el=(tag,text='',cls='')=>{const node=document.createElement(tag);node.textContent=text;node.className=cls;return node;};
function cardArt(index,{reversed=false,flip=false}={}){
 const art=el('div','','tarot-card-art');art.style.setProperty('--sx',(index%10)*100/9+'%');art.style.setProperty('--sy',Math.floor(index/10)*100/7+'%');
 art.classList.toggle('tarot-reversed',reversed);art.classList.toggle('tarot-flip',flip);return art;
}
const faceName=(card)=>TAROT_CARDS[card.id].name+(card.reversed?' · Reversed':'');
const dealTimers=new WeakMap();
const slots=['present','crossing','foundation','past','aim','near','self','around','hopes','outcome'];
function deck(){
 const figure=el('div','','tarot-deck');figure.setAttribute('role','img');figure.setAttribute('aria-label','One unopened tarot deck');
 figure.append(cardArt(78));return figure;
}
function revealedCard(card,shown,position,{current=false,focused=false,flip=false,dealing=false,i=0,click}={}){
 const figure=el('figure','','tarot-card');figure.dataset.position=i+1;
 figure.classList.toggle('tarot-current',current);figure.classList.toggle('tarot-card-focused',focused);
 const art=cardArt(shown?card.id:78,{reversed:shown&&card.reversed,flip});
 art.setAttribute('role','img');art.setAttribute('aria-label',shown?faceName(card):'Face-down tarot card');
 figure.append(art);
 if(!dealing){const label=el('figcaption',position,'tarot-position');figure.append(label);}
 if(shown){
  const b=el('button','','tarot-card-hit');b.type='button';b.setAttribute('aria-label','Inspect '+faceName(card)+' · '+position);b.title='Inspect '+faceName(card);b.onclick=click;figure.append(b);
 }
 return figure;
}
// Intentionally emphasize no more than a few actual card/position/meaning words
// per paragraph. Text nodes only: no card or response string becomes HTML.
function emphasize(node,text,terms,max=4){
 text=String(text||'');const lower=text.toLocaleLowerCase(),picks=[];
 for(const term of [...new Set(terms.filter(Boolean))]){
  const key=String(term).trim().toLocaleLowerCase();if(key.length<3||picks.length>=max)continue;
  const i=lower.indexOf(key);if(i<0||picks.some(p=>i<p.end&&i+key.length>p.start))continue;
  picks.push({start:i,end:i+key.length});
 }
 picks.sort((a,b)=>a.start-b.start);let from=0;
 for(const p of picks){node.append(document.createTextNode(text.slice(from,p.start)),el('strong',text.slice(p.start,p.end),'tarot-keyword'));from=p.end;}
 node.append(document.createTextNode(text.slice(from)));return node;
}
function meaningfulTerms(t){
 const card=t.cards[t.at],data=card&&TAROT_CARDS[card.id],pos=TAROT_SPREADS[t.spread]?.positions[t.at];
 const meaning=data&&(card.reversed?data.reversed:data.upright),resonance=t.interlude&&TAROT_SYMBOL_GUIDE[t.interlude.cardId]?.[t.interlude.symbol]?.label;
 return [resonance,t.interlude&&TAROT_CARDS[t.interlude.cardId]?.name,data?.name,pos?.[0],data?.questions?.[1]?.motif,...(meaning?.split(/,| and | or /).map(v=>v.trim())||[]),'past, present and possible future','Celtic Cross','final reading','your question','general reading','tarot card reading'];
}
// Annotate the actual unchanged atlas card. Marker rails are sorted by motif
// height with a minimum gap; short leaders point to the precise in-art anchor.
function guideLayout(nodes,reversed){
 const items=nodes.map((n,i)=>({...n,i,ax:22+126*(reversed?1-n.x:n.x),ay:218*(reversed?1-n.y:n.y)}));
 for(const side of [0,1]){
  const group=items.filter(n=>(n.ax>=85?1:0)===side).sort((a,b)=>a.ay-b.ay||a.i-b.i);
  for(let i=0;i<group.length;i++){const n=group[i];n.mx=side?160:10;n.my=Math.max(14+i*32,Math.min(204-(group.length-1-i)*32,n.ay));if(i)n.my=Math.max(n.my,group[i-1].my+32);}
 }
 return items;
}
function symbolCard(card,nodes,selected,action,g,p){
 const wrap=el('div','','tarot-annotated-card');wrap.append(cardArt(card.id,{reversed:card.reversed}));
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 170 218');svg.setAttribute('aria-hidden','true');svg.classList.add('tarot-symbol-lines');
 const make=(name,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
 for(const n of guideLayout(nodes,card.reversed)){
  const active=n.i===selected,line=make('polyline',{points:`${n.mx},${n.my} ${n.mx<85?21:149},${n.my} ${n.ax},${n.ay}`,class:'tarot-symbol-leader'+(active?' selected':'')});svg.append(line,make('circle',{cx:n.ax,cy:n.ay,r:active?2.1:1.5,class:'tarot-symbol-anchor'+(active?' selected':'')}));
  const b=el('button',String(n.i+1),'tarot-symbol-marker'+(active?' selected':''));b.type='button';b.style.left=n.mx/170*100+'%';b.style.top=n.my/218*100+'%';b.setAttribute('aria-label',`Symbol ${n.i+1}: ${n.label}`);b.setAttribute('aria-pressed',String(active));b.onclick=()=>action(g,p,'tarot:inspect-symbol:'+n.i);wrap.append(b);
 }
 wrap.append(svg);return wrap;
}
function inspectCard(t,action,g,p){
 const index=t.inspect,card=t.cards[index],data=TAROT_CARDS[card.id],position=TAROT_SPREADS[t.spread].positions[index],nodes=TAROT_SYMBOL_GUIDE[card.id],selected=Math.max(0,Math.min(nodes.length-1,t.inspectSymbol||0));
 const cover=el('section','','tarot-modal');cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label',faceName(card));
 const box=el('div','','tarot-modal-box tarot-symbol-modal');
 box.append(el('h3',faceName(card)),el('small',position[0],'tarot-modal-position'));
 const info=el('div','','tarot-modal-body tarot-guide-body');info.append(symbolCard(card,nodes,selected,action,g,p));
 const copy=el('div','','tarot-modal-copy tarot-symbol-notes');
 copy.append(emphasize(el('p'),position[1],[position[0]]),emphasize(el('p'),card.reversed?data.reversed:data.upright,(card.reversed?data.reversed:data.upright).split(/,| and | or /),2),el('h4','Symbols in the picture'));
 for(const [i,n] of nodes.entries()){
  const note=el('button','','tarot-symbol-note'+(i===selected?' selected':''));note.type='button';note.dataset.symbol=i;note.setAttribute('aria-pressed',String(i===selected));note.onclick=()=>action(g,p,'tarot:inspect-symbol:'+i);
  const title=el('span','','tarot-note-title');title.append(el('span',String(i+1),'tarot-note-number'),el('strong',n.label));note.append(title,el('span',n.text,'tarot-note-copy'));copy.append(note);
 }
 info.append(copy);box.append(info);
 const active=tarotCanReflect(t),included=active&&tarotSymbolIncluded(t,index,selected);
 if(active){const prompt=el('p','','tarot-symbol-prompt');emphasize(prompt,included?nodes[selected].label+' is already part of your reading.':'Do any of these elements speak to you?',[nodes[selected].label,'speak to you']);box.append(prompt);}
 box.append(el('small',active&&!included?'D-pad / shoulders · choose symbol   A · include   B · close':'D-pad / shoulders · choose symbol   A / B · close','tarot-guide-controls'));
 const actions=el('div','','tarot-guide-actions');
 if(active){const b=el('button',included?'Already in your reading':'This symbol speaks to me','tarot-modal-close tarot-symbol-include');b.type='button';b.disabled=included;b.onclick=()=>action(g,p,'tarot:inspect-include');actions.append(b);}
 const b=el('button','Close card','tarot-modal-close');b.type='button';b.onclick=()=>action(g,p,'tarot:inspect-close');actions.append(b);box.append(actions);cover.append(box);
 requestAnimationFrame(()=>{if(!cover.isConnected)return;const n=copy.querySelector('.tarot-symbol-note.selected');if(n&&selected>0)n.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});});return cover;
}
function reflectionDetail(t){
 const read=synthesizeTarot(t),text=el('section','','tarot-details');text.append(el('h3','Full card reflection'));
 for(const [i,line] of read.details.entries()){const card=t.cards[i],data=TAROT_CARDS[card.id];text.append(emphasize(el('p'),line,[data.name,TAROT_SPREADS[t.spread].positions[i][0],...((t.resonances||[]).filter(r=>r.at===i&&r.cardId===card.id).map(r=>TAROT_SYMBOL_GUIDE[r.cardId][r.symbol].label)),...((card.reversed?data.reversed:data.upright).split(/,| and | or /))],4));}
 const balances=[['Steadiness or information','Readiness'],['Practical facts','Feelings and values'],['Reflection','Taking a step'],['Circumstances','Personal choices']];
 const meter=el('div','','tarot-reflection-meter');meter.setAttribute('aria-label','Reflection balance from your answers');meter.append(el('h3','What your answers emphasized'));
 for(const [i,[left,right]] of balances.entries()){
  const row=el('div','','tarot-meter-row'),labels=el('div','','tarot-meter-labels');labels.append(el('span',left),el('span',right));
  const bar=el('div','','tarot-meter-track'),fill=el('span','','tarot-meter-fill');const strength=Math.max(-1,Math.min(1,read.score[i]/Math.max(1,t.cards.length*1.5)));
  fill.style.left=(strength>=0?50:50+strength*50)+'%';fill.style.width=Math.abs(strength)*50+'%';bar.append(fill);row.append(labels,bar);meter.append(row);
 }
 text.append(meter);return text;
}
export function tarotPanel(panel,g,p,view,button,action){
 const u=p.ui,t=view.tarot,spread=TAROT_SPREADS[t.spread],dealing=t.screen==='dealing',readerName=view.npc?.name||TAROT_WITCH.name;
 const root=el('section','','tarot-reading');root.setAttribute('role','dialog');root.setAttribute('aria-label',readerName+'’s Tarot reading');
 const table=el('div','','tarot-table');table.classList.toggle('tarot-setup',!spread);
 const cloth=el('div','','tarot-cloth');
 if(spread){
  const head=el('div','','tarot-heading');head.append(el('h2',spread.name),el('span',dealing?'Dealing the cards':t.revealed+' / '+t.cards.length+' revealed','tarot-count'));root.append(head);
  const grid=el('div','','tarot-spread '+(t.spread==='cross'?'tarot-cross':'tarot-three'));grid.classList.toggle('tarot-dealing',dealing);
  for(const [i,card] of t.cards.entries()){
   const slot=revealedCard(card,i<t.revealed,spread.positions[i][0],{i,dealing,current:i===t.at&&t.screen!=='summary',focused:i===t.cardFocus,flip:i===t.at&&i<t.revealed&&Number.isFinite(t.flipAt)&&Date.now()-t.flipAt<750,click:()=>{if(p.ui===u&&!t.leaveConfirm)action(g,p,'tarot:inspect:'+i);}});
   slot.style.gridArea=t.spread==='cross'?slots[i]:'auto';
   if(dealing){const elapsed=Math.max(0,Date.now()-(t.dealUntil-tarotDealDuration(t)));slot.style.setProperty('--deal-delay',i*TAROT_DEAL_MS-elapsed+'ms');}
   grid.append(slot);
  }
  cloth.append(grid);
  if(dealing){
   const source=deck();source.classList.add('tarot-deal-source');source.setAttribute('aria-label','The deck dealing the cards');cloth.append(source);
   requestAnimationFrame(()=>{
    if(!source.isConnected)return;
    const sx=source.offsetLeft+source.offsetWidth/2,sy=source.offsetTop+source.offsetHeight/2;
    for(const slot of grid.children){
     const centered=t.spread==='cross';const x=grid.offsetLeft+slot.offsetLeft+(centered?0:slot.offsetWidth/2),y=grid.offsetTop+slot.offsetTop+(centered?0:slot.offsetHeight/2);
     slot.style.setProperty('--deal-x',sx-x+'px');slot.style.setProperty('--deal-y',sy-y+'px');
    }
   });
   // The deal is clocked in presentation time, even when the world pauses.
   // A rebuild or co-op panel elsewhere cannot expose or advance a card.
   const timer=Math.max(0,t.dealUntil-Date.now())+30;
   if(dealTimers.get(t)!==t.dealUntil){dealTimers.set(t,t.dealUntil);setTimeout(()=>{if(p.ui===u&&u.tarot===t&&t.screen==='dealing')action(g,p,'tarot:dealt');},timer);}
  }
 }else cloth.append(deck());
 table.append(cloth);
 const scroll=el('div','','tarot-scroll');scroll.append(table);
 if(t.screen==='summary'&&!t.leaveConfirm&&t.inspect==null){const final=el('section','','tarot-details tarot-final');final.append(el('h3','Your final reading'),emphasize(el('p'),view.text,[...t.cards.map(c=>TAROT_CARDS[c.id].name),'your question','your choices'],Math.min(12,t.cards.length+2)));scroll.append(final);if(t.long)scroll.append(reflectionDetail(t));}
 const body=el('footer','','tarot-speaker');
 const portrait=el('canvas','','npc-dialogue-portrait');portrait.width=200;portrait.height=220;portrait.dataset.portrait='npc';portrait.setAttribute('aria-label',readerName+' · live portrait');
 const speech=el('div','','tarot-speech'),utterance=emphasize(el('p','','tarot-utterance'),t.screen==='summary'&&!t.leaveConfirm&&t.inspect==null?'Take your time with your reading.':view.text,meaningfulTerms(t));speech.append(utterance);
 const nav=el('nav','','tarot-choices');nav.setAttribute('aria-label','Reading responses');
 const inModal=t.inspect!=null;nav.classList.toggle('tarot-inactive',inModal);if(inModal)nav.setAttribute('aria-hidden','true');
 for(const [i,choice] of view.choices.entries()){
  if(inModal)continue;
  const b=button(choice.label,'npc-choice-'+i,()=>{if(p.ui!==u)return;u.index=i;action(g,p,choice.action);});
  b.type='button';b.className='npc-dialogue-choice';b.dataset.index=i;
  const selected=t.cardFocus==null&&!inModal&&i===u.index;
  b.classList.toggle('selected',selected);b.setAttribute('aria-current',String(selected));nav.append(b);
 }
 speech.append(nav);const help=panel.npcDialogueControls||{select:'Arrows / D-pad',accept:'Confirm',close:'Back'};
 if(t.revealed&&!t.leaveConfirm&&!inModal&&!t.interlude){
  const route=el('button',t.cardFocus==null?'Inspect revealed cards':'Return to responses','tarot-focus-button');route.type='button';route.onclick=()=>action(g,p,'tarot:cards');speech.append(route);
 }
 speech.append(el('small',t.cardFocus!=null?'Left/right · choose card   '+help.accept+' · inspect   Down · responses':help.select+' · choose   '+help.accept+' · confirm   '+help.close+' · leave','tarot-controls'));
 body.append(portrait,speech);root.append(scroll,body);
 if(inModal)root.append(inspectCard(t,action,g,p));
 panel.append(root);
 // Focus the selected card/reading detail after a controller action, but
 // never shift the page or another explorer’s own dialogue.
 if(t.screen==='summary'&&!inModal&&!t.leaveConfirm)requestAnimationFrame(()=>{if(p.ui===u&&root.isConnected){const target=scroll.querySelector(t.long?'.tarot-details:not(.tarot-final)':'.tarot-final');if(target)scroll.scrollTop=target.offsetTop-scroll.offsetTop;}});
 if(t.cardFocus!=null&&!inModal)root.querySelector('.tarot-card-focused')?.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
}
