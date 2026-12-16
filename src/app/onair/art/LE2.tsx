/**
 * b4-s18 08:10 — 희망퇴직 공고 메일. 아침 사무실 창가 자리, 창 너머 아침의 푸른 흰빛(앞쪽 위에서).
 * 구도: 뒤 = 책상 앞 큰 창(아침 하늘, 먼 빌딩, 왼쪽 위에서 들어온 목련 가지의 봉오리),
 * 가운데 = 모니터(메일함 목록은 줄로만, 맨 위 한 줄만 굵고 작은 '공고' 라벨, 그 위에 작게 줄어든 창 하나와 화살표),
 * 키보드, 왼쪽에 가족사진 액자(뒷모습 세 사람), 식은 찻잔(티백 꼬리표),
 * 앞 = 오른쪽 아래에서 마우스를 쥔 손(감색 양복 소매 + 흰 셔츠 소맷부리 + 낡은 손목시계).
 * 빛: 창(앞쪽 위)에서 오는 아침빛 — 물건들의 윗면이 밝고 그림자는 앞(아래)으로. 모니터 빛이 손가락 끝에.
 * 움직임: 화면 빛 떨림, 검색창 커서.
 */
import { useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, Label, Lines, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, WatchFace } from './parts.lee';

const T = TL.e2;

/** 사진 속 뒷모습 한 사람. x = 가운데, y = 아래, h = 키 */
function PhotoBack({ x, y, h, coat, hair, long }: { x: number; y: number; h: number; coat: string; hair: string; long?: boolean }) {
  const s = h / 20;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-4.6 0V-11q0 -3 3 -3.6h3.2q3 0.6 3 3.6V0z" fill={coat} />
      <circle cx={0} cy={-17} r={3} fill={hair} />
      {long && <path d="M-3 -17q0 5 1 7h4q1 -2 1 -7z" fill={hair} />}
    </g>
  );
}

