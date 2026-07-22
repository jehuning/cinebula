// 성운 카메라 툴바 — 줌/초기화
export default function NebulaToolbar({ mode, adjustZoom, resetCamera }:
  { mode: string; adjustZoom: (mode: string, delta: number) => void; resetCamera: () => void }) {
  return (
    <div className="nebula-toolbar">
      <span>드래그 회전 · 휠 확대/축소</span>
      <button onClick={() => adjustZoom(mode, -0.10)} aria-label="축소">−</button>
      <button onClick={resetCamera}>초기화</button>
      <button onClick={() => adjustZoom(mode, 0.10)} aria-label="확대">＋</button>
    </div>
  );
}
