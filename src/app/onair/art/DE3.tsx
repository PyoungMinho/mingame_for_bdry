/**
 * b3-s11 12:30 — 학생식당, 학식 줄에서 만난 동기와 빈자리 찾기. 한낮: 저 안쪽 오른쪽 창으로 들어오는 밝은 정오 볕 + 천장 등.
 * 구도(약간 높은 눈높이에서 내려다봄):
 *  뒤 = 오른쪽 끝 큰 창과 그 볕이 든 창가의 빈 두 자리(작은 탁자 · 빈 의자 둘), 왼쪽 배식대와 메뉴판, 천장 등.
 *  가운데 = 양옆으로 멀어지는 식탁 줄과 밥 먹는 학생들(이쪽 줄은 등, 건너편 줄은 숙인 정수리 — 머리 모양 · 어깨 높이 ·
 *  기울기 · 팔 자세를 서로 다르게, 멀수록 대비를 낮춤).
 *  앞 = 통로에 나란히 선 두 사람의 뒷모습: 왼쪽 다은이(단발 · 하늘색 후드집업 · 엉덩이 뒤 에코백),
 *  오른쪽 동기(긴 포니테일 · 올리브색 셔츠, 다은이보다 키가 큼). 몸 앞 식판의 양끝 — 국그릇과 돈가스 — 이 몸 옆으로 보임.
 *  둘 다 고개를 오른쪽 창가 쪽으로.
 * 움직임: 국의 김.
 */
import type { ReactNode } from 'react';
import { P, useArtIds } from './palette';
import { Glow, GlowDef, Lines, Steam, VGrad, Vignette, VignetteDef } from './parts';
import { DaeunBack } from './parts.daeun';

const T = {
  wall: '#F2E8D8',
  wallLow: '#E4D6C0',
  floor: '#D8CCB6',
  floorNear: '#C9BBA2',
  window: '#FFF9EA',
  sun: '#FFF1CC',
  table: '#EFE7D8',
  tableEdge: '#B4A48A',
  seat: '#7E8C98',
  tray: '#C8D2C2',
  trayEdge: '#99A893',
  haze: '#F3EBDD',
} as const;

/** 식판 한 장(위에서 비스듬히 본 면). 가운데 0,0. 양끝에 국그릇(왼쪽)과 돈가스(오른쪽) */
function Tray({ y = -61, steam = true }: { y?: number; steam?: boolean }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x={-35} y={-7} width={70} height={15} rx={3} fill={T.trayEdge} />
      <rect x={-34} y={-7.4} width={68} height={13} rx={2.6} fill={T.tray} />
      {/* 국그릇 */}
      <ellipse cx={-25} cy={0} rx={7.6} ry={4.2} fill="#F6F2EA" />
      <ellipse cx={-25} cy={-0.4} rx={6.2} ry={3.2} fill="#C98A4A" />
      <path d="M-28 -0.6h2.4M-23 0.6h2" stroke="#6E8A3E" strokeWidth={1} strokeLinecap="round" />
      <path d="M-30 -1.4q2 -1.6 5 -1.6" stroke="#E9B47A" strokeWidth={0.8} fill="none" />
      {/* 돈가스 + 양배추 */}
      <path d="M17 -1Q18 -5 25 -5Q32 -5 33 -1Q33 4 25 4Q17 4 17 -1Z" fill="#C98A3E" />
      <path d="M19 -2Q20 -4 25 -4Q30 -4 31 -2" stroke="#E8B260" strokeWidth={1} fill="none" />
      <path d="M20 -0.4q5 2 11 -0.6" stroke="#6A3A1E" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d="M22 -3.4l-1 6M26 -4l-1 7M29.6 -3.6l-0.8 6" stroke="#A86A2C" strokeWidth={0.6} />
      <path d="M12 2q2 -3 5 -1q-1 3 -5 1z" fill="#E6EFD2" />
      {steam && <Steam x={-25} y={-3} s={0.7} c="#FFFFFF" o={0.75} />}
    </g>
  );
}

