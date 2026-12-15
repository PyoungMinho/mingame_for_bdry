/**
 * suite — 편집실 3번 방. 불 꺼진 방에 모니터 여섯 대(위 3 · 아래 3)의 빛, 가운데 아래 화면은 타임라인.
 * 구도: 뒤 = 흡음판 벽과 문의 "3" 번호판, 중간 = 모니터 벽과 책상(키보드·조그 다이얼·머그), 앞 = 빈 편집 의자 뒷모습.
 * 화면 속 장면은 오늘 원본의 예고(창가 볕 · 출근길 브레이크등).
 * 움직임: 모니터 빛 떨림, 타임라인 재생선 깜빡임, 머그잔 김.
 */
import type { ReactNode } from 'react';
import { TIME, useArtIds } from './palette';
import { Glow, GlowDef, Label, Mug, PostIt, Steam, VGrad, Vignette, VignetteDef } from './parts';

const T = TIME.suite;

/** 모니터 한 대의 테두리 + 화면 바탕 */
function Bezel({ x, y, w = 86, h = 54, children, screen = '#0C1220' }: { x: number; y: number; w?: number; h?: number; children?: ReactNode; screen?: string }) {
  return (
    <g>
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} rx={2.5} fill="#05070C" />
      <rect x={x} y={y} width={w} height={h} fill={screen} />
      {children}
      <path d={`M${x} ${y}h${w * 0.5}l-${w * 0.2} ${h}h-${w * 0.3}z`} fill="#FFFFFF" opacity={0.04} />
    </g>
  );
}

