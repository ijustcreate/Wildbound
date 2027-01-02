import {drawPortalFloor,portalPalette} from './portal-floor.mjs';
import {drawPortalSurface} from './portal-shader.mjs';
import {drawParticleEffect} from './particles.mjs';
import {effects} from './particles.mjs';
import {drawPixelFx} from './pixelfx-runtime.mjs';
// Analytic fallback remains bounded on machines without WebGL.
export const PORTAL_PARTICLE_COUNT = 28;
export function portalVisualSample(d, time) {
  const t = Number.isFinite(time) ? time : 0;
  const closing = Number.isFinite(d.closing) ? d.closing : null;
  const scale = closing === null ? 1 : Math.max(.35, Math.min(1, closing / 1.5));
  const pulse = 1 + Math.sin(t * 3) * .035;
  const rim = Array.from({length: 64}, (_, i) => {
    const a = i * Math.PI * 2 / 64;
    return {x: Math.round(Math.cos(a) * 19 * scale * pulse), y: Math.round(-29 + Math.sin(a) * 40 * pulse), shade: Math.sin(a - .8)};
  });
  const spiral = Array.from({length: 108}, (_, i) => {
    const u = (i % 54) / 53, a = t * 1.8 + u * Math.PI * 4 + (i >= 54 ? Math.PI : 0);
    return {x: Math.round(Math.cos(a) * (1 + u * 16) * scale), y: Math.round(-29 + Math.sin(a) * (1 + u * 35)), u};
  });
  const particles = Array.from({length: PORTAL_PARTICLE_COUNT}, (_, i) => {
    const u = ((t * (.16 + (i % 3) * .025) + i * .618034) % 1 + 1) % 1;
    const a = i * 2.399963 + t * 1.6 + u * 3;
    return {x: Math.round(Math.cos(a) * (3 + (1 - u) * 25) * scale), y: Math.round(-18 + Math.sin(a) * (4 + (1 - u) * 36)), alpha: Math.sin(u * Math.PI) * .8, size: i % 4 === 0 ? 2 : 1};
  });
  return {rim, spiral, particles, scale};
}
function tint(hex, target, amount) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return '#' + rgb.map((v, i) => Math.round(v + (target[i] - v) * amount).toString(16).padStart(2, '0')).join('');
}
export function drawStoragePortalSpell(ctx,time,color){
  const preset=effects['storage-portal'];
  const effect={...preset,pxOptions:{...preset.pxOptions,palette:portalPalette(color),depthFloor:true}};
  if(effect.pixelfx)drawPixelFx(ctx,effect,time,4);
  else drawParticleEffect(ctx,effect,0,0,time,4);
}
export function drawPortal(ctx, d, time, label = 'PRIVATE STORAGE') {
  // The player's summoned storage rift needs no overhead name; the
  // safety countdown, return exit, and all other named portals stay readable.
  const portalLabel=label==='PRIVATE STORAGE'||label==='STORAGE · WALK IN'?'':label;
  const storage=!d.forestTravel&&(d.owner!=null||d.lobby||label==='RETURN'||label==='PRIVATE STORAGE');
  if(storage&&typeof document!=='undefined'&&ctx.drawImage){
    const collapse=Number.isFinite(d.closing)?Math.max(.35,Math.min(1,d.closing/1.5)):1;
    const t=Number.isFinite(time)?time:0,color=/^#[0-9a-f]{6}$/i.test(d.color||'')?d.color:'#79d7ba';
    ctx.save();ctx.translate(Math.round(d.x),Math.round(d.y));ctx.save();// Match the visible rift height across the lobby and room cameras.
    const projection=ctx.canvas?.clientWidth&&ctx.getTransform?.();
    const pixelsPerUnit=projection&&Math.hypot(projection.a,projection.b)*ctx.canvas.clientWidth/ctx.canvas.width;
    const size=(d.lobby||label==='RETURN')&&pixelsPerUnit?1.16/pixelsPerUnit:.76;
    ctx.scale(size*collapse,size);
    drawPortalFloor(ctx,t,color,false);
    drawStoragePortalSpell(ctx,t,color);
    drawPortalFloor(ctx,t,color,true);ctx.restore();
    ctx.font='6px monospace';ctx.textAlign='center';ctx.fillStyle=Number.isFinite(d.closing)?'#ffe2a1':portalPalette(color)[6];
    if(Number.isFinite(d.closing)||portalLabel)ctx.fillText(Number.isFinite(d.closing)?Math.ceil(Math.max(0,d.closing))+'s TO COLLAPSE':portalLabel,0,-65);ctx.restore();return;
  }
  const color = /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#aa65ff';
  const {rim, spiral, scale} = portalVisualSample(d, time);
  const light = tint(color, [236, 246, 255], .68), dark = tint(color, [12, 20, 32], .72);
  ctx.save();ctx.translate(Math.round(d.x), Math.round(d.y));
  ctx.shadowColor = color;ctx.shadowBlur = 0;ctx.strokeStyle = color;
  ctx.fillStyle = '#08131b60';
  ctx.beginPath();ctx.ellipse(0, 10, 27, 8, 0, 0, Math.PI * 2);ctx.fill();
  // Each depth band follows an oval. Never change an entire rectangular row's
  // color at a cutoff: that leaves a conspicuous square edge inside the rim.
  const shaded=drawPortalSurface(ctx,color,Number.isFinite(time)?time:0,scale);
  if(!shaded)for (const [rx, ry, shade] of [[19,40,dark],[16,35,tint(color,[8,15,27],.86)],[12,28,'#0d1424']]) {
    ctx.fillStyle = shade;
    for (let y = -ry; y <= ry; y += 2) {
      const width = Math.round(Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)) * rx * scale);
      ctx.fillRect(-width, y - 29, width * 2, 2);
    }
  }
  if(!shaded)for (const point of spiral) {
    ctx.fillStyle = point.u < .28 ? light : point.u < .72 ? color : dark;
    ctx.globalAlpha = .45 + point.u * .3;ctx.fillRect(point.x - 1, point.y - 1, 2, 2);
  }
  ctx.globalAlpha = 1;
  for (const [i,point] of rim.entries()) {
    // One narrow edge, with moving breaks and short bright crests. Broad
    // concentric white rails made the old aperture look like a spinning sign.
    const energy=.5+.5*Math.sin(i*.29-(Number.isFinite(time)?time:0)*1.6);
    ctx.globalAlpha=.35+energy*.5;
    ctx.fillStyle=energy>.86?light:point.shade>.65?dark:color;
    const size=energy>.9?2:1;
    ctx.fillRect(point.x,point.y,size,size);
  }
  ctx.globalAlpha=1;
  const seed=Array.from(String(d.id||0)).reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,0);
  ctx.save();if(ctx.scale)ctx.scale(scale,1);
  drawParticleEffect(ctx,'portal-runes',0,0,Number.isFinite(time)?time:0,seed);
  ctx.restore();
  ctx.globalAlpha = 1;ctx.font = '6px monospace';ctx.textAlign = 'center';
  const closing = Number.isFinite(d.closing);
  ctx.fillStyle = closing ? '#ffe2a1' : '#ead4ff';
  if(closing||portalLabel)ctx.fillText(closing ? Math.ceil(Math.max(0, d.closing)) + 's TO COLLAPSE' : portalLabel, 0, -80);
  ctx.restore();
}
