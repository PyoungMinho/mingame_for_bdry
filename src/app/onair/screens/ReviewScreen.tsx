'use client';
/** 주간 시청률 회의 — 막대가 자라고, 숫자가 구르고, 도장이 쾅 찍힌 뒤 서류 한 장이 나온다. */
import { useEffect, useRef, useState } from 'react';
import { formatRating } from '@/lib/onair/format';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { RollNumber } from '../lib/Roll';
import { SoundToggle } from '../ui';
import type { ReviewScreenProps } from './types';

const TEXT = {
  /** 낭독기 한 문장 조각 */
  srAvg: (week: number, avg: string, target: string) => `${week}주차 평균 ${avg}퍼센트, 목표 ${target}퍼센트`,
  srRankChange: (before: string, after: string) => `${before}에서 ${after}로`,
  srRankSame: (rank: string) => `${rank} 그대로`,
  axisLabel: '시청률 막대그래프',
};

/** 시간표(ms). OnairApp 의 도장 소리(1400ms)와 맞춘다 */
const AVG_AT = 500;
const STAMP_AT = 1400;
const PAPER_AT = 1800; // 도장 + 0.4초
const BTN_AT = 2400;

/** 마지막 주: 어두워지는 시간. 아닌 주: 짧게 */
const DARKEN_MS = 2200;
/** OnairApp 이 화면이 바뀐 뒤 500ms 안의 주 버튼 콜백을 버린다 — 클릭 뒤 이 값 이상 기다렸다 부른다 */
const DONE_MIN_MS = 600;
/** 화면이 뜬 뒤 이 시간 동안은 버튼 탭을 받지 않는다 — 움직임 줄이기에서는 버튼이 처음부터 보여서,
 *  앞 화면(결과)의 "퇴근하기" 연타가 회의를 통째로 건너뛰는 것을 막는다(ResultScreen 의 ARM_MS 와 같은 뜻) */
const ARM_MS = 500;

/** 4판: 장비를 쓰면 한 편이 50% 가까이 나오고 2주차 목표가 40% 라, 축을 60% 까지 잡는다 */
const AXIS_MAX = 600; // 60.0%
const TICKS = [0, 20, 40, 60];

/** 단계: 0 시작 · 1 평균 구르기 · 2 도장 · 3 서류·국장 · 4 버튼 */
type Stage = 0 | 1 | 2 | 3 | 4;

