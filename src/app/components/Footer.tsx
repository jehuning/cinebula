// 하단 워드마크 푸터
import type { View } from '../data/movies';

export default function Footer({ goView }: { goView: (v: View) => void }) {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="foot-wordmark">CINE<br />BULA</div>
        <div className="foot-links">
          <div className="fcol">
            <span>PAGES</span>
            <button onClick={() => goView('home')}>우주</button>
            <button onClick={() => goView('explore')}>탐사</button>
            <button onClick={() => goView('log')}>기록</button>
          </div>
          <div className="fcol">
            <span>AXES</span>
            <button style={{ cursor: 'default', textDecoration: 'none' }}>휴머니티 R</button>
            <button style={{ cursor: 'default', textDecoration: 'none' }}>상상력 G</button>
            <button style={{ cursor: 'default', textDecoration: 'none' }}>온기 B</button>
          </div>
        </div>
      </div>
      <p className="foot-copy">©2026 CINEBULA — 내 취향이 만드는 성운</p>
    </footer>
  );
}
