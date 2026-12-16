/**
 * b4-s17 05:50 — 새벽 약수터 물 한 바가지. 동트기 전 푸른빛 + 가로등의 호박색(왼쪽 위).
 * 구도: 뒤 = 새벽 하늘(지는 별 몇 개), 산 능선 두 겹, 오른쪽 위에서 내려온 목련 가지(봉오리), 왼쪽 가로등 하나.
 * 가운데 = 돌 축대에 박힌 쇠 대롱과 떨어지는 물줄기, 그 아래 돌 수조(물낯에 가로등 빛), 수조 왼쪽 땅에 줄 세워 둔 물통들,
 * 앞 = 오른쪽에서 뻗어 온 팔(회색 등산 조끼 자락 + 밤색 플리스 소매, 낡은 손목시계) — 바가지 자루를 쥔 손,
 * 대롱 아래 받친 바가지에 물이 차서 넘친다. 오른쪽 위에서 흘러드는 입김.
 * 빛: 가로등이 축대 왼쪽과 손등 왼쪽 가장자리를 호박색으로, 나머지는 새벽의 푸른 그늘. 그림자는 오른쪽 아래.
 * 움직임: 물줄기, 입김, 가로등 숨쉬기.
 */
import { r1, rng, useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Breath, Finger, Stream, WatchFace } from './parts.lee';

const T = TL.e1;

/** 물통 하나(옆모습). x = 가운데, y = 바닥 */
function Jug({ x, y, h, w, c, cap, lit }: { x: number; y: number; h: number; w: number; c: string; cap: string; lit: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={w * 0.45} cy={0} rx={w * 0.7} ry={1.6} fill="#0E1222" opacity={0.45} />
      <path d={`M${-w / 2} 0V${-h * 0.62}Q${-w / 2} ${-h * 0.8} ${-w * 0.18} ${-h * 0.86}V${-h * 0.94}H${w * 0.18}V${-h * 0.86}Q${w / 2} ${-h * 0.8} ${w / 2} ${-h * 0.62}V0Z`} fill={c} />
      <path d={`M${w * 0.12} -1V${-h * 0.62}Q${w * 0.12} ${-h * 0.76} ${w * 0.18} ${-h * 0.86}H${w * 0.18}Q${w / 2} ${-h * 0.8} ${w / 2} ${-h * 0.62}V0Z`} fill="#0E1426" opacity={0.28} />
      <path d={`M${-w * 0.38} ${-h * 0.1}V${-h * 0.6}`} stroke={lit} strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
      <path d={`M${-w / 2} ${-h * 0.4}H${w / 2}`} stroke="#0E1426" strokeWidth={0.6} opacity={0.3} />
      <rect x={-w * 0.22} y={-h - 1.6} width={w * 0.44} height={h * 0.08 + 1.6} rx={0.8} fill={cap} />
    </g>
  );
}

