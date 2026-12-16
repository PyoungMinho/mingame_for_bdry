/**
 * b3-s15 21:00 — 편의점 알바 야간 정산. 계산대 안쪽에서 내려다본 눈. 빛: 천장 형광등의 흰빛(위에서 곧게), 그림자는 짧게 아래로.
 * 구도: 뒤 = 유리문 · 유리벽 너머 밤거리(남색), 가로등 아래 하얗게 뜬 벚나무 한 그루, 건너편 건물 창 몇 개,
 *  유리에 비친 형광등 줄과 간판 빛(위 가장자리).
 *  가운데 = 계산대 위 — 가운데에 줄 세워 센 동전과 동전 더미, 왼쪽 계산기(-1,000), 오른쪽 영수증 기계에서 길게 뽑혀
 *  말리며 늘어진 정산 영수증.
 *  앞 = 열린 금전함(뒤 칸 지폐 넷 — 천 원 칸만 거의 비었음, 앞 칸 동전 여섯), 동전을 한 닢씩 밀어 세는 오른손 검지와
 *  천 원짜리 몇 장을 쥔 왼손(손가락 · 마디 · 손톱), 하늘색 후드 소매와 그 위 초록 유니폼 조끼 자락(아래 양 모서리).
 * 움직임: 유리에 비친 간판 빛 숨쉬기.
 */
import { P, rng, r1, useArtIds } from './palette';
import { DE } from './palette.daeun';
import { Glow, GlowDef, Label, Lines, VGrad, Vignette, VignetteDef } from './parts';
import { BlossomClump } from './parts.daeun';

const T = {
  skyTop: '#0C1230',
  skyBot: '#1E2A52',
  street: '#1A2036',
  lamp: '#FFD9A0',
  counter: '#E2E4E2',
  counterLit: '#F4F6F4',
  counterEdge: '#9AA0A4',
  drawer: '#3A3E46',
  drawerIn: '#2A2D34',
  vest: '#2E6A52',
  vestShade: '#1E4A3A',
  b50k: '#E2BE62',
  b10k: '#8DB08A',
  b5k: '#D98E66',
  b1k: '#8CA6CE',
  silver: '#C9CED4',
  silverDark: '#8E949C',
  gold: '#C99A5A',
  sign: '#7FE0B8',
} as const;

/** 동전(위에서 비스듬히). gold = 10원 */
function Coin({ x, y, r = 5, gold }: { x: number; y: number; r?: number; gold?: boolean }) {
  return (
    <g>
      <ellipse cx={x} cy={y + r * 0.22} rx={r} ry={r * 0.62} fill={gold ? '#8A6438' : T.silverDark} />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.62} fill={gold ? T.gold : T.silver} />
      <ellipse cx={x} cy={y} rx={r * 0.68} ry={r * 0.4} fill="none" stroke={gold ? '#A87A42' : '#A9AFB6'} strokeWidth={0.6} />
      <path d={`M${x - r * 0.6} ${y - r * 0.24}Q${x} ${y - r * 0.6} ${x + r * 0.5} ${y - r * 0.3}`} stroke="#FFFFFF" strokeWidth={0.7} fill="none" opacity={0.8} />
    </g>
  );
}

/** 지폐 다발(금전함 칸 안, 위에서). n = 장 수(0이면 빈 칸) */
function BillStack({ x, y, w, h, c, n }: { x: number; y: number; w: number; h: number; c: string; n: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <g key={i} transform={`translate(${x + (i % 3) * 0.6} ${y - i * 1.7})`}>
          <rect width={w} height={h} rx={0.8} fill={c} />
          <rect width={w} height={h} rx={0.8} fill="#000" opacity={i === n - 1 ? 0 : 0.14} />
          {i < n - 1 && <path d={`M0.6 ${h - 0.4}h${w - 1.2}`} stroke="#FFFFFF" strokeWidth={0.6} opacity={0.55} />}
          {i === n - 1 && (
            <g>
              <ellipse cx={w * 0.7} cy={h * 0.5} rx={w * 0.14} ry={h * 0.28} fill="#FFFFFF" opacity={0.35} />
              <path d={`M${w * 0.1} ${h * 0.3}h${w * 0.36}M${w * 0.1} ${h * 0.55}h${w * 0.24}`} stroke="#000" strokeWidth={0.7} opacity={0.18} />
            </g>
          )}
        </g>
      ))}
    </g>
  );
}

