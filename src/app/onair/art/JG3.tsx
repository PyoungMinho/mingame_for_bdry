/**
 * b4-s11 11:00 — 임원 보고 자료 반려. 임원실, 통유리 창으로 드는 오전의 찬 흰빛(뒤에서, 역광).
 * 구도: 뒤 = 통유리 창(옅은 늦가을 하늘, 먼 빌딩, 창 아래 노란 가로수 끝),
 * 가운데 = 넓고 짙은 책상, 건너편 임원의 어깨(짙은 정장, 얼굴은 보고서 뒤에 가려 화면 밖), 펜을 쥔 오른손, 찻잔과 김,
 * 앞 = 정과장이 두 손(남색 재킷 소매)으로 받아 든 보고서 — 글줄 위에 빨간 줄 세 개, 동그라미 하나, 붉은 도장 자국.
 * 엄지는 종이 앞면, 나머지 손가락은 종이 뒤. 빛은 창에서 앞으로, 종이 가장자리가 밝게 빛난다.
 * 움직임: 찻잔 김.
 */
import { useArtIds } from './palette';
import { J, JG } from './palette.jung';
import { Glow, GlowDef, Lines, Steam, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, type SkinTone } from './parts.jung';

const T = J.s3;
/** 정과장 손(찬 흰빛, 종이 그늘) */
const SKIN: SkinTone = { c: '#EBC4A6', shade: '#C49C82', nail: '#F8E4D6', line: '#9E7A64' };
/** 임원 손(책상 위, 창빛을 받음) */
const BOSS: SkinTone = { c: '#E2B898', shade: '#B48A6E', nail: '#F4DCCB', line: '#8E6A54' };
const SUIT = { c: '#2A2C34', lit: '#5A606E', shade: '#1A1B22' };

/** 종이 왼쪽 가장자리를 쥔 왼손 — 엄지는 앞면, 네 손가락은 손등 쪽 마디에서 종이 가장자리 뒤로 사라짐 */
function HoldHand({ sleeve }: { sleeve: string }) {
  const fy = [160, 166.6, 173.2, 179.8];
  return (
    <g>
      {/* 소매 */}
      <path d="M26 300L66 210Q74 198 88 200L110 214L78 300Z" fill={sleeve} />
      <path d="M66 210Q74 198 88 200" stroke="#7A8CB8" strokeWidth={1.4} fill="none" />
      <path d="M42 300L72 228" stroke={JG.navyShade} strokeWidth={1.2} opacity={0.6} />
      {/* 셔츠 소맷부리 */}
      <path d="M70 206l18 -8l10 10l-18 9z" fill="#EEF0F2" />
      <path d="M70 206l18 -8" stroke="#FFFFFF" strokeWidth={1} />
      {/* 손등(바깥 날) — 손목에서 손가락 뿌리 마디까지 */}
      <path d="M80 206Q78 186 84 170Q88 158 96 157L98 205Q90 210 80 206Z" fill={SKIN.shade} />
      <path d="M81 202Q80 186 85 172Q88 162 94 159" stroke={SKIN.c} strokeWidth={2.2} fill="none" opacity={0.8} />
      <path d="M86 190q4 -10 8 -24" stroke={SKIN.line} strokeWidth={0.6} fill="none" opacity={0.45} />
      {/* 네 손가락 — 손등 마디에서 종이 가장자리(x≈104)까지, 그 뒤는 종이에 가려짐 */}
      {fy.map((y, i) => (
        <g key={i}>
          <path d={`M95 ${y + 0.3}Q99 ${y - 0.4} ${105 - i * 0.2} ${y + 0.4}V${y + 6}Q99 ${y + 6.8} 95 ${y + 6}Q91.4 ${y + 3.1} 95 ${y + 0.3}Z`} fill={SKIN.c} />
          <path d={`M${102 - i * 0.2} ${y + 0.4}H${105 - i * 0.2}V${y + 6}H${102 - i * 0.2}Z`} fill={SKIN.shade} opacity={0.7} />
          <path d={`M94 ${y + 6.2}H${105 - i * 0.2}`} stroke={SKIN.line} strokeWidth={0.6} opacity={0.7} />
          {/* 손가락 뿌리 마디(둥근 밝은 면) */}
          <ellipse cx={94.6} cy={y + 3} rx={2} ry={2.4} fill={SKIN.nail} opacity={0.55} />
          {/* 둘째 마디 주름 */}
          <path d={`M101 ${y + 1.4}q-1 1.7 0 3.4`} stroke={SKIN.line} strokeWidth={0.5} fill="none" opacity={0.6} />
        </g>
      ))}
      {/* 엄지 두덩 + 엄지 — 종이 앞면 위, 손톱이 보임 */}
      <path d="M90 208Q94 196 104 190L112 196Q108 208 98 212Z" fill={SKIN.c} />
      <path d="M92 207Q96 198 104 193" stroke="#FFF0E2" strokeWidth={1} fill="none" opacity={0.7} />
      <Finger x={106} y={194} a={26} l1={8.4} l2={7} bend={14} w={5.4} t={SKIN} />
      {/* 엄지가 종이를 눌러 생긴 옅은 그늘 */}
      <path d="M112 196q6 -6 8 -16" stroke="#9AA4B4" strokeWidth={1.4} fill="none" opacity={0.3} />
    </g>
  );
}