export function LE2Art() {
  const ids = useArtIds('le2');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="desk" stops={[[0, '#E6E0D2'], [1, T.desk]]} />
        <VGrad ids={ids} name="screen" stops={[[0, '#F6FAFF'], [1, '#E2ECF8']]} />
        <GlowDef ids={ids} name="sun" color={T.sun} core={0.9} mid={0.4} />
        <GlowDef ids={ids} name="screenGlow" color="#DCEBFF" core={0.55} mid={0.2} />
        <VGrad ids={ids} name="suit" x2="1" y2="0" stops={[[0, LE.suitLit], [0.5, LE.suit], [1, LE.suitShade]]} />
        <VGrad ids={ids} name="handBack" stops={[[0, LE.skinLit], [0.45, LE.skin], [1, LE.skinShade]]} />
        <VignetteDef ids={ids} color="#4A5466" o={0.45} />
      </defs>

      {/* 뒤 — 벽 · 창 */}
      <rect width={400} height={300} fill={T.wall} />
      <path d="M0 0H400V8H0Z" fill="#D2D8DA" />
      <rect x={20} y={14} width={360} height={150} fill={ids.url('sky')} />
      <Glow ids={ids} name="sun" cx={110} cy={40} rx={160} ry={90} o={0.9} />
      {/* 먼 빌딩 */}
      <path d="M20 164V124h22v-14h18v20h26V96h20v34h16v-16h24v50Z" fill="#BCCADA" />
      <path d="M240 164V110h20V92h24v28h20v-10h22v24h18v-18h20v20h16V164Z" fill="#B2C2D4" />
      <path d="M66 102v26M74 102v26M250 116v40M290 98v58M330 118v40" stroke="#D4DEEA" strokeWidth={4} strokeDasharray="2 3" opacity={0.8} />
      <path d="M20 164V140h360V164Z" fill="#A9B8C8" opacity={0.6} />
      {/* 목련 가지(창밖, 왼쪽 위) — 봉오리가 부풀었다 */}
      <g>
        <path d="M14 30Q60 36 92 58Q110 70 128 72M60 40Q70 24 88 18M96 60Q100 46 112 40" stroke="#5A5A62" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        {[
          [128, 72, 80],
          [88, 18, 60],
          [112, 40, 40],
          [74, 46, 120],
          [104, 64, 150],
        ].map(([x, y, a], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
            <path d="M0 0q-3.6 -2.4 -3.4 -7.6q0.4 -4.6 3.4 -7.2q3 2.6 3.4 7.2q0.2 5.2 -3.4 7.6z" fill="#FBF6F0" />
            <path d="M0 0q-3.8 -2 -3.6 -6.6q2 1.2 3.6 1q1.6 0.2 3.6 -1q0.2 4.6 -3.6 6.6z" fill="#8C8A80" />
            <path d="M-1.4 -12q0.8 -2 1.4 -2.6" stroke="#FFFFFF" strokeWidth={0.8} fill="none" />
          </g>
        ))}
      </g>
      {/* 창틀 · 블라인드 걷어 올린 자리 */}
      <path fillRule="evenodd" d="M14 8H386V170H14Z M20 14V164H380V14Z" fill="#C9D0D4" />
      <path d="M197 14h6v150h-6z" fill="#C9D0D4" />
      <path d="M20 14h360v10h-360z" fill="#E8ECEE" />
      <path d="M20 24h360" stroke="#B4BCC2" strokeWidth={1} />
      <path d="M24 30L70 30L30 120H24Z" fill="#FFFFFF" opacity={0.25} />
      {/* 창턱 */}
      <path d="M8 170H392V178H8Z" fill="#DADFE2" />
      <path d="M8 170H392" stroke="#FFFFFF" strokeWidth={1.2} />

      {/* 책상 */}
      <path d="M0 184H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 184H400" stroke="#F6F2E8" strokeWidth={1.4} />
      <path d="M0 178H400V184H0Z" fill={T.deskDark} opacity={0.5} />

      {/* 창으로 든 아침볕 — 책상 위 비스듬한 창 모양(왼쪽 앞에서 오른쪽 앞으로) */}
      <g className="oap-art-sway">
        <path d="M20 186H190L232 300H40Z" fill="#FFF6DE" opacity={0.35} />
        <path d="M206 186H372L400 236V300H262Z" fill="#FFF6DE" opacity={0.28} />
      </g>
      {/* 액자 · 찻잔의 그림자(앞 오른쪽으로) */}
      <path d="M118 204L150 226L132 228L84 204Z" fill="#9C927E" opacity={0.25} />
      <path d="M152 214L180 232L160 234L130 216Z" fill="#9C927E" opacity={0.22} />

      {/* 모니터(뒤 창빛을 등지고) */}
      <Glow ids={ids} name="screenGlow" cx={200} cy={170} rx={130} ry={50} o={0.7} className="oap-art-flicker" />
      <path d="M190 156h20l4 30h-28z" fill="#3A3E46" />
      <ellipse cx={200} cy={190} rx={30} ry={5} fill="#2E3238" />
      <path d="M172 189q28 -4 56 0" stroke="#6A707A" strokeWidth={1} fill="none" />
      <rect x={118} y={48} width={164} height={112} rx={4} fill="#22262E" />
      <path d="M121 51h158" stroke="#4A505A" strokeWidth={1} />
      <g className="oap-art-flicker">
        <rect x={124} y={54} width={152} height={98} fill={ids.url('screen')} />
        {/* 메일 앱 — 상단 막대 · 검색창 · 왼쪽 폴더 */}
        <path d="M124 54h152v9h-152z" fill="#DCE6F2" />
        <rect x={168} y={56.4} width={52} height={4.6} rx={2.3} fill="#FFFFFF" stroke="#C6D2E2" strokeWidth={0.5} />
        <path className="oap-art-blink" d="M171.4 57.4v2.8" stroke="#2E5AD0" strokeWidth={0.7} strokeLinecap="round" />
        <path d="M124 63h28v89h-28z" fill="#EEF3FA" />
        <Lines x={129} y={70} w={16} rows={6} gap={7} th={1.6} c="#A8B6CA" o={0.9} />
        <rect x={127} y={66.6} width={22} height={6} rx={1.4} fill="#D2E0F4" />
        {/* 목록 — 맨 위 한 줄만 굵게, '공고' 라벨 */}
        <path d="M152 64h124v12h-124z" fill="#FFFFFF" />
        <circle cx={157} cy={70} r={1.4} fill="#2E5AD0" />
        <rect x={161} y={66.4} width={13} height={7} rx={1.2} fill="#E8533A" />
        <Label x={167.5} y={71.9} size={5} c="#FFFFFF" weight={800}>
          공고
        </Label>
        <path d="M177 70h56" stroke="#1E2634" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M262 70h9" stroke="#4A5468" strokeWidth={1.2} strokeLinecap="round" />
        <path d="M152 76h124" stroke="#D6DEEA" strokeWidth={0.6} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <path d={`M158 ${83 + i * 11}h${30 + ((i * 17) % 22)}M194 ${83 + i * 11}h${46 - ((i * 11) % 16)}`} stroke="#AEB8C8" strokeWidth={1.3} strokeLinecap="round" />
            <path d={`M262 ${83 + i * 11}h9`} stroke="#C2CAD6" strokeWidth={1.1} strokeLinecap="round" />
            <path d={`M152 ${88 + i * 11}h124`} stroke="#E2E8F0" strokeWidth={0.5} />
          </g>
        ))}
        {/* 작게 줄어든 창 하나(그 위에) */}
        <g>
          <rect x={214} y={104} width={50} height={34} rx={1.6} fill="#000000" opacity={0.12} transform="translate(1.4 1.6)" />
          <rect x={214} y={104} width={50} height={34} rx={1.6} fill="#FFFFFF" stroke="#9AA8BE" strokeWidth={0.6} />
          <path d="M214 105.6q0 -1.6 1.6 -1.6h46.8q1.6 0 1.6 1.6v4h-50z" fill="#D8E2F0" />
          <circle cx={218} cy={107} r={0.9} fill="#E8533A" />
          <circle cx={221} cy={107} r={0.9} fill="#F2B640" />
          <circle cx={224} cy={107} r={0.9} fill="#5AB55A" />
          <path d="M219 114h22" stroke="#1E2634" strokeWidth={1.4} strokeLinecap="round" />
          <Lines x={219} y={119} w={38} rows={4} gap={4} th={0.9} c="#B6C0CE" o={0.9} />
        </g>
        {/* 화살표 — 방금 줄인 창의 귀퉁이에 */}
        <path d="M262 100l0 8.6l2.2 -2l1.6 3.4l1.4 -0.7l-1.6 -3.3l3 -0.2z" fill="#1E2634" stroke="#FFFFFF" strokeWidth={0.6} strokeLinejoin="round" />
      </g>
      {/* 화면 유리 반사 */}
      <path d="M124 54h30l-30 50z" fill="#FFFFFF" opacity={0.2} />

      {/* 키보드 · 모니터 받침의 그림자(앞으로) */}
      <path d="M150 225H262L266 232H146Z" fill="#9C927E" opacity={0.3} />
      <ellipse cx={200} cy={196} rx={34} ry={4} fill="#9C927E" opacity={0.35} />
      {/* 서류철 · 볼펜(왼쪽 앞) */}
      <path d="M58 232L118 228L124 252L62 256Z" fill="#9C927E" opacity={0.25} transform="translate(2 3)" />
      <path d="M58 232L118 228L124 252L62 256Z" fill="#6E86A8" />
      <path d="M60 233L116 229.2L117 233L61 236.8Z" fill="#F4F2EC" />
      <path d="M58 232L118 228" stroke="#9CB2D0" strokeWidth={1} />
      <path d="M78 244L118 238" stroke="#2A2E38" strokeWidth={2} strokeLinecap="round" />
      <path d="M78 244l-3 0.6" stroke="#C9CED6" strokeWidth={1.4} strokeLinecap="round" />

      {/* 가족사진 액자(왼쪽) — 바닷가, 뒷모습 세 사람 */}
      <path d="M78 202L122 204L120 207L76 205Z" fill="#7A715E" opacity={0.35} />
      <path d="M84 148L120 150L118 204L80 202Z" fill="#6E5440" />
      <path d="M87 152L117 153.6L115.4 199L83.4 197.6Z" fill="#F4EEE2" />
      <path d="M89 155L115 156.4L114 178L88 177Z" fill="#9CC4E2" />
      <path d="M88 177L114 178L113.6 196L87.2 195Z" fill="#E8D6B0" />
      <path d="M88 175q13 -3 26 1" stroke="#FFFFFF" strokeWidth={0.8} fill="none" opacity={0.8} />
      <PhotoBack x={95} y={189} h={14} coat="#6A7A8E" hair="#3A3438" />
      <PhotoBack x={103} y={190} h={13} coat="#B04A5A" hair="#3A3438" long />
      <PhotoBack x={110} y={191} h={9.4} coat="#E2B84A" hair="#2A2428" long />
      <path d="M84 148L120 150" stroke="#A88A6E" strokeWidth={1} />

      {/* 식은 찻잔 — 김 없음, 티백 꼬리표 */}
      <ellipse cx={142} cy={214} rx={18} ry={4.4} fill="#A99F8C" opacity={0.4} transform="translate(0 2)" />
      <ellipse cx={140} cy={213} rx={17} ry={4.2} fill="#F4F2EC" />
      <path d="M128 192h24l-2 18q-1 4 -10 4q-9 0 -10 -4z" fill="#F8F6F0" />
      <path d="M145 192h7l-2 18q-1 3 -6 4z" fill="#D8D4CA" />
      <ellipse cx={140} cy={192} rx={12} ry={2.6} fill="#FFFFFF" />
      <ellipse cx={140} cy={192.4} rx={10.4} ry={1.9} fill="#B07A3A" />
      <path d="M152 196q7 0 6 6q-1 5 -7 5" stroke="#D8D4CA" strokeWidth={2.2} fill="none" />
      <path d="M136 192.4q-6 6 -10 14" stroke="#E8E2D2" strokeWidth={0.6} fill="none" />
      <rect x={122} y={205} width={6} height={7} rx={0.6} fill="#E7C46A" transform="rotate(-8 125 208)" />

      {/* 키보드 */}
      <path d="M160 200H252L262 222H150Z" fill="#E8EAEE" />
      <path d="M150 222H262V225H150Z" fill="#B8BCC4" />
      <path d="M162 204h88M159 209h94M157 214h98M155 219h48" stroke="#C6CAD2" strokeWidth={2.6} strokeDasharray="5 1.4" />
      <path d="M160 200H252" stroke="#FFFFFF" strokeWidth={1} />

      {/* 앞 — 마우스를 쥔 오른손(손가락 끝이 모니터 쪽) */}
      <ellipse cx={290} cy={250} rx={26} ry={7} fill="#8C8270" opacity={0.22} />
      <g transform="translate(286 228) rotate(-18) scale(1.5)">
        {/* 양복 소매 · 셔츠 소맷부리 · 시계 */}
        <path d="M-13 30Q-14 52 -12 80H22Q22 52 18 28Z" fill={ids.url('suit')} />
        <path d="M-13 30Q-14 52 -12 80" stroke={LE.suitLit} strokeWidth={0.8} fill="none" opacity={0.8} />
        <path d="M-10.6 22Q1 20 14 23L16 31Q2 28 -12 31Z" fill={LE.shirt} />
        <path d="M-12 31Q2 28 16 31" stroke={LE.shirtShade} strokeWidth={0.8} fill="none" />
        <path d="M5 25.6h1.6v1.6h-1.6z" fill="#C9CED6" />
        {/* 마우스 — 손가락 끝보다 앞으로 조금 나옴 */}
        <ellipse cx={0.6} cy={-5} rx={12.4} ry={18.4} fill="#C9CED6" />
        <path d="M-11.4 -6q0 -16 12 -17.4q12 1.4 12 17.4" fill="#E2E6EC" />
        <path d="M0.6 -23.4v9" stroke="#9AA2AE" strokeWidth={0.7} />
        <path d="M-8 -17q8 -6 17 0" stroke="#FFFFFF" strokeWidth={0.9} fill="none" opacity={0.9} />
        <ellipse cx={0.6} cy={-18.4} rx={1.2} ry={2.2} fill="#8C94A0" />
        {/* 엄지 — 마우스 왼쪽 옆구리 */}
        <Finger x={-10.2} y={8.4} r={-10} len={12} w={5.6} lit={-1} creases={1} />
        {/* 새끼 · 약지 — 오른쪽으로 둥글게 말려(짧아 보임) */}
        <Finger x={9.4} y={2.6} r={9} len={9.4} w={4.8} lit={0} fill="#D9A47E" />
        <Finger x={4.4} y={0.8} r={3} len={12.6} w={5.6} lit={0} fill="#E4B28C" />
        {/* 가운데 · 검지 — 버튼 위에 나란히 */}
        <Finger x={-1} y={0} r={0} len={15} w={5.8} lit={-1} />
        <Finger x={-6.4} y={0.8} r={-3} len={14} w={5.6} lit={-1} />
        {/* 손등 */}
        <path d="M-10 -0.4Q0 -4 12 -0.4Q14 10 12 23L-9.6 23.6Q-12 12 -10 -0.4Z" fill={ids.url('handBack')} stroke={LE.skinLine} strokeWidth={0.6} />
        {/* 너클 · 힘줄 · 잔주름 · 검버섯 */}
        <path d="M-7.6 1.6q1.4 -0.6 2.6 0M-2.4 0.8q1.4 -0.6 2.6 0M3 1.2q1.4 -0.6 2.6 0M8 2.6q1 -0.4 2 0.2" stroke={LE.skinLine} strokeWidth={0.45} fill="none" opacity={0.8} />
        <path d="M-5 4q1 8 2 16M0 3.4q0.4 8 0.6 16M4.6 4q-0.4 8 -1.4 16" stroke={LE.skinShade} strokeWidth={0.8} fill="none" opacity={0.55} />
        <path d="M-7 12q3 -1 5 0M3 14q3 -1 6 0.4M-6 17q2.6 -0.6 5 0.4" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.7} />
        <circle cx={6} cy={18} r={0.8} fill={LE.spot} opacity={0.55} />
        <path d="M-8 1q8 -3.4 18 -0.8" stroke="#FFF4E6" strokeWidth={0.9} fill="none" opacity={0.7} strokeLinecap="round" />
        {/* 손목시계 — 소맷부리 밑으로 판이 반쯤 */}
        <path d="M-10.4 20.6Q1 18.6 13.6 21.4L14 24Q1 21.4 -10.8 23.4Z" fill={LE.steelDark} />
        <WatchFace x={-4} y={21.6} rad={3.4} rot={-6} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
