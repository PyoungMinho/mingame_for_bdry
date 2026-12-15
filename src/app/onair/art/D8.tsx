/**
 * d8 23:50 — 불 끈 방. 자정의 달빛 파랑.
 * 구도: 뒤 = 창 밖 달·지붕, 바람에 부푸는 커튼, 가운데 = 창에서 침대로 비스듬히 떨어지는 달빛, 침대 머리맡 협탁의 충전 중인 휴대폰,
 * 앞 = 천천히 도는 선풍기(왼쪽), 이불 밖으로 나온 발끝(침대 왼쪽 끝, 달빛을 받음).
 * 움직임: 선풍기 날개, 커튼, 충전 불빛 숨쉬기.
 */
import { TIME, useArtIds } from './palette';
import { Glow, GlowDef, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.d8;
const BLADE = 'M0 0C7 -8 19 -19 8 -24C0 -27 -5 -14 0 0Z';

export function D8Art() {
  const ids = useArtIds('d8');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, '#0D1534'], [1, T.wall]]} />
        <VGrad ids={ids} name="night" stops={[[0, '#142452'], [1, '#2C4380']]} />
        <GlowDef ids={ids} name="moon" color={T.moon} core={0.9} mid={0.3} />
        <GlowDef ids={ids} name="green" color="#6CF0A8" core={0.8} mid={0.3} />
        <VGrad ids={ids} name="beam" x2="0.6" y2="1" stops={[[0, T.moon, 0.28], [1, T.moon, 0.06]]} />
        <VGrad ids={ids} name="blanket" stops={[[0, '#34447A'], [1, '#1E2850']]} />
        <VignetteDef ids={ids} color="#02040C" o={0.75} />
      </defs>

      {/* 벽 · 바닥 */}
      <rect width={400} height={240} fill={ids.url('wall')} />
      <path d="M0 238H400V300H0Z" fill="#080D22" />
      <path d="M0 236H400V240H0Z" fill="#141C3E" />

      {/* 뒤 — 창 밖 */}
      <rect x={70} y={34} width={104} height={120} fill="#0A1028" />
      <rect x={75} y={39} width={94} height={110} fill={ids.url('night')} />
      <Glow ids={ids} name="moon" cx={138} cy={68} rx={52} ry={44} />
      <circle cx={138} cy={68} r={12} fill="#EEF3FF" />
      <circle cx={142} cy={65} r={3} fill="#D2DCF2" opacity={0.7} />
      <circle cx={134} cy={72} r={2} fill="#D2DCF2" opacity={0.6} />
      <circle cx={92} cy={52} r={0.9} fill="#FFFFFF" opacity={0.8} />
      <circle cx={106} cy={84} r={0.7} fill="#FFFFFF" opacity={0.6} />
      <path d="M75 149V128h16v-8h18v8h22v-14h14v14h24v21z" fill="#0C1430" />
      <path d="M88 132h3v3h-3zM136 120h3v3h-3z" fill="#FFC673" opacity={0.7} />
      <path d="M120 39h4v110h-4zM75 92h94v4H75z" fill="#0A1028" />
      <path d="M64 154H180V160H64Z" fill="#1E2A54" />
      <path d="M64 154H180" stroke="#8EA6E0" strokeWidth={1} opacity={0.6} />

      {/* 커튼(바람에 방 안으로 부풂) */}
      <path d="M56 28H196" stroke="#0A0E20" strokeWidth={2.4} />
      <g transform="translate(64 30)">
        <g className="oap-art-curtain">
          <path d="M0 0h40c6 30 22 60 18 92c-2 16 -14 26 -32 30c-14 -40 -24 -80 -26 -122z" fill="#BFD0F4" opacity={0.32} />
          <path d="M14 2c4 40 14 80 16 116M28 2c6 34 18 70 20 106" stroke="#DCE6FF" strokeWidth={1} fill="none" opacity={0.35} />
        </g>
      </g>

      {/* 달빛 기둥 → 침대 */}
      <path d="M124 154L174 154L330 214L214 236Z" fill={ids.url('beam')} />

      {/* 협탁 + 충전 중인 휴대폰 */}
      <path d="M292 176H348V236H292Z" fill="#141C3C" />
      <path d="M292 176H348" stroke="#5A72B0" strokeWidth={1} opacity={0.7} />
      <path d="M302 177l7 -7h24l-7 7z" fill="#05070E" />
      <path d="M310 171l-4 4h18l4 -4z" fill="#16224A" opacity={0.8} />
      <path d="M330 174q16 4 14 30" stroke="#3A4466" strokeWidth={1.2} fill="none" />
      <g className="oap-art-breathe">
        <Glow ids={ids} name="green" cx={322} cy={173.5} rx={14} ry={8} />
        <circle cx={322} cy={173.5} r={1.2} fill="#8CFFC0" />
      </g>

      {/* 침대 · 이불 */}
      <path d="M140 196H400V250H140Z" fill="#141C3C" />
      <path d="M360 184q20 -6 40 -2V202H352z" fill="#C2CCE6" opacity={0.85} />
      <path d="M146 204q44 -20 96 -8q64 12 120 -6q26 -8 38 -4V252H146Z" fill={ids.url('blanket')} />
      <path d="M182 210q30 -10 60 -6M262 214q40 6 80 -4M200 232q50 -8 110 2" stroke="#16204A" strokeWidth={2} fill="none" opacity={0.8} />
      {/* 이불 위 달빛 */}
      <path d="M200 200q30 -4 52 0q30 6 64 4L320 214q-40 6 -76 0q-20 -4 -50 0Z" fill={T.moon} opacity={0.22} />
      <path d="M146 204q44 -20 96 -8" stroke="#BFD4FF" strokeWidth={1.4} fill="none" opacity={0.6} />
      {/* 발끝 */}
      <g>
        <path d="M150 206c-8 -2 -14 2 -14 8c0 6 6 9 14 8z" fill="#B9A9C0" />
        <path d="M138 210q-2 2 0 4" stroke="#8E7E9A" strokeWidth={1} fill="none" />
        <path d="M150 220c-8 -1 -12 3 -12 8c0 5 6 8 13 7z" fill="#A898B2" />
        <path d="M140 206c2 -2 6 -2 9 -1" stroke="#E2E8FF" strokeWidth={1.2} fill="none" opacity={0.8} />
        <path d="M144 212v8M145 226v6" stroke="#2A3466" strokeWidth={2} />
      </g>

      {/* 앞 — 선풍기(왼쪽, 침대 쪽을 향함) */}
      <ellipse cx={96} cy={254} rx={20} ry={5} fill="#141A34" />
      <path d="M96 252V210" stroke="#1E2648" strokeWidth={4} />
      <path d="M97.5 252V210" stroke="#7E96D0" strokeWidth={0.8} opacity={0.5} />
      <g transform="translate(96 186) scale(0.72 1)">
        <circle r={28} fill="#0E1430" opacity={0.6} />
        <g className="oap-art-spin">
          {[0, 120, 240].map((a) => (
            <path key={a} d={BLADE} transform={`rotate(${a})`} fill="#7E92C8" opacity={0.85} />
          ))}
        </g>
        <circle r={5} fill="#2A3460" />
        <circle r={28} fill="none" stroke="#9AAEE0" strokeWidth={1.8} />
        <path d="M-28 0H28M0 -28V28M-20 -20L20 20M20 -20L-20 20" stroke="#5A6CA0" strokeWidth={0.6} opacity={0.6} />
        <path d="M6 -27a28 28 0 0 1 20 16" stroke="#DCE6FF" strokeWidth={1.6} fill="none" opacity={0.7} />
      </g>
      <Vignette ids={ids} />
    </>
  );
}
