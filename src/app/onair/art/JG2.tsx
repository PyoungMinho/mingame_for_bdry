/**
 * b4-s10 08:20 — 등원 전쟁 양말 한 짝. 아침 현관, 열린 문으로 들어오는 볕(가운데 뒤)이 바닥에 길게.
 * 구도: 뒤 = 활짝 연 현관문 너머 — 노란 통학 버스 옆면(창·깜빡이), 그 위로 노란 은행나무 끝과 맑은 하늘,
 * 가운데 = 왼쪽 낮은 신발장(위 서랍을 빼고 트렌치코트 소매의 손이 안을 뒤짐), 그 위 벽시계 08:20,
 * 현관 바닥에 흩어진 신발과 내려놓은 노란 책가방,
 * 앞 = 오른쪽 가까이 선 아이의 두 다리(무릎 아래) — 왼발은 흰 양말, 오른발은 맨발(발가락을 오므림).
 * 빛은 문에서 앞쪽으로, 그림자는 보는 쪽으로 길게.
 * 움직임: 시계 초침, 문밖 버스 깜빡이.
 */
import { useArtIds } from './palette';
import { J, JG, KID } from './palette.jung';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, Leaf, type SkinTone } from './parts.jung';

const T = J.s2;
const SKIN: SkinTone = { c: '#EDC3A0', shade: '#C99A7A', nail: '#FBE4D2', line: '#A87A5E' };
/** 아이 다리(역광, 볕 쪽 테두리) */
const LEG = { c: '#EEC2A2', shade: '#C9977A', deep: '#A87A60', lit: '#FFE6CC' };

