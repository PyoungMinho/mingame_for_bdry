/**
 * b3-s09 08:40 — 1교시 가는 벚꽃 길. 4월 중순 봄 아침, 옅은 분홍·흰빛. 해는 오른쪽 위(동쪽)에서.
 * 구도: 뒤 = 분홍빛 도는 흰 하늘, 언덕 위 강의동과 시계탑(옅은 라벤더, 공기에 묻혀 흐림),
 * 가운데 = 언덕을 오르는 캠퍼스 길(양옆으로 줄지어 멀어지는 벚나무, 길을 가로지르는 나무 그림자), 길 가운데를 걸어가는
 * 다은이 뒷모습(하늘색 후드집업 · 에코백 입구에 꽃잎) — 오른쪽 어깨·머리에 아침 빛 테두리,
 * 앞 = 화면 위 양쪽 모서리를 덮는 가까운 벚꽃 가지, 길바닥에 떨어진 꽃잎.
 * 움직임: 흩날리는 꽃잎, 가까운 가지 흔들림.
 */
import { rng, r1, useArtIds } from './palette';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef, Walker } from './parts';
import { BlossomClump, DaeunBack, FallenPetals, Petals } from './parts.daeun';

const T = {
  skyTop: '#C9DAEE',
  skyMid: '#F2E4EC',
  skyBot: '#FCEEE6',
  sun: '#FFF6E6',
  far: '#CBC4D8',
  farLit: '#E6E0EC',
  farShade: '#A9A2BE',
  grass: '#B9CFA2',
  grassFar: '#CBD8BC',
  grassShade: '#93AD86',
  path: '#E7DBD3',
  pathNear: '#D3C3BE',
  curb: '#C2B4B6',
  shadow: '#8C7F9E',
  trunk: '#5E4A56',
  trunkLit: '#8A6E78',
} as const;

/** 벚나무 한 그루. x,y = 줄기 밑, s = 크기, o = 멀수록 옅게(하늘이 비침). 빛은 오른쪽 위에서 */
function BlossomTree({ x, y, s = 1, seed, o = 1 }: { x: number; y: number; s?: number; seed: number; o?: number }) {
  const rnd = rng(seed);
  const blobs: [number, number, number][] = Array.from({ length: 13 }, () => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    return [r1(Math.cos(a) * d * 30), r1(-64 + Math.sin(a) * d * 15), r1(8 + rnd() * 6)];
  });
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      {/* 땅 그림자(왼쪽 앞으로) */}
      <ellipse cx={-14} cy={2} rx={30} ry={4} fill={T.grassShade} opacity={0.5} />
      {/* 줄기 · 굵은 가지 */}
      <path d="M-3.4 0Q-2 -20 -2.6 -38Q-12 -46 -22 -54L-20 -56Q-10 -50 -1 -44Q2 -54 12 -62L14 -60Q6 -52 2 -40Q3 -20 3.4 0Z" fill={T.trunk} />
      <path d="M1.6 -2Q2 -20 1.4 -38" stroke={T.trunkLit} strokeWidth={1.2} fill="none" />
      <BlossomClump blobs={blobs} seed={seed + 100} light={1} />
      {/* 꽃 사이로 보이는 잔가지 */}
      <path d="M-18 -58l-6 -4M10 -64l5 -6M-2 -60l-1 -10" stroke={T.trunk} strokeWidth={1.1} opacity={0.6} />
    </g>
  );
}

