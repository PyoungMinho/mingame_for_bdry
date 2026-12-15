'use client';
/**
 * 상영 — 미방송분. 어둠 → 자막 → 장면이 한 장씩. 숫자·댓글·버튼·진행 표시 없음.
 * 소리는 내지 않는다(음악 시작 신호만 onMusicStart 로 알린다).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { SoundToggle } from '../ui';
import { usePrevWhileFading } from '../lib/useFade';
import type { SceneItem, ScreeningScreenProps } from './types';

const DARK_MS = 1000;
const CAPTION_MS = 2000;
const SCENE_MS = 3200;
const MIN_TAP_MS = 700;
const XFADE_MS = 1200;

type Step =
  | { k: 'dark' }
  | { k: 'cap'; text: string }
  | { k: 'scene'; part: number; item: SceneItem; n: number; total: number };

function buildSteps(parts: ScreeningScreenProps['parts']): Step[] {
  const real = parts.filter((p) => p.items.length > 0);
  const total = real.reduce((a, p) => a + p.items.length, 0);
  const out: Step[] = [];
  let n = 0;
  real.forEach((p, pi) => {
    out.push({ k: 'dark' }, { k: 'cap', text: p.caption });
    p.items.forEach((item) => {
      n += 1;
      out.push({ k: 'scene', part: pi, item, n, total });
    });
  });
  return out;
}

function SceneLayer({ step, fading, kind }: { step: Extract<Step, { k: 'scene' }>; fading: boolean; kind: 'cur' | 'prev' }) {
  const { item, part } = step;
  return (
    <div className={`oap-scr-scene${kind === 'prev' ? ' is-out' : ' is-in'}`} aria-hidden={kind === 'prev' ? true : undefined}>
      <p className="oap-scr-tape">
        {item.guest} · {item.view.time}
      </p>
      <div className={`oap-scr-art${part > 0 ? ' oap-scr-art--later' : ''}`}>
        <div className={`oap-layer${fading ? '' : ' oap-scr-zoom'}`}>
          <SceneArt id={item.view.id} label={item.view.title} className="oap-fill" />
        </div>
        <div className="oap-vignette" />
        <div className="oap-scr-melt" />
      </div>
      <div className="oap-scr-text">
        <h2 className="oap-h2">{item.view.title}</h2>
        <p className="oap-line">{item.view.line}</p>
      </div>
    </div>
  );
}

export function ScreeningScreen({ parts, onMusicStart, onDone, soundOn, onToggleSound, reducedMotion }: ScreeningScreenProps) {
  const steps = useMemo(() => buildSteps(parts), [parts]);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const [step, setStep] = useState(0);
  const prevStep = usePrevWhileFading(step, XFADE_MS);

  const onMusicRef = useRef(onMusicStart);
  const onDoneRef = useRef(onDone);
  onMusicRef.current = onMusicStart;
  onDoneRef.current = onDone;
  const musicFired = useRef(false);
  const doneFired = useRef(false);
  const tapReady = useRef(false);

  const finish = useCallback(() => {
    if (doneFired.current) return;
    doneFired.current = true;
    onDoneRef.current();
  }, []);

  useEffect(() => {
    const list = stepsRef.current;
    if (list.length === 0) {
      finish();
      return;
    }
    const s = list[step];
    if (!s) return;
    // 장면이 뜬 뒤 MIN_TAP_MS 동안은 탭을 받지 않는다(연타로 날아가지 않게)
    tapReady.current = false;
    const arm = setTimeout(() => {
      tapReady.current = true;
    }, MIN_TAP_MS);
    if (s.k === 'scene' && !musicFired.current) {
      musicFired.current = true;
      onMusicRef.current();
    }
    const ms = s.k === 'dark' ? DARK_MS : s.k === 'cap' ? CAPTION_MS : SCENE_MS;
    const t = setTimeout(() => {
      if (step >= list.length - 1) finish();
      else setStep(step + 1);
    }, ms);
    return () => {
      clearTimeout(t);
      clearTimeout(arm);
    };
  }, [step, steps.length, finish]);

  const next = useCallback(() => {
    const list = stepsRef.current;
    const s = list[step];
    if (!s || s.k !== 'scene' || doneFired.current) return;
    if (!tapReady.current) return;
    if (step >= list.length - 1) finish();
    else setStep(step + 1);
  }, [step, finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowRight') return;
      const el = e.target as HTMLElement | null;
      if (el && el.closest && el.closest('button')) return; // 소리 버튼 등에서 누른 키는 그 버튼의 일
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next]);

  const cur = steps[step];
  const prev = prevStep !== null && !reducedMotion ? steps[prevStep] : undefined;
  const srText = cur?.k === 'scene' ? COPY.screening.sr(cur.n, cur.total, cur.item.view.title, cur.item.view.line) : cur?.k === 'cap' ? cur.text : '';

  return (
    <div className={`oap-screen oap-scr${cur?.k === 'scene' ? ' is-tappable' : ''}`} data-screen="Screening" onClick={next}>
      <div className="oap-scr-sr" aria-live="polite" role="status">
        {srText}
      </div>
      <div className="oap-scr-stage">
        {prev && prev.k === 'scene' && <SceneLayer key={`s${prevStep}`} step={prev} fading={reducedMotion} kind="prev" />}
        {cur?.k === 'scene' && <SceneLayer key={`s${step}`} step={cur} fading={reducedMotion} kind="cur" />}
        {cur?.k === 'cap' && (
          <p className="oap-scr-cap" key={`c${step}`} aria-hidden>
            {cur.text}
          </p>
        )}
      </div>
      <div className="oap-scr-sound">
        <SoundToggle on={soundOn} onToggle={onToggleSound} faint />
      </div>
    </div>
  );
}
