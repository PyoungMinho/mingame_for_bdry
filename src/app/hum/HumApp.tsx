'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Mic as MicIcon, Play, RotateCcw, Square } from 'lucide-react';
import { buildScore } from '@/lib/hum/arrange';
import { DEMO_TAKES, renderDemo } from '@/lib/hum/demo';
import { fitToSection } from '@/lib/hum/melody';
import { analyzeHum, detectOnce } from '@/lib/hum/pitch';
import {
  INSTRUMENT_NAME, LEAD_SECTIONS, SECTIONS, SECTION_BEATS, SECTION_SEC, SEC_PER_BEAT, SITUATION, TOTAL_BEATS, beatToSec,
} from '@/lib/hum/scene';
import type { Analysis, Melody } from '@/lib/hum/types';
import { audioMode, micErrorMessage, openMic, recordSection, wake, type Mic, type RecordHandle } from './audio/recorder';
import { renderScore } from './audio/render';
import { SAMPLE_BASE, loadSamples } from './audio/samples';
import { keepAwake } from './audio/awake';
import { saveWav } from './audio/wav';
import { PitchView, type LivePoint } from './PitchView';

interface Clip {
  readonly buffer: AudioBuffer;
  /** 몇 초 뒤에 시작할지 */
  readonly at: number;
  /** 버퍼의 어디부터 틀지(초) */
  readonly from?: number;
  readonly gain?: number;
  readonly dur?: number;
}

interface Take {
  readonly pcm: Float32Array;
  readonly sampleRate: number;
  readonly analysis: Analysis;
  readonly melody: Melody;
}

type Phase = 'intro' | 'record' | 'show';
type RecordState = 'idle' | 'counting' | 'recording' | 'reading' | 'review';

/** 악기로 바뀌기 전, 날것의 콧노래를 한꺼번에 들려주는 길이 */
const RAW_SEC = 8 * SEC_PER_BEAT;
const GAP_SEC = 0.9;

const PRIMARY =
  'inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-base font-semibold text-white hover:bg-blue-700 disabled:bg-slate-300';
const SECONDARY =
  'inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-base font-medium text-slate-800 hover:bg-slate-50 disabled:text-slate-400';

const LINK = 'inline-flex min-h-11 items-center text-sm font-medium text-slate-600 underline-offset-4 hover:underline disabled:text-slate-400';

/** 브라우저가 준 영어 오류는 보여 주지 않는다 */
const messageOf = (e: unknown, fallback: string) =>
  micErrorMessage(e) ?? (e instanceof Error && /[가-힣]/.test(e.message) ? e.message : fallback);

/** 무거운 계산 전에 화면을 한 번 그리게 한다 */
const paint = () => new Promise<void>((r) => setTimeout(r, 30));

function toTake(pcm: Float32Array, sampleRate: number, index: number): Take {
  const analysis = analyzeHum(pcm, sampleRate);
  return { pcm, sampleRate, analysis, melody: fitToSection(analysis, LEAD_SECTIONS[index]!) };
}

function rawBuffer(ctx: AudioContext, take: Take): AudioBuffer {
  const buf = ctx.createBuffer(1, take.pcm.length, take.sampleRate);
  let peak = 1e-4;
  for (const v of take.pcm) peak = Math.max(peak, Math.abs(v));
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (take.pcm[i]! / peak) * 0.7;
  return buf;
}

