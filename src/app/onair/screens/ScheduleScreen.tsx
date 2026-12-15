'use client';
import { ChevronRight, Lock, X } from 'lucide-react';
import { formatRating } from '@/lib/onair';
import type { ProgramRowModel } from '@/lib/onair/types';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { SoundToggle } from '../ui';
import type { ScheduleScreenProps } from './types';

/** 테이프 하나. open = 전체가 버튼 / locked = 눌러도 아무 일 없음 / done = 방송 완료 도장 + 시청률 */
function Tape({ row, index, onOpen }: { row: ProgramRowModel; index: number; onOpen: ScheduleScreenProps['onOpen'] }) {
  const { status } = row;
  const body = (
    <>
      <div className="oap-frame oap-tape-thumb">
        <SceneArt id={row.coverSceneId} className="oap-fill" />
        {status === 'locked' && (
          <div className="oap-tape-dim">
            <Lock size={22} aria-hidden />
          </div>
        )}
        {status === 'done' && <span className="oap-stamp">{COPY.schedule.done}</span>}
      </div>
      <div className="oap-tape-info">
        <span className="oap-tape-sticker">{row.tapeLabel}</span>
        <p className="oap-tape-title">{row.title}</p>
        <p className="oap-tape-label">{row.label}</p>
        <div className="oap-tape-status">
          {status === 'open' && (
            <span className="oap-tape-go">
              {COPY.schedule.open}
              <ChevronRight size={16} aria-hidden />
            </span>
          )}
          {status === 'locked' && (
            <span className="oap-tape-lock">
              <Lock size={14} aria-hidden />
              {COPY.schedule.locked}
            </span>
          )}
          {status === 'done' && (
            <span className="oap-tape-rate">
              <small>{COPY.air.rating}</small>{' '}
              <b>{row.ratingTenths === null ? '' : `${formatRating(row.ratingTenths)}%`}</b>
            </span>
          )}
        </div>
      </div>
    </>
  );
  const style = { animationDelay: `${120 + index * 90}ms` };
  const cls = `oap-tape oap-tape--${status} oap-rise`;
  if (status === 'open') {
    return (
      <li className="oap-tape-li">
        <button type="button" className={cls} style={style} onClick={() => onOpen(row.band)}>
          {body}
        </button>
      </li>
    );
  }
  if (status === 'locked') {
    return (
      <li className="oap-tape-li">
        <button type="button" className={cls} style={style} aria-disabled="true" onClick={(e) => e.preventDefault()}>
          {body}
        </button>
      </li>
    );
  }
  return (
    <li className="oap-tape-li">
      <div className={cls} style={style}>
        {body}
      </div>
    </li>
  );
}

export function ScheduleScreen({ weekday, rows, chiefFirst, doneCount, storageNotice, onOpen, onDismissNotice, soundOn, onToggleSound }: ScheduleScreenProps) {
  return (
    <div className="oap-screen oap-sched" data-screen="Schedule">
      <div className="oap-corner">
        <SoundToggle on={soundOn} onToggle={onToggleSound} />
      </div>
      <header className="oap-sched-head oap-fade-in">
        <p className="oap-sched-title">{COPY.schedule.title}</p>
        <h1 className="oap-sched-lead">{COPY.schedule.lead(weekday)}</h1>
        <p className="oap-sched-prog">{COPY.schedule.progress(doneCount)}</p>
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
        <div className="oap-chief oap-sched-chief oap-rise">
          <div className="oap-avatar">
            <SceneArt id="chief" className="oap-fill" />
          </div>
          <div className="oap-bubble">
            <b>{COPY.schedule.chiefName}</b>
            <p>{chiefFirst}</p>
          </div>
        </div>
      )}
      <ul className="oap-desk" aria-label={COPY.schedule.title}>
        {rows.map((row, i) => (
          <Tape key={row.band} row={row} index={i} onOpen={onOpen} />
        ))}
      </ul>
    </div>
  );
}
