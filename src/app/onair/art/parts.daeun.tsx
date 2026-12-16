/**
 * 다은이의 하루 공용 부품. viewBox 0 0 400 300 좌표계.
 *  - Petal / Petals / FallenPetals: 벚꽃잎(끝이 살짝 패인 꽃잎). Petals 는 art.daeun.css 의 oap-art-de-fall 로 흩날린다.
 *  - EcoBag: 책 두 권이 삐져나온 베이지 에코백(단독 소품).
 *  - DaeunBack: 서 있거나 걷는 뒷모습(단발 · 하늘색 후드집업 · 오른쪽 어깨의 에코백 · 흰 운동화). 얼굴 없음.
 */
import type { ReactNode } from 'react';
import { rng, r1 } from './palette';
import { BL, DE } from './palette.daeun';

/** 꽃잎 하나의 모양(가운데 0,0 · 길이 약 5) */
export const PETAL_D = 'M0 2.5C-2.1 1.1 -2.1 -1.6 -0.7 -2.5L0 -1.7L0.7 -2.5C2.1 -1.6 2.1 1.1 0 2.5Z';

export function Petal({ x, y, s = 1, r = 0, c = BL.petal, o = 1 }: { x: number; y: number; s?: number; r?: number; c?: string; o?: number }) {
  return <path d={PETAL_D} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill={c} opacity={o} />;
}

/**
 * 흩날리는 꽃잎 — 상자(x0,y0,x1,y1) 안에 n 장. 세 무리가 엇갈려 비스듬히 떨어진다.
 * 무리마다 떨어지는 길이(dist)가 다르게 클래스가 셋.
 */
export function Petals({ seed, n, x0, y0, x1, y1, sMin = 0.7, sMax = 1.3, o = 0.95, colors = [BL.petal, BL.lit, BL.deep] }: { seed: number; n: number; x0: number; y0: number; x1: number; y1: number; sMin?: number; sMax?: number; o?: number; colors?: string[] }) {
  const rnd = rng(seed);
  const ps = Array.from({ length: n }, () => ({
    x: r1(x0 + rnd() * (x1 - x0)),
    y: r1(y0 + rnd() * (y1 - y0)),
    s: r1(sMin + rnd() * (sMax - sMin)),
    r: Math.round(rnd() * 360),
    c: colors[Math.floor(rnd() * colors.length)],
  }));
  const cls = ['oap-art-de-fall', 'oap-art-de-fall2 oap-art-d2', 'oap-art-de-fall oap-art-d3'];
  return (
    <g opacity={o}>
      {cls.map((k, gi) => (
        <g key={gi} className={k}>
          {ps.filter((_, i) => i % 3 === gi).map((p, i) => (
            <path key={i} d={PETAL_D} transform={`translate(${p.x} ${p.y}) rotate(${p.r}) scale(${p.s})`} fill={p.c} />
          ))}
        </g>
      ))}
    </g>
  );
}

/** 바닥에 떨어져 누운 꽃잎(움직이지 않음). sy = 원근으로 납작하게 */
export function FallenPetals({ seed, n, x0, y0, x1, y1, s = 1, sy = 0.6, o = 0.9, colors = [BL.petal, BL.lit, BL.deep] }: { seed: number; n: number; x0: number; y0: number; x1: number; y1: number; s?: number; sy?: number; o?: number; colors?: string[] }) {
  const rnd = rng(seed);
  return (
    <g opacity={o}>
      {Array.from({ length: n }, (_, i) => {
        const y = y0 + rnd() * (y1 - y0);
        // 앞(아래)일수록 크게
        const k = s * (0.6 + ((y - y0) / Math.max(1, y1 - y0)) * 0.7) * (0.8 + rnd() * 0.4);
        const x = x0 + rnd() * (x1 - x0);
        const rr = Math.round(rnd() * 360);
        return <path key={i} d={PETAL_D} transform={`translate(${r1(x)} ${r1(y)}) scale(${r1(k)} ${r1(k * sy)}) rotate(${rr})`} fill={colors[Math.floor(rnd() * colors.length)]} />;
      })}
    </g>
  );
}

/**
 * 벚꽃 덩이 — 둥근 덩이(blobs: [x, y, r]) 몇 개를 겹친 뒤, 꽃송이 같은 작은 점을 빛 쪽엔 밝게·반대쪽엔 짙게 뿌리고
 * 가장자리 바깥에도 몇 점 흩어 윤곽을 부순다. light = 빛이 오는 쪽(-1 왼쪽 위, 1 오른쪽 위).
 * 밤 장면은 색 셋을 바꿔 쓴다.
 */
