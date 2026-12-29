"use strict";
const $=id=>document.getElementById(id);
let ws=null, joined=false, choosing=false, characterOptions=null, choiceIndex=0, selectArmed=false, selectHeld="", nonce=null, timer=null, paused=false, token=location.hash.slice(1);
const capability=/^[a-f0-9]{32}$/.test(token);
$("code-label").hidden=capability;$("pair-keypad").hidden=capability;
let session="";
const keys=new Set(), held=new Map(); const pointerButtons=new Map();
let lastFrame=0;
function status(s){$("status").textContent=s;}
function send(data){if(ws?.readyState===WebSocket.OPEN&&ws.bufferedAmount<16000)ws.send(JSON.stringify(data));}
function release(){keys.clear();held.clear();for(const el of pointerButtons.values())el.classList.remove("held");pointerButtons.clear();if(joined)send({type:"input",input:{}});}
function end(text,canReconnect=true){release();joined=false;choosing=false;characterOptions=null;$("choose").hidden=true;clearInterval(timer);ws=null;$("pair").hidden=true;$("play").hidden=true;$("disconnect").hidden=true;$("reconnect").hidden=!canReconnect;status(text);}
function join(e){e?.preventDefault();if(!capability&&!/^\d{8}$/.test($("code").value)){status("Enter the 8-digit room code from the PC.");return;} if(ws)return;
 token=capability?token:$("code").value;try{session=sessionStorage.getItem("wildbound-link:"+token)||"";}catch{}
 const name=$("name").value.trim()||"Explorer";
 const socket=ws=new WebSocket("ws://"+location.host+"/socket/"+token);status("Connecting…");
 socket.onopen=()=>{send({type:"hello",name,resume:session});};
 socket.onmessage=event=>{if(ws!==socket)return;let d;try{d=JSON.parse(event.data)}catch{return;}
  if(d.type==="paired"){session=d.resume;try{sessionStorage.setItem("wildbound-link:"+token,session)}catch{} joined=true;choosing=true;characterOptions=null;selectArmed=false;status("Connected · choosing an explorer");$("pair").hidden=true;$("play").hidden=true;$("choose").hidden=false;$("disconnect").hidden=false;$("reconnect").hidden=true;timer=setInterval(tick,34);}
  if(d.type==="character-options"&&joined){receiveChoices(d);}
  if(d.type==="character-preview"&&joined&&choosing&&d.id===(gameChoices()[choiceIndex]?.id||"")&&typeof d.image==="string"&&/^data:image\/png;base64,/.test(d.image))$("character-preview").src=d.image;
  if(d.type==="character-error"&&joined){$("char-error").textContent=d.message||"Choose another explorer.";$("char-confirm").disabled=false;}
  if(d.type==="character-joined"&&joined){enterRemotePlay();}
  if(d.type==="frame"&&joined){if(choosing){if(characterOptions)return;enterRemotePlay();}lastFrame=performance.now();$("view").dataset.screen=d.screen||"";if(typeof d.image==="string"&&/^data:image\/(?:png|jpeg);base64,/.test(d.image))$("view").src=d.image;const h=d.hero||{};$("hero").textContent=h.name||"Explorer";$("hp").textContent=Number.isFinite(h.hp)?("HP "+Math.ceil(h.hp)+"/"+Math.ceil(h.maxHp||100)):"";$("notice").textContent=d.notice||"";paused=!!d.paused;$("menu").hidden=!d.menu;$("menu-title").textContent=d.menu?.title||"";$("menu-items").textContent=(d.menu?.items||[]).join("\n");}
  if(d.type==="board-invite"){nonce=d.nonce;$("vote").hidden=false;}
  if(d.type==="status")status(d.message||"");
 };
 socket.onerror=()=>{status("Connection unavailable. Check Wi-Fi and the host room.");};
 socket.onclose=event=>{if(ws===socket)end(event.reason||"Link lost. Reconnect to the host.");};
}
$("pair").addEventListener("submit",join);$("reconnect").onclick=join;$("disconnect").onclick=()=>{let s=ws;end("You left the expedition.");s?.close(1000,"Guest left");};
function b(p,i){return !!p?.buttons[i]?.pressed}
function axis(v){return Math.abs(v||0)<.16?0:Math.max(-1,Math.min(1,v||0))}
function connectedPad(){try{return Array.from(navigator.getGamepads?.()||[]).find(x=>x?.connected)}catch{return null}}
function collect(){
 const p=connectedPad();
 const down=(...a)=>a.some(x=>keys.has(x)||held.has(x)); const a=name=>down(name);
 // W3C standard positional mapping: bottom B on the yellow handheld,
 // right A, left Y, upper X; works with OS-provided Bluetooth gamepads too.
 const x=(down("right","ArrowRight","KeyD")?1:0)-(down("left","ArrowLeft","KeyA")?1:0);
 const y=(down("down","ArrowDown","KeyS")?1:0)-(down("up","ArrowUp","KeyW")?1:0);
 const ui=!$("menu").hidden;const moveX=x||axis(p?.axes[0])||(!ui?(Number(b(p,15))-Number(b(p,14))):0),moveY=y||axis(p?.axes[1])||(!ui?(Number(b(p,13))-Number(b(p,12))):0);
 const use=a("use")||keys.has("Enter")||ui&&b(p,0),close=a("close")||keys.has("Escape")||ui&&b(p,1);
 const interact=a("interact")||keys.has("KeyE")||b(p,3),attack=a("attack")||keys.has("KeyF")||b(p,2);
 return {x:moveX,y:moveY,walkX:moveX,walkY:moveY,aimX:axis(p?.axes[2]),aimY:axis(p?.axes[3]),
  attack,interact,lobbyInteract:interact,resurrect:interact,loot:!ui&&b(p,1),controlCycle:!ui&&b(p,5),trap:!ui&&b(p,10),jump:a("jump")||keys.has("KeyJ")||b(p,0),dodge:a("dodge")||keys.has("Space")||b(p,7),block:a("block")||keys.has("KeyC")||b(p,6),holdPosition:a("block")||b(p,6),
  inventory:a("inventory")||keys.has("KeyI")||b(p,8),portal:a("portal")||keys.has("KeyP")||(!ui&&b(p,11)),potion:a("potion")||keys.has("KeyH")||(!ui&&b(p,4)),
  // D-pad movement + panel navigation is point-in-time, with physical release.
  next:down("right","ArrowRight")||b(p,15)||ui&&moveX>.5,prev:down("left","ArrowLeft")||b(p,14)||ui&&moveX<-.5,up:down("up","ArrowUp")||b(p,12)||ui&&moveY<-.5,down:down("down","ArrowDown")||b(p,13)||ui&&moveY>.5,
  use,close,panel:keys.has("Tab")||ui&&b(p,5),store:ui&&b(p,2),offhand:ui&&b(p,3),tvA:b(p,0),tvX:b(p,2),tvUp:b(p,12),tvDown:b(p,13),tvLeft:b(p,14),tvRight:b(p,15)};
}
let voteHeld=false;
function tick(){if(!joined||choosing)return;const input=collect();if(!$("vote").hidden){const down=input.use||input.jump||input.interact;if(down&&!voteHeld)vote(true);voteHeld=down;send({type:"input",input:{}});return;}voteHeld=false;send({type:"input",input:document.hidden?{}:input});
 if(lastFrame&&performance.now()-lastFrame>5000)status("Waiting for host screen…");else if(lastFrame)status("Connected · your own screen");
}
function vote(ready){if(!nonce)return;send({type:"board-vote",nonce,ready});nonce=null;$("vote").hidden=true;release();}
document.querySelectorAll("[data-vote]").forEach(el=>el.onclick=()=>vote(el.dataset.vote==="yes"));
document.querySelectorAll("[data-action],[data-move]").forEach(el=>{
 const action=el.dataset.action||el.dataset.move;
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);pointerButtons.set(e.pointerId,el);held.set(action,(held.get(action)||0)+1);el.classList.add("held");};
 const up=e=>{if(!pointerButtons.has(e.pointerId))return;pointerButtons.delete(e.pointerId);const n=(held.get(action)||1)-1;if(n<=0){held.delete(action);el.classList.remove("held");}else held.set(action,n);};
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=up;
});
window.addEventListener("keydown",e=>{if(joined&&!choosing&&!["INPUT","TEXTAREA"].includes(e.target.tagName)){keys.add(e.code);if(["Space","ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Tab"].includes(e.code))e.preventDefault();}});
window.addEventListener("keyup",e=>keys.delete(e.code));window.addEventListener("blur",release);document.addEventListener("visibilitychange",release);window.addEventListener("pagehide",release);window.addEventListener("gamepaddisconnected",release);
$("touch").onchange=()=>{$("controls").hidden=!$("touch").checked;release();};if(matchMedia("(pointer:fine)").matches){$("touch").checked=false;$("controls").hidden=true;}
if(!capability){status("Enter the room code displayed on the PC.");}