export function JG3Art() {
  const ids = useArtIds('jg3');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.7, '#DCE6EE'], [1, T.skyBot]]} />
        <VGrad ids={ids} name="desk" stops={[[0, T.deskLit], [0.25, T.desk], [1, '#3A2C24']]} />
        <VGrad ids={ids} name="paper" x2="0.3" y2="1" stops={[[0, '#FFFFFF'], [0.5, '#F2F4F6'], [1, '#DCE0E6']]} />
        <VGrad ids={ids} name="sleeveL" x2="1" y2="0" stops={[[0, JG.navyShade], [0.6, JG.navy], [1, JG.navyLit]]} />
        <VGrad ids={ids} name="sleeveR" x2="1" y2="0" stops={[[0, JG.navyLit], [0.4, JG.navy], [1, JG.navyShade]]} />
        <GlowDef ids={ids} name="win" color="#FFFFFF" core={0.8} mid={0.3} />
        <VignetteDef ids={ids} color="#2A3240" o={0.5} />
      </defs>

      {/* 뒤 — 통유리 창 */}
      <rect width={400} height={300} fill={ids.url('sky')} />
      <g fill="#FFFFFF" opacity={0.7}>
        <path d="M40 40q4 -10 18 -8q8 -8 20 -2q12 0 12 10z" />
        <path d="M262 26q3 -8 14 -6q6 -6 14 -1q10 0 10 7z" opacity={0.7} />
      </g>
      {/* 먼 빌딩 */}
      <path d="M0 150V96h22v-14h26v20h20V74h30v40h24V92h34v58Z" fill="#B6C4D2" />
      <path d="M232 150V84h28V66h36v30h22v-18h30v32h26V88h26v62Z" fill="#AEBDCC" />
      <g fill="#DDE6EE" opacity={0.8}>
        <path d="M74 80h4v4h-4zM84 80h4v4h-4zM74 90h4v4h-4zM84 90h4v4h-4zM74 100h4v4h-4zM262 74h4v4h-4zM272 74h4v4h-4zM262 84h4v4h-4zM272 84h4v4h-4zM262 94h4v4h-4zM352 98h4v4h-4zM362 98h4v4h-4z" />
      </g>
      {/* 창 아래 노란 가로수 끝 */}
      <g>
        <circle cx={20} cy={170} r={28} fill={J.s4.gingko} />
        <circle cx={62} cy={162} r={22} fill={J.s4.gingkoLit} />
        <circle cx={104} cy={172} r={26} fill={J.s4.gingko} />
        <circle cx={300} cy={168} r={26} fill={J.s4.gingko} />
        <circle cx={346} cy={160} r={24} fill={J.s4.gingkoLit} />
        <circle cx={390} cy={170} r={26} fill={J.s4.gingko} />
        <g fill={J.s4.gingkoShade} opacity={0.5}>
          <circle cx={30} cy={178} r={8} />
          <circle cx={110} cy={182} r={9} />
          <circle cx={310} cy={180} r={8} />
          <circle cx={380} cy={182} r={9} />
        </g>
        <g fill="#FFF0B0" opacity={0.8}>
          <circle cx={56} cy={152} r={2.4} />
          <circle cx={340} cy={150} r={2.4} />
          <circle cx={96} cy={156} r={2} />
        </g>
      </g>
      {/* 창이 흰빛을 뿜음 */}
      <Glow ids={ids} name="win" cx={200} cy={90} rx={240} ry={110} o={0.55} />
      {/* 창틀(얇은 세로대) */}
      <path d="M0 0H400V6H0Z" fill="#9AA6B2" />
      <path d="M34 0v178M136 0v178M264 0v178M366 0v178" stroke="#8E9AA8" strokeWidth={3} />
      <path d="M35.6 0v178M137.6 0v178M265.6 0v178M367.6 0v178" stroke="#F4F8FB" strokeWidth={0.8} opacity={0.8} />
      <path d="M40 8L80 8L44 70Z" fill="#FFFFFF" opacity={0.2} />
      <path d="M270 8L300 8L272 56Z" fill="#FFFFFF" opacity={0.18} />

      {/* 가운데 — 건너편 임원(짙은 정장의 어깨, 얼굴은 보고서 뒤) */}
      <g>
        {/* 높은 의자 등받이 */}
        <path d="M96 176V70Q96 56 112 54H228Q244 56 244 70V176Z" fill="#3A3A44" />
        <path d="M98 72Q98 58 112 56H228" stroke="#7A8090" strokeWidth={1.4} fill="none" />
        {/* 어깨 · 몸통 */}
        <path d="M70 180Q70 136 92 124Q112 114 140 112H200Q228 114 248 124Q270 136 272 180Z" fill={SUIT.c} />
        <path d="M72 176Q72 138 92 126Q110 116 132 113" stroke={SUIT.lit} strokeWidth={2} fill="none" />
        <path d="M208 113Q232 116 250 126" stroke={SUIT.lit} strokeWidth={1.8} fill="none" />
        {/* 어깨 솔기 · 옷깃 끝(종이 양옆으로) */}
        <path d="M92 126q6 20 4 50M248 126q-6 20 -4 50" stroke={SUIT.shade} strokeWidth={1.2} fill="none" />
        <path d="M100 120L110 176" stroke={SUIT.shade} strokeWidth={1.4} />
        {/* 오른팔 — 책상 위 펜 쥔 손으로 */}
        <path d="M244 124Q278 130 296 156L318 184L300 194L280 168Q258 150 236 140Z" fill={SUIT.c} />
        <path d="M250 126Q278 132 296 156L318 184" stroke={SUIT.lit} strokeWidth={1.6} fill="none" />
        {/* 왼팔 — 책상 위에 얹음(왼쪽) */}
        <path d="M94 128Q74 138 70 160L64 190L84 194L90 168Q96 150 104 140Z" fill={SUIT.c} />
        <path d="M70 160L64 190" stroke={SUIT.lit} strokeWidth={1.4} />
      </g>

      {/* 책상 */}
      <path d="M0 176H400V214H0Z" fill={ids.url('desk')} />
      <path d="M0 176H400" stroke="#C9B4A4" strokeWidth={1.4} />
      {/* 책상에 비친 창 */}
      <path d="M40 178H130L124 190H34Z" fill="#FFFFFF" opacity={0.18} />
      <path d="M268 178H362L356 190H262Z" fill="#FFFFFF" opacity={0.18} />
      <path d="M0 214H400V222H0Z" fill="#2A201C" />
      <path d="M0 222H400V300H0Z" fill="#3E342E" />
      <path d="M0 222H400V230H0Z" fill="#000" opacity={0.2} />
      {/* 책상 위 — 서류철 */}
      <path d="M44 196l38 -10l20 6l-38 10z" fill="#5A6E8A" />
      <path d="M44 196l38 -10l20 6" stroke="#9AB0CC" strokeWidth={1} fill="none" />

      {/* 찻잔 + 받침 + 김 */}
      <g transform="translate(-60 0)">
        <ellipse cx={346} cy={200} rx={20} ry={5} fill="#000" opacity={0.18} />
        <ellipse cx={344} cy={197} rx={19} ry={4.6} fill="#F2F4F6" />
        <ellipse cx={344} cy={196} rx={14} ry={3} fill="#D6DCE2" />
        <path d="M332 182h24l-2 12q-10 4 -20 0z" fill="#FFFFFF" />
        <path d="M346 182h10l-2 12q-4 1.6 -8 1.6z" fill="#C9D0D8" />
        <ellipse cx={344} cy={182} rx={12} ry={2.6} fill="#F8FAFC" />
        <ellipse cx={344} cy={182.4} rx={10} ry={1.8} fill="#B9864A" />
        <path d="M356 185q6 0 5 5q-1 3 -6 3" stroke="#D6DCE2" strokeWidth={1.8} fill="none" />
        <path d="M332 183l1 10" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.8} />
      </g>
      <Steam x={284} y={178} s={0.85} c="#FFFFFF" o={0.75} />

      {/* 임원의 오른손 — 펜을 쥐고 책상에 얹음(손등이 창빛을 받음) */}
      <g transform="translate(22 0)">
        {/* 셔츠 소맷부리 + 커프스 */}
        <path d="M292 182l28 -2l2 10l-28 3z" fill="#F2F4F6" />
        <rect x={306} y={184} width={4} height={3} rx={0.8} fill="#B9C2CC" />
        {/* 펜(검은 몸통, 금빛 고리, 끝은 왼쪽 아래) */}
        <path d="M300 182L270 204" stroke="#16161C" strokeWidth={3.4} strokeLinecap="round" />
        <path d="M289 190l-3 2.2" stroke="#D9B66A" strokeWidth={3.6} />
        <path d="M270 204l-4 3" stroke="#C9A14E" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M298 182l-26 19" stroke="#6A6A78" strokeWidth={0.8} />
        {/* 손등 */}
        <path d="M290 186Q282 186 278 192Q276 198 282 200Q292 202 300 198Q306 194 304 188Z" fill={BOSS.c} />
        <path d="M282 200Q292 202 300 198" stroke={BOSS.shade} strokeWidth={1.8} fill="none" />
        <path d="M284 188q8 -2 16 0" stroke="#FFF2E6" strokeWidth={1} fill="none" />
        {/* 펜을 쥔 엄지 · 검지 · 중지, 아래로 말린 약지 · 새끼 */}
        <Finger x={281} y={192} a={232} l1={4.4} l2={3.6} bend={-10} w={2.8} t={BOSS} />
        <Finger x={283} y={196} a={222} l1={4.6} l2={3.8} bend={-24} w={2.8} t={BOSS} />
        <Finger x={287} y={199} a={200} l1={3.8} l2={3} bend={-50} w={2.6} t={BOSS} shadeSide={-1} />
        <Finger x={292} y={200} a={190} l1={3.2} l2={2.6} bend={-60} w={2.4} t={BOSS} shadeSide={-1} />
        <Finger x={286} y={188} a={244} l1={4} l2={3.4} bend={6} w={3} t={BOSS} />
      </g>

      {/* 앞 — 받아 든 보고서(살짝 기울고 아래로 휘어짐) */}
      <g transform="rotate(-3 170 150)">
        {/* 뒷장(한 장 더 겹침) */}
        <path d="M106 36L240 34L244 246L110 250Z" fill="#C9CED6" />
        {/* 종이 */}
        <path d="M102 32Q170 26 238 30L240 242Q172 236 104 244Z" fill={ids.url('paper')} />
        <path d="M102 32Q170 26 238 30" stroke="#FFFFFF" strokeWidth={1.6} fill="none" />
        <path d="M238 30L240 242" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.8} />
        {/* 제목줄 · 굵은 머리띠 */}
        <path d="M116 44H224V50H116Z" fill="#2E3A56" />
        <path d="M116 58H196" stroke="#5A6478" strokeWidth={3} strokeLinecap="round" />
        <path d="M116 66H224" stroke="#C9CED6" strokeWidth={0.8} />
        {/* 본문 글줄 */}
        <Lines x={116} y={78} w={104} rows={5} gap={7} th={1.8} c="#8A93A6" o={0.9} />
        {/* 작은 막대그래프 상자 */}
        <path d="M116 120H170V156H116Z" fill="#EEF1F5" stroke="#C3CAD4" strokeWidth={0.8} />
        <path d="M124 150v-10M134 150v-18M144 150v-14M154 150v-24M162 150v-8" stroke="#6E86AE" strokeWidth={5} />
        <path d="M120 150h46" stroke="#8A93A6" strokeWidth={0.8} />
        <Lines x={178} y={124} w={44} rows={4} gap={7} th={1.6} c="#8A93A6" o={0.9} />
        <Lines x={116} y={170} w={104} rows={4} gap={7} th={1.8} c="#8A93A6" o={0.9} />
        <Lines x={116} y={206} w={70} rows={2} gap={7} th={1.6} c="#A9B0BE" o={0.9} />

        {/* 빨간 펜 — 그은 줄 셋 · 동그라미 · 물음표 대신 갈고리 */}
        <g stroke={'#D8332E'} strokeLinecap="round" fill="none">
          <path d="M112 86Q160 80 226 88" strokeWidth={2.4} />
          <path d="M114 100Q150 94 210 100" strokeWidth={2.2} />
          <path d="M112 178Q170 172 226 182" strokeWidth={2.4} />
          <path d="M150 116q-18 -2 -20 10q-2 26 26 24q24 -2 20 -22q-4 -14 -24 -10" strokeWidth={1.8} />
          <path d="M226 136l8 -6M226 144l10 0" strokeWidth={1.6} />
        </g>
        {/* 붉은 도장 자국(원형, 글자 없이) */}
        <g transform="translate(206 218) rotate(-12)" opacity={0.85}>
          <circle cx={0} cy={0} r={13} fill="none" stroke="#D8332E" strokeWidth={2.4} />
          <circle cx={0} cy={0} r={9} fill="none" stroke="#D8332E" strokeWidth={1} />
          <path d="M-5 -3h10M-5 1h10M-3 5h6" stroke="#D8332E" strokeWidth={1.6} strokeLinecap="round" />
          <path d="M8 -12l3 -2" stroke="#D8332E" strokeWidth={1} opacity={0.6} />
        </g>
        {/* 손에 쥔 쪽 종이 그늘 */}
        <path d="M104 150Q114 160 112 196L104 200Z" fill="#AEB6C2" opacity={0.4} />
        <path d="M238 150Q228 160 230 196L240 200Z" fill="#AEB6C2" opacity={0.4} />
      </g>

      {/* 앞 — 정과장의 두 손(남색 재킷 소매가 아래 모서리에서). 오른손은 왼손을 뒤집어 그림 */}
      <HoldHand sleeve={ids.url('sleeveL')} />
      <g transform="translate(348 0) scale(-1 1)">
        <HoldHand sleeve={ids.url('sleeveL')} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
