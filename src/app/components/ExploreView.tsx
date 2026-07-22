// 탐사 — 성운 미리보기 + 추천/아카이빙 덱 + 빠른 검색 평가
import * as React from 'react';
import { rgbStr } from '../engine/utils';
import { findCanvasHit } from '../engine/nebula';
import NebulaToolbar from './NebulaToolbar';
import MiniPanel from './MiniPanel';
import RateButtons from './RateButtons';

export default function ExploreView(props: any) {
  const { active, exploreMode, setExploreMode, eng, buildMeetQueue, setDeckTick,
    exploreRef, orbitProps, forceUpdate, exploreMiniSwatchRef,
    miniSum, miniSt, rated, starCount,
    deckMovie, deckTick, showSeenRate, setShowSeenRate, deckWhyText,
    handleWant, handlePass, rate,
    searchQuery, setSearchQuery, searchHits,
    adjustZoom, resetCamera } = props;

  return (
    <>
        {/* ============ 탐사 ============ */}
        <section className={`view ${active ? 'on' : ''}`} id="vExplore">
          <div className="section-head">
            <div>
              <p className="eyebrow">EXPLORE</p>
              <h2>탐사</h2>
              <p className="sub">우주를 넓히는 두 가지 방법</p>
            </div>
          </div>

          <div className="taste-hero panel compact-hero">
            <div className="hero-mode-tabs">
              <div className="mode-tabs">
                <button className={exploreMode === 'meet' ? 'on' : ''} onClick={() => { setExploreMode('meet'); eng.current.exploreMode = 'meet'; buildMeetQueue(); setDeckTick(t => t + 1); }}>
                  이 근처의 영화 만나기
                </button>
                <button className={exploreMode === 'archive' ? 'on' : ''} onClick={() => { setExploreMode('archive'); eng.current.exploreMode = 'archive'; setDeckTick(t => t + 1); }}>
                  본 영화 기록하기
                </button>
              </div>
            </div>
            <div className="taste-hero-body">
              <div className="wide-nebula-frame">
                <NebulaToolbar mode="explore" adjustZoom={adjustZoom} resetCamera={resetCamera} />
                <canvas
                  ref={exploreRef}
                  width={1040} height={425}
                  aria-label="탐사 탭의 내 성운 미리보기"
                  {...orbitProps}
                  onClick={ev => {
                    if (performance.now() - eng.current.lastDragAt < 220) return;
                    if (eng.current.dragMoved) return;
                    findCanvasHit(eng.current, 'explore', ev);
                    forceUpdate(n => n + 1);
                  }}
                />
              </div>
              <MiniPanel swatchRef={exploreMiniSwatchRef} prefix="explore" miniSum={miniSum} miniSt={miniSt} rated={rated} starCount={starCount} />
            </div>
          </div>

          <div className="work-grid work-grid-single">
            <div className="work-main">
              <div id="deckArea">
                {/* Deck card */}
                {deckMovie ? (
                  <div className="deck-card panel" style={{ '--movie-color': rgbStr(deckMovie.c) } as React.CSSProperties} key={`${deckMovie.id}-${deckTick}`}>
                    <h3>{deckMovie.t}</h3>
                    <div className="genre-chips">
                      {deckMovie.g.map(g => <span key={g} className="gchip">{g}</span>)}
                    </div>
                    {exploreMode === 'meet' ? (
                      <>
                        <p className="why">{deckWhyText(deckMovie)}</p>
                        {!showSeenRate ? (
                          <div className="exp-actions">
                            <button onClick={handleWant}>볼래요</button>
                            <button onClick={() => setShowSeenRate(true)}>이미 봤어요</button>
                            <button onClick={handlePass}>다음에요</button>
                          </div>
                        ) : (
                          <div className="rate-grid" style={{ marginTop: 10 }}>
                            <RateButtons onRate={k => { rate(deckMovie.id, k); eng.current.meetIdx++; setShowSeenRate(false); setDeckTick(t => t + 1); }} />
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="rate-grid">
                          <RateButtons withHint onRate={k => { rate(deckMovie.id, k); eng.current.archiveIdx++; setDeckTick(t => t + 1); }} />
                        </div>
                        <button className="deck-sub" onClick={handlePass}>안 봤어요 — 건너뛰기</button>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="empty">
                    {exploreMode === 'meet'
                      ? '지금 만날 수 있는 영화를 모두 살펴봤어요. 기록 페이지에서 왓치리스트를 확인해보세요.'
                      : '카탈로그의 모든 영화를 평가했어요. 대단한 우주네요.'}
                  </p>
                )}
              </div>

              <div className="qsearch panel">
                <p style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 10 }}>
                  빠른 평가 — 본 영화를 검색해서 바로 기록하세요
                </p>
                <input
                  type="search"
                  placeholder="영화 제목 검색"
                  value={searchQuery}
                  onChange={ev => setSearchQuery(ev.target.value)}
                />
                {searchHits.length === 0 && searchQuery.trim() && (
                  <p className="empty">검색 결과가 없거나 이미 평가한 영화예요.</p>
                )}
                {searchHits.map(m => (
                  <div key={m.id} className="qrow">
                    <span className="cchip" style={{ background: rgbStr(m.c) }} />
                    <span className="qt">{m.t} <span className="qg">{m.g.join('·')}</span></span>
                    <span className="qbtns">
                      <RateButtons onRate={k => { rate(m.id, k); setSearchQuery(q => q); forceUpdate(n => n + 1); }} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
    </>
  );
}