/** 동기(긴 포니테일 · 올리브 셔츠 · 검은 바지) 뒷모습. x,y = 발 가운데, h = 키 */
function FriendBack({ x, y, h, tray }: { x: number; y: number; h: number; tray: ReactNode }) {
  const s = h / 100;
  const shirt = '#8C9468';
  const shirtShade = '#6E7650';
  const hair = '#3A2A24';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {tray}
      {/* 다리 · 검은 운동화(무게를 왼발에) */}
      <path d="M-10.6 -42h9.6l-1 36.4h-8z" fill="#2A2A32" />
      <path d="M1 -42h9.6l1.6 35.6h-8z" fill="#22222A" />
      <path d="M-11.4 -4.6q0 -2.2 3 -2.2h6q2.4 0 2.4 2.2v3.2q0 1.4 -1.4 1.4h-8.8q-1.4 0 -1.4 -1.4z" fill="#1A1A20" />
      <path d="M2.4 -5q0 -2.2 3 -2.2h6q2.4 0 2.4 2.2v3.4q0 1.4 -1.4 1.4h-8.8q-1.4 0 -1.4 -1.4z" fill="#1A1A20" />
      <path d="M-11.4 -1.2h11.4M2.4 -1.6h11.4" stroke="#E8E4DC" strokeWidth={1} />
      {/* 셔츠(엉덩이를 덮음) */}
      <path d="M-12.6 -77Q-16.4 -76 -16.8 -70L-16.4 -40Q-16 -37 -12 -37H12Q16 -37 16.4 -40L16.8 -70Q16.4 -76 12.6 -77Q0 -80 -12.6 -77Z" fill={shirt} />
      <path d="M2 -78Q12 -77 16.6 -70L16.4 -40Q16 -37 12 -37H6Z" fill={shirtShade} opacity={0.45} />
      <path d="M-12 -70q12 3 24 0" stroke={shirtShade} strokeWidth={1} fill="none" />
      <path d="M0 -70V-38" stroke={shirtShade} strokeWidth={0.8} opacity={0.5} />
      {/* 팔(팔꿈치까지, 아래팔은 몸 앞으로) */}
      <path d="M-13.6 -75Q-20.4 -72 -21 -63L-21.2 -55Q-20 -51.6 -16 -53.4L-15.8 -63Z" fill={shirtShade} />
      <path d="M13.6 -75Q20.4 -72 21 -63L21.2 -55Q20 -51.6 16 -53.4L15.8 -63Z" fill={shirtShade} />
      {/* 목 · 머리(오른쪽 창가로 고개를 돌림) · 높이 묶은 포니테일 */}
      <path d="M-3 -83h6.4v6h-6.4z" fill="#C99C7C" />
      <g transform="translate(2.4 0)">
        <ellipse cx={0} cy={-91} rx={8.8} ry={9.6} fill={hair} />
        <path d="M-8.4 -87q8 4 16.8 0v4q-8 3 -16.8 0z" fill={hair} />
        {/* 묶은 자리 · 꼬리(등으로 길게) */}
        <circle cx={1} cy={-96} r={2.2} fill="#2A1E1A" />
        <path d="M0 -96Q-4 -84 -2 -70Q0 -62 3 -60Q5 -66 4 -76Q4 -88 2 -96Z" fill={hair} />
        <path d="M-1 -88Q-2 -78 1 -66" stroke="#5C4438" strokeWidth={0.8} fill="none" />
        <path d="M-5 -97Q0 -100 5 -97.6" stroke="#5C4438" strokeWidth={1.2} fill="none" strokeLinecap="round" />
      </g>
      {/* 창 쪽(오른쪽) 빛 테두리 */}
      <g stroke="#FFF2D2" strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.85}>
        <path d="M7 -98Q11.6 -95 11.2 -88" />
        <path d="M13 -76.4Q16.6 -75.4 16.8 -70L16.6 -50" />
      </g>
    </g>
  );
}

type Hair = 'short' | 'long' | 'bun' | 'tail' | 'cap' | 'hood' | 'curly';

/**
 * 이쪽 줄 학생(식탁 앞에 앉은 등). x,y = 식탁 윗면 높이의 몸 가운데, s = 크기.
 * lean = 기울기, sh = 어깨 폭 비율, up = 어깨 높이(웅크리면 +), arm = 팔꿈치를 옆으로 뺀 쪽(-1/0/1).
 */
