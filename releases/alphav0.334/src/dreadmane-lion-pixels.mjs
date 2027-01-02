import { projectPoint, ellipse } from "./player-motion.mjs";
import { pixelPolygon } from "./pixel-shapes.mjs";
import { drawOrientedPixelVolume as volume } from "./murk-wolf-pixels.mjs";
const sub = (a, b) => a.map((v, i) => v - b[i]);
const unit = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const middle = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);
function axes(right, forward) {
  const f = unit(forward),
    u = unit(cross(right, f));
  return [unit(cross(f, u)), f, u];
}
const local = (o, b, p) =>
  o.map((v, i) => v + p.reduce((sum, x, k) => sum + x * b[k][i], 0));
const skin = (pal) => ({
  body: pal.body,
  shade: pal.shade,
  light: pal.head,
  outline: pal.shade,
  ...(pal.felinePattern?{felinePattern:pal.felinePattern,patternLight:pal.patternLight,patternDark:pal.patternDark,patternCream:pal.patternCream,patternCreamShade:pal.patternCreamShade}:{}),
});
function drawParts(c, parts, d) {
  parts.sort(
    (a, b) => projectPoint(a.center, d).depth - projectPoint(b.center, d).depth,
  );
  for (const p of parts) drawDreadmaneBodyPart(c, p, d);
}
export function dreadmaneBodyParts(p, pal, width, panther = false, crownedLion = false) {
  const b = axes(sub(p.shoulderL, p.shoulderR), sub(p.chest, p.pelvis)),
    length = Math.hypot(...sub(p.chest, p.pelvis)),
    coat = skin(pal),
    ruff = {
      body: pal.mane,
      shade: pal.maneShade,
      light: pal.maneLight,
      highlight: pal.maneHighlight,
      outline: pal.maneShade,
    };
  return [
    {
      center: p.pelvis,
      axes: b,
      radii: [width * 0.56, width * 0.7, width * 0.62],
      palette: coat,
    },
    {
      // End the short coat inside the shoulder ruff; otherwise its rounded
      // front paints over the longer mane in the rear three-quarter views.
      center: middle(p.pelvis, p.chest, 0.49),
      axes: b,
      radii: [width * 0.59, length * 0.48, width * 0.68],
      palette: coat,
    },
    {
      center: local(p.chest, b, [0, -width * (panther ? .1 : .035), width * (panther ? .03 : .055)]),
      axes: b,
      radii: panther ? [width * .58, width * .76, width * .68] : [width * .73, width * .60, width * .79],
      palette: panther ? (pal.felinePattern==='tiger'?{...coat,tigerRegion:'chest'}:coat) : ruff,
      fur: !panther,
      ruff: "shoulder",
    },
    {
      center: middle(p.chest, p.head, panther ? .52 : .46),
      axes: axes(b[0], sub(p.head, p.chest)),
      radii: [
        width * (panther ? .43 : .60),
        Math.hypot(...sub(p.head, p.chest)) * (panther ? .6 : .57) + 0.9,
        width * (panther ? .48 : .66),
      ],
      palette: panther ? (pal.felinePattern==='tiger'?{...coat,tigerRegion:'chest'}:coat) : ruff,
      fur: !panther,
      ruff: "neck",
      dorsalRuff: crownedLion,
    },
  ];
}
export function drawDreadmaneBody(c, p, d, pal, width, panther = false, crownedLion = false) {
  drawParts(c, dreadmaneBodyParts(p, pal, width, panther, crownedLion), d);
}
export function drawDreadmaneBodyPart(c, part, d) {
  const palette=part.fur&&part.ruff==="neck"?{...part.palette,outline:part.palette.body}:part.palette;
  volume(c, part.center, part.axes, part.radii, d, palette);
  if (part.fur) drawShoulderFur(c, part, d);
  if (part.dorsalRuff) {
    // Continuous raised mane ridge between the crown and the shoulder fan.
    // Its long roots follow the actual animated neck, not a screen-space blob.
    const [rx,ry,rz]=part.radii,b=part.axes;
    const ridge={...part,center:local(part.center,b,[0,-ry*.08,rz*.43]),radii:[rx*.72,ry*1.12,rz*.79],palette:{...palette,outline:palette.body},ruff:'neck',dorsalRuff:false};
    volume(c,ridge.center,b,ridge.radii,d,ridge.palette);
    drawShoulderFur(c,ridge,d);
  }

  if(part.tigerCheek){
    const {center,axes:b,radii:r,palette,side}=part;
    const ray=[Math.sin(d*Math.PI/4),Math.cos(d*Math.PI/4),.5];
    const visible=b[0].reduce((n,v,i)=>n+v*ray[i],0)*side;
    if(visible>-.08){
      // Three short white cheek locks are physically anchored to cheek
      // volumes and layered at that part's depth, not a lion-like mane.
      const at=(x,y,z)=>projectPoint(local(center,b,[side*x*r[0],y*r[1],z*r[2]]),d);
      for(let i=0;i<3;i++){
        const z=.42-i*.48,y=-.13-i*.18;
        pixelPolygon(c,[at(.54,y+.30,z+.32),at(1.02,y-.64,z+.15),at(.91,y-.92,z-.38),at(.45,y-.13,z-.3)],i===0?palette.light:palette.body);
        if(i===2)pixelPolygon(c,[at(.70,y-.57,z-.16),at(.91,y-.92,z-.38),at(.46,y-.14,z-.30)],palette.shade);
      }
    }
  }

}
// Broad overlapping locks run from the head toward the withers. Both masses
// follow the posed chest/neck chain, so raising the head cannot uncover a
// short-haired strip between the collar and the shoulders.
function drawShoulderFur(c, part, d) {
  const { center, axes: basis, radii, palette } = part,
    ray = [Math.sin((d * Math.PI) / 4), Math.cos((d * Math.PI) / 4), 0.5],
    dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0),
    at = (angle, radius, length) =>
      local(center, basis, [
        Math.cos(angle) * radii[0] * radius,
        radii[1] * length,
        Math.sin(angle) * radii[2] * radius,
      ]),
    facets = [];
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5,
      vertices = [
        at(angle - 0.25, 0.87, 0.48),
        at(angle + 0.25, 0.87, 0.48),
        at(angle + 0.23, 0.88, -0.48),
        at(angle, 0.67, part.ruff==="shoulder"?-.86-(i%2)*.05:-.80-(i%2)*.04),
        at(angle - 0.23, 0.88, -0.48),
      ],
      ridge = at(angle, part.ruff==="shoulder"?1.02:.99, -0.08);
    for (let k = 0; k < vertices.length; k++) {
      const points = [vertices[k], vertices[(k + 1) % vertices.length], ridge],
        midpoint = points[0].map(
          (_, j) => points.reduce((n, p) => n + p[j], 0) / 3,
        );
      let normal = unit(
        cross(sub(points[1], points[0]), sub(points[2], points[0])),
      );
      if (dot(normal, sub(midpoint, center)) < 0)
        normal = normal.map((v) => -v);
      if (dot(normal, ray) <= 0) continue;
      const light = dot(normal, [-0.45, -0.3, 0.82]);
      facets.push({
        points: points.map((p) => projectPoint(p, d)),
        depth: projectPoint(midpoint, d).depth,
        color:
          light > 0.79
            ? palette.light
            : light > 0.2
              ? palette.light
              : light > -0.3
                ? palette.body
                : palette.shade,
      });
    }
  }
  facets.sort((a, b) => a.depth - b.depth);
  for (const face of facets) pixelPolygon(c, face.points, face.color);
}
export function dreadmaneManeCenter(p) {
  return local(
    p.head,
    axes(sub(p.eyeL, p.eyeR), sub(p.nose, p.head)),
    [0, -3.65, -0.7],
  );
}
export function drawDreadmaneMane(c, p, d, pal, size, crownedLion = false) {
  const b = axes(sub(p.eyeL, p.eyeR), sub(p.nose, p.head)),
    origin = dreadmaneManeCenter(p),
    palette = {
      body: pal.mane,
      shade: pal.maneShade,
      light: pal.maneLight,
      outline: pal.outline,
    };
  // Locks have broad roots, a raised ridge and a tapered end. They turn with
  // the neck instead of painting screen-space stripes on a circular collar.
  volume(c, origin, b, [size * .87, size * (crownedLion?.77:.72), size * .92], d, palette);
  const facets = [],
    ray = [Math.sin((d * Math.PI) / 4), Math.cos((d * Math.PI) / 4), 0.5];
  const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
  const point = (angle, r, forward) =>
    local(origin, b, [
      Math.cos(angle) * size * r,
      forward * size,
      Math.sin(angle) * size * r * 1.035,
    ]);
  for (let i = 0; i < 14; i++) {
    const angle = (i * Math.PI) / 7,
      span = 0.24;
    const length = .92 + [0.015, 0.025, 0, 0.018, 0.01, 0.026, 0.01][i % 7];
    const vertices = [
      point(angle - span, .76, .42),
      point(angle + span, .76, .42),
      point(angle + span * .8, .94, -.27),
      point(angle, length, crownedLion&&Math.sin(angle)>.25?-.80:-.62),
      point(angle - span * .8, .94, -.27),
    ];
    const ridge = point(angle, .94, -.12);
    for (let k = 0; k < vertices.length; k++) {
      const points = [vertices[k], vertices[(k + 1) % vertices.length], ridge];
      let normal = unit(
        cross(sub(points[1], points[0]), sub(points[2], points[0])),
      );
      const center = points[0].map(
        (_, j) => (points[0][j] + points[1][j] + points[2][j]) / 3,
      );
      if (dot(normal, sub(center, origin)) < 0) normal = normal.map((v) => -v);
      if (dot(normal, ray) <= 0) continue;
      const light = dot(normal, [-0.45, -0.3, 0.82]);
      facets.push({
        points: points.map((v) => projectPoint(v, d)),
        depth: projectPoint(center, d).depth,
        color:
          light > 0.80
            ? pal.maneLight
            : light > 0.20 || (k === 3 && light > -0.30)
              ? pal.maneLight
              : light > -0.23
                ? pal.mane
                : pal.maneShade,
      });
    }
  }
  facets.sort((a, b) => a.depth - b.depth);
  for (const face of facets) pixelPolygon(c, face.points, face.color);
}
export function drawDreadmaneSkull(c, p, d, pal, scale) {
  const b = axes(sub(p.eyeL, p.eyeR), sub(p.nose, p.head)),
    center = local(p.head, b, [0, 1.1, -0.3]);
  const cream = {
    body: pal.cream,
    shade: pal.body,
    light: pal.cream,
    outline: pal.shade,
  };
  drawParts(
    c,
    [
      {
        center,
        axes: b,
        radii: [5.9 * scale, 4.9 * scale, 5.1 * scale],
        palette: pal.felinePattern==='tiger'?{...skin(pal),tigerRegion:'head'}:skin(pal),
      },
      ...[-1, 1].map((side) => ({
        center: local(center, b, [
          side * 2.8 * scale,
          2.7 * scale,
          -2.6 * scale,
        ]),
        axes: b,
        radii: pal.felinePattern==='tiger'?[3.4*scale,3.0*scale,2.4*scale]:[2.9 * scale, 2.9 * scale, 1.8 * scale],
        palette: cream,
        ...(pal.felinePattern==='tiger'?{tigerCheek:true,side}:{}),
      })),
    ],
    d,
  );
}

