/**
 * b2-s03 12:50 — 점심시간 끝, 교실 창가 자리. 한낮의 볕이 왼쪽 위 창에서 비스듬히.
 * 구도: 뒤 = 활짝 연 교실 창(하늘·나무 꼭대기·저 아래 운동장에서 공 차는 아주 작은 사람들), 바람에 부푼 커튼,
 * 가운데 = 책상 위 창 모양 볕, 우유팩·필통, 팔베개하고 엎드린 뒷머리와 어깨(흰 반팔), 의자에 건 남색 백팩,
 * 앞 = 의자 등받이. 그림자는 오른쪽 아래로.
 * 움직임: 커튼, 빛 속 먼지.
 */
import { P, rng, useArtIds } from './palette';
import { B2, U } from './palette.b2';
import { Glow, GlowDef, Motes, VGrad, Vignette, VignetteDef, Walker } from './parts';

const T = B2.s3;

export function B2S3Art() {
  const ids = useArtIds('b2s3');
  const rand = rng(53);
  const motes: [number, number, number][] = Array.from({ length: 12 }, () => [r(90 + rand() * 150), r(60 + rand() * 120), r(0.5 + rand() * 0.7)]);
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" x2="1" y2="0" stops={[[0, '#F6EFE0'], [0.6, T.wall], [1, T.wallShade]]} />
        <VGrad ids={ids} name="sky" stops={[[0, '#8FC6EC'], [1, T.sky]]} />
        <VGrad ids={ids} name="desk" stops={[[0, T.desk], [1, '#C29462']]} />
        <VGrad ids={ids} name="shaft" x2="1" y2="1" stops={[[0, T.sun, 0.5], [1, T.sun, 0.02]]} />
        <VGrad ids={ids} name="back" x2="1" y2="0" stops={[[0, '#FFFFFF'], [0.55, U.shirt], [1, U.shirtShade]]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={0.85} mid={0.35} />
        <VignetteDef ids={ids} color="#6A5236" o={0.4} />
      </defs>

      {/* 뒤 — 교실 벽 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 0H400V10H0Z" fill="#E2D8C4" />

      {/* 창 밖 — 하늘 · 먼 아파트 · 나무 꼭대기 · 저 아래 운동장 */}
      <rect x={34} y={20} width={262} height={148} fill={ids.url('sky')} />
      <g fill="#FFFFFF" opacity={0.9}>
        <path d="M200 52q2 -12 16 -10q8 -12 24 -4q14 -2 16 12z" />
        <path d="M60 40q2 -8 12 -6q6 -8 16 -2q10 0 10 8z" opacity={0.8} />
      </g>
      <path d="M34 96V78h16v-6h14v24h12V70h18v26h20V84h14v12h30V76h16v20h24V82h18v14h20V74h16v22h40V96Z" fill="#A6BED4" />
      <path d="M64 76v18M94 74v20M176 80v14M220 88v6M272 78v16" stroke="#C6D8E6" strokeWidth={6} strokeDasharray="1.4 2.6" opacity={0.7} />
      {/* 운동장(흙) */}
      <path d="M34 110q20 -8 40 -2q16 -8 36 0q24 -8 46 0q20 -6 40 0q26 -8 50 0q22 -6 50 2V122H34Z" fill="#6FA05E" />
      <path d="M34 168V118q130 -6 262 -2V168Z" fill="#E0B88E" />
      <path d="M34 118q130 -6 262 -2" stroke="#C9A078" strokeWidth={1} fill="none" />
      <path d="M90 150q74 -18 150 -8" stroke="#F8EEDE" strokeWidth={0.9} fill="none" />
      <ellipse cx={166} cy={136} rx={10} ry={3} fill="none" stroke="#F8EEDE" strokeWidth={0.8} />
      {/* 골대 */}
      <path d="M262 128v-8h14v8" stroke="#FFFFFF" strokeWidth={1} fill="none" />
      {/* 공 차는 아주 작은 사람들 + 공 */}
      <Walker x={150} y={132} h={8} c="#F2F4F8" stride={1} />
      <Walker x={176} y={140} h={9} c="#F2F4F8" flip stride={0.6} />
      <Walker x={198} y={128} h={7.4} c="#2E3E6A" stride={1} />
      <Walker x={224} y={134} h={8} c="#F2F4F8" flip />
      <Walker x={128} y={142} h={9} c="#2E3E6A" />
      <Walker x={252} y={126} h={7} c="#F2F4F8" stride={0.8} />
      <circle cx={186} cy={137} r={1.2} fill="#FFFFFF" />
      <g fill="#8A6A4E" opacity={0.35}>
        <ellipse cx={151} cy={132.4} rx={2.4} ry={0.6} />
        <ellipse cx={177} cy={140.4} rx={2.4} ry={0.6} />
        <ellipse cx={225} cy={134.4} rx={2.4} ry={0.6} />
      </g>
      {/* 창 아래 나무 꼭대기(가깝게) */}
      <g>
        <circle cx={60} cy={168} r={26} fill="#5E9A55" />
        <circle cx={92} cy={174} r={20} fill="#4E8A4A" />
        <circle cx={270} cy={170} r={24} fill="#5E9A55" />
        <circle cx={52} cy={156} r={10} fill="#9CCB6A" />
        <circle cx={262} cy={156} r={9} fill="#9CCB6A" />
      </g>
      <Glow ids={ids} name="sun" cx={60} cy={30} rx={110} ry={70} o={0.9} />

      {/* 창틀 — 미닫이 두 짝(오른쪽 짝을 왼쪽으로 밀어 겹침) */}
      <path fillRule="evenodd" d="M26 12H304V176H26Z M34 20V168H296V20Z" fill="#D9DCDF" />
      <path d="M34 20h3v148h-3zM160 20h4v148h-4zM166 20h3v148h-3zM293 20h3v148h-3z" fill="#B8BDC3" />
      <path d="M34 92h126v3h-126z" fill="#B8BDC3" />
      <path d="M37 22L80 22L44 90H37Z" fill="#FFFFFF" opacity={0.25} />
      {/* 창턱 */}
      <path d="M18 176H312V184H18Z" fill="#E6DECE" />
      <path d="M18 176H312" stroke="#FFFFFF" strokeWidth={1.4} />
      <path d="M18 184H312V188H18Z" fill="#B9AE98" />

      {/* 커튼 — 왼쪽, 바람에 안쪽으로 부풂 */}
      <path d="M14 8H316" stroke="#9A9284" strokeWidth={2.4} strokeLinecap="round" />
      <g transform="translate(20 10)">
        <g className="oap-art-curtain">
          <path d="M0 0h52c4 40 30 72 34 110c2 20 -10 40 -26 56c-10 -2 -40 0 -60 -4z" fill="#FFF8E6" opacity={0.82} />
          <path d="M16 2c6 40 20 80 18 160M32 2c8 36 30 76 30 120M44 2c6 30 26 60 32 90" stroke="#E6D8B8" strokeWidth={1.1} fill="none" opacity={0.8} />
        </g>
      </g>
      <path d="M296 10h20v172h-20z" fill="#EFE6D2" opacity={0.9} />
      <path d="M302 12v168M310 12v168" stroke="#D6C9AC" strokeWidth={1} />

      {/* 빛기둥 + 먼지 */}
      <path d="M40 30L160 30L330 210L150 230Z" fill={ids.url('shaft')} opacity={0.22} />
      <Glow ids={ids} name="sun" cx={120} cy={190} rx={130} ry={60} o={0.35} />
      <Motes pts={motes} c="#FFF6D6" />

      {/* 가운데 — 책상 */}
      <path d="M70 198H372L396 270H44Z" fill={ids.url('desk')} />
      <path d="M44 270H396V278H44Z" fill={T.deskDark} />
      <path d="M70 198H372" stroke={T.deskLit} strokeWidth={1.4} />
      {/* 책상 위 창 모양 볕(오른쪽 아래로 기울어짐) */}
      <g className="oap-art-sway">
        <path d="M78 202H128L140 240H74Z" fill={T.sun} opacity={0.5} />
        <path d="M134 202H156L170 240H146Z" fill={T.sun} opacity={0.42} />
      </g>
      {/* 우유팩(빛 속, 그림자 오른쪽 아래) */}
      <path d="M118 222L150 226L148 230L116 226Z" fill={T.deskDark} opacity={0.45} />
      <g>
        <path d="M104 224V200l7 -8h16l7 8v24z" fill="#FFFFFF" />
        <path d="M122 224V200l5 -8h1l6 8v24z" fill="#DDE5EE" />
        <path d="M111 192l2 -5h12l2 5z" fill="#F2F4F6" />
        <path d="M104 208h18v10h-18z" fill="#3E7CCF" />
        <path d="M122 208h12v10h-12z" fill="#2E62AA" />
        <path d="M108 212h10" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.8} />
        <path d="M127 192l2 -12" stroke="#F2F2F0" strokeWidth={1.6} strokeLinecap="round" />
      </g>
      {/* 필통(오른쪽, 그늘 쪽) */}
      <path d="M282 220L344 222L342 226L282 224Z" fill={T.deskDark} opacity={0.4} />
      <path d="M280 218q0 -10 8 -10h46q8 0 8 10v2q0 4 -4 4h-54q-4 0 -4 -4z" fill="#7A9A8C" />
      <path d="M284 210h50" stroke="#A9C4B6" strokeWidth={1.4} />
      <path d="M326 208l4 -6" stroke="#E2E6E8" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M300 198L346 206" stroke="#F2C14E" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M346 206l4 0.6" stroke="#2E2A33" strokeWidth={2} strokeLinecap="round" />

      {/* 의자에 건 남색 백팩(오른쪽) */}
      <path d="M318 248q0 -8 8 -8h34q8 0 8 8v44h-50z" fill={U.bag} />
      <path d="M322 264h42v20h-42z" fill={U.bagDeep} />
      <path d="M326 240q16 -14 32 0" stroke={U.bagDeep} strokeWidth={4} fill="none" />
      <path d="M320 250q0 -6 6 -6" stroke={U.bagLit} strokeWidth={1.6} fill="none" />

      {/* 엎드린 하늘이 — 팔베개(흰 반팔 + 팔), 뒷머리, 어깨·등 */}
      {/* 팔 그림자(오른쪽 아래) */}
      <path d="M124 222q90 10 204 0l6 8q-104 14 -206 0z" fill={T.deskDark} opacity={0.35} />
      {/* 포갠 아래팔(머리 밑) */}
      <path d="M112 206q4 -10 18 -10h172q14 0 18 10q-2 10 -16 10h-176q-14 0 -16 -10z" fill={P.skin} />
      <path d="M124 214h176" stroke={P.skinShade} strokeWidth={2.4} opacity={0.7} />
      <path d="M122 199q40 -3 70 -1" stroke="#FFE6C8" strokeWidth={2} fill="none" />
      {/* 위팔 — 어깨에서 팔꿈치로 */}
      <path d="M160 240L114 216q-6 -6 0 -12l10 -2L170 226Z" fill={P.skin} />
      <path d="M116 206l40 22" stroke="#FFE6C8" strokeWidth={1.6} opacity={0.8} />
      <path d="M272 240L318 216q6 -6 0 -12l-10 -2L262 226Z" fill={P.skinShade} />
      {/* 반팔 소매 */}
      <path d="M144 246q-6 -16 6 -30l24 8q-4 14 -10 26z" fill={U.shirt} />
      <path d="M288 246q6 -16 -6 -30l-24 8q4 14 10 26z" fill={U.shirtShade} />
      {/* 등 · 어깨(흰 셔츠, 둥글게 숙임) */}
      <path d="M146 300V258Q146 232 170 222Q194 212 216 212Q240 212 262 222Q286 232 286 258V300Z" fill={ids.url('back')} />
      <path d="M216 222v78" stroke={U.shirtShade} strokeWidth={1.2} opacity={0.7} />
      <path d="M152 248q4 -18 22 -26" stroke="#FFFFFF" strokeWidth={2.4} fill="none" />
      <path d="M258 222q22 10 26 30" stroke={U.shirtDeep} strokeWidth={2} fill="none" opacity={0.5} />
      <path d="M200 214q16 6 32 0" stroke={U.shirtShade} strokeWidth={2} fill="none" />
      {/* 뒷머리(팔 위에 얹은 머리, 정수리가 창 쪽으로 기울어짐) */}
      <path d="M204 214q12 4 24 0v-4h-24z" fill={P.skinShade} />
      <g transform="rotate(-12 214 196)">
        <path d="M185 200q-4 -20 12 -28q18 -8 34 -2q16 8 14 26q-2 10 -8 16l-3 -3l-2 5l-4 -3l-3 4l-4 -2l-4 3l-4 -3l-4 2l-4 -2q-14 -2 -20 -15z" fill={U.hair} />
        <path d="M192 190q10 -12 28 -12M196 196q8 -10 22 -10M222 180q10 2 16 10" stroke="#57505F" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <path d="M194 184q6 -6 14 -7" stroke="#A89FB2" strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.8} />
        <path d="M236 206q6 -6 6 -14" stroke="#1A1620" strokeWidth={1.4} fill="none" />
        <path d="M200 212q14 4 28 0" stroke="#1A1620" strokeWidth={1.4} fill="none" />
      </g>

      {/* 앞 — 의자 등받이(나무) */}
      <path d="M156 266h120q6 0 6 6v10q0 6 -6 6h-120q-6 0 -6 -6v-10q0 -6 6 -6z" fill="#B98A58" />
      <path d="M156 268h120" stroke="#E2B984" strokeWidth={1.4} />
      <path d="M162 288v12M270 288v12" stroke="#7A7E88" strokeWidth={4} />
      <Vignette ids={ids} />
    </>
  );
}

function r(n: number) {
  return Math.round(n * 10) / 10;
}
