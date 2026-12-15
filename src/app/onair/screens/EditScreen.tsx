'use client';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { ArrowLeft, Plus, X } from 'lucide-react';
import type { SceneId, SceneView, SlotIndex } from '@/lib/onair/types';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { Clock } from '../lib/Roll';
import { Sheet } from '../lib/Sheet';
import { useDialog } from '../lib/useDialog';
import { SoundToggle } from '../ui';
import type { EditScreenProps } from './types';

/** 떠나는 카드가 화면에 남아 있는 시간(ms). 이 동안 버튼 입력은 무시한다 */
const MOVE_MS = 420;
const NOTICE_MS = 2200;
/** 국장 카톡 창이 카드가 바뀐 뒤 늦게 뜨는 시간(ms) */
const MEMO_DELAY_MS = 450;

type Mode = 'skip' | 'fly';
/** 지금 움직이는 "떠나는 카드". draft 는 이미 다음 장면이라 화면이 잠깐 붙잡아 그린다 */
interface Anim {
  key: number;
  sceneId: SceneId;
  mode: Mode;
  slot: SlotIndex | null;
}

function SceneCard({ view, artRef, exit }: { view: SceneView; artRef?: Ref<HTMLDivElement>; exit?: Mode }) {
  return (
    <>
      <div className={`oap-frame oap-edit-art${exit ? ` oap-art-exit--${exit}` : ''}`} ref={artRef}>
        <SceneArt id={view.id} label={`${view.time} ${view.title}`} className="oap-fill" />
        <div className="oap-vignette" />
      </div>
      <div className={`oap-edit-text${exit ? ' oap-text-exit' : ''}`}>
        <h2 className="oap-h2">{view.title}</h2>
        <p className="oap-line">{view.line}</p>
      </div>
    </>
  );
}

/** 떠나는 카드. fly 면 그려지기 전에 자기 그림 자리 → 그 칸 썸네일 자리까지의 거리를 잰다 */
function LeavingCard({ view, mode, slot, getThumb }: { view: SceneView; mode: Mode; slot: SlotIndex | null; getThumb: (slot: number) => HTMLElement | null }) {
  const artRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const art = artRef.current;
    const thumb = slot === null ? null : getThumb(slot);
    if (mode !== 'fly' || !art || !thumb) return;
    const a = art.getBoundingClientRect();
    const t = thumb.getBoundingClientRect();
    if (a.width === 0 || a.height === 0) return;
    art.style.setProperty('--fx', `${t.left - a.left}px`);
    art.style.setProperty('--fy', `${t.top - a.top}px`);
    art.style.setProperty('--fsx', `${t.width / a.width}`);
    art.style.setProperty('--fsy', `${t.height / a.height}`);
  }, [mode, slot, getThumb]);
  return (
    <div className="oap-card oap-card--exit" aria-hidden>
      <SceneCard view={view} artRef={artRef} exit={mode} />
    </div>
  );
}

