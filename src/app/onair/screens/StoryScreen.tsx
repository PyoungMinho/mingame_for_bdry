'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { usePrevWhileFading } from '../lib/useFade';
import { SoundToggle } from '../ui';
import type { StoryScreenProps } from './types';

/** finale: 마지막 줄 뒤 탭하면 화면이 이 시간 동안 꺼진 뒤 onDone(ms) */
const DARKEN_MS = 2200;

export function StoryScreen({ variant, cuts, lastHint, order, onBack, onDone, soundOn, onToggleSound, reducedMotion }: StoryScreenProps) {
  const finale = variant === 'finale';
  const [cut, setCut] = useState(0);
  const [shown, setShown] = useState(0);
  const [dark, setDark] = useState(false);
  const [orderShown, setOrderShown] = useState(false);
  const hasOrder = variant === 'tape' && Boolean(order);
  const prevCut = usePrevWhileFading(cut, finale ? 800 : 400);
  const c = cuts[Math.min(cut, cuts.length - 1)];

  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const darkTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (darkTimer.current) clearTimeout(darkTimer.current);
    },
    [],
  );

  /** 끝내기. 어떤 길로 와도 onDone 은 한 번 */
  const complete = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    onDoneRef.current();
  }, []);

  // 컷이 없으면 곧바로 끝
  useEffect(() => {
    if (cuts.length === 0) complete();
  }, [cuts.length, complete]);

  // 컷이 바뀌면 첫 줄이 잠시 뒤에 나온다(finale 는 더 천천히)
  useEffect(() => {
    setShown(0);
    const t = setTimeout(() => setShown(1), reducedMotion ? 0 : finale ? 900 : 320);
    return () => clearTimeout(t);
  }, [cut, reducedMotion, finale]);

  const finish = useCallback(() => {
    if (doneRef.current || dark) return;
    if (finale && !reducedMotion) {
      setDark(true);
      darkTimer.current = setTimeout(complete, DARKEN_MS + 60);
    } else complete();
  }, [finale, reducedMotion, dark, complete]);

  const advance = useCallback(() => {
    if (!c || dark || doneRef.current || shown === 0) return;
    if (shown < c.lines.length) setShown(shown + 1);
    else if (cut < cuts.length - 1) setCut(cut + 1);
    else if (hasOrder && !orderShown) setOrderShown(true);
    else finish();
  }, [c, dark, shown, cut, cuts.length, finish, hasOrder, orderShown]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [advance]);

  if (!c) return <div className="oap-screen" data-screen="Story" />;

  const total = cuts.length;
  const atEnd = shown >= c.lines.length && shown > 0;
  const isLastCut = cut >= total - 1;
  const hint = finale ? '' : isLastCut ? (hasOrder && !orderShown ? COPY.story.toOrder : lastHint) : COPY.story.next;
  const prev = prevCut !== null ? cuts[prevCut] : undefined;

  return (
    <div className={`oap-screen oap-intro${finale ? ' oap-intro--finale' : ''}`} data-screen="Story" data-variant={variant} onClick={advance}>
      {finale ? (
        <div className="oap-corner">
          <SoundToggle on={soundOn} onToggle={onToggleSound} faint />
        </div>
      ) : (
        <div className="oap-bar">
          {variant === 'intro' ? (
            <span className="oap-cutno" aria-label={COPY.story.cut(cut + 1, total)}>
              {cut + 1}
              <span> / {total}</span>
            </span>
          ) : (
            <button
              type="button"
              className="oap-icon-btn oap-icon-btn--back"
              aria-label={COPY.story.back}
              onClick={(e) => {
                e.stopPropagation();
                onBack?.();
              }}
            >
              <ArrowLeft size={22} aria-hidden />
            </button>
          )}
          <div className="oap-bar-r">
            {variant === 'intro' && (
              <button
                type="button"
                className="oap-btn oap-btn--ghost oap-btn--sm"
                onClick={(e) => {
                  e.stopPropagation();
                  complete();
                }}
              >
                {COPY.story.skip}
              </button>
            )}
            <SoundToggle on={soundOn} onToggle={onToggleSound} />
          </div>
        </div>
      )}
      <div className="oap-frame oap-intro-art">
        {prev && (
          <div className="oap-layer oap-xfade-out" key={`p${prevCut}`}>
            <SceneArt id={prev.art} text={prev.artText} className="oap-fill" />
          </div>
        )}
        <div className={`oap-layer ${finale ? 'oap-fade-slow' : 'oap-fade-in'}`} key={`c${cut}`}>
          <SceneArt id={c.art} text={c.artText} label={c.artText} className="oap-fill" />
        </div>
        <div className="oap-vignette" />
        {hasOrder && order && orderShown && (
          <div className="oap-order-note" role="status">
            <span className="oap-order-note-title">{COPY.story.orderTitle}</span>
            <b className="oap-order-note-from">{order.from}</b>
            <p className="oap-order-note-text">{order.text}</p>
          </div>
        )}
      </div>
      <div className="oap-intro-text" aria-live="polite">
        {c.speaker && <span className="oap-tag">{c.speaker}</span>}
        {c.lines.slice(0, shown).map((l, i) => (
          <p className={`oap-line oap-rise${finale ? ' oap-line--slow' : ''}`} key={`${cut}-${i}`}>
            {l}
          </p>
        ))}
      </div>
      <div className="oap-hint" aria-hidden>
        {atEnd && hint && (
          <span className="oap-hint-in">
            {hint}
            <ChevronRight size={16} />
          </span>
        )}
      </div>
      {dark && <div className="oap-blackout" aria-hidden />}
    </div>
  );
}
