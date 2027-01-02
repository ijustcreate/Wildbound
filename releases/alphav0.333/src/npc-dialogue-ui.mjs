import {BOARD_DISPLACEMENT_TEXT} from './board-displacement-tutorial.mjs';
import {drawGeometryLessonPanel} from './hogwarts-geometry-art.mjs';
import {drawCemeteryResident} from './cemetery-resident-art.mjs';
import {mountUniversalDialogue} from './universal-dialogue.mjs';
import {npcDialogueView, npcDialogueAction} from './npc-quests.mjs';
import {dialogueTurn} from './dialogue-mouth.mjs';
import {drawReedwatchActor} from './reedwatch-art.mjs';
import {drawMysteryDog} from './mystery-inc-art.mjs';
import {drawFlooHearth} from './floo-art.mjs';
import {drawLagoonMermaidPortrait} from './lagoon-mermaid-art.mjs';
import {DIAGON_VISITING_CREATURE_BOUNDS,drawDiagonVisitingCreature} from './diagon-visiting-creature-art.mjs';
import {paintDiagonVisitorForm} from './diagon-visitor-render.mjs';
import {drawHolidayCast} from './holiday-cast-art.mjs';
import {controllerButtonNames} from './controls.mjs';
import {ITEMS} from './items.mjs';
import {drawItem} from './item-art.mjs';
import {drawDivinationCrystalPortrait} from './hogwarts-divination-art.mjs';
import {cameraSettings} from './multiplayer-camera.mjs';
import {drawHoneyCat} from './honey-cat.mjs';
import {tarotPanel} from './tarot-panel.mjs';
import {saberForgePanel} from './saber-forge-ui.mjs';

const el = (tag, text = '', cls = '') => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
};

function rewardText(value) {
  if (value == null) return '';
  if (typeof value !== 'object') return ITEMS[value]?.name || String(value).replaceAll('_', ' ');
  if (Array.isArray(value)) return value.map(rewardText).filter(Boolean).join(' · ');
  if (value.label || value.name) return String(value.label || value.name);
  if (value.type) return `${value.qty ?? 1} × ${ITEMS[value.type]?.name || String(value.type).replaceAll('_', ' ')}`;
  return Object.entries(value).map(([key, amount]) =>
    `${rewardText(amount)} ${key.replaceAll('_', ' ')}`).join(' · ');
}

