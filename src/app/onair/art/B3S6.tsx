/**
 * b3-s06 20:10 — 겨울밤 길모퉁이. 붕어빵 노점의 따뜻한 주황(왼쪽 뒤에서) + 밤의 남색.
 * 구도: 뒤 = 남색 하늘과 불 켜진 창 몇 개의 건물, 가운데 = 왼쪽 붕어빵 노점(주황 천막, 백열등, 틀에서 오르는 김,
 * 진열대의 붕어빵, 천막 안 주인의 실루엣)과 눈 덮인 길 위 주황 빛 웅덩이,
 * 앞 = 노점에서 오른쪽으로 걸어 나가는 사람의 옆·뒤 3/4 뒷모습 — 롱패딩 앞섶 안에 종이봉투를 넣고 한 팔로 감쌈,
 * 겨자색 목도리, 입김. 등 쪽(노점 쪽)에 주황 테두리, 앞쪽은 남색 그늘. 눈발.
 * 움직임: 노점 김, 눈발, 백열등 숨쉬기.
 */
import { rng, r1, useArtIds } from './palette';
import { HS, T3 } from './palette.b3';
import { Glow, GlowDef, Label, Steam, VGrad, Vignette, VignetteDef } from './parts';
import { Breath, Snow } from './parts.b3';

const T = T3.s6;

/** 붕어빵 한 마리(옆모습). x,y = 가운데 */
function Fish({ x, y, s = 1, r = 0 }: { x: number; y: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <path d="M-9 0q2 -6 9 -6q6 0 9 6q-3 6 -9 6q-7 0 -9 -6zM8 0l5 -4v8z" fill="#D9933A" />
      <path d="M-7 -2q7 -5 14 0" stroke="#F6C46A" strokeWidth={1.2} fill="none" />
      <path d="M-2 -3v6M2 -3v6" stroke="#B06A24" strokeWidth={0.8} />
      <circle cx={-5} cy={-1} r={0.9} fill="#7A4418" />
    </g>
  );
}