export function JG2Art() {
  const ids = useArtIds('jg2');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" x2="1" y2="0" stops={[[0, T.wallShade], [0.5, T.wall], [1, '#DCD2C2']]} />
        <VGrad ids={ids} name="floor" stops={[[0, '#CFC8BC'], [1, T.tileShade]]} />
        <VGrad ids={ids} name="out" stops={[[0, '#A9CCEC'], [1, '#EAF2F6']]} />
        <VGrad ids={ids} name="bus" stops={[[0, '#FFD23E'], [1, '#E9AE1A']]} />
        <VGrad ids={ids} name="sun" x2="0" y2="1" stops={[[0, T.sun, 0.75], [1, T.sun, 0.05]]} />
        <VGrad ids={ids} name="cab" x2="1" y2="0" stops={[[0, '#B28E68'], [1, T.wood]]} />
        <VGrad ids={ids} name="legL" x2="1" y2="0" stops={[[0, LEG.lit], [0.22, LEG.c], [1, LEG.shade]]} />
        <VGrad ids={ids} name="legR" x2="1" y2="0" stops={[[0, LEG.c], [1, LEG.deep]]} />
        <GlowDef ids={ids} name="door" color={T.sun} core={0.9} mid={0.4} />
        <VignetteDef ids={ids} color="#3A3026" o={0.5} />
      </defs>

      {/* 뒤 — 벽 */}
      <rect width={400} height={206} fill={ids.url('wall')} />
      <path d="M0 196H400V206H0Z" fill="#BFB4A2" />

      {/* 열린 현관문 너머 — 하늘 · 은행나무 끝 · 통학 버스 */}
      <path d="M156 36H244V206H156Z" fill="#5A5048" />
      <rect x={162} y={42} width={76} height={160} fill={ids.url('out')} />
      <g>
        <circle cx={172} cy={66} r={18} fill={J.s4.gingko} />
        <circle cx={194} cy={56} r={14} fill={J.s4.gingkoLit} />
        <circle cx={226} cy={68} r={20} fill={J.s4.gingko} />
        <circle cx={212} cy={80} r={12} fill={J.s4.gingkoShade} opacity={0.7} />
        <path d="M200 92V74" stroke="#7A6248" strokeWidth={2} />
        <g fill={J.s4.gingkoLit}>
          <circle cx={166} cy={58} r={2.4} />
          <circle cx={178} cy={52} r={2} />
          <circle cx={220} cy={56} r={2.6} />
          <circle cx={232} cy={62} r={2} />
          <circle cx={188} cy={46} r={1.8} />
        </g>
        <g fill={J.s4.gingkoShade} opacity={0.6}>
          <circle cx={170} cy={78} r={3} />
          <circle cx={232} cy={80} r={3.4} />
          <circle cx={196} cy={66} r={2.4} />
        </g>
      </g>
      {/* 버스 옆면 */}
      <path d="M162 96H238V178H162Z" fill={ids.url('bus')} />
      <path d="M162 96H238" stroke="#FFF0A0" strokeWidth={1.6} />
      <path d="M162 104H238V130H162Z" fill="#2A3444" />
      <path d="M182 104v26M206 104v26M230 104v26" stroke={J.s4.gingko} strokeWidth={3} />
      <path d="M166 106l10 0l-8 22h-2z M188 106l10 0l-8 22h-2z M210 106l10 0l-8 22h-2z" fill="#FFFFFF" opacity={0.22} />
      <path d="M162 146H238V152H162Z" fill="#2A2A30" />
      <path d="M162 152H238V178H162Z" fill="#E09E16" opacity={0.5} />
      {/* 깜빡이(옆면 아래) */}
      <rect x={174} y={156} width={9} height={5} rx={1.4} fill="#8A5A10" />
      <rect className="oap-art-jg-blinker" x={174} y={156} width={9} height={5} rx={1.4} fill="#FF8A1E" />
      <circle className="oap-art-jg-blinker" cx={178.5} cy={158.5} r={6} fill="#FFB24A" opacity={0.45} />
      <path d="M200 178a16 16 0 0 1 32 0z" fill="#1E1E24" />
      <circle cx={216} cy={182} r={11} fill="#26262C" />
      <circle cx={216} cy={182} r={4.6} fill="#9A9AA4" />
      <path d="M162 186H238V202H162Z" fill="#E4DCCC" />
      <path d="M162 186H238" stroke="#C9BFAE" strokeWidth={1.2} />
      <Glow ids={ids} name="door" cx={200} cy={150} rx={70} ry={90} o={0.55} />
      {/* 문틀 · 열린 문짝(오른쪽으로 젖혀짐) */}
      <path d="M156 36H244" stroke="#3E3630" strokeWidth={3} />
      <path d="M244 36L282 26V222L244 206Z" fill="#6E6258" />
      <path d="M248 40L278 32V214L248 202Z" fill="#7E7268" />
      <path d="M244 36L282 26" stroke="#FFF4DA" strokeWidth={1.2} opacity={0.7} />
      <path d="M270 120l6 -1v12l-6 1z" fill="#C9C0B4" />
      {/* 문턱 */}
      <path d="M150 204H250V210H150Z" fill="#8E8478" />
      <path d="M150 204H250" stroke="#FFF2D6" strokeWidth={1.2} />

      {/* 벽시계 08:20 — 신발장 위 */}
      <g transform="translate(110 58)">
        <circle cx={1.6} cy={2} r={19} fill="#3A3026" opacity={0.18} />
        <circle cx={0} cy={0} r={19} fill="#F4F0E8" />
        <circle cx={0} cy={0} r={19} fill="none" stroke="#5A4E44" strokeWidth={2.6} />
        <path d="M-15 -6a16 16 0 0 1 10 -10" stroke="#FFFFFF" strokeWidth={1.4} fill="none" />
        <g stroke="#3A3440" strokeWidth={1.4} strokeLinecap="round">
          <path d="M0 -15v3M0 15v-3M15 0h-3M-15 0h3" />
        </g>
        <g stroke="#8A8494" strokeWidth={0.8}>
          <path d="M7.5 -13l-0.8 1.4M13 -7.5l-1.4 0.8M13 7.5l-1.4 -0.8M7.5 13l-0.8 -1.4M-7.5 13l0.8 -1.4M-13 7.5l1.4 -0.8M-13 -7.5l1.4 0.8M-7.5 -13l0.8 1.4" />
        </g>
        {/* 8시 20분: 시침(8과 9 사이 조금 지남), 분침(4) */}
        <path d="M0 0L-8 -3.2" stroke="#1E1A24" strokeWidth={2.4} strokeLinecap="round" />
        <path d="M0 0L10.8 6.2" stroke="#1E1A24" strokeWidth={1.6} strokeLinecap="round" />
        <g className="oap-art-jg-tick">
          <path d="M0 3L0 -13" stroke="#D9443A" strokeWidth={0.8} strokeLinecap="round" />
        </g>
        <circle cx={0} cy={0} r={1.5} fill="#1E1A24" />
      </g>

      {/* 가운데 — 낮은 신발장(위 서랍을 빼 둠) */}
      <path d="M150 214L156 216L150 220Z" fill="#000" opacity={0.1} />
      <g>
        <path d="M60 102H152V212H60Z" fill={ids.url('cab')} />
        <path d="M56 96H156V104H56Z" fill="#D9B78E" />
        <path d="M56 96H156" stroke="#F2DEC0" strokeWidth={1.2} />
        <path d="M60 104H152V108H60Z" fill="#7A5A3E" opacity={0.4} />
        {/* 아래 문짝 두 개 */}
        <path d="M64 140H104V208H64ZM108 140H148V208H108Z" fill="#C49C70" />
        <path d="M64 140H104V208H64ZM108 140H148V208H108Z" fill="none" stroke="#9C7A56" strokeWidth={1} />
        <path d="M98 168v12M114 168v12" stroke="#7A6250" strokeWidth={2} strokeLinecap="round" />
        <path d="M148 104V212" stroke="#FFF0D0" strokeWidth={1.4} opacity={0.6} />
        {/* 빼낸 위 서랍 — 앞판이 앞으로 나옴 */}
        <path d="M62 106H150L154 120H58Z" fill="#5E4632" />
        <path d="M66 108h80l3 12h-86z" fill="#3E2E24" />
        {/* 서랍 안 — 구둣주걱 · 마스크 상자 · 테이프 */}
        <path d="M130 116l14 -10" stroke="#C94A3E" strokeWidth={3} strokeLinecap="round" />
        <path d="M74 118v-6h14v6z" fill="#EAF2F8" />
        <path d="M76 112h10" stroke="#9AB8D6" strokeWidth={1.2} />
        <ellipse cx={120} cy={116} rx={5} ry={2.4} fill="#A8C46A" />
        {/* 신발장 위 — 열쇠 그릇 · 작은 화분 */}
        <ellipse cx={74} cy={95} rx={9} ry={2.4} fill="#E8E0D2" />
        <path d="M72 93l4 -3l3 3" stroke="#B9A06A" strokeWidth={1.2} fill="none" />
        <path d="M136 96l-2 -9h12l-2 9z" fill="#B86A4E" />
        <path d="M140 87c-4 -6 -2 -10 0 -12c2 4 2 8 0 12zM140 87c2 -6 6 -8 8 -8c0 4 -4 7 -8 8z" fill="#5E7A4A" />
      </g>

      {/* 트렌치코트 소매 + 서랍 속을 뒤지는 손(손끝은 서랍 앞판에 가려짐) */}
      <g>
        {/* 소매 — 왼쪽 밖에서 비스듬히 */}
        <path d="M0 80Q36 84 70 92L92 96L90 112L68 112Q30 108 0 112Z" fill={JG.trench} />
        <path d="M0 80Q36 84 70 92L92 96" stroke={JG.trenchLit} strokeWidth={1.6} fill="none" />
        <path d="M0 110Q30 106 68 112L90 112" stroke={JG.trenchShade} strokeWidth={2.4} fill="none" />
        {/* 소매끈 · 단추(트렌치 디테일) */}
        <path d="M66 91l7 1.4l-2 19l-7 -0.4z" fill={JG.trenchShade} />
        <circle cx={69.6} cy={98} r={1.7} fill="#5A4636" />
        <path d="M66 91l7 1.4" stroke={JG.trenchLit} strokeWidth={0.8} />
        {/* 셔츠 소맷부리 */}
        <path d="M88 96l5 1l-1 14.6l-5 -0.2z" fill="#F2F2EE" />
        {/* 손 — 손등이 보이고, 손가락이 아래로 서랍 속에 */}
        <g transform="translate(92 98)">
          <path d="M0 0Q8 -1 14 3L17 12Q9 16 0 14Z" fill={SKIN.c} />
          <path d="M2 13Q10 14 16 10.6" stroke={SKIN.shade} strokeWidth={2} fill="none" />
          <path d="M3 1.4Q9 0.4 13 3.4" stroke="#FFF0E0" strokeWidth={1} fill="none" />
          <path d="M4 4.4l9 1.8M4 7.6l10 1.4" stroke={SKIN.line} strokeWidth={0.45} opacity={0.4} />
          <Finger x={14.6} y={4} a={160} l1={5} l2={4} bend={10} w={2.8} t={SKIN} shadeSide={-1} />
          <Finger x={15.6} y={6.8} a={168} l1={5.6} l2={4.2} bend={8} w={3} t={SKIN} shadeSide={-1} />
          <Finger x={16} y={9.6} a={176} l1={5.4} l2={4} bend={6} w={3} t={SKIN} shadeSide={-1} />
          <Finger x={15.4} y={12.2} a={186} l1={4.6} l2={3.6} bend={4} w={2.8} t={SKIN} shadeSide={-1} />
          <Finger x={3} y={13} a={200} l1={4.2} l2={3.4} bend={-8} w={3.2} t={SKIN} shadeSide={1} />
        </g>
      </g>
      {/* 빼낸 서랍 앞판(손끝을 가림) */}
      <path d="M56 118H156V138H56Z" fill="#D2AC80" />
      <path d="M56 118H156" stroke="#F4DEC0" strokeWidth={1.2} />
      <path d="M56 138H156" stroke="#9C7A56" strokeWidth={1} />
      <path d="M114 128h16" stroke="#7A6250" strokeWidth={2.2} strokeLinecap="round" />
      <path d="M58 140H154L150 144H62Z" fill="#3A2A20" opacity={0.25} />

      {/* 현관 바닥(타일) */}
      <path d="M0 206H400V300H0Z" fill={ids.url('floor')} />
      <g stroke="#A9A298" strokeWidth={1} opacity={0.7}>
        <path d="M0 222H400M0 246H400M0 278H400" />
        <path d="M150 206L120 300M200 206V300M250 206L282 300M100 206L40 300M300 206L360 300" />
      </g>
      {/* 문에서 들어온 볕 — 바닥에 앞으로 길게 */}
      <path d="M158 208H242L330 300H70Z" fill={ids.url('sun')} />

      {/* 신발들 — 그림자는 앞(아래)쪽으로 */}
      <g>
        {/* 어른 구두 한 켤레(왼쪽) */}
        <path d="M76 236l22 0l4 10l-28 0z" fill="#000" opacity={0.12} />
        <path d="M74 232q0 -8 10 -8h10q10 0 12 6l2 4q0 3 -3 3h-28q-3 0 -3 -3z" fill="#2A2228" />
        <path d="M78 226q8 -3 18 0" stroke="#6A5A60" strokeWidth={1.2} fill="none" />
        <path d="M108 224q0 -7 9 -7h9q9 0 11 5l2 4q0 3 -3 3h-25q-3 0 -3 -3z" fill="#2E262C" />
        <path d="M112 219q8 -3 16 0" stroke="#6A5A60" strokeWidth={1.2} fill="none" />
        {/* 아이 운동화 한 짝 뒤집힘(가운데 뒤) */}
        <path d="M206 218q2 -8 10 -8h10q6 0 8 6v4q-14 4 -28 0z" fill="#F4F4F0" />
        <path d="M206 220q14 4 28 0v3q-14 4 -28 0z" fill={KID.bag} />
        <path d="M212 212h12" stroke="#9AA6B4" strokeWidth={1.4} />
        {/* 슬리퍼(오른쪽 뒤) */}
        <ellipse cx={240} cy={238} rx={10} ry={4} fill="#9AB8C9" />
        <path d="M232 236q8 -6 16 0" stroke="#6A8EA2" strokeWidth={3} fill="none" />
      </g>

      {/* 내려놓은 노란 책가방 */}
      <g>
        <path d="M150 250L206 250L226 264L162 266Z" fill="#5A4A3A" opacity={0.25} />
        <path d="M150 220q0 -12 12 -12h30q12 0 12 12v28q0 4 -4 4h-46q-4 0 -4 -4z" fill={KID.bag} />
        <path d="M154 232h46v14q0 4 -4 4h-38q-4 0 -4 -4z" fill={KID.bagShade} />
        <path d="M154 232h46" stroke={KID.bagLit} strokeWidth={1.2} />
        <path d="M168 238h18" stroke={KID.bagDeep} strokeWidth={2} strokeLinecap="round" />
        <path d="M162 208q15 -14 30 0" stroke={KID.bagDeep} strokeWidth={3.4} fill="none" />
        <path d="M152 222q0 -10 10 -12" stroke="#FFF2B0" strokeWidth={1.6} fill="none" />
        <path d="M196 210q8 2 8 12" stroke="#FFF2B0" strokeWidth={1.4} fill="none" opacity={0.7} />
        {/* 반사띠 · 열쇠고리 */}
        <path d="M156 226h8" stroke="#E6EEF4" strokeWidth={2} strokeLinecap="round" />
        <circle cx={200} cy={226} r={3.4} fill="#7AB8E0" />
        <path d="M200 222.6v-6" stroke="#9A9AA4" strokeWidth={0.8} />
      </g>

      {/* 앞 — 아이의 두 다리(무릎 아래, 이쪽을 향해 안짱다리로 섬). 볕은 왼쪽 뒤(문)에서 */}
      <g transform="translate(-14 0)">
        {/* 그림자 — 앞(아래)으로 */}
        <path d="M246 248Q262 244 280 248L292 272Q268 278 250 272Z" fill="#4A4036" opacity={0.22} />
        <path d="M290 248Q306 244 324 248L338 272Q314 278 296 272Z" fill="#4A4036" opacity={0.2} />
        {/* 반바지 끝단 */}
        <path d="M232 0H336V62Q312 70 286 62Q260 70 234 62Z" fill="#3E5A86" />
        <path d="M234 62Q260 70 286 62Q312 70 336 62" stroke="#2C4268" strokeWidth={2.4} fill="none" />
        <path d="M286 0V62" stroke="#2C4268" strokeWidth={1.4} />
        <path d="M234 8V60" stroke="#6E8CB8" strokeWidth={1.4} />
        {/* 왼다리 — 흰 양말 */}
        <path d="M242 64Q240 90 244 112Q250 140 253 170Q255 192 256 206H278Q279 190 281 170Q285 138 284 110Q286 84 280 64Z" fill={ids.url('legL')} />
        {/* 무릎의 밴드 — 아이 다리임이 보이게 */}
        <g transform="translate(262 104) rotate(-18)">
          <rect x={-9} y={-3.6} width={18} height={7.2} rx={3.6} fill="#F2D2A8" />
          <rect x={-3.6} y={-2.6} width={7.2} height={5.2} rx={1} fill="#E6B888" />
          <g fill="#C99A6E">
            <circle cx={-6} cy={-1} r={0.5} />
            <circle cx={-6} cy={1.2} r={0.5} />
            <circle cx={6} cy={-1} r={0.5} />
            <circle cx={6} cy={1.2} r={0.5} />
          </g>
        </g>
                <path d="M243 70Q240 94 246 112Q253 136 255 166" stroke={LEG.lit} strokeWidth={1.6} fill="none" />
        {/* 양말 — 발목 고무단 + 이쪽을 향한 발(발끝이 조금 안쪽) */}
        <path d="M254 194Q254 190 258 190H278Q281 190 281 194V214Q286 222 288 232Q290 246 280 250Q266 254 254 250Q246 246 248 234Q250 222 254 214Z" fill={KID.sock} />
        <path d="M270 194H281V214Q286 222 288 232Q290 246 280 250Q274 252 268 252Q276 236 270 194Z" fill={KID.sockShade} opacity={0.6} />
        <path d="M254 194H281M254 198H281M254 202H281" stroke={KID.sockShade} strokeWidth={0.7} />
        <path d="M250 236Q252 222 256 214" stroke="#FFFFFF" strokeWidth={1.6} fill="none" />
        {/* 양말 발끝 회색 덧댐 */}
        <path d="M249 240Q262 236 288 240Q288 248 280 250Q266 254 254 250Q248 246 249 240Z" fill="#C9CCD4" />
        <path d="M252 250q14 3 28 0" stroke="#9A9284" strokeWidth={1} fill="none" />
        {/* 오른다리 — 맨발, 발가락을 오므림 */}
        <path d="M290 64Q288 90 292 112Q297 140 300 170Q302 192 302 210H322Q323 192 325 170Q329 138 328 110Q330 84 324 64Z" fill={ids.url('legR')} />
        <path d="M291 70Q288 94 294 112Q299 136 301 166" stroke={LEG.lit} strokeWidth={1.2} fill="none" opacity={0.7} />
        {/* 복사뼈 · 발등(이쪽을 향함) */}
        <ellipse cx={300.6} cy={208} rx={2.4} ry={3} fill={LEG.lit} opacity={0.8} />
        <path d="M300 206Q300 202 304 202H320Q324 204 324 210Q330 220 332 232Q334 244 326 248H300Q292 246 294 236Q296 220 300 210Z" fill={LEG.c} />
        <path d="M314 204Q324 204 324 210Q330 220 332 232Q334 244 326 248H316Q322 230 314 204Z" fill={LEG.shade} opacity={0.5} />
        <path d="M295 236Q297 220 301 210" stroke={LEG.lit} strokeWidth={1.4} fill="none" />
        <path d="M308 222q4 6 4 12M316 222q2 6 2 12" stroke={LEG.shade} strokeWidth={0.8} fill="none" opacity={0.5} />
        {/* 발가락 — 엄지가 안쪽(왼쪽), 오므려서 끝이 둥글게 */}
        <g>
          <ellipse cx={299} cy={247} rx={4.4} ry={3.8} fill={LEG.c} />
          <ellipse cx={306.6} cy={248.6} rx={3.2} ry={3} fill={LEG.c} />
          <ellipse cx={313} cy={249} rx={3} ry={2.8} fill={LEG.c} />
          <ellipse cx={319} cy={248.6} rx={2.8} ry={2.6} fill={LEG.shade} />
          <ellipse cx={324.4} cy={247.4} rx={2.4} ry={2.2} fill={LEG.shade} />
          <path d="M297.4 245.6h3.4M305.4 247.6h2.4M311.8 248h2.2M318 247.8h1.8M323.6 246.6h1.4" stroke="#FFF0E2" strokeWidth={1.4} strokeLinecap="round" />
          <path d="M303 250v-3M310 251v-3M316 251v-3M322 250v-2.6" stroke={LEG.deep} strokeWidth={0.6} />
        </g>
        <path d="M296 251q16 3 32 -1" stroke="#9A8270" strokeWidth={1} fill="none" />
      </g>

      {/* 볕 속 먼지 */}
      <g fill="#FFF6DC">
        <circle className="oap-art-twinkle" cx={186} cy={190} r={0.9} />
        <circle className="oap-art-twinkle oap-art-d2" cx={214} cy={222} r={0.8} />
        <circle className="oap-art-twinkle oap-art-d3" cx={198} cy={168} r={0.7} />
      </g>
      <Leaf x={232} y={226} s={0.8} r={30} c={J.s4.gingko} vein={J.s4.gingkoShade} />
      <Vignette ids={ids} />
    </>
  );
}
