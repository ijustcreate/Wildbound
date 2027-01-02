import { TRANSPARENT, darken, pack } from "./color.mjs";
import { Img } from "./image.mjs";
const LIGHT = pack(0xe4, 0xe4, 0xe4), DARK = pack(0xc8, 0xc8, 0xc8);
export function previewScale(img, max = 768) {
    return Math.max(1, Math.min(16, Math.floor(max / Math.max(img.w, img.h))));
}
export function preview(img, scale = previewScale(img)) {
    const s = scale;
    const o = new Img(img.w * s, img.h * s);
    for(let y = 0; y < o.h; y++){
        const sy = Math.floor(y / s);
        for(let x = 0; x < o.w; x++){
            const sx = Math.floor(x / s);
            let c = img.data[sy * img.w + sx];
            if (c === TRANSPARENT || (c & 255) === 0) c = (sx + sy) % 2 === 0 ? LIGHT : DARK;
            if (s >= 6 && (x % s === 0 || y % s === 0)) {
                const major = x % s === 0 && sx % 8 === 0 || y % s === 0 && sy % 8 === 0;
                c = darken(c, major ? 0.45 : 0.18);
            }
            o.data[y * o.w + x] = c;
        }
    }
    return o;
}
export function ascii(img, pal) {
    const rev = pal.reverse();
    const tens = "    " + Array.from({
        length: img.w
    }, (_, x)=>x % 10 === 0 ? String(Math.floor(x / 10) % 10) : " ").join("");
    const ones = "    " + Array.from({
        length: img.w
    }, (_, x)=>String(x % 10)).join("");
    const lines = img.w > 10 ? [
        tens,
        ones
    ] : [
        ones
    ];
    for(let y = 0; y < img.h; y++){
        let row = String(y).padStart(3) + " ";
        for(let x = 0; x < img.w; x++){
            const c = img.data[y * img.w + x];
            row += c === TRANSPARENT ? "." : rev.get(c) ?? "?";
        }
        lines.push(row);
    }
    return lines.join("\n");
}
export function packSheet(items, cols, pad = 0) {
    if (!items.length) throw new Error("sheet is empty");
    const perRow = cols ?? Math.ceil(Math.sqrt(items.length));
    const frames = [];
    let x = 0, y = 0, rowH = 0, W = 0;
    items.forEach((it, i)=>{
        if (i > 0 && i % perRow === 0) {
            x = 0;
            y += rowH + pad;
            rowH = 0;
        }
        frames.push({
            ...it,
            x,
            y
        });
        W = Math.max(W, x + it.img.w);
        x += it.img.w + pad;
        rowH = Math.max(rowH, it.img.h);
    });
    const sheet = new Img(W, y + rowH);
    for (const f of frames)sheet.blit(f.img, f.x, f.y);
    return {
        sheet,
        frames
    };
}
export function sheetJson(image, sheet, frames, tags = []) {
    const out = {};
    for (const f of frames){
        const { w, h } = f.img;
        out[f.name] = {
            frame: {
                x: f.x,
                y: f.y,
                w,
                h
            },
            rotated: false,
            trimmed: false,
            spriteSourceSize: {
                x: 0,
                y: 0,
                w,
                h
            },
            sourceSize: {
                w,
                h
            },
            ...f.ms !== undefined ? {
                duration: f.ms
            } : {}
        };
    }
    const meta = {
        app: "pxl",
        image,
        format: "RGBA8888",
        size: {
            w: sheet.w,
            h: sheet.h
        },
        scale: "1"
    };
    if (tags.length) meta.frameTags = tags.map((t)=>({
            ...t,
            direction: "forward"
        }));
    return JSON.stringify({
        frames: out,
        meta
    }, null, 1) + "\n";
}
