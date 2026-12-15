/**
 * b2-s07 19:30 — 학원 자습실 칸막이 책상. 비 갠 뒤의 저녁(창밖 남보라)과 오른쪽 위 스탠드의 따뜻한 원.
 * 구도: 뒤 = 칸막이 위로 보이는 젖은 유리창(남보라 하늘·아래로 번지는 노을빛·먼 건물 불빛·물방울),
 * 가운데 = 스탠드 불빛 원 안의 탁상 달력(날짜 칸마다 엑스, 7칸 뒤 = 한 줄 아래 같은 요일에 빨간 동그라미),
 * 오늘 칸에 엑스를 긋는 펜과 그걸 쥔 오른손, 앞 = 펼친 문제집·형광펜·지우개와 지우개 가루. 그림자는 왼쪽 아래로.
 * 움직임: 스탠드 빛 숨쉬기, 유리 물방울이 흘러내림.
 */
import { P, rng, useArtIds } from './palette';
import { B2 } from './palette.b2';
import { Glow, GlowDef, Lines, VGrad, Vignette, VignetteDef } from './parts';

const T = B2.s7;

// 달력 칸: 7열 × 5줄, 한 칸 17 × 12
const CX = 132;
const CY = 120;
const CW = 17;
const CH = 12;
const TODAY = 17;
const EXAM = TODAY + 7;

