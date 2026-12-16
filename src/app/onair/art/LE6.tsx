/**
 * b4-s22 18:20 — 딸 등록금 고지서. 퇴근 무렵, 다들 나간 사무실. 스탠드의 따뜻한 빛(왼쪽) + 창밖 저녁 남색.
 * 구도: 뒤 = 큰 창(저녁 남색 → 아래쪽 보랏빛, 불 켜진 창이 드문드문 박힌 건물들), 창 앞에 불 꺼진 자리들(칸막이·꺼진 모니터·빈 의자의 실루엣).
 * 가운데 = 스탠드 빛 웅덩이 속 책상: 고지서 한 장(표와 줄, 금액 칸만 흐리게), 그 아래 나란히 펼친 통장 셋(초록·파랑·밤색 표지),
 * 왼쪽에 접어 내려놓은 돋보기안경(서랍 속 그 안경), 오른쪽에 메모지.
 * 앞 = 오른쪽에서 들어온 손(감색 양복 소매 · 낡은 손목시계)이 볼펜을 쥐고 메모지에 숫자를 적는다.
 * 빛: 스탠드(왼쪽 위) — 그림자는 오른쪽 아래로. 창의 남색이 책상 먼 끝과 손등 윗면을 차갑게 스친다.
 * 움직임: 창밖 건물 불빛 한두 개가 켜졌다 꺼짐, 스탠드 숨쉬기.
 */
import { rng, r1, useArtIds } from './palette';
import { LE, TL } from './palette.lee';
import { Glow, GlowDef, Lines, VGrad, Vignette, VignetteDef } from './parts';
import { Finger, WatchFace } from './parts.lee';

const T = TL.e6;

/** 펼친 통장. x,y = 왼쪽 위, cover = 표지색 */
function Passbook({ x, y, r, cover, coverDark }: { x: number; y: number; r: number; cover: string; coverDark: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M2 4h60v38h-60z" fill="#1A120E" opacity={0.35} transform="translate(4 4)" />
      <path d="M-1 -1h66v42h-66z" fill={coverDark} />
      <path d="M0 0h64v40h-64z" fill={cover} />
      <path d="M2 2h29v36h-29zM33 2h29v36h-29z" fill="#F6F0E2" />
      <path d="M31 2h2v36h-2z" fill="#D8CDB6" />
      {/* 거래 칸 — 날짜 · 금액 · 잔액 줄 */}
      <path d="M4 8h25M35 8h25" stroke={cover} strokeWidth={1.2} opacity={0.7} />
      <path d="M12 8v28M22 8v28M43 8v28M53 8v28" stroke="#D8CDB6" strokeWidth={0.5} />
      <Lines x={5} y={13} w={22} rows={5} gap={4.6} th={0.8} c="#9C9080" o={0.75} />
      <Lines x={36} y={13} w={22} rows={3} gap={4.6} th={0.8} c="#9C9080" o={0.75} />
      <path d="M2 2h60" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.8} />
    </g>
  );
}

