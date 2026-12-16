/**
 * b3-s12 14:00 — 컴퓨터실, 수강 정정 1초 전. 블라인드를 내린 한낮의 어둑한 실내 + 모니터의 푸른 흰빛(앞에서 손과 책상으로).
 * 구도: 뒤 = 어둑한 벽과 왼쪽 위 블라인드 틈의 가는 낮빛 줄, 왼쪽으로 줄지어 멀어지는 옆자리 모니터들(모두 같은 수강신청 화면),
 * 왼쪽 옆자리 학생의 뒷모습 실루엣(자기 화면 빛을 받음),
 * 가운데 = 내 모니터 — 수강신청 표, 주황 '대기 312', 서버 시계 13:59:59, 새로 고침 단추 위의 화살표 커서,
 * 앞 = 왼쪽 키보드, 오른쪽 마우스 위의 오른손(손가락·마디·손톱, 검지가 단추 위로 살짝 떠 있고 그 밑에 그림자) · 하늘색 후드 소매.
 * 움직임: 시계 숫자 깜빡, 화면 빛 떨림.
 */
import { P, useArtIds } from './palette';
import { DE } from './palette.daeun';
import { Glow, GlowDef, Label, VGrad, Vignette, VignetteDef } from './parts';

const T = {
  wall: '#1C2436',
  wallLow: '#141B2A',
  desk: '#2C3446',
  deskLit: '#4A5A78',
  screen: '#EEF4FF',
  glow: '#A9CCFF',
  bezel: '#151A24',
  head: '#2E5C9A',
  wait: '#F08A2E',
  blind: '#3A4458',
  day: '#F4F0E2',
} as const;

/** 수강신청 화면(0,0 ~ w,h). full = 내 화면(글자·시계까지), 아니면 옆자리(모양만) */
function RegScreen({ w, h, full, clock }: { w: number; h: number; full?: boolean; clock?: boolean }) {
  const rows = 6;
  const tx = w * 0.05;
  const ty = h * 0.3;
  const tw = w * 0.6;
  const rh = (h * 0.6) / rows;
  return (
    <g>
      <rect width={w} height={h} fill={T.screen} />
      {/* 머리 띠 */}
      <rect width={w} height={h * 0.13} fill={T.head} />
      {full ? (
        <Label x={w * 0.04} y={h * 0.095} size={h * 0.075} c="#FFFFFF" anchor="start" weight={800}>
          수강신청
        </Label>
      ) : (
        <path d={`M${w * 0.04} ${h * 0.065}h${w * 0.18}`} stroke="#FFFFFF" strokeWidth={h * 0.03} strokeLinecap="round" />
      )}
      {/* 서버 시계 */}
      {clock && (
        <g>
          <rect x={w * 0.66} y={h * 0.025} width={w * 0.31} height={h * 0.08} rx={h * 0.02} fill="#0E2A52" />
          <g className="oap-art-de-tick">
            <Label x={w * 0.815} y={h * 0.09} size={h * 0.07} c="#FFFFFF" mono weight={700}>
              13:59:59
            </Label>
          </g>
        </g>
      )}
      {!clock && <rect x={w * 0.7} y={h * 0.035} width={w * 0.26} height={h * 0.06} rx={h * 0.02} fill="#0E2A52" />}
      {/* 탭 */}
      <path d={`M${tx} ${h * 0.2}h${w * 0.14}M${tx + w * 0.18} ${h * 0.2}h${w * 0.14}`} stroke="#9AB0CC" strokeWidth={h * 0.025} strokeLinecap="round" />
      {/* 표 */}
      <rect x={tx} y={ty} width={tw} height={rh} fill="#D6E2F2" />
      {Array.from({ length: rows }, (_, i) => (
        <g key={i}>
          {i === 3 && <rect x={tx} y={ty + rh * i} width={tw} height={rh} fill="#FFE7CC" />}
          <path d={`M${tx} ${ty + rh * (i + 1)}h${tw}`} stroke="#C2CEDE" strokeWidth={0.5} />
          <path d={`M${tx + tw * 0.04} ${ty + rh * (i + 0.5)}h${tw * 0.36}M${tx + tw * 0.5} ${ty + rh * (i + 0.5)}h${tw * 0.2}M${tx + tw * 0.78} ${ty + rh * (i + 0.5)}h${tw * 0.14}`} stroke={i === 0 ? '#5A6E8C' : '#9AA8BA'} strokeWidth={h * 0.018} strokeLinecap="round" />
        </g>
      ))}
      {/* 대기 상자 */}
      <rect x={w * 0.69} y={h * 0.3} width={w * 0.27} height={h * 0.32} rx={h * 0.03} fill="#FFFFFF" stroke={T.wait} strokeWidth={h * 0.012} />
      {full ? (
        <g>
          <Label x={w * 0.825} y={h * 0.4} size={h * 0.06} c="#8A5A2A" weight={700}>
            대기
          </Label>
          <Label x={w * 0.825} y={h * 0.54} size={h * 0.13} c={T.wait} weight={900}>
            312
          </Label>
        </g>
      ) : (
        <path d={`M${w * 0.76} ${h * 0.5}h${w * 0.13}`} stroke={T.wait} strokeWidth={h * 0.06} strokeLinecap="round" />
      )}
      {/* 새로 고침 단추 */}
      <rect x={w * 0.69} y={h * 0.68} width={w * 0.27} height={h * 0.13} rx={h * 0.065} fill={T.head} />
      <g transform={`translate(${w * 0.825} ${h * 0.745}) scale(${h * 0.0045})`}>
        <path d="M6 -2A6 6 0 1 1 2 -5.6" stroke="#FFFFFF" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        <path d="M0.4 -8.4L4 -5.4L0.2 -2.8Z" fill="#FFFFFF" />
      </g>
    </g>
  );
}

