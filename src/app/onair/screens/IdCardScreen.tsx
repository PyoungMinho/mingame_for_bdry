'use client';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { DEFAULT_NICKNAME, NICK_MAX, charCount, checkAge, checkNickname, formatIssued, initialOf } from '@/lib/onair';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { SoundToggle } from '../ui';
import type { IdCardScreenProps } from './types';

/** 새 고정 문구(나중에 copy.ts 로 옮긴다) */
/** 실물 사원증: 목걸이 줄 · 클립 · 방송국 이름 · 이니셜 원(얼굴 그림 없음) · 직함 · 부서 */
function Badge({ name, age, issuedOn, drop }: { name: string; age?: number; issuedOn?: string; drop?: boolean }) {
  const shown = name.trim() || DEFAULT_NICKNAME;
  return (
    <div className={`oap-badge-wrap${drop ? ' oap-badge-wrap--drop' : ''}`}>
      <div className="oap-strap" aria-hidden />
      <div className="oap-clip" aria-hidden />
      <div className="oap-badge" role="group" aria-label={COPY.idcard.badgeLabel}>
        <div className="oap-badge-head">
          <i aria-hidden />
          {COPY.idcard.cardCompany}
        </div>
        <div className="oap-badge-photo" aria-hidden>
          {initialOf(name, DEFAULT_NICKNAME)}
        </div>
        <p className="oap-badge-name">{shown}</p>
        <p className="oap-badge-role">{COPY.idcard.cardRole}</p>
        <p className="oap-badge-dept">{COPY.idcard.cardDept}</p>
        {age !== undefined && issuedOn !== undefined && (
          <p className="oap-badge-meta">
            <span>
              {age}
              {COPY.idcard.ageUnit}
            </span>
            <span>
              {COPY.idcard.cardIssued} {formatIssued(issuedOn)}
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

function Backdrop() {
  return (
    <div className="oap-layer" aria-hidden>
      <SceneArt id="station" className="oap-fill" />
      <div className="oap-id-dim" />
    </div>
  );
}

function IdForm({ prefill, onIssue }: Pick<IdCardScreenProps, 'prefill' | 'onIssue'>) {
  const [age, setAge] = useState(prefill.age === null ? '' : String(prefill.age));
  const [nick, setNick] = useState(prefill.nickname ?? '');
  const [touched, setTouched] = useState({ age: false, nick: false });
  const ageRef = useRef<HTMLInputElement>(null);
  const nickRef = useRef<HTMLInputElement>(null);
  const [kb, setKb] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const ageCheck = checkAge(age);
  const nickCheck = checkNickname(nick);
  const ageErr = touched.age && !ageCheck.ok ? (ageCheck.reason === 'range' ? COPY.idcard.errRange : COPY.idcard.errNumber) : null;
  const nickErr = touched.nick && !nickCheck.ok ? COPY.idcard.errNick : null;

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!ageCheck.ok) {
      setTouched({ age: true, nick: true });
      ageRef.current?.focus();
      return;
    }
    if (!nickCheck.ok) {
      setTouched({ age: true, nick: true });
      nickRef.current?.focus();
      return;
    }
    onIssue({ age: ageCheck.age, nickname: nickCheck.nickname });
  };

  // 한글 조합 중 Enter 는 제출이 아니다
  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === 'Enter' && e.nativeEvent.isComposing) e.preventDefault();
  };
  // 키보드가 올라와도 눌러야 할 칸·버튼이 가려지지 않게
  const reveal = (el: HTMLElement) => {
    window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 280);
  };
  // iOS 는 키보드가 올라와도 화면 높이가 그대로라, 가려진 만큼 아래 여백을 늘려 버튼까지 올릴 수 있게 한다
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    on();
    vv.addEventListener('resize', on);
    vv.addEventListener('scroll', on);
    return () => {
      vv.removeEventListener('resize', on);
      vv.removeEventListener('scroll', on);
    };
  }, []);
  useEffect(() => {
    const el = document.activeElement;
    if (kb > 0 && el instanceof HTMLElement && formRef.current?.contains(el)) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [kb]);

  return (
    <div className="oap-id-scroll" style={{ paddingBottom: 16 + kb }}>
      <div className="oap-id-inner">
        <Badge name={nick} />
        <p className="oap-id-lead">{COPY.idcard.lead}</p>
        <form ref={formRef} className="oap-id-form" onSubmit={submit} onKeyDown={onKeyDown} noValidate>
          <div className="oap-id-row">
            <div className="oap-field">
              <label htmlFor="oap-age">{COPY.idcard.ageLabel}</label>
              <div className="oap-input-wrap">
                <input
                  ref={ageRef}
                  id="oap-age"
                  className="oap-input oap-input--unit"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  enterKeyHint="next"
                  placeholder={COPY.idcard.agePlaceholder}
                  value={age}
                  aria-invalid={ageErr ? true : undefined}
                  aria-describedby={ageErr ? 'oap-age-err' : undefined}
                  onChange={(e) => setAge(e.target.value)}
                  onFocus={(e) => reveal(e.currentTarget)}
                  onBlur={() => age.trim() !== '' && setTouched((t) => ({ ...t, age: true }))}
                />
                <span className="oap-input-unit" aria-hidden>
                  {COPY.idcard.ageUnit}
                </span>
              </div>
              {ageErr && (
                <p className="oap-id-err" id="oap-age-err">
                  {ageErr}
                </p>
              )}
            </div>
            <div className="oap-field">
              <label htmlFor="oap-nick">{COPY.idcard.nickLabel}</label>
              <input
                ref={nickRef}
                id="oap-nick"
                className="oap-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                enterKeyHint="done"
                placeholder={COPY.idcard.nickPlaceholder}
                value={nick}
                aria-invalid={nickErr ? true : undefined}
                aria-describedby={nickErr ? 'oap-nick-err' : undefined}
                onChange={(e) => setNick(e.target.value)}
                onFocus={(e) => reveal(e.currentTarget)}
                onBlur={() => setTouched((t) => ({ ...t, nick: true }))}
              />
              {(nickErr || charCount(nick.trim()) > NICK_MAX - 2) && (
                <p className={nickErr ? 'oap-id-err' : 'oap-id-count'} id={nickErr ? 'oap-nick-err' : undefined}>
                  {nickErr ?? `${charCount(nick.trim())}/${NICK_MAX}`}
                </p>
              )}
            </div>
          </div>
          <p className="oap-id-note">{COPY.idcard.note}</p>
          <button type="submit" className="oap-btn oap-btn--primary" onFocus={(e) => reveal(e.currentTarget)}>
            {COPY.idcard.issue}
          </button>
        </form>
      </div>
    </div>
  );
}

function IdIssued({ season, onDone }: Pick<IdCardScreenProps, 'season' | 'onDone'>) {
  return (
    <div className="oap-id-scroll">
      <div className="oap-id-inner">
        <Badge name={season?.nickname ?? ''} age={season?.age} issuedOn={season?.issuedOn} drop />
        <div className="oap-id-form oap-id-after">
          <p className="oap-id-issued" role="status">
            {COPY.idcard.issuedTitle}
          </p>
          <button type="button" className="oap-btn oap-btn--primary" onClick={onDone}>
            {COPY.idcard.go}
          </button>
        </div>
      </div>
    </div>
  );
}

export function IdCardScreen({ mode, season, prefill, onIssue, onDone, soundOn, onToggleSound }: IdCardScreenProps) {
  return (
    <div className="oap-screen oap-id" data-screen="IdCard" data-mode={mode}>
      <Backdrop />
      <div className="oap-corner">
        <SoundToggle on={soundOn} onToggle={onToggleSound} />
      </div>
      {mode === 'form' ? <IdForm prefill={prefill} onIssue={onIssue} /> : <IdIssued season={season} onDone={onDone} />}
    </div>
  );
}