export function DE1Art() {
  const ids = useArtIds('de1');
  // 길 위 포석 줄(멀수록 촘촘)
  let tiles = '';
  for (let i = 0; i < 14; i++) {
    const t = Math.pow(i / 13, 1.8);
    const y = 136 + t * 164;
    const half = 12 + t * 168;
    tiles += `M${r1(200 - half)} ${r1(y)}H${r1(200 + half)}`;
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.55, T.skyMid], [1, T.skyBot]]} />
        <VGrad ids={ids} name="path" stops={[[0, '#EFE5DE'], [0.35, T.path], [1, T.pathNear]]} />
        <VGrad ids={ids} name="grassL" stops={[[0, T.grassFar], [1, T.grassShade]]} />
        <VGrad ids={ids} name="grassR" stops={[[0, T.grassFar], [1, T.grass]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={1} mid={0.5} />
        <GlowDef ids={ids} name="warm" color="#FFE9DA" core={0.6} mid={0.2} />
        <VignetteDef ids={ids} color="#6E5A74" o={0.42} />
      </defs>

      {/* 뒤 — 하늘 · 아침 해(오른쪽 위) */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={340} cy={30} rx={150} ry={110} />

      {/* 언덕 위 강의동 · 시계탑 */}
      <g>
        <path d="M132 134V92H168V80H254V96H282V134Z" fill={T.far} />
        <path d="M254 96H282V134H254Z" fill={T.farLit} opacity={0.8} />
        <path d="M168 80H254V84H168Z" fill={T.farLit} />
        <g fill={T.farShade} opacity={0.7}>
          {[0, 1, 2].map((row) =>
            Array.from({ length: 7 }, (_, i) => <rect key={`${row}-${i}`} x={174 + i * 11} y={90 + row * 12} width={6} height={6} />),
          )}
          {[0, 1].map((row) => Array.from({ length: 2 }, (_, i) => <rect key={`l${row}-${i}`} x={140 + i * 12} y={100 + row * 12} width={6} height={6} />))}
        </g>
        {/* 시계탑 */}
        <path d="M220 80V40H238V80Z" fill={T.far} />
        <path d="M232 40H238V80H232Z" fill={T.farLit} />
        <path d="M216 40L229 24L242 40Z" fill={T.farShade} />
        <path d="M229 24L242 40H236Z" fill={T.farLit} opacity={0.7} />
        <circle cx={229} cy={53} r={6} fill="#F6F2F6" />
        <path d="M229 53V49.4M229 53l2.6 1.4" stroke={T.farShade} strokeWidth={1} strokeLinecap="round" />
        <rect x={226} y={64} width={6} height={10} fill={T.farShade} opacity={0.6} />
      </g>

      {/* 언덕 너머 숲(옅게) */}
      <path d="M96 138Q104 124 118 128Q126 116 140 124Q150 118 160 128L262 128Q272 116 286 124Q298 118 306 130Q316 124 324 138Z" fill="#C6CEC6" />
      <path d="M262 128Q272 116 286 124Q298 118 306 130Q316 124 324 138H262Z" fill="#DCE0D6" opacity={0.7} />

      {/* 언덕 잔디 */}
      <path d="M0 150Q100 128 200 132Q300 128 400 146V300H0Z" fill={ids.url('grassR')} />
      <path d="M0 150Q100 128 200 132V300H0Z" fill={ids.url('grassL')} opacity={0.7} />

      {/* 잔디 결 · 오른쪽 잔디에 닿은 볕 */}
      <g stroke={T.grassShade} strokeWidth={0.8} strokeLinecap="round" opacity={0.6}>
        <path d="M20 250l2 -5M26 251l-1 -4M300 262l2 -5M306 263l-1 -4M360 244l2 -5M30 196l1 -4M372 190l1 -4M110 178l1 -3" />
      </g>

      {/* 멀리 줄지은 벚나무(작게, 흐리게) */}
      <BlossomTree x={168} y={136} s={0.32} seed={11} o={0.5} />
      <BlossomTree x={236} y={136} s={0.34} seed={12} o={0.5} />
      <BlossomTree x={150} y={142} s={0.46} seed={13} o={0.65} />
      <BlossomTree x={254} y={142} s={0.48} seed={14} o={0.65} />
      <BlossomTree x={124} y={154} s={0.68} seed={15} o={0.85} />
      <BlossomTree x={282} y={154} s={0.7} seed={16} o={0.85} />

      {/* 길 */}
      <path d="M190 132H210L364 300H36Z" fill={ids.url('path')} />
      <path d={tiles} stroke="#BDAFAE" strokeWidth={0.8} opacity={0.5} />
      <path d="M200 132V300" stroke="#BDAFAE" strokeWidth={0.6} opacity={0.3} />
      {/* 경계석 */}
      <path d="M190 132L36 300H26L188 132Z" fill={T.curb} />
      <path d="M210 132L364 300H374L212 132Z" fill="#E9DFE0" />
      {/* 길 오른쪽 가로등(멀어질수록 작게) */}
      {[
        [238, 160, 18],
        [272, 196, 34],
      ].map(([x, y, h]) => (
        <g key={x}>
          <path d={`M${x} ${y}V${y - h}`} stroke="#8E8296" strokeWidth={h * 0.06} />
          <path d={`M${x} ${y - h}V${y}`} stroke="#C9BFCF" strokeWidth={h * 0.02} transform={`translate(${h * 0.02} 0)`} />
          <rect x={x - h * 0.09} y={y - h - h * 0.2} width={h * 0.18} height={h * 0.2} rx={h * 0.04} fill="#F4EEF0" />
          <path d={`M${x - h * 0.12} ${y - h - h * 0.2}h${h * 0.24}`} stroke="#8E8296" strokeWidth={h * 0.05} />
        </g>
      ))}

      {/* 해가 길 오른쪽에 닿음 */}
      <Glow ids={ids} name="warm" cx={260} cy={210} rx={120} ry={50} o={0.7} />

      {/* 길을 가로지르는 나무 그림자(오른쪽 위 해 → 왼쪽 앞으로) */}
      <g fill={T.shadow} opacity={0.2}>
        <path d="M296 176Q240 186 168 186Q150 192 168 196Q240 196 306 186Z" />
        <path d="M330 212Q250 228 124 226Q100 236 124 240Q250 244 346 228Z" />
        <path d="M368 262Q260 280 80 276Q50 290 80 296Q260 300 386 282Z" />
      </g>

      {/* 가까운 벚나무(양옆) */}
      <BlossomTree x={48} y={218} s={1.55} seed={21} />
      <BlossomTree x={352} y={220} s={1.6} seed={22} />

      {/* 멀리 걷는 학생 둘(흐리게) */}
      <Walker x={216} y={147} h={8} c="#A39AB2" stride={0.4} />
      <Walker x={182} y={146} h={7.5} c="#9A90AA" bag="#C9B9A0" flip />

      {/* 떨어진 꽃잎(길바닥) */}
      <FallenPetals seed={309} n={70} x0={60} y0={170} x1={340} y1={300} s={1.3} o={0.9} />

      {/* 다은이 — 그림자(왼쪽 앞으로) · 뒷모습 */}
      <path d="M198 236L150 252Q140 256 150 258L206 240Z" fill={T.shadow} opacity={0.3} />
      <ellipse cx={200} cy={237} rx={18} ry={3} fill={T.shadow} opacity={0.35} />
      <DaeunBack x={200} y={237} h={98} stride={0.7} rim="#FFF6EC" rimSide={1} bagPetals={3} />

      {/* 앞 — 화면 위 양쪽 모서리의 가까운 가지 */}
      <g className="oap-art-de-bough">
        <path d="M-6 30Q40 34 76 22Q96 16 118 18M40 32Q58 44 68 60M76 22Q84 10 100 2" stroke={T.trunk} strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M-6 28Q40 32 76 20" stroke={T.trunkLit} strokeWidth={1} fill="none" opacity={0.6} />
        <BlossomClump
          seed={901}
          blobs={[[-4, 6, 20], [18, 16, 16], [40, 6, 13], [58, 28, 13], [86, 20, 11], [108, 14, 8], [68, 56, 9], [30, 34, 10], [98, 2, 8]]}
        />
      </g>
      <g transform="translate(400 0)">
        <g className="oap-art-de-bough oap-art-d2">
          <path d="M6 40Q-36 40 -70 28Q-90 22 -110 24M-40 36Q-54 50 -60 64" stroke={T.trunk} strokeWidth={4} fill="none" strokeLinecap="round" />
          <BlossomClump
            seed={902}
            blobs={[[-2, 4, 20], [-22, 24, 17], [-36, 4, 13], [-56, 32, 12], [-84, 24, 10], [-104, 20, 7], [-60, 60, 8], [-8, 40, 12]]}
          />
        </g>
      </g>

      {/* 흩날리는 꽃잎 */}
      <Petals seed={840} n={54} x0={20} y0={10} x1={390} y1={250} sMin={0.8} sMax={1.6} />
      <Petals seed={845} n={8} x0={60} y0={40} x1={340} y1={230} sMin={2} sMax={2.6} />

      {/* 아침 볕(위에서 아주 옅게) */}
      <rect width={400} height={300} fill="#FFF4EE" opacity={0.06} />
      <Vignette ids={ids} />
    </>
  );
}
