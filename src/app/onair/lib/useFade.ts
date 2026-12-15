'use client';
import { useEffect, useState } from 'react';

/** 값이 바뀌면 이전 값을 ms 동안 돌려준다(겹쳐 넘어가기용). 그 뒤엔 null */
export function usePrevWhileFading<T>(value: T, ms = 400): T | null {
  const [s, setS] = useState<{ cur: T; prev: T | null }>({ cur: value, prev: null });
  if (s.cur !== value) setS({ cur: value, prev: s.cur });
  useEffect(() => {
    if (s.prev === null) return;
    const t = setTimeout(() => setS((x) => ({ ...x, prev: null })), ms);
    return () => clearTimeout(t);
  }, [s.prev, ms]);
  return s.prev;
}