export function drawDreadmaneLimb(c, a, b, width, color, pal) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.hypot(dx, dy) || 1,
    nx = -dy / len,
    ny = dx / len;
  const quad = (start, end, offset = 0) => [
    { x: a.x + nx * start, y: a.y + ny * start },
    { x: b.x + nx * end, y: b.y + ny * end },
    { x: b.x - nx * end + offset, y: b.y - ny * end },
    { x: a.x - nx * start + offset, y: a.y - ny * start },
  ];
  pixelPolygon(c, quad(width * 0.57 + 0.5, width * 0.37 + 0.5), pal.outline);
  ellipse(c, a.x, a.y, width * 0.52, width * 0.52, color);
  pixelPolygon(c, quad(width * 0.52, width * 0.34), color);
  const inner = quad(width * 0.32, width * 0.17);
  pixelPolygon(
    c,
    [
      inner[0],
      inner[1],
      { x: b.x - 0.5, y: b.y - 0.5 },
      { x: a.x - 0.5, y: a.y - 0.5 },
    ],
    pal.body,
  );
  // Markings follow each articulated segment and its own depth layer.
  // No decals float over neighboring bones; omit subpixel short segments.
  if(pal.felinePattern&&len>3){
    const count=pal.felinePattern==='tiger'?Math.max(1,Math.floor(len/4)):Math.max(1,Math.floor(len/5));
    for(let i=0;i<count;i++){
      const t=(i+.52)/count,h=width*(.52-.18*t)*.90;
      const at=(z,w)=>({x:a.x+dx*z+nx*w,y:a.y+dy*z+ny*w});
      const thick=Math.min(.18,1.15/len);
      pixelPolygon(c,[at(t-thick,-h),at(t-thick*.7,h),at(t+thick,h*.8),at(t+thick*.5,-h*.7)],pal.patternDark);
    }
  }
}

