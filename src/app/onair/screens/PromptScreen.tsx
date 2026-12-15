'use client';
/** 한 줄 — 어둠에서 한 줄이 아주 천천히 나타나고, 한참 뒤에야 흐린 버튼이 나온다. 그 전에는 눌러도 아무 일 없음. */
import { useEffect, useState } from 'react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { SoundToggle } from '../ui';
import type { PromptScreenProps } from './types';

const UNAIRED = { line: 600, btn: 4000 };
const AIRED = { bubbleOn: 600, bubbleOff: 3200, line: 3800, btn: 6000 };

export function PromptScreen({ branch, chiefAired, onNext, soundOn, onToggleSound }: PromptScreenProps) {
  const aired = branch === 'aired';
  const [bubble, setBubble] = useState<'idle' | 'on' | 'out'>('idle');
  const [line, setLine] = useState(false);
  const [btn, setBtn] = useState(false);

  useEffect(() => {
    const ts: ReturnType<typeof setTimeout>[] = [];
    if (aired) {
      ts.push(setTimeout(() => setBubble('on'), AIRED.bubbleOn));
      ts.push(setTimeout(() => setBubble('out'), AIRED.bubbleOff));
      ts.push(setTimeout(() => setLine(true), AIRED.line));
      ts.push(setTimeout(() => setBtn(true), AIRED.btn));
    } else {
      ts.push(setTimeout(() => setLine(true), UNAIRED.line));
      ts.push(setTimeout(() => setBtn(true), UNAIRED.btn));
    }
    return () => ts.forEach(clearTimeout);
  }, [aired]);

  return (
    <div className="oap-screen oap-prm" data-screen="Prompt">
      {aired && bubble !== 'idle' && (
        <div className={`oap-prm-chief${bubble === 'out' ? ' is-out' : ''}`} aria-hidden={bubble === 'out' ? true : undefined}>
          <div className="oap-avatar">
            <SceneArt id="chief" className="oap-fill" />
          </div>
          <div className="oap-bubble">
            <b>{COPY.prompt.chiefName}</b>
            <p>{chiefAired}</p>
          </div>
        </div>
      )}
      <div className="oap-prm-mid" aria-live="polite">
        {line && <p className="oap-prm-line">{aired ? COPY.prompt.lineAired : COPY.prompt.line}</p>}
      </div>
      {btn && (
        <button type="button" className="oap-prm-btn" onClick={onNext}>
          {aired ? COPY.prompt.buttonAired : COPY.prompt.button}
        </button>
      )}
      <div className="oap-prm-sound">
        <SoundToggle on={soundOn} onToggle={onToggleSound} faint />
      </div>
    </div>
  );
}
