const fs = require("node:fs"),
  path = require("node:path"),
  { crc32 } = require("node:zlib"),
  assert = require("node:assert/strict");
const base = path.join(__dirname, "../dist/Atlas");
function checkImage(file, w, h) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString("hex", 0, 8), "89504e470d0a1a0a", file);
  assert.equal(b.readUInt32BE(16), w, file);
  assert.equal(b.readUInt32BE(20), h, file);
  let density = false;
  for (let i = 8; i < b.length;) {
    const size = b.readUInt32BE(i),
      type = b.toString("ascii", i + 4, i + 8);
    assert.equal(
      crc32(b.subarray(i + 4, i + 8 + size)),
      b.readUInt32BE(i + 8 + size),
      file + " " + type,
    );
    if (type === "pHYs")
      density =
        b.readUInt32BE(i + 8) === 5906 &&
        b.readUInt32BE(i + 12) === 5906 &&
        b[i + 16] === 1;
    i += size + 12;
    if (type === "IEND") {
      assert.equal(i, b.length);
      assert(density, file);
      return;
    }
  }
  throw Error("Incomplete PNG " + file);
}
const maps = require("./atlas-maps.json");
for (let m of maps) {
  if (process.argv.length > 2 && !process.argv.includes(m.id)) continue;
  checkImage(path.join(base, m.id + ".png"), m.w, m.h);
  for (let suffix of [
    "",
    ...(["court", "caverns", "shadow", "wild"].includes(m.id)
      ? ["-terrain"]
      : []),
  ]) {
    const dir = path.join(base, "raw", m.id + suffix);
    for (let y = 0; y < m.h; y += 2048)
      for (let x = 0; x < m.w; x += 2048)
        for (let p of ["", "m"])
          assert(
            fs.statSync(path.join(dir, p + x + "-" + y + ".png")).size > 0,
          );
    assert(fs.statSync(path.join(dir, "overview.png")).size > 0);
  }
  console.log(m.id, m.w, m.h, "OK");
}
