// Legacy Studio templates are still editable. Only an untouched stock view
// can defer to the larger directional shield painter.
export function coffinTemplate(d) {
  const pixels = Array(256).fill(null), profile = d === 2 || d === 6, rear = d >= 3 && d <= 5;
  const widths = [4, 4, 6, 8, 10, 12, 12, 12, 10, 10, 10, 8, 8, 8, 6];
  for (let y = 0; y < 15; y++) {
    const width = profile ? 3 : d % 2 ? Math.max(4, widths[y] - 2) : widths[y], start = profile ? 7 : 8 - width / 2;
    for (let x = start; x < start + width; x++) {
      const edge = x === start || x === start + width - 1 || y === 0 || y === 14;
      pixels[y * 16 + x] = edge ? '#352c27' : profile ? '#8e9895' : rear ? '#624735' : x % 3 === 0 ? '#654731' : '#896143';
      if (!edge && !profile && (y === 5 || y === 11)) pixels[y * 16 + x] = rear ? '#392c26' : '#667278';
      if (!edge && !rear && !profile && x === start + 1) pixels[y * 16 + x] = '#bc9262';
    }
  }
  return pixels;
}
const originals=Array.from({length:8},(_,d)=>coffinTemplate(d));
export function stockCoffin(id,view,d){
  return id==='coffin_lid_shield' && view?.pixels?.length===256 &&
    !view.x && !view.y && !view.rotation && (view.scale??1)===1 &&
    originals[d].every((pixel,i)=>view.pixels[i]===pixel);
}
