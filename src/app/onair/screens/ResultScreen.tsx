'use client';
import { useEffect, useRef, useState } from 'react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { RollNumber } from '../lib/Roll';
import type { ResultScreenProps } from './types';

/** 마지막 편: ON AIR 불이 꺼지는 시간 → 천천히 어두워지는 시간(ms) */
const OFF_MS = 800;
const DARKEN_MS = 2200;
/** 마지막 편이 아닐 때 짧게 어두워지는 시간(ms) */
const QUICK_MS = 500;

/** 화면이 뜬 뒤 "퇴근하기"를 받기 시작하기까지(ms). OnairApp 의 입력 무시 시간과 같다 */
const ARM_MS = 500;

/** 결과 카드. "퇴근하기" → (마지막 편이면 ON AIR 불 꺼짐 →) 어두워짐 → onLeave */
export function ResultScreen({ weekday, programTitle, tapeLabel, ratingTenths, chiefLine, aired, last, onLeave, reducedMotion }: ResultScreenProps) {
  const [step, setStep] = useState<'show' | 'off' | 'dark'>('show');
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
    return () => {
      list.forEach(clearTimeout);
      armedRef.current = false;
    };
  }, []);

  const leave = () => {
    if (step !== 'show' || leftRef.current || !armedRef.current) return;
    leftRef.current = true;
    const finish = () => onLeaveRef.current();
    if (reducedMotion) {
      setStep('dark');
      // 화면이 바뀐 직후 입력 무시 시간(OnairApp) 안에 onLeave 가 불리지 않게 짧은 경우와 같은 간격을 둔다
      timers.current.push(setTimeout(finish, QUICK_MS + 60));
    } else if (last) {
      setStep('off');
      timers.current.push(setTimeout(() => setStep('dark'), OFF_MS));
      timers.current.push(setTimeout(finish, OFF_MS + DARKEN_MS + 60));
    } else {
      setStep('dark');
      timers.current.push(setTimeout(finish, QUICK_MS + 60));
    }
  };

  const lit = step === 'show' || (step === 'dark' && !last);
  return (
    <div className="oap-screen oap-result" data-screen="Result">
      <div className="oap-result-card oap-rise">
        <div className={`oap-onair oap-onair--static${lit ? '' : ' is-off'}`}>
          <i aria-hidden /> {COPY.air.onair}
        </div>
        <p className="oap-result-head">
          <b>{programTitle}</b>
          {weekday} · {tapeLabel}
        </p>
        <p className="oap-result-label">{COPY.result.label}</p>
        <p className="oap-result-num">
          <RollNumber value={ratingTenths / 10} from={0} ms={1300} />
          <span>%</span>
        </p>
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
      {step === 'dark' && <div className={`oap-blackout${last ? '' : ' oap-blackout--quick'}`} aria-hidden />}
    </div>
  );
}
