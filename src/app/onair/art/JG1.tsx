/**
 * b4-s09 06:40 — 아이 깨우기 전 5분. 새벽 아이 방, 푸른 새벽빛(왼쪽 위 커튼 틈) + 바닥 무드등의 따뜻한 빛(왼쪽 아래).
 * 구도: 뒤 = 남색 벽의 야광 별 스티커, 커튼 친 창(가운데 틈으로 푸른 새벽), 왼쪽 구석 의자에 걸린 노란 책가방,
 * 가운데 = 침대 — 베개 위 아이의 뒤통수(벽 쪽으로 돌아누움), 이불 위에 얹은 작은 손과 곰 인형, 틈에서 내려온 푸른 빛 띠,
 * 앞 = 침대 끝에 걸터앉은 정과장의 등(회색 카디건, 짧게 묶은 머리)과 앞쪽 협탁으로 뻗은 팔 — 손가락이 탁상 알람시계(06:40) 단추를 누름,
 * 바닥의 버섯 무드등. 그림자는 오른쪽으로.
 * 움직임: 이불이 숨 쉬듯 아주 조금, 무드등 숨쉬기.
 */
import { useArtIds } from './palette';
import { J, JG, KID } from './palette.jung';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, type SkinTone } from './parts.jung';

const T = J.s1;
/** 새벽 푸른빛 속 피부 */
const SKIN: SkinTone = { c: '#D9B4A4', shade: '#9C8094', nail: '#F4DCD2', line: '#7E6278' };
const KIDSKIN: SkinTone = { c: '#DDBCB2', shade: '#A88A98', nail: '#F6E2DA', line: '#8A6E80' };

