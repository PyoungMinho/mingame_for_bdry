'use client';
import { useEffect, useRef, useState } from 'react';
import { speakRating } from '@/lib/onair';
import { SceneArt } from '../art';
import { COPY } from '../copy';
import { RollNumber } from '../lib/Roll';
import { usePrevWhileFading } from '../lib/useFade';
import type { AirScreenProps } from './types';

/** 컷 하나가 화면에 있는 시간(ms) */
export const CUT_MS = 3000;

/** 방송 화면. 컷 3개가 차례로, 컷마다 그림 · 자막 · 시청률(굴러 올라감) · 풍선 · 댓글. 탭으로 건너뛸 수 없다 */
export function AirScreen({ programTitle, cuts, onDone, reducedMotion }: AirScreenProps) {
  const [i, setI] = useState(0);
  const prev = usePrevWhileFading(i, 400);
  const [tenths, setTenths] = useState(0);
  const [balloon, setBalloon] = useState<{ text: string; tone: 'up' | 'down'; n: number } | null>(null);
  const [chat, setChat] = useState<{ t: string; n: number }[]>([]);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const cut = cuts[Math.min(i, cuts.length - 1)];

  useEffect(() => {
    const c = cuts[i];
    if (!c) {
      if (!doneRef.current) {
        doneRef.current = true;
        onDoneRef.current();
      }
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    at(300, () => {
      setTenths(c.ratingTenths);
      setBalloon(c.reason ? { text: c.reason.text, tone: c.reason.tone, n: i } : null);
    });
    c.comments.slice(0, 2).forEach((t, k) => at(950 + k * 800, () => setChat((list) => [...list, { t, n: i * 10 + k }].slice(-3))));
    at(CUT_MS, () => {
      if (i < cuts.length - 1) setI(i + 1);
      else if (!doneRef.current) {
        doneRef.current = true;
        onDoneRef.current();
      }
    });
    return () => timers.forEach(clearTimeout);
  }, [i, cuts]);

  if (!cut) return <div className="oap-screen oap-air" data-screen="Air" />;
  const prevCut = prev !== null ? cuts[prev] : undefined;

  return (
    <div className="oap-screen oap-air" data-screen="Air">
      <div className="oap-air-art">
        {prevCut && (
          <div className="oap-layer oap-xfade-out" key={`p${prev}`}>
            <SceneArt id={prevCut.sceneId} className="oap-fill" />
          </div>
        )}
        <div className="oap-layer oap-fade-in" key={`c${i}`}>
          <div className={`oap-layer${reducedMotion ? '' : ' oap-push'}`}>
            <SceneArt id={cut.sceneId} label={cut.title} className="oap-fill" />
          </div>
        </div>
        <div className="oap-vignette" />
        <div className="oap-air-top" />
        <div className="oap-air-bottom" />
        <div className="oap-onair">
          <i aria-hidden /> {COPY.air.onair}
        </div>
        <p className="oap-air-title">{programTitle}</p>
        <div className="oap-rating" aria-hidden>
          <small>{COPY.air.rating}</small>
          <b>
            <RollNumber value={tenths / 10} from={0} />
            <span>%</span>
          </b>
        </div>
        {balloon && (
          <span className={`oap-balloon${balloon.tone === 'down' ? ' oap-balloon--down' : ''}`} key={balloon.n} aria-hidden>
            {balloon.text}
          </span>
        )}
        <p className="oap-caption oap-fade-in" key={`cap${i}`} aria-hidden>
          <span>{cut.caption}</span>
        </p>
      </div>
      <p className="oap-sr" role="status" aria-live="polite" key={`sr${i}`}>
        {COPY.air.sr(i + 1, cut.title, cut.caption)} {speakRating(cut.ratingTenths)}
      </p>
      <ul className="oap-chat" aria-label={COPY.air.comments}>
        {chat.map((c, k) => (
          <li key={c.n} className={`oap-chat-i oap-rise${k < chat.length - 2 ? ' is-old' : ''}`}>
            {c.t}
          </li>
        ))}
      </ul>
    </div>
  );
}

