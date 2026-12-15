'use client';

/**
 * 뒤로가기 가드(QA B13). 선례: src/app/gung/lib/useBackGuard.ts 를 복제(import 금지 — 게임끼리 묶지 않는다).
 *
 * 판 도중(enabled)에는 history 센티널 1개를 심어 두고, 안드로이드 하드웨어 뒤로가기·카톡 인앱 뒤로가기를
 * onBack(화면 안의 "←"과 같은 일, 또는 아무 일 없음)으로 바꾼다. 주소는 /onair 하나 그대로(라우터 이동 없음).
 * 뒤로가기가 센티널을 소비할 때마다 다시 심으므로, 판 도중에는 실수로 게임을 나가지 않는다.
 */
import { useEffect, useRef } from 'react';

export function useBackGuard(enabled: boolean, onBack: () => void): void {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    try {
      window.history.pushState({ air: 1 }, '');
    } catch {
      return;
    }
    const onPop = () => {
      onBackRef.current();
      try {
        window.history.pushState({ air: 1 }, '');
      } catch {
        /* 기록을 못 쌓는 환경 — 다음 뒤로가기는 그대로 나간다 */
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [enabled]);
}
