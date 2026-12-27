// Real cabinet canvas/input smoke shared by Electron and browser QA.
export async function checkPinballInputNative(qa,{capture=()=>{}}={}){
 const checks=[];
 const check=(name,ok,detail)=>{checks.push({name,ok:!!ok,detail});if(!ok)throw Error(name+': '+JSON.stringify(detail));};
 const pad=(buttons=[],axes=[0,0],index=0)=>({index,axes,buttons:Array.from({length:16},(_,n)=>({pressed:buttons.includes(n)}))});
 const route=(buttons=[],axes=[0,0],index=0)=>qa.dialog().stepFelixArcadeController(pad(buttons,axes,index),[],{confirm:0,back:1});
 const canvas=()=>qa.dialog().querySelector('.cab-game-screen');
 const side=(left,c=canvas())=>c.getContext('2d').getImageData(left?151:190,169,35,38).data;
 const snapshot=(c=canvas())=>[side(true,c),side(false,c)];
 const diffs=(a,b)=>a.map((v,i)=>{let n=0;for(let j=0;j<v.length;j+=4)if(v[j]!==b[i][j]||v[j+1]!==b[i][j+1]||v[j+2]!==b[i][j+2])n++;return n});
 const flip=(name,before,expected,c=canvas())=>{const d=diffs(before,snapshot(c));check(name,expected.every((yes,i)=>yes?d[i]>60:d[i]<8),d);};
 const keyboard=(code,type)=>qa.dialog().dispatchEvent(new KeyboardEvent(type,{code,bubbles:true,cancelable:true}));
 const pointer=(node,type,id,x,y)=>node.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:y}));
 for(const id of ['wildwest-pinball','jungle-temple-pinball']){
  qa.hero.device='pad:0';const gold=qa.hero.coins;
  check(id+' controller title opens free',qa.open(id)&&qa.mode()==='title'&&qa.hero.coins===gold);
  route();route([0]);qa.advance(10);route();qa.advance(12);
  check(id+' paid once',qa.mode()==='playing'&&qa.hero.coins===gold-1);
  check(id+' mapped captions',qa.dialog().querySelector('.cab-start').getAttribute('aria-label')==='RIGHT FLIPPER'&&qa.dialog().querySelector('.cab-secondary').getAttribute('aria-label')==='LEFT FLIPPER');
  let rest=snapshot();
  route([0]);qa.advance(5);flip(id+' controller A raises right',rest,[false,true]);await capture(id+'-pad-A');route();qa.advance(12);rest=snapshot();
  route([2]);qa.advance(5);flip(id+' controller X raises left',rest,[true,false]);await capture(id+'-pad-X');route();qa.advance(12);rest=snapshot();
  route([14]);qa.advance(5);flip(id+' D-pad left raises right',rest,[false,true]);route();qa.advance(12);rest=snapshot();
  route([],[1,0]);qa.advance(5);flip(id+' analog right raises left',rest,[true,false]);route();qa.advance(12);rest=snapshot();
  route([0,2]);qa.advance(5);flip(id+' controller simultaneous independent',rest,[true,true]);route();qa.advance(12);rest=snapshot();
  route([0]);qa.advance(1);route();qa.advance(3);flip(id+' quick controller tap completes coil stroke',rest,[false,true]);qa.advance(13);
  qa.close();
  qa.hero.device='keyboard';check(id+' keyboard title',qa.open(id));qa.click('.cab-start-choice');qa.advance(12);rest=snapshot();
  check(id+' normal keyboard/touch captions',qa.dialog().querySelector('.cab-start').getAttribute('aria-label')==='LEFT FLIPPER'&&qa.dialog().querySelector('.cab-secondary').getAttribute('aria-label')==='RIGHT FLIPPER');
  keyboard('KeyZ','keydown');qa.advance(5);flip(id+' keyboard Z unchanged',rest,[true,false]);keyboard('KeyZ','keyup');qa.advance(12);rest=snapshot();
  keyboard('KeyX','keydown');qa.advance(5);flip(id+' keyboard X unchanged',rest,[false,true]);keyboard('KeyX','keyup');qa.advance(12);rest=snapshot();
  const d=qa.dialog(),a=d.querySelector('.cab-start'),x=d.querySelector('.cab-secondary');
  pointer(a,'pointerdown',21,0,0);qa.advance(5);flip(id+' touch A unchanged',rest,[true,false]);pointer(a,'pointerup',21,0,0);qa.advance(12);rest=snapshot();
  pointer(x,'pointerdown',22,0,0);qa.advance(5);flip(id+' touch X unchanged',rest,[false,true]);pointer(x,'pointerup',22,0,0);qa.advance(12);rest=snapshot();
  const stick=d.querySelector('.cab-joystick'),r=stick.getBoundingClientRect();
  pointer(stick,'pointerdown',23,r.left+r.width*.05,r.top+r.height*.5);qa.advance(5);flip(id+' touch left unchanged',rest,[true,false]);pointer(stick,'pointerup',23,0,0);qa.advance(12);
  const bounds=qa.dialog().getBoundingClientRect();check(id+' cabinet fits',bounds.left>=-2&&bounds.top>=-2&&bounds.right<=innerWidth+2&&bounds.bottom<=innerHeight+2,[bounds.left,bounds.top,bounds.right,bounds.bottom]);await capture(id+'-touch');qa.close();
 }
 // A keyboard owner and second controller use different physical mappings
 // on separate simultaneous boards.
 qa.hero.device='keyboard';qa.guest.device='pad:1';check('joined pinball invitation',qa.open('wildwest-pinball',qa.hero,true));
 qa.click('.cab-invite-yes');qa.click('.cab-start-choice');qa.click('.cab-party-choice');qa.advance(12);route([],[],1);qa.advance(12);
 const guest=qa.dialog().querySelector('.cab-party-screen');check('joined pinball captions',qa.dialog().querySelector('.cab-party-action').textContent==='RIGHT FLIPPER'&&qa.dialog().querySelector('.cab-party-secondary').textContent==='LEFT FLIPPER');
 const ownerBefore=snapshot(),guestBefore=snapshot(guest);route([0],[],1);qa.advance(5);flip('joined A raises own right side',guestBefore,[false,true],guest);flip('unaffected owner',ownerBefore,[false,false]);route([],[],1);qa.advance(12);await capture('joined');qa.close();
 qa.hero.device='keyboard';return {checks};
}
