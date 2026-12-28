import {TAROT_CARDS} from './tarot-card-data.mjs';
import {TAROT_SPREADS,synthesizeTarot} from './tarot-reading.mjs';
const el=(tag,text='',cls='')=>{const node=document.createElement(tag);node.textContent=text;node.className=cls;return node;};
function cardArt(index,{reversed=false,flip=false}={}){
 const art=el('div','','tarot-card-art');art.style.setProperty('--sx',(index%10)*100/9+'%');art.style.setProperty('--sy',Math.floor(index/10)*100/7+'%');
 art.classList.toggle('tarot-reversed',reversed);art.classList.toggle('tarot-flip',flip);return art;
}
function cardFace(card,shown,position,{current=false,flip=false}={}){
 const figure=el('figure','','tarot-card');figure.classList.toggle('tarot-current',current);
 const art=cardArt(shown?card.id:78,{reversed:shown&&card.reversed,flip});
 art.setAttribute('role','img');art.setAttribute('aria-label',shown?TAROT_CARDS[card.id].name+(card.reversed?' reversed':' upright'):'Face-down tarot card');
 figure.append(art,el('figcaption',position,'tarot-position'));return figure;
}
function stack(){
 const s=el('div','','tarot-stack');
 for(let n=0;n<4;n++){const card=cardArt(78);card.style.setProperty('--stack',n);s.append(card);}
 return s;
}
export function tarotPanel(panel,g,p,view,button,action){
 const u=p.ui,t=view.tarot,spread=TAROT_SPREADS[t.spread];
 const root=el('section','','tarot-reading');root.setAttribute('role','dialog');root.setAttribute('aria-label','Madam Rowan’s Tarot table');
 const head=el('div','','tarot-heading');head.append(el('small','THE THREE BROOMSTICKS · A TABLE IN THE CORNER'),el('h2',spread?.name||'The cards remember'),el('span',spread?t.revealed+' / '+t.cards.length+' cards turned':'A private reflection','tarot-count'));
 const table=el('div','','tarot-table');table.classList.toggle('tarot-setup',!spread);table.append(stack());
 const cloth=el('div','','tarot-cloth');
 if(spread){
  const grid=el('div','','tarot-spread '+(t.spread==='cross'?'tarot-cross':'tarot-three'));
  for(const [i,card] of t.cards.entries()){
   const slot=cardFace(card,i<t.revealed,spread.positions[i][0],{current:i===t.at&&t.screen!=='summary'});
   slot.dataset.position=i+1;slot.style.gridArea=t.spread==='cross'?['center','center','foundation','past','aim','near','self','around','hopes','outcome'][i]:'auto';
   grid.append(slot);
  }
  cloth.append(grid);
  if(t.screen==='question'||t.screen==='draw'){
   const card=t.cards[t.at],shown=t.screen==='question',inspector=el('aside','','tarot-card-inspector');
   inspector.append(cardFace(card,shown,spread.positions[t.at][0],{flip:shown&&Number.isFinite(t.flipAt)&&Date.now()-t.flipAt<800,current:true}));
   if(shown){const data=TAROT_CARDS[card.id];inspector.append(el('strong',data.name+(card.reversed?' · Reversed':'')),el('small','Look for '+data.questions[t.q].motif+'.','tarot-motif'));}
   else inspector.append(el('small','Turn the card to begin','tarot-motif'));
   cloth.append(inspector);
  }
 }else{
  const welcome=el('div','','tarot-welcome');welcome.append(cardArt(78),el('strong','An old deck, a quiet moment.'),el('p','The original 1909 Rider–Waite–Smith illustrations by Pamela Colman Smith.'));cloth.append(welcome);
 }
 table.append(cloth);
 const scroll=el('div','','tarot-scroll');scroll.append(table);
 if(t.screen==='summary'&&t.long){const text=el('section','','tarot-details');text.append(el('h3','The pattern on the table'));for(const line of synthesizeTarot(t).details)text.append(el('p',line));scroll.append(text);}
 const body=el('footer','','tarot-speaker');const portrait=el('canvas','','npc-dialogue-portrait');portrait.width=200;portrait.height=220;portrait.dataset.portrait='npc';portrait.setAttribute('aria-label','Madam Rowan · live portrait');
 const speech=el('div','','tarot-speech');speech.append(el('small',view.npc.name),el('p',view.text,'tarot-utterance'));
 const nav=el('nav','','tarot-choices');nav.setAttribute('aria-label','Reading responses');
 for(const [i,choice] of view.choices.entries()){
  const b=button(choice.label,'npc-choice-'+i,()=>{if(p.ui!==u)return;u.index=i;action(g,p,choice.action);});
  b.type='button';b.className='npc-dialogue-choice';b.dataset.index=i;b.classList.toggle('selected',i===u.index);b.setAttribute('aria-current',String(i===u.index));nav.append(b);
 }
 speech.append(nav);const help=panel.npcDialogueControls;speech.append(el('small',`${help.select} · choose   ${help.accept} · confirm   ${help.close} · leave`,'tarot-controls'));
 body.append(portrait,speech);root.append(head,scroll,body);panel.append(root);
}
