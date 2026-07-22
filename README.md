# CINEBULA — 내 취향이 만드는 성운

영화 취향을 3차원 색공간의 성운으로 시각화하는 서비스의 React 프로토타입.

## 실행

```bash
npm i
npm run dev      # 개발 서버
npm run build    # 프로덕션 빌드 → dist/
```

## 구조

```
src/
  main.tsx                  # 엔트리 (스타일 로드 + 마운트)
  styles/
    cinebula.css            # 디자인 시스템 전체 (다크 브루탈리스트 · 삼원색 판 어긋남)
    index.css               # fonts / tailwind / theme 파이프라인
  app/
    App.tsx                 # 앱 셸: 상태 · 게임 로직 · 뷰 조립
    data/movies.ts          # 영화 DB(66편 좌표) · 온보딩 라운드 · 가중치 · 엔진 상수
    engine/
      utils.ts              # 순수 유틸 (색 변환 · 투영 · 거리 · 난수)
      stats.ts              # 취향 통계 (구름 중심/폭 · 선명도 곡선 · 인사이트)
      nebula.ts             # 성운 엔진 (Eng 상태 · 스프라이트 · 렌더링 · 히트 테스트)
    components/
      Header.tsx Footer.tsx           # 셸 컴포넌트
      NebulaToolbar.tsx MiniPanel.tsx RateButtons.tsx   # 공용 부품
      OnboardingView.tsx              # 온보딩 (인트로 → 라운드 → 출발지 공개)
      UniverseView.tsx                # 우주(홈): 성운 히어로 + 리드아웃 + 공유 티켓
      ExploreView.tsx                 # 탐사: 추천/아카이빙 덱 + 빠른 검색 평가
      LogView.tsx                     # 기록: 평가 목록 · 왓치리스트 · 주변 필터
```

## 축 정의

- **휴머니티 R** `#E23C5D` — 실제 성운의 수소 방출선(348°)에서 추출
- **상상력 G** `#40C9AB` — 산소 방출선의 청록(167°)
- **온기 B** `#5492E8` — 젊은 별의 청백광(215°)
