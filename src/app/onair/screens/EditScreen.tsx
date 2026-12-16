'use client';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { AlertTriangle, ArrowLeft, ArrowLeftRight, Check, Minus, Plus, Repeat, Send, X } from 'lucide-react';
import type { SceneId, SlotIndex } from '@/lib/onair/types';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { Sheet } from '../lib/Sheet';
import { SoundToggle } from '../ui';
import type { DeskClip, EditScreenProps } from './types';

/** 국장 카톡이 화면이 뜬 뒤 내려오는 시간(ms) */
const CHIEF_DELAY_MS = 900;
/** "방송 내보내기" 뒤 onAir 까지의 연출 시간(ms) */
const AIR_MS = 600;
const SLOTS = [0, 1, 2] as const;

type FxEvent = 'placed' | 'removed' | 'replaced' | 'swapped' | 'bait' | 'full';
interface Fx {
  seq: number;
  event: FxEvent;
  slot: number;
  /** swapped 일 때 함께 움직인 칸 */
  other: number;
}

const riskLevel = (r: number): 0 | 1 | 2 | 3 => (r <= 0 ? 0 : r < 0.3 ? 1 : r < 0.6 ? 2 : 3);

export function EditScreen({
  programTitle,
  tapeLabel,
  clips,
  timeline,
  tools,
  newTool,
  order,
  chief,
  risk,
  ready,
  feedback,
  onPlace,
  onRemove,
  onReplace,
  onSwap,
  onBait,
  onAir,
  onBack,
  soundOn,
  onToggleSound,
  reducedMotion,
}: EditScreenProps) {
  const [selId, setSelId] = useState<SceneId>(clips[0]?.id as SceneId);
  const [replacing, setReplacing] = useState(false);
  const [handled, setHandled] = useState(feedback?.seq ?? 0);
  const [fx, setFx] = useState<Fx | null>(null);
  const [sr, setSr] = useState('');
  const [sheet, setSheet] = useState(false);
  const [chiefIn, setChiefIn] = useState(reducedMotion);
  const [toolSeen, setToolSeen] = useState(false);
  const [airing, setAiring] = useState(false);

  const mainRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const airLock = useRef(false);
  const airTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSwap = useRef<[number, number] | null>(null);
  const wasReplacing = useRef(false);

  const clip: DeskClip | undefined = clips.find((c) => c.id === selId) ?? clips[0];
  const clipOf = (id: SceneId | null): DeskClip | undefined => (id ? clips.find((c) => c.id === id) : undefined);
  const filled = timeline.filter((s) => s.clipId !== null).length;
  const full = filled === 3;
  const clipSlot = clip ? clip.slot : null;
  const placed = clipSlot !== null;
  const baitOn = placed && timeline[clipSlot as number]?.bait === true;
  const locked = airing || sheet;

  // 새 신호(seq 가 바뀜) → 그 한 번만 반응. 이 화면이 열릴 때 이미 있던 신호는 무시
  if (feedback && feedback.seq !== handled) {
    setHandled(feedback.seq);
    const ev = feedback.event;
    const slot = feedback.slot ?? 0;
    const title = (id: SceneId | null) => clipOf(id)?.title ?? '';
    if (ev === 'placed' || ev === 'replaced') {
      setFx({ seq: feedback.seq, event: ev, slot, other: slot });
      setReplacing(false);
      setSr(`${title(timeline[slot]?.clipId ?? null)}, ${COPY.desk.onSlot(slot + 1)}`);
    } else if (ev === 'removed') {
      setFx({ seq: feedback.seq, event: ev, slot, other: slot });
      setSr(`${clip?.title ?? ''} ${COPY.desk.remove}`);
    } else if (ev === 'swapped') {
      const pair = pendingSwap.current ?? [Math.min(slot, 1), Math.min(slot, 1) + 1];
      pendingSwap.current = null;
      setFx({ seq: feedback.seq, event: ev, slot: Math.min(pair[0], pair[1]), other: Math.max(pair[0], pair[1]) });
      setSr(COPY.desk.swap(pair[0] + 1, pair[1] + 1));
    } else if (ev === 'bait') {
      setFx({ seq: feedback.seq, event: ev, slot, other: slot });
      setSr(`${COPY.desk.slotName(slot + 1)} ${COPY.desk.captionLabel} ${timeline[slot]?.bait ? COPY.desk.captionBait : COPY.desk.captionPlain}`);
    } else if (ev === 'full') {
      setFx({ seq: feedback.seq, event: ev, slot, other: slot });
      if (clip && clip.slot === null) setReplacing(true);
      setSr(COPY.desk.replaceAsk);
    }
  }

  // 선택이 바뀌면(또는 올라가면) 바꿔 넣기 모드는 끝
  const replaceValid = replacing && clip !== undefined && clip.slot === null && full;
  if (replacing && !replaceValid) setReplacing(false);

  // 국장 카톡: 화면이 뜬 뒤 약 0.9초 뒤 내려온다
  useEffect(() => {
    if (reducedMotion) {
      setChiefIn(true);
      return;
    }
    const t = setTimeout(() => setChiefIn(true), CHIEF_DELAY_MS);
    return () => clearTimeout(t);
  }, [reducedMotion]);

  // 연출이 끝나기 전에 화면이 사라지면 타이머를 거둔다
  useEffect(
    () => () => {
      if (airTimer.current) clearTimeout(airTimer.current);
    },
    [],
  );

  // 확인 시트·방송 연출 중에는 뒤 화면 조작 불가
  useLayoutEffect(() => {
    const el = mainRef.current as (HTMLDivElement & { inert: boolean }) | null;
    if (el) el.inert = locked;
  }, [locked]);

  // 바꿔 넣기 모드: 켜지면 첫 찬 칸으로 초점, Esc 로 취소, 끝나면 주 버튼으로
  useEffect(() => {
    if (replacing) {
      const first = SLOTS.find((i) => slotRefs.current[i]);
      if (first !== undefined) slotRefs.current[first]?.focus({ preventScroll: true });
      const k = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setReplacing(false);
      };
      window.addEventListener('keydown', k);
      wasReplacing.current = true;
      return () => window.removeEventListener('keydown', k);
    }
    if (wasReplacing.current) {
      wasReplacing.current = false;
      actionRef.current?.focus({ preventScroll: true });
    }
  }, [replacing]);

  const select = (id: SceneId) => {
    if (locked) return;
    setSelId(id);
    setReplacing(false);
  };

  const doAction = () => {
    if (locked || !clip) return;
    if (placed) onRemove(clip.id);
    else if (!full) onPlace(clip.id);
    else setReplacing(true);
  };

  const doSwap = (a: SlotIndex, b: SlotIndex) => {
    if (locked || !timeline[a].clipId || !timeline[b].clipId) return;
    pendingSwap.current = [a, b];
    onSwap(a, b);
  };

  const doAir = () => {
    if (!ready || airLock.current || locked) return;
    airLock.current = true;
    if (reducedMotion) {
      onAir();
      return;
    }
    setAiring(true);
    airTimer.current = setTimeout(() => {
      airTimer.current = null;
      onAir();
    }, AIR_MS);
  };

  const doBack = () => {
    if (locked) return;
    if (filled === 0) onBack();
    else setSheet(true);
  };

  const fxFor = (i: number): string => {
    if (!fx) return '';
    if (fx.event === 'swapped') return i === fx.slot ? 'is-swap-from-right' : i === fx.other ? 'is-swap-from-left' : '';
    if (fx.slot !== i) return '';
    return fx.event === 'placed' || fx.event === 'replaced' ? 'is-plug' : fx.event === 'removed' ? 'is-unplug' : fx.event === 'bait' ? 'is-bait' : '';
  };
  const fxKey = (i: number) => (fxFor(i) ? fx?.seq ?? 0 : 0);

  const monitorCaption = clip ? (tools === 2 && baitOn ? clip.bait : clip.line) : '';
  const mainLabel = placed ? COPY.desk.remove : full ? COPY.desk.replace : COPY.desk.place;
  const MainIcon = placed ? Minus : full ? Repeat : Plus;
  const showToolNote = newTool !== null && !toolSeen;
  const swapFresh = showToolNote && newTool === 'order';
  const capFresh = showToolNote && newTool === 'caption';
  const rl = risk === null ? 0 : riskLevel(risk);
  const clipCount = clips.length;
  const clipIndex = clip ? clips.findIndex((c) => c.id === clip.id) + 1 : 0;

  return (
    <div className="oap-screen oap-desk" data-screen="Edit">
      <div ref={mainRef} className="oap-desk-main">
        <header className="oap-desk-top">
          <button type="button" className="oap-icon-btn oap-icon-btn--back" aria-label={COPY.edit.back} onClick={doBack}>
            <ArrowLeft size={22} aria-hidden />
          </button>
          <span className="oap-show" aria-label={COPY.edit.head(programTitle, tapeLabel)}>
            <span className="oap-show-sub" aria-hidden>
              {programTitle}
            </span>
            <span aria-hidden>{tapeLabel}</span>
          </span>
          <SoundToggle on={soundOn} onToggle={onToggleSound} />
        </header>

        <div className="oap-desk-asks">
          <div className={`oap-order-line oap-order-line--${order.state} oap-desk-ask`}>
            <p className="oap-order-line-text">
              <span className="oap-sr">{COPY.order.sr(order.from, order.text)}</span>
              <span aria-hidden>
                <b>{order.from}</b> · {order.text}
              </span>
            </p>
            {order.state !== 'open' && (
              <span className="oap-order-tag" role="status">
                {order.state === 'met' && <Check size={14} aria-hidden />}
                {order.state === 'broken' && <AlertTriangle size={14} aria-hidden />}
                {COPY.order[order.state]}
              </span>
            )}
          </div>
          <div className="oap-desk-chiefslot">
            {chiefIn && (
              <div className={`oap-desk-chief${chief.kept ? ' is-kept' : ''}`}>
                <p className="oap-order-line-text">
                  <span className="oap-sr">{`${COPY.desk.chiefFrom}: ${chief.memo}`}</span>
                  <span aria-hidden>
                    <b>{COPY.desk.chiefFrom}</b> · {chief.memo}
                  </span>
                </p>
                {chief.kept && (
                  <span className="oap-order-tag" role="status">
                    <Check size={14} aria-hidden />
                    {COPY.desk.chiefBonus}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <section className="oap-desk-mon" aria-label={clip ? `${clip.time} ${clip.title}` : undefined}>
          <div className="oap-frame oap-desk-screen">
            {clip && (
              <div className="oap-desk-pic" key={clip.id} aria-hidden>
                <SceneArt id={clip.id} className="oap-fill" />
              </div>
            )}
            <div className="oap-desk-corners" aria-hidden />
            {clip && (
              <>
                <div className="oap-desk-tcrow">
                  <span className="oap-desk-tc" aria-hidden>
                    {clip.time}
                  </span>
                  <span className="oap-desk-idx" aria-hidden>
                    {clipIndex}/{clipCount}
                  </span>
                  {clip.chief && <span className="oap-desk-chip oap-desk-chip--chief">{COPY.desk.chiefTag}</span>}
                  <span className="oap-desk-spacer" />
                  {placed ? (
                    <span className="oap-desk-chip oap-desk-chip--slot">{COPY.desk.onSlot((clipSlot as number) + 1)}</span>
                  ) : filled === 0 ? (
                    <span className="oap-desk-hint">{COPY.desk.hint}</span>
                  ) : null}
                </div>
                <div className="oap-desk-cap" key={`${clip.id}-${baitOn ? 'b' : 'l'}`}>
                  <b className="oap-desk-cap-title">{clip.title}</b>
                  <span className="oap-desk-cap-line">
                    {monitorCaption}
                    {baitOn && tools === 2 && <i className="oap-desk-baitmark">{COPY.desk.captionBait}</i>}
                  </span>
                </div>
              </>
            )}
            {showToolNote && (
              <div className="oap-desk-note" role="status">
                <p>{newTool === 'order' ? COPY.desk.newToolOrder : COPY.desk.newToolCaption}</p>
                <button type="button" className="oap-desk-note-x" onClick={() => setToolSeen(true)}>
                  {COPY.desk.newToolClose}
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="oap-desk-act">
          {replacing ? (
            <button type="button" ref={actionRef} className="oap-btn oap-btn--ghost oap-desk-main-btn" onClick={() => setReplacing(false)}>
              <X size={16} aria-hidden /> {COPY.desk.replaceCancel}
            </button>
          ) : (
            <button type="button" ref={actionRef} className={`oap-btn oap-desk-main-btn ${placed ? 'oap-btn--ghost' : 'oap-btn--primary'}`} onClick={doAction}>
              <MainIcon size={16} aria-hidden /> {mainLabel}
            </button>
          )}
          {tools === 2 && placed && !replacing && (
            <div className={`oap-desk-cappick${capFresh ? ' is-fresh' : ''}`} role="radiogroup" aria-label={COPY.desk.captionLabel}>
              {([false, true] as const).map((b) => (
                <button
                  key={String(b)}
                  type="button"
                  role="radio"
                  aria-checked={baitOn === b}
                  className={`oap-desk-opt${baitOn === b ? ' is-on' : ''}`}
                  onClick={() => {
                    if (!locked && baitOn !== b) onBait(clipSlot as SlotIndex, b);
                  }}
                >
                  <i className="oap-desk-dot" aria-hidden />
                  {b ? COPY.desk.captionBait : COPY.desk.captionPlain}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="oap-desk-bin" role="group" aria-label={COPY.desk.bin}>
          {clips.map((c) => {
            const on = c.id === clip?.id;
            return (
              <button
                key={c.id}
                type="button"
                className={`oap-desk-cell${on ? ' is-sel' : ''}${c.slot !== null ? ' is-used' : ''}`}
                aria-pressed={on}
                aria-label={`${c.time} ${c.title}${c.slot !== null ? `, ${COPY.desk.onSlot(c.slot + 1)}` : ''}${c.chief ? `, ${COPY.desk.chiefTag}` : ''}`}
                onClick={() => select(c.id)}
              >
                <span className="oap-desk-cellart" aria-hidden>
                  <SceneArt id={c.id} className="oap-fill" />
                  {c.slot !== null && <b className="oap-desk-badge">{c.slot + 1}</b>}
                  {c.chief && <em className="oap-desk-ctag">{COPY.desk.chiefTag}</em>}
                </span>
                <span className="oap-desk-celltime" aria-hidden>
                  {c.time}
                </span>
              </button>
            );
          })}
        </div>

        <div className={`oap-desk-tl${fx?.event === 'full' ? ' is-shake' : ''}`} key={fx?.event === 'full' ? `s${fx.seq}` : 'tl'}>
          <div className="oap-desk-tlhead">
            {replacing ? (
              <span className="oap-desk-ask-pick" role="status">
                {COPY.desk.replaceAsk}
              </span>
            ) : (
              <>
                <span className="oap-desk-tllabel">{COPY.desk.timeline}</span>
                {tools === 0 && <span className="oap-desk-locked">{COPY.desk.orderLocked}</span>}
                {tools === 2 && risk !== null && <span className={`oap-desk-risk oap-desk-risk--${rl}`}>{COPY.desk.risk(Math.round(risk * 100))}</span>}
              </>
            )}
          </div>
          <div className={`oap-desk-slots${tools >= 1 ? ' has-swap' : ''}`} role="group" aria-label={COPY.desk.timeline}>
            {SLOTS.map((i) => {
              const slot = timeline[i];
              const c = clipOf(slot.clipId);
              const effect = fxFor(i);
              const body = c ? (
                <>
                  <span className="oap-desk-slotart" aria-hidden>
                    <span
                      className={`oap-desk-slotin ${effect}`}
                      key={`${c.id}-${fxKey(i)}`}
                      style={effect.startsWith('is-swap') ? ({ '--n': effect === 'is-swap-from-right' ? 1 : -1 } as CSSProperties) : undefined}
                    >
                      <SceneArt id={c.id} className="oap-fill" />
                    </span>
                    <b className="oap-desk-slotnum">{i + 1}</b>
                    {tools === 2 && slot.bait && (
                      <em className={`oap-desk-baittag${effect === 'is-bait' ? ' is-pop' : ''}`} key={`bt${fxKey(i)}`}>
                        {COPY.desk.captionBait}
                      </em>
                    )}
                  </span>
                  <span className="oap-desk-slottext" aria-hidden>
                    <span className="oap-desk-slottime">{c.time}</span>
                    <span className="oap-desk-slottitle">{c.title}</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="oap-desk-slotart oap-desk-slotart--empty" aria-hidden>
                    <b className="oap-desk-slotnum oap-desk-slotnum--big">{i + 1}</b>
                  </span>
                  <span className="oap-desk-slottext" aria-hidden>
                    <span className="oap-desk-slottitle">{COPY.desk.emptySlot}</span>
                  </span>
                </>
              );
              const cls = `oap-desk-slot${c && c.id === clip?.id ? ' is-sel' : ''}${effect === 'is-unplug' ? ' is-unplug' : ''}${replacing && c ? ' is-pick' : ''}${c ? '' : ' is-empty'}`;
              const swapBtn =
                tools >= 1 && i < 2 ? (
                  <button
                    key={`sw${i}`}
                    type="button"
                    className={`oap-desk-swap${swapFresh ? ' is-fresh' : ''}${timeline[i].clipId && timeline[i + 1].clipId ? '' : ' is-off'}`}
                    aria-label={COPY.desk.swap(i + 1, i + 2)}
                    aria-disabled={!(timeline[i].clipId && timeline[i + 1].clipId) || undefined}
                    onClick={() => doSwap(i as SlotIndex, (i + 1) as SlotIndex)}
                  >
                    <ArrowLeftRight size={16} aria-hidden />
                  </button>
                ) : null;
              return (
                <span className="oap-desk-slotwrap" key={i}>
                  {c ? (
                    <button
                      type="button"
                      ref={(el) => {
                        slotRefs.current[i] = el;
                      }}
                      className={cls}
                      aria-pressed={replacing ? undefined : c.id === clip?.id}
                      aria-label={`${COPY.desk.slotName(i + 1)}, ${c.time} ${c.title}${tools === 2 && slot.bait ? `, ${COPY.desk.captionBait}` : ''}${replacing ? `, ${COPY.desk.replace}` : ''}`}
                      onClick={() => {
                        if (locked) return;
                        if (replacing && clip) {
                          setReplacing(false);
                          onReplace(i as SlotIndex, clip.id);
                        } else {
                          setSelId(c.id);
                        }
                      }}
                    >
                      {body}
                    </button>
                  ) : (
                    <div className={cls} role="img" aria-label={`${COPY.desk.slotName(i + 1)}, ${COPY.desk.emptySlot}`}>
                      {body}
                    </div>
                  )}
                  {swapBtn}
                </span>
              );
            })}
          </div>
        </div>

        <button type="button" className={`oap-btn oap-desk-air${ready ? ' is-ready' : ' is-off'}`} aria-disabled={!ready || undefined} onClick={doAir}>
          {ready ? (
            <>
              <Send size={16} aria-hidden /> {COPY.desk.air}
            </>
          ) : (
            COPY.desk.airNeed(3 - filled)
          )}
        </button>
      </div>

      <p className="oap-sr" role="status" aria-live="polite">
        {sr}
      </p>

      {airing && (
        <div className="oap-desk-airing" role="status">
          <p>{COPY.desk.airing}</p>
          <i aria-hidden />
        </div>
      )}
      {sheet && (
        <Sheet
          message={COPY.desk.backAsk}
          confirmLabel={COPY.desk.backLeave}
          cancelLabel={COPY.desk.backStay}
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