export function B2S7Art() {
  const ids = useArtIds('b2s7');
  const rand = rng(77);
  const drops: [number, number, number][] = Array.from({ length: 16 }, () => [Math.round(rand() * 400), Math.round(8 + rand() * 96), Math.round((0.7 + rand() * 1.4) * 10) / 10]);
  return (
    <>
      <defs>
        <VGrad ids={ids} name="sky" stops={[[0, T.skyTop], [0.55, T.skyMid], [1, T.skyLow]]} />
        <VGrad ids={ids} name="panel" stops={[[0, '#3A3C52'], [1, '#24253A']]} />
        <VGrad ids={ids} name="side" x2="1" y2="0" stops={[[0, '#1E1F30'], [1, '#34364C']]} />
        <VGrad ids={ids} name="desk" stops={[[0, '#6E6456'], [0.4, '#A89880'], [1, '#5E5446']]} />
        <GlowDef ids={ids} name="lamp" color={T.lamp} core={0.9} mid={0.4} />
        <GlowDef ids={ids} name="pool" color="#FFE7B8" core={0.85} mid={0.45} />
        <VGrad ids={ids} name="cone" stops={[[0, T.lamp, 0.3], [1, T.lamp, 0.02]]} />
        <VignetteDef ids={ids} color="#0C0C18" o={0.8} />
      </defs>

      {/* 뒤 — 젖은 유리창 너머 비 갠 저녁 */}
      <rect width={400} height={300} fill={T.room} />
      <rect x={0} y={0} width={400} height={118} fill={ids.url('sky')} />
      <path d="M0 62q60 -10 120 -4q50 -12 110 -2q70 -8 170 4V30q-80 -10 -170 0q-70 -10 -120 0q-60 -6 -120 4z" fill="#6E5C92" opacity={0.45} />
      <path d="M0 96q90 -12 200 -6q110 -6 200 4V118H0Z" fill="#E0A08E" opacity={0.35} />
      {/* 먼 건물과 불빛 */}
      <path d="M0 118V92h26v-10h20v14h18V80h24v38zM104 118V96h30v-8h16v30zM176 118V86h22v-6h18v38zM244 118V94h28v24zM290 118V78h26v10h18v30zM350 118V90h24v-6h26v34z" fill="#26284A" />
      <g fill="#FFD48A" opacity={0.85}>
        <path d="M30 98h4v3h-4zM52 104h3v3h-3zM70 90h4v3h-4zM78 100h4v3h-4zM186 94h4v3h-4zM204 100h3v3h-3zM298 88h4v3h-4zM318 96h4v3h-4zM362 98h4v3h-4zM384 92h3v3h-3zM112 104h4v3h-4z" />
      </g>
      {/* 유리의 물방울 */}
      <g fill="#E8E4F4">
        {drops.map(([x, y, r], i) => (
          <g key={i} className={i % 5 === 0 ? 'oap-art-b2-slide' : undefined}>
            <circle cx={x} cy={y} r={r} opacity={0.45} />
            <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#FFFFFF" opacity={0.8} />
          </g>
        ))}
      </g>
      <g stroke="#DCD6EE" strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.3}>
        <path d="M52 10q2 14 -1 24q2 10 0 20M210 4q-2 16 1 30M326 20q2 12 0 22q1 10 -1 18" />
      </g>
      <path d="M140 0v118M280 0v118" stroke="#1A1A2C" strokeWidth={4} />
      <path d="M0 118H400" stroke="#1A1A2C" strokeWidth={4} />

      {/* 칸막이 — 앞판 · 양옆 */}
      <path d="M40 112H360V150H40Z" fill={ids.url('panel')} />
      <path d="M40 112H360" stroke="#5A5C78" strokeWidth={2} />
      <path d="M0 40L54 104V216L0 250Z" fill={ids.url('side')} />
      <path d="M400 40L346 104V216L400 250Z" fill="#1A1B2A" />
      <path d="M54 104V216M346 104V216" stroke="#4A4C66" strokeWidth={1.4} />
      {/* 앞판에 꽂은 메모 */}
      <path d="M64 120h22v18h-22z" fill="#F2E6B8" opacity={0.85} transform="rotate(-4 75 129)" />
      <Lines x={67} y={126} w={14} rows={2} gap={5} th={1} c="#8A7A50" o={0.7} />

      {/* 스탠드 빛 — 빛기둥 · 벽 · 책상의 원 */}
      <path d="M220 74L262 74L330 232L100 232Z" fill={ids.url('cone')} className="oap-art-breathe" />
      <Glow ids={ids} name="pool" cx={210} cy={140} rx={110} ry={44} o={0.6} className="oap-art-breathe" />

      {/* 책상 */}
      <path d="M40 150H360L400 300H0Z" fill={ids.url('desk')} />
      <Glow ids={ids} name="pool" cx={196} cy={214} rx={170} ry={74} className="oap-art-breathe" />

      {/* 탁상 달력 — 받침 · 칸 · 엑스 · 빨간 동그라미 */}
      <path d="M126 196L130 112H262L266 196Z" fill="#3A3A44" opacity={0.25} transform="translate(-10 6)" />
      <path d="M124 196L128 106H262L266 196Z" fill="#4E4A44" />
      <path d="M128 108H262V194H128Z" fill="#FBF7EE" />
      <path d="M128 108H262V118H128Z" fill="#E8604E" />
      <path d="M134 110h10" stroke="#FFFFFF" strokeWidth={1} opacity={0} />
      {[150, 170, 190, 210, 230, 250].map((x) => (
        <circle key={x} cx={x - 6} cy={107} r={1.6} fill="#6A6A74" />
      ))}
      <g>
        {Array.from({ length: 35 }, (_, i) => {
          const col = i % 7;
          const row = Math.floor(i / 7);
          const x = CX + col * CW;
          const y = CY + row * CH;
          return (
            <g key={i}>
              <rect x={x} y={y} width={CW} height={CH} fill="none" stroke="#D6CDBE" strokeWidth={0.6} />
              <path d={`M${x + 2} ${y + 3}h3`} stroke={col === 0 ? '#E5383B' : '#8A8478'} strokeWidth={1.2} />
              {i < TODAY && <path d={`M${x + 5} ${y + 3.5}l8 6M${x + 13} ${y + 3.5}l-8 6`} stroke="#3A3C66" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />}
            </g>
          );
        })}
      </g>
      {/* 오늘 칸 — 막 긋는 엑스(한 획만) */}
      <path d={`M${CX + (TODAY % 7) * CW + 5} ${CY + Math.floor(TODAY / 7) * CH + 3.5}l8 6`} stroke="#3A3C66" strokeWidth={1.4} strokeLinecap="round" />
      {/* 7칸 뒤 — 빨간 동그라미 */}
      <ellipse cx={CX + (EXAM % 7) * CW + CW / 2} cy={CY + Math.floor(EXAM / 7) * CH + CH / 2} rx={10} ry={7.4} fill="none" stroke="#E5383B" strokeWidth={1.8} transform={`rotate(-8 ${CX + (EXAM % 7) * CW + CW / 2} ${CY + Math.floor(EXAM / 7) * CH + CH / 2})`} />

      {/* 스탠드(오른쪽) — 받침 · 팔 · 갓 */}
      <ellipse cx={318} cy={200} rx={26} ry={7} fill="#1A1A24" opacity={0.4} />
      <path d="M298 198q0 -8 20 -8q20 0 20 8v4h-40z" fill="#2E3040" />
      <path d="M318 192L332 112L262 72" stroke="#2E3040" strokeWidth={4} fill="none" strokeLinejoin="round" />
      <circle cx={332} cy={112} r={4} fill="#3A3C50" />
      <path d="M216 74L248 52L278 70L262 82Z" fill="#33354A" />
      <path d="M218 76L262 82" stroke="#FFF2D0" strokeWidth={3} strokeLinecap="round" />
      <Glow ids={ids} name="lamp" cx={240} cy={80} rx={46} ry={16} className="oap-art-breathe" />

      {/* 앞 — 펼친 문제집 · 형광펜 · 지우개 가루 */}
      <path d="M36 280L60 210L196 212L192 284Z" fill="#F4EEE0" />
      <path d="M192 284L196 212L210 212L212 284Z" fill="#D8CEBC" />
      <path d="M60 210L196 212" stroke="#FFFFFF" strokeWidth={1} />
      <Lines x={70} y={222} w={110} rows={6} gap={9} th={1.3} c="#8A8070" o={0.6} />
      <path d="M70 231h84" stroke="#F6E94A" strokeWidth={4} opacity={0.6} />
      <path d="M70 249h60" stroke="#F6E94A" strokeWidth={4} opacity={0.6} />
      <path d="M58 290L64 270" stroke="#3A3C66" strokeWidth={0.8} opacity={0.5} />
      {/* 형광펜(뚜껑 열림) */}
      <path d="M220 252l48 -12l2 7l-48 12z" fill="#F6E94A" />
      <path d="M220 252l-6 3l2 5l6 -1z" fill="#3A3A40" />
      <path d="M272 238l10 -2l2 7l-10 2z" fill="#D6C83A" />
      {/* 지우개 + 가루 */}
      <path d="M232 222l22 -4l3 8l-22 4z" fill="#F2F2EC" />
      <path d="M232 222l22 -4l1 3l-22 4z" fill="#3E6CC8" />
      <g fill="#E8E4DA">
        <circle cx={216} cy={232} r={1.2} />
        <circle cx={222} cy={236} r={0.9} />
        <circle cx={210} cy={238} r={1} />
        <circle cx={226} cy={230} r={0.8} />
        <path d="M204 228q3 -1 4 1" stroke="#E8E4DA" strokeWidth={1} fill="none" />
      </g>

      {/* 오늘 칸에 엑스를 긋는 오른손 + 펜(펜 끝 = 오늘 칸, 뒤끝은 오른쪽 위로) */}
      <path d="M232 214q40 8 90 40l-10 10q-50 -30 -84 -38z" fill="#3A3226" opacity={0.3} />
      <path d="M254 186L280 170L350 268L320 300Z" fill={P.skinShade} />
      <path d="M280 170L350 268" stroke="#F6D4B0" strokeWidth={1.6} opacity={0.7} />
      <path d={`M${CX + (TODAY % 7) * CW + 13} ${CY + Math.floor(TODAY / 7) * CH + 9.5}L268 128`} stroke="#2A2C40" strokeWidth={3.2} strokeLinecap="round" />
      <path d={`M${CX + (TODAY % 7) * CW + 16} ${CY + Math.floor(TODAY / 7) * CH + 7}L266 127`} stroke="#9A9EC0" strokeWidth={0.8} strokeLinecap="round" opacity={0.8} />
      {/* 손등 */}
      <ellipse cx={252} cy={174} rx={28} ry={19} transform="rotate(28 252 174)" fill={P.skin} />
      <path d="M232 160q14 -8 30 -2" stroke="#FFF2DA" strokeWidth={1.6} fill="none" opacity={0.9} />
      {/* 접은 가운뎃·약·새끼손가락 */}
      <path d="M232 174q-6 4 -4 9M238 183q-6 4 -4 9M247 190q-4 4 -2 7" stroke="#E6B48E" strokeWidth={7} strokeLinecap="round" fill="none" />
      <path d="M228 180q2 3 6 2M234 189q2 3 6 2" stroke={P.skinShade} strokeWidth={1} fill="none" />
      {/* 엄지(펜 옆) · 검지(펜 위) */}
      <path d="M240 172L214 160" stroke={P.skinShade} strokeWidth={8} strokeLinecap="round" />
      <path d="M246 156L212 150" stroke={P.skin} strokeWidth={8.4} strokeLinecap="round" />
      <path d="M244 153L216 148" stroke="#FFF2DA" strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />
      <ellipse cx={211} cy={150} rx={2.6} ry={2} fill="#F8E0CC" />
      <Vignette ids={ids} />
    </>
  );
}