export function BlossomClump({ blobs, seed, light = 1, base = BL.bloom, lit = BL.bloomLit, deep = BL.bloomDeep, flecks = 9 }: { blobs: [number, number, number][]; seed: number; light?: -1 | 1; base?: string; lit?: string; deep?: string; flecks?: number }) {
  const rnd = rng(seed);
  const litPts: string[] = [];
  const deepPts: string[] = [];
  const edgePts: string[] = [];
  const dot = (x: number, y: number, r: number) => `M${r1(x - r)} ${r1(y)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(r * 2)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-r * 2)} 0Z`;
  for (const [bx, by, br] of blobs) {
    for (let i = 0; i < flecks; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * br * 0.85;
      const x = bx + Math.cos(a) * d;
      const y = by + Math.sin(a) * d;
      const side = (x - bx) * light - (y - by);
      const rr = 0.9 + rnd() * br * 0.07;
      if (side > br * 0.15) litPts.push(dot(x, y, rr));
      else if (side < -br * 0.35) deepPts.push(dot(x, y, rr * 0.9));
    }
    for (let i = 0; i < 3; i++) {
      const a = rnd() * Math.PI * 2;
      const d = br * (0.95 + rnd() * 0.25);
      edgePts.push(dot(bx + Math.cos(a) * d, by + Math.sin(a) * d, 1 + rnd() * br * 0.06));
    }
  }
  const off = light * 0.18;
  return (
    <g>
      <g fill={deep}>
        {blobs.map(([x, y, r], i) => (
          <circle key={i} cx={r1(x - off * r)} cy={r1(y + r * 0.16)} r={r} />
        ))}
      </g>
      <g fill={base}>
        {blobs.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r1(r * 0.88)} />
        ))}
      </g>
      <g fill={lit} opacity={0.4}>
        {blobs.map(([x, y, r], i) => (
          <circle key={i} cx={r1(x + off * r * 1.3)} cy={r1(y - r * 0.24)} r={r1(r * 0.56)} />
        ))}
      </g>
      <path d={edgePts.join('')} fill={base} />
      <path d={deepPts.join('')} fill={deep} />
      <path d={litPts.join('')} fill={lit} />
    </g>
  );
}

/**
 * 에코백(단독). x,y = 바닥 가운데, w·h = 몸통 크기, r = 기울기. strap = 손잡이 고리를 그릴지.
 * 입구에서 책 두 권이 비스듬히 삐져나온다.
 */
export function EcoBag({ x, y, w = 40, h = 44, r = 0, strap = true, light = -1, petals = 0 }: { x: number; y: number; w?: number; h?: number; r?: number; strap?: boolean; light?: -1 | 1; petals?: number }) {
  const hw = w / 2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      {strap && <path d={`M${-hw * 0.55} ${-h}Q${-hw * 0.5} ${-h - h * 0.75} 0 ${-h - h * 0.75}Q${hw * 0.5} ${-h - h * 0.75} ${hw * 0.55} ${-h}`} fill="none" stroke={DE.bagShade} strokeWidth={w * 0.07} />}
      {/* 책 두 권(입구 뒤에서) */}
      <g transform={`translate(${-hw * 0.2} ${-h + 2}) rotate(-8)`}>
        <rect x={-w * 0.18} y={-h * 0.28} width={w * 0.34} height={h * 0.34} fill={DE.book1} />
        <rect x={-w * 0.18} y={-h * 0.28} width={w * 0.34} height={h * 0.05} fill="#FFFFFF" opacity={0.25} />
      </g>
      <g transform={`translate(${hw * 0.28} ${-h + 2}) rotate(10)`}>
        <rect x={-w * 0.12} y={-h * 0.2} width={w * 0.26} height={h * 0.26} fill={DE.book2} />
        <path d={`M${-w * 0.12} ${-h * 0.2 + h * 0.04}h${w * 0.26}`} stroke="#FFFFFF" strokeWidth={w * 0.02} opacity={0.4} />
      </g>
      {/* 몸통 — 아래가 조금 넓고 천이 처짐 */}
      <path d={`M${-hw} ${-h}H${hw}L${hw + w * 0.04} ${-w * 0.06}Q${hw + w * 0.04} 0 ${hw - w * 0.06} 0H${-hw + w * 0.06}Q${-hw - w * 0.04} 0 ${-hw - w * 0.04} ${-w * 0.06}Z`} fill={DE.bag} />
      {/* 그늘 쪽 */}
      <path d={light < 0 ? `M${hw * 0.35} ${-h}H${hw}L${hw + w * 0.04} ${-w * 0.06}Q${hw + w * 0.04} 0 ${hw - w * 0.06} 0H${hw * 0.2}Z` : `M${-hw} ${-h}H${-hw * 0.35}L${-hw * 0.2} 0H${-hw + w * 0.06}Q${-hw - w * 0.04} 0 ${-hw - w * 0.04} ${-w * 0.06}Z`} fill={DE.bagShade} opacity={0.6} />
      {/* 입구 단 */}
      <path d={`M${-hw} ${-h}H${hw}V${-h + h * 0.1}H${-hw}Z`} fill={DE.bagLit} />
      <path d={`M${-hw} ${-h + h * 0.1}H${hw}`} stroke={DE.bagShade} strokeWidth={0.8} opacity={0.7} />
      {/* 천 주름 */}
      <path d={`M${-hw * 0.4} ${-h * 0.6}q${hw * 0.1} ${h * 0.3} 0 ${h * 0.5}M${hw * 0.3} ${-h * 0.5}q${-hw * 0.12} ${h * 0.2} 0 ${h * 0.4}`} stroke={DE.bagShade} strokeWidth={0.9} fill="none" opacity={0.6} />
      {/* 입구에 걸린 꽃잎 */}
      {petals > 0 && (
        <g>
          {Array.from({ length: petals }, (_, i) => (
            <Petal key={i} x={-hw * 0.6 + i * (w / (petals + 0.4))} y={-h + h * 0.05 + (i % 2) * 1.4} s={w / 40} r={i * 70 + 20} c={i % 2 ? BL.lit : BL.petal} />
          ))}
        </g>
      )}
    </g>
  );
}