/** 모니터(옆자리) — 왼쪽으로 멀어지게 비틀어 그림 */
function SideMonitor({ x, y, s, skew }: { x: number; y: number; s: number; skew: number }) {
  return (
    <g transform={`translate(${x} ${y}) skewY(${skew}) scale(${s})`}>
      <rect x={-5} y={-5} width={110} height={74} rx={3} fill={T.bezel} />
      <RegScreen w={100} h={64} />
      <path d="M44 69h12l4 14h-20z" fill="#10141C" />
    </g>
  );
}

export function DE4Art() {
  const ids = useArtIds('de4');
  const sx = 112;
  const sy = 34;
  const sw = 176;
  const sh = 118;
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wall], [1, T.wallLow]]} />
        <VGrad ids={ids} name="desk" stops={[[0, T.deskLit], [0.35, T.desk], [1, '#1E2432']]} />
        <GlowDef ids={ids} name="glow" color={T.glow} core={0.8} mid={0.3} />
        <GlowDef ids={ids} name="glowSm" color={T.glow} core={0.6} mid={0.2} />
        <VGrad ids={ids} name="sleeve" x1="0" x2="1" y1="0" y2="0" stops={[[0, DE.hoodieLit], [0.45, DE.hoodie], [1, DE.hoodieDeep]]} />
        <VignetteDef ids={ids} color="#05070E" o={0.7} />
      </defs>

      {/* 뒤 — 어둑한 벽 · 블라인드 틈의 가는 낮빛 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <path d="M0 0H140V58H0Z" fill={T.blind} />
      <g stroke={T.day} strokeWidth={0.8} opacity={0.5}>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M0 ${5 + i * 6}H140`} />
        ))}
      </g>
      <path d="M0 58H140" stroke="#11161F" strokeWidth={2} />
      <path d="M200 0V30" stroke="#2A3448" strokeWidth={1} />

      {/* 왼쪽으로 줄지은 옆자리 모니터(멀수록 작고 흐리게) */}
      <g opacity={0.55}>
        <SideMonitor x={-2} y={82} s={0.3} skew={8} />
        <Glow ids={ids} name="glowSm" cx={14} cy={96} rx={30} ry={20} />
      </g>
      <g opacity={0.8}>
        <SideMonitor x={30} y={78} s={0.44} skew={10} />
        <Glow ids={ids} name="glowSm" cx={52} cy={98} rx={44} ry={28} />
      </g>
      {/* 오른쪽 옆자리 모니터(반만) */}
      <g>
        <SideMonitor x={318} y={58} s={0.8} skew={-12} />
        <Glow ids={ids} name="glowSm" cx={360} cy={86} rx={60} ry={40} />
      </g>

      {/* 책상 */}
      <path d="M0 150H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 150H400" stroke="#6A7EA0" strokeWidth={1} opacity={0.7} />

      {/* 왼쪽 옆자리 학생 뒷모습(자기 화면 빛을 머리 위에 받음) */}
      <g>
        <path d="M18 150Q16 122 34 118H58Q76 122 74 150Z" fill="#0E131E" />
        <ellipse cx={46} cy={104} rx={12} ry={13} fill="#0E131E" />
        <path d="M36 94Q46 88 56 94" stroke="#9FC2F2" strokeWidth={1.4} fill="none" opacity={0.7} />
        <path d="M22 124Q30 118 40 118" stroke="#9FC2F2" strokeWidth={1.2} fill="none" opacity={0.5} />
        {/* 의자 등받이가 아래를 가림 */}
        <path d="M14 140Q14 132 22 132H70Q78 132 78 140V176H14Z" fill="#1A2030" />
        <path d="M16 136Q18 132 24 132H68" stroke="#4E6488" strokeWidth={1.2} fill="none" opacity={0.7} />
      </g>

      {/* 내 모니터 — 빛이 책상에 */}
      <Glow ids={ids} name="glow" cx={200} cy={170} rx={190} ry={70} o={0.6} className="oap-art-flicker" />
      <path d="M188 152h24l6 16h-36z" fill="#10141C" />
      <path d="M170 168h60v4h-60z" fill="#10141C" />
      <rect x={sx - 7} y={sy - 7} width={sw + 14} height={sh + 14} rx={4} fill={T.bezel} />
      <g transform={`translate(${sx} ${sy})`} className="oap-art-flicker">
        <RegScreen w={sw} h={sh} full clock />
      </g>
      {/* 화살표 커서 — 새로 고침 단추 위 */}
      <g transform={`translate(${sx + sw * 0.8} ${sy + sh * 0.735})`}>
        <path d="M0 0V10.4L2.8 7.8L4.8 12L6.6 11.2L4.6 7.1H8.4Z" fill="#FFFFFF" stroke="#1B1F2B" strokeWidth={0.8} strokeLinejoin="round" />
      </g>
      <path d={`M${sx} ${sy}l40 0l-40 34z`} fill="#FFFFFF" opacity={0.06} />

      {/* 앞 — 키보드(왼쪽) */}
      <g>
        <path d="M62 206L196 198L204 232L60 242Z" fill="#11161F" />
        <path d="M66 208L193 200.6L199 228L64 237Z" fill="#232A38" />
        <g stroke="#3A4458" strokeWidth={0.7}>
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${66 - i * 0.4} ${213 + i * 5.2}L${194 + i * 1.2} ${205 + i * 5}`} />
          ))}
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${74 + i * 9} ${208 - i * 0.5}L${73 + i * 9.4} ${236 - i * 0.6}`} />
          ))}
        </g>
        <path d="M66 208L193 200.6" stroke="#8FB4E8" strokeWidth={0.8} opacity={0.6} />
      </g>

      {/* 마우스 패드 */}
      <path d="M222 196L338 192L346 256L216 260Z" fill="#161B26" />
      <path d="M222 196L338 192" stroke="#5A6E92" strokeWidth={0.8} opacity={0.6} />
      {/* 소매(오른쪽 아래 모서리로) */}
      <path d="M276 252Q296 238 316 244L400 266V300H306Z" fill={ids.url('sleeve')} />
      <path d="M310 272q30 -4 58 6M336 290q24 -4 48 4" stroke={DE.hoodieShade} strokeWidth={1.4} fill="none" strokeLinecap="round" />

      {/* 마우스 + 오른손 — 같은 틀에서 조금 기울임(손목이 오른쪽 아래) */}
      <g transform="translate(270 214) rotate(-14)">
        {/* 마우스 그림자 · 몸통 · 단추 */}
        <ellipse cx={3} cy={22} rx={20} ry={6} fill="#05070C" opacity={0.55} />
        <path d="M-15 -8Q-15 -27 0 -28Q15 -27 15 -8L14 12Q12 24 0 24Q-12 24 -14 12Z" fill="#D9DEE6" />
        <path d="M0 -28V-6M-14.6 -6H14.6" stroke="#A3ACBA" strokeWidth={0.8} />
        <path d="M-13 -14Q-12 -26 0 -27" stroke="#FFFFFF" strokeWidth={1.4} fill="none" opacity={0.85} />
        <rect x={-2.2} y={-23} width={4.4} height={8} rx={2.2} fill="#7E8898" />
        {/* 검지가 떠 있는 왼쪽 단추 — 화면 빛이 그대로 닿아 밝음, 그 위에 손가락 그림자 */}
        <path d="M-14 -10Q-13 -24 -1 -26.4V-7H-14Z" fill="#EEF3FA" opacity={0.7} />
        {/* 검지 — 단추에서 살짝 들려 중지와 틈이 벌어지고, 그 틈으로 단추 위 그림자가 보임 */}
        <ellipse cx={-3.4} cy={-13.6} rx={2.6} ry={5.6} fill="#283044" opacity={0.55} />
        <path d="M-6.8 -2L-8.4 -19" stroke="#B4805F" strokeWidth={7.2} strokeLinecap="round" />
        <path d="M-6.8 -2L-8.4 -19" stroke={P.skin} strokeWidth={6} strokeLinecap="round" />
        <g strokeLinecap="round" fill="none">
          {/* 손가락 윤곽 · 살 — 엄지(왼쪽 옆면), 중지(오른쪽 단추), 약지 · 새끼(오른쪽 옆면) */}
          <path d="M-12.4 8L-16.6 -5" stroke="#B4805F" strokeWidth={7.2} />
          <path d="M1 -5L1.6 -23.4" stroke="#B4805F" strokeWidth={7.4} />
          <path d="M7 -4L10.6 -19" stroke="#B4805F" strokeWidth={6.8} />
          <path d="M12 -1L15.8 -11.6" stroke="#B4805F" strokeWidth={6} />
          <path d="M-12.4 8L-16.6 -5" stroke="#E9BC98" strokeWidth={6} />
          <path d="M1 -5L1.6 -23.4" stroke={P.skin} strokeWidth={6.2} />
          <path d="M7 -4L10.6 -19" stroke={P.skin} strokeWidth={5.6} />
          <path d="M12 -1L15.8 -11.6" stroke="#E6B690" strokeWidth={4.8} />
        </g>
        {/* 손등 — 마우스 뒤쪽 절반을 덮고 손목으로 */}
        <path d="M-13 -2Q-8 -8 2 -8.6Q12 -8 16 -2Q18 8 14 18Q12 26 10 36L0 38Q-2 28 -7 22Q-14 14 -13 -2Z" fill={P.skin} stroke="#B4805F" strokeWidth={0.7} strokeLinejoin="round" />
        <path d="M-11 -19Q-8.4 -23.4 -5.8 -19" stroke="#E8F2FF" strokeWidth={1} fill="none" />
        {/* 손톱 */}
        <g fill="#FCEBDD" stroke="#D6A586" strokeWidth={0.45}>
          <ellipse cx={-8.2} cy={-17.8} rx={2} ry={2.4} transform="rotate(-6 -8.2 -17.8)" />
          <ellipse cx={1.6} cy={-22} rx={2.1} ry={2.5} />
          <ellipse cx={10.2} cy={-17.6} rx={1.9} ry={2.2} transform="rotate(14 10.2 -17.6)" />
          <ellipse cx={15.4} cy={-10.4} rx={1.6} ry={1.9} transform="rotate(20 15.4 -10.4)" />
          <ellipse cx={-16.2} cy={-3.6} rx={1.8} ry={2.2} transform="rotate(-18 -16.2 -3.6)" />
        </g>
        {/* 마디 주름 */}
        <path d="M-10 -12q2.4 0.9 4.6 0M-1 -15q2.4 0.9 4.8 0M6.6 -12q2.2 0.9 4.4 0.4M12.2 -6.4q1.8 0.8 3.6 0.4" stroke={P.skinShade} strokeWidth={0.7} fill="none" />
        {/* 손등 마디 둔덕 · 힘줄 · 손목 쪽 그늘 */}
        <g fill="#F8DCC6">
          <ellipse cx={-6} cy={-5.4} rx={2.8} ry={1.6} />
          <ellipse cx={1} cy={-6.2} rx={3} ry={1.7} />
          <ellipse cx={7.6} cy={-4.4} rx={2.6} ry={1.5} />
          <ellipse cx={12.4} cy={-1.4} rx={2} ry={1.3} />
        </g>
        <path d="M-5 -1l-1 12M1 -1.6l0 13M7 -1l1 11" stroke={P.skinShade} strokeWidth={0.6} opacity={0.4} fill="none" />
        <path d="M-6 20Q4 24 12 18" stroke={P.skinShade} strokeWidth={2.4} opacity={0.35} fill="none" />
        {/* 모니터 쪽(위) 푸른 흰빛 */}
        <path d="M-11 -3Q0 -10 14 -3.4" stroke="#DCEBFF" strokeWidth={1.2} fill="none" opacity={0.8} strokeLinecap="round" />
        <path d="M-1.4 -24.4Q1.6 -27.4 4.6 -24.4M7.6 -20Q10.4 -22.6 13 -19.6" stroke="#E8F2FF" strokeWidth={0.9} fill="none" opacity={0.9} strokeLinecap="round" />
      </g>
      {/* 소매 끝 고무단(손목을 덮음) */}
      <path d="M272 250Q292 236 314 242L318 252Q296 248 278 260Z" fill={DE.hoodieShade} />
      <path d="M274 249Q294 237 313 242" stroke={DE.hoodieLit} strokeWidth={1.2} fill="none" />

      <Vignette ids={ids} />
    </>
  );
}
