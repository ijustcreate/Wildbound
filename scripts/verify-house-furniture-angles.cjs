const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = process.env.WILDBOUND_VERIFY_APP || root;
const output = path.join(root, 'test-output', 'house-furniture-angles');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-house-angles-')));

async function verifyAngles() {
  const { defaultHouse } = await import('./src/house-design.mjs');
  const { rotateHouseFurniture, houseFurnitureTurn } = await import('./src/furniture-art.mjs');
  const { houseFurnitureKinds } = await import('./src/house-furniture-model.mjs');
  const { drawFurniture } = await import('./src/house-render.mjs');
  const { HouseBuilder } = await import('./src/house-builder.mjs');
  const { furnishSurface } = await import('./src/house-surfaces.mjs');
  const house = defaultHouse();
  const host = document.createElement('div');
  document.body.append(host);
  const builder = new HouseBuilder({ layout: house, onDraft() {} });
  builder.mount(host);
  const table = builder.house.furniture.find(item => item.kind === 'table');
  const before = { w: table.w, h: table.h, props: furnishSurface(table) };
  builder.selected = { key: 'furniture', item: table };
  builder.inspect();
  const rotate = [...builder.inspector.querySelectorAll('button')].find(button => button.textContent === 'Rotate 90°');
  rotate.click();
  if (table.w !== before.h || table.h !== before.w || houseFurnitureTurn(table) !== 1 ||
      table.surfaceItems.some((item, index) => Math.abs(item.u - (1 - before.props[index].v)) > 1e-8 ||
        item.v !== before.props[index].u)) throw Error('House Builder rotation did not turn the fixture, footprint and tabletop props together');
  host.remove();
  const cell = { width: 174, height: 190 };
  const atlas = document.createElement('canvas');
  atlas.width = cell.width * 4;
  atlas.height = cell.height * houseFurnitureKinds.size;
  const c = atlas.getContext('2d', { willReadFrequently: true });
  const report = [];
  for (const kind of houseFurnitureKinds) {
    const row = report.length;
    const start = house.furniture.find(item => item.kind === kind) || { kind, w: 28, h: 24 };
    const item = { ...start };
    const turns = [];
    for (let column = 0; column < 4; column++) {
      const left = column * cell.width, top = row * cell.height;
      c.save();
      c.translate(left, top);
      item.x = (cell.width - item.w) / 2;
      item.y = cell.height - 12 - item.h;
      drawFurniture(c, item, { house });
      c.restore();
      const rgba = c.getImageData(left, top, cell.width, cell.height).data;
      let pixels = 0, hash = 2166136261;
      for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i + 3]) pixels++;
        hash = Math.imul(hash ^ (rgba[i] << 24 | rgba[i + 1] << 16 | rgba[i + 2] << 8 | rgba[i + 3]), 16777619);
      }
      if (pixels < 12) throw Error(kind + ' was blank at heading ' + houseFurnitureTurn(item));
      turns.push({ heading: houseFurnitureTurn(item), pixels, hash: hash >>> 0 });
      c.save();
      c.globalCompositeOperation = 'destination-over';
      c.fillStyle = '#4e6353';
      c.fillRect(left, top, cell.width - 1, cell.height - 1);
      c.restore();
      c.font = '12px monospace';
      c.fillStyle = '#eeddb7';
      c.fillText(kind + ' ' + houseFurnitureTurn(item) * 90 + '°', left + 7, top + 13);
      rotateHouseFurniture(item);
      [item.w, item.h] = [item.h, item.w];
    }
    if (new Set(turns.map(turn => turn.heading)).size !== 4 || item.w !== start.w || item.h !== start.h) {
      throw Error(kind + ' did not complete a full quarter-turn cycle');
    }
    if (['chair', 'bed', 'desk', 'plant', 'mailbox', 'chest'].includes(kind) &&
        new Set(turns.map(turn => turn.hash)).size < 3) throw Error(kind + ' has no distinct angular art');
    report.push({ kind, turns });
  }
  return { report, png: atlas.toDataURL('image/png') };
}

app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  window.webContents.setAudioMuted(true);
  try {
    await window.loadFile(path.join(source, 'index.html'));
    await window.webContents.executeJavaScript('window.wildboundBoot.ready');
    const { report, png } = await window.webContents.executeJavaScript(`(${verifyAngles})()`);
    fs.mkdirSync(output, { recursive: true });
    fs.writeFileSync(path.join(output, 'four-angles.png'), Buffer.from(png.split(',')[1], 'base64'));
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify({ failed: 0, builderRotation: true, report }, null, 2));
    console.log(`Rendered ${report.length} house fixtures in four directions each.`);
    app.exit(0);
  } catch (error) {
    console.error(error.stack);
    app.exit(1);
  }
});