const keypad=$("pair-keypad");
for(const value of ["1","2","3","4","5","6","7","8","9","⌫","0","Join"]){
 const button=document.createElement("button");button.type="button";button.textContent=value;
 button.onclick=()=>{if(value==="Join"){join();return;}const field=$("code");field.value=value==="⌫"?field.value.slice(0,-1):(field.value+value).slice(0,8);};
 keypad.append(button);
}
let pairFocus=0,pairHeld="";
function movePair(dx,dy,accept){
 if(joined||$("pair").hidden)return;
 if(capability){if(accept)join();return;}
 const buttons=[...keypad.querySelectorAll("button")];
 if(dx||dy){pairFocus=(pairFocus+dx+dy*3+buttons.length)%buttons.length;buttons[pairFocus].focus();}
 if(accept)buttons[pairFocus].click();
}
window.addEventListener("keydown",e=>{if(joined||$("pair").hidden||e.target.matches("input"))return;
 const dx=Number(e.code==="ArrowRight")-Number(e.code==="ArrowLeft"),dy=Number(e.code==="ArrowDown")-Number(e.code==="ArrowUp");
 if(dx||dy){e.preventDefault();movePair(dx,dy,false);}
});
setInterval(()=>{if(joined||$("pair").hidden)return;const pad=connectedPad();if(!pad)return;
 const dx=b(pad,15)||axis(pad.axes[0])>.5?1:b(pad,14)||axis(pad.axes[0])<-.5?-1:0,dy=b(pad,13)||axis(pad.axes[1])>.5?1:b(pad,12)||axis(pad.axes[1])<-.5?-1:0,accept=b(pad,0);
 const key=dx+","+dy+","+accept;if(key!==pairHeld)movePair(dx,dy,accept);pairHeld=key;
},60);


