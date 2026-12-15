/**
 * b3-s01 08:10 — 처음 걷는 골목길. 겨울 아침의 낮은 금빛(해는 골목 끝 오른쪽 위, 역광).
 * 구도: 뒤 = 살짝 오른쪽으로 굽어 올라가는 골목 끝과 낮은 해, 지붕들, 전깃줄,
 * 가운데 = 왼쪽 담장(해를 마주해 금빛)과 담장 너머 집의 부엌 창(흰 김), 담장 위 화분,
 * 오른쪽 그늘진 담장 위 고양이, 집 사이 틈으로 길을 가로지르는 볕 띠, 길 가운데 목도리 한 사람의 뒷모습,
 * 앞 = 사람에게서 이쪽으로 길게 눕는 그림자, 담 밑 잔설, 오른쪽 전봇대.
 * 움직임: 부엌 창의 김, 입김.
 */
import { useArtIds } from './palette';
import { T3 } from './palette.b3';
import { Glow, GlowDef, Steam, VGrad, Vignette, VignetteDef } from './parts';
import { Breath, HansolBack } from './parts.b3';

const T = T3.s1;

export function B3S1Art() {
  const ids = useArtIds('b3s1');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.55, '#E9D9CC'], [1, T.skyBot]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={1} mid={0.45} />
        <GlowDef ids={ids} name="warm" color={T.gold} core={0.6} mid={0.22} />
        <VGrad ids={ids} name="litWall" x2="1" y2="0" stops={[[0, '#C98E5C'], [0.6, T.lit], [1, T.litFar]]} />
        <VGrad ids={ids} name="shadeWall" x2="1" y2="0" stops={[[0, '#7C7494'], [1, '#5E5A78']]} />
        <VGrad ids={ids} name="road" stops={[[0, '#C9B9AE'], [0.35, T.road], [1, '#7E7A92']]} />
        <VignetteDef ids={ids} color="#3A2A3A" o={0.5} />
      </defs>

      {/* 뒤 — 하늘 · 낮은 해 */}
      <rect width={400} height={300} fill="#7A7690" />
      <rect width={400} height={170} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={226} cy={84} rx={130} ry={86} />
      <circle cx={226} cy={82} r={9.5} fill="#FFF8E4" />

      {/* 먼 지붕들(골목 끝, 역광이라 푸른 보라) */}
      <path d="M150 140V112l18 -10l18 10v-6h14v-8l20 -10l20 10v14h10V96l14 -8l16 8v44Z" fill="#A8949F" />
      <path d="M176 140v-18h20v-6h22v8h16v16Z" fill="#8A7A98" />

      {/* 오른쪽 집들(그늘) — 집 사이 틈으로 해가 샌다 */}
      <path d="M244 150V108h14V94l26 -14l26 14V150Z" fill="#6F6688" />
      <path d="M300 150V70l34 -18l34 18V58h12v14l20 10V160Z" fill="#5F587A" />
      <path d="M262 104h10v10h-10zM318 86h12v12h-12zM350 94h12v12h-12z" fill="#4C4666" />
      <path d="M244 108h14V94" stroke="#F3C88E" strokeWidth={1.4} fill="none" opacity={0.7} />
      <path d="M300 70l34 -18" stroke="#FFD9A0" strokeWidth={1.6} opacity={0.8} />

      {/* 왼쪽 집(담장 너머) — 부엌 창에서 김 */}
      <path d="M0 150V58l64 -26l70 26V150Z" fill="#B88A6C" />
      <path d="M0 58l64 -26l70 26" stroke="#7A4E40" strokeWidth={6} fill="none" strokeLinejoin="round" />
      <path d="M64 32l70 26V150h-10V64Z" fill="#E2AE7A" opacity={0.75} />
      <path d="M20 70h22v22h-22z" fill="#5E4A52" />
      <path d="M31 70v22M20 81h22" stroke="#8C6A5E" strokeWidth={1.4} />
      {/* 부엌 창 — 안의 불빛 + 열린 틈 */}
      <path d="M84 82h32v26h-32z" fill="#4A3840" />
      <rect x={86} y={84} width={28} height={22} fill="#FFDCA4" />
      <path d="M86 84h12v22h-12z" fill="#FFF0CC" />
      <path d="M100 84v22" stroke="#7A5A50" strokeWidth={1.6} />
      <path d="M86 98h28" stroke="#C99A6A" strokeWidth={1} opacity={0.7} />
      <path d="M82 108h36v3h-36z" fill="#8A6A58" />
      <ellipse cx={104} cy={74} rx={14} ry={7} fill="#FFFFFF" opacity={0.35} />
      <ellipse cx={96} cy={66} rx={9} ry={5} fill="#FFFFFF" opacity={0.25} />
      <Steam x={94} y={82} s={1.6} c="#FFFFFF" o={0.75} />
      <Steam x={106} y={78} s={1.1} c="#FFF6E6" o={0.5} />

      {/* 오른쪽 담장(그늘) */}
      <path d="M420 300V150L238 124V146L420 330Z" fill={ids.url('shadeWall')} />
      <path d="M420 150L238 124v-4L420 144Z" fill="#8E86A6" />
      <path d="M238 120L420 144" stroke="#F3C88E" strokeWidth={1.2} opacity={0.75} />
      <path d="M300 136v40M352 144v60" stroke="#544E6C" strokeWidth={1} opacity={0.7} />
      {/* 담장 위 고양이(역광 테두리) */}
      <g transform="translate(286 128)">
        <path d="M-2 0c-2 -8 0 -14 6 -16l1 -6l3 4h4l3 -4l1 6c4 2 6 8 4 16z" fill="#2E2A3E" />
        <path d="M-2 0q-8 2 -10 -4q-1 -4 2 -4" stroke="#2E2A3E" strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <path d="M18 -18l1 -4M19 -16c3 4 3 10 1 16" stroke="#FFD9A0" strokeWidth={1.2} fill="none" strokeLinecap="round" />
      </g>

      {/* 길 — 오른쪽으로 굽으며 올라가는 골목 */}
      <path d="M40 300Q130 210 214 140L240 140Q266 200 372 300Z" fill={ids.url('road')} />
      {/* 오른쪽 담 그늘이 길에 */}
      <path d="M238 140Q262 200 372 300H300Q246 220 226 152Z" fill={T.roadShade} opacity={0.55} />
      {/* 집 사이 틈으로 들어온 볕 띠(길을 가로질러) */}
      <path d="M232 158L248 150L130 236L96 244Z" fill={T.gold} opacity={0.32} />
      <path d="M242 186L262 176L196 300H140Z" fill={T.gold} opacity={0.22} />
      <path d="M226 146L240 144L214 152Z" fill="#FFE6B8" opacity={0.6} />

      {/* 왼쪽 담장(해를 마주해 금빛) */}
      <path d="M-20 300V132L214 120V140Q130 212 40 300Z" fill={ids.url('litWall')} />
      <path d="M-20 132L214 120v-5L-20 126Z" fill="#8A5A44" />
      <path d="M-20 126L214 115" stroke="#FFE2B0" strokeWidth={1.4} />
      <path d="M40 132v80M98 129v50M148 126v28M186 124v14" stroke="#B57E52" strokeWidth={1} opacity={0.6} />
      <path d="M-20 168L200 136M-20 206L170 150" stroke="#B57E52" strokeWidth={1} opacity={0.4} />
      {/* 노란 가스관 + 계량기 */}
      <path d="M-20 146L206 129" stroke="#E2B43A" strokeWidth={2.6} />
      <path d="M-20 145L206 128" stroke="#FFE08A" strokeWidth={0.8} />
      <path d="M150 133v30" stroke="#E2B43A" strokeWidth={2.4} />
      <rect x={143} y={162} width={14} height={11} rx={1.5} fill="#E9E2D6" />
      <circle cx={150} cy={167.5} r={3} fill="#9AA0A8" />
      {/* 담장 위 화분 */}
      <g>
        <path d="M60 128l-2 -10h16l-2 10z" fill="#A65A3C" />
        <path d="M62 118c-2 -8 2 -14 6 -16M68 118c1 -6 6 -10 10 -10M66 118c-4 -4 -10 -4 -12 -2" stroke="#5E6A44" strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d="M112 126l-2 -8h12l-2 8z" fill="#8C6A9A" />
        <path d="M116 118v-6M114 112h4" stroke="#6E5A3A" strokeWidth={1.6} />
        <path d="M58 118h16" stroke="#FFD9A0" strokeWidth={1} opacity={0.8} />
      </g>
      {/* 담 밑 잔설 */}
      <path d="M44 296q12 -12 22 -20q6 2 4 8q-12 8 -18 14zM100 246q8 -8 16 -13q4 2 2 6q-8 5 -12 9zM150 206q5 -5 10 -8q3 1 1 4z" fill="#F6F2F2" opacity={0.7} />
      <path d="M352 300q-14 -14 -26 -24q8 0 14 4q8 8 16 18zM296 248q-6 -6 -12 -10q6 0 10 3z" fill="#C9C7DA" opacity={0.9} />

      {/* 사람 + 이쪽으로 길게 눕는 그림자 */}
      <path d="M214 226Q221 223 228 226L206 300H156Z" fill="#4A4460" opacity={0.5} />
      <Glow ids={ids} name="warm" cx={222} cy={186} rx={40} ry={46} o={0.6} />
      <HansolBack x={221} y={228} h={58} rim="#FFDCA0" rimSide={1} stride={0.6} tail={-1} />
      <Breath x={229} y={174} s={0.55} c="#FFFFFF" o={0.85} />

      {/* 전깃줄 · 오른쪽 앞 전봇대 */}
      <path d="M0 30Q180 64 376 26M0 44Q200 86 376 40" stroke="#3E3650" strokeWidth={1} fill="none" />
      <path d="M376 0V300" stroke="#3A3248" strokeWidth={8} />
      <path d="M362 30h28M364 42h24" stroke="#3A3248" strokeWidth={3} />
      <path d="M372 0V300" stroke="#E9B884" strokeWidth={1.2} opacity={0.55} />

      <Vignette ids={ids} />
    </>
  );
}
