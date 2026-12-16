/**
 * b4-s13 15:30 — 학원비 인상 안내문. 오후 사무실 책상을 위에서 비스듬히. 왼쪽 창의 블라인드 사이로 든 오후 볕이
 * 책상에 비스듬한 줄무늬로 눕고(그림자는 오른쪽 아래로), 위쪽 모니터에서 푸른 흰빛.
 * 구도: 뒤 = 위쪽 가장자리의 모니터 아랫단(빛나는 화면 끝)과 키보드 끝,
 * 가운데 = 왼쪽에 세워 둔 휴대폰(화면에 안내문 사진 — 위쪽 굵은 줄, 흐린 숫자 줄), 오른쪽 위 계산기, 펼친 가계부
 * (표 줄·지운 자국·화살표·동그라미),
 * 앞 = 펜을 쥐고 가계부 맨 아래 칸에 옮겨 적는 오른손(손등·검지·엄지·말아 쥔 손가락 마디), 남색 재킷 소매와 흰 소맷부리.
 * 움직임: 휴대폰 화면 빛 숨쉬기.
 */
import { useArtIds } from './palette';
import { J, JG } from './palette.jung';
import { Glow, GlowDef, Lines, Mug, PostIt, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, type SkinTone } from './parts.jung';

const T = J.s5;
const SKIN: SkinTone = { c: '#F0C8A6', shade: '#CC9E80', nail: '#FBE6D6', line: '#A87C62' };
/** 말아 쥔 손가락(손바닥 쪽으로 숨어 어두움) */
const CURL: SkinTone = { c: '#DDB090', shade: '#C0906E', nail: '#F0D0B8', line: '#9A6E54' };

