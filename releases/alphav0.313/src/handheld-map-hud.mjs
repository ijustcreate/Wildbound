// Native 720x480 output only; preserve popup, shared split and radar-capture views.
export function handheldMapHud(renderer,profile=globalThis.wildboundHandheld){
 return profile?.enabled===true&&profile.panelWidth===720&&profile.panelHeight===480&&!renderer.webPopupMap&&!renderer.splitChild&&!renderer.mapHudPane&&!renderer.hudAnchor&&!renderer.radarCapture;
}
export const HANDHELD_CLOCK_WIDTH=88;
export const HANDHELD_CLOCK_HEIGHT=17;
export const HANDHELD_MAP_CLOCK_GAP=5;
export function mapLabelSpace(renderer,original=16){return handheldMapHud(renderer)?0:original;}
export function handheldRadarY(h,diameter,clearance=0){return Math.max(4,h-clearance-6-HANDHELD_CLOCK_HEIGHT-HANDHELD_MAP_CLOCK_GAP-diameter);}
