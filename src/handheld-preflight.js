// Before the game's modules read saved preferences. This is present only
// in the separate RG34XXSP build. Do not overwrite an existing player choice.
(()=>{
 const profile=Object.freeze({enabled:true,edition:'handheld-h700-a1',rasterScale:1,targetFps:30,panelWidth:720,panelHeight:480});
 Object.defineProperty(globalThis,'wildboundHandheld',{value:profile,writable:false,configurable:false});
 document.documentElement.dataset.wildboundHandheld='rg34xxsp';
 // RetSurf runs on a dedicated data folder + stable wildbound-handheld.localhost
 // origin. Never load desktop or regular web profiles.
 try{
  const defaults={
   'wildbound-controller-family':'handheld',
   'wildbound-shadow-style':'simple',
   'wildbound-ambient-occlusion':JSON.stringify({enabled:false,strength:.6}),
   'wildbound-adaptive-effects':'on',
   'wildbound-cel-shading':'off',
   'wildbound-crt-filter':'off',
   'wildbound-multiplayer-view-mode':'together'
  };
  for(const [key,value] of Object.entries(defaults))if(localStorage.getItem(key)===null)localStorage.setItem(key,value);
 }catch{}
})();
