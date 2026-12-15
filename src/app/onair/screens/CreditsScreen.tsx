'use client';
/** 크레딧 — 캡처해서 간직하는 한 장. 스크롤 없이 한 화면 안에 전부. */
import { useEffect, useState } from 'react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { SoundToggle } from '../ui';
import type { CreditsScreenProps } from './types';

const BTN_MS = 2800;
const STEP_S = 0.2;
const START_S = 0.3;

export function CreditsScreen({ credits, hostLine, onNewSeason, soundOn, onToggleSound, reducedMotion }: CreditsScreenProps) {
  const [btn, setBtn] = useState(false);
  useEffect(() => {
    if (reducedMotion) {
      setBtn(true);
      return;
    }
    const t = setTimeout(() => setBtn(true), BTN_MS);
    return () => clearTimeout(t);
  }, [reducedMotion]);

  const d = (i: number) => ({ animationDelay: `${(START_S + i * STEP_S).toFixed(1)}s` });
  const { scenes } = credits;

  return (
    <div className="oap-screen oap-cred" data-screen="Credits">
      <div className="oap-cred-edge" aria-hidden />
      <div className="oap-cred-sound">
        <SoundToggle on={soundOn} onToggle={onToggleSound} faint />
      </div>

      <div className="oap-cred-body">
        <p className="oap-cred-show oap-cred-in" style={d(0)}>
          {credits.show}
        </p>
        <h1 className="oap-cred-heading oap-cred-in" style={d(1)}>
          {credits.heading}
        </h1>
        <span className="oap-cred-rule oap-cred-in" style={d(1)} aria-hidden />

        {scenes.length > 0 ? (
          <ul className="oap-cred-strip oap-cred-in" style={d(2)}>
            {scenes.map((sc) => (
              <li key={sc.id} className="oap-cred-cell">
                <span className="oap-cred-frame">
                  <SceneArt id={sc.id} className="oap-fill" />
                </span>
                <span className="oap-cred-cap">{sc.title}</span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="oap-cred-void oap-cred-in" style={d(2)} aria-hidden />
        )}

        <dl className="oap-cred-roles oap-cred-in" style={d(3)}>
          {credits.roles.map((r) => (
            <div className="oap-cred-role" key={r.label}>
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>

        <p className="oap-cred-closing oap-cred-in" style={d(4)}>
          {credits.closing}
        </p>
        {hostLine && (
          <p className="oap-cred-host oap-cred-in" style={d(5)}>
            {hostLine}
          </p>
        )}
      </div>

      <div className="oap-cred-foot">
        {btn && (
          <button type="button" className="oap-cred-btn" onClick={onNewSeason}>
            {COPY.credits.newSeason}
          </button>
        )}
      </div>
    </div>
  );
}
