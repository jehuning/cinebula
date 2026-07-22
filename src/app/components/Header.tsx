// 상단 헤더 — 로고 + 3색 칩 내비게이션
import type { View } from '../data/movies';

export default function Header({ view, navVisible, goView }:
  { view: View; navVisible: boolean; goView: (v: View) => void }) {
  return (
    <header>
      <div className="logo">CINE<b>BULA</b></div>
      <nav style={{ visibility: navVisible ? 'visible' : 'hidden' }}>
        {(['home', 'explore', 'log'] as View[]).map(v => (
          <button key={v} data-v={v} className={view === v ? 'on' : ''} onClick={() => goView(v)}>
            {v === 'home' ? '우주' : v === 'explore' ? '탐사' : '기록'}
          </button>
        ))}
      </nav>
    </header>
  );
}
