'use client';

import { useEffect, useRef } from 'react';
import { SECTION_BEATS, SEC_PER_BEAT } from '@/lib/hum/scene';
import type { Analysis, Melody } from '@/lib/hum/types';

export interface LivePoint {
  readonly sec: number;
  readonly midi: number;
}

interface Props {
  /** 녹음 중 점들. 배열을 그대로 두고 뒤에 붙이기만 하므로 ref 로 받는다 */
  readonly live?: React.MutableRefObject<LivePoint[]>;
  readonly result?: { analysis: Analysis; melody: Melody };
  /** 지금 위치(박). 없으면 선을 그리지 않는다 */
  readonly playhead?: () => number | null;
}

const GREY = '#94A3B8';
const ACCENT = '#2563EB';

/** 회색 선 = 부른 그대로, 파란 막대 = 악기가 연주할 음 */
export function PitchView({ live, result, playhead }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    let raf = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const x = (beat: number) => (beat / SECTION_BEATS) * w;
      for (let b = 0; b <= SECTION_BEATS; b++) {
        g.fillStyle = b % 4 === 0 ? '#CBD5E1' : '#EEF2F7';
        g.fillRect(Math.min(w - 1, Math.round(x(b))), 0, 1, h);
      }

      const pitches: number[] = [];
      if (result) {
        for (const v of result.analysis.track.midi) if (!Number.isNaN(v)) pitches.push(v);
        for (const n of result.melody.notes) pitches.push(n.midi - result.melody.transpose);
      } else {
        for (const p of live?.current ?? []) pitches.push(p.midi);
      }
      if (pitches.length) {
        const s = [...pitches].sort((a, b) => a - b);
        const lo = s[Math.floor(s.length * 0.02)]!;
        const hi = s[Math.min(s.length - 1, Math.floor(s.length * 0.98))]!;
        const mid = (lo + hi) / 2;
        const span = Math.max(12, hi - lo + 4);
        const y = (m: number) => h / 2 - ((m - mid) / span) * h;
        if (result) {
          const { analysis, melody } = result;
          g.fillStyle = ACCENT;
          for (const n of melody.notes) {
            g.beginPath();
            const box = [x(n.beat) + 1, y(n.midi - melody.transpose) - 5, Math.max(3, x(n.durBeat) - 2), 10] as const;
            if (typeof g.roundRect === 'function') g.roundRect(...box, 5);
            else g.rect(...box);
            g.fill();
          }
          for (const hit of melody.hits) {
            g.beginPath();
            g.arc(x(hit.beat) + 5, h - 12, 5, 0, Math.PI * 2);
            g.fill();
          }
          g.fillStyle = GREY;
          analysis.track.midi.forEach((m, i) => {
            if (Number.isNaN(m)) return;
            g.fillRect(x((i * analysis.track.hopSec + melody.shiftSec) / SEC_PER_BEAT), y(m) - 1, 1.6, 2);
          });
        } else {
          g.fillStyle = ACCENT;
          for (const p of live?.current ?? []) {
            g.beginPath();
            g.arc(x(p.sec / SEC_PER_BEAT), y(p.midi), 2.5, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      const at = playhead?.() ?? null;
      if (at !== null && at >= 0 && at <= SECTION_BEATS) {
        g.fillStyle = '#0F172A';
        g.fillRect(x(at), 0, 2, h);
      }
      if (playhead) raf = requestAnimationFrame(draw);
    };
    draw();
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [live, result, playhead]);

  return (
    <canvas
      ref={ref}
      className="h-40 w-full rounded-lg border border-slate-200 bg-white"
      role="img"
      aria-label={result ? '회색 선은 부른 음, 파란 막대는 악기가 연주할 음' : '지금 부르고 있는 음'}
    />
  );
}