export function B3S6Art() {
  const ids = useArtIds('b3s6');
  const rnd = rng(2010);
  let wins = '';
  for (let i = 0; i < 9; i++) {
    const x = 220 + rnd() * 170;
    const y = 30 + rnd() * 80;
    if (rnd() < 0.8) wins += `M${r1(x)} ${r1(y)}h5v4h-5z`;
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <GlowDef ids={ids} name="bulb" color={T.bulb} core={0.95} mid={0.4} />
        <GlowDef ids={ids} name="pool" color="#FF9A4A" core={0.55} mid={0.22} />
        <VGrad ids={ids} name="tent" stops={[[0, '#F08A3C'], [1, '#C25A22']]} />
        <VGrad ids={ids} name="ground" stops={[[0, '#2E3456'], [1, '#1A1E36']]} />
        <VGrad ids={ids} name="coat" x2="1" y2="0" stops={[[0, '#5A4660'], [0.3, '#2A3150'], [0.7, HS.coat], [1, '#121829']]} />
        <VignetteDef ids={ids} color="#05060F" o={0.75} />
      </defs>

      {/* 뒤 — 하늘 · 건물 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <path d="M0 196V40H40V20H110V60H150V196Z" fill="#1C2140" />
      <path d="M200 196V50H260V24H330V40H400V196Z" fill="#1A1E3A" />
      <path d={wins} fill="#FFC673" opacity={0.8} />
      <path d="M20 60h8v6h-8zM70 34h8v6h-8z" fill="#FFC673" opacity={0.6} />
      <path d="M240 80h6v5h-6z" fill="#9FC2FF" opacity={0.4} />

      {/* 길 · 눈 쌓인 바닥 */}
      <path d="M0 196H400V300H0Z" fill={ids.url('ground')} />
      <path d="M0 196H400" stroke="#4A5080" strokeWidth={1} />
      <Glow ids={ids} name="pool" cx={124} cy={214} rx={170} ry={44} className="oap-art-breathe" />
      <path d="M0 232q60 -6 120 0q80 8 140 2q80 -6 140 4" stroke="#DCE4FF" strokeWidth={1} fill="none" opacity={0.2} />

      {/* 가운데 — 붕어빵 노점 */}
      <g>
        {/* 천막 */}
        <path d="M44 96H204V200H44Z" fill="#2A1A1E" />
        <path d="M36 74Q124 58 212 74L218 102H30Z" fill={ids.url('tent')} />
        <path d="M30 102q12 8 24 0q12 8 24 0q12 8 24 0q12 8 24 0q12 8 24 0q12 8 24 0q12 8 24 0q12 8 24 0" fill="#D0642A" />
        <path d="M36 74Q124 58 212 74" stroke="#FFC890" strokeWidth={1.6} fill="none" />
        <path d="M64 70l-6 32M124 64v38M184 70l6 32" stroke="#B8521E" strokeWidth={1} opacity={0.6} />
        {/* 천막 안 — 백열등에 물든 벽, 주인 실루엣 */}
        <path d="M48 104H200V196H48Z" fill="#6A3420" />
        <Glow ids={ids} name="bulb" cx={124} cy={118} rx={90} ry={60} className="oap-art-breathe" />
        <path d="M150 196V150q0 -14 14 -16q14 2 14 16V196Z" fill="#2A1612" />
        <circle cx={164} cy={124} r={9} fill="#2A1612" />
        <path d="M156 120q8 -8 16 0" stroke="#3A2016" strokeWidth={5} fill="none" />
        {/* 백열등 */}
        <path d="M124 104v8" stroke="#2A1A14" strokeWidth={1} />
        <circle cx={124} cy={116} r={4} fill="#FFF2C8" />
        {/* 간판 */}
        <rect x={102} y={74} width={44} height={17} rx={2} fill="#FBF2DC" />
        <Label x={124} y={86.4} size={9.4} c="#B23A1E" weight={800}>
          붕어빵
        </Label>
        {/* 붕어빵 틀 · 김 */}
        <path d="M54 160H196V172H54Z" fill="#3A3434" />
        <path d="M54 160H196" stroke="#FFB868" strokeWidth={1} />
        <path d="M60 152H140V160H60Z" fill="#1E1A1C" />
        <path d="M64 154h16v4h-16zM84 154h16v4h-16zM104 154h16v4h-16zM124 154h12v4h-12z" fill="#4A3A30" />
        <Steam x={86} y={150} s={1.3} c="#FFE6C8" o={0.7} />
        <Steam x={116} y={148} s={1.1} c="#FFE6C8" o={0.55} />
        {/* 진열대의 붕어빵 */}
        <path d="M144 150H194V160H144Z" fill="#E6C49A" opacity={0.5} />
        <Fish x={154} y={154} s={0.8} r={-6} />
        <Fish x={170} y={155} s={0.8} r={4} />
        <Fish x={185} y={153} s={0.8} r={-3} />
        {/* 수레 몸통 */}
        <path d="M50 172H200V204H50Z" fill="#4A3A3A" />
        <path d="M50 172H200" stroke="#FFB868" strokeWidth={1.4} />
        <path d="M60 182h40v14h-40z" fill="#3A2C2E" />
        <circle cx={70} cy={206} r={5} fill="#1A1418" />
        <circle cx={180} cy={206} r={5} fill="#1A1418" />
      </g>

      {/* 앞 — 봉투를 품에 넣고 걷는 사람(3/4 뒷모습, 오른쪽으로) */}
      <path d="M252 262L270 262L330 274L298 276Z" fill="#0A0C1A" opacity={0.45} />
      <g transform="translate(262 262) scale(1.66)">
        {/* 다리 — 뒷발 들림 */}
        <path d="M-9 -24h8l-5 19l-7 -1z" fill={HS.pants} />
        <path d="M1 -24h8l3 22h-7z" fill={HS.pants} />
        <path d="M-14 -5q-2 -2 0 -4l7 1q2 2 0 4z" fill={HS.shoe} />
        <ellipse cx={9} cy={-1.4} rx={5.4} ry={2} fill={HS.shoe} />
        {/* 롱패딩 — 둥글게 굽은 등(왼쪽), 봉투로 불룩한 가슴(오른쪽) */}
        <path d="M-6 -82Q-20 -78 -21 -60L-22 -24Q-22 -20 -17 -20H15Q20 -20 20 -24L19 -42Q26 -52 24 -62Q22 -72 14 -78Q4 -82 -6 -82Z" fill={ids.url('coat')} />
        <path d="M-20.6 -62q20 4 44 -1M-21.2 -48q21 3 42 0M-21.8 -34q21 3 42 0" stroke={HS.coatLine} strokeWidth={1.2} fill="none" />
        {/* 앞섶 틈으로 보이는 종이봉투 끝(팔 위) */}
        <path d="M12 -62l3 -7l4 2l3 -4l3 3l-1 7q-6 3 -12 -1z" fill="#D7A465" />
        <path d="M15 -69l4 2l3 -4l3 3" stroke="#F2C88A" strokeWidth={1} fill="none" />
        <path d="M17 -64l5 -1" stroke="#9A6A34" strokeWidth={0.6} />
        {/* 감싼 팔 — 소매가 가슴 앞으로 돌아가 봉투를 받침 */}
        <path d="M-2 -76Q-6 -60 4 -50Q14 -45 24 -54L25 -62Q18 -57 11 -59Q6 -64 7 -76Z" fill="#141B30" />
        <path d="M4 -50Q14 -45 24 -54" stroke="#3A4870" strokeWidth={1.2} fill="none" />
        <path d="M-2 -76Q-6 -60 4 -50" stroke="#FFA45A" strokeWidth={1} fill="none" opacity={0.55} />
        {/* 목도리 — 목에 두툼하게, 꼬리는 등 뒤로 */}
        <path d="M-9 -87Q2 -91 14 -85L15 -77Q2 -73 -10 -79Z" fill={HS.scarf} />
        <path d="M-9 -82Q2 -79 14 -81" stroke={HS.scarfShade} strokeWidth={1.2} fill="none" />
        <g transform="translate(-7 -80)">
          <g className="oap-art-b3-swing">
            <path d="M0 0l-5 20l6 1l4 -20z" fill={HS.scarfShade} />
            <path d="M-5 20v2.6M-2.4 20.6v2.6M0.2 21v2.4" stroke={HS.scarfShade} strokeWidth={0.9} />
          </g>
        </g>
        {/* 머리 — 고개를 숙여 앞(오른쪽)으로 */}
        <ellipse cx={4} cy={-93} rx={9} ry={9.4} fill={HS.hair} />
        {/* 노점 쪽(왼쪽·등) 주황 테두리 */}
        <g stroke="#FFA45A" fill="none" strokeLinecap="round" opacity={0.95}>
          <path d="M-3 -101a9 9.4 0 0 0 -2 9" strokeWidth={1.6} />
          <path d="M-9.4 -86l-0.6 6" stroke="#FFD07A" strokeWidth={1.8} />
          <path d="M-8 -81Q-20 -77 -21 -60L-22 -25" strokeWidth={1.6} />
          <path d="M-9 -24l-5 19" strokeWidth={1.2} />
        </g>
      </g>
      <Breath x={286} y={110} s={1} c="#E6ECFF" o={0.7} />

      {/* 눈발 */}
      <Snow seed={2010} n={46} x0={10} y0={0} x1={390} y1={250} c="#DCE4FF" o={0.7} rMin={0.6} rMax={1.3} />
      <Snow seed={2011} n={8} x0={30} y0={20} x1={380} y1={240} c="#FFFFFF" o={0.85} rMin={1.6} rMax={2.1} />

      <Vignette ids={ids} />
    </>
  );
}
