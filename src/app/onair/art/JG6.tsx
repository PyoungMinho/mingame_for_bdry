/**
 * b4-s14 19:40 — 저녁 설거지와 숙제 검사. 부엌, 천장 등의 따뜻한 빛(위 가운데) + 식탁 스탠드(오른쪽).
 * 구도: 뒤 = 위 찬장, 싱크대 위 창(밤 — 남색 하늘과 건너편 아파트 불빛), 타일 벽,
 * 가운데 왼쪽 = 싱크대 앞에 선 정과장의 3/4 뒷모습(회색 카디건, 소매를 걷음) — 분홍 고무장갑 낀 손이 수돗물 아래에서
 * 그릇을 닦고 다른 손은 수세미, 싱크대 거품,
 * 가운데 오른쪽 = 식탁에 앉은 아이의 뒷모습(초록 잠옷) — 연필로 받아쓰기 칸 공책에 씀, 식탁 스탠드가 공책을 비춤,
 * 앞 = 아이 의자 등받이, 식탁 모서리.
 * 움직임: 수돗물 줄기, 설거지 거품.
 */
import { useArtIds } from './palette';
import { J, JG, KID } from './palette.jung';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, type SkinTone } from './parts.jung';

const T = J.s6;
const GLOVE: SkinTone = { c: '#F07A98', shade: '#C9567A', nail: '#FFB4C6', line: '#A8445E' };
const KIDSKIN: SkinTone = { c: '#F4CCAA', shade: '#D6A482', nail: '#FFE8D6', line: '#B8866A' };

