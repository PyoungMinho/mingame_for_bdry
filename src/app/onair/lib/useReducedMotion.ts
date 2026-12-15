'use client';

/**
 * 움직임 줄이기 설정(prefers-reduced-motion) 구독. 완성본 — 소유: 프론트팀장(수정 금지).
 * 부품과 화면 모두 이 훅만 쓴다(각자 matchMedia 를 따로 부르지 않는다).
 * 서버 렌더와 첫 렌더는 false, 마운트 뒤 실제 값.
 */
import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(QUERY);
    const on = () => setReduced(mq.matches);
    on();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', on);
      return () => mq.removeEventListener('change', on);
    }
    mq.addListener(on);
    return () => mq.removeListener(on);
  }, []);
  return reduced;
}
