'use client';

/**
 * 효과음·상영 음악.
 *
 * 규칙
 *  - 소리 파일 없이 Web Audio 로 합성한다(새 라이브러리·새 파일 0). 선례: src/app/witness/audio/synth.ts — 참고만, import 금지.
 *  - 첫 소리는 타이틀의 첫 탭에서 unlock() 뒤에 난다(브라우저 자동 재생 규칙). unlock() 은 첫 사용자 탭 안에서 AudioContext 를
 *    만들고 resume 하며, 무음 버퍼 한 번으로 iOS Safari 를 연다. 실패해도 조용히 넘어간다(게임은 소리를 기다리지 않는다).
 *  - enabled false 면 아무 소리도, 진동도 내지 않는다. 진동은 navigator.vibrate 가 있는 기기(안드로이드)에서 'clack' 때만 10ms.
 *  - 움직임 줄이기와 무관(소리는 소리 버튼만 따른다, UX §8-2).
 *  - 서버 렌더·AudioContext 없음·실패 → 조용히 아무것도 안 함(throw 금지).
 *  - 반환 객체는 컴포넌트 수명 동안 같은 것(effect 의존성에 넣어도 다시 돌지 않는다). enabled 는 ref 로 읽는다.
 */
import { useEffect, useMemo, useRef } from 'react';

/**
 * 소리 종류
 *  clack: 장면이 칸에 꽂힘·사원증 발급·크레딧 찰칵 / tuk: 장면을 넘김(clack 보다 작게) / tick: 칸 가득 참·넘길 수 없음(약하게)
 *  click: 버튼 딸깍(첫 출근·테이프 고르기) / soft: 크레딧 마지막 줄(아주 작게)
 *  ping: 국장 카톡 알림(짧은 두 음) / sting: 방송 시작(올라가는 세 음)
 */
export type SoundCue = 'clack' | 'tuk' | 'tick' | 'click' | 'soft' | 'ping' | 'sting';

export interface OnairSound {
  /** 첫 사용자 탭 안에서 부른다(AudioContext resume) */
  unlock(): void;
  play(cue: SoundCue): void;
  /** 상영 음악 시작(미방송분의 첫 장면이 나올 때, 아주 작게) */
  startMusic(): void;
  /** 음악 줄여서 멈춤(한 줄 화면이 시작될 때 1초) */
  stopMusic(fadeMs: number): void;
}

type Ctor = new () => AudioContext;

function audioCtor(): Ctor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** 상영 음악: 느리고 조용한 다섯음 음계(C 펜타토닉)를 천천히 한 음씩 */
const MUSIC_NOTES = [261.63, 329.63, 392, 329.63, 293.66, 392, 440, 392, 329.63, 293.66];
const MUSIC_STEP_MS = 900;
const MUSIC_LEVEL = 0.05;

interface MusicState {
  gain: GainNode;
  timer: ReturnType<typeof setTimeout> | null;
  step: number;
}

