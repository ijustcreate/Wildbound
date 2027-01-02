import {chessSquare, CHESS_RIVALS} from './wildbound-chess.mjs';
import {chessLegends, freePlayTip, lessonProgress, rivalPlan} from './wildbound-chess-teacher.mjs';
import {pixelEdge} from './wildbound-chess-highlights.mjs';

export function chessTeacher(state, create, button, changed) {
  const saved = state.hero.field?.wildboundChessTeacher;
  const prefs = {
    enabled: saved?.enabled===true,
    aloud: saved?.aloud===true,
    lesson: chessLegends.find(entry=>entry.id===saved?.lesson)?.id ?? 'free'
  };
  const controls=create('div','wb-teacher-options');
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Legends of the Sixty-Four Stones');
  const panel=create('aside','wb-teacher');
  panel.id='wb-chess-teacher';
  panel.setAttribute('aria-label','Chess teacher');
  const card=create('div','wb-teacher-card');
  const notes=create('div','wb-teacher-notes');
  notes.setAttribute('aria-live','polite');
  const heading=create('div','wb-teacher-heading');
  const title=create('strong'), stage=create('span');
  const tip=create('p'), instruction=create('b'), advice=create('span');
  const voice=create('p','wb-teacher-rival'), speaker=create('strong'), quote=create('span');
  heading.append(title,stage);
  tip.append(instruction,advice);
  voice.append(speaker,quote);
  notes.append(heading,tip,voice);
  card.append(controls,notes);
  panel.append(card);
  const toggle=button('Teacher mode',()=>change('enabled',!prefs.enabled));
  toggle.setAttribute('aria-controls',panel.id);
  const aloud=button('Think out loud',()=>change('aloud',!prefs.aloud));
  const lesson=button('',()=>{
    const next=chessLegends.findIndex(entry=>entry.id===prefs.lesson)+1;
    change('lesson', chessLegends[next]?.id ?? 'free');
  });
  toggle.title='Get guidance for your moves and try a story opening';
  aloud.title='Let your rival tell you the plan behind each move';
  lesson.title='Legends of the Sixty-Four Stones · Cycle through free play and five story openings';
  controls.append(aloud,lesson);

  function change(key,value) {
    if (state.match || state.game.passAndPlay) return;
    prefs[key]=value;
    lastPosition=null;
    state.hero.field??={};
    state.hero.field.wildboundChessTeacher={...prefs};
    state.world.persist?.();
    changed();
  }

  let marks, lastPosition, lastSelected, lastLesson, lastPlan, lastTip, lastDestination;
  function refresh() {
    const {game,match,request,pendingPlan,selected}=state;
    toggle.hidden=!!match||game.passAndPlay;
    panel.hidden=toggle.hidden||!!state.endless||!prefs.enabled;
    controls.hidden=panel.hidden||state.settings.hidden;
    toggle.setAttribute('aria-pressed',String(prefs.enabled));
    aloud.setAttribute('aria-pressed',String(prefs.aloud));
    marks=null;
    if (panel.hidden) return;
    const {chapter,next,complete,diverged}=lessonProgress(game,prefs.lesson);
    const label=chapter?.opening??'Free play';
    lesson.textContent='Lesson · '+label;
    lesson.setAttribute('aria-label','Lesson: '+label+'. Choose next lesson');
    const {cursor,position}=game;
    const white=position.turn==='w';
    const pending=!white && !state.finished && pendingPlan?.id===request ? pendingPlan : null;
    const opponent=CHESS_RIVALS[game.level].name;
    if(lastPosition!==position || lastLesson!==prefs.lesson) {
      lastPlan=null;
      lastTip=null;
      if(white && cursor && prefs.aloud && next) {
        const chapterMove=chapter && !diverged && chapter.steps[cursor-1];
        lastPlan=chapterMove || rivalPlan(game.positions[cursor-1],game.moves[cursor-1]);
      }
      lastPosition=position;
      lastLesson=prefs.lesson;
    }
    const plan=!state.finished && prefs.aloud && (pending?.plan || lastPlan);
    const inStory=next && !state.finished;
    title.hidden=!(inStory||complete);
    title.textContent=title.hidden ? '' : chapter.title;
    stage.textContent=inStory ? label+' · '+(cursor+1)+' / '+chapter.steps.length :
      complete ? label+' · Free play' : 'Free play';
    instruction.textContent='';
    let line='';
    if (state.finished) {
      line='Use Undo to revisit the last position. Which move changed the result?';
    } else if (white && inStory) {
      instruction.textContent=chessSquare(next.from)+' → '+chessSquare(next.to)+'  ';
      line=next.line;
      marks=next;
    } else if (complete && cursor<=chapter.steps.length+(chapter.steps.length%2)) {
      line=chapter.lesson;
    } else if (white) {
      const destination=state.teacherHover??state.focus;
      if(!lastTip||lastSelected!==selected||lastDestination!==destination) {
        lastTip=freePlayTip(position,selected,destination);
        lastDestination=destination;
        lastSelected=selected;
      }
      stage.textContent=lastTip.focus;
      line=lastTip.line;
      marks=lastTip;
    } else if (!plan) {
      line='Watch the reply. What changes for your pieces when '+opponent+' moves?';
    }
    if (diverged && !state.settings.hidden) {
      stage.textContent=label;
      line='Choose New game to begin this opening.';
      marks=null;
    }
    tip.hidden=!line;
    advice.textContent=line;
    voice.hidden=!plan;
    speaker.textContent=opponent+'  ';
    quote.textContent=plan?'“'+plan.line+'”':'';
    if (pending && plan) marks={...pending.move,target:plan.target};
    else if (plan && !inStory && selected==null && plan.target!=null) marks={...marks,target:plan.target};
    if(state.finished)marks=null;
  }
  function announce(move,id) {
    const {game}=state;
    const {next}=lessonProgress(game,prefs.lesson);
    const plan=next && next.from===move.from && next.to===move.to ? next : rivalPlan(game.position,move);
    state.pendingPlan={id,move,plan};
    refresh();
  }
  function drawMark(c,points,square) {
    if(!marks)return;
    const goal=square===marks.target;
    if(!goal && square!==marks.from && square!==marks.to)return;
    const ink=goal?'#ffcc75':'#85fff2';
    for(let i=0;i<4;i++){
      const [x,y]=points[i];
      for(const side of [1,3]){
        const [a,b]=points[(i+side)%4];
        const end=[x+(a-x)*.25,y+(b-y)*.25];
        pixelEdge(c,[x,y],end,'#183f39',3);
        pixelEdge(c,[x,y],end,ink,1);
      }
    }
  }
  return {prefs,toggle,panel,refresh,announce,drawMark};
}
