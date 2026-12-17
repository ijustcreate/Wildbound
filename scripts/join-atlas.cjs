const fs = require("fs"),
  path = require("path"),
  z = require("zlib"),
  { PNG } = require("pngjs"),
  { once } = require("events");
const folder = process.argv.find(a=>/^Atlas-review-[a-zA-Z0-9_-]+$/.test(a)) || "Atlas";
const root = path.join(__dirname, "../dist",folder);
function num(n) {
  let b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data = Buffer.alloc(0)) {
  const payload = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([num(data.length), payload, num(z.crc32(payload))]);
}
function shrink(src) {
  const p = new PNG({
    width: Math.ceil(src.width / 4),
    height: Math.ceil(src.height / 4),
  });
  for (let y = 0; y < p.height; y++)
    for (let x = 0; x < p.width; x++) {
      let r = 0,
        g = 0,
        b = 0,
        n = 0;
      for (let j = y * 4; j < Math.min(src.height, y * 4 + 4); j++)
        for (let i = x * 4; i < Math.min(src.width, x * 4 + 4); i++) {
          const k = 4 * (j * src.width + i);
          r += src.data[k];
          g += src.data[k + 1];
          b += src.data[k + 2];
          n++;
        }
      const k = 4 * (y * p.width + x);
      p.data[k] = r / n;
      p.data[k + 1] = g / n;
      p.data[k + 2] = b / n;
      p.data[k + 3] = 255;
    }
  return p;
}
async function join(m) {
  const files = path.join(root, "raw", m.id);
  const file = (x, y) => path.join(files, x + "-" + y + ".png");
  if (
    !process.argv.includes("--wait") &&
    !fs.existsSync(
      file(
        2048 * Math.floor((m.w - 1) / 2048),
        2048 * Math.floor((m.h - 1) / 2048),
      ),
    )
  )
    return;
  const out = path.join(root, m.id + ".png");
  if (fs.existsSync(out)) return;
  console.log("Joining", m.id);
  const small = new PNG({
    width: Math.ceil(m.w / 16),
    height: Math.ceil(m.h / 16),
  });
  const fd = fs.openSync(out + ".part", "w"),
    write = (b) => fs.writeSync(fd, b);
  write(Buffer.from("89504e470d0a1a0a", "hex"));
  write(
    chunk(
      "IHDR",
      Buffer.concat([num(m.w), num(m.h), Buffer.from([8, 2, 0, 0, 0])]),
    ),
  );
  write(chunk("pHYs", Buffer.concat([num(5906), num(5906), Buffer.from([1])])));
  const s = z.createDeflate({ level: 4 });
  s.on("data", (b) => write(chunk("IDAT", b)));
  for (let y = 0; y < m.h; y += 2048) {
    const last = file(2048 * Math.floor((m.w - 1) / 2048), y);
    while (!fs.existsSync(last)) await new Promise((r) => setTimeout(r, 3000));
    console.log(m.id, y);
    const row = [];
    for (let x = 0; x < m.w; x += 2048) {
      const tile = PNG.sync.read(fs.readFileSync(file(x, y)));
      row.push(tile);
      const mid = shrink(tile),
        thumb = shrink(mid);
      fs.writeFileSync(
        path.join(files, "m" + x + "-" + y + ".png"),
        PNG.sync.write(mid, { deflateLevel: 3 }),
      );
      PNG.bitblt(thumb, small, 0, 0, thumb.width, thumb.height, x / 16, y / 16);
    }
    for (let j = 0; j < row[0].height; j++) {
      let line = Buffer.allocUnsafe(1 + m.w * 3),
        k = 1;
      line[0] = 1;
      let r = 0,
        g = 0,
        b = 0;
      for (let t of row)
        for (let i = j * t.width * 4, end = i + t.width * 4; i < end; i += 4) {
          line[k++] = t.data[i] - r;
          line[k++] = t.data[i + 1] - g;
          line[k++] = t.data[i + 2] - b;
          r = t.data[i];
          g = t.data[i + 1];
          b = t.data[i + 2];
        }
      if (!s.write(line)) await once(s, "drain");
    }
  }
  s.end();
  await once(s, "end");
  write(chunk("IEND"));
  fs.closeSync(fd);
  fs.writeFileSync(path.join(files, "overview.png"), PNG.sync.write(small));
  fs.renameSync(out + ".part", out);
}
(async () => {
  for (const m of require("./atlas-maps.json"))
    if (!process.argv[2] || process.argv.includes(m.id)) await join(m);
})();