export function DE7Art() {
  const ids = useArtIds('de7');
  const rnd = rng(2100);
  let wins = '';
  for (let i = 0; i < 10; i++) {
    const x = 70 + rnd() * 300;
    const y = 18 + rnd() * 34;
    if (rnd() < 0.7) wins += `M${r1(x)} ${r1(y)}h6v5h-6z`;
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="counter" stops={[[0, T.counterLit], [1, T.counter]]} />
        <VGrad ids={ids} name="sleeveL" x2="1" y2="0" stops={[[0, DE.hoodieShade], [0.5, DE.hoodie], [1, DE.hoodieLit]]} />
        <VGrad ids={ids} name="sleeveR" x2="1" y2="0" stops={[[0, DE.hoodieLit], [0.5, DE.hoodie], [1, DE.hoodieShade]]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.9} mid={0.35} />
        <GlowDef ids={ids} name="sign" color={T.sign} core={0.6} mid={0.2} />
        <GlowDef ids={ids} name="tube" color="#FFFFFF" core={0.5} mid={0.18} />
        <VignetteDef ids={ids} color="#1A1E26" o={0.45} />
      </defs>

      {/* 뒤 — 유리벽 너머 밤거리 */}
      <rect width={400} height={124} fill={ids.url('sky')} />
      <path d="M40 60V12H120V60ZM250 60V6H360V60Z" fill="#141A36" />
      <path d={wins} fill="#FFC673" opacity={0.75} />
      <path d="M0 60H400V124H0Z" fill={T.street} />
      <path d="M0 60H400" stroke="#2E3858" strokeWidth={1} />
      {/* 가로등 + 그 아래 벚나무 */}
      <path d="M300 104V20" stroke="#0A0E1E" strokeWidth={2.4} />
      <path d="M300 20q-8 0 -12 4" stroke="#0A0E1E" strokeWidth={2} fill="none" />
      <circle cx={288} cy={26} r={2.6} fill="#FFF2D4" />
      <Glow ids={ids} name="lamp" cx={286} cy={46} rx={70} ry={52} o={0.9} />
      <g>
        <path d="M232 106V74Q226 66 218 62M232 80Q238 70 248 66" stroke="#2A1E26" strokeWidth={3} fill="none" strokeLinecap="round" />
        <BlossomClump
          seed={2101}
          light={1}
          base="#E9D6DE"
          lit="#FFF4F0"
          deep="#9A8AA8"
          blobs={[[214, 56, 14], [234, 46, 16], [254, 54, 14], [226, 66, 10], [246, 66, 11], [200, 64, 9]]}
        />
      </g>
      <path d="M0 104H400" stroke="#3A4466" strokeWidth={0.8} opacity={0.6} />
      {/* 유리 — 비친 형광등 줄 · 간판 빛 · 문틀 */}
      <g opacity={0.5}>
        <path d="M60 8h70M200 4h80" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
      </g>
      <path d="M90 0L130 0L70 124H30Z" fill="#FFFFFF" opacity={0.05} />
      <path d="M0 0H400V12H0Z" fill={T.sign} opacity={0.12} className="oap-art-breathe" />
      <Glow ids={ids} name="sign" cx={200} cy={0} rx={220} ry={30} className="oap-art-breathe" />
      <g stroke="#7A8290" strokeWidth={3}>
        <path d="M0 124V0M142 124V0M262 124V0M400 124V0" />
      </g>
      {/* 문 손잡이(가운데 유리문) */}
      <path d="M150 50v30M254 50v30" stroke="#C9CED4" strokeWidth={2.4} strokeLinecap="round" />

      {/* 계산대 상판 */}
      <path d="M0 118H400V300H0Z" fill={ids.url('counter')} />
      <path d="M0 118H400V124H0Z" fill={T.counterEdge} />
      <path d="M0 124H400" stroke="#FFFFFF" strokeWidth={1} />
      {/* 형광등이 상판에 비침 */}
      <Glow ids={ids} name="tube" cx={200} cy={150} rx={180} ry={26} o={0.8} />

      {/* 왼쪽 — 계산기 (-1,000) */}
      <g transform="translate(78 132) rotate(-6)">
        <path d="M2 4h40v50h-40z" fill="#000" opacity={0.12} transform="translate(2 3)" />
        <rect x={0} y={0} width={40} height={50} rx={3} fill="#3A3E48" />
        <rect x={4} y={4} width={32} height={11} rx={1.4} fill="#C9D6C2" />
        <Label x={33.6} y={12.8} size={7.4} c="#1E2A22" anchor="end" mono weight={700}>
          -1,000
        </Label>
        <g fill="#5A606C">
          {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}-${c}`} x={5 + c * 8} y={19 + r * 7.4} width={6} height={5.4} rx={1} fill={c === 3 ? '#E07A3A' : '#5A606C'} />))}
        </g>
      </g>

      {/* 오른쪽 — 영수증 기계와 길게 뽑혀 말린 정산 영수증 */}
      <g transform="translate(34 0)">
        <path d="M286 126h44v22h-44z" fill="#2E323A" />
        <path d="M290 126h36v4h-36z" fill="#4A505A" />
        <path d="M294 146L322 146L326 196Q330 222 316 238Q306 248 312 258L284 262Q276 244 290 232Q300 220 296 196Z" fill={P.paper} />
        <path d="M294 146L322 146L323 160L295 160Z" fill="#000" opacity={0.06} />
        <Lines x={299} y={166} w={20} rows={8} gap={6} c="#8A8A86" th={1} />
        <path d="M299 214h20" stroke="#4A4A46" strokeWidth={1.6} />
        <path d="M284 262L312 258Q318 266 310 272Q300 276 292 270" fill="#E9E2D2" />
        <path d="M296 196Q300 220 290 232" stroke={P.paperShade} strokeWidth={2} fill="none" />
      </g>

      {/* 가운데 — 줄 세워 센 동전 · 동전 더미 */}
      <g>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Coin key={i} x={168 + i * 11} y={146} r={4.6} />
        ))}
        {[0, 1, 2].map((i) => (
          <Coin key={i} x={180 + i * 11} y={160} r={4.6} gold={i === 2} />
        ))}
        {/* 아직 안 센 더미 */}
        <Coin x={300} y={140} r={4.6} />
        <Coin x={308} y={144} r={4.6} />
        <Coin x={298} y={147} r={4.6} gold />
        <Coin x={312} y={137} r={4.6} />
      </g>

      {/* 앞 — 열린 금전함 */}
      <g>
        <path d="M120 184H280L292 262H108Z" fill={T.drawer} />
        <path d="M126 188H274L280 220H120Z" fill={T.drawerIn} />
        {/* 지폐 칸 넷 */}
        {[
          [128, T.b50k, 6],
          [165, T.b10k, 9],
          [202, T.b5k, 4],
          [239, T.b1k, 1],
        ].map(([x, c, n], i) => (
          <g key={i}>
            <BillStack x={(x as number) + 1} y={206} w={32} h={14} c={c as string} n={n as number} />
            {/* 누름 쇠 */}
            <path d={`M${(x as number) + 6} ${202 - (n as number) * 1.1}h22`} stroke="#B9BEC6" strokeWidth={1.6} strokeLinecap="round" />
          </g>
        ))}
        <path d="M163 188l-1 32M200 188v32M237 188l1 32" stroke="#1A1C22" strokeWidth={2} />
        {/* 동전 칸 여섯 */}
        <path d="M118 224H282L290 258H110Z" fill={T.drawerIn} />
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const x = 119 + i * 27.2;
          return (
            <g key={i}>
              <path d={`M${x + 1.6} 227H${x + 25.6}L${x + 26.6 + (i - 2.5) * 0.6} 255H${x + 0.6 + (i - 2.5) * 0.6}Z`} fill="#22252B" />
              {i < 4 && (
                <g>
                  <Coin x={x + 9} y={242} r={4.8} gold={i === 3} />
                  <Coin x={x + 17} y={246} r={4.8} gold={i === 3} />
                  {i < 2 && <Coin x={x + 13} y={238} r={4.8} />}
                </g>
              )}
            </g>
          );
        })}
        <path d="M120 184H280" stroke="#6A707A" strokeWidth={1.2} />
      </g>

      {/* 소매 · 유니폼 조끼 자락 — 팔은 금전함 바깥으로 */}
      <path d="M22 300L82 206Q90 196 104 200L116 212L72 300Z" fill={ids.url('sleeveL')} />
      <path d="M40 276q14 -6 26 -2M58 246q12 -6 24 -2" stroke={DE.hoodieShade} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M378 300L316 200Q308 190 294 194L282 206L328 300Z" fill={ids.url('sleeveR')} />
      <path d="M360 276q-14 -6 -26 -2M342 246q-12 -6 -24 -2" stroke={DE.hoodieShade} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M0 300V236L50 258L64 300Z" fill={T.vest} />
      <path d="M0 236L50 258" stroke="#4E8A70" strokeWidth={1.4} />
      <path d="M400 300V236L350 258L336 300Z" fill={T.vestShade} />
      <path d="M400 236L350 258" stroke="#3E7A60" strokeWidth={1.4} />
      <rect x={358} y={268} width={22} height={9} rx={1.4} fill="#F4F2EC" transform="rotate(-24 369 272)" />

      {/* 왼손 — 천 원짜리 몇 장을 쥠(엄지가 위, 손가락은 지폐 밑) */}
      <g transform="translate(100 186) rotate(-20) scale(1.5)">
        {/* 지폐 넉 장(부채꼴) */}
        {[-14, -6, 2].map((rr, i) => (
          <g key={i} transform={`rotate(${rr}) translate(4 -18)`}>
            <rect x={0} y={0} width={34} height={15} rx={0.8} fill={T.b1k} stroke="#6E86B0" strokeWidth={0.5} />
            <ellipse cx={24} cy={7.5} rx={4.6} ry={4} fill="#FFFFFF" opacity={0.3} />
          </g>
        ))}
        {/* 지폐 밑의 손가락 끝 셋 */}
        <g stroke="#B4805F" strokeWidth={0.7}>
          <path d="M14 -3Q20 -4 22 -0.6Q22 3 17 3.4L12 3Z" fill={P.skinShade} />
          <path d="M18 3Q24 2.4 25.6 6Q25.4 9.4 20.6 9.6L16 9Z" fill={P.skinShade} />
        </g>
        {/* 손등 · 엄지(지폐 위를 누름) */}
        <g stroke="#B4805F" strokeWidth={0.7} strokeLinejoin="round">
          <path d="M-14 -2Q-4 -10 10 -6Q16 0 14 10Q10 18 -2 18Q-14 16 -16 8Z" fill={P.skin} />
          <path d="M5 -6Q10 -11.6 15.6 -13.6Q19.6 -14.8 20.4 -11.6Q20.6 -8.4 16.4 -6.6Q11 -4 7.6 0Z" fill="#EEC09C" />
        </g>
        <ellipse cx={17.6} cy={-11.2} rx={2.2} ry={1.8} transform="rotate(-18 17.6 -11.2)" fill="#FCEBDD" stroke="#D6A586" strokeWidth={0.45} />
        <path d="M11 -8.4q1.6 1.6 1.4 3.4" stroke={P.skinShade} strokeWidth={0.7} fill="none" />
        <g fill="#F8DCC6">
          <ellipse cx={8} cy={-1} rx={2.4} ry={1.5} />
          <ellipse cx={10} cy={4.6} rx={2.2} ry={1.4} />
        </g>
        <path d="M-10 -4Q0 -10 10 -6" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.6} />
        <path d="M-4 0l-2 12M3 0l-1 12" stroke={P.skinShade} strokeWidth={0.6} opacity={0.4} />
      </g>

      {/* 오른손 — 검지로 동전 한 닢을 줄 쪽으로 밀어 셈(나머지 손가락은 말아 쥠) */}
      <g transform="translate(298 178) rotate(-14) scale(1.5)">
        {/* 검지 */}
        <g strokeLinecap="round" fill="none">
          <path d="M-8 -6L-15 -22" stroke="#B4805F" strokeWidth={6.6} />
          <path d="M-8 -6L-15 -22" stroke={P.skin} strokeWidth={5.4} />
        </g>
        <g stroke="#B4805F" strokeWidth={0.7} strokeLinejoin="round">
          {/* 말아 쥔 중지 · 약지 · 새끼(마디만) */}
          <path d="M-4 -8Q-4 -14 0 -14.6Q4 -14.6 4.6 -9Z" fill="#ECBE9A" />
          <path d="M3.6 -7Q4.4 -12.6 8.4 -12.6Q12 -12 11.6 -6Z" fill="#E8B894" />
          <path d="M10 -4Q11.6 -9 15 -8.4Q18 -7.4 16.6 -2Z" fill="#E4B48E" />
          {/* 엄지(검지 옆으로 붙임) */}
          <path d="M-10 4Q-16 0 -18 -6Q-18.6 -9 -16 -9Q-13 -8 -11 -3Q-9 1 -6 2Z" fill="#E9BC98" />
          {/* 손등 */}
          <path d="M-11 -6Q0 -12 15 -4Q18 6 12 14Q4 20 -6 16Q-13 10 -11 -6Z" fill={P.skin} />
        </g>
        <g fill="#FCEBDD" stroke="#D6A586" strokeWidth={0.45}>
          <ellipse cx={-14.4} cy={-20.4} rx={1.9} ry={2.4} transform="rotate(-24 -14.4 -20.4)" />
          <ellipse cx={-16.6} cy={-7.4} rx={1.3} ry={1.7} transform="rotate(-30 -16.6 -7.4)" />
        </g>
        <path d="M-12.4 -14.6q2.4 0.2 4.4 -1.4M-10.4 -10.4q2 0 3.6 -1.2" stroke={P.skinShade} strokeWidth={0.7} fill="none" />
        <g fill="#F8DCC6">
          <ellipse cx={-6} cy={-7} rx={2.6} ry={1.6} />
          <ellipse cx={1} cy={-9} rx={2.4} ry={1.5} />
          <ellipse cx={7.6} cy={-7.4} rx={2.2} ry={1.4} />
          <ellipse cx={13} cy={-4} rx={1.8} ry={1.2} />
        </g>
        <path d="M-8 -7Q2 -12 14 -5" stroke="#FFFFFF" strokeWidth={1.2} fill="none" opacity={0.6} />
        <path d="M-4 -3l-1 12M2 -4l0 13M8 -2l1 11" stroke={P.skinShade} strokeWidth={0.6} opacity={0.4} />
      </g>
      {/* 검지 끝에 밀리는 동전 */}
      <Coin x={267.5} y={147.5} r={4.6} />

      {/* 소매 끝 고무단(손목을 덮음) */}
      <path d="M80 208Q90 196 106 201L114 212Q100 206 88 220Z" fill={DE.hoodieShade} />
      <path d="M82 206Q91 197 105 201" stroke={DE.hoodieLit} strokeWidth={1.2} fill="none" />
      <path d="M318 202Q308 190 292 195L284 206Q298 200 310 214Z" fill={DE.hoodieShade} />
      <path d="M316 200Q307 191 293 195" stroke={DE.hoodieLit} strokeWidth={1.2} fill="none" />

      <Vignette ids={ids} />
    </>
  );
}
