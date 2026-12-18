/* 在畫面出現前先標記狀態，避免閃爍 */
(function () {
  const c = document.documentElement.classList; c.add('js');
  let wipe = false, seen = false, still = false;
  try {
    wipe = !!sessionStorage.getItem('wipe'); if (wipe) { c.add('enter'); sessionStorage.removeItem('wipe'); }
    seen = !!sessionStorage.getItem('intro'); still = !!localStorage.getItem('still');
  } catch {}
  // 載入動畫：第一次打開或重新整理時播放；站內換頁、減少動態、已暫停動畫時不播
  const nav = (performance.getEntriesByType('navigation')[0] || {}).type;
  if (wipe || still || location.hash || nav === 'back_forward' || (seen && nav !== 'reload') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try { sessionStorage.setItem('intro', 1); } catch {}
  c.add('intro', 'named'); setTimeout(() => c.remove('intro'), 9000); // 保險：動畫沒跑起來也會放行
})();