export function LE6Art() {
  const ids = useArtIds('le6');
  const rnd = rng(1820);
  let wins = '';
  for (let i = 0; i < 30; i++) {
    const x = 30 + rnd() * 340;
    const y = 40 + rnd() * 50;
    if (rnd() < 0.45) wins += `M${r1(x)} ${r1(y)}h4v3h-4z`;
  }
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.6, T.skyMid], [1, T.skyLow]]} />
        <VGrad ids={ids} name="desk" stops={[[0, '#3A302C'], [1, T.desk]]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.9} mid={0.38} />
        <GlowDef ids={ids} name="bulb" color="#FFF0C8" core={1} mid={0.5} />
        <VGrad ids={ids} name="suit" x2="1" y2="0" stops={[[0, LE.suitLit], [1, LE.suitShade]]} />
        <VGrad ids={ids} name="hand" x2="1" y2="1" stops={[[0, LE.skinLit], [0.5, LE.skin], [1, LE.skinShade]]} />
        <VignetteDef ids={ids} color="#05060F" o={0.78} />
      </defs>

      {/* 뒤 — 방(어둠) · 창 */}
      <rect width={400} height={300} fill={T.room} />
      <rect x={20} y={10} width={360} height={104} fill={ids.url('sky')} />
      <path d="M20 114V70h24V50h20v24h22V40h26v34h16V58h22v56Z" fill="#141A34" />
      <path d="M170 114V62h18V44h30v30h16V54h26v60Z" fill="#11172E" />
      <path d="M270 114V48h28V30h20v36h22V56h26v58Z" fill="#141A34" />
      <path d={wins} fill="#FFC673" opacity={0.75} />
      <path className="oap-art-le-window" d="M236 70h4v3h-4zM96 86h4v3h-4z" fill="#FFD896" />
      <path className="oap-art-le-window oap-art-d3" d="M300 50h4v3h-4z" fill="#FFD896" />
      <path d="M86 52h4v3h-4zM320 76h4v3h-4z" fill="#9FC2FF" opacity={0.5} />
      {/* 창틀 */}
      <path fillRule="evenodd" d="M14 4H386V120H14Z M20 10V114H380V10Z" fill="#262A3C" />
      <path d="M140 10h4v104h-4zM260 10h4v104h-4z" fill="#262A3C" />
      {/* 창 앞 — 불 꺼진 자리들(칸막이 · 모니터 · 의자) */}
      <path d="M0 130V100H400V130Z" fill="#1E2236" />
      <g fill="#0E1122">
        <path d="M0 100h120v8h-120zM150 100h110v8h-110zM290 100h110v8h-110z" />
        <path d="M30 84h30v18h-30zM70 86h28v16h-28zM170 84h30v18h-30zM306 84h30v18h-30zM346 86h28v16h-28z" />
        <path d="M42 102h6v6h-6zM182 102h6v6h-6zM318 102h6v6h-6z" />
        <path d="M216 88q0 -6 6 -6h18q6 0 6 6v20h-30z" />
        <path d="M110 92q0 -5 5 -5h14q5 0 5 5v16h-24z" />
      </g>
      <path d="M30 84h30M170 84h30M306 84h30" stroke="#3A4266" strokeWidth={0.8} />
      <path d="M0 100H400" stroke="#2E3456" strokeWidth={1} />

      {/* 책상 */}
      <path d="M0 128H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 128H400" stroke="#4A5070" strokeWidth={1} />
      {/* 스탠드 빛 웅덩이 */}
      <g className="oap-art-breathe">
        <Glow ids={ids} name="lamp" cx={176} cy={196} rx={190} ry={96} />
      </g>
      <Glow ids={ids} name="lamp" cx={170} cy={190} rx={110} ry={56} o={0.5} />

      {/* 스탠드(왼쪽) */}
      <ellipse cx={84} cy={192} rx={22} ry={7} fill="#1A1412" opacity={0.5} transform="translate(8 4)" />
      <ellipse cx={84} cy={190} rx={20} ry={6} fill="#2A2422" />
      <path d="M64 188q20 -6 40 0" stroke="#C9A070" strokeWidth={1} fill="none" />
      <path d="M84 188L76 140L118 112" stroke="#2A2422" strokeWidth={3.4} fill="none" strokeLinejoin="round" />
      <circle cx={76} cy={140} r={3} fill="#3A3230" />
      {/* 갓 — 아래로 벌어진 원뿔, 안쪽이 빛남 */}
      <path d="M112 104Q124 102 134 110L144 128Q124 136 100 122Z" fill="#3A3230" />
      <path d="M112 104Q124 102 134 110" stroke="#6A5E56" strokeWidth={1.2} fill="none" />
      <path d="M100 122Q124 136 144 128Q124 126 100 122Z" fill="#FFE6B0" />
      <Glow ids={ids} name="bulb" cx={118} cy={128} rx={16} ry={8} />

      {/* 가운데 — 고지서(표와 줄, 금액 칸 흐리게) */}
      <g transform="rotate(-3 190 164)">
        <path d="M132 136H248V196H132Z" fill="#1A120E" opacity={0.35} transform="translate(5 5)" />
        <rect x={132} y={136} width={116} height={60} fill="#F8F4EA" />
        <path d="M132 136h116v9h-116z" fill="#8EA2C0" />
        <path d="M138 140.4h40" stroke="#F8F4EA" strokeWidth={1.6} strokeLinecap="round" />
        {/* 표 */}
        <path d="M138 150h104v30h-104z" fill="none" stroke="#9AA4B4" strokeWidth={0.6} />
        <path d="M138 160h104M138 170h104M170 150v30M210 150v30" stroke="#B8C0CC" strokeWidth={0.5} />
        <Lines x={141} y={155} w={24} rows={3} gap={10} th={1} c="#8A929E" o={0.8} />
        <Lines x={174} y={155} w={30} rows={3} gap={10} th={1} c="#A8AEB8" o={0.7} />
        {/* 금액 칸 — 흐리게 */}
        <rect x={210.6} y={170.6} width={31} height={9} fill="#F4E2C8" />
        <path d="M214 175h24" stroke="#B8A890" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
        <path d="M216 175h18" stroke="#9A8A72" strokeWidth={1.2} strokeLinecap="round" opacity={0.45} />
        <Lines x={138} y={186} w={70} rows={2} gap={4} th={0.8} c="#B0B6C0" o={0.7} />
      </g>
      {/* 통장 셋 — 나란히 펼침 */}
      <Passbook x={110} y={204} r={-4} cover="#3E7A5A" coverDark="#2A5640" />
      <Passbook x={176} y={202} r={1} cover="#3A5A9A" coverDark="#283F70" />
      <Passbook x={242} y={204} r={5} cover="#A65A2E" coverDark="#7A3E1E" />

      {/* 접어 내려놓은 돋보기안경(대모테) */}
      <g transform="rotate(14 94 236)">
        <path d="M74 246L118 246" stroke="#120C0A" strokeWidth={3} opacity={0.3} transform="translate(4 4)" />
        <ellipse cx={82} cy={236} rx={11} ry={8} fill="#E6C8A0" opacity={0.35} stroke="#7A4626" strokeWidth={2.4} />
        <ellipse cx={106} cy={236} rx={11} ry={8} fill="#E6C8A0" opacity={0.35} stroke="#7A4626" strokeWidth={2.4} />
        <path d="M92 234q2 -2.4 4 0" stroke="#7A4626" strokeWidth={1.8} fill="none" />
        <path d="M72 232L118 230M74 240L120 238" stroke="#5A3420" strokeWidth={1.2} />
        <path d="M76 232l6 -2M100 232l6 -2" stroke="#FFF2D8" strokeWidth={1} opacity={0.8} />
      </g>

      {/* 메모지(오른쪽) — 적어 내려간 숫자 줄 */}
      <g transform="rotate(6 286 166)">
        <path d="M262 140H312V194H262Z" fill="#1A120E" opacity={0.3} transform="translate(4 4)" />
        <rect x={262} y={140} width={50} height={54} fill="#F6EDC8" />
        <path d="M262 140h50v4h-50z" fill="#D8C890" />
        <path d="M266 152h42M266 160h42M266 168h42M266 176h42M266 184h42" stroke="#D8CCA0" strokeWidth={0.5} />
        <path d="M268 150q2 -3 4 0t4 0t4 0q2 -2 4 0M268 158q2 -3 4 0t4 0t4 -1M268 166q2 -3 4 0t4 0t4 0t4 0" stroke="#2A3050" strokeWidth={0.9} fill="none" strokeLinecap="round" />
        <path d="M268 170h22" stroke="#2A3050" strokeWidth={0.7} />
        <path d="M270 174q2 -3 4 0t4 0" stroke="#2A3050" strokeWidth={0.9} fill="none" strokeLinecap="round" />
      </g>

      {/* 앞 — 볼펜을 쥔 오른손(내 손, 아래 오른쪽에서). 펜 끝이 메모지 위, 펜대는 엄지와 검지 사이로 누움 */}
      <g transform="translate(266 178) scale(1.22)">
        {/* 펜 · 손 그림자(오른쪽 아래) */}
        <path d="M3 6L38 15M24 14Q40 14 54 34L44 50Q30 44 22 36Z" fill="#1A120E" stroke="#1A120E" strokeWidth={2} opacity={0.22} transform="translate(5 4)" />
        {/* 양복 소매 · 셔츠 소맷부리 · 시계 */}
        <path d="M44 48L60 34L110 60V100H70Z" fill={ids.url('suit')} />
        <path d="M60 34L110 60" stroke="#4E5C86" strokeWidth={1} />
        <path d="M38 46L52 32L60 36L46 51Z" fill={LE.shirt} />
        <path d="M52 32L46 51" stroke={LE.shirtShade} strokeWidth={0.6} />
        {/* 가운뎃손가락(펜 밑) · 약지 · 새끼(손바닥 쪽으로 말림) */}
        <Finger x={30} y={11} r={-78} len={20} w={5} bend={-8} lit={0} fill={LE.skinShade} />
        <Finger x={37} y={15} r={-128} len={11} w={4.6} bend={-64} lit={0} fill="#C08A68" nail={false} />
        <Finger x={41} y={21} r={-138} len={9} w={4.2} bend={-72} lit={0} fill="#B07858" nail={false} />
        {/* 손등 */}
        <path d="M21 7Q31 3 40 11Q46 18 50 30Q52 38 47 44L40 48Q31 42 23 34Q16 22 21 7Z" fill={ids.url('hand')} stroke={LE.skinLine} strokeWidth={0.6} strokeLinejoin="round" />
        {/* 너클 · 힘줄 · 잔주름 · 검버섯 */}
        <path d="M23.6 8.4q1.6 -0.8 3 0.4M29.6 9.6q1.6 -0.6 3 0.6M35.6 12.6q1.4 -0.4 2.6 0.8" stroke={LE.skinLine} strokeWidth={0.45} fill="none" />
        <path d="M27 12q6 10 12 26M33 14q5 9 10 22" stroke={LE.skinShade} strokeWidth={0.8} fill="none" opacity={0.55} />
        <path d="M28 22q4 -1 7 1M31 28q4 -1 7 1M34 34q3 -1 6 1" stroke={LE.skinLine} strokeWidth={0.4} fill="none" opacity={0.7} />
        <circle cx={40} cy={26} r={0.8} fill={LE.spot} opacity={0.55} />
        <path d="M22 9q8 -4 16 2" stroke="#BFC6E6" strokeWidth={0.8} fill="none" opacity={0.55} strokeLinecap="round" />
        <path d="M20.6 12q-2 10 3 21" stroke="#FFE2B4" strokeWidth={1} fill="none" strokeLinecap="round" />
        {/* 손목시계(손목 위, 소맷부리 바로 앞) */}
        <path d="M37 44L47 34L50 37L40 47.6Z" fill={LE.steelDark} />
        <WatchFace x={43.4} y={40.6} rad={3.4} rot={45} light="#FFE6B8" />
        {/* 볼펜 — 엄지와 검지 사이 오목한 데에 기대 누움 */}
        <path d="M2.6 4L37 13" stroke="#1E2230" strokeWidth={2.6} strokeLinecap="round" />
        <path d="M3 2.9L37.2 11.8" stroke="#5A6280" strokeWidth={0.7} strokeLinecap="round" />
        <path d="M0 3.4L3.6 4.3" stroke="#C9CED6" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M33 11.9l5 1.3" stroke="#C9CED6" strokeWidth={2.2} strokeLinecap="round" />
        {/* 엄지 — 펜대 왼쪽 아래에서 받침 */}
        <Finger x={22.4} y={28} r={-30} len={24} w={6} bend={-14} lit={-1} creases={1} fill="#EDBE98" />
        {/* 검지 — 펜대 위로 눌러 끝까지, 손톱이 보임 */}
        <Finger x={24} y={8.6} r={-70} len={20} w={5.4} bend={-12} lit={-1} />
      </g>

      <Vignette ids={ids} />
    </>
  );
}
