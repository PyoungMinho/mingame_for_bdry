/**
 * b2-s02 10:30 — 체육대회 계주, 운동장 트랙을 땅에 가까운 낮은 시점에서. 오전의 강한 햇볕(왼쪽 위, 높이 뜬 해).
 * 구도: 뒤 = 짙푸른 여름 하늘과 뭉게구름, 하늘을 가로지르는 만국기, 학교 건물·천막·구령대,
 * 가운데 = 곡선 주로를 달려오는 앞 주자의 작은 실루엣(바통)과 뒤로 이는 흙먼지,
 * 앞 = 출발선(이어달리기 선) 위 운동화 두 짝과 묶인 신발 끈, 종아리(오른쪽에 크게). 그림자는 짧게 오른쪽 아래로.
 * 움직임: 만국기 펄럭임, 흙먼지.
 */
import { P, rng, useArtIds } from './palette';
import { B2, U } from './palette.b2';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';

const T = B2.s2;
const FLAG_COLORS = ['#E5383B', '#FFFFFF', '#2D5BD8', '#FFC93C', '#2E9E5B', '#FF7A3D', '#1B1F2B', '#7A4FD0'];

/** 만국기 줄 하나(두 점 사이 처진 줄 + 매달린 작은 깃발들) */
function FlagLine({ x1, y1, x2, y2, sag, n, seed, size = 1 }: { x1: number; y1: number; x2: number; y2: number; sag: number; n: number; seed: number; size?: number }) {
  const rand = rng(seed);
  const pt = (t: number) => {
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t + sag * 4 * t * (1 - t);
    return [x, y] as const;
  };
  const mid = pt(0.5);
  const cy = 2 * mid[1] - (y1 + y2) / 2;
  return (
    <g>
      <path d={`M${x1} ${y1}Q${(x1 + x2) / 2} ${cy} ${x2} ${y2}`} stroke="#5A6070" strokeWidth={0.6 * size} fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = pt((i + 0.5) / n);
        const c = FLAG_COLORS[Math.floor(rand() * FLAG_COLORS.length)];
        const w = 7 * size;
        const h = 5 * size;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <g className={i % 3 === 0 ? 'oap-art-b2-flag' : i % 3 === 1 ? 'oap-art-b2-flag oap-art-d2' : 'oap-art-b2-flag oap-art-d3'}>
              <rect x={-w / 2} y={0} width={w} height={h} fill={c} />
              <rect x={-w / 2} y={h * 0.62} width={w} height={h * 0.18} fill={c === '#FFFFFF' ? '#2D5BD8' : '#FFFFFF'} opacity={0.55} />
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** 운동화(앞코가 이쪽을 봄). x = 가운데, y = 밑창 바닥, s = 크기, tilt = 기울기 */
function Sneaker({ x, y, s = 1, tilt = 0, shade = false }: { x: number; y: number; s?: number; tilt?: number; shade?: boolean }) {
  const lit = shade ? '#E2E6EC' : '#FFFFFF';
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      {/* 밑창 */}
      <path d="M-24 0q-2 -8 2 -12h44q4 4 2 12z" fill="#D9DCE2" />
      <path d="M-24 0h48" stroke="#8A8F9C" strokeWidth={2} />
      <path d="M-22 -8h44" stroke="#B9BEC8" strokeWidth={0.8} />
      {/* 갑피 — 앞코 둥글게, 위로 갈수록 좁아짐 */}
      <path d="M-22 -12q-2 -16 8 -24q6 -6 14 -6q8 0 14 6q10 8 8 24z" fill={lit} />
      <path d="M8 -38q14 8 14 26h-8q0 -16 -6 -26z" fill={U.shirtShade} opacity={0.6} />
      {/* 남색 줄 */}
      <path d="M-21 -20q6 -4 12 -2M21 -20q-6 -4 -12 -2" stroke={U.navy} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      {/* 혀 + 끈 구멍 + 엇갈린 끈 */}
      <path d="M-8 -40q8 -6 16 0v-6q-8 -5 -16 0z" fill="#E6E9EF" />
      <path d="M-7 -38q7 4 14 0" stroke="#B9BEC8" strokeWidth={0.8} fill="none" />
      <path d="M-8 -36L8 -30M8 -36L-8 -30M-8 -30L8 -24M8 -30L-8 -24M-8 -24L8 -19M8 -24L-8 -19" stroke={U.navy} strokeWidth={1.5} strokeLinecap="round" />
      {/* 매듭 — 고리 둘 + 늘어진 끝 둘 */}
      <path d="M0 -38c-6 -6 -14 -4 -12 1c1 3 8 2 12 -1z" fill="none" stroke={U.navy} strokeWidth={1.8} />
      <path d="M0 -38c6 -6 14 -4 12 1c-1 3 -8 2 -12 -1z" fill="none" stroke={U.navy} strokeWidth={1.8} />
      <path d="M0 -38c-2 6 -6 10 -10 14M0 -38c2 6 4 12 8 16" stroke={U.navy} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <circle cx={0} cy={-38} r={2} fill={U.navyDeep} />
      {/* 햇빛 반사 */}
      <path d="M-18 -16q0 -10 6 -16" stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.9} strokeLinecap="round" />
    </g>
  );
}

