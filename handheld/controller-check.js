const buttons=[...document.querySelectorAll('[data-p]')];
const left=document.querySelector('#leftstick i'),right=document.querySelector('#rightstick i'),status=document.getElementById('status'),last=document.getElementById('last');
let checked=new Set(),old=[];
function frame(){
 let p;
 try{p=Array.from(navigator.getGamepads()||[]).find(Boolean);}catch{}
 if(p){
  status.textContent=p.id+' · '+(p.mapping||'unknown')+' · '+p.buttons.length+' buttons / '+p.axes.length+' axes';
  const now=p.buttons.map(b=>b.pressed||b.value>.5);
  buttons.forEach(b=>{let i=Number(b.dataset.p);b.classList.toggle('on',!!now[i]);if(now[i]&&!old[i]){checked.add(i);last.textContent=b.textContent+' · standard index '+i+' · '+checked.size+'/16 checked';}});
  old=now;
  const stick=(el,x,y)=>el.style.transform='translate('+((p.axes[x]||0)*20)+'px,'+((p.axes[y]||0)*20)+'px)';
  stick(left,0,1);stick(right,2,3);
 }else{status.textContent='No controller yet. Press a physical face button.';buttons.forEach(b=>b.classList.remove('on'));old=[];}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
