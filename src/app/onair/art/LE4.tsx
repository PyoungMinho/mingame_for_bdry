/**
 * b4-s20 12:40 — 옥상 텃밭 물 주기. 회사 옥상, 한낮의 부드러운 흰빛(위 왼쪽에서), 그림자는 짧게 오른쪽 아래로.
 * 구도: 뒤 = 옅은 봄 하늘과 아지랑이 낀 빌딩 숲, 옥상 난간, 왼쪽 구석의 접이식 의자.
 * 가운데 = 비스듬히 줄지어 놓은 스티로폼 상자 텃밭 넷(상추 셋 · 대파 모종 하나), 흙 위 물 자국.
 * 앞 = 오른쪽에 선 사람의 옆 몸통(얼굴은 화면 위로 잘림) — 흰 셔츠, 소매를 걷어 올린 팔, 가슴 주머니에 접어 꽂은 버건디 넥타이,
 * 낡은 손목시계. 손이 초록 물뿌리개 손잡이를 쥐고 기울여 상추 위로 물을 뿌린다. 잎에 맺힌 물방울.
 * 움직임: 물뿌리개 물줄기(물방울이 흘러내림), 상추 잎 흔들림.
 */
import { rng, r1, useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, WatchFace } from './parts.lee';

const T = TL.e4;

/** 스티로폼 상자(비스듬한 직육면체). x,y = 앞 윗모서리 왼쪽, w = 폭, d = 깊이(위로), h = 높이 */
function Box({ x, y, w, d, h, children }: { x: number; y: number; w: number; d: number; h: number; children?: React.ReactNode }) {
  const k = d * 0.5; // 깊이 방향으로 오른쪽 위로 비껴감
  return (
    <g>
      {/* 그림자(오른쪽 아래) */}
      <path d={`M${x + 6} ${y + h + 1}h${w}l${k + 6} ${-d}v${-h + 6}l-6 6v${h}z`} fill="#4E6656" opacity={0.28} />
      {/* 앞면 · 옆면 */}
      <path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill="#F4F4F0" />
      <path d={`M${x + w} ${y}l${k} ${-d}v${h}l${-k} ${d}z`} fill="#D2D6D4" />
      {/* 윗면 테두리 + 흙 */}
      <path d={`M${x} ${y}l${k} ${-d}h${w}l${-k} ${d}z`} fill="#FBFBF8" />
      <path d={`M${x + 3} ${y - 1.4}l${k - 1.6} ${-d + 3}h${w - 6}l${-k + 1.6} ${d - 3}z`} fill="#5A4636" />
      <path d={`M${x + 3} ${y - 1.4}h${w - 6}`} stroke="#3E2E24" strokeWidth={1} />
      {/* 스티로폼 결 */}
      <path d={`M${x} ${y + h * 0.45}h${w}`} stroke="#DCDDD8" strokeWidth={0.8} />
      <path d={`M${x} ${y}h${w}`} stroke="#FFFFFF" strokeWidth={1} />
      {children}
    </g>
  );
}

/** 상추 한 포기(위에서 비스듬히). x,y = 밑동, s = 크기 */
function Lettuce({ x, y, s = 1, sway, wet }: { x: number; y: number; s?: number; sway?: boolean; wet?: boolean }) {
  const leaves = (
    <g>
      <path d="M0 0q-14 -2 -16 -10q-2 -8 6 -10q2 -6 8 -4q4 -6 10 -2q8 -2 8 6q6 4 0 12q-6 8 -16 8z" fill="#7CB24E" />
      <path d="M-14 -8q2 -4 6 -4M-8 -16q4 -2 8 0M4 -16q4 0 6 4M10 -6q2 2 0 6" stroke="#B6DA7A" strokeWidth={1.2} fill="none" strokeLinecap="round" />
      <path d="M0 0q-8 -4 -8 -12q4 -4 8 -2q4 -2 8 2q0 8 -8 12z" fill="#A6D36A" />
      <path d="M0 0v-11M0 -4l-4 -4M0 -6l4 -4" stroke="#E6F4C2" strokeWidth={0.8} fill="none" opacity={0.9} />
      <path d="M-15 -10q-1 -2 1 -4M14 -3q2 -2 1 -5" stroke="#5A8A36" strokeWidth={1} fill="none" />
      {wet && (
        <g fill="#FFFFFF">
          <circle cx={-6} cy={-12} r={1} />
          <circle cx={5} cy={-9} r={0.9} />
          <circle cx={-10} cy={-6} r={0.8} />
          <circle cx={2} cy={-15} r={0.7} />
          <circle cx={9} cy={-4} r={0.8} />
        </g>
      )}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {sway ? <g className="oap-art-leaf">{leaves}</g> : leaves}
    </g>
  );
}