/** 국장 카톡 창. 떠 있는 동안 초점은 이 안에 갇힌다 */
function Memo({ text, onAccept, onIgnore }: { text: string; onAccept: () => void; onIgnore: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  useDialog(ref, { initialFocus: () => firstRef.current, restoreFocus: false });
  return (
    <div className="oap-memo-wrap">
      <div ref={ref} className="oap-memo" role="dialog" aria-modal="true" aria-label={COPY.edit.memoFrom}>
        <div className="oap-memo-head">
          <div className="oap-avatar">
            <SceneArt id="chief" className="oap-fill" />
          </div>
          <div>
            <b>{COPY.edit.memoFrom}</b>
            <span>{COPY.edit.memoMeta}</span>
          </div>
        </div>
        <p className="oap-memo-text">{text}</p>
        <div className="oap-memo-actions">
          <button ref={firstRef} type="button" className="oap-btn oap-btn--ghost" onClick={onIgnore}>
            {COPY.edit.memoIgnore}
          </button>
          <button type="button" className="oap-btn oap-btn--ghost" onClick={onAccept}>
            {COPY.edit.memoAccept}
          </button>
        </div>
        <p className="oap-memo-hint">{COPY.edit.memoHint}</p>
      </div>
    </div>
  );
}

export function EditScreen({
  draft,
  views,
  programTitle,
  tapeLabel,
  chiefMemo,
  canPass,
  feedback,
  onKeep,
  onPass,
  onSwapInto,
  onChiefAccept,
  onChiefIgnore,
  onBack,
  soundOn,
  onToggleSound,
  reducedMotion,
}: EditScreenProps) {
  // 이 화면이 열릴 때 이미 있던 신호는 다시 반응하지 않는다
  const [handled, setHandled] = useState(feedback?.seq ?? 0);
  const [anim, setAnim] = useState<Anim | null>(null);
  const [enter, setEnter] = useState<'none' | Mode>('none');
  const [swap, setSwap] = useState(false);
  const [notice, setNotice] = useState<{ text: string; n: number } | null>(null);
  const [pop, setPop] = useState<{ slot: number; n: number } | null>(null);
  const [sr, setSr] = useState('');
  const [sheet, setSheet] = useState(false);
  const [memoReady, setMemoReady] = useState(false);

  const mainRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const thumbRefs = useRef<(HTMLDivElement | null)[]>([]);
  const getThumb = useCallback((slot: number) => thumbRefs.current[slot] ?? null, []);

  const titleOf = (id: SceneId) => views.get(id)?.title ?? '';

  // 새 신호(seq 가 바뀜) → 그 한 번만 반응. 렌더 중에 정해야 새 카드가 한 프레임도 먼저 보이지 않는다
  if (feedback && feedback.seq !== handled) {
    setHandled(feedback.seq);
    const ev = feedback.event;
    switch (ev.type) {
      case 'kept':
      case 'swapped':
      case 'chiefApplied': {
        setAnim({ key: feedback.seq, sceneId: ev.sceneId, mode: 'fly', slot: ev.slot });
        setEnter('fly');
        setSwap(false);
        setNotice(null);
        setPop({ slot: ev.slot, n: feedback.seq });
        const left = draft.slots.filter((s) => s === null).length;
        setSr(
          ev.type === 'kept'
            ? COPY.edit.srKept(ev.slot + 1, titleOf(ev.sceneId), left)
            : ev.type === 'swapped'
              ? COPY.edit.srSwapped(ev.slot + 1, titleOf(ev.sceneId), titleOf(ev.out))
              : COPY.edit.srChief(ev.slot + 1, titleOf(ev.sceneId)),
        );
        break;
      }
      case 'passed':
        setAnim({ key: feedback.seq, sceneId: ev.sceneId, mode: 'skip', slot: null });
        setEnter('skip');
        setSwap(false);
        setNotice(null);
        setSr(COPY.edit.srPassed(titleOf(ev.sceneId)));
        break;
      case 'full':
        setSwap(true);
        break;
      case 'mustKeep':
        setNotice({ text: COPY.edit.mustKeep, n: feedback.seq });
        break;
      default:
        break;
    }
  }

  const ended = draft.cursor >= draft.scenes.length;
  const memoShowing = draft.chief === 'showing' && !ended;
  const memoOpen = memoShowing && memoReady;
  const busy = anim !== null || memoShowing || sheet || ended;

  // 떠나는 카드를 거둔다
  useEffect(() => {
    if (!anim) return;
    const t = setTimeout(() => setAnim(null), MOVE_MS + 40);
    return () => clearTimeout(t);
  }, [anim]);

  // 안내 한 줄
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(t);
  }, [notice]);

  // 국장 카톡: 카드가 바뀐 뒤 늦게 뜬다
  useEffect(() => {
    if (!memoShowing) {
      setMemoReady(false);
      return;
    }
    const t = setTimeout(() => setMemoReady(true), reducedMotion ? 0 : MEMO_DELAY_MS);
    return () => clearTimeout(t);
  }, [memoShowing, reducedMotion]);

  // 카톡·확인 시트가 떠 있는 동안 뒤 화면은 조작 불가
  useLayoutEffect(() => {
    const el = mainRef.current as (HTMLDivElement & { inert: boolean }) | null;
    if (el) el.inert = memoShowing || sheet;
  }, [memoShowing, sheet]);

  // 카톡이 닫히면 초점을 "넣는다"로
  const wasMemo = useRef(false);
  useEffect(() => {
    if (wasMemo.current && !memoOpen) keepRef.current?.focus({ preventScroll: true });
    wasMemo.current = memoOpen;
  }, [memoOpen]);

  // "어느 장면과 바꿀까요?" 모드는 Esc 로 취소
  useEffect(() => {
    if (!swap) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSwap(false);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [swap]);

  const doKeep = () => {
    if (!busy) onKeep();
  };
  const doPass = () => {
    if (!busy) onPass();
  };
  const doSwapInto = (slot: SlotIndex) => {
    if (!busy) onSwapInto(slot);
  };

  const total = draft.scenes.length;
  const sceneId = ended ? undefined : draft.scenes[draft.cursor];
  const scene = sceneId ? views.get(sceneId) : undefined;
  const clockId = draft.scenes[Math.min(draft.cursor, total - 1)];
  const clockTime = clockId ? (views.get(clockId)?.time ?? '') : '';
  const leaving = anim ? views.get(anim.sceneId) : undefined;

  return (
    <div className="oap-screen oap-edit" data-screen="Edit">
      <div ref={mainRef} className="oap-edit-main">
        <header className="oap-edit-top">
          <button
            type="button"
            className="oap-icon-btn oap-icon-btn--back"
            aria-label={COPY.edit.back}
            aria-disabled={ended || undefined}
            onClick={() => {
              // 하루가 끝나 방송을 기다리는 동안은 닫는다(다 만든 편집을 실수로 버리지 않게)
              if (!ended) setSheet(true);
            }}
          >
            <ArrowLeft size={22} aria-hidden />
          </button>
          <Clock time={clockTime} />
          <span className="oap-show" aria-label={COPY.edit.head(programTitle, tapeLabel)}>
            <span className="oap-show-sub" aria-hidden>
              {programTitle}
            </span>
            <span aria-hidden>{tapeLabel}</span>
          </span>
          <SoundToggle on={soundOn} onToggle={onToggleSound} />
        </header>
        <div className="oap-dots" role="img" aria-label={COPY.edit.progress(Math.min(draft.cursor + 1, total), total)}>
          {draft.scenes.map((id, i) => (
            <i key={id} className={i === draft.cursor ? 'is-now' : i < draft.cursor ? 'is-past' : ''} />
          ))}
        </div>

        <div className="oap-stage">
          {anim && leaving && <LeavingCard key={`x${anim.key}`} view={leaving} mode={anim.mode} slot={anim.slot} getThumb={getThumb} />}
          {scene && (
            <div className={`oap-card oap-card--in-${enter}`} key={scene.id}>
              <SceneCard view={scene} />
            </div>
          )}
          {ended && (
            <p className="oap-edit-done" role="status">
              {COPY.edit.done}
            </p>
          )}
          {notice && (
            <p className="oap-notice" role="status" key={notice.n}>
              {notice.text}
            </p>
          )}
        </div>

        <div className="oap-slots" role="group" aria-label={COPY.edit.slotsLabel}>
          {([0, 1, 2] as const).map((i) => {
            const entry = draft.slots[i];
            const v = entry ? views.get(entry.sceneId) : undefined;
            const body = (
              <>
                <div
                  className="oap-thumb"
                  ref={(el) => {
                    thumbRefs.current[i] = el;
                  }}
                >
                  {v ? (
                    <div className={`oap-thumb-in${pop?.slot === i ? ' oap-clack' : ''}`} key={`${v.id}-${pop?.slot === i ? pop.n : 0}`}>
                      <SceneArt id={v.id} className="oap-fill" />
                    </div>
                  ) : (
                    <span className="oap-thumb-no">{i + 1}</span>
                  )}
                </div>
                <span className="oap-slot-t">{v ? v.title : COPY.edit.emptySlot}</span>
              </>
            );
            return swap && v ? (
              <button type="button" key={i} className="oap-slot oap-slot--pick" aria-label={COPY.edit.swapWith(v.title)} onClick={() => doSwapInto(i)}>
                {body}
              </button>
            ) : (
              <div key={i} className={`oap-slot${v ? '' : ' is-empty'}`}>
                {body}
              </div>
            );
          })}
        </div>

        {ended ? (
          <div className="oap-actions" aria-hidden />
        ) : swap ? (
          <div className="oap-actions oap-actions--swap">
            <p className="oap-ask" role="status">
              {COPY.edit.swapAsk}
            </p>
            <button type="button" className="oap-btn oap-btn--ghost" onClick={() => setSwap(false)}>
              <X size={16} aria-hidden /> {COPY.edit.swapCancel}
            </button>
          </div>
        ) : (
          <div className="oap-actions">
            <button type="button" className={`oap-btn oap-btn--ghost${canPass ? '' : ' is-off'}`} aria-disabled={!canPass} onClick={doPass}>
              {COPY.edit.pass}
            </button>
            <button ref={keepRef} type="button" className="oap-btn oap-btn--primary" onClick={doKeep}>
              <Plus size={16} aria-hidden /> {COPY.edit.keep}
            </button>
          </div>
        )}
      </div>

      <p className="oap-sr" role="status" aria-live="polite">
        {sr}
      </p>

      {memoOpen && <Memo text={chiefMemo} onAccept={onChiefAccept} onIgnore={onChiefIgnore} />}
      {sheet && (
        <Sheet
          message={COPY.edit.backSheet}
          confirmLabel={COPY.edit.backConfirm}
          cancelLabel={COPY.edit.backCancel}
          onConfirm={() => {
            setSheet(false);
            onBack();
          }}
          onCancel={() => setSheet(false)}
        />
      )}
    </div>
  );
}