export function npcDialoguePanel(panel, g, p, button) {
  const u = p.ui, view = npcDialogueView(g, p);
  if(u.boardDisplacementTutorial){
    const head=panel.querySelector('header');if(head)head.textContent=p.name+' · Away from the board';
    const section=el('section','','npc-dialogue-body');section.setAttribute('role','dialog');section.setAttribute('aria-label','Away from the board');section.style.cssText='padding:16px;max-width:420px;line-height:1.5';
    section.append(el('h2','Away from the board'),el('p',BOARD_DISPLACEMENT_TEXT,'npc-dialogue-text'));
    const next=button('Continue','board-displacement:continue',()=>npcDialogueAction(g,p,'board-displacement:continue'));next.classList.add('npc-dialogue-choice','selected');section.append(next,el('small',p.device==='keyboard'?'Enter · Continue   Esc · Close':controllerButtonNames(p.controllerFamily||'generic')[0]+' · Continue','npc-dialogue-help'));
    const close=panel.querySelector('[data-action="close"]');if(close)close.onclick=()=>npcDialogueAction(g,p,'close');
    panel.append(section);return;
  }
  panel.classList.toggle('saber-forge-session',!!view?.forge);
  const party=!!u.partyTravel,invite=!!u.flooInvite;
  const inviteTitle=party?'Travel together?':invite?(view?.title||'Travel by Floo Powder'):null;
  panel.npcDialogueView = view;
  dialogueTurn(p,view);
  const names = controllerButtonNames(p.controllerFamily || 'generic');
  const controls = panel.npcDialogueControls || (p.device === 'keyboard'
    ? {accept: 'Enter', close: 'Esc', select: 'Arrows'}
    : {accept: names[0], close: names[1], select: 'D-pad'});
  const npc = view?.npc;
  const head = panel.querySelector('header');
  if (head) head.textContent = `${p.name} · ${party?'Party travel':invite?'Floo Invitation':u.hogwartsCrystal?'Crystal Reading':view?.twilightLucid?'Dreamember':view?.twilightMumble?'Twilight':'Conversation'}`;
  const close = panel.querySelector('[data-action="close"]');
  if (close) {
    const closeLabel=party?'Decline party travel':invite?'Decline Floo invitation':'End conversation';
    close.setAttribute('aria-label', `${closeLabel} · ${controls.close}`);
    close.title = `${controls.close} · ${closeLabel}`;
    close.textContent='×';
    close.onclick = () => { if (p.ui === u) npcDialogueAction(g, p, 'close'); };
  }
  panel.classList.toggle('tarot-session',!!view?.tarot);
  if(view?.tarot){panel.classList.remove('universal-dialogue-panel','ud-rich','ud-travel','ud-twilight','ud-narrow','ud-touch');if(head)head.textContent=view.npc.name+' · Tarot Card Reader';tarotPanel(panel,g,p,view,button,npcDialogueAction);return;}
  if(view?.forge){panel.classList.remove('universal-dialogue-panel','ud-rich','ud-travel','ud-twilight','ud-narrow','ud-touch');if(head)head.textContent=p.name+' · Mirror forge';saberForgePanel(panel,g,p,view,button);return;}
  const box = el('section', '', 'npc-dialogue');
  box.classList.toggle('floo-invite-dialogue',invite||party);
  box.classList.toggle('twilight-mumble-dialogue',!!view?.twilightMumble);
  box.classList.toggle('twilight-lucid-dialogue',!!view?.twilightLucid);
  box.classList.toggle('twilight-awakening-dialogue',!!view?.twilightAwakening);
  if(view?.twilightAwakeningStage!=null)box.dataset.awakeningStage=String(view.twilightAwakeningStage);
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', invite?`${inviteTitle} · Invitation for ${p.name}`:
    u.flooHearth?'Choose a fireplace':u.hogwartsCrystal?'Crystal reading':`Conversation with ${npc?.name || 'a friend'}`);
  const cast = el('div', '', 'npc-dialogue-cast');
  if(party)cast.style.display='none';
  for (const [side, actor] of [
    ['npc', npc],
  ]) {
    const portrait = el('figure', '', `npc-dialogue-person npc-dialogue-${side}`);
    const canvas = el('canvas', '', 'npc-dialogue-portrait');
    canvas.width = 200; canvas.height = 220;
    canvas.dataset.portrait = side;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', invite?'Fireplace with green Floo flames':`${actor?.name || 'Friend'} · live portrait`);
    portrait.append(canvas); cast.append(portrait);
  }
  const body = el('div', '', 'npc-dialogue-body');
  const heading = el('div', '', 'npc-dialogue-heading');
  heading.append(el('h2',u.arcadePrizeBooth?'Prize Booth':inviteTitle||npc?.name||'A friendly face'));
  const subtitle=party?'For '+p.name:invite?`For ${p.name}`:u.arcadePrizeBooth?'':view?.title||npc?.title;
  if(subtitle)heading.append(el('small',subtitle,'npc-dialogue-subtitle'));
  const description=el('p',view?.text||(invite?'This Floo invitation has expired.':
    'Our friend has stepped away. You can close this conversation.'),'npc-dialogue-text');
  if(npc?.carolKind==='christmas-yet-to-come')description.replaceChildren(el('em',view.text));
  if(invite){
    description.id=`floo-invite-${encodeURIComponent(p.id)}`;
    box.setAttribute('aria-describedby',description.id);
  }
  body.append(heading,description);
  if(u.geometryClass&&['lesson','answer','exam','examFeedback','finished','result'].includes(u.node)){
    const board=el('canvas','','npc-geometry-board');board.width=160;board.height=72;board.style.cssText='display:block;width:100%;max-width:256px;max-height:116px;object-fit:contain;image-rendering:pixelated;margin:4px auto';board.setAttribute('role','img');board.setAttribute('aria-label','Animated enchanted chalkboard showing the current geometry lesson');body.append(board);
  }
  if (view?.quest) {
    const quest = view.quest, card = el('section', '', 'npc-dialogue-quest');
    card.setAttribute('aria-label', 'Quest');
    card.classList.toggle('ready', !!quest.ready);
    card.append(el('strong', quest.title || 'A helping hand'));
    if (quest.description) card.append(el('p', quest.description));
    const progress = Number(quest.progress) || 0, target = Number(quest.target) || 0;
    card.append(el('small', quest.ready ? 'Ready to turn in' : `${progress} / ${target}`, 'npc-dialogue-progress-label'));
    if (target > 0) {
      const meter = el('progress'); meter.max = target; meter.value = Math.max(0, Math.min(target, progress));
      meter.setAttribute('aria-label', `${quest.title || 'Quest'} progress`); card.append(meter);
    }
    const reward = rewardText(quest.reward);
    if (reward) card.append(el('small', `Reward: ${reward}`, 'npc-dialogue-reward'));
    body.append(card);
  }
  if(view?.crystals){
    const row=el('div','');
    row.setAttribute('role','group');row.setAttribute('aria-label','Crystal color');
    row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0';
    for(const [index,[name,color]] of Object.entries(view.crystals).entries()){
      const active=index===u.color;
      const swatch=button('', 'crystal-'+name,()=>{
        if(p.ui===u&&u.forge)npcDialogueAction(g,p,'crystal:'+name);
      });
      swatch.type='button';swatch.title=name;swatch.setAttribute('aria-label',name);
      swatch.setAttribute('aria-pressed',String(active));
      swatch.style.cssText='width:26px;min-width:26px;height:26px;min-height:26px;padding:0;margin:1px;'+
        'border-radius:50%;background:'+color+';border:2px solid '+(name==='Black'?'#bc88ff':'#312335')+
        (active?';outline:2px solid #ffce6e;outline-offset:1px':'');
      row.append(swatch);
    }
    body.append(row);
  }
  const choices = el('nav', '', 'npc-dialogue-choices');
  choices.setAttribute('aria-label', invite?'Floo invitation response':u.flooHearth?'Floo destinations':view?.roomDirectory?'Hogwarts rooms':'Conversation choices');
  const node = u.node;
  for (const [index, choice] of (view?.choices || []).entries()) {
    const selected = index === (u.index ?? 0);
    const b = button('', `npc-choice-${index}`, () => {
      if (p.ui !== u || u.node !== node || choice.disabled) return;
      u.index = index;
      npcDialogueAction(g, p, choice.action);
    });
    b.type = 'button'; b.classList.add('npc-dialogue-choice');
    b.classList.toggle('selected', selected);
    b.dataset.index = index;
    b.disabled = !!choice.disabled;
    b.setAttribute('aria-current', String(selected));
    b.append(el('span', selected ? '›' : view?.roomDirectory ? '·' : `${index + 1}`, 'npc-dialogue-choice-key'),
      el('strong', choice.label));
    if(choice.itemType){const icon=el('canvas','','library-choice-icon');icon.width=icon.height=32;drawItem(icon.getContext('2d'),choice.itemType,16,16,32);b.classList.add('library-book-choice');b.insertBefore(icon,b.querySelector('strong'));}
    if(choice.swatch){
      const chip=el('span','');
      chip.style.cssText='display:inline-block;width:3em;height:7px;border-radius:5px;background:'+choice.swatch+';box-shadow:0 0 0 2px '+(choice.swatch==='#090611'?'#bc88ff':'#eee');
      b.lastChild.append(' ',chip);
    }
    if (choice.detail) b.append(el('small', choice.detail, 'npc-dialogue-choice-detail'));
    if (choice.disabled) b.append(el('small', 'Unavailable', 'npc-dialogue-choice-detail'));
    choices.append(b);
  }
  body.append(choices);
  const notice = el('p', view?.notice || u.notice || '', 'npc-dialogue-notice');
  notice.setAttribute('role', 'status'); notice.hidden = !notice.textContent;
  body.append(notice);
  const help=(invite||party)?`${controls.select} to choose · ${controls.accept} to confirm · ${controls.close} to decline`:
    `${controls.select}: Choose · ${controls.accept}: ${u.flooHearth?'Travel':u.hogwartsCrystal?'Confirm':'Reply'} · ${controls.close}: Close`;
  mountUniversalDialogue(panel,{box,portrait:party||u.arcadePrizeBooth?null:cast,heading,line:description,body,choices,notice,footer:el('small',help,'npc-dialogue-help'),close,
    theme:invite||party?'travel':view?.twilightMumble||view?.twilightLucid?'twilight':'',rich:!!(view?.quest||view?.essenceAdvice||view?.roomDirectory||view?.crystals||u.flooHearth||(view?.choices?.length||0)>5)});

}