export function JG1Art() {
  const ids = useArtIds('jg1');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wallTop], [1, T.wallBot]]} />
        <VGrad ids={ids} name="floor" stops={[[0, '#262840'], [1, '#1A1A2C']]} />
        <VGrad ids={ids} name="gap" stops={[[0, T.dawnPale], [0.6, T.dawn], [1, '#6E86C0']]} />
        <VGrad ids={ids} name="shaft" x2="0.6" y2="1" stops={[[0, T.dawn, 0.42], [1, T.dawn, 0.02]]} />
        <VGrad ids={ids} name="blanket" stops={[[0, T.blanket], [1, T.blanketShade]]} />
        <VGrad ids={ids} name="cardi" x2="1" y2="0.2" stops={[[0, '#7C8296'], [0.4, '#5C6074'], [1, '#3E4052']]} />
        <VGrad ids={ids} name="stand" x2="1" y2="0" stops={[[0, '#7A5644'], [0.5, '#4A3530'], [1, '#2E2228']]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.85} mid={0.32} />
        <GlowDef ids={ids} name="dawn" color={T.dawn} core={0.7} mid={0.25} />
        <VignetteDef ids={ids} color="#0A0C1C" o={0.72} />
      </defs>

      {/* 뒤 — 벽 · 바닥 */}
      <rect width={400} height={206} fill={ids.url('wall')} />
      <path d="M0 204H400V300H0Z" fill={ids.url('floor')} />
      <path d="M0 202H400V207H0Z" fill="#1C1E32" />
      <path d="M0 226H400M0 252H400M0 282H400" stroke="#2E3048" strokeWidth={1} opacity={0.6} />

      {/* 야광 별 스티커(벽) */}
      <g fill="#C9E0B8" opacity={0.55}>
        {[[222, 44, 1], [252, 30, 0.8], [276, 58, 1.1], [304, 36, 0.7], [240, 72, 0.7], [330, 64, 0.9]].map(([x, y, s], i) => (
          <path key={i} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -5L1.4 -1.6L5 -1.4L2.2 1L3 4.6L0 2.6L-3 4.6L-2.2 1L-5 -1.4L-1.4 -1.6Z" />
        ))}
      </g>
      <path d="M270 92a10 10 0 1 0 8 -16a8 8 0 1 1 -8 16z" fill="#C9E0B8" opacity={0.4} />

      {/* 창 — 커튼을 쳤고 가운데 틈으로 새벽 */}
      <path d="M54 22H158V146H54Z" fill="#1A2038" />
      <path d="M98 26h12v116h-12z" fill={ids.url('gap')} />
      <path d="M98 118h12v24h-12z" fill="#3E4C7A" />
      <path d="M100 124h3v-6h3v6h4v18h-10z" fill="#2C365C" />
      <Glow ids={ids} name="dawn" cx={104} cy={80} rx={60} ry={70} o={0.6} />
      <path d="M46 20H166" stroke="#14182C" strokeWidth={2.6} strokeLinecap="round" />
      {/* 왼쪽 커튼 */}
      <path d="M50 22H100Q97 70 101 120Q102 140 104 150H48Q52 120 49 80Q47 50 50 22Z" fill="#3E4670" />
      <path d="M62 24q-3 60 1 124M76 24q3 60 -1 124M88 24q-3 60 2 124" stroke="#2E3458" strokeWidth={1.4} fill="none" />
      <path d="M100 22Q97 70 101 120Q102 140 104 150" stroke={T.dawnPale} strokeWidth={1.4} fill="none" opacity={0.8} />
      {/* 오른쪽 커튼 */}
      <path d="M108 22H162Q160 60 163 100Q165 130 162 150H106Q109 130 108 90Q107 50 108 22Z" fill="#363E66" />
      <path d="M122 24q3 60 -1 124M138 24q-3 60 1 124M150 24q3 60 -1 124" stroke="#283052" strokeWidth={1.4} fill="none" />
      <path d="M108 22Q107 50 108 90Q109 130 106 150" stroke={T.dawnPale} strokeWidth={1.2} fill="none" opacity={0.7} />

      {/* 왼쪽 구석 — 의자에 건 노란 책가방 */}
      <g>
        <path d="M74 200V128M118 200V128" stroke="#2A2C44" strokeWidth={4} />
        <path d="M70 126h52v6h-52z" fill="#33354E" />
        <path d="M70 168h52v5h-52z" fill="#2A2C44" />
        <path d="M80 140q0 -8 8 -8h18q8 0 8 8v30q0 5 -5 5h-24q-5 0 -5 -5z" fill="#B8932E" />
        <path d="M82 154h30v14q0 4 -4 4h-22q-4 0 -4 -4z" fill="#8E7020" />
        <path d="M86 132q11 -12 22 0" stroke="#7A601C" strokeWidth={3} fill="none" />
        <path d="M82 142q0 -6 6 -7" stroke="#E6C66A" strokeWidth={1.4} fill="none" />
        <path d="M95 158h4" stroke="#E6C66A" strokeWidth={1.4} strokeLinecap="round" />
      </g>

      {/* 가운데 — 침대 머리판 · 매트리스 */}
      <path d="M126 110q0 -6 6 -6h4q6 0 6 6v100h-16z" fill="#3A3048" />
      <path d="M127 110q0 -5 5 -5" stroke="#8C9CCC" strokeWidth={1.2} fill="none" />
      <path d="M134 166H400V184H128Z" fill="#B8B0CC" />
      <path d="M128 184H400V226H128Z" fill="#4A4466" />
      {/* 베개 */}
      <path d="M140 170q-4 -18 8 -22q30 -6 58 0q10 4 6 22q-36 6 -72 0z" fill="#D4DAEC" />
      <path d="M184 150q22 -2 28 4q2 10 -2 16q-14 2 -26 2z" fill="#A9B2CE" />
      <path d="M144 154q24 -6 52 -4" stroke="#F0F4FF" strokeWidth={1.4} fill="none" opacity={0.8} />

      {/* 아이 — 뒤통수(벽 쪽으로 돌아누움) */}
      <g>
        <ellipse cx={172} cy={152} rx={15} ry={14} fill={KID.hair} />
        <path d="M160 146q6 -10 18 -8M164 154q4 -8 14 -9" stroke={KID.hairLit} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <path d="M168 139q2 -5 6 -4q-2 2 -2 5" stroke={KID.hair} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <path d="M159 144q2 -6 8 -8" stroke="#A9C0F0" strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.85} />
        {/* 귀 */}
        <path d="M185 151q3 -1 3 3q0 3 -3 3" fill="#C9A0A0" />
      </g>

      {/* 이불 — 숨 쉬듯(아래 끝이 축) */}
      <g transform="translate(0 226)">
        <g className="oap-art-jg-breath">
          <path d="M180 -60Q186 -84 214 -86Q250 -88 286 -74Q330 -66 400 -70V0H160V-40Q164 -56 180 -60Z" fill={ids.url('blanket')} />
          <path d="M180 -60Q186 -84 214 -86Q250 -88 286 -74Q330 -66 400 -70" stroke="#E4DCF2" strokeWidth={1.4} fill="none" opacity={0.8} />
          <path d="M214 -86Q232 -70 232 -42M286 -74q-6 30 2 74M340 -68q4 30 -2 68" stroke="#9A8CB6" strokeWidth={1.2} fill="none" opacity={0.7} />
          <path d="M160 -42H400" stroke="#9A8CB6" strokeWidth={1} opacity={0.4} />
          {/* 이불 무늬(작은 별) */}
          <g fill="#F4ECFF" opacity={0.45}>
            <circle cx={250} cy={-56} r={1.6} />
            <circle cx={300} cy={-48} r={1.4} />
            <circle cx={226} cy={-30} r={1.4} />
            <circle cx={270} cy={-20} r={1.6} />
            <circle cx={356} cy={-40} r={1.4} />
          </g>
          {/* 곰 인형 — 이불 위, 아이 손이 얹힘 */}
          <g transform="translate(204 -80)">
            <circle cx={-7} cy={-11} r={4} fill="#A87A56" />
            <circle cx={9} cy={-11} r={4} fill="#946A4A" />
            <circle cx={-7} cy={-11} r={2} fill="#D9AA7E" />
            <ellipse cx={1} cy={-2} rx={11} ry={10} fill="#B5865E" />
            <ellipse cx={1} cy={3} rx={5} ry={3.6} fill="#E4C29A" />
            <circle cx={1} cy={1.4} r={1.3} fill="#3A2420" />
            <path d="M-9 -6q4 -6 10 -7" stroke="#E6C6A0" strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <ellipse cx={1} cy={14} rx={12} ry={7} fill="#9C7050" />
          </g>
          {/* 아이의 작은 손(곰 위에 얹음) — 잠옷 소매 끝에서 손가락 넷이 곰 배를 감쌈 */}
          <g transform="translate(183 -66)">
            <path d="M-12 6q4 -8 12 -8l2 7q-6 4 -14 3z" fill={KID.pj} />
            <path d="M-12 6q4 -8 12 -8" stroke="#C4E2C8" strokeWidth={0.9} fill="none" />
            <path d="M0 -2q6 -2 10 1l-1 6q-5 2 -9 0z" fill={KIDSKIN.c} />
            <Finger x={8} y={-1.4} a={58} l1={3.2} l2={2.6} bend={40} w={2} t={KIDSKIN} />
            <Finger x={8.6} y={0.8} a={70} l1={3.4} l2={2.8} bend={44} w={2.1} t={KIDSKIN} />
            <Finger x={8.6} y={3} a={84} l1={3.2} l2={2.6} bend={46} w={2} t={KIDSKIN} />
            <Finger x={8} y={5} a={98} l1={2.6} l2={2.2} bend={40} w={1.8} t={KIDSKIN} />
          </g>
        </g>
      </g>

      {/* 커튼 틈에서 내려온 푸른 빛 띠 + 이불·베개 위 빛 자국 */}
      <path d="M98 30L110 30L250 196L152 206Z" fill={ids.url('shaft')} />
      <path d="M160 164L214 160L236 190L176 196Z" fill={T.dawnPale} opacity={0.14} />

      {/* 바닥 무드등의 따뜻한 빛 */}
      <Glow ids={ids} name="lamp" cx={104} cy={240} rx={120} ry={60} className="oap-art-breathe" />
      <g>
        <ellipse cx={104} cy={252} rx={14} ry={3} fill="#140E14" opacity={0.6} />
        <path d="M100 252v-12h8v12z" fill="#F2DCC0" />
        <path d="M88 240q0 -18 16 -18q16 0 16 18z" fill="#FFC27A" />
        <path d="M92 236q2 -10 10 -12" stroke="#FFF0D0" strokeWidth={2} fill="none" strokeLinecap="round" />
        <circle cx={98} cy={232} r={1.6} fill="#FFF0D0" opacity={0.8} />
        <circle cx={110} cy={230} r={1.2} fill="#FFF0D0" opacity={0.8} />
      </g>
      <path d="M128 208H170V226H128Z" fill="#FFB868" opacity={0.08} />

      {/* 앞 — 협탁 + 탁상 알람시계(06:40) */}
      <path d="M262 240L320 244L318 248L262 246Z" fill="#0A0A16" opacity={0.5} />
      <g>
        <path d="M164 234H268V240H164Z" fill="#8A6650" />
        <path d="M164 234H268" stroke="#FFC890" strokeWidth={1} opacity={0.6} />
        <path d="M168 240H264V300H168Z" fill={ids.url('stand')} />
        <path d="M176 252h80v22h-80z" fill="#3A2A2C" opacity={0.6} />
        <path d="M206 262h20" stroke="#C9A078" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M168 240v60" stroke="#FFB868" strokeWidth={1.4} opacity={0.5} />
      </g>
      {/* 알람시계 — 종 두 개, 다리 */}
      <g transform="translate(216 212)">
        <path d="M-12 18l-4 6M12 18l4 6" stroke="#2A2232" strokeWidth={2.6} strokeLinecap="round" />
        <path d="M-15 -14a8 8 0 0 1 10 -8z" fill="#C2C8D8" />
        <path d="M15 -14a8 8 0 0 0 -10 -8z" fill="#8E96AC" />
        <path d="M-8 -21l-3 -3M8 -21l3 -3" stroke="#6A7088" strokeWidth={1.4} />
        <circle cx={0} cy={0} r={19} fill="#E2665A" />
        <path d="M0 -19a19 19 0 0 1 0 38z" fill="#B94A44" opacity={0.6} />
        <circle cx={0} cy={0} r={14.6} fill="#F6F0E4" />
        <path d="M-14 -3a14.6 14.6 0 0 1 9 -11" stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.8} />
        {/* 눈금 */}
        <g stroke="#3A3440" strokeWidth={1.2} strokeLinecap="round">
          <path d="M0 -12.4v2.4M0 12.4v-2.4M12.4 0h-2.4M-12.4 0h2.4" />
        </g>
        <g stroke="#8A8494" strokeWidth={0.7}>
          <path d="M6.2 -10.7l-0.8 1.4M10.7 -6.2l-1.4 0.8M10.7 6.2l-1.4 -0.8M6.2 10.7l-0.8 -1.4M-6.2 10.7l0.8 -1.4M-10.7 6.2l1.4 -0.8M-10.7 -6.2l1.4 0.8M-6.2 -10.7l0.8 1.4" />
        </g>
        {/* 6시 40분: 시침(6과 7 사이), 분침(8) */}
        <path d="M0 0L2.6 6.8" stroke="#1E1A24" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M0 0L-9.2 5.3" stroke="#1E1A24" strokeWidth={1.5} strokeLinecap="round" />
        <path d="M0 0L-5 -9" stroke="#D9443A" strokeWidth={0.7} strokeLinecap="round" />
        <circle cx={0} cy={0} r={1.4} fill="#1E1A24" />
        {/* 무드등 쪽(왼쪽) 따뜻한 테두리 */}
        <path d="M-17 -8a19 19 0 0 0 4 22" stroke="#FFC48A" strokeWidth={1.6} fill="none" opacity={0.85} />
        {/* 단추 */}
        <path d="M-3 -19h6v-4h-6z" fill="#8E96AC" />
      </g>

      {/* 정과장 — 침대 끝에 걸터앉은 등(회색 카디건), 팔을 협탁으로 */}
      <g transform="translate(-12 0)">
        {/* 침대가 눌린 자국 */}
        <path d="M286 226q40 -8 92 0" stroke="#2E2A44" strokeWidth={3} fill="none" opacity={0.5} />
        {/* 등 · 어깨 — 둥글게 숙임 */}
        <path d="M290 300L292 196Q290 162 306 152Q322 144 340 148Q362 156 366 188L372 300Z" fill={ids.url('cardi')} />
        <path d="M328 150Q330 220 326 300" stroke="#2E3040" strokeWidth={1.2} fill="none" opacity={0.45} />
        <path d="M296 214q20 5 44 3M294 246q26 6 54 3" stroke="#484C5E" strokeWidth={1} fill="none" opacity={0.55} />
        {/* 카디건 목 둘레 골 */}
        <path d="M312 150Q326 156 342 150L340 145Q326 150 314 145Z" fill="#4A4E60" />
        <path d="M314 147l1 4M319 148.6l0.6 4M324 149.4v4M329 149.4v4M334 148.6l-0.6 4M339 147l-1 4" stroke="#363A4A" strokeWidth={0.7} />
        {/* 왼팔 — 어깨에서 시계 쪽으로 */}
        <path d="M308 154Q292 156 282 168L252 166Q243 167 243 174L246 180L282 186Q300 184 312 168Z" fill="#666A80" />
        <path d="M308 154Q292 156 282 168L252 166" stroke="#A9BEE6" strokeWidth={1.4} fill="none" opacity={0.85} />
        <path d="M248 180L282 186Q296 184 306 176" stroke="#3A3C4E" strokeWidth={1.4} fill="none" opacity={0.6} />
        <path d="M286 171q-4 6 -2 13" stroke="#50546A" strokeWidth={1} fill="none" opacity={0.6} />
        {/* 소매 끝단(골) */}
        <path d="M242 165l9 -0.6l1.4 15l-9 0.4z" fill="#545869" />
        <path d="M244.6 165v15M247.4 165v15" stroke="#44485A" strokeWidth={0.6} />
        <path d="M242 165l9 -0.6" stroke="#B4C4E6" strokeWidth={1} opacity={0.8} />
        {/* 목 · 뒷머리(단정한 짧은 머리, 귀를 덮고 목덜미에서 끝남) */}
        <path d="M319 134h14v12q-7 3 -14 0z" fill="#7E6A7C" />
        <path d="M319 140q7 2 14 0" stroke="#5E4E60" strokeWidth={1} fill="none" />
        <path d="M313 122Q311 104 326 102Q341 104 339 122Q339 132 334 138Q326 140 318 138Q313 132 313 122Z" fill={JG.hair} />
        <path d="M318 137q2 -4 1 -8M334 137q-2 -4 -1 -8M326 139v-5" stroke="#1E1A22" strokeWidth={1} fill="none" />
        <path d="M318 110q4 -6 12 -6M316 118q4 -8 12 -9M330 106q6 2 7 8" stroke={JG.hairLit} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <path d="M314 120q-1 -13 9 -17" stroke="#A9BEE6" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        <path d="M292 200q-2 -36 14 -48" stroke="#A9BEE6" strokeWidth={1.4} fill="none" opacity={0.7} />
      </g>

      {/* 손 — 손등이 위, 검지를 펴서 시계 단추를 누르고 나머지는 살짝 말아 쥠 */}
      <g transform="translate(226.4 178.3) rotate(-40)">
        {/* 손등 */}
        <path d="M0 -6Q7 -8 14 -6.4L15 5.6Q7 8 0 6.4Q-2.6 0 0 -6Z" fill={SKIN.c} />
        <path d="M2 5.4Q8 7 14 5" stroke={SKIN.shade} strokeWidth={2.2} fill="none" />
        <path d="M3 -3.4l9 -0.6M3 -0.4h9M3 2.6l9 0.4" stroke={SKIN.line} strokeWidth={0.5} opacity={0.4} />
        <path d="M2 -5.6Q7 -7 13 -5.8" stroke="#F4DCD2" strokeWidth={1} fill="none" opacity={0.8} />
        {/* 새끼 · 약지 · 중지 — 말아 쥠 */}
        <Finger x={0.6} y={-4.6} a={268} l1={4.6} l2={3.8} bend={-80} w={2.8} t={SKIN} shadeSide={-1} />
        <Finger x={0} y={-1.6} a={270} l1={5.2} l2={4.2} bend={-84} w={3} t={SKIN} shadeSide={-1} />
        <Finger x={0} y={1.4} a={272} l1={5.6} l2={4.4} bend={-86} w={3.1} t={SKIN} shadeSide={-1} />
        {/* 검지 — 펴서 단추로 */}
        <Finger x={0.4} y={4.4} a={292} l1={8} l2={6.4} bend={-22} w={3.1} t={SKIN} shadeSide={-1} />
        {/* 엄지 — 앞쪽(보는 쪽) */}
        <Finger x={7} y={6} a={226} l1={5} l2={4.2} bend={-16} w={3.4} t={SKIN} shadeSide={-1} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