function enterRemotePlay(){
 choosing=false;$("choose").hidden=true;$("play").hidden=false;status("Connected · your own screen");release();
}
function gameChoices(){
 if(!characterOptions)return [];
 const choices=characterOptions.heroes.slice();
 if(characterOptions.allowNew)choices.push({id:"",name:"New explorer",level:1,allowed:true,isNew:true});
 return choices;
}
function receiveChoices(data){
 const prior=gameChoices()[choiceIndex]?.id;
 characterOptions={heroes:Array.isArray(data.heroes)?data.heroes.filter(h=>typeof h.id==="string"&&typeof h.name==="string"):[],allowNew:data.allowNew===true,suggestedName:data.suggestedName||"Explorer"};
 const choices=gameChoices();choiceIndex=Math.max(0,choices.findIndex(h=>h.id===prior||prior===undefined&&h.allowed));
 if($("name").value==="Explorer"||!$("name").value)$("name").value=characterOptions.suggestedName;
 choosing=true;selectArmed=false;selectHeld="";$("choose").hidden=false;$("play").hidden=true;showGuestChoice();$("char-confirm").focus();
}
function showGuestChoice(){
 const choices=gameChoices(),choice=choices[choiceIndex];
 $("char-title").textContent=choice?.name||"No available explorers";
 $("char-level").textContent=choice?"LEVEL "+choice.level+(choice.allowed?"":" · LOCKED"):"Ask the host to select another expedition.";
 $("guest-name-label").hidden=!choice?.isNew;
 $("char-prev").disabled=$("char-next").disabled=choices.length<2;
 $("char-confirm").disabled=!choice?.allowed;$("char-confirm").textContent=choice?.isNew?"Create & join":"Join expedition";
 $("char-new").hidden=!characterOptions?.allowNew||!!choice?.isNew;
 $("character-preview").removeAttribute("src");if(choice)send({type:"character-preview-request",id:choice.id});
}
function guestCycle(delta){const choices=gameChoices();if(!choices.length)return;choiceIndex=(choiceIndex+delta+choices.length)%choices.length;$("char-error").textContent="";showGuestChoice();}
function pickGuest(){
 const choice=gameChoices()[choiceIndex];if(!choice?.allowed||$("char-confirm").disabled)return;
 $("char-confirm").disabled=true;$("char-error").textContent="Joining…";
 send(choice.isNew?{type:"character-select",kind:"new",name:$("name").value.trim()}:{type:"character-select",kind:"saved",id:choice.id});
}
$("char-prev").onclick=()=>guestCycle(-1);$("char-next").onclick=()=>guestCycle(1);$("char-confirm").onclick=pickGuest;
$("char-new").onclick=()=>{choiceIndex=gameChoices().findIndex(h=>h.isNew);showGuestChoice();$("char-confirm").focus();};
window.addEventListener("keydown",e=>{
 if(!choosing||e.target.tagName==="INPUT"||e.repeat)return;
 if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();guestCycle(e.key==="ArrowLeft"?-1:1);}
 if(e.key==="Escape"){e.preventDefault();$("disconnect").click();}
});
setInterval(()=>{
 if(!choosing||!characterOptions)return;
 const pad=connectedPad();if(!pad)return;
 const dx=b(pad,15)||axis(pad.axes[0])>.5?1:b(pad,14)||axis(pad.axes[0])<-.5?-1:0;
 const accept=b(pad,0),back=b(pad,1),newButton=b(pad,2),key=[dx,accept,back,newButton].join(",");
 if(!selectArmed){if(!dx&&!accept&&!back&&!newButton){selectArmed=true;selectHeld=key;}return;}
 if(key===selectHeld)return;selectHeld=key;
 if(back){$("disconnect").click();return;}if(dx){guestCycle(dx);return;}
 if(newButton&&!$("char-new").hidden){$("char-new").click();return;}if(accept)pickGuest();
},60);