export function ReviewScreen({ review, last, retry, retried, onRetry, onDone, soundOn, onToggleSound, reducedMotion }: ReviewScreenProps) {
  const [stage, setStage] = useState<Stage>(reducedMotion ? 4 : 0);
  const [leaving, setLeaving] = useState<false | 'long' | 'quick'>(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const doneRef = useRef(false);
  const lockedRef = useRef(false);
  const armedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const onRetryRef = useRef(onRetry);
  onRetryRef.current = onRetry;

  useEffect(() => {
    if (reducedMotion) {
      setStage(4);
      return;
    }
    const list: ReturnType<typeof setTimeout>[] = [
      setTimeout(() => setStage((s) => (s < 1 ? 1 : s)), AVG_AT),
      setTimeout(() => setStage((s) => (s < 2 ? 2 : s)), STAMP_AT),
      setTimeout(() => setStage((s) => (s < 3 ? 3 : s)), PAPER_AT),
      setTimeout(() => setStage(4), BTN_AT),
    ];
    return () => list.forEach(clearTimeout);
  }, [reducedMotion]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      armedRef.current = true;
    }, ARM_MS);
    return () => clearTimeout(t);
  }, []);

  /** kind 'done' = 넘어가기/다음 주/퇴근(마지막 주는 긴 암전) · 'retry' = 재편집(마지막 주여도 짧게) */
  const leave = (kind: 'done' | 'retry') => {
    if (lockedRef.current || stage < 4 || !armedRef.current) return;
    lockedRef.current = true;
    setLeaving(kind === 'done' && last && !reducedMotion ? 'long' : 'quick');
    const wait = kind === 'retry' || reducedMotion || !last ? DONE_MIN_MS : DARKEN_MS + 60;
    timers.current.push(
      setTimeout(() => {
        if (doneRef.current) return;
        doneRef.current = true;
        (kind === 'retry' ? onRetryRef : onDoneRef).current();
      }, wait),
    );
  };

  const targetText = formatRating(review.targetTenths);
  const avgText = formatRating(review.avgTenths);
  const rankChanged = review.rankBefore !== review.rankAfter;
  const before = COPY.rank[review.rankBefore];
  const after = COPY.rank[review.rankAfter];
  const rankLine = rankChanged ? COPY.review.rankChange(before, after) : COPY.review.rankSame(before);
  const srRank = rankChanged ? TEXT.srRankChange(before, after) : TEXT.srRankSame(before);
  const verdict = review.pass ? COPY.review.pass : COPY.review.fail;
  const srLine = `${TEXT.srAvg(review.week + 1, avgText, targetText)}, ${verdict}, ${srRank}`;

  /** 다시 편집할 편(이름표와 시청률이 retry 와 같은 막대) — 한 번만 짚는다 */
  const retryDay = retry ? review.rows.find((r) => r.tapeLabel === retry.tapeLabel && r.ratingTenths === retry.ratingTenths)?.day ?? null : null;
  const isRetryRow = (row: { day: string }) => retryDay !== null && row.day === retryDay;

  const show = (n: Stage) => stage >= n;

  return (
    <div className={`oap-screen oap-rev${review.pass ? ' is-pass' : ' is-fail'}${retry ? ' has-retry' : ''}`} data-screen="Review">
      <header className="oap-rev-head">
        <h1 className="oap-rev-title">{COPY.review.title(review.week + 1)}</h1>
      </header>
      <div className="oap-rev-sound">
        <SoundToggle on={soundOn} onToggle={onToggleSound} faint />
      </div>
      <p className="oap-rev-sr" role="status">
        {show(2) ? srLine : ''}
      </p>

      <div className={`oap-rev-main${stage === 2 ? ' is-thump' : ''}`}>
        <section className="oap-rev-chart" aria-label={TEXT.axisLabel}>
          <p className="oap-rev-legend" aria-hidden>
            <i />
            {COPY.review.target(targetText)}
          </p>
          <div className="oap-rev-plotwrap">
            <div className="oap-rev-plot">
              {TICKS.map((t) => (
                <span key={t} className="oap-rev-grid" style={{ bottom: `${(t * 10 * 100) / AXIS_MAX}%` }} aria-hidden>
                  <em>{t}</em>
                </span>
              ))}
              <span className="oap-rev-target" style={{ bottom: `${Math.min(100, (review.targetTenths * 100) / AXIS_MAX)}%` }} aria-hidden />
              <ul className="oap-rev-cols">
                {review.rows.map((row, i) => {
                  const h = Math.min(100, Math.max(0, (row.ratingTenths * 100) / AXIS_MAX));
                  const hit = row.ratingTenths >= review.targetTenths;
                  return (
                    <li key={row.day} className="oap-rev-col">
                      <span
                        className={`oap-rev-bar${hit ? ' is-hit' : ' is-miss'}${isRetryRow(row) ? ' is-retry' : ''}`}
                        style={{ height: `${h}%`, animationDelay: `${200 + i * 250}ms` }}
                      />
                      <span className="oap-rev-val" style={{ bottom: `calc(${h}% + 2px)`, animationDelay: `${600 + i * 250}ms` }}>
                        {formatRating(row.ratingTenths)}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <ul className="oap-rev-labels">
              {review.rows.map((row) => (
                <li key={row.day}>
                  <b>{row.weekday}</b>
                  <span>{row.tapeLabel}</span>
                  {retried !== null && row.day === retried && <em className="oap-rev-retried">{COPY.review.retriedMark}</em>}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="oap-rev-avgrow">
          <div className="oap-rev-avg">
            <span className="oap-rev-avglabel">{COPY.review.avg}</span>
            <p className="oap-rev-avgnum">
              {reducedMotion ? avgText : show(1) ? <RollNumber value={review.avgTenths / 10} from={0} ms={STAMP_AT - AVG_AT} /> : '0.0'}
              <span>%</span>
            </p>
          </div>
          {show(2) && (
            <div className={`oap-rev-stamp ${review.pass ? 'is-pass' : 'is-fail'}`} aria-hidden>
              {verdict}
            </div>
          )}
        </div>

        <div className={`oap-rev-slot${review.pass ? '' : ' is-fail'}`}>
          <article className={`oap-rev-paper ${show(3) ? 'is-in' : 'is-wait'}`}>
            <h2>{review.pass ? COPY.review.paperPass : COPY.review.paperFail}</h2>
            {!review.pass && <p className="oap-rev-body">{COPY.review.failBody}</p>}
            <p className="oap-rev-rank">{rankLine}</p>
          </article>
        </div>

        <div className={`oap-chief oap-rev-chief ${show(3) ? 'is-in' : 'is-wait'}`}>
          <div className="oap-avatar">
            <SceneArt id="chief" className="oap-fill" />
          </div>
          <div className="oap-bubble">
            <b>{COPY.review.chiefName}</b>
            <p>{review.chiefLine}</p>
          </div>
        </div>
        {review.nextTargetTenths !== null && (
          <p className={`oap-rev-next ${show(3) ? 'is-in' : 'is-wait'}`}>{COPY.review.next(formatRating(review.nextTargetTenths))}</p>
        )}
      </div>

      <div className={`oap-rev-foot${retry ? ' has-retry' : ''}`}>
        {show(4) && retry && (
          <>
            <p className="oap-rev-retrynote">{COPY.review.retryNote}</p>
            <button type="button" className="oap-btn oap-btn--primary oap-rev-btn" onClick={() => leave('retry')} disabled={!!leaving}>
              {COPY.review.retry(retry.tapeLabel)}
            </button>
            <button type="button" className="oap-btn oap-btn--ghost oap-rev-btn oap-rev-skip" onClick={() => leave('done')} disabled={!!leaving}>
              {COPY.review.skip}
            </button>
          </>
        )}
        {show(4) && !retry && (
          <button type="button" className="oap-btn oap-btn--primary oap-rev-btn" onClick={() => leave('done')} disabled={!!leaving}>
            {last ? COPY.review.leave : COPY.review.toNextWeek}
          </button>
        )}
      </div>
      {leaving && <div className={`oap-blackout${leaving === 'long' ? '' : ' oap-blackout--quick'}`} aria-hidden />}
    </div>
  );
}