function NearDiner({ x, y, s, hair, cloth, style, lean = 0, sh = 1, up = 0, arm = 0, hx = 0 }: { x: number; y: number; s: number; hair: string; cloth: string; style: Hair; lean?: number; sh?: number; up?: number; arm?: -1 | 0 | 1; hx?: number }) {
  const w = 13 * sh;
  const top = -24 + up;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g transform={`rotate(${lean} 0 14)`}>
        {/* 팔꿈치를 옆으로(밥 먹는 팔) */}
        {arm !== 0 && <path d={`M${arm * w * 0.8} ${top + 4}Q${arm * (w + 9)} ${top + 10} ${arm * (w + 7)} ${top + 22}L${arm * (w - 1)} ${top + 20}Z`} fill={cloth} />}
        {/* 등 */}
        <path d={`M${-w} 16V${top + 8}Q${-w} ${top} ${-w + 6} ${top - 1}H${w - 6}Q${w} ${top} ${w} ${top + 8}V16Z`} fill={cloth} />
        <path d={`M${w * 0.3} ${top - 1}H${w - 6}Q${w} ${top} ${w} ${top + 8}V16H${w * 0.3}Z`} fill="#000" opacity={0.08} />
        <path d={`M${-w + 4} ${top}H${w - 4}`} stroke="#FFF4DA" strokeWidth={1.2} opacity={0.5} />
        {style === 'hood' && <path d={`M-9 ${top - 2}Q0 ${top - 6} 9 ${top - 2}Q9 ${top + 9} 0 ${top + 11}Q-9 ${top + 9} -9 ${top - 2}Z`} fill={cloth} stroke="#000" strokeOpacity={0.15} strokeWidth={0.8} />}
        {/* 목 */}
        {style !== 'long' && style !== 'hood' && <path d={`M-3.4 ${top - 6}h6.8v6h-6.8z`} fill={P.skinShade} />}
        {/* 머리 */}
        <g transform={`translate(${hx} 0)`}>
          {style === 'long' ? (
            <path d={`M-8.6 ${top - 10}Q-8.6 ${top - 22} 0 ${top - 22}Q8.6 ${top - 22} 8.6 ${top - 10}L10 ${top + 10}Q0 ${top + 13} -10 ${top + 10}Z`} fill={hair} />
          ) : style === 'curly' ? (
            <g fill={hair}>
              <circle cx={0} cy={top - 12} r={9} />
              <circle cx={-6} cy={top - 7} r={4.6} />
              <circle cx={6} cy={top - 7} r={4.6} />
              <circle cx={-5} cy={top - 18} r={4.6} />
              <circle cx={5} cy={top - 18} r={4.6} />
            </g>
          ) : (
            <ellipse cx={0} cy={top - 12} rx={8} ry={8.8} fill={style === 'hood' ? cloth : hair} />
          )}
          {style === 'bun' && <circle cx={0} cy={top - 22} r={4.4} fill={hair} />}
          {style === 'tail' && <path d={`M-2 ${top - 10}Q-3 ${top + 2} 0 ${top + 6}Q3 ${top + 2} 2 ${top - 10}Z`} fill={hair} />}
          {style === 'cap' && (
            <g>
              <path d={`M-8.4 ${top - 12}Q-8.4 ${top - 22} 0 ${top - 22}Q8.4 ${top - 22} 8.4 ${top - 12}Z`} fill="#3E5674" />
              <path d={`M-3 ${top - 12}h6`} stroke="#E8E4DC" strokeWidth={1.2} />
            </g>
          )}
          {style === 'hood' && <path d={`M-6 ${top - 14}Q0 ${top - 19} 6 ${top - 14}`} stroke="#000" strokeOpacity={0.15} strokeWidth={1} fill="none" />}
          {/* 정수리 빛 */}
          {style !== 'hood' && style !== 'cap' && <path d={`M-4 ${top - 19}Q0 ${top - 21} 4 ${top - 19}`} stroke="#FFF0D0" strokeWidth={1.2} fill="none" opacity={0.6} strokeLinecap="round" />}
        </g>
      </g>
    </g>
  );
}

