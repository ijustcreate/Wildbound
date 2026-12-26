import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

export const rectangle = (c, x, y, w, h, fill) => {
  c.fillStyle = fill;
  c.fillRect(Math.round(x), Math.round(y), w, h);
};

export const polygon = (c, points, fill) => pixelPolygon(c, points.map(([x, y]) => ({x, y})), fill);
export const pixelEdge = (c, [x, y], [a, b], color, width = 1) => pixelLine(c, {x, y}, {x:a, y:b}, color, width);

export function chessTile(c,points,[x,y],{checking,threatened,selected,hint,capture,recent,base,grass=false}){
  const fill = checking ? '#e57644' : threatened ? '#f69b96' : selected ? '#ffdf62' : hint ? hint.threatened ? '#993f50' : '#426f95' :
    recent ? '#ad9b6c' : base;
  if(fill){
    // Tint the Endless meadow instead of replacing its blades and checker
    // values. Keep tactical marks opaque and classic board fills unchanged.
    c.save();
    if(grass)c.globalAlpha*=checking ? .38 : threatened ? .32 : selected ? .30 : hint ? (hint.threatened ? .30 : .18) : .12;
    polygon(c,points,fill);
    c.restore();
  }
  if (checking) {
    const inset=p=>[x+(p[0]-x)*.78,y+(p[1]-y)*.78];
    for (let i=0;i<4;i++) {
      const a=points[i], b=points[(i+1)%4];
      pixelEdge(c,inset(a),inset(b),'#fff0a3',2);
    }
  }
  if (hint) {
    const ink = hint.threatened ? '#f4bbbc' : '#bfdff6';
    if (capture) {
      // Frame the target outside the sprite, including on the foreshortened ranks.
      for (const sign of [-1,1]) {
        const tip = [x + sign*13,y];
        for (const dy of [-3,3]) pixelEdge(c,tip,[x+sign*10,y+dy],ink,2);
      }
    } else polygon(c, [[x, y - 3], [x + 5, y], [x, y + 3], [x - 5, y]], ink);
  }
  if (!selected && threatened) {
    c.save();
    if(grass)c.globalAlpha*=.75;
    for (let i = 0; i < 4; i++) pixelEdge(c, points[i], points[(i + 1) % 4], '#f38680');
    c.restore();
  }
}

export function chessOutlines(c,selectedOutline,cursorOutline){
  if (cursorOutline && cursorOutline !== selectedOutline) {
    for (let i = 0; i < 4; i++) {
      const a = cursorOutline[i], b = cursorOutline[(i + 1) % 4];
      pixelEdge(c, a, b, '#354352', 3);
      pixelEdge(c, a, b, '#f4ffff', 2);
    }
  }
  if (selectedOutline) {
    for (let i = 0; i < 4; i++) {
      pixelEdge(c, selectedOutline[i], selectedOutline[(i + 1) % 4], '#664128', 4);
      pixelEdge(c, selectedOutline[i], selectedOutline[(i + 1) % 4], '#fff39b', 3);
    }
  }
}

export function kingBadge(c,x,top){
  rectangle(c,x-4,top+1,9,11,'#4b1c27');
  rectangle(c,x-3,top,7,13,'#4b1c27');
  rectangle(c,x-3,top+2,7,9,'#c82c38');
  rectangle(c,x-2,top+1,5,11,'#c82c38');
  rectangle(c,x-1,top+2,3,6,'#fff4b7');
  rectangle(c,x-1,top+9,3,2,'#fff4b7');
}