export function LE1Art() {
  const ids = useArtIds('le1');
  const rnd = rng(1750);
  // 돌 축대의 돌(엇갈린 줄눈)
  const stones: string[] = [];
  const tops: string[] = [];
  const rows = [138, 159, 180, 201];
  rows.forEach((y, ri) => {
    let x = 102 + (ri % 2) * 12 - rnd() * 6;
    while (x < 312) {
      const w = 22 + rnd() * 22;
      const x2 = Math.min(x + w, 314);
      const h = 18 + rnd() * 3;
      const ww = x2 - x - 2.4;
      if (ww > 4) {
        stones.push(`M${r1(x + 4)} ${r1(y + 1)}h${r1(ww - 6)}q3 0 3 3v${r1(h - 6)}q0 3 -3 3h${r1(-(ww - 6))}q-3 0 -3 -3v${r1(-(h - 6))}q0 -3 3 -3z`);
        tops.push(`M${r1(x + 4)} ${r1(y + 2)}h${r1(ww - 7)}`);
      }
      x = x2;
    }
  });
  // 가까운 능선을 따라 작은 나무 끝
  const ridgeY = (x: number) => {
    // 가까운 능선(Q 곡선 근사): 100→124, 200→118, 300→116, 400→122 사이를 부드럽게
    const pts = [[0, 140], [50, 122], [100, 124], [150, 111], [200, 118], [250, 108], [300, 116], [350, 110], [400, 122]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    return 120;
  };
  const tr = rng(1751);
  let trees = '';
  for (let x = 4; x < 400; x += 4 + tr() * 5) {
    const rr = 2 + tr() * 2.6;
    const y = ridgeY(x) + 1.4;
    trees += `M${r1(x - rr)} ${r1(y)}a${r1(rr)} ${r1(rr)} 0 0 1 ${r1(rr * 2)} 0z`;
  }
  const stars: [number, number, number][] = [
    [130, 18, 0.9],
    [214, 30, 0.7],
    [282, 14, 0.8],
    [176, 52, 0.6],
  ];
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.55, T.skyMid], [0.86, T.skyLow], [1, T.dawn]]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.95} mid={0.38} />
        <GlowDef ids={ids} name="dawn" color="#E6DDF0" core={0.6} mid={0.2} />
        <GlowDef ids={ids} name="pool" color="#FFB866" core={0.5} mid={0.2} />
        <VGrad ids={ids} name="wall" x2="1" y2="0" stops={[[0, '#8C7E78'], [0.35, T.stone], [1, T.stoneDark]]} />
        <VGrad ids={ids} name="water" stops={[[0, '#3E5684'], [1, '#1C2848']]} />
        <VGrad ids={ids} name="ground" stops={[[0, '#2E3550'], [1, T.ground]]} />
        <VGrad ids={ids} name="sleeve" stops={[[0, '#8A7A7A'], [0.5, LE.fleece], [1, LE.fleeceShade]]} />
        <VGrad ids={ids} name="hand" x2="1" y2="0.3" stops={[[0, '#E9B48E'], [0.45, '#C9A090'], [1, '#9C7E7E']]} />
        <VignetteDef ids={ids} color="#060A1A" o={0.72} />
      </defs>

      {/* 뒤 — 새벽 하늘 · 지는 별 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <Glow ids={ids} name="dawn" cx={250} cy={118} rx={170} ry={40} o={0.8} />
      <g fill="#DCE6FF">
        {stars.map(([x, y, r], i) => (
          <circle key={i} className={i % 2 ? 'oap-art-twinkle oap-art-d2' : 'oap-art-twinkle'} cx={x} cy={y} r={r} />
        ))}
      </g>

      {/* 산 능선 두 겹 */}
      <path d="M0 118Q40 92 84 100Q120 80 160 92Q196 70 236 88Q276 76 312 94Q352 84 400 104V160H0Z" fill={T.ridgeFar} />
      <path d="M0 140Q50 112 100 124Q150 104 200 118Q250 100 300 116Q350 104 400 122V170H0Z" fill={T.ridgeNear} />
      {/* 능선의 나무 끝(톱니) */}
      {/* 능선 위 나무 끝(작은 둥근 결이 이어짐) */}
      <path d={trees} fill={T.ridgeNear} />
      <path d="M0 140Q50 112 100 124Q150 104 200 118Q250 100 300 116Q350 104 400 122" stroke="#5C6E9A" strokeWidth={0.8} fill="none" opacity={0.5} />

      {/* 산자락(축대 양옆, 땅까지) — 어두운 덤불 */}
      <path d="M0 158Q60 146 110 152V240H0ZM306 150Q356 144 400 152V240H306Z" fill="#1C2440" />
      <path d="M0 158Q60 146 110 152M306 150Q356 144 400 152" stroke="#3A4870" strokeWidth={0.8} fill="none" opacity={0.6} />
      <g fill="#18203A">
        <circle cx={20} cy={160} r={9} />
        <circle cx={44} cy={156} r={7} />
        <circle cx={330} cy={154} r={8} />
        <circle cx={356} cy={150} r={10} />
        <circle cx={384} cy={156} r={8} />
      </g>

      {/* 목련 가지 — 오른쪽 위에서, 봉오리(솜털 껍질에 싸인 흰 끝이 위를 향함) */}
      <g>
        <path d="M410 4Q356 18 322 38Q296 52 268 56" stroke="#161B2E" strokeWidth={3.4} fill="none" strokeLinecap="round" />
        <path d="M336 30Q326 16 310 10M302 46Q296 62 284 72M352 20Q344 8 340 -4M286 54Q276 46 272 36" stroke="#161B2E" strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d="M410 4Q356 18 322 38" stroke="#46557E" strokeWidth={0.8} fill="none" opacity={0.6} />
        {[
          [268, 56, -60, 1],
          [310, 10, -30, 0.9],
          [284, 72, -110, 0.85],
          [322, 38, -10, 1.05],
          [340, -3, 10, 0.9],
          [272, 36, -20, 0.8],
          [300, 47, 20, 0.7],
        ].map(([x, y, a, k], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${k})`}>
            <path d="M0 0q-4.6 -3 -4.4 -9.6q0.4 -6 4.4 -9.4q4 3.4 4.4 9.4q0.2 6.6 -4.4 9.6z" fill="#E8E2EE" />
            <path d="M-3.4 -12q1.4 -5 3.4 -7q2 2 3 6q-2 -1.6 -3.2 -1q-1.6 0.2 -3.2 2z" fill="#FFFFFF" opacity={0.8} />
            <path d="M0 0q-5 -2.6 -4.6 -8.6q2.6 1.6 4.6 1.4q2 0.2 4.6 -1.4q0.4 6 -4.6 8.6z" fill="#5E6274" />
            <path d="M-3.6 -6.4q1.6 1 3.6 1q2 0 3.6 -1" stroke="#9AA0B6" strokeWidth={0.6} fill="none" />
            <path d="M0 0v2" stroke="#161B2E" strokeWidth={1.4} />
          </g>
        ))}
      </g>

      {/* 가로등 — 왼쪽 */}
      <path d="M94 248V52" stroke="#151A2C" strokeWidth={3} />
      <path d="M94 54Q96 40 112 40H118" stroke="#151A2C" strokeWidth={2.4} fill="none" />
      <path d="M110 40h14l-2 5h-10z" fill="#1E2236" />
      <g className="oap-art-breathe">
        <Glow ids={ids} name="lamp" cx={117} cy={48} rx={70} ry={58} />
        <ellipse cx={117} cy={45.6} rx={5} ry={1.4} fill="#FFE6B0" />
      </g>

      {/* 가운데 — 돌 축대 */}
      <path d="M100 136H316V222H100Z" fill="#2C3450" />
      <path d={stones.join('')} fill={ids.url('wall')} />
      <path d={tops.join('')} stroke="#AFB8D0" strokeWidth={1} opacity={0.55} strokeLinecap="round" />
      {/* 축대 위 흙 · 마른 풀 · 이끼 */}
      <path d="M94 138Q120 128 160 132Q210 126 256 131Q296 127 322 134V140H94Z" fill="#1E2840" />
      <path d="M108 133l-2 -7M111 133l1 -8M114 133l3 -6M246 131l-2 -8M249 131l1 -9M252 131l3 -6M290 130l-1 -7M293 130l2 -8M296 130l3 -5" stroke="#3C4A66" strokeWidth={1} fill="none" strokeLinecap="round" />
      {/* 가로등 빛이 축대 왼쪽에 */}
      <Glow ids={ids} name="pool" cx={120} cy={150} rx={80} ry={70} o={0.7} className="oap-art-breathe" />
      {/* 물때(대롱 아래 젖은 자국) */}
      <path d="M198 152q-4 30 -2 66h12q2 -36 -2 -66z" fill="#2A3450" opacity={0.45} />

      {/* 쇠 대롱 */}
      <path d="M196 142h14l2 8h-18z" fill="#3A4258" />
      <path d="M198 144h12v4h-12z" fill="#8C94AA" />
      <ellipse cx={203} cy={150.4} rx={4.2} ry={1.6} fill="#1E2438" />
      <path d="M197 143h4" stroke="#FFC888" strokeWidth={1} opacity={0.8} />
      <Stream ids={ids} name="st" x={203} y0={150} y1={196} w={4.4} c="#B4CCEE" hi="#FFFFFF" o={0.9} />

      {/* 돌 수조 */}
      <path d="M128 214H286L294 226H120Z" fill="#7A8296" />
      <path d="M120 226H294V252H120Z" fill="#535C74" />
      <path d="M120 226H170V252H120Z" fill="#8C7A74" opacity={0.35} />
      <path d="M150 234q20 2 36 0M232 240q18 2 40 -1" stroke="#3E465E" strokeWidth={0.8} fill="none" />
      <path d="M120 226H294" stroke="#99A2B8" strokeWidth={1} />
      <path d="M134 216H280L285 223H129Z" fill={ids.url('water')} />
      {/* 물낯 — 가로등 빛 · 파문 */}
      <path d="M140 219.4h22M168 220.6h10" stroke="#FFC27A" strokeWidth={1} opacity={0.7} />
      <ellipse cx={203} cy={219.6} rx={18} ry={2.2} fill="none" stroke="#C8DAF6" strokeWidth={0.6} opacity={0.6} />
      <ellipse cx={203} cy={219.6} rx={30} ry={3} fill="none" stroke="#C8DAF6" strokeWidth={0.5} opacity={0.35} />
      <path d="M120 226l-2 26M294 226l2 26" stroke="#2C344C" strokeWidth={1.2} />
      <path d="M128 214H170" stroke="#FFC888" strokeWidth={1} opacity={0.6} />

      {/* 땅 */}
      <path d="M0 236H120V252H294V236H400V300H0Z" fill={ids.url('ground')} />
      <path d="M0 236H120M294 236H400" stroke="#3E4664" strokeWidth={1} />
      <Glow ids={ids} name="pool" cx={104} cy={246} rx={70} ry={14} o={0.6} className="oap-art-breathe" />

      <g fill="#3A4260">
        <ellipse cx={170} cy={262} rx={4} ry={1.4} />
        <ellipse cx={250} cy={266} rx={3} ry={1.1} />
        <ellipse cx={312} cy={258} rx={3.6} ry={1.2} />
        <ellipse cx={88} cy={262} rx={3} ry={1} />
      </g>
      {/* 물통 — 수조 왼쪽 땅에 줄 세워 둠 */}
      <Jug x={146} y={236} h={22} w={11} c="#8FB4D8" cap="#2E5A9A" lit="#E6F0FF" />
      <Jug x={133} y={237} h={26} w={12} c="#E4E6EA" cap="#C24A3A" lit="#FFFFFF" />
      <Jug x={119} y={238} h={20} w={10} c="#9CC4A2" cap="#2E6A40" lit="#E6FFE8" />
      <Jug x={105} y={239} h={24} w={12} c="#B9C8DE" cap="#E6A23A" lit="#F2F6FF" />

      {/* 앞 — 바가지(대롱 아래), 물이 차서 넘침 */}
      <g>
        {/* 넘치는 물방울 */}
        <path d="M186 204q-1 6 -2 12M220 205q1 5 1 10" stroke="#C8DCF8" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
        <circle className="oap-art-le-drip" cx={184} cy={210} r={1.1} fill="#DCEAFF" />
        <circle className="oap-art-le-drip oap-art-d2" cx={221} cy={210} r={1} fill="#DCEAFF" />
        {/* 바가지 몸통(파란 플라스틱, 둥근 바닥) */}
        <path d="M184 196Q184 216 203 216Q222 216 222 196Z" fill="#3E78C8" />
        <path d="M206 197Q222 197 222 196Q222 214 206 216Z" fill="#24508E" opacity={0.7} />
        <path d="M187 200q2 10 10 13" stroke="#8EBAF0" strokeWidth={1.2} fill="none" strokeLinecap="round" />
        <ellipse cx={203} cy={196} rx={19} ry={4.2} fill="#5A92DA" />
        <ellipse cx={203} cy={196.6} rx={16.4} ry={3.2} fill="#BCD6F4" />
        <ellipse cx={203} cy={196.6} rx={7} ry={1.4} fill="none" stroke="#FFFFFF" strokeWidth={0.7} opacity={0.8} />
        {/* 물줄기가 떨어지는 자리의 물보라 */}
        <path d="M198 194l-2 -3M208 194l2 -3M203 193v-3" stroke="#FFFFFF" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
        {/* 자루 — 오른쪽 손으로 */}
        <path d="M220 198L270 207" stroke="#2E62AA" strokeWidth={4.4} strokeLinecap="round" />
        <path d="M222 197L268 205.4" stroke="#6FA2E4" strokeWidth={1.2} strokeLinecap="round" />
      </g>
      {/* 바가지 그림자(오른쪽 아래, 수조 앞면) */}
      <path d="M214 227q14 2 30 8" stroke="#2A3248" strokeWidth={4} opacity={0.4} strokeLinecap="round" />

      {/* 팔 — 오른쪽에서. 밤색 플리스 소매 + 회색 등산 조끼 자락 */}
      <path d="M404 222L334 210Q318 208 312 218L310 236Q316 246 332 246L404 262Z" fill={ids.url('sleeve')} />
      <path d="M404 227L334 211Q320 209 314 216" stroke="#B0B4CE" strokeWidth={1.4} fill="none" opacity={0.8} />
      <path d="M350 222q-10 4 -14 14M372 228q-8 6 -10 16" stroke={LE.fleeceShade} strokeWidth={1.4} fill="none" />
      {/* 소매 시보리 */}
      <path d="M314 210Q307 213 305 224Q305 236 311 242L320 242Q315 230 320 212Z" fill="#6A5648" />
      <path d="M309.6 216v20M313.2 213v26M316.8 212v28" stroke={LE.fleeceShade} strokeWidth={0.7} />
      <path d="M314 210Q307 213 305 224" stroke="#B0B4CE" strokeWidth={0.9} fill="none" />
      {/* 조끼 자락 — 진동 둘레 테두리, 앞판 지퍼 주머니 */}
      <path d="M404 176H384Q376 196 372 214Q366 232 372 262H404Z" fill={LE.vest} />
      <path d="M384 176Q376 196 372 214Q366 232 372 262" stroke={LE.vestShade} strokeWidth={2.4} fill="none" />
      <path d="M383 178Q376 196 373 212" stroke="#B8C2DA" strokeWidth={1} fill="none" opacity={0.75} />
      <path d="M386 222h18" stroke={LE.vestZip} strokeWidth={1.2} />
      <rect x={389} y={222} width={2.4} height={5} rx={0.8} fill="#C9CED6" />
      {/* 손 — 자루를 쥔 오른손(엄지가 자루 위를 따라 눕고, 네 손가락이 아래로 말림) */}
      <g transform="translate(287 220) scale(1.12) translate(-287 -220)">
        {/* 손등 · 손목 */}
        <path d="M306 211Q300 206 290 206L279 205.4Q272 207 272 213L272 228Q276 235 287 235L299 235Q307 233 307 224Z" fill={ids.url('hand')} stroke="#6E5258" strokeWidth={0.6} />
        {/* 말린 네 손가락(위 검지 → 아래 새끼) — 가운데 마디가 왼쪽으로 */}
        <path d="M283 207.6Q272 206 265.6 207.8Q261.6 209.8 262.6 213Q264.6 215.2 270 214.6L283 214.4Z" fill="#E2AC88" stroke="#6E5258" strokeWidth={0.6} />
        <path d="M283 214.2Q271.4 213.4 265.4 215.2Q262 217.4 263.2 220.2Q265.4 222 270.6 221.4L283 221.2Z" fill="#D2A08A" stroke="#6E5258" strokeWidth={0.6} />
        <path d="M283 221Q272.4 220.4 267 222Q264.2 224 265.4 226.8Q267.4 228.4 271.6 228L283 227.8Z" fill="#C49488" stroke="#6E5258" strokeWidth={0.6} />
        <path d="M284 227.6Q275.4 227.4 270.8 229Q268.6 230.8 269.8 233.2Q271.6 234.6 275.4 234.2L285 233.8Z" fill="#AE8582" stroke="#6E5258" strokeWidth={0.6} />
        {/* 가운데 마디 주름 · 첫 마디 너클 */}
        <path d="M267 209.4q-1.2 2 0 4M266.8 216.2q-1.2 2.2 0 3.8M268.4 223q-1 2 0 3.4M271.8 229.8q-0.8 1.6 0 2.8" stroke="#6E5258" strokeWidth={0.6} fill="none" />
        <path d="M283 208.4q2.4 2.6 0 5.8M283 214.8q2.4 2.8 0 6M283.4 221.4q2 2.8 0 5.8" stroke="#8E6A66" strokeWidth={0.9} fill="none" />
        {/* 손가락 등의 가로등 빛 */}
        <path d="M266 208.6q6 -1.4 14 -0.6" stroke="#FFD2A0" strokeWidth={0.9} fill="none" opacity={0.9} strokeLinecap="round" />
        <path d="M264.6 215.6q4 -0.8 8 -0.6" stroke="#FFD2A0" strokeWidth={0.7} fill="none" opacity={0.6} strokeLinecap="round" />
        {/* 엄지 — 자루 위를 따라 왼쪽으로, 손톱이 보임 */}
        <Finger x={285} y={206.6} r={-80} len={20} w={6.2} lit={-1} creases={1} fill="#E6B28E" line="#6E5258" />
        {/* 손등 잔주름 · 핏줄 · 검버섯 */}
        <path d="M288.6 213q4 -1 8 1M289.4 218.4q4 -0.6 7.4 1M290.4 223.6q3.4 0 6.4 1.4M291 228.4q3 0.4 5 1.4" stroke="#7A5A5E" strokeWidth={0.5} fill="none" opacity={0.7} />
        <path d="M302 210q-5 6 -11 8.4M300 222q-3 3 -8 3.6" stroke="#8E7C9E" strokeWidth={0.9} fill="none" opacity={0.5} />
        <circle cx={295} cy={230} r={1} fill="#8A6660" opacity={0.6} />
        <circle cx={292} cy={209.6} r={0.7} fill="#8A6660" opacity={0.5} />
        {/* 가로등 쪽(위·왼쪽) 호박색 테두리 */}
        <path d="M279 205.6q8 -0.4 17 1.4" stroke="#FFC888" strokeWidth={0.9} fill="none" opacity={0.8} strokeLinecap="round" />
      </g>
      {/* 낡은 손목시계 — 쇠줄 + 판 */}
      <path d="M302 210Q306 208 309 210L310 236Q306 238 302 236Z" fill={LE.steelDark} />
      <path d="M303 213h6M303 216h6.2M303 229h6.4M303 232h6.4" stroke={LE.steel} strokeWidth={0.8} />
      <WatchFace x={306} y={222.4} rad={4.2} rot={-8} light="#FFD6A0" />

      {/* 입김 — 오른쪽 위(화면 밖 얼굴)에서 흘러듦 */}
      <Breath x={334} y={156} s={1.1} c="#E2EAFF" o={0.6} dir={-1} />
      <Breath x={318} y={146} s={0.75} c="#E2EAFF" o={0.45} dir={-1} delay />

      <Vignette ids={ids} />
    </>
  );
}
