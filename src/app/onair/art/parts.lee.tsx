/**
 * 이부장의 하루(55세 편) 공용 부품. viewBox 0 0 400 300 좌표계.
 *  - Finger: 손가락 한 마디~두 마디(손톱·마디 주름·빛 받는 쪽 테두리). 손은 장면마다 손등을 따로 그리고 손가락을 이것으로 꽂는다.
 *  - WatchFace: 낡은 쇠줄 손목시계의 판(바늘·흠집 빛).
 *  - LeeHead: 희끗한 짧은 머리의 뒤통수(귀·목덜미).
 *  - Breath: 입김(art.lee.css 의 oap-art-le-breath).
 *  - Stream: 위에서 아래로 떨어지는 물줄기(빛 조각이 흘러내림, oap-art-le-flow).
 */
import { r1, type ArtIds } from './palette';
import { LE } from './palette.lee';

/**
 * 손가락. (x,y) = 손가락 뿌리 가운데, r = 방향(0 = 위, 시계 방향 각도), len = 길이, w = 굵기.
 * bend = 끝마디가 꺾이는 각도(양수 = 시계 방향). nail = 손톱이 보이는가(손등 쪽).
 * lit = 빛 받는 쪽(-1 왼쪽, 1 오른쪽, 0 없음). fill 로 그늘 쪽 손가락 색을 바꾼다.
 */