import {drawWardrobeLucyPortrait} from './wardrobe-lucy.mjs';
import {drawWardrobeTumnusPortrait} from './wardrobe-wilds-art.mjs';
export function drawNpcDialoguePortraits(panel, g, p, animator) {
  if (p.ui?.shop !== 'npc-dialogue' || !animator) return;
  const npc = panel.npcDialogueView?.npc;
  // Wall time keeps idle breathing live even when the adventure clock pauses.
  const time = performance.now() / 1000;
  const turn=dialogueTurn(p,panel.npcDialogueView,time);
  const board=panel.querySelector('.npc-geometry-board');if(board&&p.ui.geometryClass)drawGeometryLessonPanel(board.getContext('2d'),g,p,time);
  for (const canvas of panel.querySelectorAll('.npc-dialogue-portrait')) {
    const player = canvas.dataset.portrait === 'player'||(!panel.npcDialogueView?.forge&&!panel.npcDialogueView?.tarot&&turn?.player);
    const actor=player?p:npc;
    const source=actor&&{...actor,speechMouth:panel.npcDialogueView?.tarot&&turn?.player?0:turn?.mouth||0};
    if(turn){
      const label=(actor?.name||'Friend')+' · live portrait';
      if(canvas.getAttribute('aria-label')!==label)canvas.setAttribute('aria-label',label);
    }
    const c = canvas.getContext('2d');
    if (!c) continue;
    c.clearRect(0, 0, canvas.width, canvas.height);
    if(!player&&(p.ui.flooHearth||p.ui.flooInvite)){
      c.save();c.imageSmoothingEnabled=false;c.translate(canvas.width/2,canvas.height-14);c.scale(3.3,3.3);
      drawFlooHearth(c,p.ui.flooInvite&&cameraSettings().reducedMotion?0:time,true);c.restore();continue;
    }
    if(!player&&p.ui.wardrobeLucy&&drawWardrobeLucyPortrait(c,canvas.width,canvas.height))continue;
    if(!player&&p.ui.wardrobeTumnus&&drawWardrobeTumnusPortrait(c,canvas.width,canvas.height))continue;
    if (!source) continue;
    if(!player&&p.ui.cemeteryResident){
      const actor={...source,x:0,y:0,moving:false,duet:false,face:1,faceX:1,faceY:0};
      c.save();c.imageSmoothingEnabled=false;c.translate(canvas.width/2,canvas.height-20);
      const scale=actor.id==='dog'?5.1:3.35;c.scale(scale,scale);
      drawCemeteryResident(c,actor,cameraSettings().reducedMotion?0:time,0);
      c.restore();continue;
    }
    if(!player&&(p.ui.reedwatch||source.portraitKind==='reedwatch')){
      c.save();
      // The restored echo has room for a full, readable native portrait
      // instead of a tiny full-body figure floating in the portrait frame.
      const dreamPortrait=source.portraitKind==='reedwatch';
      c.translate(canvas.width/2,canvas.height-(dreamPortrait?12:18));
      c.scale(dreamPortrait?6.8:3.5,dreamPortrait?6.8:3.5);
      drawReedwatchActor(c,{...source,id:source.portraitNpcId??source.id,x:0,y:0},time,{faceX:.65,faceY:1});
      c.restore();
      continue;
    }
    if(!player&&p.ui.hogwartsCrystal){
      c.save();c.imageSmoothingEnabled=false;c.translate(canvas.width/2,180);c.scale(4,4);
      drawDivinationCrystalPortrait(c,time,cameraSettings());c.restore();continue;
    }
    if(!player&&p.ui.voidMoonveil){c.save();c.translate(canvas.width/2,canvas.height-27);c.scale(5.5,5.5);drawHoneyCat(c,{kind:'runebound_cat',runeboundCat:true,x:0,y:0,faceX:1,faceY:0,animationAction:'idle',forceEyesOpen:true},time);c.restore();continue;}
    if(!player&&source.dog&&p.ui.mysteryVisitor){
      const animationAction=['greeting','recruited'].includes(p.ui.node)?'wag':'idle';
      drawMysteryDog(c,{...source,x:canvas.width/2,y:canvas.height-57,faceX:1,faceY:1,animationAction},time,176);
      continue;
    }
    if(!player&&source.sprite==='bartok'){
      c.save();c.imageSmoothingEnabled=false;
      animator.draw(c,{...source,x:canvas.width/2,y:canvas.height*.59,faceX:0,faceY:1,moving:true,animationAction:'fly'},time,100);
      c.restore();continue;
    }
    if(!player&&p.ui.lagoonMermaid){
      drawLagoonMermaidPortrait(c,source,cameraSettings().reducedMotion?0:time,canvas.width,canvas.height);
      continue;
    }
    if(!player&&p.ui.holidayNpc&&source.holidayCast){
      const age=time-p.ui.holidayReactionAt;
      drawHolidayCast(c,{...source,x:canvas.width/2,y:canvas.height-18,
        reactionAge:age>=0?age%4:undefined},time,animator,true);
      continue;
    }
    if(!player&&source.visitorCreature){
      const {halfWidth,height,below}=DIAGON_VISITING_CREATURE_BOUNDS[source.residentId];
      const scale=Math.min((canvas.width-24)/(halfWidth*2),(canvas.height-34)/(height+below));
      c.save();c.imageSmoothingEnabled=false;
      c.translate(canvas.width/2,(canvas.height+scale*(height-below))/2);c.scale(scale,scale);
      drawDiagonVisitingCreature(c,{...source,x:0,y:0,faceX:.7,faceY:1,moving:false,step:0,portrait:true},time);
      c.restore();continue;
    }
    const nativeNpc=!player&&['alan','alley_goblin'].includes(source.sprite);
    const tallHat=source.equipment?.head==='greyhaven_starwatch_hat';
    c.save(); c.imageSmoothingEnabled = false;
    // The humanoid's origin is at its feet. Enlarge and move the legs below
    // the canvas edge, keeping the head/shoulders and equipped upper body.
    const portrait={
      ...source, sprite:nativeNpc?source.sprite:!player&&source.villagerId?'villager':'explorer-teal', kind:nativeNpc?source.kind:!player&&source.villagerId?'villager':'player',
      x: canvas.width / 2, y: source.carolKind?canvas.height-16:canvas.height+(p.ui.tarot?118:tallHat?12:source.sprite==='alley_goblin'?4:34),
      // A dialogue portrait is a stable presentation render, never the live
      // actor's direction or movement state.
      faceX: 0, faceY: 1,
      hp: Math.max(1, source.hp || 1), dead: false, moving: false,
      animationAction: source.santa?source.animationAction:'idle', playerFrame:source.santa?source.playerFrame:undefined, poseTime: undefined,
      animationProgress: undefined, rigOverride: undefined,
      attack: 0, spin: 0, charge: 0, hit: 0, flash: 0, jumpHeight: 0, groundHeight: 0,
      bowAiming: false, bowAimBlend: 0, bowVisualAngle: undefined, gatherTime: 0,
      equipment: source.equipment || {},
      step: undefined, dx: 0, dy: 0, direction: undefined,
    };
    if(p.ui.librarySite&&!player){portrait.y=canvas.height-13;c.translate(canvas.width/2,canvas.height/2);c.scale(1.32,1.32);c.translate(-canvas.width/2,-canvas.height/2);}
    const size=source.carolKind?146:p.ui.tarot?310:tallHat?166:260;
    paintDiagonVisitorForm(c,portrait,time,size,(actor,scale)=>animator.draw(c,actor,time,scale),true,player?undefined:p.ui,g.time,animator);
    c.restore();
  }
}
