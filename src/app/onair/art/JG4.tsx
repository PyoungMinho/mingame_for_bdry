/**
 * b4-s12 13:10 — 점심 산책 은행나무 길. 한낮 가을 볕(오른쪽 위에서 높게), 짧은 그림자는 왼쪽 아래로.
 * 구도: 뒤 = 맑은 하늘과 길 끝의 회사 건물(유리 빌딩), 소실점으로 모이는 양쪽 은행나무 줄,
 * 가운데 = 노란 잎이 깔린 보도, 오른쪽 벤치(잎이 얹힘), 나뭇잎 사이로 떨어진 볕 무늬,
 * 앞 = 길 가운데를 걸어가는 정과장의 3/4 뒷모습(베이지 트렌치코트 — 뒷판 덧댐·허리띠·트임, 단정한 짧은 머리),
 * 오른손엔 주운 은행잎을 들어 보고, 왼손엔 작은 수첩.
 * 움직임: 떨어지는 은행잎.
 */
import { rng, r1, useArtIds } from './palette';
import { J, JG } from './palette.jung';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, Leaf, type SkinTone } from './parts.jung';

const T = J.s4;
const SKIN: SkinTone = { c: '#F2C8A2', shade: '#CF9E7A', nail: '#FCE6D2', line: '#B08060' };

/** 은행나무 한 그루. x = 줄기 아래, y = 땅, s = 크기 */
function Gingko({ x, y, s, seed }: { x: number; y: number; s: number; seed: number }) {
  const rnd = rng(seed);
  const dots: [number, number, number][] = Array.from({ length: 14 }, () => [r1((rnd() - 0.5) * 64), r1(-84 - rnd() * 56), r1(2 + rnd() * 3)]);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4 0L-3 -70Q-12 -86 -20 -92M-3 -70L3 -100M2 -72Q12 -84 22 -90" stroke="#5A4634" strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M-4 0L-3 -70L3 -72L4 0Z" fill="#5A4634" />
      <path d="M2 -70L4 0" stroke="#8A6E54" strokeWidth={1.6} />
      <circle cx={-24} cy={-104} r={26} fill={T.gingkoShade} />
      <circle cx={22} cy={-102} r={26} fill={T.gingko} />
      <circle cx={0} cy={-128} r={30} fill={T.gingko} />
      <circle cx={-14} cy={-84} r={18} fill={T.gingkoShade} />
      <circle cx={16} cy={-82} r={16} fill={T.gingko} />
      <circle cx={10} cy={-136} r={16} fill={T.gingkoLit} />
      <circle cx={28} cy={-112} r={12} fill={T.gingkoLit} />
      <g fill={T.gingkoLit}>
        {dots.slice(0, 8).map(([dx, dy, r], i) => (
          <circle key={i} cx={dx + 8} cy={dy} r={r} />
        ))}
      </g>
      <g fill="#B87E14" opacity={0.6}>
        {dots.slice(8).map(([dx, dy, r], i) => (
          <circle key={i} cx={dx * 0.8 - 6} cy={dy + 12} r={r} />
        ))}
      </g>
    </g>
  );
}

