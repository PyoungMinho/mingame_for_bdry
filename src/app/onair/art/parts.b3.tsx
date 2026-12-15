/**
 * 한솔 씨의 하루(20대 편) 공용 부품. viewBox 0 0 400 300 좌표계.
 *  - HansolBack: 바깥에서 걷는 뒷모습(짙은 남색 롱패딩 + 겨자색 목도리). 얼굴 없음.
 *  - Breath: 입김(art.b3.css 의 oap-art-b3-breath).
 *  - Snow: 눈발(결정론 난수, oap-art-b3-snow).
 */
import { rng, r1 } from './palette';
import { HS } from './palette.b3';

/**
 * 롱패딩 뒷모습. x,y = 발 가운데, h = 키(px).
 * rim = 역광 테두리 색(빛이 오는 쪽 가장자리), rimSide = -1 왼쪽 / 1 오른쪽.
 * stride = 걸음(0 서 있음 ~ 1 크게), tail = 목도리 꼬리가 등 뒤로 늘어진 쪽.
 */
export function HansolBack({ x, y, h = 60, rim, rimSide = 1, stride = 0.5, tail = -1 }: { x: number; y: number; h?: number; rim?: string; rimSide?: -1 | 1; stride?: number; tail?: -1 | 1 }) {
  const s = h / 100;
  const st = stride * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* 다리 · 신발(한 발은 앞으로 내디뎌 조금 짧게) */}
      <path d={`M-8 -24h7l${-0.4 - st * 0.2} 22h-6.4z`} fill={HS.pants} />
      <path d={`M1 -24h7l${0.4 + st * 0.2} ${22 - st}h-6.6z`} fill={HS.pants} />
      <ellipse cx={-4.8 - st * 0.3} cy={-1.4} rx={4.6} ry={2.2} fill={HS.shoe} />
      <ellipse cx={5 + st * 0.3} cy={-2.6 - st} rx={4.4} ry={2} fill={HS.shoe} />
      {/* 롱패딩 몸통 */}
      <path d="M-12 -74Q-17 -71 -17 -62L-18.5 -25Q-18.5 -21 -14 -21H14Q18.5 -21 18.5 -25L17 -62Q17 -71 12 -74Q0 -78 -12 -74Z" fill={HS.coat} />
      {/* 팔(양옆, 살짝 떨어져) */}
      <path d="M-15 -70Q-21 -66 -21 -56L-22 -38Q-21.6 -34 -18 -35L-16 -56Z" fill={HS.coatShade} />
      <path d="M15 -70Q21 -66 21 -56L22 -38Q21.6 -34 18 -35L16 -56Z" fill={HS.coatShade} />
      <ellipse cx={-20} cy={-35} rx={2.8} ry={3.2} fill={HS.glove} />
      <ellipse cx={20} cy={-35} rx={2.8} ry={3.2} fill={HS.glove} />
      {/* 누빔 줄 */}
      <path d="M-16.4 -60q16.4 3 32.8 0M-17 -49q17 3 34 0M-17.6 -38q17.6 3 35.2 0M-18 -28q18 2.6 36 0" stroke={HS.coatLine} strokeWidth={1.4} fill="none" />
      <path d="M0 -74V-21" stroke={HS.coatShade} strokeWidth={1} opacity={0.6} />
      {/* 접힌 모자 */}
      <path d="M-10 -76Q0 -80 10 -76Q11 -68 0 -66Q-11 -68 -10 -76Z" fill={HS.coatLine} />
      {/* 목도리 — 목에 감고 꼬리 하나가 등으로 */}
      <path d="M-9.5 -83Q0 -86 9.5 -83L10.5 -75Q0 -71.5 -10.5 -75Z" fill={HS.scarf} />
      <path d="M-9.5 -79Q0 -76 9.5 -79" stroke={HS.scarfShade} strokeWidth={1.2} fill="none" />
      <path d={`M${tail * 3} -76l${tail * 1} 20h${tail * 6.4}l${tail * 0.6} -21z`} fill={HS.scarfShade} />
      <path d={`M${tail * 4} -56v2.6M${tail * 6} -56v2.6M${tail * 8} -56v2.6`} stroke={HS.scarfShade} strokeWidth={1} />
      {/* 머리(뒤통수) */}
      <circle cx={0} cy={-91} r={8.6} fill={HS.hair} />
      <path d="M-8 -88q8 5 16 0v4q-8 3 -16 0z" fill={HS.hair} />
      {rim && (
        <g stroke={rim} fill="none" strokeLinecap="round" strokeWidth={1.6} opacity={0.9} transform={`scale(${rimSide} 1)`}>
          <path d="M5 -98.6a8.6 8.6 0 0 1 3.4 6" />
          <path d="M9.4 -82.6l1 7" stroke={HS.scarfLit} strokeWidth={2} />
          <path d="M15 -70Q21 -66 21 -56L22 -38" />
          <path d="M17.4 -30L18.4 -24" />
          <path d="M7.6 -22L8.2 -4" strokeWidth={1.2} />
        </g>
      )}
    </g>
  );
}

/** 입김 한 덩이(x,y = 입 앞). dir = 흩어지는 쪽 */
export function Breath({ x, y, s = 1, c = '#FFFFFF', o = 0.8, dir = 1, delay }: { x: number; y: number; s?: number; c?: string; o?: number; dir?: -1 | 1; delay?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${dir * s} ${s})`} opacity={o}>
      <g className={delay ? 'oap-art-b3-breath oap-art-d2' : 'oap-art-b3-breath'}>
        <path d="M0 0c2 -4 7 -5 10 -2c3 -3 9 -1 9 3c3 1 3 6 -1 7c-1 3 -6 4 -8 2c-3 2 -8 1 -9 -2c-3 -1 -3 -6 -1 -8z" fill={c} />
      </g>
    </g>
  );
}

/** 눈발 — 상자(x0,y0,x1,y1) 안에 n 개, 두 무리가 엇갈려 내린다 */
export function Snow({ seed, n, x0, y0, x1, y1, c = '#FFFFFF', o = 0.85, rMin = 0.8, rMax = 1.8 }: { seed: number; n: number; x0: number; y0: number; x1: number; y1: number; c?: string; o?: number; rMin?: number; rMax?: number }) {
  const rnd = rng(seed);
  const flakes = Array.from({ length: n }, () => ({
    x: r1(x0 + rnd() * (x1 - x0)),
    y: r1(y0 + rnd() * (y1 - y0)),
    r: r1(rMin + rnd() * (rMax - rMin)),
  }));
  const cls = ['oap-art-b3-snow', 'oap-art-b3-snow oap-art-d2', 'oap-art-b3-snow oap-art-d3'];
  return (
    <g fill={c} opacity={o}>
      {cls.map((k, gi) => (
        <g key={gi} className={k}>
          {flakes.filter((_, i) => i % 3 === gi).map((f, i) => (
            <circle key={i} cx={f.x} cy={f.y} r={f.r} />
          ))}
        </g>
      ))}
    </g>
  );
}
