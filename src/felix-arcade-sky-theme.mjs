export const SKY_THEME_KEY='wildbound-sky-squadron-skin';
export function preferredSkyTheme(){
 try{return globalThis.localStorage?.getItem(SKY_THEME_KEY)==='planes'?'planes':'dragons';}catch{return 'dragons';}
}
export function skyThemeTitle(theme=preferredSkyTheme()){return theme==='planes'?'Sky Squadron':'Dragon Riders';}
export function skyCabinetAppearance(o,theme){
 if(o?.id!=='sky-squadron')return o;
 theme??=preferredSkyTheme();
 return {...o,theme:theme==='planes'?'sky-planes':'sky-dragons',title:skyThemeTitle(theme),visualTheme:theme};
}
