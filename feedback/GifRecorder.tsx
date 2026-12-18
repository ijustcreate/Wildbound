import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GIFEncoder, quantize, applyPalette } from "gifenc";

const full = { x: 0, y: 0, w: 1, h: 1 };
const limit = 10000;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function gameFrame() {
  const image = new Image();
  image.src = await window.wildbound.capture();
  await image.decode();
  return image;
}

export function GifRecorder({ close, attach }: { close: () => void; attach: (file: File) => void }) {
  const [phase, setPhase] = useState<"loading" | "select" | "recording" | "review" | "error">("loading");
  const [region, setRegion] = useState(full);
  const [elapsed, setElapsed] = useState(0);
  const [preview, setPreview] = useState("");
  const file = useRef<File | null>(null);
  const source = useRef<HTMLVideoElement | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef<{x:number; y:number} | null>(null);
  const stopping = useRef(false);
  const alive = useRef(true);
  const release = () => {
    const stream = source.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach(track => track.stop());
    source.current = null;
  };

  useEffect(() => {
    alive.current = true;
    async function prepare() {
      if (!window.wildbound) {
        const stream = await navigator.mediaDevices.getDisplayMedia({video:true, audio:false});
        if (!alive.current) { stream.getTracks().forEach(t => t.stop()); return; }
        const video = document.createElement("video");
        source.current = video;
        video.muted = true;
        video.srcObject = stream;
        await video.play();
      }
      const image = source.current ?? await gameFrame();
      const target = canvas.current;
      if (!target) return;
      target.width = image instanceof HTMLVideoElement ? image.videoWidth : image.naturalWidth;
      target.height = image instanceof HTMLVideoElement ? image.videoHeight : image.naturalHeight;
      target.getContext("2d")!.drawImage(image, 0, 0);
      setPhase("select");
    }
    prepare().catch(() => { release(); setPhase("error"); });
    return () => { alive.current = false; release(); };
  }, []);

  async function record() {
    stopping.current = false;
    setElapsed(0);
    setPhase("recording");
    try {
      await window.wildbound?.recording?.(true);
      const output = document.createElement("canvas");
      const width = canvas.current!.width * region.w, height = canvas.current!.height * region.h;
      const scale = Math.min(1, 640 / width, 480 / height);
      output.width = Math.max(1, Math.round(width * scale));
      output.height = Math.max(1, Math.round(height * scale));
      const ctx = output.getContext("2d", {willReadFrequently:true})!;
      const gif = GIFEncoder();
      const began = performance.now();
      let frames = 0;
      let previous = began;
      let pending: { pixels: Uint8Array; palette: number[][] } | undefined;
      // Write one frame behind capture so playback follows actual capture timing.
      function flush(now: number) {
        if (pending) gif.writeFrame(pending.pixels, output.width, output.height,
          { palette: pending.palette, delay: Math.max(40, now - previous), repeat: 0 });
        previous = now;
      }
      while (alive.current && !stopping.current && performance.now() - began < limit) {
        const tick = performance.now();
        const image = source.current ?? await gameFrame();
        if (!alive.current) return;
        if (image instanceof HTMLVideoElement && image.ended) break;
        const w = image instanceof HTMLVideoElement ? image.videoWidth : image.naturalWidth;
        const h = image instanceof HTMLVideoElement ? image.videoHeight : image.naturalHeight;
        ctx.drawImage(image, w*region.x, h*region.y, w*region.w, h*region.h, 0, 0, output.width, output.height);
        flush(tick);
        const rgba = ctx.getImageData(0, 0, output.width, output.height).data;
        const palette = quantize(rgba, 256, {format:"rgb444"});
        pending = {pixels:applyPalette(rgba, palette, "rgb444"), palette};
        setElapsed(tick - began);
        frames++;
        if (gif.bytesView().length > 12 * 1024 * 1024) break;
        await wait(Math.max(1, 125 - (performance.now() - tick)));
      }
      if (!alive.current) return;
      if (frames < 2) throw Error("Too few frames");
      flush(performance.now());
      gif.finish();
      file.current = new File([gif.bytes()], "capture-" + Date.now() + ".gif", {type:"image/gif"});
      const reader = new FileReader();
      reader.onload = () => { setPreview(String(reader.result)); setPhase("review"); };
      reader.onerror = () => setPhase("error");
      reader.readAsDataURL(file.current);
    } catch {
      setPhase("error");
    } finally {
      release();
      await window.wildbound?.recording?.(false);
    }
  }

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const r = event.currentTarget.getBoundingClientRect();
    const clamp = (n:number) => Math.min(1, Math.max(0,n));
    return { x:clamp((event.clientX-r.left)/r.width), y:clamp((event.clientY-r.top)/r.height) };
  }
  const recording = phase === "recording";
  return createPortal(<div className="gif-overlay" role="dialog" aria-label="Record GIF" aria-modal="true">
    <section className="gif-panel">
      {!recording && <strong>{phase === "review" ? "Review GIF" : "Record GIF"}</strong>}
      {phase === "loading" && <span>Getting the capture ready…</span>}
      {phase === "error" && <span>Recording unavailable or interrupted. Close and try Add GIF again.</span>}
      {phase === "select" && <span>Drag to select an area or record the whole image. Up to 10 seconds or about 12 MB, without audio.</span>}
      <div className="gif-region" hidden={phase !== "select"}>
        <canvas ref={canvas} onPointerDown={e => {
          start.current = point(e);
          e.currentTarget.setPointerCapture(e.pointerId);
        }} onPointerMove={e => {
          const a = start.current;
          if (!a) return;
          const b = point(e);
          setRegion({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)});
        }} onLostPointerCapture={() => { start.current = null; }} />
        <div style={{left:region.x*100+"%",top:region.y*100+"%",width:region.w*100+"%",height:region.h*100+"%"}} />
      </div>
      {phase === "review" && <img src={preview} alt="Recorded GIF preview" />}
      <footer>
        {recording && <b>● REC {(elapsed/1000).toFixed(1)} / 10 s</b>}
        <button className="command-button secondary" onClick={close}>Cancel</button>
        {phase === "select" && <>
          <button className="command-button secondary" onClick={() => setRegion(full)}>Full image</button>
          <button className="command-button primary" disabled={region.w < .01 || region.h < .01} onClick={record}>Record</button>
        </>}
        {recording && <button className="command-button primary" disabled={!elapsed} onClick={() => { stopping.current = true; }}>Stop</button>}
        {phase === "review" && <button className="command-button primary" onClick={() => attach(file.current!)}>Attach GIF</button>}
      </footer>
    </section>
  </div>, document.body);
}
