export function drawMinimapPlayer(ctx, x, y, player, scale = 1) {
  if(ctx.radarCapture)return;
  const {faceX = 0, faceY = 0} = player;
  const angle = faceX || faceY ? Math.atan2(faceY, faceX) : Math.PI / 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(4.6, 0);
  ctx.lineTo(.1, 2.8);
  ctx.bezierCurveTo(-4.4, 4.6, -4.4, -4.6, .1, -2.8);
  ctx.closePath();
  ctx.lineJoin = 'round';
  const twilight = player.twilightReality === true;
  if (twilight) {
    ctx.strokeStyle = '#a86ff0a0';
    ctx.lineWidth = 3.6;
    ctx.stroke();
  }
  ctx.strokeStyle = '#101e1d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = player.color || '#75e6c6';
  ctx.fill();
  ctx.strokeStyle = twilight ? '#f2deff' : '#fff9e9';
  ctx.lineWidth = .65;
  ctx.stroke();
  ctx.restore();
}

export function drawMinimapTurnPulse(ctx,x,y,player,time){
  if(ctx.radarCapture)return;
  const phase=(time%1.15)/1.15;
  ctx.save();
  ctx.globalAlpha=1-phase*.8;
  ctx.strokeStyle=player.color||'#ffe6a1';
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(x,y,5+phase*7,0,Math.PI*2);
  ctx.stroke();
  ctx.restore();
}
