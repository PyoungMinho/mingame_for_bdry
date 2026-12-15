'use client';
/** 아래에서 올라오는 확인 시트(타이틀 "새로 시작", 편집 ←). role=dialog, 초점 가둠(처음 초점은 취소), Esc = 취소 */
import { useRef } from 'react';
import { useDialog } from './useDialog';

export interface SheetProps {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function Sheet({ message, confirmLabel, cancelLabel, onConfirm, onCancel }: SheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useDialog(sheetRef, { initialFocus: () => cancelRef.current, onEscape: onCancel });
  return (
    <div className="oap-sheet-wrap">
      <div className="oap-sheet-scrim" aria-hidden onClick={onCancel} />
      <div ref={sheetRef} className="oap-sheet" role="dialog" aria-modal="true" aria-label={message}>
        <p className="oap-sheet-msg">{message}</p>
        <div className="oap-sheet-actions">
          <button ref={cancelRef} type="button" className="oap-btn oap-btn--ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className="oap-btn oap-btn--primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