export function Finger({ x, y, r = 0, len, w, bend = 0, nail = true, lit = -1, fill = LE.skin, line = LE.skinLine, creases = 2 }: { x: number; y: number; r?: number; len: number; w: number; bend?: number; nail?: boolean; lit?: -1 | 0 | 1; fill?: string; line?: string; creases?: number }) {
  const w0 = w;
  const w1 = w * 0.84;
  const tip = (L: number, ww0: number, ww1: number) =>
    `M${r1(-ww0 / 2)} 0L${r1(-ww1 / 2)} ${r1(-(L - ww1 / 2))}A${r1(ww1 / 2)} ${r1(ww1 / 2)} 0 0 1 ${r1(ww1 / 2)} ${r1(-(L - ww1 / 2))}L${r1(ww0 / 2)} 0Z`;
  const nailEl = (L: number, ww: number) => (
    <g>
      <ellipse cx={0} cy={r1(-(L - ww * 0.6))} rx={r1(ww * 0.27)} ry={r1(ww * 0.38)} fill={LE.nail} stroke={LE.nailEdge} strokeWidth={0.45} />
      <path d={`M${r1(-ww * 0.12)} ${r1(-(L - ww * 0.36))}q${r1(ww * 0.12)} ${r1(-ww * 0.1)} ${r1(ww * 0.24)} 0`} stroke="#FFFFFF" strokeWidth={0.5} fill="none" opacity={0.8} />
    </g>
  );
  const crease = (yy: number, ww: number, k: number) => (
    <path key={k} d={`M${r1(-ww * 0.26)} ${r1(yy)}q${r1(ww * 0.26)} ${r1(ww * 0.16)} ${r1(ww * 0.52)} 0`} stroke={line} strokeWidth={0.55} fill="none" opacity={0.85} />
  );
  const litEdge = (L: number, ww0: number, ww1: number) =>
    lit === 0 ? null : <path d={`M${r1((lit * ww0) / 2 - lit * 0.7)} -1L${r1((lit * ww1) / 2 - lit * 0.7)} ${r1(-(L - ww1 * 0.7))}`} stroke={LE.skinLit} strokeWidth={0.8} strokeLinecap="round" opacity={0.85} />;

  if (!bend) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${r})`}>
        <path d={tip(len, w0, w1)} fill={fill} stroke={line} strokeWidth={0.6} strokeLinejoin="round" />
        {litEdge(len, w0, w1)}
        {Array.from({ length: creases }, (_, i) => crease(-len * (0.36 + i * 0.28), w0 - (w0 - w1) * (0.36 + i * 0.28), i))}
        {nail && nailEl(len, w1)}
      </g>
    );
  }
  // 두 마디: 뿌리 마디(len*0.52) + 끝마디(len*0.52)를 꺾어서
  const a = len * 0.52;
  const wm = (w0 + w1) / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d={`M${r1(-w0 / 2)} 0L${r1(-wm / 2)} ${r1(-a)}L${r1(wm / 2)} ${r1(-a)}L${r1(w0 / 2)} 0Z`} fill={fill} stroke={line} strokeWidth={0.6} strokeLinejoin="round" />
      <g transform={`translate(0 ${r1(-a + 0.6)}) rotate(${bend})`}>
        <path d={tip(len * 0.52, wm, w1)} fill={fill} stroke={line} strokeWidth={0.6} strokeLinejoin="round" />
        {litEdge(len * 0.52, wm, w1)}
        {nail && nailEl(len * 0.52, w1)}
      </g>
      <circle cx={0} cy={r1(-a + 0.6)} r={r1(wm / 2 - 0.35)} fill={fill} />
      <path d={`M${r1(-wm * 0.3)} ${r1(-a + 0.8)}q${r1(wm * 0.3)} ${r1(wm * 0.2)} ${r1(wm * 0.6)} 0`} stroke={line} strokeWidth={0.6} fill="none" />
      {lit !== 0 && <path d={`M${r1((lit * w0) / 2 - lit * 0.7)} -1L${r1((lit * wm) / 2 - lit * 0.7)} ${r1(-a + 1)}`} stroke={LE.skinLit} strokeWidth={0.8} strokeLinecap="round" opacity={0.85} />}
    </g>
  );
}

/** 손목시계 판(정면). (x,y) = 가운데, rad = 반지름, rot = 판의 기울기 */
export function WatchFace({ x, y, rad = 4, rot = 0, light = '#FFFFFF' }: { x: number; y: number; rad?: number; rot?: number; light?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <circle r={rad + 1.1} fill={LE.steelDark} />
      <circle r={rad + 0.5} fill={LE.steel} />
      <circle r={rad - 0.3} fill={LE.dial} />
      <path d={`M0 0L${r1(rad * 0.1)} ${r1(-rad * 0.62)}M0 0L${r1(rad * 0.5)} ${r1(rad * 0.14)}`} stroke="#2A2A30" strokeWidth={0.6} strokeLinecap="round" />
      <path d={`M${r1(-rad * 0.6)} ${r1(-rad * 0.5)}a${rad} ${rad} 0 0 1 ${r1(rad * 0.7)} ${r1(-rad * 0.3)}`} stroke={light} strokeWidth={0.7} fill="none" opacity={0.7} />
      {/* 낡은 흠집 */}
      <path d={`M${r1(rad * 0.2)} ${r1(rad * 0.4)}l${r1(rad * 0.3)} ${r1(-rad * 0.12)}`} stroke="#FFFFFF" strokeWidth={0.35} opacity={0.6} />
    </g>
  );
}

/**
 * 희끗한 짧은 머리 뒤통수. (x,y) = 머리 가운데, s = 크기(1 = 반지름 10 정도).
 * rim = 빛 받는 쪽 테두리 색, rimSide = -1 왼쪽 / 1 오른쪽. tilt = 고개 기울기.
 */
export function LeeHead({ x, y, s = 1, rim, rimO = 1, rimSide = -1, tilt = 0, skin = LE.skin, skinShade = LE.skinShade, hair = LE.hair, hairDark = LE.hairDark, hairLit = LE.hairLit }: { x: number; y: number; s?: number; rim?: string; rimO?: number; rimSide?: -1 | 1; tilt?: number; skin?: string; skinShade?: string; hair?: string; hairDark?: string; hairLit?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      {/* 목덜미 */}
      <path d="M-5.6 6h11.2l0.8 9h-12.8z" fill={skinShade} />
      <path d="M-5 7q5 2.4 10 0" stroke={LE.skinDeep} strokeWidth={0.6} fill="none" opacity={0.7} />
      {/* 귀 */}
      <path d="M-10.4 -1.6q-2.8 0 -2.6 3.2q0.4 3.6 3 4.2z" fill={skin} />
      <path d="M10.4 -1.6q2.8 0 2.6 3.2q-0.4 3.6 -3 4.2z" fill={skinShade} />
      <path d="M-11.4 0.2q-0.6 2 0.8 3.6M11.4 0.2q0.6 2 -0.8 3.6" stroke={LE.skinDeep} strokeWidth={0.5} fill="none" />
      {/* 머리 — 짧게 깎은 옆·뒤, 정수리는 조금 더 길게 */}
      <path d="M-10.6 2Q-11.6 -10 -4 -11.6Q2 -12.8 7 -10.6Q11.8 -7.6 10.8 2Q10.4 6.4 7.6 8.2Q0 9.6 -7.6 8.2Q-10.4 6.4 -10.6 2Z" fill={hair} />
      {/* 짧게 친 뒷머리 경계(살이 비치는 옅은 띠) */}
      <path d="M-8 7.6Q0 9.4 8 7.6" stroke={skinShade} strokeWidth={1.4} fill="none" opacity={0.55} />
      {/* 흰 머리결 · 어두운 결 */}
      <g fill="none" strokeLinecap="round">
        <path d="M-6 -8q4 -2.6 9 -1.4M-8 -3.6q5 -2.6 11 -1.4M-7.6 1.4q4 -1.6 8 -1M2 -2q3 0.6 6 2.6M3 3q2.6 0.4 5 2" stroke={hairLit} strokeWidth={0.5} opacity={0.85} />
        <path d="M-4 -5.4q3 -1 6 -0.4M-5 4q3 -1 6 0M4 -6.6q2.4 1 4 3" stroke={hairDark} strokeWidth={0.45} opacity={0.6} />
      </g>
      {/* 가마 */}
      <path d="M1.4 -6.4a1.4 1.4 0 1 1 -1 1.6" stroke={hairDark} strokeWidth={0.4} fill="none" opacity={0.5} />
      {rim && (
        <g transform={`scale(${-rimSide} 1)`} fill="none" stroke={rim} strokeLinecap="round" opacity={rimO}>
          <path d="M-4 -11.6Q-11.6 -10 -10.6 2" strokeWidth={1.3} />
          <path d="M-12.6 1.2q0.2 3 2.6 4.2" strokeWidth={0.9} />
          <path d="M-5.6 7l0 7" strokeWidth={0.9} opacity={0.7} />
        </g>
      )}
    </g>
  );
}

/** 입김 한 덩이(x,y = 입 앞). dir = 흩어지는 쪽 */
export function Breath({ x, y, s = 1, c = '#FFFFFF', o = 0.8, dir = 1, delay }: { x: number; y: number; s?: number; c?: string; o?: number; dir?: -1 | 1; delay?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${dir * s} ${s})`} opacity={o}>
      <g className={delay ? 'oap-art-le-breath oap-art-d2' : 'oap-art-le-breath'}>
        <path d="M0 0c2 -4 7 -5 10 -2c3 -3 9 -1 9 3c3 1 3 6 -1 7c-1 3 -6 4 -8 2c-3 2 -8 1 -9 -2c-3 -1 -3 -6 -1 -8z" fill={c} />
      </g>
    </g>
  );
}

