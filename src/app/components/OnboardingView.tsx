// 온보딩 — 인트로 / 선호 라운드 / 출발지 공개
import { ROUNDS } from '../data/movies';
import { rgbStr } from '../engine/utils';

export default function OnboardingView(props: any) {
  const { active, obStage, obRound, obPicks, obEx, canGoNext,
    revealSt, revealSum, revealRef, orbitProps,
    startRounds, finishToApp, handlePickClick, handleExClick, nextRound, setExploreMode } = props;

  return (
    <>
        {/* ============ 온보딩 ============ */}
        <section className={`view ${active ? 'on' : ''}`} id="vOnboard">
          <div className="stage">
            {obStage === 'intro' && (
              <div className="ob-intro">
                <h1>당신의 영화 취향은<br />하나의 성운이 됩니다</h1>
                <p>영화를 평가할수록 3차원 색의 우주에 당신만의 구름이 자라나요.</p>
                <div className="axis-row">
                  <span className="axis"><i style={{ background: 'var(--axis-r)' }} />휴머니티</span>
                  <span className="axis"><i style={{ background: 'var(--axis-g)' }} />상상력</span>
                  <span className="axis"><i style={{ background: 'var(--axis-b)' }} />온기</span>
                </div>
                <p style={{ marginBottom: 26 }}>먼저, 당신의 출발지를 찾아볼게요.</p>
                <button className="pri" onClick={startRounds}>출발지 찾기</button>
                <button className="quiet" onClick={() => finishToApp('home')}>건너뛰고 둘러보기</button>
              </div>
            )}

            {obStage === 'round' && (
              <>
                <p className="mono" style={{ fontSize: 12, color: 'var(--faint)', marginBottom: 4 }}>
                  라운드 {obRound + 1} / {ROUNDS.length}
                </p>
                <h2>끌리는 순서대로 3편을 골라주세요</h2>
                <p className="sub">안 본 영화는 우측 상단 ✕로 제외할 수 있어요.</p>
                <div className="pick-grid">
                  {ROUNDS[obRound].map((m, i) => {
                    const rank = obPicks.indexOf(i);
                    return (
                      <div
                        key={i}
                        className={`pick-card panel${rank >= 0 ? ' sel' : ''}${obEx.has(i) ? ' ex' : ''}`}
                        onClick={() => handlePickClick(i)}
                      >
                        <div className="chip" style={{ background: rgbStr(m.c) }} />
                        <p className="t">{m.t}</p>
                        <p className="g">{m.g.join(' · ')}</p>
                        {rank >= 0 && <span className="rank-badge">{rank + 1}</span>}
                        <button className="ex-btn" onClick={ev => { ev.stopPropagation(); handleExClick(i); }}>✕</button>
                      </div>
                    );
                  })}
                </div>
                <div className="ob-foot">
                  <div className="dots">
                    {ROUNDS.map((_, i) => (
                      <span key={i} className={i < obRound ? 'done' : i === obRound ? 'cur' : ''} />
                    ))}
                  </div>
                  <button className="pri" disabled={!canGoNext} style={{ opacity: canGoNext ? 1 : 0.5 }} onClick={nextRound}>
                    다음
                  </button>
                </div>
              </>
            )}

            {obStage === 'reveal' && (
              <div className="reveal">
                <canvas
                  ref={revealRef}
                  width={560} height={300}
                  aria-label="출발지 성운"
                  {...orbitProps}
                />
                <p className="rname">당신의 출발지는, {revealSum?.name || '무색'}</p>
                <p className="rsub mono">{revealSum?.hex || '#——'}</p>
                <p className="rfog">아직 안개예요 — 선명도 {revealSum?.alphaPct || '0%'}. 평가할수록 또렷해집니다.</p>
                {revealSt && (
                  <div className="reveal-rgb">
                    <h4>출발 좌표를 만든 취향 축</h4>
                    {[
                      { label: '휴머니티', value: Math.round(revealSt.mr), color: 'var(--axis-r)' },
                      { label: '상상력', value: Math.round(revealSt.mg), color: 'var(--axis-g)' },
                      { label: '온기', value: Math.round(revealSt.mb), color: 'var(--axis-b)' },
                    ].map(row => (
                      <div key={row.label} className="rgb-row">
                        <span className="rgb-lab">{row.label}</span>
                        <div className="rgb-bar">
                          <div className="rgb-fill" style={{ width: `${(row.value / 255 * 100).toFixed(1)}%`, background: row.color }} />
                        </div>
                        <span className="rgb-val">{row.value}</span>
                      </div>
                    ))}
                    <p className="rgb-note">평가가 쌓이면 이 좌표를 중심으로 성운이 퍼져 나갑니다.</p>
                  </div>
                )}
                <div className="fork">
                  <div className="fork-card" onClick={() => { setExploreMode('meet'); finishToApp('explore'); }}>
                    <p className="t">이 근처의 영화를 만나볼래요</p>
                    <p className="d">출발지 주변의 영화를 추천받으며 구름을 넓혀요</p>
                  </div>
                  <div className="fork-card" onClick={() => { setExploreMode('archive'); finishToApp('explore'); }}>
                    <p className="t">본 영화를 기록할래요</p>
                    <p className="d">빠른 평가로 구름을 또렷하게 만들어요</p>
                  </div>
                </div>
                <button className="quiet" onClick={() => finishToApp('home')}>
                  언제든 바꿀 수 있어요 · 그냥 내 우주 둘러보기
                </button>
              </div>
            )}
          </div>
        </section>
    </>
  );
}