/** 건너편 줄 학생 — 식판 위로 고개를 숙여 정수리만(얼굴 없음). x,y = 식탁 윗면 높이의 가운데 */
function FarDiner({ x, y, s, hair, cloth, tilt = 0, part = true, sh = 1 }: { x: number; y: number; s: number; hair: string; cloth: string; tilt?: number; part?: boolean; sh?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${tilt} 0 0)`}>
      <path d={`M${-13 * sh} 0Q${-13 * sh} -12 ${-6 * sh} -13H${6 * sh}Q${13 * sh} -12 ${13 * sh} 0Z`} fill={cloth} />
      <ellipse cx={0} cy={-13} rx={7.6} ry={6.6} fill={hair} />
      {part && <path d="M0 -18.6v6" stroke="#FFF0D0" strokeWidth={0.8} opacity={0.5} />}
      <path d="M-4 -17.4Q0 -19.4 4 -17.4" stroke="#FFF0D0" strokeWidth={1} fill="none" opacity={0.5} />
    </g>
  );
}

/** 식탁(가로로 긴 판). y = 윗면 앞 모서리, depth = 윗면 깊이, 위에 식판 */
function Table({ x0, x1, y, depth, trays }: { x0: number; x1: number; y: number; depth: number; trays: number[] }) {
  return (
    <g>
      <path d={`M${x0} ${y - depth}H${x1}L${x1 + depth * 0.2} ${y}H${x0 - depth * 0.2}Z`} fill={T.table} />
      <path d={`M${x0 - depth * 0.2} ${y}H${x1 + depth * 0.2}V${y + depth * 0.22}H${x0 - depth * 0.2}Z`} fill={T.tableEdge} />
      {trays.map((tx) => (
        <g key={tx}>
          <rect x={tx - depth * 0.7} y={y - depth * 0.78} width={depth * 1.4} height={depth * 0.6} rx={depth * 0.06} fill={T.tray} />
          <ellipse cx={tx - depth * 0.35} cy={y - depth * 0.5} rx={depth * 0.2} ry={depth * 0.12} fill="#E8B880" />
          <ellipse cx={tx + depth * 0.3} cy={y - depth * 0.48} rx={depth * 0.22} ry={depth * 0.13} fill="#F6F2EA" />
        </g>
      ))}
    </g>
  );
}

/** 식탁 앞 긴 의자(이쪽 줄 학생이 앉음). y = 앉는 면, th = 두께 */
function Bench({ x0, x1, y, th }: { x0: number; x1: number; y: number; th: number }) {
  return (
    <g>
      <path d={`M${x0} ${y}H${x1}V${y + th}H${x0}Z`} fill={T.seat} />
      <path d={`M${x0} ${y}H${x1}`} stroke="#A9B6C0" strokeWidth={th * 0.3} />
      <path d={`M${x0 + th * 2} ${y + th}v${th * 2.4}M${x1 - th * 2} ${y + th}v${th * 2.4}`} stroke="#5E6A74" strokeWidth={th * 0.6} />
    </g>
  );
}

export function DE3Art() {
  const ids = useArtIds('de3');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wall], [1, T.wallLow]]} />
        <VGrad ids={ids} name="floor" stops={[[0, T.floor], [1, T.floorNear]]} />
        <VGrad ids={ids} name="haze" stops={[[0, T.haze, 0], [0.25, T.haze, 0.55], [0.75, T.haze, 0.4], [1, T.haze, 0]]} />
        <VGrad ids={ids} name="shaft" x1="1" x2="0" y1="0" y2="0.6" stops={[[0, T.sun, 0.55], [1, T.sun, 0]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={1} mid={0.45} />
        <GlowDef ids={ids} name="lamp" color="#FFF6E0" core={0.7} mid={0.25} />
        <VignetteDef ids={ids} color="#6A5236" o={0.38} />
      </defs>

      {/* 뒤 — 벽 · 천장 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 0H400V22L0 34Z" fill="#E9DFCE" />
      {[60, 150, 240, 330].map((x, i) => (
        <g key={x}>
          <rect x={x - 22} y={10 - i * 1.6} width={44} height={4} rx={2} fill="#FFFDF4" />
          <Glow ids={ids} name="lamp" cx={x} cy={22} rx={50} ry={20} o={0.6} />
        </g>
      ))}
      {/* 왼쪽 배식대 · 메뉴판 */}
      <path d="M0 60H120V112H0Z" fill="#D9CCB4" />
      <path d="M0 86H120V112H0Z" fill="#B9AC96" />
      <path d="M0 86H120" stroke="#F6EEDC" strokeWidth={1.4} />
      <rect x={14} y={40} width={34} height={20} rx={2} fill="#3E4A44" />
      <rect x={56} y={40} width={34} height={20} rx={2} fill="#3E4A44" />
      <Lines x={19} y={46} w={22} rows={3} gap={4.6} c="#E6E2D0" th={1.2} />
      <Lines x={61} y={46} w={22} rows={3} gap={4.6} c="#E6E2D0" th={1.2} />
      {/* 배식대 앞 줄 선 사람들(작게, 흐리게) */}
      {[18, 34, 52, 70, 88].map((x, i) => (
        <g key={x} fill={['#A8A0A6', '#9AA2AA', '#B3A699', '#A0A8A0', '#ABA2B0'][i]}>
          <ellipse cx={x} cy={80 - (i % 2)} rx={4} ry={4.4} />
          <path d={`M${x - 6} 100V90Q${x - 6} 85 ${x - 2} 85H${x + 2}Q${x + 6} 85 ${x + 6} 90V100Z`} />
        </g>
      ))}

      {/* 오른쪽 끝 큰 창 — 정오 볕 */}
      <path d="M190 34H400V118H190Z" fill="#E2D2BA" />
      <rect x={196} y={38} width={204} height={78} fill={T.window} />
      <g stroke="#E2D2BA" strokeWidth={3}>
        <path d="M246 38V116M298 38V116M350 38V116M196 76H400" />
      </g>
      {/* 창밖 — 연한 나무(벚꽃 진 연둣빛 잎) */}
      <path d="M196 116Q220 96 248 104Q270 90 300 102Q330 92 356 104Q380 96 400 104V116Z" fill="#DCE8C2" opacity={0.8} />
      <Glow ids={ids} name="sun" cx={300} cy={84} rx={170} ry={80} />

      {/* 바닥 */}
      <path d="M0 118H400V300H0Z" fill={ids.url('floor')} />
      <path d="M0 118H400" stroke="#BFAF96" strokeWidth={1} />
      {/* 창에서 바닥으로 길게 눕는 볕 */}
      <path d="M196 118L400 118L400 190L120 260L150 160Z" fill={ids.url('shaft')} />
      <path d="M0 118H400" stroke="#FFF6DE" strokeWidth={0.8} opacity={0.6} />

      {/* 창가 바 자리 — 창을 보고 앉은 사람들(역광, 흐리게) 사이에 볕이 든 빈 두 자리 */}
      <g>
        <ellipse cx={290} cy={134} rx={44} ry={8} fill="#FFF4D2" opacity={0.8} />
        {/* 바 상판 */}
        <path d="M196 110H400V115H196Z" fill="#F6EEDC" />
        <path d="M196 115H400V118H196Z" fill={T.tableEdge} opacity={0.8} />
        {[214, 236, 258].map((x, i) => (
          <NearDiner key={x} x={x} y={116} s={0.34} hair={['#8A7A70', '#7A6E6A', '#948276'][i]} cloth={['#C2B4A2', '#B2AEA6', '#C8B6AC'][i]} style={(['short', 'long', 'tail'] as const)[i]} lean={[-4, 3, 0][i]} />
        ))}
        {[326, 350, 374].map((x, i) => (
          <NearDiner key={x} x={x} y={116} s={0.34} hair={['#7E7270', '#8E7C70', '#7A7076'][i]} cloth={['#B6B2A6', '#CBB8A4', '#AEB4B0'][i]} style={(['bun', 'short', 'cap'] as const)[i]} lean={[2, -5, 4][i]} sh={[0.9, 1.1, 1][i]} />
        ))}
        {/* 빈 둥근 의자 둘(볕을 받아 밝음) */}
        {[282, 302].map((x) => (
          <g key={x}>
            <path d={`M${x} 124v12M${x - 4} 138l4 -4l4 4`} stroke="#8E9AA4" strokeWidth={1.2} fill="none" />
            <ellipse cx={x} cy={123} rx={6} ry={2.2} fill="#FFFBF0" />
            <ellipse cx={x} cy={124} rx={6} ry={2.2} fill="#C9C2B4" opacity={0.6} />
            <ellipse cx={x} cy={122.6} rx={6} ry={2} fill="#FFFDF6" />
          </g>
        ))}
        {/* 사람들 의자 다리 */}
        <g stroke="#9AA2A8" strokeWidth={1} opacity={0.6}>
          <path d="M214 120v16M236 120v16M258 120v16M326 120v16M350 120v16M374 120v16" />
        </g>
      </g>

      {/* 가운데 — 먼 식탁 줄(작게) */}
      <FarDiner x={80} y={128} s={0.4} hair="#5A4A44" cloth="#A69A8E" tilt={-6} />
      <FarDiner x={128} y={128} s={0.42} hair="#3A3438" cloth="#8E9AA8" sh={1.1} />
      <FarDiner x={178} y={128} s={0.4} hair="#6E5A4A" cloth="#B49A88" tilt={8} part={false} />
      <FarDiner x={346} y={130} s={0.42} hair="#3E3438" cloth="#9AA28E" tilt={5} />
      <FarDiner x={384} y={130} s={0.42} hair="#5A4840" cloth="#B0A0B4" sh={0.9} />
      <Table x0={56} x1={206} y={134} depth={8} trays={[80, 128, 178]} />
      <Table x0={330} x1={410} y={136} depth={8} trays={[346, 384]} />
      <Bench x0={60} x1={204} y={144} th={2.4} />
      <Bench x0={334} x1={410} y={146} th={2.4} />
      <NearDiner x={92} y={138} s={0.42} hair="#2E2A30" cloth="#C9B48E" style="short" lean={-5} />
      <NearDiner x={142} y={138} s={0.4} hair="#4A3A34" cloth="#9A5A54" style="long" sh={0.9} />
      <NearDiner x={190} y={138} s={0.42} hair="#2A2630" cloth="#6A7E94" style="cap" lean={4} up={2} />
      <NearDiner x={364} y={140} s={0.44} hair="#3A3036" cloth="#E2D8C8" style="bun" sh={0.9} lean={-3} />

      {/* 먼 줄을 공기에 묻음(전체 폭 띠) */}
      <rect x={0} y={96} width={400} height={56} fill={ids.url('haze')} />

      {/* 가운데 줄 */}
      <FarDiner x={36} y={158} s={0.58} hair="#3A3036" cloth="#7A8A9A" tilt={-4} />
      <FarDiner x={90} y={158} s={0.6} hair="#6A4E3E" cloth="#C99A7A" tilt={10} part={false} sh={0.9} />
      <FarDiner x={146} y={158} s={0.58} hair="#2A2630" cloth="#A3AE92" sh={1.12} />
      <FarDiner x={340} y={162} s={0.6} hair="#4A3A34" cloth="#8E7EA0" tilt={-8} />
      <Table x0={10} x1={176} y={166} depth={11} trays={[36, 90, 146]} />
      <Table x0={318} x1={420} y={170} depth={11} trays={[340, 392]} />
      <Bench x0={0} x1={172} y={181} th={3.4} />
      <Bench x0={320} x1={420} y={185} th={3.4} />
      <NearDiner x={30} y={172} s={0.6} hair="#2E2A30" cloth="#5A6A7E" style="hood" lean={-8} up={3} />
      <NearDiner x={84} y={172} s={0.58} hair="#7A5A44" cloth="#E0CFB2" style="curly" sh={0.92} arm={1} />
      <NearDiner x={142} y={172} s={0.6} hair="#2A2430" cloth="#3E4A5E" style="tail" lean={6} sh={1.05} />
      <NearDiner x={346} y={176} s={0.62} hair="#3A3438" cloth="#B85A4A" style="short" lean={-4} sh={1.12} up={-2} arm={-1} />
      <NearDiner x={396} y={176} s={0.6} hair="#5A463A" cloth="#7A9A86" style="long" lean={5} />

      {/* 가까운 줄(양끝, 크게) */}
      <FarDiner x={44} y={204} s={0.82} hair="#2E2A30" cloth="#A08E7A" tilt={6} sh={1.1} />
      <Table x0={-20} x1={112} y={214} depth={15} trays={[44]} />
      <Bench x0={-20} x1={116} y={235} th={4.6} />
      <NearDiner x={22} y={222} s={0.84} hair="#3A3036" cloth="#8A6E8E" style="bun" lean={-6} sh={0.95} arm={1} hx={-1.4} />
      <NearDiner x={90} y={222} s={0.82} hair="#2A2630" cloth="#D9D2C2" style="short" lean={7} up={4} sh={1.1} />
      <FarDiner x={376} y={208} s={0.84} hair="#4A3A30" cloth="#6E8296" tilt={-10} />
      <Table x0={330} x1={420} y={218} depth={15} trays={[376]} />
      <Bench x0={326} x1={420} y={239} th={4.6} />
      <NearDiner x={360} y={226} s={0.86} hair="#2E2830" cloth="#C9A65A" style="cap" lean={-5} sh={1.15} up={-1} />

      {/* 앞 — 통로에 나란히 선 두 사람 */}
      <ellipse cx={204} cy={256} rx={62} ry={6} fill="#7A6A54" opacity={0.25} />
      <DaeunBack x={176} y={254} h={108} turn={0.8} rim="#FFF2D6" rimSide={1} tray={<Tray />} />
      <FriendBack x={236} y={256} h={118} tray={<Tray steam />} />

      <Vignette ids={ids} />
    </>
  );
}
