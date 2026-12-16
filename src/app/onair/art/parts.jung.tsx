/**
 * 정과장의 하루 공용 부품. viewBox 0 0 400 300 좌표계.
 *  - Finger: 손가락 하나(두 마디). 뿌리 (x,y)에서 각도 a(0 = 위, 시계 방향 +)로 l1 만큼, 다시 bend 만큼 꺾여 l2.
 *    손톱(작은 밝은 면)·마디 주름·그늘 쪽 가장자리를 넣는다. 손이 주인공인 장면에서 손가락을 하나씩 나눠 그리려고 쓴다.
 *  - Leaf: 은행잎 한 장(부채꼴).
 */
import { r1 } from './palette';

export interface SkinTone {
  c: string;
  shade: string;
  /** 손톱 · 마디의 밝은 면 */
  nail: string;
  /** 주름 선 */
  line: string;
}

export const SKIN_DAY: SkinTone = { c: '#F0C6A0', shade: '#D29C76', nail: '#FBE2CC', line: '#B9805D' };

/** 손가락 하나(두 마디). nail = 손톱이 보이는 쪽(손등 쪽) */
export function Finger({ x, y, a, l1, l2, bend = 0, w, t, nail = true, shadeSide = 1 }: { x: number; y: number; a: number; l1: number; l2: number; bend?: number; w: number; t: SkinTone; nail?: boolean; shadeSide?: -1 | 1 }) {
  const h = w / 2;
  const w2 = w * 0.92;
  const h2 = w2 / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      {/* 첫 마디 */}
      <path d={`M${-h} 2V${-l1}H${h}V2Z`} fill={t.c} />
      <path d={`M${shadeSide * h} 2V${-l1}`} stroke={t.shade} strokeWidth={w * 0.32} />
      <g transform={`translate(0 ${-l1}) rotate(${bend})`}>
        <circle cx={0} cy={0} r={h} fill={t.c} />
        {/* 끝 마디(둥근 끝) */}
        <path d={`M${-h2} 0V${-l2 + h2}A${h2} ${h2} 0 0 1 ${h2} ${-l2 + h2}V0Z`} fill={t.c} />
        <path d={`M${shadeSide * h2} 0V${-l2 + h2}`} stroke={t.shade} strokeWidth={w * 0.3} />
        {/* 마디 주름 */}
        <path d={`M${-h * 0.55} ${r1(w * 0.1)}q${h * 0.55} ${r1(-w * 0.18)} ${h * 1.1} 0`} stroke={t.line} strokeWidth={0.45} fill="none" opacity={0.4} />
        {nail && (
          <>
            <rect x={r1(-w2 * 0.32)} y={r1(-l2 + w2 * 0.16)} width={r1(w2 * 0.64)} height={r1(Math.min(l2 * 0.48, w2 * 0.95))} rx={r1(w2 * 0.3)} fill={t.nail} />
            <path d={`M${r1(-w2 * 0.2)} ${r1(-l2 + w2 * 0.4)}v${r1(w2 * 0.3)}`} stroke="#FFFFFF" strokeWidth={0.5} opacity={0.8} strokeLinecap="round" />
          </>
        )}
      </g>
      {/* 손등 쪽 큰 마디 주름 */}
      <path d={`M${-h * 0.5} ${r1(-l1 * 0.12)}q${h * 0.5} ${r1(-w * 0.15)} ${h} 0`} stroke={t.line} strokeWidth={0.45} fill="none" opacity={0.3} />
    </g>
  );
}

/** 은행잎 한 장. x,y = 잎자루 끝, s = 크기, r = 회전 */
export function Leaf({ x, y, s = 1, r = 0, c = '#F2C230', vein = '#D9A21E', o = 1, className }: { x: number; y: number; s?: number; r?: number; c?: string; vein?: string; o?: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>
      <g className={className}>
        <path d="M0 0v-4" stroke={vein} strokeWidth={0.8} strokeLinecap="round" />
        <path d="M0 -4L-6 -9Q-5 -12 -1 -12.4L0 -10.4L1 -12.4Q5 -12 6 -9Z" fill={c} />
        <path d="M0 -4L-3 -11M0 -4L3 -11M0 -4l-5 -5.6M0 -4l5 -5.6" stroke={vein} strokeWidth={0.35} opacity={0.8} />
      </g>
    </g>
  );
}
