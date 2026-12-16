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
/** 세 컷 뒤 마지막 박자 하나(ms) */
export const BEAT_MS = 1800;
/** 흐름 풍선이 먼저 뜨고 컷의 이유 풍선이 이어지기까지(ms) */
export const FLOW_MS = 500;


/** 방송 화면. 컷 3개가 차례로, 컷마다 그림 · 자막 · 시청률(굴러 올라감) · 풍선 · 댓글. 탭으로 건너뛸 수 없다 */
export function AirScreen({ programTitle, cuts, endBeats, onDone, reducedMotion }: AirScreenProps) {
  const [i, setI] = useState(0);
  const prev = usePrevWhileFading(i, 400);
  const [tenths, setTenths] = useState(0);
  const [balloon, setBalloon] = useState<{ text: string; tone: 'up' | 'down'; n: number } | null>(null);
  const [chat, setChat] = useState<{ t: string; n: number }[]>([]);
  const [flowB, setFlowB] = useState<{ text: string; n: number; down: boolean } | null>(null);
  /** 마지막 박자 번호. null = 아직 컷 중 */
  const [beat, setBeat] = useState<number | null>(null);
  const doneRef = useRef(false);
  const beatsRef = useRef(endBeats);
  beatsRef.current = endBeats;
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
    const flow = c.flow;
    let reasonAt = 300;
    if (flow) {
      // 흐름이 먼저: 풍선이 뜨고 시청률이 그만큼 먼저 오른 뒤, 컷의 이유 풍선이 이어진다
      const before = i > 0 ? cuts[i - 1].ratingTenths : 0;
      // 흐름 값(cut.flowTenths: +30 / -20)만큼 먼저 움직인다. 0 아래로는 내려가지 않게
      const mid = Math.max(0, before + c.flowTenths);
      at(300, () => {
        setFlowB({ text: flow.text, n: i, down: flow.tone === 'down' });
        setBalloon(null);
        setTenths(mid);
      });
      reasonAt = 300 + FLOW_MS;
    } else {
      setFlowB(null);
    }
    at(reasonAt, () => {
      setTenths(c.ratingTenths);
      setBalloon(c.reason ? { text: c.reason.text, tone: c.reason.tone, n: i } : null);
    });
    c.comments.slice(0, 2).forEach((t, k) => at(950 + k * 800, () => setChat((list) => [...list, { t, n: i * 10 + k }].slice(-3))));
    at(CUT_MS, () => {
      if (i < cuts.length - 1) setI(i + 1);
      else setBeat(0);
    });
    return () => timers.forEach(clearTimeout);
  }, [i, cuts]);

  // 마지막 박자들(1~2개): 그림은 그대로, 풍선이 뜨고 시청률이 그 박자의 값으로 굴러간다. 마지막 박자 뒤 onDone 한 번
  useEffect(() => {
    if (beat === null) return;
    const b = beatsRef.current[beat];
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDoneRef.current();
    };
    if (!b) {
      finish();
      return;
    }
    const t1 = setTimeout(() => {
      setTenths(b.ratingTenths);
      setFlowB(null);
      setBalloon({ text: b.balloon.text, tone: b.balloon.tone, n: 99 + beat });
    }, 100);
    const t2 = setTimeout(() => {
      if (beat < beatsRef.current.length - 1) setBeat(beat + 1);
      else finish();
    }, BEAT_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [beat]);

  if (!cut) return <div className="oap-screen oap-air" data-screen="Air" />;
  const beatNow = beat !== null ? endBeats[beat] : undefined;
  // 두 번째 박자(낚시 결과)가 나쁜 소식이면 화면이 한 번 덜컹
  const shake = !reducedMotion && beat === 1 && beatNow?.balloon.tone === 'down';
  const prevCut = prev !== null ? cuts[prev] : undefined;

  return (
    <div className="oap-screen oap-air" data-screen="Air">
      <div className={`oap-air-art${shake ? ' oap-air-art--shake' : ''}`}>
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
        {flowB && (
          <span className={`oap-balloon oap-balloon--flow${flowB.down ? ' oap-balloon--flowdown' : ''}`} key={`f${flowB.n}`} aria-hidden>
            {flowB.text}
          </span>
        )}
        {balloon && (
          <span className={`oap-balloon${balloon.tone === 'down' ? ' oap-balloon--down' : ''}`} key={balloon.n} aria-hidden>
            {balloon.text}
          </span>
        )}
        {beat === null && (
          <p className="oap-caption oap-fade-in" key={`cap${i}`} aria-hidden>
            <span className={cut.bait ? 'oap-caption-bait' : undefined}>{cut.caption}</span>
            {cut.bait && <em className="oap-caption-tag">{COPY.desk.captionBait}</em>}
          </p>
        )}
      </div>
      <p className="oap-sr" role="status" aria-live="polite" key={beatNow ? `srb${beat}` : `sr${i}`}>
        {beatNow
          ? `${beatNow.balloon.text}. ${speakRating(beatNow.ratingTenths)}`
          : `${COPY.air.sr(i + 1, cut.title, cut.bait ? `${COPY.desk.captionBait}. ${cut.caption}` : cut.caption)}${cut.flow ? ` ${cut.flow.text}.` : ''} ${speakRating(cut.ratingTenths)}`}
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

