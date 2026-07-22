// 순수 유틸 — 난수, 색 변환, 투영, 거리
const reduceMotion = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function gauss() {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v);
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const hex2 = (v: number) => Math.round(v).toString(16).padStart(2, '0').toUpperCase();
const rgbStr = (c: number[]) => `rgb(${c.join(',')})`;

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h: number;
  if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function colorName(r: number, g: number, b: number) {
  const [h, s, l] = rgbToHsl(r, g, b);
  if (s < 0.12) return l < 0.3 ? '먹빛 회색' : l > 0.72 ? '안개빛 흰색' : '잿빛 무채색';
  const hues: [number, string][] = [[15,'진홍'],[40,'주황'],[65,'호박'],[95,'연두'],[150,'초록'],[195,'청록'],[250,'파랑'],[290,'보라'],[330,'자주'],[361,'분홍']];
  let hue = '색';
  for (const [deg, name] of hues) if (h < deg) { hue = name; break; }
  const mod = l < 0.28 ? '한밤의 ' : l < 0.45 ? '깊은 ' : l < 0.62 ? '' : l < 0.78 ? '맑은 ' : '새벽의 ';
  return mod + hue;
}

function projectPoint(x: number, y: number, z: number, W: number, H: number, cy: number, cp: number, zoom = 1) {
  const cosy = Math.cos(cy), siny = Math.sin(cy), cosp = Math.cos(cp), sinp = Math.sin(cp);
  const rx = x * cosy + z * siny, rzr = -x * siny + z * cosy;
  const ry = y * cosp - rzr * sinp, rz = y * sinp + rzr * cosp;
  const s = (W * 0.88 * zoom) / (rz + 2.8);
  return { sx: W / 2 + rx * s, sy: H / 2 - ry * s, z: rz, s };
}

function colorMixToWhite(c: number[], amount: number) {
  return c.map(v => Math.round(v + (255 - v) * amount));
}
function cssRgb(c: number[], alpha = 1) {
  return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;
}
function movieDistance(a: number[], b: number[]) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}

const corners: [number, number, number][] = [];
for (let i = 0; i < 8; i++) corners.push([(i & 1) - 0.5, ((i >> 1) & 1) - 0.5, ((i >> 2) & 1) - 0.5]);
const edges = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];

export { reduceMotion, gauss, clamp01, hex2, rgbStr, rgbToHsl, colorName, projectPoint,
  colorMixToWhite, cssRgb, movieDistance, corners, edges };
