/**
 * 장면 그림 공용 부품. 모두 viewBox 0 0 400 300 좌표계 안에서 쓴다.
 *  - 빛은 방사형 그라디언트(필터 없이)로 처리한다. 블러 필터는 장면 파일에서 장면당 2개 이내.
 *  - 움직임은 art.css 의 .oap-art-* 클래스(transform·opacity만). 회전·흔들림은 부모 g 를 축으로 옮기고
 *    안쪽 g 를 (0,0) 기준으로 돌린다(transform-origin: 0 0).
 */
import type { ReactNode } from 'react';
import { P, type ArtIds } from './palette';

/** 방사형 빛 정의(가운데 진하고 바깥 투명) */
export function GlowDef({ ids, name, color, mid = 0.35, core = 0.9 }: { ids: ArtIds; name: string; color: string; mid?: number; core?: number }) {
  return (
    <radialGradient id={ids.id(name)} cx="50%" cy="50%" r="50%">
      <stop offset="0" stopColor={color} stopOpacity={core} />
      <stop offset="0.4" stopColor={color} stopOpacity={mid} />
      <stop offset="1" stopColor={color} stopOpacity="0" />
    </radialGradient>
  );
}

/** 세로 그라디언트 정의 */
export function VGrad({ ids, name, stops, x1 = '0', x2 = '0', y1 = '0', y2 = '1' }: { ids: ArtIds; name: string; stops: [number, string, number?][]; x1?: string; x2?: string; y1?: string; y2?: string }) {
  return (
    <linearGradient id={ids.id(name)} x1={x1} x2={x2} y1={y1} y2={y2}>
      {stops.map(([o, c, a], i) => (
        <stop key={i} offset={o} stopColor={c} stopOpacity={a ?? 1} />
      ))}
    </linearGradient>
  );
}

/** 빛 웅덩이 */
export function Glow({ ids, name, cx, cy, rx, ry, o = 1, className }: { ids: ArtIds; name: string; cx: number; cy: number; rx: number; ry?: number; o?: number; className?: string }) {
  return <ellipse className={className} cx={cx} cy={cy} rx={rx} ry={ry ?? rx} fill={ids.url(name)} opacity={o} />;
}

/** 가장자리 어둠(색을 바꿔 아침엔 옅게, 밤엔 짙게) */
export function VignetteDef({ ids, color, o = 0.6 }: { ids: ArtIds; color: string; o?: number }) {
  return (
    <radialGradient id={ids.id('vig')} cx="50%" cy="48%" r="70%">
      <stop offset="0.6" stopColor={color} stopOpacity="0" />
      <stop offset="1" stopColor={color} stopOpacity={o} />
    </radialGradient>
  );
}
export function Vignette({ ids }: { ids: ArtIds }) {
  return <rect width={400} height={300} fill={ids.url('vig')} />;
}

/** 머그잔의 김 — 세 갈래가 번갈아 피어오른다(x,y = 잔 입구 가운데) */
export function Steam({ x, y, s = 1, c = '#FFFFFF', o = 0.55 }: { x: number; y: number; s?: number; c?: string; o?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={c} strokeWidth={2.2} strokeLinecap="round" opacity={o}>
      <path className="oap-art-steam" d="M-5 -2c-4 -6 4 -10 0 -16c-3 -5 3 -8 1 -13" />
      <path className="oap-art-steam oap-art-d2" d="M1 -3c-4 -7 5 -11 1 -18c-3 -5 3 -9 1 -14" />
      <path className="oap-art-steam oap-art-d3" d="M6 -2c-3 -6 4 -9 1 -15c-2 -4 2 -7 1 -11" />
    </g>
  );
}

/** 머그잔(옆모습). light = 빛이 오는 쪽(-1 왼쪽, 1 오른쪽) */
export function Mug({ x, y, s = 1, body = '#F4EFE6', shade = '#C9BFB0', rim = '#FFFFFF', coffee = '#4A2E20', light = -1, handle = true }: { x: number; y: number; s?: number; body?: string; shade?: string; rim?: string; coffee?: string; light?: -1 | 1; handle?: boolean }) {
  // 기준: 잔 바닥 가운데 (x,y), 폭 22 높이 24
  const hx = light < 0 ? 11 : -11;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {handle && <path d={`M${hx} -18c${hx > 0 ? 9 : -9} 0 ${hx > 0 ? 9 : -9} 12 0 12`} fill="none" stroke={shade} strokeWidth={3.4} />}
      <path d="M-11 -24h22v20q0 4 -4 4h-14q-4 0 -4 -4z" fill={body} />
      <path d={light < 0 ? 'M3 -24h8v20q0 4 -4 4h-4z' : 'M-11 -24h8v24h-4q-4 0 -4 -4z'} fill={shade} opacity={0.75} />
      <ellipse cx={0} cy={-24} rx={11} ry={3} fill={rim} />
      <ellipse cx={0} cy={-23.6} rx={9} ry={2.2} fill={coffee} />
    </g>
  );
}