export function B2S2Art() {
  const ids = useArtIds('b2s2');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.75, '#A9D4F2'], [1, T.skyBot]]} />
        <VGrad ids={ids} name="ground" stops={[[0, '#E6B88E'], [0.3, T.dirt], [1, '#C98F62']]} />
        <VGrad ids={ids} name="calf" x2="1" y2="0" stops={[[0, '#F6D2AE'], [0.55, P.skin], [1, P.skinShade]]} />
        <GlowDef ids={ids} name="sun" color="#FFFBEA" core={0.95} mid={0.4} />
        <GlowDef ids={ids} name="dust" color="#F2D2AE" core={0.85} mid={0.4} />
        <VignetteDef ids={ids} color="#5A3A2A" o={0.35} />
      </defs>

      {/* 뒤 — 여름 하늘 · 뭉게구름 · 해 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={40} cy={10} rx={120} ry={80} />
      <g fill={T.cloud}>
        <path d="M200 112q-6 -22 14 -26q2 -24 28 -22q12 -22 38 -10q22 -10 32 10q24 -2 24 20q18 4 14 28z" />
        <path d="M24 120q-4 -14 10 -16q4 -14 20 -10q10 -10 22 0q14 -2 14 12z" opacity={0.9} />
      </g>
      <path d="M214 112q-2 -10 10 -12q8 4 22 0q12 6 26 0q16 6 34 2q14 4 28 10z" fill="#DCEAF6" />

      {/* 학교 건물 · 운동장 끝 나무 */}
      <path d="M0 158V118h132v-6h40v6h228V158Z" fill="#EFE9DC" />
      <path d="M0 118h400" stroke="#C9BFAA" strokeWidth={2} />
      <g fill="#8DB0D0">
        {Array.from({ length: 22 }, (_, i) => (
          <g key={i}>
            <rect x={6 + i * 18} y={124} width={11} height={7} />
            <rect x={6 + i * 18} y={138} width={11} height={7} />
          </g>
        ))}
      </g>
      <path d="M0 150q20 -10 40 -4q16 -8 34 0q20 -8 40 2V160H0ZM290 150q22 -10 44 -2q18 -8 36 0q16 -6 30 0V160H290Z" fill="#5E9A55" />
      {/* 천막(왼쪽) */}
      <g>
        <path d="M30 140l26 -10l26 10z" fill="#FFFFFF" />
        <path d="M78 140l26 -10l26 10z" fill="#F2F4F8" />
        <path d="M32 140v22M80 140v22M128 140v22" stroke="#9AA2B0" strokeWidth={1.2} />
        <path d="M30 140h100v3h-100z" fill="#3E6CC8" />
        <path d="M34 156h92v6h-92z" fill="#3A4766" opacity={0.5} />
      </g>
      {/* 구령대 */}
      <g>
        <path d="M206 132h70v4h-70z" fill="#C34A3E" />
        <path d="M210 136v14M272 136v14" stroke="#B8B2A6" strokeWidth={2.4} />
        <path d="M200 150h82v14h-82z" fill="#D6D0C4" />
        <path d="M200 150h82v2.4h-82z" fill="#F4F0E8" />
        <path d="M228 164v-6h26v6z" fill="#B8B2A6" />
        <path d="M238 150v-8h6v8z" fill="#3A4256" />
      </g>

      {/* 만국기 — 하늘을 가로지르는 줄 세 가닥 */}
      <FlagLine x1={-10} y1={34} x2={240} y2={128} sag={18} n={14} seed={11} size={1.2} />
      <FlagLine x1={240} y1={128} x2={410} y2={20} sag={14} n={10} seed={23} size={1.2} />
      <FlagLine x1={60} y1={-4} x2={410} y2={70} sag={30} n={16} seed={37} size={1.5} />

      {/* 가운데 — 운동장 바닥과 곡선 주로 */}
      <path d="M0 160H400V300H0Z" fill={ids.url('ground')} />
      <g stroke={T.line} fill="none" strokeLinecap="round">
        <path d="M-10 214Q110 168 270 162Q340 160 410 163" strokeWidth={1.6} opacity={0.85} />
        <path d="M-10 238Q110 180 270 168Q340 165 410 168" strokeWidth={2} opacity={0.85} />
        <path d="M-10 268Q120 194 270 176Q340 171 410 174" strokeWidth={2.4} opacity={0.85} />
        <path d="M-10 306Q130 210 270 186Q340 179 410 182" strokeWidth={3} opacity={0.85} />
      </g>
      {/* 바닥 결(흙) */}
      <g fill={T.dirtShade} opacity={0.35}>
        <ellipse cx={60} cy={280} rx={14} ry={2} />
        <ellipse cx={160} cy={230} rx={10} ry={1.4} />
        <ellipse cx={110} cy={256} rx={8} ry={1.4} />
        <ellipse cx={330} cy={196} rx={10} ry={1.4} />
      </g>

      <g transform="translate(30 0)">
      {/* 달려오는 앞 주자 — 흙먼지 · 짧은 그림자 · 바통 */}
      <g>
        <g className="oap-art-b2-dust">
          <Glow ids={ids} name="dust" cx={84} cy={196} rx={26} ry={10} o={0.9} />
        </g>
        <g className="oap-art-b2-dust oap-art-d2">
          <Glow ids={ids} name="dust" cx={66} cy={204} rx={22} ry={8} o={0.8} />
        </g>
        <Glow ids={ids} name="dust" cx={100} cy={190} rx={14} ry={5} o={0.9} />
        <ellipse cx={114} cy={193} rx={10} ry={2} fill={T.dirtShade} opacity={0.7} />
        <g transform="translate(110 192) scale(1.7)">
          {/* 다리 — 크게 벌린 보폭 */}
          <path d="M-1 -10l-7 7l-2 3h2l8 -7z" fill={P.skinShade} />
          <path d="M1 -10l5 6l-1 4h2l1 -5l-4 -6z" fill={P.skin} />
          <path d="M-3 -12h6l1 3h-8z" fill={U.navy} />
          {/* 몸통(흰 셔츠, 앞으로 숙임) + 머리띠 */}
          <path d="M-3 -12l1 -9h6l2 9z" fill={U.shirt} />
          <circle cx={2} cy={-23.5} r={2.6} fill={U.hair} />
          <path d="M-0.6 -24.6h5.4v1.2h-5.4z" fill="#E5383B" />
          {/* 팔 — 앞팔에 바통 */}
          <path d="M3 -20l6 3l1 -1.4l-6 -3z" fill={P.skin} />
          <path d="M-1 -20l-5 4l1 1.2l5 -3.6z" fill={P.skinShade} />
          <path d="M9 -18.4l4 -2.6" stroke="#FFC93C" strokeWidth={1.6} strokeLinecap="round" />
        </g>
      </g>
      {/* 다른 주자들(더 멀리, 뒤처짐) */}
      <g opacity={0.8}>
        <g transform="translate(46 210) scale(1.4)">
          <path d="M-2 -10l-5 8l-1 2h2l6 -8zM1 -10l4 7v3h2v-4l-4 -6z" fill={P.skinShade} />
          <path d="M-3 -12l1 -9h6l2 9z" fill="#E7ECF3" />
          <circle cx={1.6} cy={-23.4} r={2.5} fill={U.hair} />
          <path d="M-0.8 -24.4h5v1.2h-5z" fill="#2D5BD8" />
        </g>
      </g>

      </g>

      <g transform="translate(-36 0)">
      {/* 앞 — 이어달리기 선 · 운동화 두 짝 · 종아리 */}
      <path d="M150 265L450 220V230L150 279Z" fill={T.line} opacity={0.92} />
      <path d="M150 279L450 230V232L150 281Z" fill={T.dirtShade} opacity={0.4} />
      {/* 짧은 그림자(오른쪽 아래) */}
      <ellipse cx={262} cy={252} rx={34} ry={6} fill="#7A4A2E" opacity={0.45} />
      <ellipse cx={322} cy={243} rx={30} ry={5} fill="#7A4A2E" opacity={0.4} />
      {/* 다리 — 오른쪽 뒤 다리, 왼쪽 앞 다리(빛은 왼쪽 위) */}
      <path d="M304 200C300 184 296 168 298 154C300 140 306 128 306 118C304 106 302 96 300 86L344 86C344 98 340 108 337 118C342 134 344 150 340 166C336 180 334 190 332 200Z" fill={ids.url('calf')} />
      <path d="M307 118q14 6 28 0" stroke={P.skinShade} strokeWidth={1.4} fill="none" opacity={0.7} />
      <path d="M250 208C246 190 240 172 242 158C244 142 250 130 250 120C248 108 246 98 246 88L292 88C292 100 289 110 287 120C291 136 293 152 289 168C285 184 283 196 281 208Z" fill={ids.url('calf')} />
      <path d="M251 120q16 7 34 0" stroke={P.skinShade} strokeWidth={1.6} fill="none" opacity={0.7} />
      <path d="M254 112q8 -6 18 -2" stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.6} />
      <path d="M246 162q-2 -18 6 -34M248 104q-2 -10 0 -16" stroke="#FFFFFF" strokeWidth={2.4} fill="none" opacity={0.45} strokeLinecap="round" />
      <path d="M287 132q4 18 -2 40" stroke={P.skinDeep} strokeWidth={2} fill="none" opacity={0.3} />
      {/* 체육복 — 남색 반바지 + 흰 셔츠 자락(위 가장자리, 얼굴은 화면 밖) */}
      <path d="M240 -4H352V30Q296 40 240 34Z" fill={U.shirt} />
      <path d="M318 -4H352V30Q336 34 318 35Z" fill={U.shirtShade} />
      <path d="M236 94L240 30Q296 38 350 28L352 92Q326 98 300 90Q296 86 294 90Q270 100 236 94Z" fill={U.navy} />
      <path d="M318 32L350 28L352 92Q336 96 320 94Z" fill={U.navyDeep} opacity={0.7} />
      <path d="M296 44V88" stroke={U.navyDeep} strokeWidth={1.4} />
      <path d="M240 36Q296 44 350 34" stroke={U.navyLit} strokeWidth={2} fill="none" />
      <path d="M244 46v40" stroke="#FFFFFF" strokeWidth={2.4} opacity={0.75} />
      {/* 양말 */}
      <path d="M249 196h33l-1 22h-31z" fill="#F7F7F4" />
      <path d="M249 200h33" stroke={U.navy} strokeWidth={2} />
      <path d="M303 190h30l-1 20h-28z" fill="#E6E8EC" />
      <path d="M303 194h30" stroke={U.navy} strokeWidth={2} />
      <Sneaker x={318} y={246} s={1.08} tilt={3} shade />
      <Sneaker x={264} y={256} s={1.25} tilt={-2} />
      </g>
      <Vignette ids={ids} />
    </>
  );
}
