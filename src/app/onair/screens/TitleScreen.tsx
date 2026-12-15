'use client';
import { useState } from 'react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { Sheet } from '../lib/Sheet';
import { SoundToggle } from '../ui';
import type { TitleScreenProps } from './types';

/** 새 고정 문구(나중에 copy.ts 로 옮긴다) */
export function TitleScreen({ hasSave, saveSummary, corruptNotice, onStart, onResume, soundOn, onToggleSound }: TitleScreenProps) {
  const [sheet, setSheet] = useState(false);
  return (
    <div className="oap-screen oap-title">
      <div className="oap-title-art oap-fade-in">
        <SceneArt id="station" label={COPY.title.artLabel} className="oap-fill" />
        <div className="oap-vignette" />
        <div className="oap-title-fade" />
        <span className="oap-chip">{COPY.beta}</span>
      </div>
      <div className="oap-corner">
        <SoundToggle on={soundOn} onToggle={onToggleSound} />
      </div>
      <div className="oap-title-body">
        <h1 className="oap-h1 oap-rise" style={{ animationDelay: '120ms' }}>
          {COPY.game}
        </h1>
        <p className="oap-p oap-rise" style={{ animationDelay: '240ms' }}>
          {COPY.title.sub}
        </p>
        {corruptNotice && (
          <p className="oap-title-note oap-rise" role="status" style={{ animationDelay: '300ms' }}>
            {COPY.title.corrupt}
          </p>
        )}
        {hasSave && saveSummary && (
          <p className="oap-title-sum oap-rise" style={{ animationDelay: '320ms' }}>
            {saveSummary}
          </p>
        )}
        <button
          type="button"
          className="oap-btn oap-btn--primary oap-rise"
          style={{ animationDelay: '360ms' }}
          onClick={hasSave ? onResume : onStart}
        >
          {hasSave ? COPY.title.resume : COPY.title.start}
        </button>
        {hasSave && (
          <button type="button" className="oap-btn oap-btn--text oap-rise" style={{ animationDelay: '420ms' }} onClick={() => setSheet(true)}>
            {COPY.title.startOver}
          </button>
        )}
      </div>
      {sheet && (
        <Sheet
          message={COPY.title.startOverSheet}
          confirmLabel={COPY.title.startOverConfirm}
          cancelLabel={COPY.cancel}
          onConfirm={() => {
            setSheet(false);
            onStart();
          }}
          onCancel={() => setSheet(false)}
        />
      )}
    </div>
  );
}
