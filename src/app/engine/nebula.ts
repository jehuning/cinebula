// 성운 엔진 — 캔버스 공유 상태(Eng), 스프라이트, 렌더링, 히트 테스트
import { DB, DEFAULT_NEBULA_ZOOM, SEED_FADE_AT, LIFETIME_ANCHOR, PULSE_LIFETIME } from '../data/movies';
import type { Movie, RatedItem } from '../data/movies';
import { reduceMotion, gauss, clamp01, hex2, rgbToHsl, colorName, projectPoint, colorMixToWhite, cssRgb, corners, edges, movieDistance } from './utils';
import { tasteStats, statSummary } from './stats';

// =====================================================================
// ENGINE (shared mutable state for canvas)
// =====================================================================
interface Eng {
  particles: any[];
  stars: any[];
  density: Record<string, number>;
  seeds: { c: number[]; w: number }[];
  rated: RatedItem[];
  ratedIds: Set<number>;
  watchlist: Set<number>;
  yaw: number;
  pitch: number;
  dragging: boolean;
  dragMoved: boolean;
  lastDragAt: number;
  lx: number;
  ly: number;
  nebulaZoom: Record<string, number>;
  meetQueue: Movie[];
  meetIdx: number;
  archiveQueue: Movie[];
  archiveIdx: number;
  pulses: { c: number[]; start: number }[];
  spriteCache: Record<string, HTMLCanvasElement>;
  puffCache: Record<string, HTMLCanvasElement>;
  interactionCache: Record<string, any[]>;
  exploreMode: 'meet' | 'archive';
  logSelectedId: number | null;
  view: string;
}

function makeSprite(key: string, size: number, stops: [number, number][]) {
  const s = document.createElement('canvas');
  s.width = s.height = size;
  const g = s.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, a] of stops) grad.addColorStop(o, `rgba(${key},${a})`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return s;
}

function getSprite(e: Eng, key: string) {
  return e.spriteCache[key] || (e.spriteCache[key] = makeSprite(key, 128, [[0, 0.065], [0.5, 0.028], [1, 0]]));
}

function getPuff(e: Eng, key: string) {
  const puffCore = 0.40;
  return e.puffCache[key] || (e.puffCache[key] = makeSprite(key, 64, [[0, puffCore], [0.5, puffCore * 0.325], [1, 0]]));
}

function getEngTasteStats(e: Eng) {
  return tasteStats(e.rated, e.seeds);
}

function getEngSwatchColors(e: Eng) {
  const sf = Math.max(0, 1 - e.rated.length / SEED_FADE_AT);
  const items: { c: number[]; w: number }[] = [];
  e.rated.forEach(r => { if (r.w > 0) items.push({ c: DB[r.id].c, w: r.w }); });
  e.seeds.forEach(s => { if (sf > 0) items.push({ c: s.c, w: s.w * 0.35 * sf }); });
  if (!items.length) return [];
  const buckets: { c: number[]; w: number }[] = [];
  items.forEach(item => {
    let found: { c: number[]; w: number } | null = null;
    for (const b of buckets) if (movieDistance(b.c, item.c) < 3600) { found = b; break; }
    if (found) {
      const tw = found.w + item.w;
      found.c = [(found.c[0]*found.w+item.c[0]*item.w)/tw,(found.c[1]*found.w+item.c[1]*item.w)/tw,(found.c[2]*found.w+item.c[2]*item.w)/tw];
      found.w = tw;
    } else buckets.push({ c: item.c.slice(), w: item.w });
  });
  return buckets.sort((a, b) => b.w - a.w).slice(0, 7).map(b => b.c);
}