export function JG6Art() {
  const ids = useArtIds('jg6');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#D8BC94'], [1, T.wall]]} />
        <VGrad ids={ids} name="night" stops={[[0, T.night], [1, T.nightLow]]} />
        <VGrad ids={ids} name="cab" stops={[[0, '#F2E6D0'], [1, '#DCCAB0']]} />
        <VGrad ids={ids} name="base" stops={[[0, '#E6D6BC'], [1, '#B89E7E']]} />
        <VGrad ids={ids} name="cardi" x2="1" y2="0" stops={[[0, JG.cardiganShade], [0.55, JG.cardigan], [1, JG.cardiganLit]]} />
        <VGrad ids={ids} name="pj" x2="1" y2="0" stops={[[0, KID.pjShade], [0.6, KID.pj], [1, KID.pjLit]]} />
        <VGrad ids={ids} name="table" stops={[[0, '#C8956A'], [1, '#A87650']]} />
        <GlowDef ids={ids} name="ceil" color={T.lamp} core={0.75} mid={0.3} />
        <GlowDef ids={ids} name="stand" color="#FFE2A8" core={0.95} mid={0.4} />
        <VignetteDef ids={ids} color="#3A2414" o={0.55} />
      </defs>

      {/* 뒤 — 벽 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      {/* 타일 벽(싱크대 뒤) */}
      <path d="M0 56H214V168H0Z" fill={T.tile} />
      <g stroke="#DCCDB4" strokeWidth={0.8}>
        <path d="M0 74H214M0 92H214M0 110H214M0 128H214M0 146H214" />
        <path d="M18 56v112M42 56v112M66 56v112M90 56v112M114 56v112M138 56v112M162 56v112M186 56v112M210 56v112" opacity={0.6} />
      </g>
      {/* 싱크대 위 창 — 밤 */}
      <path d="M58 60H204V136H58Z" fill="#8A7660" />
      <rect x={62} y={64} width={138} height={68} fill={ids.url('night')} />
      <path d="M62 132V108h14v-12h20v18h14V96h22v16h18v-8h20v12h16v-14h14v32Z" fill="#141A30" />
      <g fill="#FFC673">
        <path d="M80 102h4v3h-4zM100 112h4v3h-4zM118 100h4v3h-4zM118 108h4v3h-4zM140 106h4v3h-4zM176 112h4v3h-4zM186 110h4v3h-4z" opacity={0.85} />
      </g>
      <path d="M88 104h4v3h-4zM160 116h4v3h-4z" fill="#9FC2FF" opacity={0.5} />
      <circle cx={174} cy={78} r={5} fill="#E6ECFF" opacity={0.85} />
      <path d="M130 64v68M62 98h138" stroke="#8A7660" strokeWidth={2.4} />
      {/* 창에 비친 부엌 불빛 */}
      <path d="M66 66L96 66L70 120Z" fill="#FFE2B0" opacity={0.14} />
      <path d="M54 136H208V142H54Z" fill="#E6D6BC" />

      {/* 위 찬장 */}
      <path d="M0 0H214V50H0Z" fill={ids.url('cab')} />
      <path d="M0 50H214V56H0Z" fill="#B89E7E" />
      <path d="M70 0V50M142 0V50" stroke="#C9B494" strokeWidth={1.4} />
      <path d="M62 34v8M78 34v8M134 34v8M150 34v8" stroke="#8A7458" strokeWidth={2} strokeLinecap="round" />
      {/* 찬장 밑 등(작은 띠 조명) */}
      <path d="M8 52H206" stroke="#FFF0C8" strokeWidth={2} opacity={0.9} />
      <Glow ids={ids} name="ceil" cx={110} cy={70} rx={120} ry={40} o={0.5} />

      {/* 천장 등 빛 */}
      <Glow ids={ids} name="ceil" cx={210} cy={30} rx={240} ry={150} o={0.6} />

      {/* 오른쪽 벽 — 아이 그림 한 장 · 달력 */}
      <g>
        <rect x={262} y={38} width={34} height={26} fill="#FFFFFF" transform="rotate(-3 279 51)" />
        <path d="M268 58q8 -12 14 -4q6 -10 10 2" stroke="#4A90D9" strokeWidth={1.4} fill="none" transform="rotate(-3 279 51)" />
        <circle cx={288} cy={46} r={4} fill="#F2C232" transform="rotate(-3 279 51)" />
        <path d="M268 60h24" stroke="#5EA05A" strokeWidth={2} transform="rotate(-3 279 51)" />
        <rect x={340} y={30} width={40} height={50} fill="#FBF7EE" />
        <path d="M340 30h40v10h-40z" fill="#D8533E" />
        <g fill="#C9BFAE">
          {[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => <rect key={`${r}${c}`} x={343 + c * 7.4} y={44 + r * 8.6} width={5} height={5} />))}
        </g>
      </g>

      {/* 싱크대 하부장 · 상판 */}
      <path d="M0 172H214V300H0Z" fill={ids.url('base')} />
      <path d="M70 180V300M142 180V300" stroke="#A88E70" strokeWidth={1.4} />
      <path d="M62 194v14M150 194v14" stroke="#7A6450" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M0 164H218V174H0Z" fill="#8E7A66" />
      <path d="M0 164H218" stroke="#E8D8C0" strokeWidth={1.4} />
      {/* 개수대(상판에 뚫린 자리) + 거품 */}
      <path d="M128 164H208L204 170H132Z" fill="#5A5048" />
      <g transform="translate(176 164)">
        <g className="oap-art-jg-bubble">
          <circle cx={-26} cy={-2} r={5} fill="#FFFFFF" opacity={0.85} />
          <circle cx={-18} cy={-4} r={4} fill="#FFFFFF" opacity={0.9} />
        </g>
      </g>
      <g transform="translate(196 163)">
        <g className="oap-art-jg-bubble oap-art-d2">
          <circle cx={0} cy={-2} r={4.6} fill="#FFFFFF" opacity={0.85} />
          <circle cx={7} cy={-1} r={3.4} fill="#FFFFFF" opacity={0.8} />
        </g>
      </g>
      <g fill="#FFFFFF" opacity={0.9}>
        <circle cx={140} cy={162} r={3.4} />
        <circle cx={146} cy={160} r={2.4} />
        <circle cx={204} cy={160} r={2} />
      </g>
      <g fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.8}>
        <circle className="oap-art-twinkle" cx={156} cy={150} r={1.8} />
        <circle className="oap-art-twinkle oap-art-d3" cx={200} cy={146} r={1.4} />
      </g>
      {/* 수도꼭지 + 물줄기 */}
      <path d="M200 164V132Q200 120 188 120H182" stroke="#B9C2CC" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M199 162V132Q199 122 189 122" stroke="#F2F6FA" strokeWidth={1} fill="none" />
      <path d="M180 118h6v6h-6z" fill="#9AA4B0" />
      <path d="M210 164v-10h6v10" fill="#B9C2CC" />
      <path d="M181.4 124V160" stroke="#CFE6F6" strokeWidth={3} opacity={0.6} />
      <g stroke="#FFFFFF" strokeWidth={1.2} strokeLinecap="round">
        <path className="oap-art-jg-pour" d="M181 128v6M182 142v5" />
        <path className="oap-art-jg-pour oap-art-d2" d="M181.6 134v5M181 150v4" />
      </g>

      {/* 가운데 왼쪽 — 싱크대 앞 정과장(3/4 뒷모습) */}
      <g>
        {/* 그림자 — 발밑으로 */}
        <ellipse cx={122} cy={298} rx={46} ry={6} fill="#5A3E28" opacity={0.25} />
        {/* 바지 */}
        <path d="M94 236H158L160 300H92Z" fill={JG.pants} />
        <path d="M126 240V300" stroke="#24242C" strokeWidth={1.2} />
        <path d="M156 238L158 300" stroke="#5A5A66" strokeWidth={1.2} opacity={0.7} />
        {/* 몸통(카디건, 엉덩이 길이) — 오른쪽(싱크대 쪽)으로 조금 돌아섬 */}
        <path d="M88 244L88 140Q90 112 112 104Q132 100 150 108Q166 118 166 144L166 244Q126 250 88 244Z" fill={ids.url('cardi')} />
        <path d="M126 104Q128 180 126 248" stroke={JG.cardiganShade} strokeWidth={1.2} fill="none" opacity={0.5} />
        <path d="M100 150q4 30 2 60M152 150q-2 30 0 60" stroke={JG.cardiganShade} strokeWidth={0.9} fill="none" opacity={0.4} />
        {/* 니트 골(아래단) */}
        <path d="M88 234Q126 240 166 234V244Q126 250 88 244Z" fill={JG.cardiganShade} opacity={0.7} />
        <g stroke={JG.cardigan} strokeWidth={0.8}>
          {[94, 102, 110, 118, 126, 134, 142, 150, 158].map((x) => (
            <path key={x} d={`M${x} 236v9`} />
          ))}
        </g>
        {/* 앞치마 끈(허리 뒤 리본) */}
        <path d="M88 196Q126 204 166 194" stroke="#D86E5E" strokeWidth={3.4} fill="none" />
        <path d="M126 200l-10 14l4 2l8 -12zM126 200l8 16l-4 2l-6 -14z" fill="#C85A4A" />
        <path d="M119 197q7 -7 14 0q-7 8 -14 0z" fill="#D86E5E" />
        {/* 왼팔(보는 쪽 왼쪽) — 팔꿈치를 굽혀 앞으로 */}
        <path d="M92 118Q78 126 78 150L84 172Q90 178 96 172L96 148Z" fill={JG.cardiganShade} />
        <path d="M80 150q2 14 6 22" stroke={JG.cardigan} strokeWidth={1.2} fill="none" opacity={0.7} />
        {/* 오른팔 — 싱크대 쪽으로 뻗음, 걷은 소매 */}
        <path d="M150 110Q168 118 170 140L174 152L162 156L156 140Q150 126 144 120Z" fill={JG.cardiganLit} />
        <path d="M164 146l14 -4l4 10l-14 6z" fill={JG.cardigan} />
        <path d="M164 146l14 -4" stroke="#D6D8DE" strokeWidth={1} />
        {/* 오른손 — 고무장갑, 그릇을 물줄기 아래로 */}
        <g>
          {/* 그릇(옆모습, 기울여 듦) */}
          <g transform="rotate(-18 184 150)">
            <path d="M168 146Q170 160 184 162Q198 160 200 146Z" fill="#F4F0E8" />
            <path d="M168 146Q184 142 200 146Q184 150 168 146Z" fill="#DCE6EE" />
            <path d="M170 148Q172 158 184 160" stroke="#FFFFFF" strokeWidth={1.2} fill="none" />
            <path d="M172 154h24" stroke="#7AA6D0" strokeWidth={1.2} opacity={0.8} />
          </g>
          {/* 장갑 손목 */}
          <path d="M170 146l10 -4l6 10l-10 5z" fill={GLOVE.shade} />
          <path d="M168 144l12 -5l1.4 3l-12 5z" fill="#F7A0B6" />
          {/* 손가락(그릇 테두리를 감쌈) */}
          <Finger x={182} y={148} a={70} l1={5} l2={4} bend={36} w={3.6} t={GLOVE} nail={false} />
          <Finger x={183} y={151} a={84} l1={5.4} l2={4.2} bend={40} w={3.6} t={GLOVE} nail={false} />
          <Finger x={183} y={154} a={98} l1={5} l2={3.8} bend={40} w={3.4} t={GLOVE} nail={false} />
          <Finger x={180} y={146} a={20} l1={5} l2={4} bend={20} w={3.8} t={GLOVE} nail={false} />
          {/* 장갑 광택 */}
          <path d="M174 145l6 -2.4" stroke="#FFD0DC" strokeWidth={1.2} strokeLinecap="round" />
        </g>
        {/* 목 · 머리(단정한 짧은 머리, 고개를 개수대 쪽으로 숙임) */}
        <path d="M120 92h14v12q-7 3 -14 0z" fill="#D9A684" />
        <path d="M114 80Q112 62 128 60Q144 62 142 80Q142 90 137 96Q128 98 120 96Q114 90 114 80Z" fill={JG.hair} />
        <path d="M120 95q1 -4 0 -7M136 95q-1 -4 0 -7M128 97v-4" stroke="#1E1A22" strokeWidth={1} fill="none" />
        <path d="M142 80q3 0 3 3q0 4 -3 4" fill="#E2AE8A" />
        <path d="M118 70q4 -6 12 -6M130 64q8 2 10 10" stroke={JG.hairLit} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <path d="M122 62q10 -4 18 4" stroke="#FFD9A0" strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.8} />
        {/* 천장 등 쪽 어깨 빛 */}
        <path d="M112 104Q132 100 150 108" stroke="#FFE6BC" strokeWidth={1.6} fill="none" opacity={0.8} />
      </g>

      <g transform="translate(-14 0)">
      {/* 오른쪽 — 식탁 */}
      <path d="M220 182H420V196H214Z" fill={ids.url('table')} />
      <path d="M220 182H420" stroke="#E8BC8E" strokeWidth={1.4} />
      <path d="M214 196H420V202H214Z" fill="#7A5236" />
      <path d="M226 202V300M392 202V300" stroke="#7A5236" strokeWidth={6} />

      {/* 식탁 스탠드 — 공책을 비춤 */}
      <Glow ids={ids} name="stand" cx={300} cy={176} rx={70} ry={30} />
      <g>
        <ellipse cx={338} cy={184} rx={12} ry={3} fill="#4A3A30" />
        <path d="M338 182L330 132L310 120" stroke="#3A3A44" strokeWidth={3} fill="none" strokeLinecap="round" />
        <path d="M296 112L318 104L326 124L304 130Z" fill="#3A3A44" />
        <path d="M304 130L326 124" stroke="#FFF2C8" strokeWidth={2} />
        <Glow ids={ids} name="stand" cx={314} cy={130} rx={16} ry={8} />
        <path d="M304 130L326 124L338 182L266 184Z" fill="#FFE8B8" opacity={0.12} />
      </g>

      {/* 받아쓰기 공책(칸 공책) + 지우개 */}
      <g>
        <path d="M262 180L320 178L326 188L264 190Z" fill="#FBF8F0" />
        <g stroke="#E09A8A" strokeWidth={0.6}>
          <path d="M266 180.6L322 179M267 184L324 182.6M268 187.4L325 186" />
          <path d="M272 180.4l1 9M280 180.2l1 9M288 180l1 9.2M296 179.8l1 9.2M304 179.6l1 9.2M312 179.4l1 9.2" />
        </g>
        <path d="M273 182.4h4M281 182.2h4M289 182h3M274 185.8h4M282 185.6h4" stroke="#3A3440" strokeWidth={1} />
        <rect x={326} y={186} width={8} height={4} rx={1} fill="#F2F2EE" />
        <rect x={326} y={186} width={3} height={4} rx={0.6} fill="#5EA0D8" />
      </g>

      {/* 아이 — 의자에 앉아 받아쓰기(뒷모습, 초록 잠옷) */}
      <g>
        {/* 몸통 */}
        <path d="M242 210L244 160Q246 140 262 136Q276 134 286 140Q296 148 296 166L298 210Z" fill={ids.url('pj')} />
        <path d="M270 138V210" stroke={KID.pjShade} strokeWidth={1} opacity={0.5} />
        {/* 잠옷 무늬(작은 별) */}
        <g fill={KID.pjLit} opacity={0.8}>
          <circle cx={256} cy={160} r={1.4} />
          <circle cx={282} cy={154} r={1.2} />
          <circle cx={262} cy={186} r={1.4} />
          <circle cx={288} cy={178} r={1.2} />
          <circle cx={250} cy={196} r={1.2} />
        </g>
        {/* 왼팔(보는 쪽 왼쪽) — 공책을 누름 */}
        <path d="M248 146Q240 156 242 172L246 182L254 180L252 160Z" fill={KID.pjShade} />
        {/* 오른팔 — 식탁 위로, 연필 쥔 손 */}
        <path d="M288 144Q300 150 302 166L300 178L290 180L290 162Z" fill={KID.pj} />
        <path d="M290 146Q302 152 302 166" stroke={KID.pjLit} strokeWidth={1.4} fill="none" />
        <path d="M290 176q4 -4 10 -2l2 6q-6 3 -12 0z" fill={KIDSKIN.c} />
        <Finger x={300} y={176} a={56} l1={3} l2={2.4} bend={40} w={2.2} t={KIDSKIN} />
        {/* 연필 */}
        <path d="M296 182L306 170" stroke="#F2C232" strokeWidth={2} strokeLinecap="round" />
        <path d="M306 170l2 -2.4" stroke="#E68A8A" strokeWidth={2} strokeLinecap="round" />
        <path d="M296 182l-1.4 1.6" stroke="#3A3440" strokeWidth={1.2} strokeLinecap="round" />
        {/* 스탠드 쪽(오른쪽) 따뜻한 테두리 */}
        <path d="M286 140Q296 148 296 166L298 196" stroke="#FFE2A8" strokeWidth={1.4} fill="none" opacity={0.85} />
        {/* 목 · 뒤통수(동그란 단발) */}
        <path d="M264 128h12v10h-12z" fill={KIDSKIN.shade} />
        <path d="M256 116Q254 98 270 96Q286 98 284 116Q284 126 280 132Q270 134 260 132Q256 126 256 116Z" fill={KID.hair} />
        <path d="M260 131q1 -4 0 -6M280 131q-1 -4 0 -6M270 133v-4" stroke="#241C1A" strokeWidth={0.9} fill="none" />
        <path d="M262 104q6 -6 14 -4M272 98q8 2 10 10" stroke={KID.hairLit} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <path d="M268 96q-1 -4 2 -6q-1 3 1 6" stroke={KID.hair} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <path d="M278 100q6 4 6 14" stroke="#FFD9A0" strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.8} />
      </g>

      {/* 앞 — 아이 의자 등받이(나무, 등을 가림) */}
      <g>
        <path d="M238 176h64q5 0 5 5v8q0 5 -5 5h-64q-5 0 -5 -5v-8q0 -5 5 -5z" fill="#B98A58" />
        <path d="M240 178h60" stroke="#E2B984" strokeWidth={1.4} />
        <path d="M296 178q6 2 6 8" stroke="#FFE2A8" strokeWidth={1.2} fill="none" opacity={0.8} />
        <path d="M252 194v26M270 194v26M288 194v26" stroke="#A87A4C" strokeWidth={4} />
        <path d="M240 194v106M300 194v106" stroke="#9A6E44" strokeWidth={5} />
        <path d="M234 218h72v8h-72z" fill="#A87A4C" />
        <path d="M246 252h48" stroke="#9A6E44" strokeWidth={3} />
      </g>

      </g>

      <Vignette ids={ids} />
    </>
  );
}