/** 사람 실루엣(아주 작게, 걷는 뒷모습/옆모습). x,y = 발 가운데, h = 키 */
export function Walker({ x, y, h = 16, c = '#2B3550', bag, flip, stride = 0 }: { x: number; y: number; h?: number; c?: string; bag?: string; flip?: boolean; stride?: number }) {
  const s = h / 16;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} fill={c}>
      <circle cx={0} cy={-14} r={2.2} />
      <path d="M-2.4 -11.4h4.8l0.8 6.4h-6.4z" />
      <path d={`M-2 -5.4l${-1 - stride} 5.4h1.6l1.4 -4.6l1.2 4.6h1.6l${-0.6 + stride} -5.4z`} />
      {bag && <rect x={2.2} y={-9} width={2.6} height={3.4} rx={0.6} fill={bag} />}
    </g>
  );
}

/** 사무용 의자(뒷모습). x = 가운데, y = 등받이 위, s = 크기 */
export function OfficeChair({ x, y, s = 1, c = '#2A3042', hi = '#4A5470', rim }: { x: number; y: number; s?: number; c?: string; hi?: string; rim?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* 바퀴 다리 */}
      <path d="M0 74v18M-22 98l22 -6l22 6M-14 104l14 -12l14 12" stroke={c} strokeWidth={4} strokeLinecap="round" fill="none" />
      <path d="M-3 56h6v20h-6z" fill={c} />
      {/* 좌판 */}
      <rect x={-30} y={50} width={60} height={12} rx={5} fill={c} />
      {/* 등받이 */}
      <path d="M-26 4q0 -8 8 -8h36q8 0 8 8v40q0 8 -8 8h-36q-8 0 -8 -8z" fill={c} />
      <path d="M-20 2q0 -4 4 -4h32q4 0 4 4" stroke={hi} strokeWidth={2} fill="none" opacity={0.6} />
      {rim && <path d="M-26 6q0 -10 10 -10h32q10 0 10 10" stroke={rim} strokeWidth={2} fill="none" />}
      <path d="M-3 52h6v-6h-6z" fill={hi} opacity={0.4} />
    </g>
  );
}

/** 포스트잇 한 장 */
export function PostIt({ x, y, w = 14, r = 0, c = '#FFE07A', lines = 2 }: { x: number; y: number; w?: number; r?: number; c?: string; lines?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect x={0} y={0} width={w} height={w} fill={c} />
      <path d={`M0 0h${w}v${w * 0.18}h-${w}z`} fill="#000" opacity={0.06} />
      {Array.from({ length: lines }, (_, i) => (
        <path key={i} d={`M${w * 0.18} ${w * (0.4 + i * 0.2)}h${w * (i === lines - 1 ? 0.4 : 0.62)}`} stroke="#5A5040" strokeWidth={0.9} opacity={0.5} />
      ))}
    </g>
  );
}

/** 글자처럼 보이는 줄(읽히는 글자 대신) */
export function Lines({ x, y, w, rows, gap = 4, th = 1.4, c = '#9AA3B5', o = 0.8 }: { x: number; y: number; w: number; rows: number; gap?: number; th?: number; c?: string; o?: number }) {
  let d = '';
  for (let i = 0; i < rows; i++) {
    const ww = i === rows - 1 ? w * 0.55 : w * (0.8 + ((i * 37) % 20) / 100);
    d += `M${x} ${y + i * gap}h${Math.round(ww * 10) / 10}`;
  }
  return <path d={d} stroke={c} strokeWidth={th} strokeLinecap="round" opacity={o} />;
}

/** 그림 안 글자(시계 숫자·라벨) — 바깥 글꼴 없이 기기 기본 글꼴 */
export function Label({ x, y, size, children, c = P.ink, anchor = 'middle', weight = 700, spacing = 0, mono, o = 1, className }: { x: number; y: number; size: number; children: ReactNode; c?: string; anchor?: 'start' | 'middle' | 'end'; weight?: number; spacing?: number; mono?: boolean; o?: number; className?: string }) {
  return (
    <text
      className={className}
      x={x}
      y={y}
      fontSize={size}
      fill={c}
      textAnchor={anchor}
      fontWeight={weight}
      letterSpacing={spacing}
      opacity={o}
      fontFamily={mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif'}
    >
      {children}
    </text>
  );
}

/** 빛 속 먼지(정지 점 + 느린 깜빡임) */
export function Motes({ pts, c = '#FFF2C8', className = 'oap-art-twinkle' }: { pts: [number, number, number][]; c?: string; className?: string }) {
  return (
    <g fill={c}>
      {pts.map(([x, y, r], i) => (
        <circle key={i} className={i % 2 ? `${className} oap-art-d2` : className} cx={x} cy={y} r={r} />
      ))}
    </g>
  );
}
