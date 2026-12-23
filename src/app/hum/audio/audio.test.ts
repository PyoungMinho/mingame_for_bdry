import { describe, expect, it } from 'vitest';
import { measure, noteNameToMidi } from './samples';
import { encodeWav } from './wav';

const SR = 44100;

describe('악기 샘플 재기', () => {
  it('앞의 빈 소리를 찾아 건너뛴다', () => {
    const d = Float32Array.from({ length: SR }, (_, i) => (i < 0.05 * SR ? 0 : 0.3 * Math.sin(i * 0.05)));
    const m = measure(d, SR, false);
    expect(m.onset).toBeGreaterThan(0.035);
    expect(m.onset).toBeLessThan(0.05);
    expect(m.body).toBe(m.onset);
  });
  it('천천히 붙는 활 소리는 다 붙은 자리를 따로 안다', () => {
    const d = Float32Array.from({ length: SR * 2 }, (_, i) => Math.min(1, i / SR / 0.4) * 0.3 * Math.sin(i * 0.05));
    const m = measure(d, SR, true);
    expect(m.body).toBeGreaterThan(0.2);
    expect(m.body).toBeLessThan(0.4);
  });
  it('작게 녹음된 샘플은 키우고 크게 녹음된 샘플은 줄인다', () => {
    const at = (amp: number) => measure(Float32Array.from({ length: SR }, (_, i) => amp * Math.sin(i * 0.05)), SR, false).gain;
    expect(at(0.1)).toBeGreaterThan(1);
    expect(at(0.8)).toBeLessThan(1);
    expect(at(0.1) * 0.1).toBeCloseTo(at(0.2) * 0.2, 2);
  });
  it('소리가 없는 파일에도 숫자가 깨지지 않는다', () => {
    for (const v of Object.values(measure(new Float32Array(SR), SR, true))) expect(Number.isFinite(v)).toBe(true);
  });
  it('파일 이름을 음으로 읽는다', () => {
    expect([noteNameToMidi('C4'), noteNameToMidi('Fs2'), noteNameToMidi('As1')]).toEqual([60, 42, 34]);
    expect(() => noteNameToMidi('H2')).toThrow();
  });
});

describe('저장 파일', () => {
  it('머리말과 길이가 맞고, 넘치는 값은 잘린다', () => {
    const out = encodeWav([Float32Array.of(0, 1, -2), Float32Array.of(0.5, -1, 0)], 44100);
    const v = new DataView(out);
    const text = (at: number) => String.fromCharCode(...new Uint8Array(out, at, 4));
    expect([text(0), text(8), text(12), text(36)]).toEqual(['RIFF', 'WAVE', 'fmt ', 'data']);
    expect(out.byteLength).toBe(44 + 12);
    expect([v.getUint32(4, true), v.getUint16(22, true), v.getUint32(24, true), v.getUint32(40, true)]).toEqual([48, 2, 44100, 12]);
    expect([...new Int16Array(out, 44)]).toEqual([0, 16384, 32767, -32767, -32767, 0]);
  });
});