function swatchBackground(e: Eng) {
  const colors = getEngSwatchColors(e);
  if (!colors.length) return [
    'radial-gradient(circle at 28% 24%, rgba(255,255,255,0.28) 0 10%, transparent 26%)',
    'radial-gradient(circle at 68% 70%, rgba(165,185,255,0.12) 0 18%, transparent 44%)',
    'linear-gradient(0deg, rgba(6,8,14,0.38), rgba(6,8,14,0.38))'
  ].join(', ');
  const palette = colors.slice(0, 6);
  const positions = ['18% 24%','78% 20%','30% 78%','82% 76%','54% 48%','14% 88%'];
  const clouds = palette.map((c, i) => `radial-gradient(circle at ${positions[i]}, ${cssRgb(c, 0.46)} 0 14%, transparent 42%)`);
  const auroraStops = palette.map((c, i) => {
    const start = Math.round(i * 100 / palette.length);
    const end = Math.round((i + 1) * 100 / palette.length);
    return `${cssRgb(c, 0.22)} ${start}% ${end}%`;
  }).join(', ');
  return [
    'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.34) 0 8%, rgba(255,255,255,0.12) 13%, transparent 28%)',
    'linear-gradient(160deg, rgba(255,255,255,0.18), rgba(255,255,255,0.02) 34%, rgba(0,0,0,0.10) 72%, rgba(0,0,0,0.20))',
    `conic-gradient(from 205deg at 50% 50%, ${auroraStops})`,
    ...clouds,
    'linear-gradient(0deg, rgba(6,8,14,0.30), rgba(6,8,14,0.30))'
  ].join(', ');
}

function applySwatchEl(e: Eng, el: HTMLElement | null) {
  if (!el) return;
  el.style.background = swatchBackground(e);
  const st = getEngTasteStats(e);
  el.style.setProperty('--orb-core-rgb', st ? `${Math.round(st.mr)},${Math.round(st.mg)},${Math.round(st.mb)}` : '255,255,255');
}

function applyAccent(e: Eng) {
  const st = getEngTasteStats(e);
  if (!st) return;
  const hex = '#' + hex2(st.mr) + hex2(st.mg) + hex2(st.mb);
  const [h, sat] = rgbToHsl(st.mr, st.mg, st.mb);
  const neon = `hsl(${Math.round(h)},${Math.round(Math.max(sat, 0.9) * 100)}%,64%)`;
  document.documentElement.style.setProperty('--taste', hex);
  document.documentElement.style.setProperty('--neon', neon);
}

function getSeedOriginStats(e: Eng) {
  if (!e.seeds.length) return null;
  let tw = 0, mr = 0, mg = 0, mb = 0;
  for (const s of e.seeds) { tw += s.w; mr += s.c[0] * s.w; mg += s.c[1] * s.w; mb += s.c[2] * s.w; }
  if (!tw) return null;
  mr /= tw; mg /= tw; mb /= tw;
  let v = 0;
  for (const s of e.seeds) {
    const d = [(s.c[0]-mr)/255,(s.c[1]-mg)/255,(s.c[2]-mb)/255];
    v += s.w * (d[0]**2 + d[1]**2 + d[2]**2) / 3;
  }
  return { mr, mg, mb, sigma: Math.sqrt(v / tw), alpha: 0.18 };
}

function drawOriginMist(e: Eng, ctx: CanvasRenderingContext2D, proj: (x:number,y:number,z:number)=>{sx:number,sy:number,s:number}, st: any, t: number, opacity = 1, colorsOvr: number[][] | null = null) {
  if (!st || opacity <= 0) return;
  const clrs = colorsOvr || getEngSwatchColors(e);
  const base = clrs.length ? clrs : [[st.mr, st.mg, st.mb]];
  const cx = st.mr/255, cy2 = st.mg/255, cz = st.mb/255;
  const spread = 0.026 + Math.max(0.008, st.sigma * 0.08);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 20; i++) {
    const ang = i * 2.3999632297;
    const wob = reduceMotion ? 1 : (1 + 0.08 * Math.sin(t * 1.7 + i));
    const r = spread * (0.42 + (i % 5) * 0.16) * wob;
    const x = clamp01(cx + Math.cos(ang)*r + Math.sin(i*1.3)*spread*0.12);
    const y = clamp01(cy2 + Math.sin(ang)*r*0.82 + Math.cos(i*1.8)*spread*0.10);
    const z = clamp01(cz + Math.sin(ang*0.7)*r*0.7);
    const q = proj(x - 0.5, y - 0.5, z - 0.5);
    const col = base[i % base.length].map(v => Math.round(v)).join(',');
    const hr = q.s * 0.038 * (0.85 + (i % 4) * 0.18);
    ctx.globalAlpha = (0.08 + (i % 3) * 0.012) * opacity;
    ctx.drawImage(getSprite(e, col), q.sx - hr, q.sy - hr, hr*2, hr*2);
    const pr = Math.max(3.2, q.s * 0.014 * (0.9 + (i % 4) * 0.14));
    ctx.globalAlpha = (0.10 + (i % 4) * 0.018) * opacity;
    ctx.drawImage(getPuff(e, col), q.sx - pr, q.sy - pr, pr*2, pr*2);
  }
}

