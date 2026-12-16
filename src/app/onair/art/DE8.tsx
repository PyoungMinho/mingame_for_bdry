/**
 * b3-s16 00:30 — 불 끈 자취방에서 듣는 노래. 빛: 창밖 오른쪽 위 가로등의 따뜻한 흰빛(창을 지나 바닥에 창 모양으로 눕고,
 * 사람 가장자리에 테두리) + 손에 든 휴대폰의 작은 푸른 흰빛. 나머지는 새벽의 남색 어둠.
 * 구도: 뒤 = 창 — 남색 밤하늘, 건너편 지붕들, 오른쪽 가로등 아래 하얗게 뜬 밤 벚나무와 지는 꽃잎(창 안에서만).
 *  왼쪽 벽 고리에 걸린 에코백(책 삐져나옴), 창턱의 작은 화분과 머그.
 *  가운데 = 창가 바닥에 무릎을 세우고 앉은 다은이 뒷모습(단발 · 하늘색 후드집업이 어둠에 가라앉음) — 고개를 조금 숙여
 *  오른쪽 무릎에 올린 손의 휴대폰을 봄. 양쪽 귀에서 내려온 흰 이어폰 줄이 모여 휴대폰으로.
 *  휴대폰 화면 = 앨범 네모, 끝까지 찬 재생 막대 하나, 멈춤 상태의 재생 단추, 한 곡 반복 표시.
 *  앞 = 바닥에 눕는 창 모양 불빛과 사람 그림자(왼쪽 앞으로), 바닥 판자.
 * 움직임: 창밖 꽃잎, 휴대폰 빛 숨쉬기.
 */
import { useArtIds } from './palette';
import { BL } from './palette.daeun';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';
import { BlossomClump, EcoBag, Petals } from './parts.daeun';

const T = {
  room: '#0B1230',
  wall: '#141D42',
  wallLow: '#0E1534',
  floor: '#151C3A',
  floorLit: '#3A3A52',
  skyTop: '#0A1030',
  skyBot: '#25305E',
  lamp: '#FFDDA6',
  rim: '#FFE2B4',
  phone: '#CFE2FF',
  hoodieDark: '#3E5678',
  hoodieDarkShade: '#2C3E5C',
  pantsDark: '#1E2440',
  hairDark: '#16121C',
} as const;

