'use client';
import { ChevronRight, Lock, Wrench, X } from 'lucide-react';
import { formatRating } from '@/lib/onair';
import type { ProgramRowModel } from '@/lib/onair/types';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { SoundToggle } from '../ui';
import type { ScheduleScreenProps, ToolLevel } from './types';

/** 막대가 보여 주는 시청률 범위(0.1% 단위): 0~40% */
const BAR_MAX_TENTHS = 400;

/** 칸 하나. open = 전체가 버튼 / locked = 눌러도 아무 일 없음 / done = 방송 완료 도장 + 시청률 */
function Tape({ row, index, onOpen }: { row: ProgramRowModel; index: number; onOpen: ScheduleScreenProps['onOpen'] }) {
  const { status } = row;
  const body = (
    <>
      <div className="oap-frame oap-cell-thumb">
        <SceneArt id={row.coverSceneId} className="oap-fill" />
        {status === 'locked' && (
          <div className="oap-tape-dim">
            <Lock size={20} aria-hidden />
          </div>
        )}
        {status === 'done' && <span className="oap-stamp oap-stamp--sm">{COPY.schedule.done}</span>}
      </div>
      <span className="oap-tape-sticker">{row.tapeLabel}</span>
      <p className="oap-cell-title">{row.title}</p>
      <div className="oap-cell-foot">
        <span className="oap-cell-age">{row.label}</span>
        {status === 'open' && (
          <span className="oap-tape-go oap-tape-go--sm">
            {COPY.schedule.open}
            <ChevronRight size={14} aria-hidden />
          </span>
        )}
        {status === 'locked' && <Lock size={14} className="oap-cell-lock" aria-hidden />}
        {status === 'done' && (
          <span className="oap-cell-rate">
            <small>{COPY.air.rating}</small> <b>{row.ratingTenths === null ? '' : `${formatRating(row.ratingTenths)}%`}</b>
          </span>
        )}
      </div>
    </>
  );
  const style = { animationDelay: `${120 + index * 70}ms` };
  const cls = `oap-cell oap-cell--${status} oap-rise`;
  if (status === 'open') {
    return (
      <li className="oap-cell-li">
        <button type="button" className={cls} style={style} onClick={() => onOpen(row.day)}>
          {body}
        </button>
      </li>
    );
  }
  if (status === 'locked') {
    return (
      <li className="oap-cell-li">
        <button type="button" className={cls} style={style} aria-disabled="true" onClick={(e) => e.preventDefault()}>
          {body}
        </button>
      </li>
    );
  }
  return (
    <li className="oap-cell-li">
      <div className={cls} style={style}>
        {body}
      </div>
    </li>
  );
}

/** 장비 칩 한 줄. 열린 것은 또렷하게, 잠긴 것은 흐리게 + 자물쇠 + "N편째부터" */
function GearRow({ tools }: { tools: ToolLevel }) {
  const gears = [
    { label: COPY.schedule.gearBasic, open: true, at: 0 },
    { label: COPY.schedule.gearOrder, open: tools >= 1, at: 3 },
    { label: COPY.schedule.gearCaption, open: tools >= 2, at: 5 },
  ];
  return (
    <ul className="oap-gear" aria-label={COPY.schedule.gear}>
      {gears.map((g) => (
        <li key={g.label} className={`oap-gear-chip${g.open ? ' is-open' : ' is-locked'}`}>
          {!g.open && <Lock size={11} aria-hidden />}
          <span>{g.label}</span>
          {!g.open && <small>{COPY.schedule.gearLockedAt(g.at)}</small>}
        </li>
      ))}
    </ul>
  );
}

export function ScheduleScreen({ dayLabel, rows, chiefFirst, week, rank, tools, toolNotice, storageNotice, onOpen, onDismissNotice, soundOn, onToggleSound }: ScheduleScreenProps) {
  const targetPct = Math.min(100, (week.targetTenths / BAR_MAX_TENTHS) * 100);
  const avg = week.avgTenths;
  const fillScale = avg === null ? 0 : Math.min(1, avg / BAR_MAX_TENTHS);
  const reached = avg !== null && avg >= week.targetTenths;
  const hasLocked = rows.some((r) => r.status === 'locked');
  return (
    <div className="oap-screen oap-sched" data-screen="Schedule">
      <div className="oap-corner">
        <SoundToggle on={soundOn} onToggle={onToggleSound} />
      </div>
      <header className="oap-sched-head oap-sched-head--v3 oap-fade-in">
        <div className="oap-sched-toprow">
          <p className="oap-sched-title">{COPY.schedule.title}</p>
          <span className="oap-rank-chip">{COPY.rank[rank]}</span>
        </div>
        <h1 className="oap-sched-lead oap-sched-lead--v3">{COPY.schedule.lead(dayLabel)}</h1>
        <GearRow tools={tools} />
        <p className="oap-goal">
          <span>{COPY.schedule.target(formatRating(week.targetTenths))}</span>
          <span className="oap-goal-now">{avg === null ? COPY.schedule.notYet : COPY.schedule.now(formatRating(avg), week.ratings.length)}</span>
        </p>
        <div className="oap-goalbar" aria-hidden>
          <div className={`oap-goalbar-fill${reached ? ' is-reached' : ''}`} style={{ transform: `scaleX(${fillScale})` }} />
          <i className="oap-goalbar-mark" style={{ left: `${targetPct}%` }} />
        </div>
      </header>
      {storageNotice && (
        <div className="oap-notice-band" role="status">
          <p>{COPY.schedule.storageNotice}</p>
          <button type="button" className="oap-icon-btn" aria-label={COPY.schedule.noticeClose} onClick={onDismissNotice}>
            <X size={18} aria-hidden />
          </button>
        </div>
      )}
      {chiefFirst && (
        <div className="oap-chief oap-sched-chief oap-sched-chief--v3 oap-rise">
          <div className="oap-avatar">
            <SceneArt id="chief" className="oap-fill" />
          </div>
          <div className="oap-bubble">
            <b>{COPY.schedule.chiefName}</b>
            <p>{chiefFirst}</p>
          </div>
        </div>
      )}
      {toolNotice && (
        <div className="oap-chief oap-sched-chief oap-sched-chief--v3 oap-rise">
          <div className="oap-avatar oap-avatar--icon oap-avatar--tech">
            <Wrench size={20} aria-hidden />
          </div>
          <div className="oap-bubble">
            <b>{toolNotice.from || COPY.schedule.techName}</b>
            <p>{toolNotice.text}</p>
          </div>
        </div>
      )}
      <ul className="oap-grid" aria-label={COPY.schedule.title}>
        {rows.map((row, i) => (
          <Tape key={row.day} row={row} index={i} onOpen={onOpen} />
        ))}
      </ul>
      {hasLocked && <p className="oap-grid-note">{COPY.schedule.locked}</p>}
    </div>
  );
}
