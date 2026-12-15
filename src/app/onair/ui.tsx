'use client';
/**
 * 두 화면 묶음(본편·엔딩)이 함께 쓰는 작은 부품. 스타일은 onair.css 맨 아래 "공용 부품" 구역.
 * 여기에는 정말 공용인 것만 둔다 — 화면 전용 부품은 그 화면 파일 안에.
 */
import { Volume2, VolumeX } from 'lucide-react';
import { COPY } from './copy';

/** 소리 켜기/끄기(화면 오른쪽 위 구석에 놓는다). faint = 상영·한 줄 화면처럼 조용한 화면에서 더 흐리게 */
export function SoundToggle({ on, onToggle, faint }: { on: boolean; onToggle: () => void; faint?: boolean }) {
  return (
    <button
      type="button"
      className={`oap-sound${faint ? ' oap-sound--faint' : ''}`}
      aria-label={on ? COPY.sound.on : COPY.sound.off}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
    >
      {on ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
    </button>
  );
}