export function DE8Art() {
  const ids = useArtIds('de8');
  const W = { x: 132, y: 24, w: 212, h: 150 };
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wall], [1, T.wallLow]]} />
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [1, T.skyBot]]} />
        <VGrad ids={ids} name="floor" stops={[[0, '#10162E'], [1, T.floor]]} />
        <VGrad ids={ids} name="patch" x1="1" x2="0" y1="0" y2="1" stops={[[0, T.lamp, 0.24], [1, T.lamp, 0.03]]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.95} mid={0.38} />
        <GlowDef ids={ids} name="phone" color={T.phone} core={0.7} mid={0.25} />
        <clipPath id={ids.id('win')}>
          <rect x={W.x + 6} y={W.y + 6} width={W.w - 12} height={W.h - 12} />
        </clipPath>
        <VignetteDef ids={ids} color="#03050E" o={0.8} />
      </defs>

      {/* 방 — 벽 · 바닥 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 206H400V300H0Z" fill={ids.url('floor')} />
      <path d="M0 206H400" stroke="#232C52" strokeWidth={1.4} />
      <g stroke="#0C1128" strokeWidth={1}>
        <path d="M0 226H400M0 250H400M0 278H400" />
        <path d="M60 206l-6 20M170 226l-4 24M290 206l2 20M120 250l-6 28M330 250l4 28" />
      </g>

      {/* 창 — 바깥 */}
      <path d={`M${W.x} ${W.y}h${W.w}v${W.h}h${-W.w}z`} fill="#0A0F26" />
      <g clipPath={ids.url('win')}>
        <rect x={W.x} y={W.y} width={W.w} height={W.h} fill={ids.url('sky')} />
        <circle cx={170} cy={46} r={0.8} fill="#FFFFFF" opacity={0.7} />
        <circle cx={226} cy={36} r={0.6} fill="#FFFFFF" opacity={0.6} />
        {/* 건너편 지붕들(창 하나만 불) */}
        <path d="M132 174V122L156 108L180 122V174ZM176 174V132H226V174Z" fill="#0E1430" />
        <path d="M150 140h7v6h-7z" fill="#FFC673" opacity={0.6} />
        {/* 가로등 */}
        <path d="M318 174V54" stroke="#070A1A" strokeWidth={2.6} />
        <path d="M318 54q-8 0 -12 5" stroke="#070A1A" strokeWidth={2} fill="none" />
        <circle cx={306} cy={61} r={2.8} fill="#FFF4DC" />
        <Glow ids={ids} name="lamp" cx={300} cy={80} rx={80} ry={66} />
        {/* 밤 벚나무(가로등 쪽이 밝음) */}
        <path d="M250 174V132Q242 122 230 116M250 138Q258 126 270 120M250 134Q248 118 252 104" stroke="#1E1824" strokeWidth={3.2} fill="none" strokeLinecap="round" />
        <BlossomClump
          seed={30}
          light={1}
          base="#C9B6CC"
          lit="#FFF0E2"
          deep="#5E557E"
          blobs={[[226, 108, 16], [248, 96, 18], [272, 104, 16], [236, 124, 12], [262, 122, 13], [210, 120, 10], [286, 118, 10]]}
        />
        <Petals seed={31} n={22} x0={180} y0={60} x1={340} y1={170} sMin={0.8} sMax={1.3} colors={['#F4E2E6', '#FFF4EC', BL.petal]} />
      </g>
      {/* 창틀 · 십자 · 창턱 */}
      <g fill="#1E2850">
        <path d={`M${W.x} ${W.y}h${W.w}v6h${-W.w}z`} />
        <path d={`M${W.x} ${W.y}h6v${W.h}h-6z`} />
        <path d={`M${W.x + W.w - 6} ${W.y}h6v${W.h}h-6z`} />
        <path d={`M${W.x + W.w / 2 - 2} ${W.y}h4v${W.h}h-4z`} />
      </g>
      <path d={`M${W.x + W.w / 2 + 2} ${W.y + 6}v${W.h - 6}`} stroke={T.rim} strokeWidth={0.8} opacity={0.5} />
      <path d={`M${W.x - 8} ${W.y + W.h}h${W.w + 16}v7h${-W.w - 16}z`} fill="#26305A" />
      <path d={`M${W.x - 8} ${W.y + W.h}h${W.w + 16}`} stroke={T.rim} strokeWidth={1} opacity={0.6} />
      {/* 창턱 위 — 작은 화분 · 머그(실루엣) */}
      <path d="M146 174l-2 -10h12l-2 10z" fill="#1A1A30" />
      <path d="M150 164c-4 -6 -3 -10 0 -14c2 4 3 9 0 14zM151 164c2 -6 6 -8 9 -8c-2 4 -5 7 -9 8z" fill="#1E2A2C" />
      <path d="M316 174v-10h11v10z" fill="#1A1E36" />
      <path d="M327 166q4 0 4 3q0 3 -4 3" stroke="#1A1E36" strokeWidth={1.4} fill="none" />
      <path d="M327 164v10" stroke={T.rim} strokeWidth={0.8} opacity={0.5} />

      {/* 왼쪽 벽 고리에 걸린 에코백 */}
      <g opacity={0.42}>
        <EcoBag x={100} y={146} w={44} h={50} r={2} light={1} />
      </g>
      {/* 벽 고리(끈이 걸림) */}
      <path d="M96 60h8v3h-8z" fill="#2E3A66" />
      <path d="M100 60v-3" stroke="#3E4A78" strokeWidth={2} strokeLinecap="round" />
      <path d="M122 98l1 46" stroke={T.rim} strokeWidth={0.8} opacity={0.35} />

      {/* 바닥에 눕는 창 모양 불빛(왼쪽 앞으로) */}
      <path d="M150 210L330 210L280 300L60 300Z" fill={ids.url('patch')} />
      <path d="M238 210L234 210L166 300L172 300Z" fill={T.room} opacity={0.5} />
      <path d="M150 252L306 252L300 258L144 258Z" fill={T.room} opacity={0.35} />
      {/* 사람 그림자(불빛 위에 왼쪽 앞으로) */}
      <path d="M176 236Q150 262 120 298L190 300Q206 270 228 240Z" fill={T.room} opacity={0.55} />

      {/* 휴대폰 빛(손 둘레) */}
      <Glow ids={ids} name="phone" cx={256} cy={176} rx={46} ry={40} className="oap-art-breathe" />

      {/* 가운데 — 무릎을 세우고 앉은 뒷모습 */}
      <g>
        {/* 엉덩이 · 바닥에 닿은 청바지 */}
        <path d="M172 238Q170 224 180 218H232Q242 224 240 238Z" fill={T.pantsDark} />
        <ellipse cx={206} cy={239} rx={40} ry={3} fill="#05070F" opacity={0.6} />
        {/* 오른쪽 무릎(몸 옆으로 살짝 보임) */}
        <path d="M236 222Q240 196 250 188Q258 184 262 192Q264 204 252 226Z" fill={T.pantsDark} />
        <path d="M250 188Q258 184 262 192" stroke={T.rim} strokeWidth={1} fill="none" opacity={0.7} />
        {/* 등(조금 웅크림) */}
        <path d="M181 230Q174 198 181 172Q186 154 206 150Q226 154 231 172Q238 198 232 230Z" fill={T.hoodieDark} />
        <path d="M206 150Q226 154 231 172Q238 198 232 230H214Q220 190 206 150Z" fill={T.hoodieDarkShade} />
        {/* 밑단 고무단 · 솔기 */}
        <path d="M179 222Q206 226 234 222L232 230H181Z" fill={T.hoodieDarkShade} />
        <path d="M206 176V220" stroke={T.hoodieDarkShade} strokeWidth={1} />
        {/* 등에 눕힌 모자 */}
        <path d="M190 152Q206 147 222 152Q224 168 206 174Q188 168 190 152Z" fill={T.hoodieDarkShade} />
        <path d="M193 154Q206 150 219 154Q219 164 206 168Q193 164 193 154Z" fill="#22324E" />
        {/* 왼팔 — 무릎을 안음(위팔만) */}
        <path d="M184 164Q175 172 175 190L177 206Q182 208 186 202L188 180Z" fill={T.hoodieDarkShade} />
        {/* 오른팔 — 무릎 위로 뻗어 휴대폰을 쥠 */}
        <path d="M226 162Q238 166 244 180L252 184L248 194L238 190Q230 182 224 172Z" fill={T.hoodieDark} />
        {/* 목 · 단발(고개를 오른쪽 아래로 숙임) */}
        <path d="M203 140h7v10h-7z" fill="#2A2028" />
        <g transform="rotate(10 208 132)">
          <path d="M194 128Q193 112 207 111Q221 112 220 128L221 138Q219 141 216 140Q207 142 198 140Q195 141 193 138Z" fill={T.hairDark} />
          <path d="M200 116Q207 113 214 116" stroke="#3A3040" strokeWidth={1.2} fill="none" />
        </g>
        {/* 이어폰 줄 — 양 귀(머리 밑)에서 내려와 가슴 앞에서 모여 휴대폰으로 */}
        <path d="M196 140Q192 156 200 166Q214 172 228 170Q240 172 248 182" stroke="#E8ECF4" strokeWidth={0.9} fill="none" opacity={0.85} />
        <path d="M219 140Q224 154 228 170" stroke="#E8ECF4" strokeWidth={0.9} fill="none" opacity={0.85} />
        {/* 가로등 쪽(오른쪽 위) 빛 테두리 */}
        <g stroke={T.rim} fill="none" strokeLinecap="round" opacity={0.9}>
          <path d="M211 111.6Q219.6 113.4 219.8 126L220.8 137" strokeWidth={1.4} transform="rotate(10 208 132)" />
          <path d="M214 151Q222 153 226 160" strokeWidth={1.3} />
          <path d="M233.6 200Q234.6 212 232.4 222" strokeWidth={1.2} />
          <path d="M226 162Q238 166 244 180L251 183.4" strokeWidth={1.1} />
        </g>
        <path d="M182 174Q176 198 181 222" stroke="#5A7AA8" strokeWidth={0.9} fill="none" opacity={0.5} />
      </g>

      {/* 휴대폰(오른손) — 재생 화면: 앨범 · 끝까지 찬 막대 하나 · 멈춘 재생 단추 · 한 곡 반복 */}
      <g transform="translate(258 174) rotate(-14)">
        {/* 손가락 — 폰 뒤에서 왼쪽 모서리를 감쌈 */}
        <g strokeLinecap="round" fill="none">
          {[-6, 2, 9].map((y, i) => (
            <path key={`e${i}`} d={`M-14 ${y}L-11.4 ${y - 0.4}`} stroke="#7A5A50" strokeWidth={5} />
          ))}
          {[-6, 2, 9].map((y, i) => (
            <path key={`f${i}`} d={`M-14 ${y}L-11.4 ${y - 0.4}`} stroke="#A9846E" strokeWidth={3.8} />
          ))}
        </g>
        <rect x={-12} y={-20} width={24} height={42} rx={4} fill="#0E1018" />
        <g className="oap-art-breathe">
          <rect x={-10.6} y={-18.6} width={21.2} height={39.2} rx={3} fill="#1A2440" />
          {/* 앨범 네모 */}
          <rect x={-7} y={-15} width={14} height={14} rx={1.4} fill="#6A5A8E" />
          <circle cx={2} cy={-9} r={3.4} fill="#E9C9D2" opacity={0.85} />
          <path d="M-7 -4Q-2 -8 7 -3V-1H-7Z" fill="#3E3A66" />
          {/* 제목 줄 */}
          <path d="M-7 2.4h10M-7 5h6" stroke={T.phone} strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
          {/* 재생 막대 — 끝까지 참 */}
          <path d="M-7 9h14" stroke="#4A5880" strokeWidth={1} strokeLinecap="round" />
          <path d="M-7 9h13.6" stroke={T.phone} strokeWidth={1} strokeLinecap="round" />
          <circle cx={6.6} cy={9} r={1.2} fill="#FFFFFF" />
          {/* 반복(한 곡) · 재생 단추(멈춤 상태라 ▶) */}
          <path d="M-7.4 14.6h3.4l-0.8 -0.8M-4 16.4h-3.4l0.8 0.8" stroke={T.phone} strokeWidth={0.6} fill="none" />
          <path d="M-7.4 14.6v1.8M-4 16.4v-1.8" stroke={T.phone} strokeWidth={0.6} />
          <path d="M-1.6 13.2L2.6 15.6L-1.6 18Z" fill="#FFFFFF" />
          <path d="M5 14v3.2M6.6 14v3.2" stroke="#7A88AE" strokeWidth={0.6} />
        </g>
        {/* 엄지 — 화면 아래 모서리 옆에 멈춤 */}
        <path d="M10 22Q14 16 13 10Q12.4 7.4 10.6 8Q9.6 12 8.4 16Z" fill="#B48A70" stroke="#7A5A50" strokeWidth={0.6} />
        <ellipse cx={11.6} cy={9.6} rx={1.1} ry={1.5} transform="rotate(14 11.6 9.6)" fill="#D8B49C" />
        {/* 손바닥 아래(폰 뒤에서 아래로) */}
        <path d="M-6 20Q-7 27 -2 29Q6 30 9 24L9 20Z" fill="#9E7A66" />
        <path d="M-2 29Q6 30 9 24" stroke={T.phone} strokeWidth={0.8} fill="none" opacity={0.6} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
