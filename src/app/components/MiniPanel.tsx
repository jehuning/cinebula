// 탐사/기록 사이드 패널 — 취향 좌표 카드
import { tasteInsightText } from '../engine/stats';

export default function MiniPanel({ swatchRef: sr, prefix, miniSum, miniSt, rated, starCount }: any) {
  return (
    <aside className="nebula-sidecard" data-prefix={prefix}>
      <div className="mini-identity">
        <div className="mini-swatch" ref={sr} />
        <div>
          <div className="mini-hex mono">{miniSum?.hex || '#——'}</div>
          <div className="mini-name">{miniSum?.name || '아직 무색'}</div>
          <span className="coord-label">당신의 취향 좌표</span>
        </div>
      </div>
      <div className="mini-metrics">
        <div className="mini-stat"><span>취향의 선명도</span><b>{miniSum?.alphaPct || '0%'}</b></div>
        <div className="mini-stat"><span>취향의 다양성</span><b>{miniSum?.sigmaPct || '–'}</b></div>
        <div className="mini-stat"><span>평가한 영화</span><b>{rated.length}편</b></div>
        <div className="mini-stat"><span>탄생한 영화별</span><b>{starCount}개</b></div>
      </div>
      <p className="mini-insight">
        {miniSt ? tasteInsightText(miniSt.sigma) : '평가가 쌓일수록 이 성운이 더 또렷해집니다.'}
      </p>
    </aside>
  );
}
