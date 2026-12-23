/** 16비트 스테레오 WAV 로 바꾼다. 어디서나 열리고 따로 받을 라이브러리가 없다 */
export function encodeWav(channels: readonly Float32Array[], sampleRate: number): ArrayBuffer {
  const count = channels.length;
  const frames = channels[0]?.length ?? 0;
  const bytes = frames * count * 2;
  const out = new ArrayBuffer(44 + bytes);
  const v = new DataView(out);
  const text = (at: number, t: string) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  v.setUint32(4, 36 + bytes, true);
  text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, count, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * count * 2, true);
  v.setUint16(32, count * 2, true);
  v.setUint16(34, 16, true);
  text(36, 'data');
  v.setUint32(40, bytes, true);
  const pcm = new Int16Array(out, 44);
  for (let c = 0; c < count; c++) {
    const d = channels[c]!;
    for (let i = 0; i < frames; i++) pcm[i * count + c] = Math.round(Math.max(-1, Math.min(1, d[i]!)) * 32767);
  }
  return out;
}

export function saveWav(buf: AudioBuffer, name: string) {
  const channels = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const url = URL.createObjectURL(new Blob([encodeWav(channels, buf.sampleRate)], { type: 'audio/wav' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  // 사파리는 바로 지우면 저장이 취소된다
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
