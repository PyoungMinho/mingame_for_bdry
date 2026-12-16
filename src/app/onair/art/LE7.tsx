/**
 * b4-s23 20:30 — 둘이 걷는 동네 한 바퀴. 봄밤 동네 상가 골목, 과일 가게의 따뜻한 불빛(두 사람의 앞쪽 = 화면 안쪽에서).
 * 구도: 뒤 = 남색 밤하늘, 2층 창 하나 켜진 상가 건물, 초록 차양을 친 과일 가게(알전구, 안쪽 선반),
 * 가게 앞 계단식 진열대의 과일 상자들(딸기 · 한라봉 · 사과 · 바나나 · 토마토, 가격표는 줄만), 왼쪽 골목 끝 가로등과 봉오리 맺힌 목련 나무.
 * 가운데 = 진열대 앞에 나란히 멈춰 선 두 사람의 뒷모습 — 오른쪽 이부장(희끗한 짧은 머리, 회색 등산 조끼 + 밤색 플리스,
 * 두 손을 등 뒤로 맞잡음, 손목시계), 왼쪽 동행(희끗한 단발 곱슬, 자주색 카디건, 천 가방을 든 손). 키와 어깨가 다르다.
 * 앞 = 가게 불빛이 바닥에 깔리고, 두 사람의 그림자가 보는 쪽으로 길게 뻗는다.
 * 빛: 가게(안쪽) → 두 사람의 머리 · 어깨 바깥 가장자리에 따뜻한 테두리, 등은 밤의 그늘.
 * 움직임: 가게 알전구 숨쉬기.
 */
import { rng, r1, useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, LeeHead, WatchFace } from './parts.lee';

const T = TL.e7;
const RIM = '#FFD08A';

/** 과일 상자 하나(앞으로 기울인 진열). x,y = 앞 윗모서리 왼쪽, w = 폭 */
function FruitBox({ x, y, w, fruit, hi, seed, r = 4 }: { x: number; y: number; w: number; fruit: string; hi: string; seed: number; r?: number }) {
  const rnd = rng(seed);
  const dots: [number, number][] = [];
  const cols = Math.floor(w / (r * 2.1));
  for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) dots.push([x + r + 1 + i * r * 2.1 + (j ? r : 0) * 0.5 + rnd() * 0.6, y - 2 - j * r * 1.4 - rnd() * 0.6]);
  return (
    <g>
      <path d={`M${x} ${y}h${w}v8h${-w}z`} fill="#B98A54" />
      <path d={`M${x} ${y}h${w}`} stroke="#E6C08A" strokeWidth={0.8} />
      <path d={`M${x} ${y + 8}h${w}`} stroke="#6A4A2A" strokeWidth={0.6} />
      {dots
        .slice()
        .reverse()
        .map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={r1(cx)} cy={r1(cy)} r={r} fill={fruit} />
            <circle cx={r1(cx - r * 0.3)} cy={r1(cy - r * 0.35)} r={r1(r * 0.32)} fill={hi} opacity={0.85} />
          </g>
        ))}
    </g>
  );
}

/** 가격표(글자 대신 줄) */
function Tag({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={12} height={8} rx={0.8} fill="#FFFBEE" />
      <path d={`M${x + 2} ${y + 3}h8M${x + 2} ${y + 5.6}h5`} stroke="#C03A2E" strokeWidth={1} strokeLinecap="round" />
    </g>
  );
}

