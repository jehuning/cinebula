// 우주(홈) — 성운 히어로 + 리드아웃 + 공유 티켓
import { tasteInsightText } from '../engine/stats';

export default function UniverseView(props: any) {
  const { active, homeRef, orbitProps, rated, eng, goView,
    swatchRef, homeSum, homeSt, starCount, makeShareCard } = props;

  return (
    <>
        {/* ============ 우주 (홈) ============ */}
        <section className={`view ${active ? 'on' : ''}`} id="vHome">
          <div className="home-grid">
            <div>
              <div className="canvas-frame">
                <canvas ref={homeRef} id="space" width={720} height={460} aria-label="취향 성운 3D 시각화" {...orbitProps} />
                <div className="hero-wordmark" aria-hidden>CINEBULA</div>
                {rated.length === 0 && eng.current.seeds.length === 0 && (
                  <div className="canvas-hint">
                    <span>구름이 아직 옅어요</span>
                    <button className="sec" onClick={() => goView('explore')}>영화를 평가하면 별이 뜹니다 →</button>
                  </div>
                )}
              </div>
              <p style={{ fontSize: 11.5, color: 'var(--faint)', marginTop: 8 }}>드래그해서 우주를 회전해보세요</p>
            </div>

            <div className="readout panel">
              <div className="id-row">
                <div className="swatch" ref={swatchRef} />
                <div>
                  <div className="hex">{homeSum?.hex || '#——'}</div>
                  <div className="cname">{homeSum?.name || '아직 무색'}</div>
                  <span className="coord-label">당신의 취향 좌표</span>
                </div>
              </div>
              {[
                { label: '휴머니티 R', color: 'var(--axis-r)', val: homeSt ? Math.round(homeSt.mr) : null, w: homeSt ? homeSt.mr / 255 * 100 : 0 },
                { label: '상상력 G', color: 'var(--axis-g)', val: homeSt ? Math.round(homeSt.mg) : null, w: homeSt ? homeSt.mg / 255 * 100 : 0 },
                { label: '온기 B', color: 'var(--axis-b)', val: homeSt ? Math.round(homeSt.mb) : null, w: homeSt ? homeSt.mb / 255 * 100 : 0 },
              ].map(row => (
                <div key={row.label} className="stat-row">
                  <label>{row.label}</label>
                  <div className="bar"><i style={{ background: row.color, width: `${row.w}%` }} /></div>
                  <output>{row.val ?? '–'}</output>
                </div>
              ))}
              <div className="meta-list">
                <div>선명도(애정도) <b>{homeSum?.alphaPct || '0%'}</b></div>
                <div>취향 폭 σ <b>{homeSum?.sigmaPct || '–'}</b></div>
                <div>평가한 영화 <b>{rated.length}편</b> · 탄생한 별 <b>{starCount}개</b></div>
              </div>
              <p id="insight">
                {homeSt ? tasteInsightText(homeSt.sigma) : '아직은 성운이 옅습니다. 탐사나 기록에서 영화를 평가해보세요.'}
              </p>
            </div>
          </div>

          <section className="ticket">
            <div className="ticket-dots" aria-hidden />
            <div className="ticket-dots-r" aria-hidden />
            <h3>당신의 성운을 공유하세요</h3>
            <p>지금까지의 취향이 담긴 한 장의 카드 — 잡음 없이, 색으로만.</p>
            <button className="pri" onClick={makeShareCard}>공유 카드 만들기</button>
          </section>
        </section>
    </>
  );
}
