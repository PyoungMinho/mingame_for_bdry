/**
 * b4-s19 10:30 — 후배 팀장에게 결재. 팀장실 문 앞 복도. 위에서 내리는 형광등의 흰빛 + 문틈에서 새어 나오는 창빛(왼쪽).
 * 구도: 뒤 = 복도 벽과 천장의 형광등 줄, 반쯤 열린 팀장실 문(문틈 안: 밝은 창, 책상, 창을 향해 앉은 젊은 사람의 어깨·뒤통수),
 * 문 옆 명패(글자 대신 줄), 벽의 소화기 함.
 * 가운데 = 문 앞에 선 감색 양복의 뒷모습(희끗한 뒤통수, 어깨부터 허리) — 왼손에 결재판을 늘어뜨려 쥐고,
 * 오른팔은 목 쪽으로 올려 넥타이를 만지는 팔꿈치가 옆으로 나와 있다.
 * 앞 = 반들한 복도 바닥에 비친 문틈의 빛 쐐기.
 * 빛: 형광등(위)이 어깨 윗면을 밝히고, 문틈의 따뜻한 창빛이 등의 왼쪽 가장자리에 테두리를 남긴다.
 * 움직임: 형광등 떨림.
 */
import { useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, LeeHead } from './parts.lee';

const T = TL.e3;