function buildModeMarkers(e: Eng) {
  const mode = e.view === 'explore' ? 'explore' : 'log';
  if (mode === 'explore') {
    const markers: any[] = [];
    const q = e.exploreMode === 'meet' ? e.meetQueue[e.meetIdx] : e.archiveQueue[e.archiveIdx];
    if (q) markers.push({ id: q.id, kind: 'candidate', label: q.t, active: true });
    [...e.watchlist].slice(-10).forEach(id => { if (!markers.some(m => m.id === id)) markers.push({ id, kind: 'watch', active: false }); });
    return markers;
  }
  const map = new Map<number, any>();
  e.rated.forEach(r => map.set(r.id, { id: r.id, kind: 'rated', active: e.logSelectedId === r.id }));
  [...e.watchlist].forEach(id => {
    if (!map.has(id)) map.set(id, { id, kind: 'watch', active: e.logSelectedId === id });
    else map.get(id).active = map.get(id).active || e.logSelectedId === id;
  });
  return [...map.values()];
}

function drawInteractionOverlays(e: Eng, ctx: CanvasRenderingContext2D, W: number, H: number, t: number, camYaw: number, camPitch: number, mode: string, zoom: number) {
  const clickable = mode === 'explore' || mode === 'log';
  ctx.save();
  if (clickable) {
    e.interactionCache[mode] = [];
    const markers = buildModeMarkers(e);
    markers.forEach(marker => {
      const m = DB[marker.id];
      const q = projectPoint(m.c[0]/255-0.5, m.c[1]/255-0.5, m.c[2]/255-0.5, W, H, camYaw, camPitch, zoom);
      const base = marker.kind === 'candidate' ? 6.5 : marker.kind === 'watch' ? 5 : 4.5;
      const rad = marker.active ? base + 2.5 : base;
      e.interactionCache[mode].push({ id: marker.id, x: q.sx, y: q.sy, r: Math.max(12, rad + 10) });
      const rgb = m.c.join(',');
      const light = colorMixToWhite(m.c, 0.5).join(',');
      if (marker.kind === 'watch') {
        ctx.globalAlpha = 0.85; ctx.strokeStyle = `rgba(${light},0.9)`; ctx.lineWidth = marker.active ? 2.4 : 1.8;
        ctx.beginPath(); ctx.arc(q.sx, q.sy, rad+1.5, 0, 6.2832); ctx.stroke();
        ctx.fillStyle = `rgba(${rgb},0.16)`;
        ctx.beginPath(); ctx.arc(q.sx, q.sy, rad-1.2, 0, 6.2832); ctx.fill();
      } else {
        ctx.globalAlpha = marker.kind === 'candidate' ? 1 : 0.92;
        ctx.fillStyle = `rgba(${light},0.98)`;
        ctx.beginPath(); ctx.arc(q.sx, q.sy, rad+1.2, 0, 6.2832); ctx.fill();
        ctx.fillStyle = `rgba(${rgb},0.95)`;
        ctx.beginPath(); ctx.arc(q.sx, q.sy, Math.max(2.4, rad-1.8), 0, 6.2832); ctx.fill();
      }
      if (marker.kind === 'candidate') {
        const pulse = reduceMotion ? 0.65 : (0.4 + 0.6*((Math.sin(t*2.6)+1)/2));
        ctx.globalAlpha = 0.42*pulse; ctx.strokeStyle = `rgba(${light},0.95)`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(q.sx, q.sy, 11+pulse*8, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = 1; ctx.font = '12px sans-serif';
        const lbl = marker.label || DB[marker.id].t;
        const tw = ctx.measureText(lbl).width;
        const bx = Math.min(W-tw-26, Math.max(16, q.sx+14));
        const by = Math.max(24, q.sy-18);
        ctx.fillStyle = 'rgba(8,11,18,0.82)';
        if ((ctx as any).roundRect) { ctx.beginPath(); (ctx as any).roundRect(bx-8, by-12, tw+16, 24, 10); ctx.fill(); }
        else ctx.fillRect(bx-8, by-12, tw+16, 24);
        ctx.fillStyle = `rgba(${light},0.98)`; ctx.fillText(lbl, bx, by+4);
      }
      if (mode === 'log' && marker.active) {
        ctx.globalAlpha = 0.65; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(q.sx, q.sy, rad+8, 0, 6.2832); ctx.stroke();
      }
    });
  }
  if (mode !== 'share') {
    e.pulses.forEach(p => {
      const age = t - p.start;
      if (age < 0 || age > PULSE_LIFETIME) return;
      const q = projectPoint(p.c[0]/255-0.5, p.c[1]/255-0.5, p.c[2]/255-0.5, W, H, camYaw, camPitch, zoom);
      const fade = 1-age/PULSE_LIFETIME;
      const radius = 10+age*30;
      ctx.globalAlpha = 0.45*fade; ctx.strokeStyle = `rgba(${colorMixToWhite(p.c,0.5).join(',')},1)`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(q.sx, q.sy, radius, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 0.18*fade; ctx.fillStyle = `rgba(${p.c.join(',')},1)`;
      ctx.beginPath(); ctx.arc(q.sx, q.sy, radius*0.45, 0, 6.2832); ctx.fill();
    });
  }
  ctx.restore();
}

function drawNebula(e: Eng, ctx: CanvasRenderingContext2D, W: number, H: number, t: number, camYaw: number, camPitch: number, mode = 'home') {
  ctx.clearRect(0, 0, W, H);
  const zoom = e.nebulaZoom[mode] || 1;
  const proj = (x: number, y: number, z: number) => projectPoint(x, y, z, W, H, camYaw, camPitch, zoom);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 1;
  const pc = corners.map(p => proj(p[0], p[1], p[2]));
  edges.forEach(edge => { ctx.beginPath(); ctx.moveTo(pc[edge[0]].sx, pc[edge[0]].sy); ctx.lineTo(pc[edge[1]].sx, pc[edge[1]].sy); ctx.stroke(); });

  const st = getEngTasteStats(e);
  const globalA = st ? st.alpha : 0;
  const sf = Math.max(0, 1 - e.rated.length / SEED_FADE_AT);
  const seedSt = getSeedOriginStats(e);
  const seedMistOpacity = seedSt ? (e.rated.length === 0 ? 1 : Math.max(0, sf) * 0.28) : 0;
  const vis: any[] = [];
  for (const p of e.particles) {
    if (p.seed) continue;
    const br = reduceMotion ? 1 : 1 + 0.2 * Math.sin(t*p.f + p.ph);
    const x = clamp01(p.bx + p.ox*br), y = clamp01(p.by + p.oy*br), z = clamp01(p.bz + p.oz*br);
    const q: any = proj(x-0.5, y-0.5, z-0.5);
    q.col = `${Math.round(x*255)},${Math.round(y*255)},${Math.round(z*255)}`; q.key = p.key; q.wf = 0.75 + p.w*0.28;
    const flick = reduceMotion ? 1 : 0.72 + 0.28 * Math.sin(t*p.f2 + p.ph2);
    q.a = Math.max(0.04, (0.12 + 0.88*globalA) * flick * Math.min(1, p.w/2 + 0.35));
    vis.push(q);
  }
  ctx.globalCompositeOperation = 'lighter';
  const haloScale = 0.062;
  for (const q of vis) {
    const hr = q.s * haloScale * q.wf;
    ctx.globalAlpha = Math.min(1, q.a * 0.8);
    ctx.drawImage(getSprite(e, q.key), q.sx-hr, q.sy-hr, hr*2, hr*2);
  }
  for (const q of vis) {
    const pr = Math.max(3, q.s * 0.018 * q.wf);
    ctx.globalAlpha = Math.min(1, q.a * 0.95);
    ctx.drawImage(getPuff(e, q.key), q.sx-pr, q.sy-pr, pr*2, pr*2);
  }
  if (seedMistOpacity > 0) {
    const seedColors = e.seeds.slice().sort((a,b) => b.w-a.w).slice(0,6).map(s => s.c);
    drawOriginMist(e, ctx, proj, seedSt, t, seedMistOpacity, seedColors);
  }
  for (const s of e.stars) {
    const q = proj(s.x-0.5, s.y-0.5, s.z-0.5);
    const raw = Math.sin(t*s.f + s.ph);
    const tw = reduceMotion ? 0.7 : Math.pow(Math.max(0, raw), 3);
    const a = (0.3 + 0.7*globalA) * (0.35 + 0.65*tw);
    ctx.globalAlpha = 1; ctx.fillStyle = `rgba(${s.col},${Math.min(1, a).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(q.sx, q.sy, 1.5+1.6*tw, 0, 6.2832); ctx.fill();
    if (tw > 0.25) {
      const len = 5+11*tw;
      ctx.strokeStyle = `rgba(${s.col},${(0.55*tw).toFixed(2)})`; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(q.sx-len, q.sy); ctx.lineTo(q.sx+len, q.sy);
      ctx.moveTo(q.sx, q.sy-len); ctx.lineTo(q.sx, q.sy+len);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (st) {
    const q = proj(st.mr/255-0.5, st.mg/255-0.5, st.mb/255-0.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(q.sx, q.sy, 7, 0, 6.2832); ctx.stroke();
  }
  drawInteractionOverlays(e, ctx, W, H, t, camYaw, camPitch, mode, zoom);
}

function findCanvasHit(e: Eng, mode: string, ev: React.MouseEvent<HTMLCanvasElement>) {
  const rect = (ev.currentTarget as HTMLCanvasElement).getBoundingClientRect();
  const cv = ev.currentTarget as HTMLCanvasElement;
  const x = (ev.clientX - rect.left) * (cv.width / rect.width);
  const y = (ev.clientY - rect.top) * (cv.height / rect.height);
  let hit: any = null, best = Infinity;
  (e.interactionCache[mode] || []).forEach(item => {
    const d = Math.hypot(item.x - x, item.y - y);
    if (d <= item.r && d < best) { best = d; hit = item; }
  });
  return hit;
}

// =====================================================================
// COMPONENT
// =====================================================================
type View = 'onboard' | 'home' | 'explore' | 'log';
type ObStage = 'intro' | 'round' | 'reveal';

/** React ref 초기값용 엔진 팩토리 */
function createEngine(): Eng {
  return {
    particles: [], stars: [], density: {}, seeds: [],
    rated: [], ratedIds: new Set(), watchlist: new Set(),
    yaw: 0.7, pitch: -0.42, dragging: false, dragMoved: false, lastDragAt: 0, lx: 0, ly: 0,
    nebulaZoom: { ...DEFAULT_NEBULA_ZOOM },
    meetQueue: [], meetIdx: 0, archiveQueue: [], archiveIdx: 0,
    pulses: [], spriteCache: {}, puffCache: {},
    interactionCache: { explore: [], log: [] },
    exploreMode: 'meet', logSelectedId: null, view: 'onboard',
  };
}

export { createEngine, makeSprite, getSprite, getPuff, getEngTasteStats, getEngSwatchColors,
  swatchBackground, applySwatchEl, applyAccent, getSeedOriginStats, drawOriginMist,
  buildModeMarkers, drawInteractionOverlays, drawNebula, findCanvasHit };
export type { Eng };
