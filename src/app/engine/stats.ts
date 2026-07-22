// 취향 통계 — 구름 중심/폭, 선명도 곡선, 인사이트 문구
import { DB, SEED_FADE_AT, LIFETIME_ANCHOR } from '../data/movies';
import type { RatedItem } from '../data/movies';
import { hex2, colorName } from './utils';

function tasteStats(rated: RatedItem[], seeds: { c: number[]; w: number }[]) {
  const sf = Math.max(0, 1 - rated.length / SEED_FADE_AT);
  let tw = 0, mr = 0, mg = 0, mb = 0;
  const pool: { c: number[]; w: number }[] = [];
  for (const r of rated) if (r.w > 0) pool.push({ c: DB[r.id].c, w: r.w });
  for (const s of seeds) if (sf > 0) pool.push({ c: s.c, w: s.w * 0.5 * sf });
  if (!pool.length) return null;
  for (const p of pool) { tw += p.w; mr += p.c[0] * p.w; mg += p.c[1] * p.w; mb += p.c[2] * p.w; }
  mr /= tw; mg /= tw; mb /= tw;
  let v = 0;
  for (const p of pool) {
    const d = [(p.c[0] - mr) / 255, (p.c[1] - mg) / 255, (p.c[2] - mb) / 255];
    v += p.w * (d[0] ** 2 + d[1] ** 2 + d[2] ** 2) / 3;
  }
  const sigma = Math.sqrt(v / tw);
  const effN = rated.length + seeds.length * 0.5 * sf;
  const alpha = Math.min(1, Math.log(1 + effN) / Math.log(1 + LIFETIME_ANCHOR));
  return { mr, mg, mb, sigma, alpha };
}

function statSummary(st: NonNullable<ReturnType<typeof tasteStats>>) {
  return {
    hex: '#' + hex2(st.mr) + hex2(st.mg) + hex2(st.mb),
    name: colorName(st.mr, st.mg, st.mb),
    alphaPct: Math.round(st.alpha * 100) + '%',
    sigmaPct: (st.sigma * 100).toFixed(1) + '%',
  };
}

function tasteInsightText(sigma: number) {
  return sigma < 0.11
    ? '취향의 중심이 매우 또렷합니다. 좁고 깊게 사랑하는 타입.'
    : sigma < 0.19
    ? '뚜렷한 중심이 있지만, 곁가지를 즐길 줄 아는 취향입니다.'
    : '넓은 스펙트럼의 취향입니다. 당신의 구름 안에는 여러 은하가 있어요.';
}

export { tasteStats, statSummary, tasteInsightText };
