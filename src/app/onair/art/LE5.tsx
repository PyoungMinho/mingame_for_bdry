/**
 * b4-s21 15:00 — 건강검진 결과지 봉투. 열린 책상 서랍을 위에서. 오후 스탠드의 따뜻한 빛(왼쪽 위) + 사무실의 흐린 오후빛.
 * 구도: 뒤(위) = 책상 윗면 — 왼쪽 위 구석에 스탠드 받침과 빛 웅덩이의 가장자리, 서류 한 장과 볼펜.
 * 가운데 = 당겨 연 서랍 속: 접어 둔 돋보기안경, 누운 영양제 통, 고무줄로 묶은 낡은 명함 뭉치, 비닐 사탕 셋, 클립.
 * 앞 = 오른쪽 위에서 들어온 손(감색 양복 소매 · 흰 소맷부리 · 낡은 손목시계)이 뜯지 않은 흰 창봉투를 서랍 속으로 밀어 넣는다.
 * 봉투에는 작은 '검진 결과' 라벨, 봉인된 날개. 네 손가락은 봉투 위에, 엄지는 밑에서 받침.
 * 빛: 스탠드(왼쪽 위) — 물건 그림자는 오른쪽 아래로, 서랍 왼쪽 안벽 밑이 그늘.
 * 움직임: 스탠드 빛 숨쉬기.
 */
import { useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, Label, Lines, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, WatchFace } from './parts.lee';

const T = TL.e5;

/** 비닐 사탕 하나(양 끝 꼬임). x,y = 가운데, r = 회전 */
function Candy({ x, y, r, c, hi }: { x: number; y: number; r: number; c: string; hi: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M5 1l3 1.6l4 -1.6l-0.6 3l0.6 3l-4 -1.6l-3 1.6zM-5 1l-3 1.6l-4 -1.6l0.6 3l-0.6 3l4 -1.6l3 1.6z" fill="#F4F0E8" opacity={0.85} transform="translate(0 -4)" />
      <ellipse cx={0} cy={0} rx={6} ry={4.4} fill={c} />
      <path d="M-3.6 -1.8q2.4 -1.6 5 -0.6" stroke={hi} strokeWidth={1} fill="none" strokeLinecap="round" />
      <path d="M-6 -1q6 3 12 0" stroke="#FFFFFF" strokeWidth={0.5} fill="none" opacity={0.6} />
    </g>
  );
}

