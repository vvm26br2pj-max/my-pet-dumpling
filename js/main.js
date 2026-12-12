/* My Pet Dumpling — boot, ticking clock, autosave */
(function (DG) {
  let saveAcc = 0;

  function checkAway() {
    const p = DG.pet(); if (!p) return null;
    const wasAsleep = p.asleep;
    const stageBefore = DG.realStageIndex();
    const info = DG.updateNeeds();
    if (info) { info.stageBefore = stageBefore; info.wokeUp = wasAsleep && !p.asleep; info.nightSleep = p.asleep && DG.isNight(); DG.save(); }
    return info;
  }

  function tick() {
    const p = DG.pet(); if (!p) return;
    const info = checkAway();
    const onHome = DG.ui.current() === 'home';
    if (info && onHome && !DG.ui.anyModal()) { DG._holdMilestones = true; DG.Menus.welcomeBack(info); }
    // at night your other dumplings go to their rooms: only the main one stays (swapped over once you're home and not busy)
    if (DG.isNight() && DG.mainPet() !== DG.pet() && onHome && DG.Home && !DG.Home.isBusy() && DG.sendToRooms()) DG.Home.nightSwap();
    else DG.tuckInOthers();
    // bedtime: at night the dumpling heads to bed by itself (only while you're on the home screen)
    if (onHome && DG.Home && !DG.Home.isBusy() && DG.nightCheck()) DG.Home.bedtime();
    if (onHome && !DG._holdMilestones) DG.Menus.checkMilestones();
    if (++saveAcc >= 5) { saveAcc = 0; DG.save(); }
  }

  function boot() {
    DG.load();
    if (DG.pet()) {
      DG.sendToRooms(true); // opening the game at night: the main dumpling is the one who's up
      const info = checkAway();
      if (!info) DG.nightCheck();
      DG.save();
      if (info) DG._holdMilestones = true;
      DG.ui.show('home');
      if (info) DG.Menus.welcomeBack(info);
      else if (DG.Menus.lowNeedsWarning()) DG._holdMilestones = true; // opening the game with a need under 20: say growing has stopped
      if (DG.policeReturn) DG.policeReturn(info ? 2500 : 900); // closed the game while a hide-and-seeker had your coins
    } else DG.ui.show('adopt');
    if (DG.iap) DG.iap.start(); // App Store app: local prices, and anything paid for but not yet delivered

    setInterval(tick, 1000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) DG.save(); else tick(); });
    window.addEventListener('pagehide', () => DG.save());
    window.addEventListener('beforeunload', () => DG.save());
    const unlock = () => DG.audio.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('touchend', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyD') { e.preventDefault(); DG.Menus.devPanel(); }
    });
    if (/[?&]dev=1/.test(location.search)) DG.Menus.devPanel();
    // iPhone: stop double-tap zoom and pinch zoom from fighting with the game
    document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
    const setVh = () => document.documentElement.style.setProperty('--vh', window.innerHeight * 0.01 + 'px');
    setVh(); window.addEventListener('resize', setVh);
    if (DG.ui.isTouch()) document.body.classList.add('touch');
  }

  // the welcome-back modal releases the milestone hold when closed
  const origWelcome = () => DG.Menus.welcomeBack;
  document.addEventListener('DOMContentLoaded', () => {
    const wb = origWelcome();
    DG.Menus.welcomeBack = function (info) {
      DG._holdMilestones = true;
      wb(info);
      const obs = setInterval(() => { if (!DG.ui.anyModal()) { DG._holdMilestones = false; clearInterval(obs); DG.Menus.checkMilestones(); } }, 300);
    };
    boot();
  });
})(window.DG);

/* the dumpling on the "turn me upright" screen */
(function () {
  const cv = document.getElementById('rotate-pet'); if (!cv || !window.DG || !DG.draw) return;
  const draw = () => { const c = cv.getContext('2d'), p = DG.pet && DG.pet(); c.clearRect(0, 0, cv.width, cv.height);
    DG.draw.dumpling(c, { type: (p && p.type) || 'bao', look: p && p.look, x: 120, y: 200, size: 160, mood: 'joy', t: 0, shadow: false }); };
  try { draw(); } catch (e) { /* not ready */ }
  window.addEventListener('orientationchange', () => setTimeout(() => { try { draw(); } catch (e) {} }, 100));
})();

/* press-and-hold shouldn't open the copy/save menu or drag pictures around (your saved photo and painting still can) */
(function () {
  const keep = (t) => t && t.closest && t.closest('input, textarea, [contenteditable="true"], .ph-out, .pt-done');
  document.addEventListener('contextmenu', (e) => { if (!keep(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (!keep(e.target)) e.preventDefault(); });
  document.addEventListener('selectstart', (e) => { if (!keep(e.target)) e.preventDefault(); });
})();