export function JG4Art() {
  const ids = useArtIds('jg4');
  // 바닥 잎(결정론)
  const rnd = rng(1310);
  const ground: { x: number; y: number; s: number; r: number; c: number }[] = [];
  for (let i = 0; i < 70; i++) {
    const y = 176 + Math.pow(rnd(), 0.8) * 124;
    const t = (y - 160) / 140;
    ground.push({ x: r1(200 + (rnd() - 0.5) * (80 + t * 420)), y: r1(y), s: r1(0.35 + t * 0.7), r: Math.round(rnd() * 360), c: Math.floor(rnd() * 3) });
  }
  const leafC = [T.gingko, T.gingkoLit, '#E0A824'];
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="ground" stops={[[0, '#E8C460'], [0.5, '#E2B444'], [1, '#C9962E']]} />
        <VGrad ids={ids} name="bldg" x2="1" y2="0" stops={[[0, '#C8D8E6'], [0.6, '#A9BED2'], [1, '#90A6BC']]} />
        <VGrad ids={ids} name="coat" x2="1" y2="0" stops={[[0, JG.trenchShade], [0.45, JG.trench], [0.85, JG.trenchLit], [1, '#F2DDB4']]} />
        <GlowDef ids={ids} name="sun" color="#FFF4D0" core={0.9} mid={0.35} />
        <VignetteDef ids={ids} color="#6A4A1A" o={0.4} />
      </defs>

      {/* 뒤 — 하늘 · 해 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={330} cy={10} rx={150} ry={90} />
      <g fill="#FFFFFF" opacity={0.85}>
        <path d="M150 40q3 -10 16 -8q8 -10 22 -3q12 -1 13 11z" />
      </g>

      {/* 길 끝 — 회사 건물(유리) */}
      <path d="M176 164V70L206 62L226 70V164Z" fill={ids.url('bldg')} />
      <path d="M206 62L226 70V164H206Z" fill="#8EA4BA" opacity={0.6} />
      <g stroke="#E8F0F6" strokeWidth={0.7} opacity={0.8}>
        <path d="M176 82l30 -6M176 94l30 -6M176 106l30 -6M176 118l30 -6M176 130l30 -6M176 142l30 -6M176 154l30 -6" />
        <path d="M186 68v96M196 66v98" opacity={0.6} />
      </g>
      <path d="M178 72L194 68L180 110Z" fill="#FFFFFF" opacity={0.3} />
      <path d="M140 164V128h20v-10h16v46ZM226 164V122h18v12h22v30Z" fill="#B9C8D6" />

      {/* 보도(노란 잎 카펫) — 소실점 (200,164) */}
      <path d="M0 164H400V300H0Z" fill={ids.url('ground')} />
      <path d="M0 164H400V172H0Z" fill="#D8B860" opacity={0.6} />
      {/* 연석 · 차도 쪽 가장자리(양옆으로 벌어짐) */}
      <path d="M186 164L60 300H40L182 164Z" fill="#B8A890" opacity={0.35} />
      <path d="M214 164L340 300H360L218 164Z" fill="#B8A890" opacity={0.35} />
      {/* 나뭇잎 그늘 · 볕 무늬 */}
      <g fill="#A8781E" opacity={0.28}>
        <ellipse cx={90} cy={214} rx={70} ry={12} />
        <ellipse cx={320} cy={206} rx={60} ry={10} />
        <ellipse cx={150} cy={184} rx={30} ry={5} />
        <ellipse cx={262} cy={182} rx={28} ry={4.6} />
        <ellipse cx={40} cy={262} rx={60} ry={14} />
      </g>
      <g fill="#FFF0B0" opacity={0.35}>
        <ellipse cx={226} cy={226} rx={40} ry={6} />
        <ellipse cx={130} cy={248} rx={30} ry={5} />
        <ellipse cx={300} cy={262} rx={36} ry={6} />
      </g>
      {/* 바닥 잎 */}
      {ground.map((g, i) => (
        <Leaf key={i} x={g.x} y={g.y} s={g.s} r={g.r} c={leafC[g.c]} vein="#B8861C" />
      ))}

      {/* 양쪽 은행나무 줄(먼 것부터) */}
      <Gingko x={162} y={168} s={0.34} seed={1} />
      <Gingko x={240} y={168} s={0.34} seed={2} />
      <Gingko x={134} y={176} s={0.55} seed={3} />
      <Gingko x={270} y={176} s={0.55} seed={4} />
      <Gingko x={88} y={194} s={0.92} seed={5} />
      <Gingko x={318} y={194} s={0.92} seed={6} />
      {/* 맨 앞 나무(왼쪽·오른쪽 가장자리, 줄기만 크게) */}
      <path d="M14 300V120Q8 90 0 80" stroke="#4A3828" strokeWidth={12} fill="none" />
      <path d="M19 300V124" stroke="#8A6E54" strokeWidth={2} />
      <path d="M392 300V110" stroke="#4A3828" strokeWidth={12} />
      <g>
        <circle cx={10} cy={30} r={50} fill={T.gingko} />
        <circle cx={44} cy={-6} r={40} fill={T.gingkoLit} />
        <circle cx={-10} cy={80} r={34} fill={T.gingkoShade} />
        <circle cx={398} cy={36} r={52} fill={T.gingko} />
        <circle cx={360} cy={-4} r={40} fill={T.gingkoShade} />
        <circle cx={404} cy={90} r={30} fill={T.gingkoShade} />
        <circle cx={376} cy={30} r={14} fill={T.gingkoLit} />
      </g>

      {/* 오른쪽 벤치(잎이 얹힘) */}
      <g>
        <path d="M272 222L322 222L318 226L268 226Z" fill="#8A6A2A" opacity={0.35} />
        <path d="M276 196h44l-2 4h-44z" fill="#8E6A48" />
        <path d="M274 204h46v4h-46z" fill="#7A5A3E" />
        <path d="M276 196h44" stroke="#C9A078" strokeWidth={1} />
        <path d="M278 208v14M316 208v14M282 200v4M312 200v4" stroke="#3A3434" strokeWidth={2.2} />
        <Leaf x={290} y={205} s={0.5} r={70} c={T.gingkoLit} vein="#B8861C" />
        <Leaf x={304} y={205} s={0.45} r={-40} c={T.gingko} vein="#B8861C" />
      </g>

      {/* 앞 — 걸어가는 정과장(3/4 뒷모습) */}
      <g transform="translate(206 252)">
        {/* 그림자 — 왼쪽 아래로 짧게 */}
        <path d="M-22 0Q-40 4 -52 10Q-30 14 -6 6Q6 2 18 0Z" fill="#8A5E14" opacity={0.35} />
        {/* 다리(뒷발 들림) · 신발 */}
        <path d="M-13 -50h11l-2 46h-8z" fill={JG.pants} />
        <path d="M2 -50h11l3 40h-9z" fill="#2A2A32" />
        <path d="M-15 -4q0 -3 3 -3h8q4 0 4 4v3h-15z" fill={JG.shoe} />
        <path d="M6 -12q0 -3 3 -3h8q3 0 3 3l-1 4h-13z" fill={JG.shoe} />
        <path d="M-10 -50l-1 46" stroke="#4E4E5A" strokeWidth={1} />
        {/* 왼팔(늘어뜨림) + 수첩 */}
        <path d="M-22 -122Q-30 -116 -31 -100L-33 -76L-25 -74L-22 -98Z" fill={JG.trenchShade} />
        <path d="M-33 -78l9 1l-1 6l-9 -1z" fill={JG.trenchDeep} />
        <path d="M-32 -72q0 6 4 8q4 0 5 -6z" fill={SKIN.shade} />
        <g transform="translate(-36 -70) rotate(8)">
          <rect x={-4} y={0} width={13} height={17} rx={1.4} fill="#6A3E2E" />
          <path d="M-4 0h13v2h-13z" fill="#8A5440" />
          <path d="M7 1v15" stroke="#3A2218" strokeWidth={1.2} />
          <path d="M-3.6 3v12" stroke="#B07A5E" strokeWidth={0.8} />
          {/* 수첩 사이에 끼운 잎 끝 */}
          <path d="M2 17l2 4l2 -4z" fill={T.gingkoLit} />
        </g>
        <Finger x={-28} y={-68} a={150} l1={3} l2={2.4} bend={30} w={2.4} t={SKIN} shadeSide={-1} />
        {/* 코트 몸통 */}
        <path d="M-22 -128Q-26 -124 -26 -112L-28 -48Q-28 -44 -24 -44H26Q30 -44 30 -48L28 -112Q28 -124 22 -128Q0 -134 -22 -128Z" fill={ids.url('coat')} />
        {/* 뒷판 덧댐(스톰 플랩) */}
        <path d="M-24 -126Q0 -132 26 -126L27 -106Q0 -100 -25 -106Z" fill={JG.trench} />
        <path d="M-25 -106Q0 -100 27 -106" stroke={JG.trenchShade} strokeWidth={1.4} fill="none" />
        <path d="M-24 -110Q0 -104 27 -110" stroke={JG.trenchLit} strokeWidth={0.8} fill="none" opacity={0.7} />
        {/* 허리띠 + 고리 + 늘어진 끝 */}
        <path d="M-27 -86Q0 -82 29 -86L29 -79Q0 -75 -27 -79Z" fill={JG.trenchShade} />
        <path d="M-27 -86Q0 -82 29 -86" stroke={JG.trenchLit} strokeWidth={0.8} fill="none" />
        <path d="M-16 -87v9M18 -87v9" stroke={JG.trenchDeep} strokeWidth={1.2} />
        <path d="M27 -82l4 14l-4 1l-3 -14z" fill={JG.trenchShade} />
        {/* 뒤트임 · 솔기 */}
        <path d="M2 -78V-44" stroke={JG.trenchDeep} strokeWidth={1.2} />
        <path d="M2 -60l5 -2V-44" stroke={JG.trenchShade} strokeWidth={1} fill="none" />
        <path d="M-12 -104q-2 30 -4 60" stroke={JG.trenchShade} strokeWidth={0.8} fill="none" opacity={0.5} />
        {/* 해 쪽(오른쪽) 밝은 가장자리 */}
        <path d="M28 -112L30 -48" stroke="#FFF2D0" strokeWidth={1.6} />
        {/* 오른팔 — 팔꿈치를 굽혀 잎을 눈높이로 */}
        <path d="M20 -126Q32 -122 34 -108L36 -96Q38 -90 32 -90Q26 -92 24 -100Z" fill={JG.trench} />
        <path d="M32 -92Q40 -100 40 -116L34 -120Q32 -106 26 -98Z" fill={JG.trenchLit} />
        <path d="M33 -122Q35 -110 36 -96" stroke="#FFF2D0" strokeWidth={1.4} fill="none" />
        <path d="M34 -120l7 4l-1 6l-7 -3z" fill={JG.trenchShade} />
        {/* 오른손 + 은행잎(엄지와 검지로 잎자루를 쥠) */}
        <path d="M36 -118q1 -6 5 -6q4 1 4 6l-2 4q-4 1 -7 -1z" fill={SKIN.c} />
        <Finger x={41} y={-122} a={10} l1={3.2} l2={2.6} bend={-20} w={2.3} t={SKIN} />
        <Finger x={38} y={-121} a={-10} l1={3} l2={2.4} bend={-10} w={2.4} t={SKIN} shadeSide={-1} />
        {/* 잎자루(굵게) + 잎 — 테두리를 넣어 뒤 나무와 갈라지게 */}
        <path d="M40.6 -125.6L43 -133" stroke="#9C7A2A" strokeWidth={1.2} strokeLinecap="round" />
        <g transform="translate(43 -132) rotate(16) scale(1.7)">
          <path d="M0 0L-6 -5Q-5 -8 -1 -8.4L0 -6.4L1 -8.4Q5 -8 6 -5Z" fill="#FFF3B8" stroke="#A8781E" strokeWidth={0.5} strokeLinejoin="round" />
          <path d="M0 0L-3 -7M0 0L3 -7M0 0l-5 -5M0 0l5 -5" stroke="#D9A21E" strokeWidth={0.3} />
        </g>
        {/* 깃(세운 칼라) · 목 · 머리(단정한 짧은 머리) */}
        <path d="M-12 -130Q0 -136 12 -130L14 -124Q0 -128 -12 -124Z" fill={JG.trenchShade} />
        <path d="M-12 -130Q0 -136 12 -130" stroke={JG.trenchLit} strokeWidth={1} fill="none" />
        <path d="M-5 -140h11v8h-11z" fill={SKIN.shade} />
        <path d="M-11 -150Q-12 -164 1 -165Q14 -164 13 -150Q13 -142 9 -138Q1 -136 -7 -138Q-11 -142 -11 -150Z" fill={JG.hair} />
        <path d="M-7 -138q1 -3 0 -6M9 -138q-1 -3 0 -6M1 -136.6v-4" stroke="#1E1A22" strokeWidth={0.9} fill="none" />
        {/* 오른쪽(해 쪽) 귀 끝 · 머리 윤기 */}
        <path d="M13 -151q3 0 3 3q0 3 -3 3" fill={SKIN.c} />
        <path d="M2 -163q8 1 10 9" stroke="#8A7E86" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <path d="M-6 -158q4 -4 10 -4" stroke={JG.hairLit} strokeWidth={1} fill="none" strokeLinecap="round" />
      </g>

      {/* 떨어지는 은행잎 */}
      {[
        [120, 40, 1.1, 'oap-art-jg-fall'],
        [262, 60, 1, 'oap-art-jg-fall oap-art-d2'],
        [176, 20, 0.9, 'oap-art-jg-fall oap-art-jg-slow'],
        [300, 104, 1.2, 'oap-art-jg-fall oap-art-d3'],
        [96, 120, 1, 'oap-art-jg-fall oap-art-jg-slow oap-art-d2'],
        [344, 140, 0.8, 'oap-art-jg-fall oap-art-d3 oap-art-jg-slow'],
        [150, 150, 1, 'oap-art-jg-fall'],
      ].map(([x, y, s, cls], i) => (
        <Leaf key={i} x={x as number} y={y as number} s={s as number} r={i * 50} c={i % 2 ? T.gingkoLit : T.gingko} vein="#B8861C" className={cls as string} />
      ))}

      <Vignette ids={ids} />
    </>
  );
}