export function LE3Art() {
  const ids = useArtIds('le3');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#E2E7E6'], [1, T.wallShade]]} />
        <VGrad ids={ids} name="floor" stops={[[0, T.floorLit], [1, T.floor]]} />
        <VGrad ids={ids} name="room" x2="1" y2="0" stops={[[0, '#F4E4C6'], [1, '#E2C9A0']]} />
        <GlowDef ids={ids} name="tube" color={T.light} core={0.9} mid={0.35} />
        <GlowDef ids={ids} name="warm" color="#FFE6B8" core={0.7} mid={0.25} />
        <VGrad ids={ids} name="wedge" stops={[[0, '#FFEFCF', 0.7], [1, '#FFEFCF', 0.05]]} />
        <VGrad ids={ids} name="back" x2="1" y2="0" stops={[[0, LE.suitLit], [0.35, LE.suit], [1, LE.suitShade]]} />
        <VGrad ids={ids} name="arm" x2="1" y2="0" stops={[[0, LE.suit], [1, LE.suitShade]]} />
        <VignetteDef ids={ids} color="#2E3640" o={0.5} />
      </defs>

      {/* 뒤 — 벽 · 천장 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 0H400V30H0Z" fill={T.ceil} />
      <path d="M0 30H400" stroke="#B9C2C2" strokeWidth={1.2} />
      {/* 천장 형광등 줄 */}
      <g className="oap-art-le-buzz">
        <Glow ids={ids} name="tube" cx={130} cy={22} rx={110} ry={40} o={0.8} />
        <Glow ids={ids} name="tube" cx={330} cy={22} rx={90} ry={34} o={0.6} />
        <rect x={84} y={12} width={92} height={7} rx={1.4} fill="#FFFFFF" />
        <rect x={292} y={12} width={78} height={7} rx={1.4} fill="#FFFFFF" />
      </g>
      <path d="M84 19h92M292 19h78" stroke="#C6CFD2" strokeWidth={1} />
      {/* 걸레받이 */}
      <path d="M0 206H400V214H0Z" fill="#8E9898" />

      {/* 팀장실 문 — 반쯤 열림 */}
      <path d="M68 48H168V214H68Z" fill="#7A6450" />
      <path d="M74 54H162V214H74Z" fill={ids.url('room')} />
      {/* 문틈 안: 창(블라인드), 책상, 창을 향해 앉은 사람 */}
      <rect x={78} y={66} width={56} height={70} fill="#FFF8E8" />
      <path d="M78 74h56M78 82h56M78 90h56M78 98h56M78 106h56M78 114h56M78 122h56M78 130h56" stroke="#EBD9B6" strokeWidth={1.4} />
      <Glow ids={ids} name="warm" cx={106} cy={100} rx={60} ry={56} />
      <path d="M74 160H162V172H74Z" fill="#8A6A4E" />
      <path d="M74 160H162" stroke="#C99E74" strokeWidth={1} />
      <path d="M74 172H162V214H74Z" fill="#B99A78" opacity={0.6} />
      {/* 앉은 젊은 사람 — 창빛에 어두운 실루엣 + 테두리 */}
      <path d="M86 160V140q0 -12 14 -14h12q14 2 14 14V160Z" fill="#6E6A70" />
      <path d="M106 128V160" stroke="#58545A" strokeWidth={1} />
      <path d="M100 127h12v-6h-12z" fill="#B88A6A" />
      <ellipse cx={106} cy={113} rx={9.4} ry={10.4} fill="#26222A" />
      <path d="M97.4 110q1 -9 9 -9.6q7 0 8.4 7" stroke="#3E3844" strokeWidth={1.2} fill="none" />
      <path d="M97 116a9.4 10.4 0 0 1 4 -12M87 140q1 -11 13 -13" stroke="#FFE8C0" strokeWidth={1.2} fill="none" opacity={0.9} />
      {/* 모니터 뒷면(책상 위) */}
      <path d="M126 140h22v18h-22z" fill="#3E3E46" />
      {/* 문짝(안으로 열림, 오른쪽에 좁게) */}
      <path d="M134 54L162 48V214L134 206Z" fill={T.door} />
      <path d="M134 54L162 48V214L134 206Z" fill="#000000" opacity={0.18} />
      <path d="M134 54V206" stroke="#FFE2B0" strokeWidth={1.4} opacity={0.9} />
      <circle cx={139} cy={134} r={1.8} fill="#C9B48A" />
      {/* 문틀 */}
      <path d="M68 48H168V54H68Z" fill="#6A5442" />
      <path d="M68 48V214M168 48V214" stroke="#5A4636" strokeWidth={2} />

      {/* 명패 — 글자 대신 줄 */}
      <rect x={176} y={90} width={26} height={12} rx={1} fill="#3E4048" />
      <rect x={177.4} y={91.4} width={23.2} height={9.2} rx={0.6} fill="#E8E2D2" />
      <path d="M181 94.4h14" stroke="#3E4048" strokeWidth={1.4} strokeLinecap="round" />
      <path d="M183 98h10" stroke="#8A8E96" strokeWidth={1} strokeLinecap="round" />

      {/* 소화기 함(오른쪽 벽) */}
      <rect x={330} y={128} width={30} height={46} rx={2} fill="#C9433A" opacity={0.85} />
      <rect x={334} y={132} width={22} height={30} rx={1} fill="#E8D8D2" opacity={0.6} />
      <path d="M330 128h30" stroke="#E86A5E" strokeWidth={1} />

      {/* 바닥 · 문틈 빛 쐐기 */}
      <path d="M0 214H400V300H0Z" fill={ids.url('floor')} />
      <path d="M0 236H400M0 266H400" stroke="#9AA2A0" strokeWidth={0.6} opacity={0.6} />
      <path d="M74 214H134L176 300H40Z" fill={ids.url('wedge')} />
      {/* 바닥에 비친 형광등 */}
      <path d="M110 250h70M300 248h60" stroke="#FFFFFF" strokeWidth={3} opacity={0.35} strokeLinecap="round" />

      {/* 가운데 — 이부장 뒷모습(어깨부터 허리) */}
      {/* 몸 그림자(바닥, 오른쪽 앞으로) */}
      <path d="M210 300L236 268L330 276L322 300Z" fill="#5A625E" opacity={0.2} />
      {/* 바지(감색, 아래 자막 자리로 사라짐) */}
      <path d="M216 256H270L272 300H214Z" fill={LE.suitShade} />
      <path d="M243 262V300" stroke="#0E1222" strokeWidth={1.2} />
      {/* 오른팔 — 위팔이 옆으로 벌어져 팔꿈치가 꺾이고, 아래팔은 앞(목 쪽)으로 올라가 몸에 가려짐 */}
      <path d="M272 104Q296 108 308 128L322 156Q326 166 318 170Q310 172 304 164L282 136Z" fill={ids.url('arm')} />
      <path d="M318 170Q310 172 304 164L288 140L286 124L300 140Z" fill={LE.suitShade} />
      <path d="M278 104Q298 110 308 128L322 156" stroke={LE.suitLit} strokeWidth={1.4} fill="none" opacity={0.8} />
      <path d="M306 150q5 6 12 6M302 142q4 4 9 5" stroke="#10152A" strokeWidth={0.9} fill="none" opacity={0.7} />
      {/* 왼팔 — 몸 옆으로 늘어뜨림 */}
      <path d="M210 104Q194 108 190 126L184 220Q186 228 196 228L206 226L214 140Z" fill={LE.suit} />
      <path d="M210 104Q194 108 190 126L184 220" stroke="#FFE2B0" strokeWidth={1.4} fill="none" opacity={0.7} />
      <path d="M204 132q-4 30 -6 60" stroke={LE.suitShade} strokeWidth={1} fill="none" opacity={0.8} />
      <path d="M190 172q6 2 14 0" stroke={LE.suitShade} strokeWidth={0.9} fill="none" opacity={0.7} />
      {/* 등 — 어깨에서 허리로 조금 좁아지고, 엉덩이 쪽에서 다시 퍼지는 자켓 */}
      <path d="M210 102Q226 94 244 94Q262 94 278 102Q286 108 284 124L278 196Q276 214 280 236L282 262H206L208 236Q212 214 210 196L204 124Q202 108 210 102Z" fill={ids.url('back')} />
      {/* 등솔기 · 뒤트임 · 주름 */}
      <path d="M244 98V262" stroke={LE.suitShade} strokeWidth={1.2} />
      <path d="M244 226V262" stroke="#10152A" strokeWidth={1.6} />
      <path d="M216 150q10 12 16 34M272 150q-6 14 -10 32M226 112q18 6 36 0" stroke={LE.suitShade} strokeWidth={1} fill="none" opacity={0.7} />
      {/* 오른팔을 올려 당겨진 등 주름 */}
      <path d="M262 120q12 6 20 18M258 132q12 6 18 16" stroke="#10152A" strokeWidth={1} fill="none" opacity={0.45} />
      <path d="M206 262H282" stroke="#10152A" strokeWidth={1} opacity={0.6} />
      {/* 어깨 윗면 — 형광등 빛 */}
      <path d="M212 101Q228 94 244 94Q260 94 276 101" stroke="#6A7898" strokeWidth={2} fill="none" />
      {/* 문틈 쪽(왼쪽) 따뜻한 테두리 */}
      <path d="M208 104Q202 110 204 124L210 196" stroke="#FFE2B0" strokeWidth={1.2} fill="none" opacity={0.7} />
      {/* 머리 */}
      <LeeHead x={244} y={68} s={2} rim="#FFF4E0" rimO={0.55} rimSide={-1} tilt={-3} />
      {/* 셔츠 깃 · 자켓 깃 */}
      <path d="M226 98Q244 104 262 98L260 88Q244 92 228 88Z" fill={LE.suit} />
      <path d="M230 90Q244 95 258 90L257 84.6Q244 88.6 231 84.6Z" fill={LE.shirt} />
      <path d="M231 85.4Q244 89.4 257 85.4" stroke={LE.shirtShade} strokeWidth={0.8} fill="none" />
      <path d="M228 89Q244 94 260 89" stroke="#56658A" strokeWidth={1.2} fill="none" />

      {/* 결재판 — 왼손에 늘어뜨려 쥠(검은 가죽, 금박 테두리 선) */}
      <g transform="rotate(5 188 230)">
        <path d="M166 218H198V292H166Z" fill="#20222C" />
        <path d="M168.4 220.4H195.6V289.6H168.4Z" fill="none" stroke="#8A7A5A" strokeWidth={0.7} />
        <path d="M166 218H198" stroke="#4A4E5C" strokeWidth={1} />
        <path d="M166 218V292" stroke="#FFE2B0" strokeWidth={1} opacity={0.6} />
        <path d="M171 215.6h22v3h-22z" fill="#F4F2EC" />
      </g>
      {/* 왼손 — 결재판 윗모서리를 쥠. 손등이 바깥(보는 쪽), 네 손가락이 판 앞으로 말려 내려옴 */}
      <g>
        <path d="M185 224Q192 220 202 223L204 236Q202 244 194 245L187 244Q182 236 185 224Z" fill={LE.skin} stroke={LE.skinLine} strokeWidth={0.6} />
        <path d="M188 226q6 -2 12 0M188 232q5 -1 10 0" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.7} />
        <Finger x={190} y={242} r={196} len={9} w={4} lit={0} fill={LE.skin} creases={1} />
        <Finger x={194.4} y={243} r={190} len={10} w={4.1} lit={0} fill={LE.skin} creases={1} />
        <Finger x={198.6} y={242.4} r={184} len={9.4} w={3.9} lit={0} fill={LE.skinShade} creases={1} />
        <Finger x={202} y={240.6} r={178} len={7.6} w={3.5} lit={0} fill={LE.skinShade} creases={1} />
        <path d="M186 226q-2 8 1 16" stroke="#FFE2B0" strokeWidth={0.9} fill="none" opacity={0.8} />
        {/* 셔츠 소맷부리 · 양복 소매 끝 */}
        <path d="M184 220Q194 216 205 220L205 226Q194 222 184 226Z" fill={LE.shirt} />
        <path d="M183 212Q194 208 206 212L205 221Q194 217 184 221Z" fill={LE.suit} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