/**
 * 다은이 뒷모습. x,y = 발 가운데, h = 키(px, 기준 100).
 * stride = 걸음(0 서 있음 ~ 1), rim = 빛 테두리 색, rimSide = 빛이 오는 쪽(-1 왼쪽, 1 오른쪽).
 * bagPetals = 에코백 입구에 걸린 꽃잎 수.
 * tray = 몸 앞에 든 식판(같은 좌표계로 그린 그림, 몸 뒤에 깔려 양끝만 보임). 주면 두 팔을 앞으로 굽히고 에코백은 엉덩이 뒤로 돌아간다.
 * turn = 고개를 돌린 쪽(-1 ~ 1, 머리가 그쪽으로 조금 밀림).
 */
export function DaeunBack({ x, y, h = 100, stride = 0, rim, rimSide = 1, bagPetals = 0, tray, turn = 0 }: { x: number; y: number; h?: number; stride?: number; rim?: string; rimSide?: -1 | 1; bagPetals?: number; tray?: ReactNode; turn?: number }) {
  const s = h / 100;
  const st = stride * 5;
  const hx = turn * 1.6;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {tray}
      {/* 다리(청바지) — 오른발이 뒤로 들려 짧게 */}
      <path d="M-11 -42h10l-0.6 36h-8.2z" fill={DE.pants} />
      <path d={`M1 -42h10l${0.8 + st * 0.2} ${36 - st * 1.4}h-8.6z`} fill={DE.pantsShade} />
      <path d="M-1 -40v4" stroke={DE.pantsShade} strokeWidth={1} />
      {/* 발목 */}
      <path d="M-9.4 -6.4h6.4v2h-6.4z" fill="#D9B396" />
      {/* 흰 운동화 — 왼발 바닥 붙음, 오른발 뒤꿈치 들림(밑창이 보임) */}
      <path d="M-11.4 -4.6q0 -2.4 3 -2.4h6q2.4 0 2.6 2.4l0.2 3.2q0 1.4 -1.4 1.4h-9q-1.6 0 -1.6 -1.4z" fill={DE.shoe} />
      <path d="M-11.4 -1.2h11.8v1q0 1.2 -1.4 1.2h-9q-1.4 0 -1.4 -1.2z" fill={DE.shoeShade} />
      <g transform={`translate(${5.6 + st * 0.3} ${-6.4 - st * 1.4})`}>
        <path d="M-5.2 0q0 -2 3 -2h4.6q2.6 0 2.6 2v4.4q0 1.2 -1.2 1.2h-7.8q-1.2 0 -1.2 -1.2z" fill={DE.shoe} />
        <path d={`M-5.2 ${3 - st * 0.1}h10.2v1.6q0 1.2 -1.2 1.2h-7.8q-1.2 0 -1.2 -1.2z`} fill={DE.shoeShade} />
      </g>
      {/* 왼팔 — 늘어뜨림 / 식판을 들면 팔꿈치까지만(아래팔은 몸 앞으로) */}
      {tray ? (
        <path d="M-13 -74Q-19.6 -71 -20.2 -62L-20.6 -55Q-19.4 -51.6 -15.6 -53.4L-15.2 -62Z" fill={DE.hoodieShade} />
      ) : (
        <g>
          <path d="M-13 -74Q-19 -71 -19.4 -61L-20 -45Q-19.6 -42 -16.4 -42.6L-15.2 -60Z" fill={DE.hoodieShade} />
          <path d="M-20 -46.6l3.8 -0.4v3.4l-3.8 0.4z" fill={DE.hoodieDeep} opacity={0.6} />
          <path d="M-19.8 -42.6q-0.4 4 1.6 5.4q2.4 0.6 2.6 -2.2l0.2 -3.4z" fill="#E7BC98" />
        </g>
      )}
      {/* 후드집업 몸통 */}
      <path d="M-12 -76Q-15.4 -75 -15.8 -70L-15.2 -45Q-15.2 -41 -11 -41H11Q15.2 -41 15.2 -45L15.8 -70Q15.4 -75 12 -76Q0 -79 -12 -76Z" fill={DE.hoodie} />
      {/* 밑단 고무단 · 등 가운데 솔기 */}
      <path d="M-15.2 -45.6H15.2V-43Q15.2 -41 11 -41H-11Q-15.2 -41 -15.2 -43Z" fill={DE.hoodieShade} />
      <path d="M0 -66V-46" stroke={DE.hoodieShade} strokeWidth={0.9} opacity={0.6} />
      {/* 등에 눕힌 모자(후드) */}
      <path d="M-10 -77Q0 -80.6 10 -77Q11.4 -67 0 -63.4Q-11.4 -67 -10 -77Z" fill={DE.hoodieShade} />
      <path d="M-7.4 -75.6Q0 -78 7.4 -75.6Q7.6 -69.4 0 -67Q-7.6 -69.4 -7.4 -75.6Z" fill={DE.hoodieDeep} opacity={0.5} />
      <path d="M-10 -77Q-11.4 -67 0 -63.4" stroke={DE.hoodieLit} strokeWidth={0.8} fill="none" opacity={0.5} />
      {tray ? (
        <g>
          {/* 오른팔(팔꿈치까지) · 엉덩이 뒤로 돌아간 에코백 */}
          <path d="M13 -74Q19.6 -71 20.2 -62L20.6 -55Q19.4 -51.6 15.6 -53.4L15.2 -62Z" fill={DE.hoodieShade} />
          <path d="M7 -76.6Q12 -66 14 -46" stroke={DE.bagShade} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          <g transform="translate(13 -22)">
            <EcoBag x={0} y={0} w={18} h={21} r={6} strap={false} light={1} petals={bagPetals} />
          </g>
        </g>
      ) : (
        <g>
          {/* 오른팔 — 가방끈을 잡느라 팔꿈치가 조금 굽음 */}
          <path d="M13 -74Q19 -71 19.6 -62L19 -50Q17.6 -47.6 15.6 -49L15.4 -61Z" fill={DE.hoodieShade} />
          {/* 에코백 끈(어깨 → 몸 옆) */}
          <path d="M8 -76.6Q15 -76 16 -70L19.4 -54" stroke={DE.bagShade} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          {/* 에코백 — 오른쪽 엉덩이 옆에 매달림 */}
          <g transform="translate(23 -27)">
            <EcoBag x={0} y={0} w={20} h={24} r={-4} strap={false} light={1} petals={bagPetals} />
          </g>
          {/* 오른손(끈 아래쪽을 쥠) */}
          <path d="M15.4 -50.4q-1 3.4 1 5q2.6 1 3.8 -1.4l-0.4 -4.4z" fill="#E7BC98" />
        </g>
      )}
      {/* 목 */}
      <path d="M-3.4 -81h6.8v5.4h-6.8z" fill="#D9AD8A" />
      {/* 단발 — 귀 아래에서 똑 떨어지는 단발, 끝이 살짝 안으로 */}
      <g transform={`translate(${hx} 0)`}>
        <path d="M-9.6 -88Q-10 -99.4 0 -99.6Q10 -99.4 9.6 -88L10.2 -80.6Q9.4 -78.6 7 -79.2Q0 -77.8 -7 -79.2Q-9.4 -78.6 -10.2 -80.6Z" fill={DE.hair} />
        <path d="M-5 -95Q0 -98 5.6 -95.6" stroke={DE.hairLit} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        <path d="M-3 -86v6M2 -87v7" stroke={DE.hairLit} strokeWidth={0.6} opacity={0.6} />
      </g>
      {rim && (
        <g stroke={rim} fill="none" strokeLinecap="round" opacity={0.95} transform={`scale(${rimSide} 1)`}>
          <path d="M5 -98.4Q9.6 -96 9.6 -88L10.2 -81" strokeWidth={1.4} />
          <path d="M13 -75.4Q15.6 -74.6 15.8 -70L15.4 -56" strokeWidth={1.3} />
          <path d="M19.4 -66L19.6 -60" strokeWidth={1.2} />
          <path d="M11 -40.6l0.8 30" strokeWidth={1} />
        </g>
      )}
    </g>
  );
}
