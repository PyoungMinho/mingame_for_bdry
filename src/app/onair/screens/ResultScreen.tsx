'use client';
import { useEffect, useRef, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { RollNumber } from '../lib/Roll';
import type { ResultScreenProps } from './types';

/** "퇴근하기" 뒤 어두워지는 시간(ms) */
const QUICK_MS = 500;
/** 방송 뒤 문자가 내려오기까지(ms) */
const REACTION_MS = 1600;

/** 화면이 뜬 뒤 "퇴근하기"를 받기 시작하기까지(ms). OnairApp 의 입력 무시 시간과 같다 */
const ARM_MS = 500;

/** 결과 카드. 시청률 → 작은 줄들(주문·흐름·자막) → (잠시 뒤) 방송 뒤 문자 카드. "퇴근하기" → 짧게 어두워짐 → onLeave */
export function ResultScreen({ dayLabel, programTitle, tapeLabel, ratingTenths, chiefLine, aired, notes, retry, reaction, onLeave, reducedMotion }: ResultScreenProps) {
  const [step, setStep] = useState<'show' | 'dark'>('show');
  const [reactionOn, setReactionOn] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const leftRef = useRef(false);
  /** 화면이 뜬 직후에는 "퇴근하기"를 받지 않는다(꺼진 모양으로 바꾸지는 않는다) */
  const armedRef = useRef(false);
  const onLeaveRef = useRef(onLeave);
  onLeaveRef.current = onLeave;
  useEffect(() => {
    const list = timers.current;
    // 방송은 건너뛸 수 없어 화면을 두드리던 손이 결과가 뜨는 순간 버튼을 누르기 쉽다 — 시청률과 국장 한마디가 스쳐 지나가지 않게
    list.push(
      setTimeout(() => {
        armedRef.current = true;
      }, ARM_MS),
    );
    list.push(setTimeout(() => setReactionOn(true), reducedMotion ? 0 : REACTION_MS));
    return () => {
      list.forEach(clearTimeout);
      armedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const leave = () => {
    if (step !== 'show' || leftRef.current || !armedRef.current) return;
    leftRef.current = true;
    // OnairApp 의 입력 무시 시간 안에 onLeave 가 불리지 않게 어두워지는 시간보다 조금 더 기다린다
    setStep('dark');
    timers.current.push(setTimeout(() => onLeaveRef.current(), QUICK_MS + 60));
  };

  return (
    <div className="oap-screen oap-result" data-screen="Result">
      <div className="oap-result-card oap-rise">
        <div className={`oap-onair oap-onair--static`}>
          <i aria-hidden /> {COPY.air.onair}
        </div>
        <p className="oap-result-head">
          <b>
            {programTitle}
            {retry && <span className="oap-retry-mark">{COPY.result.retryMark}</span>}
          </b>
          {dayLabel} · {tapeLabel}
        </p>
        <p className="oap-result-label">{COPY.result.label}</p>
        <p className="oap-result-num">
          <RollNumber value={ratingTenths / 10} from={0} ms={1300} />
          <span>%</span>
        </p>
        {notes.length > 0 && (
          <ul className="oap-result-notes">
            {notes.map((n) => (
              <li key={n.label} className="oap-result-order">
                <i className={n.good ? 'is-met' : ''} aria-hidden />
                <span>{n.label}</span>
                <b>{n.text}</b>
              </li>
            ))}
          </ul>
        )}
        <ul className="oap-result-thumbs" aria-label={COPY.result.aired}>
          {aired.map((v) => (
            <li key={v.id} className="oap-result-thumb">
              <div className="oap-thumb">
                <div className="oap-thumb-in">
                  <SceneArt id={v.id} label={v.title} className="oap-fill" />
                </div>
              </div>
              <span>{v.time}</span>
            </li>
          ))}
        </ul>
        <div className="oap-chief">
          <div className="oap-avatar">
            <SceneArt id="chief" className="oap-fill" />
          </div>
          <div className="oap-bubble">
            <b>{COPY.result.chiefName}</b>
            <p>{chiefLine}</p>
          </div>
        </div>
      </div>
      <button type="button" className="oap-btn oap-btn--primary oap-result-btn" onClick={leave} disabled={step !== 'show'}>
        {COPY.result.leave}
      </button>
      {reactionOn && (
        <div className="oap-reaction-wrap">
          <div className="oap-memo oap-reaction" role="status">
            <div className="oap-memo-head">
              <div className="oap-avatar oap-avatar--icon">
                <MessageSquare size={20} aria-hidden />
              </div>
              <div>
                <b>{reaction.from}</b>
                <span>{COPY.result.reactionMeta}</span>
              </div>
            </div>
            <p className="oap-memo-text oap-reaction-text">{reaction.text}</p>
          </div>
        </div>
      )}
      {step === 'dark' && <div className="oap-blackout oap-blackout--quick" aria-hidden />}
    </div>
  );
}
