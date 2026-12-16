/**
 * b4-s15 21:30 — 아이가 읽어 주는 동화책. 침대 머리맡, 주황 무드등(왼쪽 위 머리판 위)의 빛. 그림자는 오른쪽 아래로.
 * 구도: 정과장이 아이 옆에 나란히 누워 보는 눈높이.
 * 뒤 = 어두운 벽과 나무 머리판, 머리판 위 왼쪽의 달 모양 무드등, 벽에 번진 주황 빛,
 * 가운데 = 큰 베개, 베개 위 곰 인형, 아이의 머리카락 끝(얼굴은 책 뒤), 아이의 작은 두 손(초록 잠옷 소매)이 아래 모서리를 잡고
 * 펼쳐 든 그림책(왼쪽 쪽 = 큰 글자 줄, 오른쪽 쪽 = 달 아래 고래 그림),
 * 앞 = 이불, 화면 오른쪽 아래에서 들어온 정과장의 어깨와 팔(회색 카디건)과 이불 위에 힘을 뺀 손.
 * 움직임: 무드등 숨쉬기.
 */
import { useArtIds } from './palette';
import { J, JG, KID } from './palette.jung';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, type SkinTone } from './parts.jung';

const T = J.s7;
/** 아이 손(무드등 빛) */
const KIDSKIN: SkinTone = { c: '#F6C49A', shade: '#D49870', nail: '#FFE4CC', line: '#B07A58' };
/** 정과장 손(앞, 조금 그늘) */
const SKIN: SkinTone = { c: '#E8B48E', shade: '#BE8A6A', nail: '#F8D8C0', line: '#946A50' };

/** 책 왼쪽 아래 모서리 뒤의 작은 손 — 손바닥은 표지 뒤, 손가락은 위·바깥으로(가장자리 밖으로 끝만 나옴) */
function KidHandBehind({ x, y, dark }: { x: number; y: number; dark?: boolean }) {
  const t = dark ? { ...KIDSKIN, c: KIDSKIN.shade, shade: '#B47E5C' } : KIDSKIN;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-8 -10Q-2 -14 6 -10L8 4Q0 8 -8 4Z" fill={t.c} />
      <Finger x={-7} y={-9} a={-58} l1={5} l2={3.6} bend={-22} w={3.4} t={t} nail={false} />
      <Finger x={-7.6} y={-5.4} a={-70} l1={5.4} l2={3.8} bend={-20} w={3.4} t={t} nail={false} />
      <Finger x={-8} y={-1.8} a={-82} l1={4.8} l2={3.4} bend={-18} w={3.2} t={t} nail={false} />
      <Finger x={-8} y={1.4} a={-94} l1={3.8} l2={3} bend={-16} w={3} t={t} nail={false} />
    </g>
  );
}

