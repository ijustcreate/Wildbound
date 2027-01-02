const rasters = new WeakMap();
const deep = [[21, 17, 48], [25, 21, 57], [30, 26, 68], [34, 30, 76]];
const shelf = [[42, 37, 88], [53, 46, 105], [64, 55, 121], [76, 65, 139]];
const land = [[47, 31, 72], [58, 40, 87], [72, 51, 105], [88, 62, 127], [101, 73, 143]];
const coast = [[108, 72, 147], [130, 88, 171], [158, 108, 194], [185, 132, 220], [208, 157, 239]];
const frost = [[129, 118, 165], [151, 137, 189], [173, 158, 214], [192, 179, 234]];
const waterMote = [81, 67, 137];

function shade(ramp, index) {
  return ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(index)))];
}

function terrainPalette(r, g, b) {
  // Remap native maritime, sand, ice and vegetation swatches independently.
  if (g - r >= 20 && b - r >= 30) return r < 62 ? deep : shelf;
  if (r - g >= 7 && g - b >= 13) return coast;
  if (g >= 145 && b >= 125 && Math.abs(r - b) < 42) return frost;
  return land;
}

export function twilightMinimapTerrain(source) {
  let image = rasters.get(source);
  if (image) return image;
  image = document.createElement('canvas');
  image.width = source.width;
  image.height = source.height;
  const pen = image.getContext('2d', {willReadFrequently: true});
  pen.drawImage(source, 0, 0);
  const bitmap = pen.getImageData(0, 0, image.width, image.height);
  const data = bitmap.data;
  for (let pixel = 0; pixel < data.length; pixel += 4) {
    if (!data[pixel + 3]) continue;
    const r = data[pixel], g = data[pixel + 1], b = data[pixel + 2];
    const ramp = terrainPalette(r, g, b);
    const tone = ramp === deep ? (g - 78) / 9 : ramp === shelf ? (g - 114) / 13 :
      ramp === coast ? (r - 152) / 18 : ramp === frost ? (g - 143) / 22 : (g - 46) / 16;
    const hash = Math.imul(pixel >>> 2, 1597334677);
    const color = ramp === deep && ((hash ^ (hash >>> 13)) >>> 0) % 181 === 0 ? waterMote : shade(ramp, tone);
    data[pixel] = color[0];
    data[pixel + 1] = color[1];
    data[pixel + 2] = color[2];
  }
  pen.putImageData(bitmap, 0, 0);
  rasters.set(source, image);
  return image;
}
