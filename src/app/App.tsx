// CINEBULA — 앱 셸: 상태·게임 로직·뷰 조립
import { useState, useRef, useEffect } from 'react';
import {
  DB, ROUNDS, WEIGHTS, STAR_THRESHOLDS, CELL, KERNEL_S2, PULSE_LIFETIME, DEFAULT_NEBULA_ZOOM,
} from './data/movies';
import type { Movie, RatedItem, View, ObStage } from './data/movies';
import { reduceMotion, gauss, clamp01, rgbStr, movieDistance } from './engine/utils';
import { tasteStats, statSummary } from './engine/stats';
import {
  createEngine, drawNebula, applySwatchEl, applyAccent, getEngTasteStats,
} from './engine/nebula';
import type { Eng } from './engine/nebula';
import Header from './components/Header';
import Footer from './components/Footer';
import OnboardingView from './components/OnboardingView';
import UniverseView from './components/UniverseView';
import ExploreView from './components/ExploreView';
import LogView from './components/LogView';

export default function App() {
  // UI state
  const [view, setView] = useState<View>('onboard');
  const [obStage, setObStage] = useState<ObStage>('intro');
  const [obRound, setObRound] = useState(0);
  const [obPicks, setObPicks] = useState<number[]>([]);
  const [obEx, setObEx] = useState<Set<number>>(new Set());
  const [exploreMode, setExploreMode] = useState<'meet' | 'archive'>('meet');
  const [logTab, setLogTab] = useState<'rated' | 'watch'>('rated');
  const [logSelectedId, setLogSelectedId] = useState<number | null>(null);
  const [logFilterCenterId, setLogFilterCenterId] = useState<number | null>(null);
  const [rated, setRated] = useState<RatedItem[]>([]);
  const [ratedIds, setRatedIds] = useState<Set<number>>(new Set());
  const [watchlist, setWatchlist] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [showSeenRate, setShowSeenRate] = useState(false);
  const [starCount, setStarCount] = useState(0);
  const [deckTick, setDeckTick] = useState(0);
  const [, forceUpdate] = useState(0);
  const [navVisible, setNavVisible] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);

  // Canvas refs
  const homeRef = useRef<HTMLCanvasElement>(null);
  const exploreRef = useRef<HTMLCanvasElement>(null);
  const logRef = useRef<HTMLCanvasElement>(null);
  const revealRef = useRef<HTMLCanvasElement>(null);

  // Swatch refs
  const swatchRef = useRef<HTMLDivElement>(null);
  const exploreMiniSwatchRef = useRef<HTMLDivElement>(null);
  const logMiniSwatchRef = useRef<HTMLDivElement>(null);

  // Engine ref
  const eng = useRef<Eng>(createEngine());

  // Keep engine in sync with React state
  useEffect(() => { eng.current.view = view; }, [view]);
  useEffect(() => { eng.current.exploreMode = exploreMode; }, [exploreMode]);
  useEffect(() => { eng.current.logSelectedId = logSelectedId; }, [logSelectedId]);
  useEffect(() => { eng.current.rated = rated; eng.current.ratedIds = ratedIds; }, [rated, ratedIds]);
  useEffect(() => { eng.current.watchlist = watchlist; }, [watchlist]);

  // Update swatches when rated or seeds change
  useEffect(() => {
    applySwatchEl(eng.current, swatchRef.current);
    applySwatchEl(eng.current, exploreMiniSwatchRef.current);
    applySwatchEl(eng.current, logMiniSwatchRef.current);
    applyAccent(eng.current);
  }); // every render is fine - lightweight

  // Animation loop
  useEffect(() => {
    let rafId: number;
    function loop(ts: number) {
      const t = ts / 1000;
      const e = eng.current;
      e.pulses = e.pulses.filter(p => t - p.start <= PULSE_LIFETIME);
      if (!e.dragging && !reduceMotion) e.yaw += 0.003;
      if (e.view === 'home' && homeRef.current) {
        const ctx = homeRef.current.getContext('2d');
        if (ctx) drawNebula(e, ctx, homeRef.current.width, homeRef.current.height, t, e.yaw, e.pitch, 'home');
      }
      if (e.view === 'explore' && exploreRef.current) {
        const ctx = exploreRef.current.getContext('2d');
        if (ctx) drawNebula(e, ctx, exploreRef.current.width, exploreRef.current.height, t, e.yaw+0.12, e.pitch*0.92, 'explore');
      }
      if (e.view === 'log' && logRef.current) {
        const ctx = logRef.current.getContext('2d');
        if (ctx) drawNebula(e, ctx, logRef.current.width, logRef.current.height, t, e.yaw-0.08, e.pitch*0.9, 'log');
      }
      if (e.view === 'onboard' && revealRef.current) {
        const ctx = revealRef.current.getContext('2d');
        if (ctx) drawNebula(e, ctx, revealRef.current.width, revealRef.current.height, t, e.yaw, e.pitch, 'reveal');
      }
      rafId = requestAnimationFrame(loop);
    }
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Wheel events (non-passive)
  useEffect(() => {
    const targets = [
      { ref: homeRef, mode: 'home' },
      { ref: exploreRef, mode: 'explore' },
      { ref: logRef, mode: 'log' },
      { ref: revealRef, mode: 'reveal' },
    ];
    const cleanups: (() => void)[] = [];
    targets.forEach(({ ref, mode }) => {
      const cv = ref.current;
      if (!cv) return;
      const handler = (ev: WheelEvent) => {
        ev.preventDefault();
        const delta = ev.deltaY > 0 ? -0.08 : 0.08;
        eng.current.nebulaZoom[mode] = Math.max(0.42, Math.min(1.65, (eng.current.nebulaZoom[mode] || 1) + delta));
      };
      cv.addEventListener('wheel', handler, { passive: false });
      cleanups.push(() => cv.removeEventListener('wheel', handler));
    });
    return () => cleanups.forEach(fn => fn());
  }, []);

  // ---------- Orbit handlers ----------
  const handleOrbitDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const e = eng.current;
    e.dragging = true; e.dragMoved = false;
    e.lx = ev.clientX; e.ly = ev.clientY;
    (ev.currentTarget as HTMLCanvasElement).setPointerCapture(ev.pointerId);
    (ev.currentTarget as HTMLCanvasElement).style.cursor = 'grabbing';
  };
  const handleOrbitMove = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    const e = eng.current;
    if (!e.dragging) return;
    const dx = ev.clientX - e.lx, dy = ev.clientY - e.ly;
    if (Math.abs(dx) + Math.abs(dy) > 3) { e.dragMoved = true; e.lastDragAt = performance.now(); }
    e.yaw += dx * 0.008;
    e.pitch = Math.max(-1.4, Math.min(1.4, e.pitch + dy * 0.008));
    e.lx = ev.clientX; e.ly = ev.clientY;
  };
  const handleOrbitUp = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    eng.current.dragging = false;
    (ev.currentTarget as HTMLCanvasElement).style.cursor = 'grab';
  };
  const orbitProps = {
    onPointerDown: handleOrbitDown,
    onPointerMove: handleOrbitMove,
    onPointerUp: handleOrbitUp,
    onPointerCancel: handleOrbitUp,
  };

  // ---------- Game logic ----------
  function addParticles(movie: Movie, w: number, isSeed: boolean) {
    const n = isSeed ? Math.round(5 + w * 4) : Math.round(10 + w * 14);
    const sig = isSeed ? 0.08 : 0.052;
    const key = movie.c.join(',');
    for (let i = 0; i < n; i++) {
      eng.current.particles.push({
        bx: movie.c[0]/255, by: movie.c[1]/255, bz: movie.c[2]/255, key,
        ox: gauss()*sig, oy: gauss()*sig, oz: gauss()*sig,
        ph: Math.random()*6.2832, f: 0.6+Math.random()*1.3,
        ph2: Math.random()*6.2832, f2: 0.8+Math.random()*1.5,
        w: Math.max(0.4, w), seed: !!isSeed,
      });
    }
  }

  function accumulateDensity(movie: Movie, w: number) {
    const e = eng.current;
    const mr = movie.c[0]/255, mg2 = movie.c[1]/255, mb = movie.c[2]/255;
    const wc = movie.c.map(v => Math.round(v+(255-v)*0.7)).join(',');
    for (let i = 0; i < CELL; i++)
      for (let j = 0; j < CELL; j++)
        for (let k = 0; k < CELL; k++) {
          const cx = (i+0.5)/CELL, cy2 = (j+0.5)/CELL, cz = (k+0.5)/CELL;
          const d2 = (cx-mr)**2 + (cy2-mg2)**2 + (cz-mb)**2;
          const add = w * Math.exp(-d2 / KERNEL_S2);
          if (add < 0.02) continue;
          const key = `${i}_${j}_${k}`;
          const before = e.density[key] || 0;
          e.density[key] = before + add;
          for (const th of STAR_THRESHOLDS) {
            if (before < th && e.density[key] >= th) {
              e.stars.push({
                x: clamp01(cx+gauss()*0.04), y: clamp01(cy2+gauss()*0.04), z: clamp01(cz+gauss()*0.04),
                col: wc, ph: Math.random()*6.2832, f: 0.7+Math.random()*1.1,
              });
            }
          }
        }
  }

  function rate(id: number, wKey: string) {
    const e = eng.current;
    if (e.ratedIds.has(id)) return;
    const w = WEIGHTS[wKey];
    const newRated = [...e.rated, { id, w, k: wKey }];
    const newRatedIds = new Set(e.ratedIds); newRatedIds.add(id);
    const newWatchlist = new Set(e.watchlist); newWatchlist.delete(id);
    e.rated = newRated; e.ratedIds = newRatedIds; e.watchlist = newWatchlist;
    const m = DB[id];
    e.pulses.push({ c: m.c, start: performance.now() / 1000 });
    if (w > 0) { addParticles(m, w, false); accumulateDensity(m, w); }
    setRated(newRated);
    setRatedIds(newRatedIds);
    setWatchlist(newWatchlist);
    setStarCount(e.stars.length);
    applyAccent(e);
  }

  function centroid() {
    const st = getEngTasteStats(eng.current);
    return st ? [st.mr, st.mg, st.mb] : [128, 128, 128];
  }

  function buildMeetQueue() {
    const e = eng.current;
    const c = centroid();
    const cands = DB.filter(m => !e.ratedIds.has(m.id) && !e.watchlist.has(m.id))
      .sort((a, b) => movieDistance(a.c, c) - movieDistance(b.c, c));
    e.meetQueue = [];
    const near = cands.slice(0, Math.ceil(cands.length * 0.5));
    const far = cands.slice(Math.ceil(cands.length * 0.5));
    let ni = 0, fi = 0;
    while (ni < near.length || fi < far.length) {
      for (let k2 = 0; k2 < 3 && ni < near.length; k2++) e.meetQueue.push(near[ni++]);
      if (fi < far.length) e.meetQueue.push(far[fi++]);
    }
    e.meetIdx = 0;
  }

  function currentMeetMovie(): Movie | null {
    const e = eng.current;
    if (!e.meetQueue.length || e.meetIdx >= e.meetQueue.length) buildMeetQueue();
    while (e.meetIdx < e.meetQueue.length && (e.ratedIds.has(e.meetQueue[e.meetIdx].id) || e.watchlist.has(e.meetQueue[e.meetIdx].id))) e.meetIdx++;
    if (e.meetIdx >= e.meetQueue.length) buildMeetQueue();
    return e.meetQueue[e.meetIdx] || null;
  }

  function currentArchiveMovie(): Movie | null {
    const e = eng.current;
    if (!e.archiveQueue.length || e.archiveIdx >= e.archiveQueue.length) {
      e.archiveQueue = DB.filter(m => !e.ratedIds.has(m.id));
      e.archiveIdx = 0;
    }
    while (e.archiveIdx < e.archiveQueue.length && e.ratedIds.has(e.archiveQueue[e.archiveIdx].id)) e.archiveIdx++;
    return e.archiveQueue[e.archiveIdx] || null;
  }

  function deckWhyText(m: Movie) {
    const d = Math.sqrt(movieDistance(m.c, centroid()));
    return d < 90 ? '당신의 구름 한가운데 있는 영화예요'
      : d < 160 ? '구름 가장자리, 반 발짝 바깥의 영화예요'
      : '우주를 넓혀줄 먼 별자리의 영화예요';
  }

  function goView(v: View) {
    setView(v);
    setShowSeenRate(false);
    setDeckTick(t => t + 1);
  }

  function finishToApp(dest: View) {
    setNavVisible(true);
    setFooterVisible(true);
    goView(dest);
  }

  // ---------- Onboarding ----------
  function startRounds() {
    setObRound(0); setObPicks([]); setObEx(new Set()); setObStage('round');
  }

  function handlePickClick(i: number) {
    if (obEx.has(i)) return;
    setObPicks(prev => {
      const r = prev.indexOf(i);
      if (r >= 0) return prev.filter((_, idx) => idx !== r);
      if (prev.length < 3) return [...prev, i];
      return prev;
    });
  }

  function handleExClick(i: number) {
    setObEx(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
    setObPicks(prev => prev.filter(x => x !== i));
  }

  function nextRound() {
    const movies = ROUNDS[obRound];
    obPicks.forEach((mi, rank) => {
      const m = movies[mi];
      const w = 3 - rank;
      eng.current.seeds.push({ c: m.c, w });
      addParticles(m, w, true);
    });
    if (obRound + 1 < ROUNDS.length) {
      setObRound(r => r + 1);
      setObPicks([]);
      setObEx(new Set());
    } else {
      applyAccent(eng.current);
      setObStage('reveal');
    }
  }

  const avail = obStage === 'round' ? ROUNDS[obRound].length - obEx.size : 0;
  const need = Math.min(3, avail);
  const canGoNext = obPicks.length >= need && need > 0;

  // Reveal stats
  const revealSt = tasteStats(rated, eng.current.seeds);
  const revealSum = revealSt ? statSummary(revealSt) : null;

  // Home stats
  const homeSt = tasteStats(rated, eng.current.seeds);
  const homeSum = homeSt ? statSummary(homeSt) : null;

  // ---------- Explore ----------
  const deckMovie = exploreMode === 'meet' ? currentMeetMovie() : currentArchiveMovie();

  function handleWant() {
    if (!deckMovie) return;
    const e = eng.current;
    const newWl = new Set(e.watchlist); newWl.add(deckMovie.id);
    e.watchlist = newWl; setWatchlist(newWl);
    if (exploreMode === 'meet') e.meetIdx++;
    else e.archiveIdx++;
    setDeckTick(t => t + 1);
  }

  function handlePass() {
    const e = eng.current;
    if (exploreMode === 'meet') e.meetIdx++; else e.archiveIdx++;
    setDeckTick(t => t + 1);
  }

  // Search
  const searchHits = searchQuery.trim()
    ? DB.filter(m => m.t.includes(searchQuery.trim()) && !ratedIds.has(m.id)).slice(0, 8)
    : [];

  // ---------- Log ----------
  function getNeighborhoodIds(centerId: number) {
    const center = DB[centerId].c;
    const ids = new Set<number>();
    rated.forEach(r => { if (movieDistance(DB[r.id].c, center) <= 5200 || r.id === centerId) ids.add(r.id); });
    [...watchlist].forEach(id => { if (movieDistance(DB[id].c, center) <= 5200 || id === centerId) ids.add(id); });
    return [...ids];
  }

  const neighborhoodIds = logFilterCenterId != null ? getNeighborhoodIds(logFilterCenterId) : null;

  const ratedLogItems = [...rated].reverse().filter(r => !neighborhoodIds || neighborhoodIds.includes(r.id));
  const watchlogItems = [...watchlist].filter(id => !neighborhoodIds || neighborhoodIds.includes(id));

  // Mini panel stats
  const miniSt = tasteStats(rated, eng.current.seeds);
  const miniSum = miniSt ? statSummary(miniSt) : null;

  // Share card
  function makeShareCard() {
    const st = getEngTasteStats(eng.current);
    const e = eng.current;
    const card = document.createElement('canvas');
    card.width = 800; card.height = 1000;
    const g = card.getContext('2d')!;
    g.fillStyle = '#F1EFE9'; g.fillRect(0, 0, 800, 1000);
    g.fillStyle = '#45443f'; g.font = '400 15px sans-serif'; g.textAlign = 'center';
    g.fillText('내 취향이 만드는 성운', 400, 42);
    g.strokeStyle = 'rgba(17,17,16,0.2)'; g.beginPath(); g.moveTo(40, 58); g.lineTo(760, 58); g.stroke();
    g.fillStyle = '#0C0C0C'; g.fillRect(40, 84, 720, 470);
    const tmp = document.createElement('canvas'); tmp.width = 720; tmp.height = 460;
    drawNebula(e, tmp.getContext('2d')!, 720, 460, 2.2, e.yaw, e.pitch);
    g.drawImage(tmp, 40, 89);
    g.fillStyle = '#F4F2EC'; g.font = '400 58px "Black Han Sans", sans-serif'; g.textAlign = 'left';
    g.fillText('CINEBULA', 58, 534);
    g.textAlign = 'center';
    if (st) {
      const sum = statSummary(st);
      g.fillStyle = '#111110'; g.font = 'italic 600 54px "Noto Serif KR", serif'; g.fillText(sum.name, 400, 660);
      g.fillStyle = '#45443f'; g.font = '500 26px "IBM Plex Mono", monospace'; g.fillText(sum.hex, 400, 706);
      g.font = '400 20px sans-serif'; g.fillText(`선명도 ${sum.alphaPct} · 영화 ${e.rated.length}편 · 별 ${e.stars.length}개`, 400, 760);
    } else {
      g.fillStyle = '#45443f'; g.font = 'italic 600 34px "Noto Serif KR", serif'; g.fillText('아직 텅 빈 우주', 400, 680);
    }
    g.fillStyle = '#FF4D00'; g.fillRect(40, 830, 720, 120);
    g.strokeStyle = 'rgba(17,17,16,0.55)'; g.setLineDash([5, 5]);
    g.beginPath(); g.moveTo(76, 844); g.lineTo(76, 936); g.moveTo(724, 844); g.lineTo(724, 936); g.stroke();
    g.setLineDash([]); g.fillStyle = '#111110'; g.font = 'italic 600 32px "Noto Serif KR", serif';
    g.fillText('당신의 취향은 어떤 색인가요', 400, 902);
    const a = document.createElement('a'); a.download = 'my-cinebula.png'; a.href = card.toDataURL('image/png'); a.click();
  }

  // Nebula toolbar
  function adjustZoom(mode: string, delta: number) {
    eng.current.nebulaZoom[mode] = Math.max(0.42, Math.min(1.65, (eng.current.nebulaZoom[mode] || 1) + delta));
  }
  function resetCamera() {
    eng.current.yaw = 0.7; eng.current.pitch = -0.42;
    eng.current.nebulaZoom = { ...DEFAULT_NEBULA_ZOOM };
  }

  // =====================================================================

  return (
    <div className="cinebula-root">
      <div className="topline">내 취향이 만드는 성운 — 영화적 우주를 항해하는 취향 아카이브</div>

      <div className="wrap">
        <Header view={view} navVisible={navVisible} goView={goView} />

        <OnboardingView
          active={view === 'onboard'}
          {...{ obStage, obRound, obPicks, obEx, canGoNext, revealSt, revealSum, revealRef, orbitProps,
            startRounds, finishToApp, handlePickClick, handleExClick, nextRound, setExploreMode }}
        />

        <UniverseView
          active={view === 'home'}
          {...{ homeRef, orbitProps, rated, eng, goView, swatchRef, homeSum, homeSt, starCount, makeShareCard }}
        />

        <ExploreView
          active={view === 'explore'}
          {...{ exploreMode, setExploreMode, eng, buildMeetQueue, setDeckTick,
            exploreRef, orbitProps, forceUpdate, exploreMiniSwatchRef,
            miniSum, miniSt, rated, starCount,
            deckMovie, deckTick, showSeenRate, setShowSeenRate, deckWhyText,
            handleWant, handlePass, rate,
            searchQuery, setSearchQuery, searchHits,
            adjustZoom, resetCamera }}
        />

        <LogView
          active={view === 'log'}
          {...{ logRef, orbitProps, eng,
            logMiniSwatchRef, miniSum, miniSt, rated, starCount,
            logTab, setLogTab, logSelectedId, setLogSelectedId, logFilterCenterId, setLogFilterCenterId,
            neighborhoodIds, ratedLogItems, watchlogItems,
            rate, forceUpdate, watchlist, setWatchlist,
            adjustZoom, resetCamera }}
        />
      </div>

      {footerVisible && <Footer goView={goView} />}
    </div>
  );
}