export function JG7Art() {
  const ids = useArtIds('jg7');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" x2="1" y2="0" stops={[[0, '#7A4A3A'], [0.45, T.wall], [1, T.room]]} />
        <VGrad ids={ids} name="pillow" stops={[[0, T.pillow], [1, T.pillowShade]]} />
        <VGrad ids={ids} name="blanket" stops={[[0, '#D9A47A'], [1, '#9A6A52']]} />
        <VGrad ids={ids} name="pageL" x2="1" y2="0" stops={[[0, '#FFF4E0'], [0.9, '#F6E6CC'], [1, '#D9C2A2']]} />
        <VGrad ids={ids} name="pageR" x2="1" y2="0" stops={[[0, '#C8AE8E'], [0.1, '#EADAC0'], [1, '#D6C0A2']]} />
        <VGrad ids={ids} name="cardi" x2="0" y2="1" stops={[[0, JG.cardiganLit], [0.5, JG.cardigan], [1, JG.cardiganShade]]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.9} mid={0.36} />
        <GlowDef ids={ids} name="warm" color="#FFC27A" core={0.5} mid={0.18} />
        <VignetteDef ids={ids} color="#140A0C" o={0.72} />
      </defs>

      {/* 뒤 — 벽 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      {/* 무드등 빛이 벽에 번짐 */}
      <Glow ids={ids} name="lamp" cx={100} cy={40} rx={160} ry={110} className="oap-art-breathe" />
      {/* 벽에 붙인 작은 그림 */}
      <g transform="rotate(4 300 40)">
        <rect x={282} y={24} width={36} height={28} fill="#E8D2B8" opacity={0.75} />
        <path d="M288 46q8 -12 14 -4q6 -8 10 2" stroke="#6A8EB8" strokeWidth={1.4} fill="none" opacity={0.7} />
        <circle cx={308} cy={32} r={3.4} fill="#E8B04A" opacity={0.7} />
      </g>

      {/* 나무 머리판 */}
      <path d="M40 120V74Q40 58 58 56H342Q360 58 360 74V120Z" fill="#6A3E2C" />
      <path d="M44 74Q44 62 58 60H200" stroke="#FFB070" strokeWidth={1.6} fill="none" opacity={0.75} />
      <path d="M60 70H340V112H60Z" fill="#5A3424" opacity={0.6} />

      {/* 왼쪽 협탁 + 달 모양 무드등 */}
      <g>
        <path d="M0 118H76V300H0Z" fill="#4A2A22" />
        <path d="M0 118H78" stroke="#FFB070" strokeWidth={1.4} />
        <path d="M10 150h56v18h-56z" fill="#3A2018" opacity={0.6} />
        <path d="M32 159h12" stroke="#B07A50" strokeWidth={2} strokeLinecap="round" />
      </g>
      {/* 머리판 위 달 모양 무드등 */}
      <g transform="translate(38 -56)">
        <ellipse cx={56} cy={117} rx={14} ry={3} fill="#2A1612" opacity={0.6} />
        <path d="M50 116h12v-4h-12z" fill="#E8D2B8" />
        <Glow ids={ids} name="lamp" cx={56} cy={92} rx={40} ry={34} className="oap-art-breathe" />
        <path d="M66 92a17 17 0 1 1 -12 -18a13 13 0 1 0 12 18z" fill="#FFD9A0" />
        <path d="M44 84a13 13 0 0 1 6 -8" stroke="#FFF4DC" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <circle cx={50} cy={96} r={1.6} fill="#F2C07A" />
        <circle cx={46} cy={88} r={1} fill="#F2C07A" />
      </g>

      {/* 가운데 — 큰 베개 */}
      <path d="M62 178Q52 140 70 118Q120 108 200 108Q290 108 336 118Q356 140 346 178Q260 186 200 186Q130 186 62 178Z" fill={ids.url('pillow')} />
      <path d="M70 120Q120 110 200 110Q290 110 334 120" stroke="#FFE8D0" strokeWidth={1.6} fill="none" />
      <path d="M150 112q10 30 4 70M260 112q-8 30 0 70" stroke="#C99E84" strokeWidth={1.2} fill="none" opacity={0.5} />
      <Glow ids={ids} name="warm" cx={110} cy={130} rx={110} ry={50} />

      {/* 곰 인형(베개 왼쪽 위에 앉음) */}
      <g transform="translate(96 140)">
        <ellipse cx={4} cy={22} rx={20} ry={6} fill="#7A4A34" opacity={0.3} />
        <circle cx={-9} cy={-16} r={5.6} fill="#B5865E" />
        <circle cx={13} cy={-16} r={5.6} fill="#9C7050" />
        <circle cx={-9} cy={-16} r={2.8} fill="#E4C29A" />
        <circle cx={2} cy={-4} r={14} fill="#B5865E" />
        <ellipse cx={2} cy={2} rx={6.6} ry={4.6} fill="#E4C29A" />
        <circle cx={2} cy={0.4} r={1.7} fill="#3A2420" />
        <circle cx={-3.6} cy={-7} r={1.4} fill="#2A1A16" />
        <circle cx={7.6} cy={-7} r={1.4} fill="#2A1A16" />
        <path d="M-10 -10q4 -8 12 -9" stroke="#F2D2AA" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <ellipse cx={2} cy={18} rx={15} ry={9} fill="#A87A56" />
        <ellipse cx={-10} cy={12} rx={4} ry={6} fill="#B5865E" />
        <path d="M-6 26h-6M12 26h6" stroke="#9C7050" strokeWidth={5} strokeLinecap="round" />
      </g>

      {/* 아이의 머리카락 끝(얼굴은 책 뒤, 베개 위 — 책 왼쪽 가장자리 밖으로 뒷머리만) */}
      <path d="M112 176Q106 156 120 146Q128 142 134 146L132 180Q120 182 112 176Z" fill={KID.hair} />
      <path d="M116 160q4 -10 14 -12" stroke={KID.hairLit} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      <path d="M113 156q3 -8 10 -10" stroke="#FFB070" strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.85} />
      <path d="M118 150q-3 -4 0 -7q0 3 3 5" stroke={KID.hair} strokeWidth={1.4} fill="none" strokeLinecap="round" />

      {/* 앞 — 이불 */}
      <path d="M0 210Q100 194 200 200Q300 206 400 196V300H0Z" fill={ids.url('blanket')} />
      <path d="M0 210Q100 194 200 200Q300 206 400 196" stroke="#F2C8A0" strokeWidth={1.6} fill="none" />
      <g fill="#F4D6B4" opacity={0.3}>
        <circle cx={60} cy={236} r={3} />
        <circle cx={130} cy={262} r={3} />
        <circle cx={250} cy={244} r={3} />
        <circle cx={330} cy={270} r={3} />
        <circle cx={40} cy={280} r={3} />
        <circle cx={180} cy={232} r={2.4} />
      </g>
      <path d="M40 240q60 -10 120 0M220 236q60 -8 120 2" stroke="#8A5A44" strokeWidth={1} fill="none" opacity={0.5} />

      {/* 아이 팔(초록 잠옷 소매) + 책 뒤에 있는 두 손 — 책에 가려 손가락 끝(바깥 가장자리)과 손목만 보임 */}
      <path d="M128 214Q124 206 126 198L142 198Q144 206 148 214Z" fill={KID.pj} />
      <path d="M128 212Q125 205 127 199" stroke={KID.pjLit} strokeWidth={1.2} fill="none" />
      <path d="M124 200q10 -4 20 -1l-1 5q-9 -2 -18 0z" fill={KID.pjDeep} />
      <path d="M292 214Q296 206 294 198L278 198Q276 206 272 214Z" fill={KID.pjShade} />
      <path d="M296 200q-10 -4 -20 -1l1 5q9 -2 18 0z" fill={KID.pjDeep} />
      <KidHandBehind x={134} y={196} />
      <g transform="translate(420 -2) scale(-1 1)">
        <KidHandBehind x={134} y={196} dark />
      </g>

      {/* 그림책(펼쳐 듦, 위로 조금 젖혀짐) */}
      <g>
        {/* 그림자 — 오른쪽 아래, 베개 위 */}
        <path d="M150 196L300 194L314 204L160 206Z" fill="#3A1A14" opacity={0.3} />
        {/* 표지 테두리 */}
        <path d="M126 94Q206 86 290 94L296 196Q206 190 124 198Z" fill="#3E6A9A" />
        {/* 왼쪽 쪽 */}
        <path d="M130 98Q170 92 210 96L208 190Q168 188 128 194Z" fill={ids.url('pageL')} />
        {/* 오른쪽 쪽 — 그림(밤바다·달·고래) */}
        <path d="M210 96Q250 92 288 98L292 192Q250 188 208 190Z" fill="#2E4A7A" />
        <path d="M210 150Q250 144 290 150L292 192Q250 188 208 190Z" fill="#3E6EA8" />
        <path d="M212 150q10 -4 20 0t20 0t20 0t18 0" stroke="#A8CCF0" strokeWidth={1.2} fill="none" />
        <circle cx={268} cy={116} r={9} fill="#FFE6A0" />
        <circle cx={272} cy={113} r={8} fill="#2E4A7A" />
        <g fill="#FFF0C8">
          <circle cx={226} cy={110} r={1.2} />
          <circle cx={244} cy={104} r={0.9} />
          <circle cx={238} cy={126} r={1} />
          <circle cx={282} cy={132} r={0.9} />
        </g>
        {/* 고래 */}
        <path d="M226 160Q234 146 254 148Q268 150 270 160Q262 170 244 170Q232 170 226 160Z" fill="#7AA8D8" />
        <path d="M268 158l8 -6l-2 8l4 4l-9 -1z" fill="#7AA8D8" />
        <path d="M230 162Q244 168 262 164" stroke="#C8E0F6" strokeWidth={1.2} fill="none" />
        <circle cx={236} cy={156} r={1.2} fill="#1E2A44" />
        <path d="M244 146q-2 -6 -6 -8M246 146q2 -7 6 -8" stroke="#C8E0F6" strokeWidth={1.2} fill="none" strokeLinecap="round" />
        {/* 왼쪽 쪽 — 큰 글자 줄(아이 책) */}
        <g stroke="#3A2A2A" strokeLinecap="round">
          <path d="M140 114h12M156 114h20M180 114h14" strokeWidth={3.4} />
          <path d="M140 130h18M162 130h10M176 130h22" strokeWidth={3.4} />
          <path d="M140 146h22M166 146h16" strokeWidth={3.4} />
          <path d="M140 162h10M154 162h24" strokeWidth={3.4} />
        </g>
        {/* 작은 그림(왼쪽 아래 별) */}
        <path d="M184 172l2 4l4 0.6l-3 2.8l0.8 4l-3.8 -2l-3.6 2l0.8 -4l-3 -2.8l4 -0.6z" fill="#E8B04A" />
        {/* 가운데 접힘 */}
        <path d="M210 96L208 190" stroke="#B8987A" strokeWidth={1.4} />
        <path d="M206 96L204 190" stroke="#E8D2B4" strokeWidth={2} opacity={0.6} />
        {/* 무드등 쪽(왼쪽) 종이 가장자리 빛 */}
        <path d="M130 98Q170 92 210 96" stroke="#FFF6E0" strokeWidth={1.2} fill="none" />
      </g>

      {/* 아이의 엄지 — 책장 위, 손톱이 보임(엄지 두덩은 책 아래 가장자리에서) */}
      <path d="M131 199Q134 192 140 191L144 197Q140 201 134 202Z" fill={KIDSKIN.c} />
      <Finger x={139} y={195} a={30} l1={4.6} l2={4} bend={14} w={3.8} t={KIDSKIN} />
      <path d="M289 197Q286 190 280 189L276 195Q280 199 286 200Z" fill={KIDSKIN.shade} />
      <Finger x={281} y={193} a={-32} l1={4.6} l2={4} bend={-14} w={3.8} t={KIDSKIN} shadeSide={-1} />

      {/* 앞 — 정과장의 어깨와 팔(오른쪽 아래에서), 이불 위에 힘을 뺀 손 */}
      <g>
        {/* 어깨 · 위팔 */}
        <path d="M322 300Q328 266 346 246Q368 230 400 232V300Z" fill={ids.url('cardi')} />
        <path d="M322 300Q328 266 346 246Q368 230 400 232" stroke="#D6D8DE" strokeWidth={1.4} fill="none" opacity={0.8} />
        {/* 카디건 골 · 주름 */}
        <path d="M352 262q16 -8 40 -10M342 282q24 -10 54 -12" stroke={JG.cardiganShade} strokeWidth={1.2} fill="none" opacity={0.6} />
        <path d="M360 244q4 12 2 26" stroke={JG.cardiganShade} strokeWidth={1} fill="none" opacity={0.5} />
        {/* 아래팔 — 이불 위로 왼쪽 */}
        <path d="M344 236Q300 232 254 234L250 250Q300 254 348 260Z" fill={JG.cardigan} />
        <path d="M344 236Q300 232 254 234" stroke={JG.cardiganLit} strokeWidth={1.4} fill="none" />
        <path d="M252 250Q300 254 346 259" stroke={JG.cardiganShade} strokeWidth={2} fill="none" />
        {/* 소매 끝 골 */}
        <path d="M252 233l10 0.4l-1 17l-10 -0.6z" fill={JG.cardiganShade} />
        <path d="M255 233.4v16.6M258 233.6v16.6" stroke={JG.cardigan} strokeWidth={0.6} />
        {/* 손 — 손등이 위, 손가락이 느슨하게 이불 위로 */}
        <path d="M252 236Q240 234 232 238L230 248Q240 252 252 250Z" fill={SKIN.c} />
        <path d="M232 247Q242 251 251 249" stroke={SKIN.shade} strokeWidth={1.8} fill="none" />
        <path d="M236 238q8 -2 14 0" stroke="#FFD8B8" strokeWidth={1} fill="none" />
        <Finger x={233} y={237.6} a={262} l1={5.6} l2={4.6} bend={-24} w={3} t={SKIN} shadeSide={-1} />
        <Finger x={232} y={240.6} a={266} l1={6.4} l2={5} bend={-28} w={3.1} t={SKIN} shadeSide={-1} />
        <Finger x={232} y={243.6} a={270} l1={6.2} l2={4.8} bend={-30} w={3.1} t={SKIN} shadeSide={-1} />
        <Finger x={233} y={246.6} a={276} l1={5} l2={4} bend={-30} w={2.8} t={SKIN} shadeSide={-1} />
        <Finger x={244} y={236} a={300} l1={5} l2={4} bend={-14} w={3.4} t={SKIN} />
        {/* 손 그림자(오른쪽 아래) */}
        <path d="M222 252Q238 256 256 254L254 258Q236 260 220 256Z" fill="#5A3428" opacity={0.3} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
