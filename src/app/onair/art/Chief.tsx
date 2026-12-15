/**
 * chief — 국장. 상반신, 가운데. 시청률에 집착하지만 밉지 않은 중년 관리자.
 * 구도: 뒤 = 오른쪽 블라인드 창(오전 빛살)과 왼쪽 벽의 시청률 그래프 보드, 가운데 = 국장(왼손 커피, 오른손 시청률표,
 * 목에 사원증, 이마 위로 올린 돋보기안경), 앞 = 책상 모서리. 빛은 오른쪽 창에서 — 얼굴 오른쪽에 테두리 빛.
 * 얼굴은 단순하게: 굵은 눈썹, 점 눈, 활짝 웃으며 말하는 입, 볼 홍조. 조롱하는 과장 없음.
 * 움직임: 커피 김, 창빛 숨쉬기.
 */
import { P, TIME, useArtIds } from './palette';
import { Glow, GlowDef, Mug, PostIt, Steam, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.chief;
const SUIT = '#36425F';
const SUIT_D = '#28324A';
const SHIRT = '#C8DAEE';
const TIE = '#A8343C';
const HAIR = '#4A4650';
const HAIR_G = '#A29EA8';

const HEAD = 'M200 52C230 52 246 74 246 102C246 132 228 150 200 150C172 150 154 132 154 102C154 74 170 52 200 52Z';
const HEAD_SH = 'M200 150C172 150 154 132 154 102C154 74 170 52 200 52C182 62 172 82 172 104C172 128 182 144 200 150Z';
const HAIR_TOP = 'M154 104C150 72 170 49 200 49C230 49 250 72 246 104C243 93 239 86 234 81C226 73 214 70 200 70C186 70 174 73 166 81C161 86 157 93 154 104Z';
const BODY = 'M200 150C160 150 128 160 112 176C100 190 94 230 90 300H310C306 230 300 190 288 176C272 160 240 150 200 150Z';

export function ChiefArt() {
  const ids = useArtIds('chief');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" x2="1" y2="0" stops={[[0, T.wallShade], [0.7, T.wall], [1, '#F4E9D6']]} />
        <GlowDef ids={ids} name="win" color={T.window} core={0.95} mid={0.4} />
        <VGrad ids={ids} name="ray" x1="1" x2="0" y1="0" y2="1" stops={[[0, '#FFF6E0', 0.55], [1, '#FFF6E0', 0]]} />
        <VGrad ids={ids} name="suit" x2="1" y2="0" stops={[[0, SUIT_D], [0.6, SUIT], [1, '#4A5878']]} />
        <VignetteDef ids={ids} color="#5A4636" o={0.4} />
      </defs>

      {/* 원경 — 벽 · 창 · 빛살 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <rect x={288} y={14} width={124} height={160} fill="#FFF8E8" />
      <Glow ids={ids} name="win" cx={340} cy={90} rx={120} ry={110} o={0.9} className="oap-art-breathe" />
      <g stroke={T.blind} strokeWidth={4.2} opacity={0.95}>
        {Array.from({ length: 19 }, (_, i) => (
          <path key={i} d={`M288 ${18 + i * 8.4}H412`} />
        ))}
      </g>
      <g stroke="#D8C4A4" strokeWidth={0.8} opacity={0.8}>
        {Array.from({ length: 19 }, (_, i) => (
          <path key={i} d={`M288 ${20.2 + i * 8.4}H412`} />
        ))}
      </g>
      <path d="M284 10H400V14H288V174H284Z" fill="#BCA88C" />
      <path d="M284 174H400V180H284Z" fill="#CDB89A" />
      {/* 창빛이 벽으로 비스듬히 */}
      <path d="M288 30L120 170L120 220L288 90Z" fill={ids.url('ray')} opacity={0.5} />
      <path d="M288 110L150 236L150 260L288 140Z" fill={ids.url('ray')} opacity={0.35} />

      {/* 중경 — 시청률 그래프 보드 */}
      <g>
        <rect x={34} y={38} width={104} height={110} rx={3} fill="#9A8466" />
        <rect x={38} y={42} width={96} height={102} fill="#FBF6EC" />
        <path d="M48 132H126M48 132V54" stroke="#8C8070" strokeWidth={1.2} />
        <path d="M48 110H126M48 88H126M48 66H126" stroke="#E2D8C6" strokeWidth={1} />
        <path d="M50 124L66 118L80 122L94 100L106 104L122 66" stroke={P.red} strokeWidth={2.6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M116 64l8 -2l-1 8" stroke={P.red} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={94} cy={100} r={2.4} fill={P.red} />
        <PostIt x={110} y={92} w={14} r={6} c="#FFE07A" />
        <PostIt x={56} y={48} w={12} r={-5} c="#9FD8F0" lines={1} />
        <circle cx={86} cy={44} r={2.2} fill="#D2463E" />
      </g>
      {/* 화분 */}
      <path d="M44 300l-6 -46h40l-6 46z" fill="#A86A48" />
      <g fill="#5E8A54">
        <path d="M58 256c-14 -30 -18 -52 -10 -78c10 22 14 48 12 78z" />
        <path d="M60 256c4 -34 18 -56 40 -68c-6 28 -20 52 -38 68z" fill="#4D7646" />
        <path d="M56 258c-18 -12 -34 -16 -46 -12c14 -14 34 -12 48 8z" fill="#6E9A60" />
      </g>

      {/* 가운데 — 국장 */}
      {/* 몸통 */}
      <path d={BODY} fill={ids.url('suit')} />
      <path d="M178 152L200 206L222 152C214 150 207 150 200 150C193 150 186 150 178 152Z" fill={SHIRT} />
      <path d="M184 136h32v20q-16 8 -32 0z" fill={P.skinShade} />
      {/* 칼라 */}
      <path d="M182 150L198 168L190 176L176 158ZM218 150L202 168L210 176L224 158Z" fill="#E4EEF8" />
      {/* 살짝 느슨한 넥타이 */}
      <path d="M195 166h11l-2 10h-8z" fill="#8C2A32" />
      <path d="M197 176h8l7 40l-11 10l-9 -11z" fill={TIE} />
      <path d="M199 186l6 0M197 198l9 0" stroke="#C8565C" strokeWidth={1.4} opacity={0.6} />
      {/* 조끼 깃 */}
      <path d="M178 152L160 200L190 228L200 206Z" fill={SUIT_D} opacity={0.65} />
      <path d="M222 152L240 200L210 228L200 206Z" fill="#4A5878" opacity={0.65} />
      {/* 사원증 줄 + 카드 */}
      <path d="M186 154L195 220M214 154L205 220" stroke="#2E7DC8" strokeWidth={3} strokeLinecap="round" />
      <rect x={187} y={218} width={26} height={33} rx={3} fill="#FFFFFF" />
      <rect x={187} y={218} width={26} height={7} rx={2} fill="#2E7DC8" />
      <rect x={193} y={228} width={14} height={11} rx={1.5} fill="#D8DEE8" />
      <circle cx={200} cy={232} r={3} fill="#A9B4C4" />
      <path d="M195 239q5 -4 10 0" fill="#A9B4C4" />
      <path d="M192 244h16M194 248h12" stroke="#9AA4B4" strokeWidth={1.2} />
      <rect x={196} y={215} width={8} height={5} rx={1} fill="#C9CED8" />
      {/* 오른쪽 몸 테두리 빛 */}
      <path d="M262 160C280 166 292 180 298 200" stroke="#FFEFD0" strokeWidth={2.4} fill="none" opacity={0.7} strokeLinecap="round" />

      {/* 머리 */}
      <ellipse cx={155} cy={106} rx={7} ry={11} fill={P.skinShade} />
      <ellipse cx={245} cy={106} rx={7} ry={11} fill={P.skin} />
      <path d={HEAD} fill={P.skin} />
      <path d={HEAD_SH} fill={P.skinShade} opacity={0.55} />
      <path d={HAIR_TOP} fill={HAIR} />
      <path d="M154 104c-1 -8 0 -14 2 -19l7 -5c-4 7 -6 14 -6 24z" fill={HAIR_G} />
      <path d="M246 104c1 -8 0 -14 -2 -19l-7 -5c4 7 6 14 6 24z" fill={HAIR_G} />
      <path d="M176 64q24 -8 50 4" stroke="#6A6672" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <path d="M182 72q20 -6 38 0" stroke="#6A6672" strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.7} />
      {/* 이마 위 돋보기안경 */}
      <g stroke="#B8893E" strokeWidth={2} fill="#FFFFFF" fillOpacity={0.25}>
        <rect x={175} y={66} width={21} height={11} rx={5} />
        <rect x={204} y={66} width={21} height={11} rx={5} />
        <path d="M196 71q4 -3 8 0" fill="none" />
      </g>
      {/* 얼굴 오른쪽 테두리 빛 */}
      <path d="M224 58C240 66 246 84 246 102C246 124 237 140 223 147" stroke="#FFF2D6" strokeWidth={3} fill="none" opacity={0.75} strokeLinecap="round" />
      {/* 눈썹 · 눈 · 코 · 입 · 홍조 */}
      <path d="M170 90q11 -8 22 -3M208 87q11 -5 22 3" stroke={HAIR} strokeWidth={4.6} fill="none" strokeLinecap="round" />
      <circle cx={182} cy={100} r={3.4} fill={P.ink} />
      <circle cx={218} cy={100} r={3.4} fill={P.ink} />
      <circle cx={183.2} cy={98.8} r={1} fill="#FFFFFF" />
      <circle cx={219.2} cy={98.8} r={1} fill="#FFFFFF" />
      <path d="M176 107q6 3 12 0M212 107q6 3 12 0" stroke={P.skinDeep} strokeWidth={1.2} fill="none" opacity={0.5} />
      <ellipse cx={201} cy={113} rx={6.5} ry={5.5} fill="#E7AC84" />
      <ellipse cx={203} cy={111.5} rx={2.2} ry={1.6} fill="#FFFFFF" opacity={0.45} />
      <path d="M181 123Q200 143 219 123Q200 129 181 123Z" fill="#7A2C2E" />
      <path d="M184 124.4Q200 129.6 216 124.4L215 127.2Q200 131.6 185 127.2Z" fill="#FFFFFF" />
      <path d="M192 135q8 -5 16 0q-8 4 -16 0z" fill="#D8676A" />
      <path d="M176 121q2 6 6 9M224 121q-2 6 -6 9" stroke={P.skinDeep} strokeWidth={1.2} fill="none" opacity={0.5} strokeLinecap="round" />
      <ellipse cx={172} cy={117} rx={7.5} ry={4} fill="#F08A7A" opacity={0.35} />
      <ellipse cx={228} cy={117} rx={7.5} ry={4} fill="#F08A7A" opacity={0.35} />

      {/* 왼팔 — 커피 */}
      <path d="M116 184L102 252" stroke={SUIT_D} strokeWidth={26} strokeLinecap="round" />
      <path d="M102 252L124 226" stroke={SUIT} strokeWidth={23} strokeLinecap="round" />
      <path d="M118 226l10 -6" stroke="#E4EEF8" strokeWidth={8} strokeLinecap="round" />
      <ellipse cx={130} cy={226} rx={10} ry={11} fill={P.skinShade} />
      <Mug x={140} y={240} s={1.15} body="#FFFFFF" shade="#C9C2B6" rim="#FFFFFF" light={1} />
      <path d="M128 216c4 -2 6 0 6 4M127 222c4 -2 6 0 6 4M127 228c4 -2 6 0 6 4" stroke={P.skinDeep} strokeWidth={1.2} fill={P.skin} />
      <Steam x={140} y={210} s={0.9} c="#FFFFFF" o={0.75} />

      {/* 오른팔 — 시청률표 */}
      <path d="M284 184L298 250" stroke={SUIT} strokeWidth={26} strokeLinecap="round" />
      <path d="M298 250L282 214" stroke="#4A5878" strokeWidth={23} strokeLinecap="round" />
      <g transform="rotate(-8 284 186)">
        <rect x={258} y={154} width={54} height={66} rx={2} fill={P.paper} />
        <path d="M258 154h54v6h-54z" fill={P.red} opacity={0.85} />
        <path d="M264 208V170M264 208H306" stroke="#8C8070" strokeWidth={1} />
        <rect x={268} y={196} width={7} height={12} fill="#9AB4D6" />
        <rect x={279} y={188} width={7} height={20} fill="#9AB4D6" />
        <rect x={290} y={180} width={7} height={28} fill="#9AB4D6" />
        <rect x={301} y={170} width={7} height={38} fill={P.red} />
        <path d="M266 194L282 184L294 176L306 164" stroke={P.red} strokeWidth={1.6} fill="none" strokeDasharray="3 2" />
      </g>
      <ellipse cx={280} cy={210} rx={10} ry={11} fill={P.skin} />
      <path d="M272 204c-4 -4 -2 -10 4 -8l6 6" fill={P.skin} stroke={P.skinShade} strokeWidth={1.2} />

      {/* 앞 — 책상 모서리 */}
      <path d="M0 284H400V300H0Z" fill="#6A4A34" />
      <path d="M0 284H400" stroke="#9A7454" strokeWidth={2} />
      <Vignette ids={ids} />
    </>
  );
}