export function SuiteArt() {
  const ids = useArtIds('suite');
  return (
    <>
      <defs>
        <VGrad ids={ids} name="wall" stops={[[0, T.wallLow], [0.55, T.wall], [1, '#0D1120']]} />
        <GlowDef ids={ids} name="blue" color={T.screen} core={0.75} mid={0.25} />
        <GlowDef ids={ids} name="warm" color="#FFC77A" core={0.7} mid={0.2} />
        <VGrad ids={ids} name="desk" stops={[[0, '#3A4460'], [0.25, '#232A3E'], [1, '#0E121D']]} />
        <VGrad ids={ids} name="sunroom" stops={[[0, '#8E6A6E'], [1, '#E4A86A']]} />
        <VGrad ids={ids} name="road" stops={[[0, '#C9D8E6'], [1, '#6F7B8C']]} />
        <VignetteDef ids={ids} color="#03050A" o={0.85} />
      </defs>

      {/* 원경 — 벽 · 흡음판 · 문 */}
      <rect width={400} height={300} fill={ids.url('wall')} />
      <g fill="#182036" opacity={0.9}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x={4 + i * 44} y={10} width={40} height={30} rx={2} />
        ))}
      </g>
      <g fill="#141B2E">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <rect key={i} x={26 + i * 44 - 22} y={180} width={40} height={10} rx={2} />
        ))}
      </g>
      {/* 문(왼쪽) + 번호판 3 */}
      <path d="M0 40H34V200H0Z" fill="#0C111E" />
      <path d="M34 40V200" stroke="#26304A" strokeWidth={2} />
      <rect x={8} y={60} width={18} height={14} rx={2} fill="#2A3350" />
      <Label x={17} y={71} size={11} c="#C9D6F0" weight={800}>
        3
      </Label>
      <circle cx={28} cy={128} r={2} fill="#3A4566" />

      {/* 모니터 빛이 벽에 번짐 */}
      <Glow ids={ids} name="blue" cx={200} cy={112} rx={210} ry={110} o={0.45} className="oap-art-flicker" />

      {/* 중경 — 모니터 여섯 대 */}
      {/* 위 왼쪽: 창가 볕 프리뷰 */}
      <Bezel x={62} y={52}>
        <rect x={62} y={52} width={86} height={54} fill={ids.url('sunroom')} />
        <rect x={70} y={60} width={24} height={30} fill="#FFE0A0" />
        <path d="M82 60v30M70 75h24" stroke="#8E6A6E" strokeWidth={1.6} />
        <path d="M94 62L148 92V106H112Z" fill="#FFD48A" opacity={0.45} />
        <path d="M118 88h22v4h-22z" fill="#5A3E3A" />
        <rect x={124} y={81} width={5} height={7} fill="#F4EFE6" />
      </Bezel>
      {/* 위 가운데: 출근길(브레이크등) */}
      <Bezel x={157} y={52}>
        <rect x={157} y={52} width={86} height={54} fill={ids.url('road')} />
        <path d="M157 78h86" stroke="#9FB0C2" strokeWidth={1} />
        <path d="M196 78L170 106H230L204 78Z" fill="#5E6878" />
        {[
          [186, 92, 12],
          [214, 92, 12],
          [200, 84, 7],
          [172, 85, 7],
          [228, 85, 7],
        ].map(([x, y, w], i) => (
          <g key={i}>
            <rect x={x - w / 2} y={y} width={w} height={w * 0.55} rx={1.5} fill="#3A4356" />
            <circle cx={x - w * 0.36} cy={y + w * 0.3} r={w * 0.1} fill="#FF4A3E" />
            <circle cx={x + w * 0.36} cy={y + w * 0.3} r={w * 0.1} fill="#FF4A3E" />
          </g>
        ))}
      </Bezel>
      {/* 위 오른쪽: 파형 스코프 */}
      <Bezel x={252} y={52} screen="#060A12">
        <path d="M256 96c6 -8 8 -24 14 -22s6 18 12 16s8 -30 14 -28s6 24 12 20s8 -14 14 -12s6 10 12 8s4 -6 8 -6" stroke="#66E3A6" strokeWidth={1.4} fill="none" opacity={0.85} />
        <path d="M256 100c6 -4 8 -12 14 -10s6 8 12 6s8 -16 14 -14s6 10 12 8s8 -6 14 -6s6 6 12 4s4 -2 8 -2" stroke="#66E3A6" strokeWidth={0.8} fill="none" opacity={0.4} />
        <path d="M256 62h78M256 74h78M256 86h78M256 98h78" stroke="#1F3A30" strokeWidth={0.6} />
      </Bezel>
      {/* 아래 왼쪽: 소스 목록(썸네일) */}
      <Bezel x={62} y={114}>
        <rect x={62} y={114} width={86} height={9} fill="#18213A" />
        {[0, 1, 2].map((j) =>
          [0, 1, 2].map((i) => (
            <g key={`${i}${j}`}>
              <rect x={66 + i * 27} y={126 + j * 14} width={22} height={10} rx={1} fill={['#C99A6A', '#8FA6BE', '#B8C4CC', '#E0B470', '#4A5C80', '#D6A0A0', '#6E8BB0', '#2A3866', '#A0A8C0'][i + j * 3]} opacity={0.8} />
            </g>
          )),
        )}
        <rect x={93} y={140} width={22} height={10} rx={1} fill="none" stroke="#FFD27A" strokeWidth={1.2} />
      </Bezel>
      {/* 아래 가운데: 타임라인 */}
      <Bezel x={157} y={114} screen="#0A0F1C">
        <rect x={157} y={114} width={86} height={8} fill="#1A2236" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M157 ${128 + i * 9}h86`} stroke="#18203A" strokeWidth={7} />
        ))}
        <rect x={162} y={125} width={26} height={6} rx={1} fill="#6C8CD5" />
        <rect x={190} y={125} width={18} height={6} rx={1} fill="#8E7AD0" />
        <rect x={210} y={125} width={30} height={6} rx={1} fill="#6C8CD5" />
        <rect x={168} y={134} width={40} height={6} rx={1} fill="#C98E5E" />
        <rect x={212} y={134} width={22} height={6} rx={1} fill="#C98E5E" />
        <rect x={162} y={143} width={70} height={6} rx={1} fill="#4FA77F" />
        <path d="M162 156c4 -4 6 4 10 0s6 -6 10 -1s6 3 10 -1s6 -4 10 0s6 3 10 -1s6 -2 10 0s6 2 8 0" stroke="#4FA77F" strokeWidth={1} fill="none" opacity={0.8} />
        <g className="oap-art-blink">
          <path d="M200 116v50" stroke="#FF5A4E" strokeWidth={1.4} />
          <path d="M196 114h8l-4 5z" fill="#FF5A4E" />
        </g>
      </Bezel>
      {/* 아래 오른쪽: 오디오 미터 */}
      <Bezel x={252} y={114} screen="#070B14">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const h = [30, 38, 22, 34, 18, 28, 40, 24][i];
          return (
            <g key={i}>
              <rect x={258 + i * 10} y={164 - h} width={6} height={h} fill="#3FCB86" opacity={0.85} />
              {h > 30 && <rect x={258 + i * 10} y={164 - h} width={6} height={h - 30} fill="#F2C14E" />}
            </g>
          );
        })}
      </Bezel>
      {/* 테두리에 붙은 포스트잇 */}
      <PostIt x={140} y={104} w={9} r={8} c="#FFD95E" lines={1} />
      <PostIt x={246} y={160} w={9} r={-6} c="#FF9FB0" lines={1} />

      {/* 책상 */}
      <path d="M0 186H400V300H0Z" fill={ids.url('desk')} />
      <path d="M0 186H400" stroke="#6E80B0" strokeWidth={1.4} opacity={0.6} />
      <Glow ids={ids} name="blue" cx={200} cy={196} rx={170} ry={22} o={0.6} />
      {/* 키보드·조그 다이얼 */}
      <path d="M150 204h96l6 14h-108z" fill="#1A1F2E" />
      <path d="M154 207h88M152 211h92M150 215h96" stroke="#3A4462" strokeWidth={1.4} strokeDasharray="4 1.6" />
      <ellipse cx={278} cy={212} rx={14} ry={6} fill="#1A1F2E" />
      <ellipse cx={278} cy={210} rx={10} ry={4} fill="#2C344C" />
      <path d="M270 208q8 -3 16 0" stroke="#8FB2FF" strokeWidth={0.8} fill="none" opacity={0.7} />
      {/* 머그 + 김 */}
      <Glow ids={ids} name="warm" cx={92} cy={200} rx={24} ry={8} o={0.3} />
      <Mug x={92} y={210} s={0.9} body="#D8DCE8" shade="#7A849E" rim="#EEF2FA" light={1} />
      <Steam x={92} y={188} s={0.7} c="#C9D8FF" o={0.4} />
      {/* 큐시트 종이 */}
      <path d="M300 196l38 -4l6 22l-40 4z" fill="#C7CFE2" />
      <path d="M306 200l26 -3M307 204l28 -3M308 208l20 -2" stroke="#7A86A6" strokeWidth={1} />

      {/* 근경 — 빈 편집 의자(뒷모습, 위 가장자리에 모니터 빛) */}
      <g>
        <ellipse cx={200} cy={298} rx={70} ry={8} fill="#000000" opacity={0.35} />
        <path d="M156 200q0 -14 14 -14h60q14 0 14 14v74q0 10 -10 10h-72q-10 0 -10 -10z" fill="#151A28" />
        <path d="M160 202q0 -12 12 -12h56q12 0 12 12" stroke="#9CC8FF" strokeWidth={2} fill="none" opacity={0.75} />
        <path d="M168 210h64M168 230h64M168 250h64M168 270h64" stroke="#1E2536" strokeWidth={2} />
        <path d="M156 214q-2 30 0 60" stroke="#9CC8FF" strokeWidth={1} opacity={0.3} />
        {/* 팔걸이 */}
        <path d="M138 248h22v8h-22zM240 248h22v8h-22z" fill="#10141F" />
        <path d="M142 256v44M258 256v44" stroke="#10141F" strokeWidth={5} />
        <path d="M138 248h22M240 248h22" stroke="#6E8CC6" strokeWidth={1} opacity={0.6} />
      </g>
      <Vignette ids={ids} />
    </>
  );
}
