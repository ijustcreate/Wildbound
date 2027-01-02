import { TRANSPARENT, channels, pack } from "./color.mjs";
import { PxError } from "./errors.mjs";
import { Img } from "./image.mjs";
import { bayer, colorList, regionPred } from "./util.mjs";
export function applyGlow(img, keys, o, pal, keyed = img.data) {
    const src = new Set();
    for (const k of colorList(keys)){
        const c = pal.resolve(k);
        if (c !== null && c !== TRANSPARENT) src.add(c);
    }
    const r = o.r ?? 6;
    if (!(r > 0)) throw new PxError(`glow r must be > 0, got ${r}`);
    const inside = o.where === undefined ? undefined : regionPred(o.where);
    const strength = o.strength ?? 0.5, bands = Math.max(0, Math.floor(o.bands ?? 0));
    let tint;
    if (o.color !== undefined) {
        const c = pal.resolve(o.color);
        if (c === null || c === TRANSPARENT) throw new PxError(`glow color must be a visible color, got '${o.color}'`);
        tint = c;
    }
    const { w, h, data } = img;
    const weight = new Float32Array(w * h), rgb = new Float32Array(w * h * 3);
    const R = Math.ceil(r);
    for(let sy = 0; sy < h; sy++)for(let sx = 0; sx < w; sx++){
        const c = keyed[sy * w + sx];
        if (!src.has(c) || inside && !inside(sx, sy)) continue;
        const [cr, cg, cb] = channels(tint ?? c);
        for(let y = Math.max(0, sy - R); y <= Math.min(h - 1, sy + R); y++)for(let x = Math.max(0, sx - R); x <= Math.min(w - 1, sx + R); x++){
            const d = Math.hypot(x - sx, y - sy);
            if (d > r) continue;
            let f = (1 - d / (r + 1)) ** 2;
            if (bands) f = Math.ceil(f * bands) / bands;
            const i = y * w + x;
            if (f > weight[i]) weight[i] = f;
            rgb[i * 3] = Math.max(rgb[i * 3], f * cr);
            rgb[i * 3 + 1] = Math.max(rgb[i * 3 + 1], f * cg);
            rgb[i * 3 + 2] = Math.max(rgb[i * 3 + 2], f * cb);
        }
    }
    const out = img.copy();
    const steps = o.ramp;
    const up = steps ? pal.stepMap(1) : undefined;
    for(let i = 0; i < data.length; i++){
        const c = data[i];
        if (c === TRANSPARENT || src.has(keyed[i]) || weight[i] === 0) continue;
        if (up) {
            const s = weight[i] * steps, x = i % w, y = (i - x) / w;
            let n = Math.floor(s) + (bayer(x, y) < s - Math.floor(s) ? 1 : 0), v = c;
            while(n-- > 0)v = up.get(v) ?? v;
            out.data[i] = v;
            continue;
        }
        const [br, bg, bb, a] = channels(c);
        const scr = (b, g)=>255 - (255 - b) * (255 - Math.min(255, g * strength)) / 255;
        out.data[i] = pack(byte(scr(br, rgb[i * 3])), byte(scr(bg, rgb[i * 3 + 1])), byte(scr(bb, rgb[i * 3 + 2])), a);
    }
    return out;
}
function byte(v) {
    return Math.min(255, Math.max(0, Math.round(v)));
}
