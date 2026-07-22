// 4단계 평가 버튼 묶음
import { RATE_KEYS, RATE_LABEL, RATE_LABEL_LONG, RATE_HINT } from '../data/movies';

export default function RateButtons({ onRate, withHint }: { onRate: (k: string) => void; withHint?: boolean }) {
  return (
    <>
      {RATE_KEYS.map(k => (
        <button key={k} onClick={() => onRate(k)}>
          {withHint ? RATE_LABEL_LONG[k] : RATE_LABEL[k]}
          {withHint && <small>{RATE_HINT[k]}</small>}
        </button>
      ))}
    </>
  );
}