/**
 * 떨어지는 물줄기. (x,y0)에서 (x,y1)까지, w = 굵기. 빛 조각이 흘러내린다.
 * clip 이름은 장면마다 고유(ids).
 */
export function Stream({ ids, name, x, y0, y1, w = 2.6, c = '#CFE2FF', hi = '#FFFFFF', o = 0.85, wobble = 0.8 }: { ids: ArtIds; name: string; x: number; y0: number; y1: number; w?: number; c?: string; hi?: string; o?: number; wobble?: number }) {
  const h = y1 - y0;
  const d = `M${r1(x - w / 2)} ${y0}C${r1(x - w / 2 - wobble)} ${r1(y0 + h * 0.4)} ${r1(x - w * 0.3 + wobble)} ${r1(y0 + h * 0.7)} ${r1(x - w * 0.36)} ${y1}H${r1(x + w * 0.36)}C${r1(x + w * 0.3 + wobble)} ${r1(y0 + h * 0.7)} ${r1(x + w / 2 - wobble)} ${r1(y0 + h * 0.4)} ${r1(x + w / 2)} ${y0}Z`;
  let dash = '';
  for (let yy = y0 - 12; yy < y1 + 2; yy += 10) dash += `M${r1(x - w * 0.15)} ${r1(yy)}v4.2`;
  return (
    <g opacity={o}>
      <defs>
        <clipPath id={ids.id(name)}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={c} />
      <g clipPath={ids.url(name)}>
        <path className="oap-art-le-flow" d={dash} stroke={hi} strokeWidth={Math.max(0.8, w * 0.42)} strokeLinecap="round" />
      </g>
    </g>
  );
}