export function JG5Art() {
  const ids = useArtIds('jg5');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="desk" x2="1" y2="1" stops={[[0, T.deskLit], [0.6, T.desk], [1, T.deskShade]]} />
        <VGrad ids={ids} name="screen" stops={[[0, '#DCE8FA'], [1, T.screen]]} />
        <VGrad ids={ids} name="phone" stops={[[0, '#F6F8FC'], [1, '#E2E8F2']]} />
        <VGrad ids={ids} name="pageL" x2="1" y2="0" stops={[[0, '#FBF8F0'], [0.85, '#F4EFE4'], [1, '#DED6C6']]} />
        <VGrad ids={ids} name="pageR" x2="1" y2="0" stops={[[0, '#E4DCCC'], [0.12, '#F8F4EA'], [1, '#FBF8F0']]} />
        <VGrad ids={ids} name="sleeve" x2="1" y2="1" stops={[[0, JG.navyLit], [0.5, JG.navy], [1, JG.navyShade]]} />
        <GlowDef ids={ids} name="mon" color="#CFE2FF" core={0.7} mid={0.25} />
        <GlowDef ids={ids} name="ph" color="#E6F0FF" core={0.8} mid={0.3} />
        <VignetteDef ids={ids} color="#4A4438" o={0.5} />
      </defs>

      {/* 책상 */}
      <rect width={400} height={300} fill={ids.url('desk')} />
      {/* 블라인드 사이로 든 오후 볕 — 비스듬한 줄무늬 */}
      <g fill={T.light} opacity={0.55}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path key={i} d={`M${-60 + i * 34} 300L${60 + i * 34} 0H${74 + i * 34}L${-46 + i * 34} 300Z`} />
        ))}
      </g>

      {/* 뒤 — 모니터 아랫단 · 키보드 끝 */}
      <Glow ids={ids} name="mon" cx={150} cy={0} rx={200} ry={70} />
      <path d="M0 0H300L292 22H0Z" fill="#26282E" />
      <path d="M6 0H294L288 16H6Z" fill={ids.url('screen')} />
      <path d="M6 16H288" stroke="#9AB4D8" strokeWidth={0.8} />
      <path d="M0 22H292" stroke="#4A4C54" strokeWidth={1.4} />
      <path d="M150 22h40l4 10h-48z" fill="#3A3C44" />
      {/* 키보드 끝(오른쪽 위) */}
      <path d="M318 0H400V30L322 36Z" fill="#E6E6E8" />
      <g fill="#C9CACE">
        <path d="M326 4h10v7h-10zM340 4h10v7h-10zM354 4h10v7h-10zM368 4h10v7h-10zM382 4h10v7h-10zM328 15h10v7h-10zM342 15h10v7h-10zM356 15h10v7h-10zM370 15h10v7h-10z" />
      </g>

      {/* 책상 왼쪽 — 포스트잇 두 장 · 식은 머그(위에서 비스듬히) */}
      <path d="M104 196L124 194L130 214L110 216Z" fill="#5A5240" opacity={0.18} />
      <PostIt x={96} y={178} w={22} r={-8} c="#FFE07A" lines={3} />
      <PostIt x={112} y={196} w={18} r={6} c="#A8D8E8" lines={2} />
      <path d="M40 226L66 224L74 232L46 236Z" fill="#5A5240" opacity={0.2} />
      <Mug x={50} y={230} s={1} body="#E8E2D8" shade="#BFB4A4" rim="#F6F2EA" coffee="#5A3A28" light={-1} />

      {/* 가운데 — 세워 둔 휴대폰(받침에 기대어, 위에서 비스듬히) */}
      <g transform="translate(-6 -10)">
        {/* 그림자 — 오른쪽 아래 */}
        <path d="M100 152L150 150L166 160L112 164Z" fill="#5A5240" opacity={0.22} />
        {/* 받침 */}
        <path d="M96 150L146 148L150 156L98 158Z" fill="#6E7078" />
        {/* 몸체 */}
        <path d="M94 56Q94 50 100 50H136Q142 50 142 56L146 146Q146 152 140 152H98Q92 152 92 146Z" fill="#22242A" />
        <path d="M94 56Q94 50 100 50H136" stroke="#6E7280" strokeWidth={1.2} fill="none" />
        {/* 화면 — 안내문 사진 */}
        <path d="M98 58H138L141 144H96Z" fill="#B9B4AA" />
        <g className="oap-art-breathe">
          <path d="M98 58H138L141 144H96Z" fill={ids.url('phone')} opacity={0.25} />
        </g>
        {/* 사진 속 종이(조금 기울어짐) */}
        <path d="M102 64L134 62L137 138L100 140Z" fill="#FBFAF6" />
        <path d="M104 70L132 68.6L132.2 74L104.2 75.4Z" fill="#2E3A56" />
        <path d="M106 80h18" stroke="#8A93A6" strokeWidth={1.6} strokeLinecap="round" />
        <Lines x={105} y={88} w={26} rows={3} gap={4.4} th={1.2} c="#A9B0BE" />
        {/* 흐린 숫자 줄(굵기만) */}
        <path d="M104 106H134V116H104Z" fill="#EEF0F4" />
        <path d="M106 111h8M117 111h4M124 111h8" stroke="#6A7488" strokeWidth={2.4} opacity={0.5} />
        <Lines x={105} y={124} w={26} rows={3} gap={4.4} th={1.2} c="#A9B0BE" />
        {/* 화면 반사 */}
        <path d="M98 58L114 58L97 100Z" fill="#FFFFFF" opacity={0.18} />
        <Glow ids={ids} name="ph" cx={118} cy={100} rx={44} ry={56} o={0.35} className="oap-art-breathe" />
      </g>

      {/* 펼친 가계부(위에서 비스듬히) */}
      <g transform="translate(26 -9) scale(0.86)">
        <path d="M128 252L340 248L352 260L136 264Z" fill="#5A5240" opacity={0.22} />
        {/* 표지(아래로 살짝) */}
        <path d="M150 124L328 122L346 254L130 258Z" fill="#7A9A88" />
        {/* 왼쪽 쪽 · 오른쪽 쪽 */}
        <path d="M152 126Q196 120 238 126L236 254Q186 250 134 254Z" fill={ids.url('pageL')} />
        <path d="M238 126Q282 120 326 124L344 252Q290 248 236 254Z" fill={ids.url('pageR')} />
        <path d="M238 126L236 254" stroke="#C9BFAE" strokeWidth={1.2} />
        {/* 왼쪽 쪽 — 표(날짜·항목 줄) */}
        <g stroke="#B9C6D6" strokeWidth={0.8}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <path key={i} d={`M${150 - i * 1.6} ${140 + i * 13}L${236} ${140 + i * 13}`} />
          ))}
          <path d="M168 128L160 252M210 128L208 252" />
        </g>
        <path d="M152 134L236 134" stroke="#E08A8A" strokeWidth={1} />
        <g stroke="#6A7488" strokeWidth={1.4} strokeLinecap="round" opacity={0.7}>
          <path d="M154 148h8M172 148h24M214 148h16M153 161h8M171 161h30M213 161h18M152 174h8M171 174h20M212 174h14M151 187h8M170 187h28M211 187h18M150 200h8M169 200h22M210 200h16" />
        </g>
        {/* 오른쪽 쪽 — 금액 줄 */}
        <g stroke="#B9C6D6" strokeWidth={0.8}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <path key={i} d={`M238 ${140 + i * 13}L${326 + i * 2} ${140 + i * 13}`} />
          ))}
          <path d="M296 126L306 252" />
        </g>
        <path d="M238 134L326 134" stroke="#E08A8A" strokeWidth={1} />
        <g stroke="#6A7488" strokeWidth={1.4} strokeLinecap="round" opacity={0.7}>
          <path d="M246 148h30M308 148h14M246 161h22M308 161h16M246 174h34M309 174h15M246 200h26M311 200h14" />
        </g>
        {/* 지운 자국(번진 회색) + 고쳐 쓴 줄 */}
        <path d="M244 184Q270 180 302 184Q306 190 300 192Q270 194 244 192Q240 188 244 184Z" fill="#C9C4BA" opacity={0.55} />
        <path d="M250 188q10 -2 20 0M276 189q8 -1 16 0" stroke="#A9A49A" strokeWidth={0.8} opacity={0.6} />
        <path d="M310 187h16" stroke="#3E4A66" strokeWidth={1.6} strokeLinecap="round" />
        {/* 화살표 — 위 칸에서 아래 칸으로 */}
        <path d="M332 150Q346 172 332 196" stroke="#D8332E" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <path d="M328 192l4 5l4 -4" stroke="#D8332E" strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {/* 동그라미 */}
        <ellipse cx={316} cy={174} rx={11} ry={6} fill="none" stroke="#D8332E" strokeWidth={1.2} transform="rotate(-6 316 174)" />
        {/* 지금 쓰는 칸(맨 아래) — 막 쓴 펜 자국 */}
        <path d="M242 238h12" stroke="#1E2A48" strokeWidth={1.6} strokeLinecap="round" />
        <path d="M256 238q2 -3 4 0" stroke="#1E2A48" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        {/* 책갈피 끈 */}
        <path d="M240 252q4 14 -2 26" stroke="#C94A3E" strokeWidth={2} fill="none" />
      </g>

      {/* 계산기(오른쪽 위) */}
      <g transform="translate(2 -12) rotate(8 286 74)">
        <path d="M262 118L312 118L316 124L266 124Z" fill="#5A5240" opacity={0.2} />
        <rect x={258} y={38} width={52} height={80} rx={5} fill="#3E4048" />
        <rect x={258} y={38} width={52} height={80} rx={5} fill="none" stroke="#6E7280" strokeWidth={1} />
        <rect x={264} y={44} width={40} height={14} rx={2} fill="#A9B8A0" />
        <path d="M268 51h6M277 51h6M286 51h6M295 51h5" stroke="#4A5A44" strokeWidth={2.6} opacity={0.45} />
        <g fill="#5E626C">
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={264 + c * 10.4} y={64 + r * 12.6} width={8} height={9} rx={1.6} fill={c === 3 ? '#E08A3A' : '#5E626C'} />),
          )}
        </g>
        <path d="M262 40h40" stroke="#8A8E98" strokeWidth={0.8} />
      </g>

      {/* 앞 — 펜을 쥐고 적는 오른손 + 남색 소매(오른쪽 아래에서). 펜 끝은 왼쪽 위 칸, 몸통은 엄지·검지 사이 물갈퀴에 얹혀 오른쪽 아래로 */}
      <g transform="translate(26 -9) scale(0.86)">
        {/* 손·소매 그림자(오른쪽 아래, 종이 위) */}
        <path d="M262 240Q290 250 312 262L360 360H320Q282 290 262 250Z" fill="#4A4232" opacity={0.16} />
        {/* 소매 */}
        <path d="M316 246Q334 230 352 236L470 290V370H380Q340 300 318 266Z" fill={ids.url('sleeve')} />
        <path d="M316 246Q334 230 352 236L470 290" stroke="#7A8CB8" strokeWidth={1.4} fill="none" />
        <path d="M346 276L440 330" stroke={JG.navyShade} strokeWidth={1.2} opacity={0.6} />
        {/* 흰 소맷부리 */}
        <path d="M314 240Q326 230 338 234L344 254Q332 262 320 268Z" fill="#EEF0F2" />
        <path d="M314 240Q326 230 338 234" stroke="#FFFFFF" strokeWidth={1} fill="none" />
        <rect x={334} y={244} width={2.6} height={2.6} rx={0.8} fill="#C9CED6" />
        {/* 새끼 · 약지 — 손바닥 쪽으로 말아 쥠(첫 마디만) · 중지 — 펜 밑으로 굽어 듦 */}
        <Finger x={302} y={229.4} a={296} l1={3.2} l2={2.4} bend={-80} w={3.9} t={CURL} nail={false} shadeSide={-1} />
        <Finger x={298.6} y={233.6} a={288} l1={4.2} l2={3} bend={-76} w={4.4} t={CURL} nail={false} shadeSide={-1} />
        <Finger x={295} y={238.4} a={278} l1={9} l2={6} bend={-42} w={4.8} t={SKIN} shadeSide={-1} />
        {/* 손등 */}
        <path d="M290 245Q294 236 302 228Q312 227 320 236Q322 248 314 258Q306 262 298 257Q290 252 290 245Z" fill={SKIN.c} />
        <path d="M298 257Q306 262 314 258Q320 252 321 244" stroke={SKIN.shade} strokeWidth={2.4} fill="none" />
        <path d="M295 238Q300 231 308 229" stroke="#FFF2E4" strokeWidth={1.2} fill="none" />
        <path d="M296 244l16 3M299 238l15 4M303 233l13 4" stroke={SKIN.line} strokeWidth={0.45} opacity={0.35} />
        {/* 뿌리 마디 */}
        <ellipse cx={292.4} cy={243.4} rx={2.6} ry={2.1} fill={SKIN.nail} opacity={0.6} />
        <ellipse cx={295.8} cy={238.2} rx={2.4} ry={1.9} fill={SKIN.nail} opacity={0.55} />
        <ellipse cx={299.4} cy={233.4} rx={2.1} ry={1.7} fill={SKIN.nail} opacity={0.5} />
        {/* 펜 — 끝(왼쪽 위)에서 엄지·검지 사이 물갈퀴를 지나 오른쪽 아래로 */}
        <path d="M266 238L314 264.6" stroke="#2A2E3A" strokeWidth={3.4} strokeLinecap="round" />
        <path d="M270 239.6L312 262.6" stroke="#6E7488" strokeWidth={0.8} />
        <path d="M306 260.2l6 3.4" stroke="#C9CED6" strokeWidth={3.6} />
        <path d="M266 238l-3.4 -1.9" stroke="#B9BCC4" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M262.8 236.2l-1.3 -0.7" stroke="#1E2A48" strokeWidth={1} strokeLinecap="round" />
        {/* 엄지 — 펜 아래쪽에서 밀어 줌 */}
        <path d="M292 250Q296 260 306 262L300 266Q290 260 290 252Z" fill={SKIN.shade} opacity={0.6} />
        <Finger x={298} y={256} a={293} l1={12} l2={10} bend={-4} w={5.4} t={SKIN} />
        {/* 검지 — 펜 위에 얹음, 끝이 펜 끝 가까이 */}
        <Finger x={291.6} y={243.4} a={274} l1={10} l2={8.6} bend={-6} w={5} t={SKIN} shadeSide={-1} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
