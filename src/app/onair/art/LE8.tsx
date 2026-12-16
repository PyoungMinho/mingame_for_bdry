/**
 * b4-s24 22:40 — 베란다 난초에 분무기. 집 베란다, 천장 등의 따뜻한 빛(왼쪽 위) + 창밖 아파트 야경의 남색.
 * 구도: 뒤 = 베란다 큰 창 너머 맞은편 아파트 동(불 켜진 창이 드문드문), 오른쪽 거실 유리문에 비친 거실 불빛, 왼쪽 위 베란다 등.
 * 가운데 = 나무 선반 위 난초 화분 넷(청자색 · 흰 · 갈색 분, 길게 휘어진 잎), 가운데 화분 잎에 맺힌 물안개 방울.
 * 앞 = 두 손(밤색 플리스 소매) — 오른손은 분무기 목을 쥐고 방아쇠를 당기고, 왼손은 하늘색 천으로 잎을 감싸 쥐고 닦는다.
 * 선반 아래 바닥에 슬리퍼 한 켤레.
 * 빛: 베란다 등(왼쪽 위) — 그림자는 오른쪽 아래로, 손등과 잎의 왼쪽 윗면이 밝다. 창의 남색이 잎 뒷면에 스민다.
 * 움직임: 분무기 물안개, 창밖 불빛 하나둘 켜졌다 꺼짐.
 */
import { rng, r1, useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, WatchFace } from './parts.lee';

const T = TL.e8;

/** 난초 잎 하나 — 밑동(bx,by)에서 조절점(cx,cy)을 지나 끝(tx,ty)으로 휘는 긴 띠, w = 가장 넓은 곳의 반폭 */
function Leaf({ bx, by, cx, cy, tx, ty, w = 2.4, c = '#4E7E46', hi = '#A8CC88' }: { bx: number; by: number; cx: number; cy: number; tx: number; ty: number; w?: number; c?: string; hi?: string }) {
  // 조절점에서 잎 방향의 수직으로 w 만큼 벌려 두 가장자리를 만든다
  const dx = tx - bx;
  const dy = ty - by;
  const L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L;
  const ny = dx / L;
  const d = `M${r1(bx - nx * w * 0.6)} ${r1(by - ny * w * 0.6)}Q${r1(cx - nx * w)} ${r1(cy - ny * w)} ${tx} ${ty}Q${r1(cx + nx * w)} ${r1(cy + ny * w)} ${r1(bx + nx * w * 0.6)} ${r1(by + ny * w * 0.6)}Z`;
  return (
    <g>
      <path d={d} fill={c} />
      <path d={`M${bx} ${by}Q${r1(cx - nx * w * 0.5)} ${r1(cy - ny * w * 0.5)} ${tx} ${ty}`} stroke={hi} strokeWidth={0.6} fill="none" opacity={0.75} />
    </g>
  );
}

/** 난초 한 분. x = 화분 가운데, y = 화분 바닥. leaves = [조절점 dx, dy, 끝 dx, dy] (밑동 기준) */
function Orchid({ x, y, pot, potShade, rim, leaves, s = 1 }: { x: number; y: number; pot: string; potShade: string; rim: string; leaves: [number, number, number, number][]; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={8} cy={0} rx={18} ry={2.6} fill="#1A120E" opacity={0.4} />
      {leaves.map(([cx, cy, tx, ty], i) => (
        <Leaf key={i} bx={(i % 3) - 1} by={-25} cx={cx} cy={-25 + cy} tx={tx} ty={-25 + ty} w={2.6} c={i % 3 === 0 ? '#3E6A3A' : i % 3 === 1 ? '#4E7E46' : '#46743F'} />
      ))}
      <path d="M-14 -24h28l-3 22q-1 2 -3 2h-16q-2 0 -3 -2z" fill={pot} />
      <path d="M3 -24h11l-3 22q-1 2 -3 2h-5z" fill={potShade} />
      <path d="M-15 -26h30v3h-30z" fill={rim} />
      <path d="M-12 -21q-1 8 0 16" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.45} strokeLinecap="round" />
      <path d="M-13 -26q4 -2 8 0q4 -2 8 0q4 -2 9 0" stroke="#B8A890" strokeWidth={1.4} fill="none" />
    </g>
  );
}