export function LE5Art() {
  const ids = useArtIds('le5');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="desk" x2="1" y2="1" stops={[[0, T.deskLit], [0.5, T.desk], [1, '#4E3A2E']]} />
        <VGrad ids={ids} name="floor" stops={[[0, T.drawerIn], [0.4, '#3E3026'], [1, '#54402F']]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.85} mid={0.35} />
        <VGrad ids={ids} name="env" x2="1" y2="1" stops={[[0, '#FFFFFF'], [1, '#E8E2D6']]} />
        <VGrad ids={ids} name="suit" x2="1" y2="0" stops={[[0, LE.suitLit], [1, LE.suitShade]]} />
        <VGrad ids={ids} name="bottle" stops={[[0, '#FFFFFF'], [0.6, '#ECEAE2'], [1, '#C6C0B4']]} />
        <VignetteDef ids={ids} color="#120C0A" o={0.7} />
      </defs>

      {/* 뒤 — 책상 윗면 */}
      <rect width={400} height={300} fill={ids.url('desk')} />
      <path d="M0 30q200 -8 400 4M0 64q200 -10 400 2M0 96q200 -6 400 4" stroke="#5A4234" strokeWidth={0.8} fill="none" opacity={0.5} />
      {/* 스탠드 빛 웅덩이(가장자리가 서랍까지) */}
      <g className="oap-art-breathe">
        <Glow ids={ids} name="lamp" cx={80} cy={40} rx={230} ry={170} o={1} />
        <Glow ids={ids} name="lamp" cx={110} cy={70} rx={130} ry={90} o={0.55} />
      </g>
      {/* 스탠드 받침(왼쪽 위 구석) */}
      <ellipse cx={30} cy={22} rx={34} ry={20} fill="#2A2624" />
      <ellipse cx={30} cy={19} rx={30} ry={16} fill="#3E3834" />
      <path d="M6 14q20 -10 46 -2" stroke="#8A7A66" strokeWidth={1.2} fill="none" />
      <path d="M40 10L60 -4" stroke="#2A2624" strokeWidth={5} strokeLinecap="round" />
      {/* 서류 한 장 · 볼펜(책상 위, 오른쪽) */}
      <path d="M300 6L392 14L386 96L294 88Z" fill="#E8E0D0" opacity={0.92} />
      <path d="M304 102L396 108" stroke="#2A1E18" strokeWidth={4} opacity={0.2} />
      <Lines x={308} y={26} w={64} rows={6} gap={9} th={1.4} c="#A89A86" o={0.8} />
      <path d="M150 50L226 34" stroke="#20242E" strokeWidth={3.4} strokeLinecap="round" />
      <path d="M226 34l5 -1" stroke="#C9CED6" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M154 56L230 40" stroke="#1A120E" strokeWidth={3} opacity={0.25} strokeLinecap="round" />

      {/* 가운데 — 서랍(책상 앞모서리에서 당겨 나옴) */}
      <path d="M0 112H400V120H0Z" fill="#3A2C22" />
      <path d="M0 112H400" stroke="#C49A72" strokeWidth={1.2} />
      {/* 서랍 몸통 · 옆판 · 앞판 */}
      <path d="M62 118H338V262H62Z" fill={T.drawer} />
      <path d="M72 122H328V244H72Z" fill={ids.url('floor')} />
      {/* 안벽 그늘(왼쪽 · 위) */}
      <path d="M72 122H328V134H84V244H72Z" fill="#1E1612" opacity={0.6} />
      <path d="M62 118V262M338 118V262" stroke="#2E221A" strokeWidth={1.4} />
      <path d="M328 122V244" stroke={T.drawerLit} strokeWidth={1.4} opacity={0.6} />
      <path d="M62 244H338V262H62Z" fill="#5E4636" />
      <path d="M62 244H338" stroke={T.drawerLit} strokeWidth={1.6} />
      <path d="M176 252h48" stroke="#2A1E16" strokeWidth={3} strokeLinecap="round" />

      {/* 서랍 속 — 돋보기안경(접힘, 대모테) */}
      <g transform="rotate(-10 120 160)">
        <path d="M100 168L148 164" stroke="#120C0A" strokeWidth={3} opacity={0.3} transform="translate(4 5)" />
        <ellipse cx={108} cy={156} rx={14} ry={10} fill="#8A7A66" opacity={0.5} stroke="#7A4626" strokeWidth={2.6} />
        <ellipse cx={140} cy={156} rx={14} ry={10} fill="#8A7A66" opacity={0.5} stroke="#7A4626" strokeWidth={2.6} />
        <path d="M100 160l10 -10M132 160l10 -10" stroke="#FFFFFF" strokeWidth={1.4} opacity={0.35} />
        <path d="M121 154q3 -3 6 0" stroke="#6A3E22" strokeWidth={2} fill="none" />
        <path d="M94 152L150 150M96 160L152 158" stroke="#5A3420" strokeWidth={1.4} />
        <path d="M100 151q4 -3 8 -2M132 151q4 -3 8 -2" stroke="#FFFFFF" strokeWidth={1} fill="none" opacity={0.7} />
      </g>
      {/* 영양제 통(누움) */}
      <g transform="rotate(8 126 206)">
        <path d="M98 214L154 214L156 220L100 220Z" fill="#120C0A" opacity={0.3} />
        <rect x={96} y={196} width={46} height={20} rx={3} fill={ids.url('bottle')} />
        <rect x={142} y={197} width={12} height={18} rx={2} fill="#E08A2E" />
        <path d="M144 197v18M147 197v18M150 197v18" stroke="#B8661A" strokeWidth={0.6} />
        <rect x={104} y={200} width={26} height={12} rx={1} fill="#4E8A6A" />
        <path d="M108 206h18" stroke="#E6F2EA" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M98 199h40" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.9} />
      </g>
      {/* 낡은 명함 뭉치(고무줄) */}
      <g transform="rotate(12 290 170)">
        <path d="M262 186L318 186L322 192L266 192Z" fill="#120C0A" opacity={0.35} />
        <path d="M262 154h54v32h-54z" fill="#D8CDB4" />
        <path d="M262 152h54v32h-54z" fill="#E8DEC6" />
        <path d="M262 150h54v32h-54z" fill="#F2EAD6" />
        <path d="M262 182h54M262 184h54" stroke="#BFB296" strokeWidth={0.6} />
        <Lines x={268} y={160} w={30} rows={3} gap={5} th={1.2} c="#8A7E68" o={0.7} />
        <path d="M290 150v32" stroke="#B9534A" strokeWidth={2} />
        <path d="M288 150v32" stroke="#E07A6E" strokeWidth={0.6} opacity={0.8} />
      </g>
      {/* 사탕 셋 · 클립 */}
      <Candy x={214} y={222} r={-14} c="#E04A3A" hi="#FFB0A0" />
      <Candy x={238} y={230} r={18} c="#F2B83A" hi="#FFE8A0" />
      <Candy x={262} y={220} r={-30} c="#5A9A5A" hi="#B8E6A8" />
      <path d="M176 230q-6 0 -6 -5v-8q0 -4 4 -4t4 4v10" stroke="#B8BCC4" strokeWidth={1} fill="none" />

      {/* 앞 — 뜯지 않은 흰 창봉투(서랍 속으로 반쯤 들어감) */}
      <g transform="rotate(-7 210 150)">
        <path d="M152 112H272V180H152Z" fill="#120C0A" opacity={0.35} transform="translate(6 7)" />
        <rect x={150} y={108} width={120} height={70} rx={1.6} fill={ids.url('env')} />
        {/* 창(비닐) — 받는 사람 줄 */}
        <rect x={164} y={134} width={56} height={22} rx={1.4} fill="#E6EEF2" stroke="#C8D2D8" strokeWidth={0.6} />
        <Lines x={170} y={141} w={36} rows={3} gap={4.4} th={1.2} c="#8A929C" o={0.85} />
        <path d="M166 136l10 0l-10 12z" fill="#FFFFFF" opacity={0.5} />
        {/* 작은 라벨 */}
        <rect x={160} y={116} width={36} height={10} rx={1} fill="#FFFFFF" stroke="#7A8EA6" strokeWidth={0.6} />
        <Label x={178} y={123.4} size={6} c="#3E5672" weight={700}>
          검진 결과
        </Label>
        {/* 우편 요금 표시 칸 */}
        <rect x={244} y={114} width={18} height={12} fill="none" stroke="#B8B0A0" strokeWidth={0.6} />
        <path d="M247 118h12M247 122h8" stroke="#C6BEAE" strokeWidth={0.6} />
        <path d="M150 108H270" stroke="#FFFFFF" strokeWidth={1} />
      </g>

      {/* 손 — 오른쪽 위에서. 네 손가락을 봉투 위에 얹어 밀어 넣음 */}
      {/* 양복 소매 · 셔츠 소맷부리 */}
      <g transform="translate(262 112) rotate(44) scale(1.25)">
        {/* 손 그림자(봉투 위, 오른쪽 아래로) */}
        <path d="M-6 6Q4 4 14 6L16 20Q4 24 -6 20Z" fill="#120C0A" opacity={0.12} transform="translate(-6 3) rotate(-8)" />
        {/* 양복 소매 */}
        <path d="M-15 -38Q0 -42 16 -38L22 -110H-22Z" fill={ids.url('suit')} />
        <path d="M-15 -38L-22 -110" stroke={LE.suitLit} strokeWidth={1} />
        <path d="M-6 -60q-2 -20 0 -40M8 -56q2 -20 0 -40" stroke={LE.suitShade} strokeWidth={0.9} fill="none" opacity={0.7} />
        {/* 소맷부리 · 시계 */}
        <path d="M-12 -40Q0 -42 13 -40L14 -30Q0 -32 -13 -30Z" fill={LE.shirt} />
        <path d="M-13 -30Q0 -32 14 -30" stroke={LE.shirtShade} strokeWidth={0.8} fill="none" />
        <path d="M-11 -30Q0 -31 12 -30L12 -25Q0 -26 -11 -25Z" fill={LE.steelDark} />
        <WatchFace x={-3} y={-27.6} rad={3.6} rot={-4} light="#FFE6B8" />
        {/* 엄지 — 봉투 밑으로, 끝만 가장자리 옆에 */}
        {/* 손목 · 손등 */}
        <path d="M-10 -26Q0 -27 11 -26Q13 -12 12 0Q0 2 -10.6 0Q-12 -12 -10 -26Z" fill={LE.skin} stroke={LE.skinLine} strokeWidth={0.6} />
        <path d="M-6 -16q5 -1.4 10 0M-5 -10q4 -1 9 0M-6 -21q4 -1 8 0" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.75} />
        <path d="M-3 -24q1 10 -1 20M3 -24q0 10 2 20" stroke={LE.skinShade} strokeWidth={0.8} fill="none" opacity={0.5} />
        <circle cx={5} cy={-14} r={0.9} fill={LE.spot} opacity={0.55} />
        <path d="M-9 -24q-2 12 0 22" stroke="#FFE6C0" strokeWidth={1.1} fill="none" strokeLinecap="round" />
        {/* 네 손가락 — 봉투 위에 나란히, 끝이 살짝 눌림(새끼 → 검지) */}
        <Finger x={9.4} y={-1} r={175} len={13} w={4.6} bend={8} lit={0} fill="#E2AE88" />
        <Finger x={4} y={0.6} r={178} len={16.4} w={5.2} bend={6} lit={0} />
        <Finger x={-1.6} y={0.8} r={180} len={17.6} w={5.4} bend={5} lit={1} />
        <Finger x={-7.2} y={0.2} r={183} len={16} w={5.2} bend={5} lit={1} />
        {/* 너클 */}
        <path d="M-8.6 -1.2q1.4 -0.8 2.8 0M-3 -0.6q1.4 -0.8 2.8 0M2.6 -0.6q1.4 -0.8 2.8 0M8 -1.6q1.2 -0.6 2.4 0" stroke={LE.skinLine} strokeWidth={0.45} fill="none" />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
