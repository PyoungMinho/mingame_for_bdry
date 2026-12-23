/** 듣거나 부르는 동안 폰 화면이 저절로 꺼지지 않게 한다. 지원하지 않거나 거절되면 조용히 넘어간다 */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let over = false;
  const ask = () => {
    if (over || document.visibilityState !== 'visible') return;
    navigator.wakeLock
      ?.request('screen')
      .then((got) => {
        if (over) void got.release();
        else lock = got;
      })
      .catch(() => {});
  };
  ask();
  // 다른 화면에 다녀오면 풀려 있어서 다시 건다
  document.addEventListener('visibilitychange', ask);
  return () => {
    over = true;
    document.removeEventListener('visibilitychange', ask);
    void lock?.release().catch(() => {});
  };
}