export function drawDreadmanePaw(c, p, previous, d, pal, width = 1) {
  const delta = [p[0] - previous[0], p[1] - previous[1], 0];
  const forward = Math.hypot(...delta) > 0.001 ? unit(delta) : [0, 1, 0];
  const b = axes([forward[1], -forward[0], 0], forward),
    origin = [p[0], p[1], p[2] + 1];
  const tiger=pal.felinePattern==='tiger',span=tiger?width*1.2:width;
  volume(c, origin, b, [2.8 * span, 3.4 * span, 1.9], d, {
    body: pal.legs,
    shade: pal.shade,
    light: pal.body,
    outline: pal.outline,
    ...(tiger?{felinePattern:'tiger',tigerRegion:'paw',patternCream:pal.patternCream,patternCreamShade:pal.patternCreamShade}:{}),
  });
  if (projectPoint(forward, d).depth >= -0.15) {
    for (const side of [-1, 0, 1]) {
      const toe = projectPoint(
        local(origin, b, [side * 1.5 * span, 2.75 * span, 0.3]),
        d,
      );
      c.fillStyle = pal.cream;
      c.fillRect(Math.round(toe.x), Math.round(toe.y), 1, 1);
    }
  }
}

export function drawDreadmaneTuft(c, end, tip, pal) {
  const dx = tip.x - end.x,
    dy = tip.y - end.y,
    len = Math.hypot(dx, dy) || 1,
    ux = dx / len,
    uy = dy / len;
  const p = (along, across) => ({
    x: tip.x + ux * along - uy * across,
    y: tip.y + uy * along + ux * across,
  });
  pixelPolygon(
    c,
    [p(-4, 0), p(-1, 3), p(4, 0), p(1, -2.8), p(-2, -2)],
    pal.maneShade,
  );
  pixelPolygon(c, [p(-3, -0.8), p(0, 1.6), p(2, 0), p(0, -1.8)], pal.maneLight);
}