export function useOnairSound(enabled: boolean): OnairSound {
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const ctxRef = useRef<AudioContext | null>(null);
  const failedRef = useRef(false);
  const musicRef = useRef<MusicState | null>(null);
  /** 상영 음악을 원하는 중인가(startMusic 뒤 stopMusic 전). 소리를 껐다 켜면 이 값으로 음악을 잇는다(QA B5) */
  const musicWantedRef = useRef(false);

  const api = useMemo<OnairSound>(() => {
    /** 음 하나(주파수가 미끄러질 수 있다). 모든 소리는 이걸로 합성 */
    const tone = (ctx: AudioContext, dest: AudioNode, type: OscillatorType, from: number, to: number, ms: number, peak: number, delayMs = 0): void => {
      const t0 = ctx.currentTime + delayMs / 1000;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0);
      if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + ms / 1000);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + ms / 1000 + 0.02);
    };

    const live = (): AudioContext | null => {
      const ctx = ctxRef.current;
      return ctx && ctx.state !== 'closed' ? ctx : null;
    };

    /**
     * 돌고 있지 않으면 깨운다. 'suspended' 뿐 아니라 iOS 사파리의 'interrupted'(앱 전환·전화 뒤)도 깨운다(QA B3).
     * AudioContextState 타입에는 'interrupted' 가 없어 문자열로 비교한다.
     */
    const wake = (ctx: AudioContext): void => {
      const st = ctx.state as string;
      if (st !== 'running' && st !== 'closed') void ctx.resume().catch(() => {});
    };

    const stopMusicNow = (fadeMs: number): void => {
      const m = musicRef.current;
      if (!m) return;
      musicRef.current = null;
      if (m.timer) clearTimeout(m.timer);
      try {
        const ctx = ctxRef.current;
        if (ctx) {
          m.gain.gain.cancelScheduledValues(ctx.currentTime);
          m.gain.gain.setValueAtTime(m.gain.gain.value, ctx.currentTime);
          m.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + Math.max(0.02, fadeMs / 1000));
        }
        setTimeout(() => {
          try {
            m.gain.disconnect();
          } catch {
            /* 이미 끊김 */
          }
        }, Math.max(40, fadeMs + 60));
      } catch {
        /* 무시 */
      }
    };

    return {
      unlock() {
        if (failedRef.current) return;
        try {
          if (!ctxRef.current) {
            const C = audioCtor();
            if (!C) {
              failedRef.current = true;
              return;
            }
            ctxRef.current = new C();
            // 무음 버퍼 한 번 — iOS Safari 의 잠금을 연다
            const ctx = ctxRef.current;
            const src = ctx.createBufferSource();
            src.buffer = ctx.createBuffer(1, 1, 22050);
            src.connect(ctx.destination);
            src.start(0);
          }
          wake(ctxRef.current);
        } catch {
          failedRef.current = true;
        }
      },

      play(cue) {
        if (!enabledRef.current) return;
        const ctx = live();
        if (!ctx) return;
        try {
          wake(ctx);
          const out = ctx.destination;
          switch (cue) {
            case 'clack':
              tone(ctx, out, 'triangle', 980, 420, 80, 0.2);
              tone(ctx, out, 'square', 2200, 1400, 22, 0.05);
              if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(10);
              break;
            case 'tuk':
              tone(ctx, out, 'sine', 340, 190, 60, 0.11);
              break;
            case 'tick':
              tone(ctx, out, 'square', 1500, 1500, 24, 0.035);
              break;
            case 'click':
              tone(ctx, out, 'triangle', 620, 280, 90, 0.16);
              break;
            case 'soft':
              tone(ctx, out, 'sine', 523.25, 523.25, 260, 0.03);
              break;
            case 'ping':
              tone(ctx, out, 'sine', 1318.5, 1318.5, 90, 0.07);
              tone(ctx, out, 'sine', 1760, 1760, 160, 0.07, 95);
              break;
            case 'sting':
              tone(ctx, out, 'triangle', 523.25, 523.25, 130, 0.09);
              tone(ctx, out, 'triangle', 659.25, 659.25, 130, 0.09, 110);
              tone(ctx, out, 'triangle', 783.99, 783.99, 320, 0.1, 220);
              break;
          }
        } catch {
          /* 소리 실패는 게임에 영향 없음 */
        }
      },

      startMusic() {
        musicWantedRef.current = true;
        if (!enabledRef.current || musicRef.current) return;
        const ctx = live();
        if (!ctx) return;
        try {
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(MUSIC_LEVEL, ctx.currentTime + 0.8);
          gain.connect(ctx.destination);
          const m: MusicState = { gain, timer: null, step: 0 };
          musicRef.current = m;
          const next = (): void => {
            if (musicRef.current !== m) return;
            const c = live();
            // 탭이 숨겨졌거나 컨텍스트가 멈춘 동안에는 음을 예약하지 않는다. 멈춘 컨텍스트는 시계가 얼어 있어
            // 예약한 음이 같은 시각에 쌓였다가 돌아올 때 한꺼번에 난다(QA B4). 차례(step)만 넘긴다
            const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
            if (c && enabledRef.current && !hidden && c.state === 'running') {
              try {
                const f = MUSIC_NOTES[m.step % MUSIC_NOTES.length];
                tone(c, gain, 'sine', f, f, MUSIC_STEP_MS * 1.6, 0.9);
                tone(c, gain, 'sine', f / 2, f / 2, MUSIC_STEP_MS * 1.8, 0.4);
              } catch {
                /* 무시 */
              }
            }
            m.step += 1;
            m.timer = setTimeout(next, MUSIC_STEP_MS);
          };
          next();
        } catch {
          musicRef.current = null;
        }
      },

      stopMusic(fadeMs) {
        musicWantedRef.current = false;
        stopMusicNow(fadeMs);
      },
    };
  }, []);

  // 소리를 끄면 음악도 바로 멈춘다. 상영 중에 다시 켜면 음악이 이어진다(QA B5 — 원하는 중이라는 표시는 그대로 둔다)
  useEffect(() => {
    if (!enabled) {
      const wanted = musicWantedRef.current;
      api.stopMusic(120);
      musicWantedRef.current = wanted;
    } else if (musicWantedRef.current) {
      api.startMusic();
    }
  }, [enabled, api]);

  // 화면에서 사라지면 음악을 멈추고 컨텍스트를 닫는다(QA B15). StrictMode 이중 마운트에서는 다음 unlock 이 새로 만든다
  useEffect(
    () => () => {
      api.stopMusic(50);
      const ctx = ctxRef.current;
      ctxRef.current = null;
      if (ctx && ctx.state !== 'closed') {
        try {
          void ctx.close().catch(() => {});
        } catch {
          /* 무시 */
        }
      }
    },
    [api],
  );

  // 탭이 숨겨지면 재우고, 다시 보이면 깨운다
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const on = (): void => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      try {
        if (document.visibilityState === 'hidden') void ctx.suspend().catch(() => {});
        else if (enabledRef.current) void ctx.resume().catch(() => {});
      } catch {
        /* 무시 */
      }
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);

  return api;
}