export function LE4Art() {
  const ids = useArtIds('le4');
  const rnd = rng(1240);
  let wins = '';
  for (let i = 0; i < 26; i++) {
    const x = 10 + rnd() * 380;
    const y = 60 + rnd() * 80;
    wins += `M${r1(x)} ${r1(y)}h3v4h-3z`;
  }
  // 물방울 줄기(물뿌리개 꼭지 → 상추)
  const drops: string[] = [];
  const dr = rng(1241);
  for (let i = 0; i < 9; i++) {
    const sx = 196 + dr() * 16;
    const sy = 206 + dr() * 4;
    const spread = (i - 4) * 0.9;
    for (let j = 0; j < 3; j++) drops.push(`M${r1(sx + spread * j - j * 1.4 - dr() * 1.4)} ${r1(sy + j * 6.4)}l-0.6 2.8`);
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="roof" stops={[[0, '#9DB6A2'], [1, '#7E9C86']]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={0.95} mid={0.45} />
        <VGrad ids={ids} name="shirt" x2="1" y2="0" stops={[[0, '#FFFFFF'], [0.5, LE.shirt], [1, LE.shirtShade]]} />
        <VGrad ids={ids} name="arm" stops={[[0, LE.skinLit], [1, LE.skin]]} />
        <VGrad ids={ids} name="can" x2="1" y2="0" stops={[[0, '#7CC28A'], [0.6, '#4E9A62'], [1, '#367A4A']]} />
        <VignetteDef ids={ids} color="#6A7A84" o={0.4} />
      </defs>

      {/* 뒤 — 하늘 · 빌딩 숲 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={70} cy={10} rx={170} ry={90} />
      <g fill="#FFFFFF" opacity={0.7}>
        <path d="M150 40q4 -10 16 -8q8 -8 20 -2q12 -2 14 8z" />
        <path d="M250 24q3 -6 10 -5q5 -6 13 -1q8 0 9 6z" opacity={0.7} />
      </g>
      <path d="M0 150V96h20V72h26v30h18V60h30v40h16V82h26v68Z" fill={T.far} />
      <path d="M130 150V90h22V66h18v24h30V54h24v50h20V80h28v70Z" fill="#C6D0D8" />
      <path d="M270 150V70h30V48h22v30h20V64h28v28h30V150Z" fill={T.far} />
      <path d={wins} fill={T.farShade} opacity={0.6} />
      <path d="M0 150V120H400V150Z" fill="#E8EEEE" opacity={0.5} />

      {/* 옥상 바닥 · 난간 */}
      <path d="M0 160H400V300H0Z" fill={ids.url('roof')} />
      <path d="M0 160H400" stroke="#B9CCBE" strokeWidth={1} />
      <path d="M0 150H400V162H0Z" fill="#C9C6BC" />
      <path d="M0 150H400" stroke="#E6E2D8" strokeWidth={1.2} />
      <path d="M0 126H400" stroke={T.rail} strokeWidth={2.4} />
      <path d="M0 138H400" stroke={T.rail} strokeWidth={1.2} opacity={0.8} />
      <path d="M20 126v24M80 126v24M140 126v24M200 126v24M260 126v24M320 126v24M380 126v24" stroke={T.rail} strokeWidth={2} />
      <path d="M0 125H400" stroke="#E2E8EC" strokeWidth={0.8} />
      {/* 바닥 이음매 · 물 자국 */}
      <path d="M0 200q200 -6 400 0M0 240q200 -8 400 0" stroke="#8FAA96" strokeWidth={0.8} fill="none" opacity={0.7} />

      {/* 접이식 의자(왼쪽 구석, 난간 앞) */}
      <g>
        <path d="M96 196L104 156M120 196L112 156M92 178h32" stroke="#5A6470" strokeWidth={1.8} strokeLinecap="round" />
        <path d="M100 152h20l-2 14h-16z" fill="#3E6A9A" />
        <path d="M92 176h32l-2 4h-28z" fill="#3E6A9A" />
        <path d="M100 152h20" stroke="#7CA2CC" strokeWidth={1} />
        <path d="M124 196l6 1M96 196l6 1" stroke="#5A6A60" strokeWidth={2} opacity={0.4} />
      </g>

      {/* 가운데 — 스티로폼 상자 텃밭 넷(뒤에서 앞으로) */}
      <Box x={208} y={180} w={64} d={14} h={18}>
        <Lettuce x={226} y={176} s={0.55} />
        <Lettuce x={246} y={174} s={0.5} />
        <Lettuce x={262} y={176} s={0.48} />
      </Box>
      <Box x={128} y={194} w={66} d={14} h={20}>
        {/* 대파 모종 */}
        <g stroke="#5E9E4A" strokeWidth={1.6} strokeLinecap="round" fill="none">
          <path d="M140 190q-2 -16 -6 -24M146 190q0 -18 2 -26M152 190q-1 -14 -6 -20M160 189q1 -16 4 -24M168 189q0 -18 -2 -28M176 188q2 -14 6 -20M184 188q0 -16 2 -22" />
        </g>
        <g stroke="#9ACB6E" strokeWidth={0.7} strokeLinecap="round" fill="none">
          <path d="M146 188q0 -14 1.6 -22M168 187q0 -14 -1.6 -24" />
        </g>
        <path d="M138 191h50" stroke="#EEF0EA" strokeWidth={2.4} strokeLinecap="round" />
      </Box>
      <Box x={150} y={236} w={96} d={18} h={22}>
        <Lettuce x={174} y={232} s={1.05} sway wet />
        <Lettuce x={206} y={230} s={0.95} sway wet />
        <Lettuce x={232} y={232} s={0.85} />
      </Box>
      <Box x={64} y={232} w={70} d={16} h={22}>
        <Lettuce x={84} y={228} s={0.8} />
        <Lettuce x={110} y={226} s={0.85} sway />
      </Box>
      {/* 흙에 스민 물 */}
      <path d="M160 230q20 -4 40 0" stroke="#3E2E24" strokeWidth={2} opacity={0.5} fill="none" />

      {/* 앞 — 오른쪽에 선 사람(얼굴은 화면 위로 잘림). 몸통 — 흰 셔츠, 넥타이를 푼 열린 깃 */}
      <path d="M300 300L296 200Q290 120 294 60Q298 30 312 18L336 8Q366 10 380 30Q392 60 392 120V300Z" fill={ids.url('shirt')} />
      <path d="M296 200Q290 120 294 60Q298 30 312 18" stroke="#FFFFFF" strokeWidth={1.4} fill="none" />
      <path d="M370 60q6 80 4 240" stroke={LE.shirtShade} strokeWidth={1.2} fill="none" opacity={0.8} />
      {/* 열린 깃 · 목 */}
      <path d="M312 -4L318 14L330 6L336 -4Z" fill={LE.skinShade} />
      <path d="M306 -4L312 18L322 12L318 -4Z" fill="#FFFFFF" stroke={LE.shirtShade} strokeWidth={0.8} />
      <path d="M340 -4L334 16L326 10L330 -4Z" fill="#EEF1F4" stroke={LE.shirtShade} strokeWidth={0.8} />
      <path d="M320 24v150" stroke={LE.shirtShade} strokeWidth={0.8} />
      <circle cx={320} cy={40} r={1.2} fill="#D2D8DE" />
      <circle cx={320} cy={150} r={1.2} fill="#D2D8DE" />
      {/* 가슴 주머니 + 접어 꽂은 버건디 넥타이 */}
      <path d="M298 70L300 46q8 -6 16 0L314 70z" fill={LE.tie} />
      <path d="M300 54q7 -4 14 0" stroke={LE.tieLit} strokeWidth={1.2} fill="none" />
      <path d="M299.4 60l15 -2M299 66l15 -1.6" stroke={LE.tieShade} strokeWidth={0.7} opacity={0.9} />
      <path d="M296 64h22v28q-11 4 -22 0z" fill="#F2F4F6" stroke={LE.shirtShade} strokeWidth={0.8} />
      <path d="M296 64h22" stroke={LE.shirtShade} strokeWidth={1.4} />
      {/* 벨트 · 바지 */}
      <path d="M296 196H392V206H297Z" fill="#2A2420" />
      <rect x={318} y={197} width={8} height={8} rx={1} fill="none" stroke="#B9A47A" strokeWidth={1} />
      <path d="M297 206H392V300H300Z" fill={LE.suit} />
      {/* 팔이 몸통에 드리운 그늘 */}
      <path d="M336 22Q324 40 322 70L318 120L330 126L334 66Q336 38 344 22Z" fill={LE.shirtShade} opacity={0.7} />
      {/* 위팔 — 어깨에서 팔꿈치로 */}
      <path d="M340 18Q362 24 362 60L354 116Q340 124 324 116L328 64Q330 34 340 18Z" fill={LE.shirt} />
      <path d="M340 18Q332 34 328 64L324 116" stroke="#A9B4C2" strokeWidth={1.2} fill="none" />
      <path d="M344 22Q338 36 334 64" stroke="#FFFFFF" strokeWidth={1.4} fill="none" />
      <path d="M356 40q2 30 -4 70" stroke={LE.shirtShade} strokeWidth={1.4} fill="none" />
      <path d="M332 80q8 4 18 2" stroke={LE.shirtShade} strokeWidth={0.8} fill="none" />
      {/* 아래팔 — 팔꿈치에서 손목으로(왼쪽으로) */}
      <path d="M326 102Q300 94 266 88L264 104Q296 112 330 124Z" fill={ids.url('arm')} />
      <path d="M326 102Q300 94 266 88" stroke={LE.skinLit} strokeWidth={1.2} fill="none" />
      <path d="M268 102q28 7 58 18" stroke={LE.skinShade} strokeWidth={1.6} fill="none" opacity={0.6} />
      <path d="M290 98q4 1 8 0.6M300 104q3 0.8 6 0.4M284 102q3 0.4 5 0" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.6} />
      {/* 걷어 올린 소매(팔꿈치에 두툼하게 접힘) */}
      <path d="M322 102Q338 98 356 106L354 126Q338 132 322 124Z" fill="#F8FAFB" stroke={LE.shirtShade} strokeWidth={0.8} />
      <path d="M323 113Q338 109 355 116" stroke={LE.shirtShade} strokeWidth={0.8} fill="none" />

      {/* 물뿌리개 + 쥔 손 — 손잡이 꼭대기를 축으로 앞으로 기울임 */}
      <g transform="translate(250 112) rotate(-22)">
        {/* 꼭지 · 물뿌리개 머리 */}
        <path d="M-22 40L-68 56L-66 62L-20 48Z" fill="#3E8A54" />
        <path d="M-22 40L-68 56" stroke="#9ADCA6" strokeWidth={0.9} />
        <ellipse cx={-69} cy={59} rx={3.4} ry={6} transform="rotate(-18 -69 59)" fill="#2E6A40" />
        <ellipse cx={-70.4} cy={59.4} rx={2} ry={4.4} transform="rotate(-18 -70.4 59.4)" fill="#A6D8B0" />
        {/* 몸통 */}
        <path d="M-24 22Q-24 14 -16 14H18Q26 14 26 22V58Q26 66 18 66H-16Q-24 66 -24 58Z" fill={ids.url('can')} />
        <path d="M-20 20Q-20 18 -16 18H-2" stroke="#B6E6BE" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <path d="M-24 40H26" stroke="#367A4A" strokeWidth={0.8} opacity={0.6} />
        <path d="M-12 22q-4 18 0 38" stroke="#9ADCA6" strokeWidth={1.2} fill="none" opacity={0.6} />
        <ellipse cx={12} cy={14} rx={9} ry={2.2} fill="#2E6A40" />
        {/* 위 손잡이(아치) */}
        <path d="M-18 15Q-14 0 0 0Q14 0 18 15" stroke="#3E8A54" strokeWidth={5} fill="none" strokeLinecap="round" />
        <path d="M-15 12Q-12 3 0 2.6" stroke="#8ED09A" strokeWidth={1} fill="none" />
        {/* 손 — 손잡이를 위에서 감아 쥠. 손등은 위, 네 손가락이 손잡이 앞으로 말려 내려옴 */}
        <path d="M-12 -4Q-12 -16 0 -18L16 -20Q24 -18 24 -10L22 -2Q14 2 0 2Q-10 2 -12 -4Z" fill={LE.skin} stroke={LE.skinLine} strokeWidth={0.6} />
        <path d="M-4 -12q8 -3 18 -2M-2 -7q8 -2 16 -1" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.7} />
        <path d="M6 -16q2 6 -2 12" stroke="#C49C9C" strokeWidth={0.7} fill="none" opacity={0.5} />
        <circle cx={12} cy={-12} r={0.8} fill={LE.spot} opacity={0.55} />
        <path d="M-10 -10q6 -8 22 -9" stroke={LE.skinLit} strokeWidth={1} fill="none" strokeLinecap="round" />
        {/* 네 손가락(검지 → 새끼) — 가운데 마디가 손잡이 앞을 덮고, 끝이 밑으로 말려 들어감 */}
        {[-8.6, -3.4, 1.8, 6.8].map((fx, i) => (
          <g key={i}>
            <path d={`M${fx - 2.5} -4.6V4.4Q${fx - 2.5} ${8 - i * 0.4} ${fx} ${8 - i * 0.4}Q${fx + 2.5} ${8 - i * 0.4} ${fx + 2.5} 4.4V-4.6Z`} fill={i < 2 ? LE.skin : i === 2 ? '#E4B28C' : LE.skinShade} stroke={LE.skinLine} strokeWidth={0.6} strokeLinejoin="round" />
            <path d={`M${fx - 1.4} 0.6q1.4 0.9 2.8 0`} stroke={LE.skinLine} strokeWidth={0.5} fill="none" />
            <path d={`M${fx - 1.6} -4q1.6 -1 3.2 0`} stroke={LE.skinShade} strokeWidth={0.7} fill="none" />
            {i < 2 && <path d={`M${fx - 1.8} -3.4v6`} stroke={LE.skinLit} strokeWidth={0.7} strokeLinecap="round" opacity={0.85} />}
          </g>
        ))}
        {/* 엄지 — 손잡이 왼쪽 어깨를 따라 내려옴, 손톱이 보임 */}
        <Finger x={-10.6} y={-3} r={-146} len={9.4} w={4.8} lit={-1} creases={1} />
        {/* 손목시계 */}
        <path d="M16 -21L22 -21.6L25 -2L19 -1.4Z" fill={LE.steelDark} />
        <WatchFace x={20.4} y={-11.6} rad={3.6} rot={10} />
      </g>

      {/* 물방울 — 꼭지에서 상추 위로 부채꼴 */}
      <g className="oap-art-le-pour">
        <path d={drops.join('')} stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round" opacity={0.95} />
      </g>
      <path d={drops.join('')} stroke="#9CC6EA" strokeWidth={0.9} strokeLinecap="round" opacity={0.55} />

      <Vignette ids={ids} />
    </>
  );
}