export function drawDreadmaneMuzzle(c, p, d, pal) {
  const b = axes(sub(p.eyeL, p.eyeR), sub(p.nose, p.head)),
    origin = middle(p.muzzle, p.nose, 0.4);
  const cream = {
    body: pal.cream,
    shade: pal.body,
    light: pal.cream,
    outline: pal.shade,
  };
  drawParts(
    c,
    [-1, 1].map((side) => ({
      center: local(origin, b, [side * 1.45, 0, 0]),
      axes: b,
      radii: [2.2, 2.2, 1.6],
      palette: cream,
    })),
    d,
  );
  const bridge = projectPoint(local(origin, b, [0, -0.7, 1.5]), d);
  c.fillStyle = pal.head;
  c.fillRect(Math.round(bridge.x), Math.round(bridge.y), 1, 1);
  const opening = Math.hypot(...sub(p.jawTip, p.nose));
  if (opening > 4.5) {
    const front = projectPoint(b[1], d).depth;
    if (front > -0.1)
      for (const side of [-1, 1]) {
        const fang = projectPoint(local(origin, b, [side * 1.7, 1, -1.3]), d);
        c.fillStyle = pal.cream;
        c.fillRect(Math.round(fang.x), Math.round(fang.y), 1, 2);
      }
  }
}

export function drawDreadmaneJaw(c, p, d, pal) {
  const b = axes(sub(p.eyeL, p.eyeR), sub(p.jawTip, p.jaw));
  const origin = middle(p.jaw, p.jawTip, 0.7);
  volume(
    c,
    origin,
    b,
    [2.6, Math.hypot(...sub(p.jawTip, p.jaw)) * 0.39, 1.35],
    d,
    {
      body: pal.cream,
      shade: pal.body,
      light: pal.cream,
      outline: pal.outline,
    },
  );
}
