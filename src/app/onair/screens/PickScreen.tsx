'use client';
/** 골라 넣기 — 장면 카드 격자에서 3장까지 골라 필름 칸에 넣는다. 이 화면만 스크롤. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { SoundToggle } from '../ui';
import type { PickScreenProps, SceneItem } from './types';

const MAX = 3;
const NOTE_MS = 2000;

const TEXT = {
  /** 출연자별 머리글 */
  group: (guest: string) => `${guest}의 하루`,
};

export function PickScreen({ branch, items, upcomingCount, picks, feedback, onToggle, onMake, soundOn, onToggleSound }: PickScreenProps) {
  const [note, setNote] = useState<{ k: number; text: string } | null>(null);
  const noteSeq = useRef(0);
  const seenSeq = useRef(feedback?.seq ?? 0); // 들어오기 전의 신호는 반응하지 않는다

  useEffect(() => {
    if (!feedback || feedback.seq === seenSeq.current) return;
    seenSeq.current = feedback.seq;
    const ev = feedback.event;
    if (ev.type === 'pick' && ev.result === 'limit') {
      noteSeq.current += 1;
      setNote({ k: noteSeq.current, text: COPY.pick.limit });
    }
  }, [feedback]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), NOTE_MS);
    return () => clearTimeout(t);
  }, [note]);

  // 출연자별 묶음(items 는 이미 출연자 순서). guest 가 바뀌는 자리에서 끊는다
  const groups = useMemo(() => {
    const out: { guest: string; items: SceneItem[] }[] = [];
    for (const it of items) {
      const g = out[out.length - 1];
      if (g && g.guest === it.guest) g.items.push(it);
      else out.push({ guest: it.guest, items: [it] });
    }
    return out;
  }, [items]);

  // 아래로 더 스크롤할 것이 있으면 아래 가장자리에 옅은 그라데이션
  const scrollRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const measure = () => {
    const el = scrollRef.current;
    if (!el) return;
    setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 8);
  };
  useEffect(measure, [items, upcomingCount]);

  const full = picks.length >= MAX;
  const none = picks.length === 0;
  const title = branch === 'aired' ? COPY.pick.titleAired : COPY.pick.titleUnaired;

  const make = () => {
    if (none) {
      noteSeq.current += 1;
      setNote({ k: noteSeq.current, text: COPY.pick.off });
      return;
    }
    onMake();
  };

  return (
    <div className="oap-screen oap-pick" data-screen="Pick">
      <header className="oap-pick-head">
        <div className="oap-pick-titles">
          <h1 className="oap-pick-title">{title}</h1>
          <p className="oap-pick-hint">{COPY.pick.hint}</p>
        </div>
        <span className="oap-pick-chip" aria-label={COPY.pick.chip(picks.length)}>
          {COPY.pick.chip(picks.length)}
        </span>
      </header>
      <div className="oap-pick-sound">
        <SoundToggle on={soundOn} onToggle={onToggleSound} faint />
      </div>

      {items.length === 0 ? (
        <div className="oap-pick-empty">
          <p>{COPY.pick.empty}</p>
          <button type="button" className="oap-btn oap-btn--ghost oap-pick-emptybtn" onClick={onMake}>
            {COPY.pick.emptyMake}
          </button>
        </div>
      ) : (
        <>
          <div className="oap-pick-wrap">
            <div className="oap-pick-scroll" ref={scrollRef} onScroll={measure}>
              {groups.map((g, gi) => (
                <section key={`${g.guest}-${gi}`} className="oap-pick-group" aria-label={TEXT.group(g.guest)}>
                  <h2 className="oap-pick-guest">{TEXT.group(g.guest)}</h2>
                  <ul className="oap-pick-grid">
                    {g.items.map((it) => {
                      const idx = picks.indexOf(it.view.id);
                      const on = idx >= 0;
                      return (
                        <li key={it.view.id}>
                          <button
                            type="button"
                            className={`oap-pick-card${on ? ' is-on' : ''}${full && !on ? ' is-dim' : ''}`}
                            aria-pressed={on}
                            onClick={() => onToggle(it.view.id)}
                          >
                            <span className="oap-pick-thumb">
                              <SceneArt id={it.view.id} className="oap-fill" />
                              {on && (
                                <span className="oap-pick-num" aria-hidden>
                                  {idx + 1}
                                </span>
                              )}
                            </span>
                            <span className="oap-pick-name">{it.view.title}</span>
                            <span className="oap-pick-meta">
                              {it.guest} · {it.view.time}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              {upcomingCount > 0 && <p className="oap-pick-upcoming">{COPY.pick.upcoming(upcomingCount)}</p>}
            </div>
            <div className={`oap-pick-fade${more ? ' is-on' : ''}`} aria-hidden />
          </div>
          <div className="oap-pick-bar">
            <div className="oap-pick-note" role="status" aria-live="polite">
              {note && <span key={note.k}>{note.text}</span>}
            </div>
            <div className="oap-pick-film" aria-hidden>
              {Array.from({ length: MAX }, (_, i) => {
                const id = picks[i];
                return (
                  <span key={i} className={`oap-pick-slot${id ? ' is-filled' : ''}`}>
                    {id && (
                      <>
                        <SceneArt id={id} className="oap-fill" />
                        <span className="oap-pick-slotnum">{i + 1}</span>
                      </>
                    )}
                  </span>
                );
              })}
            </div>
            <button
              type="button"
              className={`oap-btn oap-btn--primary oap-pick-make${none ? ' is-off' : ''}`}
              aria-disabled={none}
              onClick={make}
            >
              {COPY.pick.make}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
