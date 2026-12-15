'use client';
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

/** 숫자가 굴러 올라간다(rAF 카운트). 움직임 줄이기에서는 즉시 */
export function RollNumber({ value, ms = 900, from }: { value: number; ms?: number; from?: number }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(from ?? value);
  const cur = useRef(from ?? value);
  useEffect(() => {
    if (reduced) {
      cur.current = value;
      setShown(value);
      return;
    }
    const a = cur.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      cur.current = a + (value - a) * e;
      setShown(cur.current);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms, reduced]);
  return <>{shown.toFixed(1)}</>;
}

/** 시각 숫자판: 바뀐 글자만 위로 넘어간다 */
export function Clock({ time }: { time: string }) {
  const [s, setS] = useState({ cur: time, prev: time });
  if (s.cur !== time) setS({ cur: time, prev: s.cur });
  useEffect(() => {
    if (s.prev === s.cur) return;
    const t = setTimeout(() => setS((x) => ({ ...x, prev: x.cur })), 460);
    return () => clearTimeout(t);
  }, [s.prev, s.cur]);
  return (
    <span className="oap-clock" role="img" aria-label={`지금 장면의 시각 ${time}`}>
      {time.split('').map((ch, i) =>
        s.prev[i] !== ch ? (
          <span className="oap-roll" key={`${i}-${ch}`} aria-hidden>
            <i className="oap-roll-out">{s.prev[i]}</i>
            <i className="oap-roll-in">{ch}</i>
          </span>
        ) : (
          <span key={`${i}-${ch}`} aria-hidden>{ch}</span>
        ),
      )}
    </span>
  );
}