export function LE8Art() {
  const ids = useArtIds('le8');
  const rnd = rng(2240);
  let wins = '';
  let winsCool = '';
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 14; c++) {
      const v = rnd();
      const x = 34 + c * 18;
      const y = 40 + r * 14;
      if (v < 0.22) wins += `M${x} ${y}h8v6h-8z`;
      else if (v < 0.28) winsCool += `M${x} ${y}h8v6h-8z`;
    }
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="night" stops={[[0, T.night], [1, T.nightLow]]} />
        <VGrad ids={ids} name="wall" stops={[[0, '#9A7E68'], [0.6, '#6E5646'], [1, T.floor]]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.9} mid={0.35} />
        <GlowDef ids={ids} name="mist" color="#FFFFFF" core={0.8} mid={0.35} />
        <VGrad ids={ids} name="living" x2="1" y2="0" stops={[[0, '#F2C88A'], [1, '#C8925A']]} />
        <VGrad ids={ids} name="bottle" x2="1" y2="0" stops={[[0, '#E8F2EC'], [0.6, '#C6DCD0'], [1, '#9CB8AA']]} />
        <VGrad ids={ids} name="sleeveR" x2="1" y2="0" stops={[[0, '#7A6456'], [1, LE.fleeceShade]]} />
        <VGrad ids={ids} name="sleeveL" stops={[[0, '#7A6456'], [1, LE.fleeceShade]]} />
        <VignetteDef ids={ids} color="#06060E" o={0.72} />
      </defs>

      {/* 뒤 — 베란다 창 너머 야경 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <rect x={10} y={10} width={380} height={176} fill={ids.url('night')} />
      {/* 맞은편 아파트 동 */}
      <path d="M24 186V30H286V186Z" fill="#161C3C" />
      <path d="M24 30H286" stroke="#2A3260" strokeWidth={1} />
      <path d={wins} fill="#FFC878" opacity={0.8} />
      <path d={winsCool} fill="#A8C4FF" opacity={0.5} />
      <path className="oap-art-le-window" d="M106 82h8v6h-8zM214 54h8v6h-8z" fill="#FFD896" />
      <path className="oap-art-le-window oap-art-d3" d="M160 110h8v6h-8z" fill="#FFD896" />
      <path d="M300 186V60H390V186Z" fill="#12183A" />
      <path d="M310 70h8v6h-8zM346 98h8v6h-8z" fill="#FFC878" opacity={0.6} />
      {/* 창틀(새시) */}
      <path fillRule="evenodd" d="M4 4H396V192H4Z M10 10V186H390V10Z" fill="#D8D2C6" />
      <path d="M150 10h6v176h-6z" fill="#D8D2C6" />
      <path d="M4 192H396" stroke="#A8A094" strokeWidth={2} />
      {/* 창유리에 비친 베란다 등 */}
      <ellipse cx={74} cy={34} rx={14} ry={6} fill="#FFE6B8" opacity={0.25} />
      {/* 오른쪽 — 거실 유리문(거실 불빛) */}
      <path d="M296 10H390V186H296Z" fill={ids.url('living')} />
      <path d="M296 10V186" stroke="#B8A890" strokeWidth={3} />
      {/* 거실 안 — 소파 등받이 · 스탠드 갓 · 커튼 자락 */}
      <path d="M296 150h94v36h-94z" fill="#8A5A3A" opacity={0.7} />
      <path d="M296 150h94" stroke="#E6B07A" strokeWidth={1} />
      <path d="M352 96l10 -18h14l10 18z" fill="#FFF0C8" />
      <path d="M369 96v54" stroke="#6A4630" strokeWidth={1.4} />
      <path d="M380 10q-6 60 0 140h10V10z" fill="#B8784E" opacity={0.6} />
      <path d="M302 18L334 18L302 86Z" fill="#FFFFFF" opacity={0.16} />

      {/* 베란다 등(왼쪽 위) */}
      <g className="oap-art-breathe">
        <Glow ids={ids} name="lamp" cx={60} cy={6} rx={200} ry={150} o={0.75} />
      </g>
      <ellipse cx={60} cy={4} rx={16} ry={5} fill="#FFF2D2" />

      {/* 가운데 — 나무 선반 */}
      <path d="M86 200H318V208H86Z" fill="#8A6444" />
      <path d="M86 200H318" stroke="#D8AA78" strokeWidth={1.2} />
      <path d="M92 208v50M312 208v50" stroke="#5E4230" strokeWidth={4} />
      <path d="M86 242H318V248H86Z" fill="#6E4E36" />
      <path d="M318 208L330 214V260L318 254Z" fill="#000000" opacity={0.2} />

      {/* 슬리퍼(선반 아래 바닥) */}
      <g>
        <path d="M120 260q0 -6 8 -6h14q6 0 6 6q0 4 -6 4h-16q-6 0 -6 -4z" fill="#3E5A7A" />
        <path d="M124 254q8 -6 18 0" stroke="#5E7A9A" strokeWidth={3} fill="none" />
        <path d="M152 262q0 -6 8 -6h14q6 0 6 6q0 4 -6 4h-16q-6 0 -6 -4z" fill="#3A5474" />
        <path d="M156 256q8 -6 18 0" stroke="#5A7696" strokeWidth={3} fill="none" />
      </g>

      {/* 난초 셋 */}
      <Orchid x={122} y={200} pot="#EEEAE0" potShade="#C8C2B4" rim="#FFFFFF" s={0.9} leaves={[[-20, -60, -44, -44], [-6, -80, -22, -78], [8, -84, 18, -90], [24, -60, 46, -48], [14, -50, 40, -20]]} />
      <Orchid x={296} y={200} pot="#8A5E44" potShade="#6A4434" rim="#A8785A" s={0.86} leaves={[[-22, -56, -46, -40], [-6, -82, -18, -86], [10, -80, 26, -84], [26, -54, 48, -36]]} />
      {/* 가운데 — 손질하는 화분(조금 크게, 앞으로) */}
      <Orchid x={208} y={202} pot="#6E9C96" potShade="#4E7C76" rim="#94C0B8" leaves={[[-26, -70, -54, -60], [-10, -96, -30, -104], [6, -100, 14, -116], [20, -88, 44, -92], [34, -60, 64, -48]]} />
      {/* 천으로 잡은 잎 — 왼쪽으로 길게 */}
      <Leaf bx={206} by={177} cx={186} cy={128} tx={124} ty={146} w={3} c="#4E7E46" />
      {/* 잎에 맺힌 물방울 */}
      <g fill="#FFFFFF">
        <circle cx={196} cy={106} r={0.9} />
        <circle cx={214} cy={96} r={0.8} />
        <circle cx={236} cy={102} r={1} />
        <circle cx={244} cy={118} r={0.8} />
        <circle cx={190} cy={124} r={0.7} />
        <circle cx={252} cy={136} r={0.9} />
        <circle cx={222} cy={112} r={0.7} />
      </g>

      {/* 물안개 — 분무기 꼭지 앞에서 퍼짐 */}
      <g transform="translate(262 124)">
        <g className="oap-art-le-mist">
          <Glow ids={ids} name="mist" cx={-8} cy={2} rx={16} ry={10} o={0.6} />
          <g fill="#FFFFFF">
            <circle cx={-6} cy={-2} r={0.8} />
            <circle cx={-12} cy={3} r={0.7} />
            <circle cx={-16} cy={-1} r={0.6} />
            <circle cx={-9} cy={6} r={0.6} />
            <circle cx={-19} cy={4} r={0.5} />
          </g>
        </g>
        <g className="oap-art-le-mist oap-art-d2">
          <Glow ids={ids} name="mist" cx={-10} cy={0} rx={12} ry={8} o={0.45} />
        </g>
      </g>

      {/* 앞 — 왼손: 하늘색 천으로 잎을 감싸 쥠(왼쪽 아래에서) */}
      <g>
        {/* 소매(플리스) · 시보리 */}
        <path d="M70 300L130 186Q138 178 150 182L160 196L108 300Z" fill={ids.url('sleeveL')} />
        <path d="M70 300L130 186" stroke="#B0967E" strokeWidth={1.2} />
        <path d="M96 260q10 4 22 2M110 232q8 4 18 2" stroke={LE.fleeceShade} strokeWidth={0.9} fill="none" />
        <path d="M128 186Q140 176 156 186L152 198Q142 190 132 196Z" fill="#6A5648" />
        <path d="M134 184l4 10M141 181l3 11M148 182l2 11" stroke={LE.fleeceShade} strokeWidth={0.7} />
        {/* 손등 */}
        <path d="M136 184Q140 168 152 162L166 158Q172 162 170 170L162 184Q154 192 142 192Z" fill={LE.skin} stroke={LE.skinLine} strokeWidth={0.6} />
        <path d="M146 176q6 -3 12 -4M148 182q5 -2 10 -3" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.7} />
        <path d="M140 178q6 -10 18 -15" stroke={LE.skinLit} strokeWidth={1} fill="none" strokeLinecap="round" />
        <circle cx={156} cy={180} r={0.8} fill={LE.spot} opacity={0.55} />
        {/* 천 — 잎을 감싸 접힘 */}
        <path d="M148 140Q160 130 176 134L182 150Q174 162 158 162Q148 156 148 140Z" fill="#A9C6DE" />
        <path d="M152 144q10 -6 24 -4M154 152q10 -4 22 -2" stroke="#86A8C4" strokeWidth={0.8} fill="none" />
        <path d="M150 142q8 -9 24 -7" stroke="#E2EEF8" strokeWidth={1} fill="none" strokeLinecap="round" />
        {/* 네 손가락 — 천 위로 감아 쥠, 손톱이 보임(검지 → 새끼) */}
        <Finger x={168.4} y={167.6} r={18} len={12.4} w={4.4} bend={-26} lit={0} fill={LE.skinShade} />
        <Finger x={165} y={163.6} r={6} len={15.4} w={4.8} bend={-24} lit={0} fill="#E4B28C" />
        <Finger x={160.4} y={161} r={-4} len={17} w={5} bend={-22} lit={-1} />
        <Finger x={155.4} y={160.6} r={-14} len={16} w={5} bend={-20} lit={-1} />
        <path d="M153.6 161.6q1.6 -0.8 3 0M158.8 162.6q1.4 -0.6 2.8 0.4M163.8 165.4q1.2 -0.4 2.4 0.6" stroke={LE.skinLine} strokeWidth={0.45} fill="none" />
      </g>

      {/* 앞 — 오른손: 분무기 목을 쥐고 방아쇠를 당김(오른쪽에서) */}
      <g transform="translate(300 146) scale(0.76) translate(-300 -150)">
        {/* 분무기 몸통 */}
        <path d="M276 160Q274 156 280 154H300Q306 156 304 160L308 224Q308 232 300 232H282Q274 232 274 224Z" fill={ids.url('bottle')} opacity={0.95} />
        <path d="M280 166q-2 30 0 58" stroke="#FFFFFF" strokeWidth={1.6} fill="none" opacity={0.7} strokeLinecap="round" />
        <path d="M276 196h32" stroke="#9CB8AA" strokeWidth={0.6} opacity={0.6} />
        <path d="M278 210Q290 206 306 210V224Q306 230 300 230H282Q276 230 276 224Z" fill="#8AC4D8" opacity={0.45} />
        {/* 분무 머리 · 꼭지 */}
        <path d="M278 138H302L304 156H276Z" fill="#F4F4F0" />
        <path d="M262 132H302Q306 132 306 136V142H262Z" fill="#FAFAF6" />
        <path d="M254 133h10v6h-10z" fill="#E6E6E0" />
        <circle cx={254} cy={136} r={1} fill="#8A8E96" />
        <path d="M262 132H302" stroke="#FFFFFF" strokeWidth={1} />
        {/* 방아쇠 */}
        <path d="M266 142L276 142L276 162Q270 162 268 156Z" fill="#D8D8D2" />
        {/* 소매(플리스) · 시보리 · 시계 */}
        <path d="M480 236L326 170Q316 166 310 176L306 192Q312 202 324 204L480 290Z" fill={ids.url('sleeveR')} />
        <path d="M480 236L326 170" stroke="#B0967E" strokeWidth={1.2} />
        <path d="M314 166Q306 170 304 182Q304 194 310 198L318 198Q314 186 318 168Z" fill="#6A5648" />
        <path d="M309 172v20M312.4 168v28M315.6 168v28" stroke={LE.fleeceShade} strokeWidth={0.7} />
        <path d="M300 164L306 163L307 184L301 185Z" fill={LE.steelDark} />
        <WatchFace x={303.6} y={174} rad={3.6} rot={86} light="#FFE6B8" />
        {/* 손등(바깥쪽) */}
        <path d="M302 150Q296 144 288 146L282 150Q280 162 282 174Q290 182 300 180Q304 170 302 150Z" fill={LE.skin} stroke={LE.skinLine} strokeWidth={0.6} />
        <path d="M286 156q6 -1 12 1M286 164q6 -1 12 1M287 171q5 0 10 1.4" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.7} />
        <path d="M298 152q-4 10 -10 14" stroke="#C49C9C" strokeWidth={0.7} fill="none" opacity={0.5} />
        <circle cx={294} cy={174} r={0.8} fill={LE.spot} opacity={0.55} />
        <path d="M288 147q8 -2 13 4" stroke={LE.skinLit} strokeWidth={1} fill="none" strokeLinecap="round" />
        {/* 검지 · 가운뎃손가락 — 방아쇠에 걸침(손톱이 보임) */}
        <Finger x={283} y={150} r={-100} len={15} w={4.6} bend={-34} lit={-1} />
        <Finger x={282} y={156} r={-96} len={14} w={4.6} bend={-38} lit={0} />
        {/* 약지 · 새끼 — 병 목을 감쌈 */}
        <path d="M283 162Q276 162 274 164Q272 167 275 168.6L283 168.4Z" fill="#E4B28C" stroke={LE.skinLine} strokeWidth={0.6} />
        <path d="M284 168.2Q278 168.4 276 170Q274.6 172.8 277.4 174L285 173.6Z" fill={LE.skinShade} stroke={LE.skinLine} strokeWidth={0.6} />
        <path d="M276 164.4q-0.8 1.6 0 3M278 170.2q-0.8 1.6 0 2.6" stroke={LE.skinLine} strokeWidth={0.5} fill="none" />
        {/* 엄지 — 머리 뒤쪽 위로 넘어감 */}
        <Finger x={299} y={149} r={-58} len={12} w={4.8} lit={-1} creases={1} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
