import {controllerButtonNames} from './controls.mjs';
import {resurrectionTarget, RESURRECTION_SECONDS} from './resurrection.mjs';

export function drawResurrectionPrompt(ctx, game, body, x, y) {
  if (body.hp > 0) return;
  const source = game.players.find(p=>p.id===body.id);
  if (!source) return;
  const buttons = new Set(game.players.filter(p=>resurrectionTarget(game,p)===source).map(p=>
    p.device==='keyboard' ? 'E' : controllerButtonNames(p.controllerFamily || 'generic')[3]));
  if (!buttons.size) return;
  ctx.save();
  ctx.font = 'bold 8px system-ui';
  ctx.textAlign = 'center';
  const label = 'Hold ' + [...buttons].join(' / ') + ' to revive';
  const width = Math.max(44,ctx.measureText(label).width+10);
  ctx.fillStyle = '#221832e8';
  ctx.fillRect(x-width/2,y+15,width,14);
  ctx.fillStyle = '#f0dcff';
  ctx.fillText(label,x,y+25);
  if (body.revive > 0) {
    ctx.fillStyle = '#39254a';
    ctx.fillRect(x-20,y+31,40,3);
    ctx.fillStyle = '#d5a5ff';
    ctx.fillRect(x-20,y+31,40*Math.min(1,body.revive/RESURRECTION_SECONDS),3);
  }
  ctx.restore();
}
