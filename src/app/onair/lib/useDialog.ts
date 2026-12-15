'use client';
/** 대화창(확인 시트·국장 카톡) 공통: 열릴 때 초점 이동 · Tab 가둠 · Esc · 닫힐 때 초점 복귀(끌 수 있음) */
import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const TABBABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export function useDialog(
  ref: RefObject<HTMLElement | null>,
  opts: { initialFocus: () => HTMLElement | null | undefined; onEscape?: () => void; restoreFocus?: boolean },
) {
  const latest = useRef(opts);
  latest.current = opts;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    latest.current.initialFocus()?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      const root = ref.current;
      if (!root) return;
      if (e.key === 'Escape' && latest.current.onEscape) {
        e.preventDefault();
        e.stopPropagation();
        latest.current.onEscape();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = Array.from(root.querySelectorAll<HTMLElement>(TABBABLE));
      if (list.length === 0) return;
      const idx = list.indexOf(document.activeElement as HTMLElement);
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey) {
        if (idx <= 0) {
          e.preventDefault();
          last.focus();
        }
      } else if (idx === -1 || idx === list.length - 1) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      if (latest.current.restoreFocus !== false && before && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, [ref]);
}