export function LE7Art() {
  const ids = useArtIds('le7');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="shop" stops={[[0, '#FFE8B8'], [1, '#F2B86A']]} />
        <VGrad ids={ids} name="street" stops={[[0, '#6A5040'], [0.25, '#3A3040'], [1, T.street]]} />
        <GlowDef ids={ids} name="warm" color={T.shop} core={0.85} mid={0.35} />
        <GlowDef ids={ids} name="bulb" color="#FFF0C8" core={1} mid={0.45} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.9} mid={0.3} />
        <VGrad ids={ids} name="vest" x2="1" y2="0" stops={[[0, '#5E626A'], [0.5, '#4A4E56'], [1, '#5E626A']]} />
        <VGrad ids={ids} name="cardi" x2="1" y2="0" stops={[[0, '#6E2E50'], [0.5, '#5A2442'], [1, '#6E2E50']]} />
        <VignetteDef ids={ids} color="#04050E" o={0.78} />
      </defs>

      {/* 뒤 — 밤하늘 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <g fill="#DCE4FF">
        <circle cx={300} cy={14} r={0.9} opacity={0.7} />
        <circle cx={346} cy={30} r={0.7} opacity={0.5} />
      </g>

      {/* 왼쪽 골목 끝 — 가로등 · 목련 나무 */}
      <path d="M0 200V60H40V200Z" fill="#141A34" />
      <path d="M84 196V70" stroke="#10142A" strokeWidth={2} />
      <path d="M84 72q0 -6 8 -6h4" stroke="#10142A" strokeWidth={1.8} fill="none" />
      <g className="oap-art-breathe oap-art-d2">
        <Glow ids={ids} name="lamp" cx={96} cy={72} rx={40} ry={34} />
      </g>
      <ellipse cx={96} cy={69} rx={3} ry={1} fill="#FFE6B0" />
      <path d="M62 198Q60 160 66 130M66 150Q54 136 50 118M66 140Q78 126 80 108M64 166Q74 158 84 156" stroke="#1C1A28" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <g>
        {[
          [50, 116],
          [80, 106],
          [58, 126],
          [72, 118],
          [84, 154],
          [62, 108],
          [46, 128],
          [76, 132],
        ].map(([x, y], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${(i * 23) % 40 - 20}) scale(0.8)`}>
            <path d="M0 0q-3 -2.6 -2.6 -7q0.4 -3.6 2.6 -5q2.2 1.4 2.6 5q0.4 4.4 -2.6 7z" fill="#E8DCE6" />
            <path d="M0 0q-3 -2 -2.8 -5q1.4 1 2.8 0.8q1.4 0.2 2.8 -0.8q0.2 3 -2.8 5z" fill="#4A4458" />
          </g>
        ))}
      </g>

      {/* 상가 건물 */}
      <path d="M100 0H400V206H100Z" fill="#1A1E38" />
      <path d="M100 0H400" stroke="#2A3054" strokeWidth={1} />
      {/* 2층 창 — 하나만 켜짐 */}
      <rect x={128} y={14} width={40} height={30} fill="#FFC878" opacity={0.85} />
      <path d="M148 14v30M128 29h40" stroke="#8A5A30" strokeWidth={1.4} />
      <rect x={228} y={14} width={40} height={30} fill="#232848" />
      <rect x={326} y={14} width={40} height={30} fill="#232848" />
      <path d="M228 14h40M326 14h40" stroke="#3A4066" strokeWidth={0.8} />
      {/* 간판 띠 */}
      <rect x={110} y={52} width={280} height={22} fill="#24304C" />
      <rect x={196} y={55} width={60} height={16} rx={2} fill="#FBF2DC" />
      <Label x={226} y={67.6} size={11} c="#2E6A5A" weight={800}>
        과일
      </Label>
      <path d="M110 74H390" stroke="#3A4870" strokeWidth={1} />

      {/* 가게 안 — 밝은 선반 */}
      <path d="M112 100H388V206H112Z" fill={ids.url('shop')} />
      <path d="M118 120H382M118 146H382" stroke="#C99A60" strokeWidth={2} />
      <g fill="#E06A3A" opacity={0.75}>
        <path d="M124 112h20v8h-20zM150 110h16v10h-16zM300 112h24v8h-24zM330 110h18v10h-18z" />
      </g>
      <g fill="#7AA84E" opacity={0.7}>
        <path d="M176 112h22v8h-22zM356 112h20v8h-20z" />
      </g>
      <path d="M210 128h26v18h-26zM250 132h30v14h-30z" fill="#D9B07A" opacity={0.8} />
      <Glow ids={ids} name="warm" cx={250} cy={150} rx={170} ry={90} o={0.8} />

      {/* 초록 차양(줄무늬) */}
      <path d="M104 76H396L404 104H96Z" fill={T.awning} />
      <path d="M126 76l-3 28M160 76l-2 28M194 76l-1 28M228 76v28M262 76l1 28M296 76l2 28M330 76l3 28M364 76l4 28" stroke="#E8F0E6" strokeWidth={8} opacity={0.85} />
      <path d="M96 104q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0q8 6 16 0" fill={T.awning} />
      <path d="M104 76H396" stroke="#5AA08A" strokeWidth={1} />
      {/* 알전구 */}
      <g className="oap-art-breathe">
        {[150, 230, 310].map((x) => (
          <g key={x}>
            <path d={`M${x} 104v8`} stroke="#2A1E14" strokeWidth={0.8} />
            <Glow ids={ids} name="bulb" cx={x} cy={116} rx={26} ry={20} />
            <circle cx={x} cy={115} r={3.2} fill="#FFF6D8" />
          </g>
        ))}
      </g>

      {/* 진열대(계단식) + 과일 상자 */}
      <path d="M100 166H392V216H100Z" fill="#7A5A3A" />
      <path d="M100 166H392" stroke="#E6B880" strokeWidth={1} />
      <FruitBox x={108} y={170} w={52} fruit="#E2333A" hi="#FF9A9A" seed={1} r={3.2} />
      <FruitBox x={164} y={170} w={56} fruit="#F29A2E" hi="#FFD69A" seed={2} r={4.2} />
      <FruitBox x={224} y={170} w={54} fruit="#C8333A" hi="#FF8A80" seed={3} r={4.4} />
      <FruitBox x={282} y={170} w={52} fruit="#F2C83E" hi="#FFF0A0" seed={4} r={3.4} />
      <FruitBox x={338} y={170} w={50} fruit="#E2482E" hi="#FFA090" seed={5} r={3.6} />
      <path d="M100 186H392V216H100Z" fill="#5E4430" />
      <FruitBox x={112} y={194} w={60} fruit="#F29A2E" hi="#FFD69A" seed={6} r={4.6} />
      <FruitBox x={262} y={194} w={60} fruit="#E2333A" hi="#FF9A9A" seed={7} r={3.4} />
      <FruitBox x={326} y={194} w={60} fruit="#8AB84A" hi="#D8F0A0" seed={8} r={4} />
      <Tag x={128} y={160} />
      <Tag x={238} y={160} />
      <Tag x={300} y={160} />
      <Tag x={280} y={184} />
      <path d="M100 216H392" stroke="#3A2A1E" strokeWidth={1.4} />

      {/* 바닥 — 가게 불빛이 깔림 */}
      <path d="M0 206H400V300H0Z" fill={ids.url('street')} />
      <Glow ids={ids} name="warm" cx={246} cy={220} rx={190} ry={40} o={0.55} />
      <path d="M0 236q200 -8 400 0" stroke="#4A4458" strokeWidth={0.8} fill="none" opacity={0.6} />

      {/* 앞 — 두 사람의 그림자(보는 쪽으로 길게) */}
      <path d="M168 274L194 274L176 300H130Z" fill="#0A0A18" opacity={0.55} />
      <path d="M226 276L254 276L262 300H210Z" fill="#0A0A18" opacity={0.55} />

      {/* 가운데 — 왼쪽 동행(자주색 카디건, 희끗한 단발 곱슬, 천 가방) */}
      <g>
        {/* 다리 · 신발 */}
        <path d="M168 222h10l-1 50h-8z" fill="#3A3A44" />
        <path d="M180 222h10l1 50h-8z" fill="#34343E" />
        <ellipse cx={173} cy={273} rx={6} ry={2.4} fill="#1A1A22" />
        <ellipse cx={187} cy={273} rx={6} ry={2.4} fill="#1A1A22" />
        {/* 몸 — 카디건(엉덩이까지) */}
        <path d="M162 158Q170 152 180 152Q190 152 198 158Q204 166 203 190L204 226Q180 232 156 226L157 190Q156 166 162 158Z" fill={ids.url('cardi')} />
        <path d="M160 222h44" stroke="#4A1A34" strokeWidth={2} />
        <path d="M168 170v52M180 168v58M192 170v52" stroke="#4A1A34" strokeWidth={0.6} opacity={0.7} />
        {/* 팔 */}
        <path d="M161 160Q152 166 151 190L150 214Q154 218 158 214L160 190Z" fill="#5A2442" />
        <path d="M199 160Q208 166 209 190L210 212Q206 216 202 212L200 190Z" fill="#5A2442" />
        <path d="M151 190l9 0M200 190l9 0" stroke="#4A1A34" strokeWidth={0.8} opacity={0.6} />
        {/* 오른손 — 아래로 늘어뜨림 */}
        <path d="M203 211q3 -1 7 0l0.6 6q-2 4 -6 3q-2 -4 -1.6 -9z" fill={LE.skinShade} />
        {/* 천 가방 — 왼손에 */}
        <path d="M144 214q8 -12 16 0" stroke="#C9BFA8" strokeWidth={1.6} fill="none" />
        <path d="M140 214h24l-2 26h-20z" fill="#D8CCB2" />
        <path d="M140 214h24" stroke="#F2E6CC" strokeWidth={1} />
        <path d="M150 211q2 -2 5 0l0.4 5h-6z" fill={LE.skinShade} />
        {/* 목 · 머리 — 희끗한 단발 곱슬 */}
        <path d="M175 146h10v8h-10z" fill={LE.skinDeep} />
        <path d="M167 140Q165 121 180 119.6Q195 121 193 140Q194 147 190 150Q185 154 180 153Q175 154 170 150Q166 147 167 140Z" fill="#9C999C" />
        <path d="M170 148q5 3 10 2q5 1 10 -2" stroke="#7E7B80" strokeWidth={1.2} fill="none" />
        <path d="M172 128q6 -5 14 -2M170 136q5 -4 10 -3" stroke="#CFCCD0" strokeWidth={0.7} fill="none" strokeLinecap="round" />
        <path d="M184 133q4 2 6 7" stroke="#7E7B80" strokeWidth={0.6} fill="none" />
        {/* 가게 쪽 테두리 */}
        <g stroke={RIM} fill="none" strokeLinecap="round" opacity={0.9}>
          <path d="M172 121.6Q180 119 188 121.6" strokeWidth={1.4} />
          <path d="M162 158Q170 152 178 152" strokeWidth={1.2} />
          <path d="M151 192L150 214M209 192L210 212" strokeWidth={1} />
        </g>
      </g>

      {/* 가운데 — 오른쪽 이부장(회색 등산 조끼 + 밤색 플리스, 두 손을 등 뒤로 맞잡음) */}
      <g>
        {/* 다리 · 신발 */}
        <path d="M224 220h12l-1 54h-10z" fill="#2E3038" />
        <path d="M238 220h12l1 54h-10z" fill="#2A2C34" />
        <ellipse cx={230} cy={275} rx={7} ry={2.6} fill="#16161E" />
        <ellipse cx={245} cy={275} rx={7} ry={2.6} fill="#16161E" />
        {/* 팔(플리스 소매) — 위팔은 옆으로, 아래팔은 허리 뒤로 */}
        <path d="M216 154Q206 160 206 182L208 204Q214 212 222 208L220 180Z" fill={LE.fleece} />
        <path d="M258 154Q268 160 268 182L266 204Q260 212 252 208L254 180Z" fill={LE.fleece} />
        <path d="M206 182q6 2 14 0M268 182q-6 2 -14 0" stroke={LE.fleeceShade} strokeWidth={0.8} opacity={0.7} />
        {/* 플리스 밑단(조끼 아래로 조금) */}
        <path d="M216 214h42v8h-42z" fill={LE.fleeceShade} />
        {/* 조끼 — 등판 · 진동 둘레 · 밑단 */}
        <path d="M218 150Q228 146 237 146Q246 146 256 150Q262 156 260 176L262 216Q237 222 212 216L214 176Q212 156 218 150Z" fill={ids.url('vest')} />
        <path d="M218 152Q222 166 220 180M256 152Q252 166 254 180" stroke={LE.vestShade} strokeWidth={2} fill="none" />
        <path d="M216 186h42" stroke={LE.vestShade} strokeWidth={0.9} opacity={0.8} />
        <path d="M212 214Q237 220 262 214" stroke="#34383E" strokeWidth={1.6} fill="none" />
        <path d="M228 160h18v10h-18z" fill={LE.vestShade} opacity={0.4} />
        {/* 등 뒤로 맞잡은 두 손(허리께) — 오른손 손등이 보이고, 왼손 손가락이 그 위를 덮어 감쌈. 시계는 왼 손목 */}
        <path d="M212 205Q222 203 230 205L230 213Q222 215 212 213Z" fill={LE.fleeceShade} />
        <path d="M262 205Q254 203 246 205L246 213Q254 215 262 213Z" fill={LE.fleeceShade} />
        {/* 오른손(오른쪽에서) — 손등, 손가락은 왼쪽 아래로 말림 */}
        <path d="M247 204q-8 -1.4 -12 1q-2 5 0 9q5 2 12 0.6z" fill={LE.skinShade} stroke={LE.skinLine} strokeWidth={0.5} />
        <Finger x={236.4} y={213.4} r={-150} len={7} w={3} lit={0} fill={LE.skinShade} creases={1} />
        <Finger x={239.4} y={214.2} r={-160} len={7.4} w={3} lit={0} fill={LE.skinDeep} creases={1} />
        {/* 왼손(왼쪽에서) — 손등이 보이고 네 손가락이 오른손 위로 넘어감 */}
        <path d="M229 204.4q4 -1 7 0l0.6 9q-3 1 -7 0z" fill={LE.skin} stroke={LE.skinLine} strokeWidth={0.5} />
        <Finger x={235.4} y={205.4} r={96} len={9} w={2.8} lit={-1} creases={1} />
        <Finger x={235.6} y={208.2} r={92} len={9.6} w={2.8} lit={-1} creases={1} />
        <Finger x={235.6} y={211} r={88} len={9} w={2.7} lit={0} creases={1} />
        <Finger x={235.4} y={213.6} r={84} len={7.4} w={2.5} lit={0} fill={LE.skinShade} creases={1} />
        {/* 왼 손목의 시계 */}
        <path d="M226 203.6l3 -0.4l0.4 10.4l-3 0.2z" fill={LE.steelDark} />
        <WatchFace x={227.6} y={208.8} rad={2.3} rot={0} light={RIM} />
        {/* 목 · 머리 */}
        <LeeHead x={237} y={132} s={1.12} rim={RIM} rimSide={1} tilt={4} skin={LE.skinShade} skinShade={LE.skinDeep} hair="#8E8C8C" hairDark="#5E5C5E" hairLit="#C9C6C2" />
        <path d="M228 147Q237 151 246 147L244 144Q237 147 230 144Z" fill={LE.fleece} />
        {/* 가게 쪽 테두리 */}
        <g stroke={RIM} fill="none" strokeLinecap="round" opacity={0.9}>
          <path d="M228 120.4Q237 117.4 246 120.4" strokeWidth={1.4} />
          <path d="M246 147Q252 148 258 154" strokeWidth={1.2} />
          <path d="M268 184L266 204" strokeWidth={1} />
          <path d="M206 184L208 204" strokeWidth={0.8} opacity={0.6} />
        </g>
      </g>

      <Vignette ids={ids} />
    </>
  );
}
