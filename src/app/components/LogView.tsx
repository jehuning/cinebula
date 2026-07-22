// 기록 — 성운 미리보기 + 평가 목록/왓치리스트 + 주변 필터
import { DB, RATE_LABEL } from '../data/movies';
import { rgbStr } from '../engine/utils';
import { findCanvasHit } from '../engine/nebula';
import NebulaToolbar from './NebulaToolbar';
import MiniPanel from './MiniPanel';
import RateButtons from './RateButtons';

export default function LogView(props: any) {
  const { active, logRef, orbitProps, eng,
    logMiniSwatchRef, miniSum, miniSt, rated, starCount,
    logTab, setLogTab, logSelectedId, setLogSelectedId, logFilterCenterId, setLogFilterCenterId,
    neighborhoodIds, ratedLogItems, watchlogItems,
    rate, forceUpdate, watchlist, setWatchlist,
    adjustZoom, resetCamera } = props;

  return (
    <>
        {/* ============ 기록 ============ */}
        <section className={`view ${active ? 'on' : ''}`} id="vLog">
          <div className="section-head">
            <div>
              <p className="eyebrow">LOG</p>
              <h2>기록</h2>
              <p className="sub">내 우주를 만든 영화들</p>
            </div>
          </div>

          <div className="taste-hero panel compact-hero">
            <div className="taste-hero-body">
              <div className="wide-nebula-frame">
                <NebulaToolbar mode="log" adjustZoom={adjustZoom} resetCamera={resetCamera} />
                <canvas
                  ref={logRef}
                  width={1040} height={425}
                  aria-label="기록 탭의 내 성운 미리보기"
                  {...orbitProps}
                  onClick={ev => {
                    if (performance.now() - eng.current.lastDragAt < 220) return;
                    if (eng.current.dragMoved) return;
                    const hit = findCanvasHit(eng.current, 'log', ev);
                    if (!hit) { setLogSelectedId(null); setLogFilterCenterId(null); }
                    else { setLogSelectedId(hit.id); setLogFilterCenterId(hit.id); }
                  }}
                />
              </div>
              <MiniPanel swatchRef={logMiniSwatchRef} prefix="log" miniSum={miniSum} miniSt={miniSt} rated={rated} starCount={starCount} />
            </div>
          </div>

          <div className="work-grid work-grid-single">
            <div className="work-main">
              <div className="log-tabs">
                <button className={logTab === 'rated' ? 'on' : ''} onClick={() => setLogTab('rated')}>평가한 영화</button>
                <button className={logTab === 'watch' ? 'on' : ''} onClick={() => setLogTab('watch')}>왓치리스트</button>
              </div>

              {logFilterCenterId != null && neighborhoodIds && (
                <div className="filter-bar">
                  <span><b>{DB[logFilterCenterId].t}</b> 주변의 성운 영역을 보고 있어요 · {neighborhoodIds.length}편</span>
                  <button onClick={() => { setLogFilterCenterId(null); setLogSelectedId(null); }}>전체 보기</button>
                </div>
              )}

              <div className="panel log-panel">
                {logTab === 'rated' ? (
                  ratedLogItems.length === 0
                    ? <p className="empty">아직 평가한 영화가 없어요. 탐사에서 시작해보세요.</p>
                    : ratedLogItems.map(r => {
                        const m = DB[r.id];
                        return (
                          <div key={r.id} className={`log-row${logSelectedId === r.id ? ' active' : ''}`} onClick={() => { setLogSelectedId(r.id); setLogFilterCenterId(r.id); }}>
                            <span className="cchip" style={{ background: rgbStr(m.c) }} />
                            <span className="lt">{m.t} <span className="lg">{m.g.join('·')}</span></span>
                            <span className="lr">{RATE_LABEL[r.k]}</span>
                          </div>
                        );
                      })
                ) : (
                  watchlogItems.length === 0
                    ? <p className="empty">왓치리스트가 비어 있어요. 탐사에서 "볼래요"를 눌러 담아보세요.</p>
                    : watchlogItems.map(id => {
                        const m = DB[id];
                        return (
                          <div key={id} className={`log-row${logSelectedId === id ? ' active' : ''}`} onClick={() => { setLogSelectedId(id); setLogFilterCenterId(id); }}>
                            <span className="cchip" style={{ background: rgbStr(m.c) }} />
                            <span className="lt">{m.t} <span className="lg">{m.g.join('·')}</span></span>
                            <span className="wbtns">
                              <RateButtons onRate={k => {
                                rate(id, k);
                                forceUpdate(n => n + 1);
                              }} />
                              <button onClick={ev => {
                                ev.stopPropagation();
                                const newWl = new Set(watchlist); newWl.delete(id);
                                eng.current.watchlist = newWl; setWatchlist(newWl);
                                if (logSelectedId === id) setLogSelectedId(null);
                                if (logFilterCenterId === id) setLogFilterCenterId(null);
                              }}>✕</button>
                            </span>
                          </div>
                        );
                      })
                )}
              </div>
            </div>
          </div>
        </section>
    </>
  );
}
