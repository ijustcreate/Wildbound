import { Canvas } from "./canvas.mjs";
import { TRANSPARENT } from "./color.mjs";
import { PxError, wrap } from "./errors.mjs";
import { Img } from "./image.mjs";
import { applyGlow } from "./glow.mjs";
import { applyLighting } from "./light.mjs";
import { normalImage } from "./normals.mjs";
import { isLayer, isOp } from "./model.mjs";
import { Trace } from "./trace.mjs";
import { bayer, fmtArgs, gridRows, gridSize } from "./util.mjs";
export function animTimeline(def) {
    const fps = def.opts.fps ?? 8;
    if (!(fps > 0)) throw new PxError(`fps must be > 0, got ${fps}`);
    const unit = 1000 / fps;
    let lists = [];
    const walk = (items)=>{
        lists.push(items.filter((v)=>isOp(v) && v.name === "frame"));
        for (const v of items)if (isLayer(v)) walk(v.items);
    };
    walk(def.items);
    lists = lists.filter((l)=>l.length);
    const n = lists.length ? Math.max(...lists.map((l)=>l.length)) : Math.max(1, Math.floor(def.opts.frames ?? 1));
    const durations = [];
    for(let i = 0; i < n; i++){
        const f = lists.find((l)=>l[i])?.[i];
        const fo = f && isFrameOpts(f.args[0]) ? f.args[0] : {};
        const ms = fo.ms ?? unit * (fo.hold ?? 1);
        if (!(ms > 0)) throw new PxError(`frame ${i} duration must be > 0`, f?.loc);
        durations.push(Math.round(ms));
    }
    const loop = durations.reduce((a, d)=>a + d, 0);
    return {
        loop,
        step: durations.reduce(gcd),
        durations,
        once: def.opts.loop === false
    };
}
export function frameAt(tl, t) {
    const d = tl.durations;
    let tt = tl.once ? Math.min(Math.max(0, t), tl.loop - 1) : (t % tl.loop + tl.loop) % tl.loop;
    for(let i = 0; i < d.length; i++){
        if (tt < d[i]) return i;
        tt -= d[i];
    }
    return d.length - 1;
}
export function gcd(a, b) {
    a = Math.round(a);
    b = Math.round(b);
    while(b)[a, b] = [
        b,
        a % b
    ];
    return a;
}
function isFrameOpts(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v) && !isOp(v) && !isLayer(v);
}
export function buildAsset(ctx, def, seed, trace, t = 0) {
    const { opts, pal } = def;
    const tl = def.kind === "anim" ? animTimeline(def) : undefined;
    const frame = tl ? frameAt(tl, t) : 0, frames = tl ? tl.durations.length : 1;
    let base;
    if (def.kind === "scene") {
        if (!opts.w || !opts.h) throw new PxError("scene needs { w, h }");
        base = new Img(opts.w, opts.h);
        if (opts.bg) {
            const bg = pal.resolve(opts.bg);
            if (bg !== null) base.fill(bg);
        }
    } else if (opts.base) {
        base = ctx.image(opts.base, seed, t).copy();
    } else {
        let { w, h } = opts;
        if (!w || !h) {
            const s = inferSize(def.items);
            if (opts.mx) s.w = opts.mx === "c" ? 2 * s.w - 1 : 2 * s.w;
            if (opts.my) s.h = opts.my === "c" ? 2 * s.h - 1 : 2 * s.h;
            w ??= s.w;
            h ??= s.h;
        }
        if (!(w >= 1 && h >= 1)) throw new PxError("no size: give { w, h } or a grid string");
        base = new Img(w, h);
    }
    let cur;
    const snap = trace ? (label, loc)=>{
        if (!cur) return trace.record(label, loc, base);
        const o = base.copy();
        blend(o, cur.img, cur.opts, pal);
        trace.record(label, loc, o);
    } : undefined;
    if (snap && def.kind === "scene") snap("background", def.loc);
    const hook = (c)=>{
        if (!snap) return;
        c.onOp = (name, args)=>snap(`${name}(${fmtArgs(args)})`, c.loc ?? ctx.callerLoc());
    };
    const layers = [];
    let solid, wall, unlit;
    const timed = (c)=>{
        c.t = t;
        c.frame = frame;
        c.frames = frames;
        c.inAnim = !!tl;
        return c;
    };
    const main = timed(new Canvas(base, pal, ctx, 0, 0, seed));
    hook(main);
    let preLight;
    const keyed = ()=>{
        if (!preLight) return base.data;
        const k = base.data.slice();
        for(let i = 0; i < k.length; i++)if (k[i] === preLight.after[i]) k[i] = preLight.before[i];
        return k;
    };
    const onPass = (name, args, loc)=>{
        if (name === "glow") {
            base.data.set(applyGlow(base, args[0], args[1] ?? {}, pal, keyed()).data);
            snap?.("glow", loc);
            return;
        }
        const lo = args[0] ?? {};
        const none = ()=>new Uint8Array(base.data.length);
        const lit = applyLighting(base, {
            solid: solid ?? none(),
            wall: wall ?? none(),
            unlit
        }, base.lamps ?? [], lo, pal);
        if (base.norm) trace?.record("normal map", loc, normalImage(base));
        trace?.record("light map", loc, lit.map);
        const before = preLight ? keyed() : base.data.slice();
        base.data.set(lit.img.data);
        preLight = {
            before,
            after: base.data.slice()
        };
        base.lamps = undefined;
        snap?.("lighting", loc);
    };
    runItems(ctx, def.items, main, def.loc, onPass, (l)=>{
        const limg = new Img(base.w, base.h);
        const lc = timed(new Canvas(limg, pal, ctx, l.opts.x ?? 0, l.opts.y ?? 0, seed));
        lc.below = base;
        hook(lc);
        cur = {
            img: limg,
            opts: l.opts
        };
        try {
            runItems(ctx, l.items, lc, l.loc);
        } catch (e) {
            throw wrap(e, (st)=>ctx.locFromStack(st)).within(`layer '${l.name}'`, l.loc);
        } finally{
            cur = undefined;
        }
        if (!l.opts.hidden) {
            blend(base, limg, l.opts, pal);
            if (l.opts.solid || l.opts.wall) {
                const m = l.opts.solid ? solid ??= new Uint8Array(base.data.length) : wall ??= new Uint8Array(base.data.length);
                for(let i = 0; i < m.length; i++)if (limg.data[i] !== TRANSPARENT) m[i] = 1;
            }
            if (l.opts.unlit || unlit) {
                unlit ??= new Uint8Array(base.data.length);
                const v = l.opts.unlit ? 1 : 0;
                for(let i = 0; i < unlit.length; i++)if (limg.data[i] !== TRANSPARENT) unlit[i] = v;
            }
        }
        layers.push({
            name: l.name,
            img: limg
        });
        snap?.(`layer '${l.name}'${l.opts.hidden ? " (hidden)" : ""}`, l.loc);
    });
    const img = finish(base, def, pal, trace);
    trace?.finish(img);
    return {
        img,
        layers,
        trace,
        anim: tl
    };
}
function runItems(ctx, items, c, ownerLoc, onPass, onLayer, inFrame = false) {
    let frameNo = 0;
    items.forEach((item, i)=>{
        if (inFrame && isOp(item) && item.name === "frame") throw new PxError("frame() can't be nested in another frame()", item.loc);
        if (typeof item === "string") {
            c.loc = ownerLoc;
            try {
                c.grid(0, 0, item);
            } catch (e) {
                throw wrap(e).within(`grid #${i + 1}`, ownerLoc);
            }
        } else if (isOp(item)) {
            c.loc = item.loc;
            try {
                if (item.name === "frame") {
                    if (!c.inAnim) throw new PxError("frame() only goes inside an anim (directly or in its layers)");
                    if (frameNo++ === c.frame) {
                        const inner = isFrameOpts(item.args[0]) ? item.args.slice(1) : item.args;
                        runItems(ctx, inner, c, item.loc, undefined, undefined, true);
                    }
                } else if (item.name === "clip") {
                    const [region, ...inner] = item.args;
                    c.clip(region, ()=>runItems(ctx, inner, c, item.loc));
                } else if (item.name === "lighting" || item.name === "glow") {
                    if (!onPass) throw new PxError(`${item.name}() goes directly in a sprite or scene, after what it affects, not inside a layer or clip`);
                    onPass(item.name, item.args, item.loc);
                } else {
                    c[item.name](...item.args);
                }
            } catch (e) {
                throw wrap(e, (st)=>ctx.locFromStack(st)).within(item.name, item.loc);
            }
        } else if (typeof item === "function") {
            c.loc = undefined;
            try {
                item(c);
            } catch (e) {
                throw wrap(e, (st)=>ctx.locFromStack(st)).within("function", ownerLoc);
            }
        } else if (isLayer(item)) {
            if (!onLayer) throw new PxError(`layer '${item.name}' can't be nested inside another layer`, item.loc);
            onLayer(item);
        } else {
            throw new PxError(`item #${i + 1} is ${describe(item)}; expected a grid string, an op, a function or a layer`, ownerLoc);
        }
    });
}
function describe(v) {
    if (Array.isArray(v)) return "an array (spread it, or pass items directly)";
    return v === null ? "null" : `a ${typeof v}`;
}
function inferSize(items) {
    let w = 0, h = 0;
    const walk = (list, ox, oy)=>{
        for (const v of list){
            if (typeof v === "string") {
                const s = gridSize(gridRows(v));
                w = Math.max(w, s.w + ox);
                h = Math.max(h, s.h + oy);
            } else if (isLayer(v)) walk(v.items, ox + (v.opts.x ?? 0), oy + (v.opts.y ?? 0));
            else if (isOp(v) && v.name === "frame") walk(isFrameOpts(v.args[0]) ? v.args.slice(1) : v.args, ox, oy);
        }
    };
    walk(items, 0, 0);
    return {
        w,
        h
    };
}
function finish(img, def, pal, trace) {
    const o = def.opts;
    const step = (label, f)=>{
        const r = f();
        if (r) img = r;
        trace?.record(label, def.loc, img);
    };
    if (o.mx) step("mirror x", ()=>img.mirror("x"));
    if (o.my) step("mirror y", ()=>img.mirror("y"));
    if (o.swap) {
        const sw = o.swap;
        step(`swap ${fmtArgs([
            sw
        ])}`, ()=>{
            const m = new Map();
            for (const k of Object.keys(sw)){
                const a = pal.resolve(k), b = pal.resolve(sw[k]);
                if (a !== null && b !== null) m.set(a, b);
            }
            return img.remap(m);
        });
    }
    if (o.flip) step(`flip ${o.flip}`, ()=>img.flip(o.flip));
    if (o.rot) step(`rot ${o.rot}`, ()=>img.rot(o.rot));
    if (o.outline) step(`outline ${o.outline}`, ()=>img.outline(solid(pal, o.outline), false));
    if (o.outline8) step(`outline8 ${o.outline8}`, ()=>img.outline(solid(pal, o.outline8), true));
    if (o.crop) step("crop", ()=>img.crop());
    return img;
}
function solid(pal, spec) {
    const c = pal.resolve(spec);
    if (c === null || c === TRANSPARENT) throw new PxError(`outline color must be a visible color, got '${spec}'`);
    return c;
}
export function blend(img, limg, l, pal) {
    if (limg.lamps?.length) (img.lamps ??= []).push(...limg.lamps);
    const density = l.density ?? 1;
    const mode = l.shade ?? l.light;
    if (mode === undefined || mode === false) {
        if (density >= 1) return img.blit(limg, 0, 0);
        for(let i = 0; i < img.data.length; i++){
            const c = limg.data[i];
            if (c === TRANSPARENT || bayer(i % img.w, Math.floor(i / img.w)) >= density) continue;
            img.data[i] = c;
            if (limg.norm) img.normals().set(limg.norm.subarray(i * 3, i * 3 + 3), i * 3);
            else if (img.norm) img.norm[i * 3 + 2] = 0;
        }
        return;
    }
    let map, steps = 1;
    if (typeof mode === "object") {
        map = new Map();
        for (const k of Object.keys(mode)){
            const a = pal.resolve(k), b = pal.resolve(mode[k]);
            if (a !== null && b !== null) map.set(a, b);
        }
    } else {
        map = pal.stepMap(l.shade !== undefined && l.shade !== false ? -1 : 1);
        if (typeof mode === "number") steps = mode;
    }
    for(let i = 0; i < img.data.length; i++){
        if (limg.data[i] === TRANSPARENT) continue;
        if (density < 1 && bayer(i % img.w, Math.floor(i / img.w)) >= density) continue;
        let c = img.data[i];
        for(let s = 0; s < steps; s++)c = map.get(c) ?? c;
        img.data[i] = c;
    }
}