export function HumApp() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [index, setIndex] = useState(0);
  const [takes, setTakes] = useState<(Take | null)[]>([null, null, null, null]);
  const [earphones, setEarphones] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [song, setSong] = useState<AudioBuffer | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  /** 지금 곡이 어떤 녹음으로 만든 것인지. 그 뒤로 다시 부른 게 있으면 새로 만든다 */
  const [songTakes, setSongTakes] = useState<readonly (Take | null)[] | null>(null);

  const ctxRef = useRef<AudioContext | null>(null);
  const micRef = useRef<Mic | null>(null);
  const playing = useRef<AudioBufferSourceNode[]>([]);
  const mounted = useRef(true);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const introTitle = useRef<HTMLHeadingElement>(null);
  const visited = useRef(false);

  const audio = useCallback(() => {
    ctxRef.current ??= new AudioContext();
    if (ctxRef.current.state !== 'running') void ctxRef.current.resume().catch(() => {});
    return ctxRef.current;
  }, []);

  const stopAll = useCallback(() => {
    for (const s of playing.current) {
      s.onended = null;
      try {
        s.stop();
      } catch {
        /* 이미 멈춤 */
      }
    }
    playing.current = [];
  }, []);

  const play = useCallback(
    (list: readonly Clip[]) => {
      stopAll();
      const ctx = audio();
      const t0 = ctx.currentTime + 0.12;
      for (const p of list) {
        const s = ctx.createBufferSource();
        s.buffer = p.buffer;
        const g = ctx.createGain();
        g.gain.value = p.gain ?? 1;
        if (p.dur !== undefined) {
          g.gain.setValueAtTime(p.gain ?? 1, t0 + p.at + p.dur - 0.12);
          g.gain.linearRampToValueAtTime(0, t0 + p.at + p.dur);
        }
        s.connect(g).connect(ctx.destination);
        s.start(t0 + p.at, p.from ?? 0, p.dur);
        playing.current.push(s);
      }
      return t0;
    },
    [audio, stopAll],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopAll();
      micRef.current?.close();
      micRef.current = null;
      void ctxRef.current?.close();
      ctxRef.current = null;
    };
  }, [stopAll]);

  // 처음 들어왔을 때는 두고, 다른 화면에서 돌아왔을 때만 제목으로 초점을 옮긴다
  useEffect(() => {
    if (phase !== 'intro') visited.current = true;
    else if (visited.current) introTitle.current?.focus();
  }, [phase]);

  // 폰에서는 안내가 화면 아래에 가려질 수 있어 보이는 곳까지 올린다
  useEffect(() => {
    if (error) errorBox.current?.scrollIntoView?.({ block: 'nearest' });
  }, [error]);

  // 부른 게 있는데 새로고침하거나 뒤로 가면 한 번 묻는다
  const unsaved = !isDemo && phase !== 'intro' && takes.some(Boolean);
  useEffect(() => {
    if (!unsaved) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [unsaved]);

  const closeMic = useCallback(() => {
    micRef.current?.close();
    micRef.current = null;
  }, []);

  /** 켜져 있으면 그대로, 꺼졌거나 빠졌으면 새로 연다 */
  const getMic = useCallback(async (): Promise<Mic> => {
    if (micRef.current?.alive()) return micRef.current;
    closeMic();
    const mic = await openMic(audio());
    if (!mounted.current) {
      mic.close();
      throw new DOMException('취소', 'AbortError');
    }
    micRef.current = mic;
    return mic;
  }, [audio, closeMic]);

  const run = useCallback(async (label: string, job: () => Promise<void>) => {
    setError(null);
    setBusy(label);
    try {
      await job();
    } catch (e) {
      setError(messageOf(e, '문제가 생겼어요. 다시 눌러 주세요.'));
    } finally {
      setBusy(null);
    }
  }, []);

  const prepare = useCallback(
    () => loadSamples((d, t) => setBusy(`악기 소리를 받는 중이에요 (${d}/${t})`)),
    [],
  );

  const makeSong = useCallback(
    async (list: readonly (Take | null)[]) => {
      const bank = await prepare();
      setBusy('편곡하는 중이에요');
      await paint();
      const buf = await renderScore(buildScore(list.map((t) => t?.melody ?? null)), bank);
      if (!mounted.current) return;
      setSong(buf);
      setSongTakes(list);
      setPhase('show');
      closeMic();
      if (process.env.NODE_ENV !== 'production') {
        Object.assign(window, { __hum: { takes: list, song: buf, bank, buildScore, renderScore, analyzeHum } });
      }
    },
    [prepare, closeMic],
  );

  const start = () =>
    run('마이크를 켜는 중이에요', async () => {
      await getMic();
      // 악기 소리는 부르는 동안 뒤에서 받아 둔다. 못 받으면 들어 볼 때 다시 받는다
      loadSamples().catch(() => {});
      setIsDemo(false);
      setSong(null);
      setSongTakes(null);
      setTakes([null, null, null, null]);
      setIndex(0);
      setPhase('record');
    });

  const demo = () =>
    run('악기 소리를 받는 중이에요', async () => {
      audioMode('playback');
      audio();
      const list: Take[] = [];
      for (const [i, d] of DEMO_TAKES.entries()) {
        await paint();
        list.push(toTake(renderDemo(d), 44100, i));
      }
      setTakes(list);
      setIsDemo(true);
      await makeSong(list);
    });

  const restart = () => {
    stopAll();
    setSong(null);
    setError(null);
    closeMic();
    setPhase('intro');
  };

  const redo = (i: number) =>
    run('마이크를 켜는 중이에요', async () => {
      stopAll();
      await getMic();
      setIndex(i);
      setPhase('record');
    });

  const leave = () => {
    if (!songTakes && takes.some(Boolean) && !window.confirm('지금까지 부른 게 사라져요. 그만둘까요?')) return;
    stopAll();
    setError(null);
    if (!songTakes) restart();
    else if (songTakes === takes) {
      closeMic();
      setPhase('show');
    } else void run('편곡하는 중이에요', () => makeSong(takes));
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 break-keep px-5 py-10 text-slate-900">
      {phase === 'intro' && (
        <>
          <header className="space-y-2">
            <p className="text-sm font-medium text-slate-500">콧노래 영화음악 · 시험판</p>
            <h1 ref={introTitle} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none">
              {SITUATION}
            </h1>
            <p className="text-slate-600">장면마다 어울리는 음을 흥얼거리면, 악기로 바꿔서 1분짜리 영화음악으로 만들어요.</p>
          </header>
          <ol className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {SECTIONS.map((s, i) => (
              <li key={s.caption} className="flex items-center gap-4 px-4 py-3">
                <span className="w-5 text-sm text-slate-500">{i + 1}</span>
                <span className="flex-1 font-medium">{s.caption}</span>
                <span className="text-sm text-slate-500">{s.instrument ? INSTRUMENT_NAME[s.instrument] : '다 같이 (자동)'}</span>
              </li>
            ))}
          </ol>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 bg-white p-4">
            <input type="checkbox" className="mt-1 h-5 w-5 accent-blue-600" checked={earphones} onChange={(e) => setEarphones(e.target.checked)} />
            <span>
              <span className="block font-medium">이어폰을 꼈어요</span>
              <span className="block text-sm text-slate-500">반주를 들으면서 부를 수 있어요. 없으면 박자 소리만 작게 들려요.</span>
            </span>
          </label>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={PRIMARY} onClick={start} disabled={!!busy}>
              <MicIcon size={18} aria-hidden /> 부르러 가기
            </button>
            <button type="button" className={SECONDARY} onClick={demo} disabled={!!busy}>
              <Play size={18} aria-hidden /> 예시 먼저 듣기
            </button>
          </div>
          <p className="text-sm text-slate-600">녹음은 이 브라우저 안에서만 쓰고 어디에도 보내지 않아요.</p>
          <p className="text-xs text-slate-500">시작하면 악기 소리(약 10MB)를 받아요.</p>
          <SampleCredit />
        </>
      )}

      {phase === 'record' && (
        <RecordScreen
          key={index}
          index={index}
          getMic={getMic}
          existing={takes[index] ?? null}
          earphones={earphones}
          audio={audio}
          play={play}
          stopAll={stopAll}
          busy={busy}
          onError={setError}
          onLeave={leave}
          leaveLabel={songTakes ? '완성한 음악으로' : '그만두기'}
          onTake={(t) => setTakes((prev) => prev.map((p, i) => (i === index ? t : p)))}
          onNext={() => {
            stopAll();
            setError(null);
            // 뒤에 아직 안 부른 장면이 있으면 그리로, 없으면 완성
            const next = takes.findIndex((t, i) => i > index && !t);
            if (next >= 0) setIndex(next);
            else void run('편곡하는 중이에요', () => makeSong(takes));
          }}
          isLast={!takes.some((t, i) => i > index && !t)}
        />
      )}

      {phase === 'show' && song && (
        <ShowScreen
          song={song}
          takes={takes}
          isDemo={isDemo}
          busy={!!busy}
          play={play}
          audio={audio}
          stopAll={stopAll}
          onRedo={redo}
          onRestart={() => {
            if (isDemo || window.confirm('처음으로 가면 만든 음악이 사라져요. 갈까요?')) restart();
          }}
        />
      )}

      {busy && (
        <p role="status" className="text-sm text-slate-600">
          {busy}
        </p>
      )}
      {error && (
        <p ref={errorBox} role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </main>
  );
}

type PlayFn = (list: readonly Clip[]) => number;

/** 악기 소리의 사용 조건(CC BY)이라 이름, 링크, 라이선스를 빼면 안 된다 */
function SampleCredit() {
  return (
    <p className="text-xs text-slate-500">
      악기 소리:{' '}
      <a className="underline" href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noreferrer">
        tonejs-instruments
      </a>{' '}
      (N. Brosowsky), 첼로 flcellogrl,{' '}
      <a className="underline" href="https://creativecommons.org/licenses/by/3.0/deed.ko" target="_blank" rel="noreferrer">
        CC BY 3.0
      </a>
      , 음높이와 길이를 바꿔 씀.{' '}
      <a className="underline" href={`${SAMPLE_BASE}/CREDITS.txt`} target="_blank" rel="noreferrer">
        전체 출처
      </a>
    </p>
  );
}

function RecordScreen({
  index, getMic, existing, earphones, audio, play, stopAll, busy, onError, onTake, onNext, onLeave, leaveLabel, isLast,
}: {
  index: number;
  getMic: () => Promise<Mic>;
  existing: Take | null;
  earphones: boolean;
  audio: () => AudioContext;
  play: PlayFn;
  stopAll: () => void;
  busy: string | null;
  onError: (m: string | null) => void;
  onTake: (t: Take) => void;
  onNext: () => void;
  onLeave: () => void;
  leaveLabel: string;
  isLast: boolean;
}) {
  const section = SECTIONS[index]!;
  const name = INSTRUMENT_NAME[section.instrument!];
  const [state, setState] = useState<RecordState>(existing ? 'review' : 'idle');
  const [count, setCount] = useState(4);
  const [take, setTake] = useState<Take | null>(existing);
  const [preparing, setPreparing] = useState(false);
  const live = useRef<LivePoint[]>([]);
  const handle = useRef<RecordHandle | null>(null);
  const startedAt = useRef<number | null>(null);
  const instrumentBuf = useRef<AudioBuffer | null>(null);
  const [playing, setPlaying] = useState<'raw' | 'instrument' | null>(null);
  const here = useRef(true);
  const title = useRef<HTMLHeadingElement>(null);

  // 누른 버튼이 사라지면 초점이 갈 곳을 잃는다. 화면이 바뀔 때마다 제목으로 옮긴다
  useEffect(() => {
    if (state === 'idle' || state === 'review') title.current?.focus({ preventScroll: true });
  }, [state]);

  useEffect(() => {
    here.current = true;
    title.current?.focus();
    return () => {
      here.current = false;
      handle.current?.cancel();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (startedAt.current === null || audio().currentTime - startedAt.current > SECTION_SEC + 1.6) setPlaying(null);
    }, 200);
    return () => window.clearInterval(timer);
  }, [playing, audio]);

  const busyNow = state === 'counting' || state === 'recording' || playing !== null;
  useEffect(() => (busyNow ? keepAwake() : undefined), [busyNow]);

  const stopListening = () => {
    stopAll();
    startedAt.current = null;
    setPlaying(null);
  };

  const playhead = useCallback(
    () => (startedAt.current === null ? null : (audio().currentTime - startedAt.current) / SEC_PER_BEAT),
    [audio],
  );

  const record = async () => {
    onError(null);
    stopListening();
    setCount(4);
    live.current = [];
    instrumentBuf.current = null;
    setPreparing(true);
    const ctx = audio();
    let timer = 0;
    try {
      const mic = await getMic();
      await wake(ctx);
      // 반주를 못 받았어도 박자 소리로 부를 수 있게 한다
      const bank = earphones ? await loadSamples().catch(() => null) : null;
      const backing = bank && (await renderScore(buildScore([null, null, null, null], { only: index }), bank, { only: true }));
      if (earphones && !bank) onError('반주를 받지 못해서 이번에는 박자 소리만 들려 드려요.');
      if (!here.current) return;
      const recent = new Float32Array(Math.ceil(ctx.sampleRate * 0.085));
      let since = 0;
      const h = recordSection(ctx, mic, {
        backing,
        onChunk: (chunk, sec) => {
          recent.copyWithin(0, chunk.length);
          recent.set(chunk, recent.length - chunk.length);
          since += chunk.length;
          if (sec < 0 || since < 1024) return;
          since = 0;
          const midi = detectOnce(recent, ctx.sampleRate);
          if (midi !== null) live.current.push({ sec, midi });
        },
      });
      handle.current = h;
      startedAt.current = h.startAt;
      setPreparing(false);
      setState('counting');
      timer = window.setInterval(() => {
        const left = (h.startAt - ctx.currentTime) / SEC_PER_BEAT;
        if (left > 0) setCount(Math.min(4, Math.max(1, Math.ceil(left))));
        else {
          setState('recording');
          window.clearInterval(timer);
        }
      }, 40);
      const pcm = await h.done;
      handle.current = null;
      startedAt.current = null;
      window.clearInterval(timer);
      setState('reading');
      await paint();
      if (!here.current) return;
      const t = toTake(pcm, ctx.sampleRate, index);
      if (t.melody.notes.length === 0 && t.melody.hits.length === 0) {
        setState(take ? 'review' : 'idle');
        onError('소리가 잡히지 않았어요. 마이크에 조금 더 가까이서 불러 주세요.');
        return;
      }
      setTake(t);
      onTake(t);
      setState('review');
    } catch (e) {
      if (!here.current || (e instanceof DOMException && e.message === '취소')) return;
      handle.current = null;
      startedAt.current = null;
      setState(take ? 'review' : 'idle');
      onError(messageOf(e, '녹음하지 못했어요. 다시 눌러 주세요.'));
    } finally {
      window.clearInterval(timer);
      setPreparing(false);
    }
  };

  const listenRaw = () => {
    if (!take) return;
    onError(null);
    if (playing === 'raw') return stopListening();
    startedAt.current = play([{ buffer: rawBuffer(audio(), take), at: 0 }]);
    setPlaying('raw');
  };
  const listenInstrument = async () => {
    if (!take) return;
    onError(null);
    if (playing === 'instrument') return stopListening();
    stopListening();
    setPreparing(true);
    try {
      const melodies = [0, 1, 2, 3].map((i) => (i === index ? take.melody : null));
      instrumentBuf.current ??= await renderScore(buildScore(melodies, { only: index }), await loadSamples(), { only: true });
      if (!here.current) return;
      startedAt.current = play([{ buffer: instrumentBuf.current, at: 0 }]);
      setPlaying('instrument');
    } catch (e) {
      onError(messageOf(e, '악기 소리를 만들지 못했어요. 다시 눌러 주세요.'));
    } finally {
      setPreparing(false);
    }
  };

  const active = state === 'counting' || state === 'recording';
  return (
    <>
      <div className="flex gap-2" role="img" aria-label={`4장면 중 ${index + 1}번째`}>
        {LEAD_SECTIONS.map((s, i) => (
          <span key={s.caption} className={`h-1.5 flex-1 rounded-full ${i <= index ? 'bg-blue-600' : 'bg-slate-200'}`} />
        ))}
      </div>
      <header className="space-y-2">
        <p className="text-sm font-medium text-slate-500">
          {SITUATION} · {index + 1}번째 장면
        </p>
        <h1 ref={title} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none">
          {section.caption}
        </h1>
        <p className="text-slate-600">
          {state === 'review'
            ? '회색 선이 부른 음, 파란 막대가 악기가 연주할 음이에요.'
            : `이 장면에 깔릴 음악을 흥얼거려 주세요. ${name} 소리로 바꿔 드려요.`}
        </p>
        {/* 녹음 중에 사라지면 아래 버튼이 튀어서, 결과가 나올 때까지 둔다 */}
        {state !== 'review' && (
          <p className="text-sm text-slate-600">"따라라"처럼 소리를 끊어 부르면 박자가 더 잘 살아요. "으악!" 하고 소리치면 북소리가 돼요.</p>
        )}
      </header>

      <div className="relative">
        {state === 'review' && take ? (
          <PitchView result={take} playhead={playhead} />
        ) : (
          <PitchView live={live} playhead={playhead} />
        )}
        {state === 'counting' && (
          <div className="absolute inset-0 grid place-items-center text-6xl font-bold text-blue-600" aria-hidden>
            {count}
          </div>
        )}
        {state === 'idle' && <div className="absolute inset-0 grid place-items-center text-sm text-slate-500">약 13초 동안 녹음해요</div>}
      </div>
      <p className="h-5 text-sm font-medium text-blue-700" aria-live="polite">
        {state === 'recording'
          ? '지금 흥얼거리세요'
          : state === 'counting'
            ? '넷을 세고 시작해요'
            : state === 'reading'
              ? '부른 음을 읽는 중이에요'
              : preparing && !busy
                ? '준비하는 중이에요'
                : ''}
      </p>

      {state === 'idle' && (
        <div>
          <button type="button" className={PRIMARY} onClick={record} disabled={preparing}>
            <MicIcon size={18} aria-hidden /> 녹음 시작
          </button>
        </div>
      )}
      {active && (
        <div>
          <button
            type="button"
            className={SECONDARY}
            onClick={() => {
              handle.current?.cancel();
              handle.current = null;
              startedAt.current = null;
              live.current = [];
              setState(take ? 'review' : 'idle');
            }}
          >
            <Square size={16} aria-hidden /> 멈추기
          </button>
        </div>
      )}
      {state === 'review' && (
        <div className="flex flex-wrap gap-3">
          <button type="button" className={SECONDARY} onClick={listenRaw} disabled={preparing || !!busy}>
            {playing === 'raw' ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />} {playing === 'raw' ? '멈추기' : '내 목소리'}
          </button>
          <button type="button" className={SECONDARY} onClick={listenInstrument} disabled={preparing || !!busy}>
            {playing === 'instrument' ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />} {playing === 'instrument' ? '멈추기' : name}
          </button>
          <button type="button" className={SECONDARY} onClick={record} disabled={preparing || !!busy}>
            <RotateCcw size={16} aria-hidden /> 다시 부르기
          </button>
          <button type="button" className={PRIMARY} onClick={onNext} disabled={preparing || !!busy}>
            {isLast ? '완성하기' : '다음 장면'}
          </button>
        </div>
      )}
      {!active && state !== 'reading' && (
        <div>
          <button type="button" className={LINK} onClick={onLeave} disabled={preparing || !!busy}>
            {leaveLabel}
          </button>
        </div>
      )}
    </>
  );
}

function ShowScreen({
  song, takes, isDemo, busy, play, audio, stopAll, onRedo, onRestart,
}: {
  song: AudioBuffer;
  takes: readonly (Take | null)[];
  isDemo: boolean;
  /** 마이크를 켜는 중. 그동안 다른 곳으로 가지 못하게 한다 */
  busy: boolean;
  play: PlayFn;
  audio: () => AudioContext;
  stopAll: () => void;
  onRedo: (i: number) => void;
  onRestart: () => void;
}) {
  // 재생 위치(초). 0~RAW_SEC 는 날것, 그 뒤가 음악. null 이면 멈춤
  const [pos, setPos] = useState<number | null>(null);
  const origin = useRef(0);
  const title = useRef<HTMLHeadingElement>(null);
  const songAt = RAW_SEC + GAP_SEC;
  const total = songAt + beatToSec(TOTAL_BEATS) + 2.5;
  const playing = pos !== null;

  useEffect(() => title.current?.focus(), []);
  useEffect(() => (playing ? keepAwake() : undefined), [playing]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const now = audio().currentTime - origin.current;
      setPos(now >= total ? null : Math.max(0, now));
    }, 80);
    return () => window.clearInterval(timer);
  }, [playing, audio, total]);

  const begin = (list: Parameters<PlayFn>[0], skipped: number) => {
    origin.current = play(list) - skipped;
    setPos(skipped);
  };
  const fromStart = () => {
    const ctx = audio();
    // 늦게 부르기 시작한 장면도 들리게, 첫 소리 조금 앞부터 튼다
    const raws = takes.flatMap((t) => {
      if (!t) return [];
      const first = Math.min(...t.analysis.notes.map((n) => n.startSec), ...t.analysis.hits.map((h) => h.timeSec));
      const from = Math.max(0, Math.min(first - 0.15, SECTION_SEC - RAW_SEC));
      return [{ buffer: rawBuffer(ctx, t), at: 0, from, gain: 0.45, dur: RAW_SEC }];
    });
    begin([...raws, { buffer: song, at: songAt }], 0);
  };
  const musicOnly = () => begin([{ buffer: song, at: 0 }], songAt);
  const stop = () => {
    stopAll();
    setPos(null);
  };

  let caption: string = SITUATION;
  let sub = '재생을 누르면 시작해요';
  if (pos !== null && pos < songAt) {
    caption = pos < RAW_SEC ? '먼저, 부른 소리 그대로' : '';
    sub = pos < RAW_SEC ? '네 장면을 한꺼번에' : '';
  } else if (pos !== null) {
    const t = pos - songAt;
    const i = SECTIONS.findIndex((_, k) => t < beatToSec((k + 1) * SECTION_BEATS));
    const s = SECTIONS[i < 0 ? SECTIONS.length - 1 : i]!;
    caption = s.caption;
    sub = s.instrument ? INSTRUMENT_NAME[s.instrument] : '다 같이';
  }

  return (
    <>
      <header className="space-y-1">
        <p className="text-sm font-medium text-slate-500">{isDemo ? '예시 (일부러 못 부른 가짜 콧노래)' : '완성했어요'}</p>
        <h1 ref={title} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
          {SITUATION}
        </h1>
      </header>
      <section className="overflow-hidden rounded-xl bg-slate-950 text-white" aria-label="완성된 영상">
        <div className="grid aspect-video place-items-center px-6 text-center">
          <div className="space-y-3" aria-live="polite">
            <p className="text-3xl font-bold sm:text-4xl">{caption}</p>
            <p className="text-sm text-slate-400">{sub}</p>
          </div>
        </div>
        <div
          className="h-1 bg-slate-800"
          role="progressbar"
          aria-label="재생 위치"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(((pos ?? 0) / total) * 100)}
        >
          <div className="h-full bg-blue-500" style={{ width: `${((pos ?? 0) / total) * 100}%` }} />
        </div>
      </section>
      <div className="flex flex-wrap gap-3">
        {pos === null ? (
          <button type="button" className={PRIMARY} onClick={fromStart} disabled={busy}>
            <Play size={18} aria-hidden /> 처음부터 보기
          </button>
        ) : (
          <button type="button" className={PRIMARY} onClick={stop}>
            <Square size={16} aria-hidden /> 멈추기
          </button>
        )}
        <button type="button" className={SECONDARY} onClick={musicOnly} disabled={busy}>
          <Play size={16} aria-hidden /> 음악만 듣기
        </button>
        {!isDemo && (
          <button type="button" className={SECONDARY} onClick={() => saveWav(song, `${SITUATION}.wav`)}>
            <Download size={16} aria-hidden /> 저장하기
          </button>
        )}
        <button type="button" className={isDemo && !playing ? SECONDARY : LINK} onClick={onRestart} disabled={busy}>
          {isDemo ? '직접 불러 보기' : '처음으로'}
        </button>
      </div>
      <p className="text-sm text-slate-600">소리가 안 들리면 폰의 무음 모드를 꺼 주세요.</p>
      <SampleCredit />
      <section className="space-y-3">
        <h2 className="text-base font-semibold">장면별로 보기</h2>
        <p className="text-sm text-slate-600">회색 선이 부른 음, 파란 막대가 악기가 연주한 음이에요.</p>
        <ul className="space-y-4">
          {takes.map((t, i) => (
            <li key={LEAD_SECTIONS[i]!.caption} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-medium">
                  {i + 1}. {LEAD_SECTIONS[i]!.caption} · {INSTRUMENT_NAME[LEAD_SECTIONS[i]!.instrument!]}
                </span>
                {!isDemo && (
                  <button type="button" className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-blue-700 hover:underline disabled:text-slate-400"
                    disabled={busy}
                    onClick={() => {
                      stop();
                      onRedo(i);
                    }}
                  >
                    다시 부르기
                  </button>
                )}
              </div>
              {t && <PitchView result={t} />}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
