/**
 * game.js
 * Main simulation loop, Egyptian street backdrop, mouse/touch click & drag
 * controls with HiDPI scaling, collapsible live Side Upgrades Panel,
 * localStorage auto-save, Day Timer, Combo Streak, and endless Shift flow.
 */
window.KosharyShop = window.KosharyShop || {};

(function () {
  const { CONFIG, I18n, SoundFX, ParticleSystem, CounterStation, CustomerManager, HelperCrew, UpgradeShop } =
    window.KosharyShop;

  const SAVE_KEY = "ostaKosharySaveV1";
  const DEVICE_KEY = "ostaKosharyDeviceMode";
  const shopShell = document.getElementById("shopShell");
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // Overlays & DOM refs
  const startOverlay = document.getElementById("startOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const dayCompleteOverlay = document.getElementById("dayCompleteOverlay");
  const shopOverlay = document.getElementById("shopOverlay");

  const hudSummaryChip = document.getElementById("hudSummaryChip");
  const sideShopToggleBtn = document.getElementById("sideShopToggleBtn");
  const affordableCountBadge = document.getElementById("affordableCountBadge");
  const sideUpgradesPanel = document.getElementById("sideUpgradesPanel");
  const sideShopList = document.getElementById("sideShopList");
  const sideShopWallet = document.getElementById("sideShopWallet");
  const sideShopCloseBtn = document.getElementById("sideShopCloseBtn");
  const sideResetBtn = document.getElementById("sideResetBtn");

  const deviceModeBtn = document.getElementById("deviceModeBtn");
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const devicePickerStart = document.getElementById("devicePickerStart");
  const langBtn = document.getElementById("langBtn");
  const startLangBtn = document.getElementById("startLangBtn");
  const startResetBtn = document.getElementById("startResetBtn");
  const muteBtn = document.getElementById("muteBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const startBtn = document.getElementById("startBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartPauseBtn = document.getElementById("restartPauseBtn");
  const quickNextDayBtn = document.getElementById("quickNextDayBtn");
  const openShopBtn = document.getElementById("openShopBtn");
  const nextDayBtn = document.getElementById("nextDayBtn");

  const dayCompleteTitle = document.getElementById("dayCompleteTitle");
  const dayCompleteSubtitle = document.getElementById("dayCompleteSubtitle");
  const dayEarnedVal = document.getElementById("dayEarnedVal");
  const dayBowlsVal = document.getElementById("dayBowlsVal");
  const dayWalletVal = document.getElementById("dayWalletVal");

  const soundFX = new SoundFX();
  const particles = new ParticleSystem();
  const counter = new CounterStation();
  const customers = new CustomerManager();
  const helpers = new HelperCrew();
  const shop = new UpgradeShop(
    document.getElementById("shopGrid"),
    document.getElementById("shopWallet"),
    soundFX
  );

  const STATE = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    DAY_COMPLETE: "DAY_COMPLETE",
    SHOP: "SHOP",
  };

  function defaultUpgrades() {
    return {
      pourSpeed: 0,
      extraSlot: 0,
      patience: 0,
      bigTips: 0,
      autoTakleya: 0,
      prepAssistant: 0,
      cashierHelper: 0,
      deliveryRider: 0,
    };
  }

  const game = {
    state: STATE.MENU,
    day: 1,
    dayTimeLeft: CONFIG.DAY_DURATION,
    dayCash: 0,
    dayGoal: CONFIG.getDayGoal(1),
    dayBowls: 0,
    wallet: 0,
    totalCash: 0,
    bestCash: 0,
    combo: 0,
    goalBonusClaimed: false,
    hasSavedRun: false,
    deviceMode: "laptop",
    upgrades: defaultUpgrades(),
    shakeTimer: 0,
    bgTime: 0,
  };

  // Drag-and-drop state
  const drag = {
    active: false,
    kind: null,
    slotIndex: -1,
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
  };

  // --- Device Mode & Safe Fullscreen ---
  const DEVICE_MODES = ["laptop", "tablet", "mobile"];

  function detectDefaultDevice() {
    const w = typeof window !== "undefined" ? window.innerWidth || 1024 : 1024;
    if (w <= 640) return "mobile";
    if (w <= 1024) return "tablet";
    return "laptop";
  }

  function loadDeviceMode() {
    try {
      const saved = localStorage.getItem(DEVICE_KEY);
      if (DEVICE_MODES.includes(saved)) return saved;
    } catch (_) {}
    return detectDefaultDevice();
  }

  function getDeviceLabel(mode) {
    if (mode === "mobile") return I18n.t("deviceMobile");
    if (mode === "tablet") return I18n.t("deviceTablet");
    return I18n.t("deviceLaptop");
  }

  function applyDeviceMode(mode) {
    if (!DEVICE_MODES.includes(mode)) mode = "laptop";
    game.deviceMode = mode;
    try {
      localStorage.setItem(DEVICE_KEY, mode);
    } catch (_) {}

    if (typeof document !== "undefined" && document.documentElement && document.documentElement.setAttribute) {
      document.documentElement.setAttribute("data-device", mode);
    }
    if (deviceModeBtn) {
      deviceModeBtn.textContent = getDeviceLabel(mode);
    }
    if (devicePickerStart && typeof devicePickerStart.querySelectorAll === "function") {
      devicePickerStart.querySelectorAll("[data-device-choice]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-device-choice") === mode);
      });
    }
    syncCanvasResolution();
  }

  function isFullscreenActive() {
    if (typeof document === "undefined") return false;
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function enterFullscreenSafe() {
    try {
      const target = shopShell || document.documentElement;
      if (!target || isFullscreenActive()) return;
      const req = target.requestFullscreen || target.webkitRequestFullscreen;
      if (typeof req === "function") {
        const res = req.call(target);
        if (res && typeof res.catch === "function") {
          res.catch(() => {}); // Graceful fallback if browser blocks Fullscreen
        }
      }
    } catch (_) {}
  }

  function exitFullscreenSafe() {
    try {
      if (!isFullscreenActive()) return;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exit === "function") {
        const res = exit.call(document);
        if (res && typeof res.catch === "function") res.catch(() => {});
      }
    } catch (_) {}
  }

  function toggleFullscreen() {
    if (isFullscreenActive()) {
      exitFullscreenSafe();
    } else {
      enterFullscreenSafe();
    }
  }

  function syncFullscreenState() {
    const active = isFullscreenActive();
    if (shopShell) {
      shopShell.classList.toggle("is-fullscreen", active);
    }
    if (fullscreenBtn) {
      fullscreenBtn.textContent = active ? I18n.t("fullscreenExit") : I18n.t("fullscreenEnter");
    }
    syncCanvasResolution();
  }

  // --- HiDPI / Retina Canvas Scaling ---
  function syncCanvasResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(CONFIG.CANVAS_WIDTH * dpr);
    const targetH = Math.round(CONFIG.CANVAS_HEIGHT * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    if (typeof ctx.setTransform === "function") {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  // --- Safe Auto-Save & Persistence ---
  function saveProgress() {
    try {
      const payload = {
        day: game.day,
        wallet: game.wallet,
        totalCash: game.totalCash,
        bestCash: game.bestCash,
        combo: game.combo,
        upgrades: game.upgrades,
        muted: soundFX.muted,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      localStorage.setItem("ostaKosharyBestCash", String(game.bestCash));
      game.hasSavedRun =
        game.day > 1 ||
        game.wallet > 0 ||
        game.totalCash > 0 ||
        Object.values(game.upgrades).some((v) => v > 0);
    } catch (_) {
      // Ignore storage quota/privacy-mode errors gracefully
    }
  }

  function loadProgress() {
    try {
      const legacyBest = Number(localStorage.getItem("ostaKosharyBestCash") || 0);
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        game.bestCash = legacyBest;
        return;
      }
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object") return;

      game.day = Math.max(1, Number(data.day) || 1);
      game.wallet = Math.max(0, Number(data.wallet) || 0);
      game.totalCash = Math.max(0, Number(data.totalCash) || 0);
      game.bestCash = Math.max(legacyBest, Number(data.bestCash) || 0);
      game.combo = Math.max(0, Number(data.combo) || 0);
      game.upgrades = { ...defaultUpgrades(), ...(data.upgrades || {}) };
      if (data.muted) {
        soundFX.muted = true;
      }
      game.dayGoal = CONFIG.getDayGoal(game.day);
      game.hasSavedRun =
        game.day > 1 ||
        game.wallet > 0 ||
        game.totalCash > 0 ||
        Object.values(game.upgrades).some((v) => v > 0);
    } catch (_) {
      // Corrupt save fallback
    }
  }

  function resetAllProgress(stayInMenu = false) {
    game.day = 1;
    game.wallet = 0;
    game.totalCash = 0;
    game.combo = 0;
    game.upgrades = defaultUpgrades();
    game.hasSavedRun = false;
    saveProgress();
    if (stayInMenu) {
      game.dayGoal = CONFIG.getDayGoal(1);
      game.dayCash = 0;
      counter.resetDay(game.upgrades);
      customers.resetDay();
      helpers.resetDay();
      refreshAllTexts();
      showOverlay(startOverlay);
      game.state = STATE.MENU;
    } else {
      startDay(1);
    }
  }

  function showOverlay(target) {
    [startOverlay, pauseOverlay, dayCompleteOverlay, shopOverlay].forEach(
      (ov) => ov.classList.toggle("active", ov === target)
    );
  }

  function updateSummaryChip() {
    hudSummaryChip.textContent = I18n.t("hudChip", {
      day: game.day,
      cash: game.dayCash,
      goal: game.dayGoal,
    });
  }

  function updateMuteLabel() {
    muteBtn.textContent = soundFX.muted ? I18n.t("soundOff") : I18n.t("soundOn");
  }

  function updateStartScreenActions() {
    if (game.hasSavedRun) {
      startBtn.textContent = I18n.t("continueBtn", { day: game.day });
      if (startResetBtn) startResetBtn.hidden = false;
    } else {
      startBtn.textContent = I18n.t("startBtn");
      if (startResetBtn) startResetBtn.hidden = true;
    }
  }

  function updateAffordableBadge() {
    const count = shop.countAffordable(game.wallet, game.upgrades);
    if (affordableCountBadge) {
      affordableCountBadge.hidden = count === 0;
      affordableCountBadge.textContent = String(count);
    }
  }

  /** Purchases an upgrade from either the Side Panel or End-of-Day Shop with instant live effect. */
  function handlePurchaseUpgrade(upgradeId, cost) {
    if (game.wallet < cost) return false;
    game.wallet -= cost;
    game.upgrades[upgradeId] = (game.upgrades[upgradeId] || 0) + 1;

    if (upgradeId === "extraSlot") {
      counter.extraSlotUnlocked = true;
      particles.addReaction(counter.slots[1].x, counter.slots[1].y - 50, I18n.t("upgrades.extraSlot.name"), "#38d399", 0.95);
    } else if (upgradeId === "autoTakleya") {
      counter.autoRefillTakleya = true;
      counter.takleyaStock = counter.takleyaMax;
    } else if (upgradeId === "prepAssistant") {
      particles.emitCoins(942, 230, 10);
      particles.addReaction(942, 195, I18n.t("upgrades.prepAssistant.name"), "#38d399", 0.95);
    } else if (upgradeId === "cashierHelper") {
      particles.emitCoins(80, 230, 10);
      particles.addReaction(80, 195, I18n.t("upgrades.cashierHelper.name"), "#38d399", 0.95);
    } else if (upgradeId === "deliveryRider") {
      helpers.riderSpawnTimer = Math.min(helpers.riderSpawnTimer, 2.0);
    }

    saveProgress();
    renderSidePanel();
    if (game.state === STATE.SHOP) renderShopOverlay();
    if (game.state === STATE.DAY_COMPLETE) renderDayCompleteText();
    updateAffordableBadge();
    return true;
  }

  function renderSidePanel() {
    shop.renderInto(sideShopList, sideShopWallet, game.wallet, game.upgrades, handlePurchaseUpgrade);
    updateAffordableBadge();
  }

  function refreshAllTexts() {
    I18n.applyDomTranslations();
    updateMuteLabel();
    updateSummaryChip();
    updateStartScreenActions();
    applyDeviceMode(game.deviceMode);
    syncFullscreenState();
    renderSidePanel();
    if (game.state === STATE.DAY_COMPLETE) renderDayCompleteText();
    if (game.state === STATE.SHOP) renderShopOverlay();
  }

  function startOrContinueRun() {
    soundFX.unlock();
    enterFullscreenSafe();
    startDay(game.day);
  }

  function startDay(dayNum) {
    game.day = dayNum;
    game.dayTimeLeft = CONFIG.DAY_DURATION;
    game.dayCash = 0;
    game.dayBowls = 0;
    game.dayGoal = CONFIG.getDayGoal(dayNum);
    game.goalBonusClaimed = false;

    counter.resetDay(game.upgrades);
    customers.resetDay();
    helpers.resetDay();
    particles.clear();
    customers.spawnCustomer(game.day, game.upgrades);

    game.state = STATE.PLAYING;
    showOverlay(null);
    saveProgress();
    updateSummaryChip();
    renderSidePanel();
  }

  function togglePause() {
    if (game.state === STATE.PLAYING) {
      game.state = STATE.PAUSED;
      showOverlay(pauseOverlay);
    } else if (game.state === STATE.PAUSED) {
      game.state = STATE.PLAYING;
      showOverlay(null);
    }
  }

  function toggleSidePanel(forceOpen = null) {
    const shouldCollapse =
      forceOpen === null
        ? !sideUpgradesPanel.classList.contains("collapsed")
        : !forceOpen;
    sideUpgradesPanel.classList.toggle("collapsed", shouldCollapse);
    if (!shouldCollapse) renderSidePanel();
  }

  /** Light, fun penalty on wrong order or impatient customer — never closes the shop! */
  function applyMistakePenalty(fx, fy) {
    game.combo = 0;
    game.shakeTimer = 0.22;
    const fee = Math.min(5, game.wallet);
    if (fee > 0) {
      game.wallet -= fee;
      particles.addReaction(fx, fy, I18n.t("mistakeFee", { fee }), "#ff9f1c", 0.92);
    } else {
      particles.addReaction(fx, fy, I18n.t("mistakeNotice"), "#ff9f1c", 0.92);
    }
    saveProgress();
    renderSidePanel();
  }

  function renderDayCompleteText() {
    const curr = I18n.t("currency");
    const metGoal = game.dayCash >= game.dayGoal;
    dayCompleteTitle.textContent = I18n.t("dayTitle", { day: game.day });
    dayCompleteSubtitle.textContent = metGoal
      ? I18n.t("daySubtitleMet", { goal: game.dayGoal })
      : I18n.t("daySubtitleKeepGoing", { cash: game.dayCash });
    dayEarnedVal.textContent = `${game.dayCash} ${curr}`;
    dayBowlsVal.textContent = String(game.dayBowls);
    dayWalletVal.textContent = `${game.wallet} ${curr}`;
  }

  function endDay() {
    // Award +25 EGP bonus if daily target reached; shop always stays open!
    if (game.dayCash >= game.dayGoal && !game.goalBonusClaimed) {
      game.goalBonusClaimed = true;
      game.wallet += 25;
      game.totalCash += 25;
    }
    if (game.totalCash > game.bestCash) {
      game.bestCash = game.totalCash;
    }

    game.state = STATE.DAY_COMPLETE;
    saveProgress();
    renderDayCompleteText();
    renderSidePanel();
    showOverlay(dayCompleteOverlay);
    soundFX.playDayComplete();
  }

  function renderShopOverlay() {
    shop.render(game.wallet, game.upgrades, handlePurchaseUpgrade);
  }

  function openShop() {
    game.state = STATE.SHOP;
    renderShopOverlay();
    showOverlay(shopOverlay);
  }

  function awardSuccessfulServe(baseEarned) {
    game.combo += 1;
    const comboBonus = Math.min(18, (game.combo - 1) * 3);
    const total = baseEarned + comboBonus;
    game.dayCash += total;
    game.wallet += total;
    game.totalCash += total;
    if (game.totalCash > game.bestCash) game.bestCash = game.totalCash;
    game.dayBowls += 1;
    saveProgress();
    updateSummaryChip();
    renderSidePanel();
    return total;
  }

  function attemptServe(slotIndex, customerIdx) {
    const slot = counter.slots[slotIndex];
    if (!slot || !slot.hasBowl || slot.pouring) return false;
    if (slot.ingredients.length === 0) {
      particles.addReaction(slot.x, slot.y - 52, I18n.t("bowlEmpty"), "#ff595e", 0.9);
      return false;
    }

    const result = customers.serveCustomer(
      customerIdx,
      slot.ingredients,
      game.upgrades,
      soundFX,
      particles
    );
    if (!result) return false;

    slot.hasBowl = false;
    slot.ingredients = [];
    slot.pouring = null;

    if (result.accurate) {
      awardSuccessfulServe(result.earned);
    } else {
      const cust = customers.slots[customerIdx];
      applyMistakePenalty(cust ? cust.x : slot.x, 150);
    }
    return true;
  }

  function attemptServeDelivery(slotIndex) {
    const slot = counter.slots[slotIndex];
    if (!slot || !slot.hasBowl || slot.pouring) return false;
    if (slot.ingredients.length === 0) {
      particles.addReaction(slot.x, slot.y - 52, I18n.t("bowlEmpty"), "#ff595e", 0.9);
      return false;
    }

    const result = helpers.serveDelivery(
      slot.ingredients,
      game.upgrades,
      soundFX,
      particles
    );
    if (!result) return false;

    slot.hasBowl = false;
    slot.ingredients = [];
    slot.pouring = null;

    if (result.accurate) {
      awardSuccessfulServe(result.earned);
    } else {
      game.combo = 0;
      game.shakeTimer = 0.2;
      saveProgress();
    }
    return true;
  }

  // --- Safe 2-click Reset Confirmation ---
  function bindSafeReset(btn, stayInMenu) {
    if (!btn) return;
    let confirmTimer = null;
    btn.addEventListener("click", () => {
      if (!btn.classList.contains("confirming")) {
        btn.classList.add("confirming");
        btn.textContent = I18n.t("resetConfirmBtn");
        clearTimeout(confirmTimer);
        confirmTimer = setTimeout(() => {
          btn.classList.remove("confirming");
          btn.textContent = I18n.t("resetBtn");
        }, 3500);
        return;
      }
      clearTimeout(confirmTimer);
      btn.classList.remove("confirming");
      btn.textContent = I18n.t("resetBtn");
      resetAllProgress(stayInMenu);
    });
  }

  // --- Pointer (Mouse + Touch) Conversion & Handlers ---
  function getCanvasPos(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * CONFIG.CANVAS_WIDTH,
      y: ((clientY - rect.top) / rect.height) * CONFIG.CANVAS_HEIGHT,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (game.state !== STATE.PLAYING) return;
    soundFX.unlock();
    const { x, y } = getCanvasPos(e.clientX, e.clientY);

    const hit = counter.hitTest(x, y);
    if (hit) {
      if (hit.type === "bowl_stack") {
        drag.active = true;
        drag.kind = "empty_bowl";
        drag.x = x;
        drag.y = y;
        drag.startX = x;
        drag.startY = y;
        return;
      }

      if (hit.type === "slot") {
        counter.activeSlotIndex = hit.index;
        if (hit.slot.hasBowl && !hit.slot.pouring) {
          drag.active = true;
          drag.kind = "prep_bowl";
          drag.slotIndex = hit.index;
          drag.x = x;
          drag.y = y;
          drag.startX = x;
          drag.startY = y;
        }
        return;
      }

      if (hit.type === "pot") {
        counter.usePot(hit.id, game.upgrades, soundFX, particles);
        return;
      }

      if (hit.type === "trash") {
        counter.discardSlot(counter.activeSlotIndex, soundFX, particles);
        return;
      }
    }

    if (helpers.hitTestDelivery(x, y)) {
      attemptServeDelivery(counter.activeSlotIndex);
      return;
    }

    const custIdx = customers.hitTest(x, y);
    if (custIdx !== -1) {
      attemptServe(counter.activeSlotIndex, custIdx);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!drag.active) return;
    const pos = getCanvasPos(e.clientX, e.clientY);
    drag.x = pos.x;
    drag.y = pos.y;
  });

  function finishPointerDrag(e) {
    if (!drag.active) return;
    const pos = getCanvasPos(e.clientX, e.clientY);
    const movedDist = Math.hypot(pos.x - drag.startX, pos.y - drag.startY);

    if (drag.kind === "empty_bowl") {
      const hit = counter.hitTest(pos.x, pos.y);
      if (movedDist < 16) {
        counter.grabEmptyBowl(soundFX);
      } else if (hit && hit.type === "slot") {
        counter.grabEmptyBowl(soundFX, hit.index);
      } else if (pos.y > 310) {
        counter.grabEmptyBowl(soundFX);
      }
    } else if (drag.kind === "prep_bowl") {
      const hit = counter.hitTest(pos.x, pos.y);
      if (hit && hit.type === "trash") {
        counter.discardSlot(drag.slotIndex, soundFX, particles);
      } else if (helpers.hitTestDelivery(pos.x, pos.y)) {
        attemptServeDelivery(drag.slotIndex);
      } else {
        const custIdx = customers.hitTest(pos.x, pos.y);
        if (custIdx !== -1) {
          attemptServe(drag.slotIndex, custIdx);
        }
      }
    }

    drag.active = false;
    drag.kind = null;
    drag.slotIndex = -1;
  }

  window.addEventListener("pointerup", finishPointerDrag);
  window.addEventListener("pointercancel", () => {
    drag.active = false;
    drag.kind = null;
    drag.slotIndex = -1;
  });
  window.addEventListener("resize", syncCanvasResolution);
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("fullscreenchange", syncFullscreenState);
    document.addEventListener("webkitfullscreenchange", syncFullscreenState);
  }

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    soundFX.unlock();
    if (e.code === "KeyM") {
      soundFX.toggleMute();
      saveProgress();
      updateMuteLabel();
      return;
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      if (game.state === STATE.PLAYING || game.state === STATE.PAUSED) togglePause();
      return;
    }
    if (game.state !== STATE.PLAYING) return;

    if (e.code === "Space") {
      e.preventDefault();
      counter.grabEmptyBowl(soundFX);
      return;
    }

    const potIndex = Number(e.key) - 1;
    if (potIndex >= 0 && potIndex < CONFIG.INGREDIENTS.length) {
      counter.usePot(CONFIG.INGREDIENTS[potIndex].id, game.upgrades, soundFX, particles);
    }
  });

  // UI Buttons
  const handleLangToggle = () => {
    I18n.toggleLang();
    refreshAllTexts();
  };
  langBtn.addEventListener("click", handleLangToggle);
  if (startLangBtn) startLangBtn.addEventListener("click", handleLangToggle);

  sideShopToggleBtn.addEventListener("click", () => toggleSidePanel());
  sideShopCloseBtn.addEventListener("click", () => toggleSidePanel(false));

  if (deviceModeBtn) {
    deviceModeBtn.addEventListener("click", () => {
      const nextIdx = (DEVICE_MODES.indexOf(game.deviceMode) + 1) % DEVICE_MODES.length;
      applyDeviceMode(DEVICE_MODES[nextIdx]);
    });
  }

  if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", toggleFullscreen);
  }

  if (devicePickerStart && typeof devicePickerStart.querySelectorAll === "function") {
    devicePickerStart.querySelectorAll("[data-device-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.getAttribute("data-device-choice");
        applyDeviceMode(chosen);
        enterFullscreenSafe();
      });
    });
  }

  startBtn.addEventListener("click", startOrContinueRun);
  resumeBtn.addEventListener("click", togglePause);
  openShopBtn.addEventListener("click", openShop);
  quickNextDayBtn.addEventListener("click", () => startDay(game.day + 1));
  nextDayBtn.addEventListener("click", () => startDay(game.day + 1));
  pauseBtn.addEventListener("click", togglePause);
  muteBtn.addEventListener("click", () => {
    soundFX.unlock();
    soundFX.toggleMute();
    saveProgress();
    updateMuteLabel();
  });

  bindSafeReset(startResetBtn, true);
  bindSafeReset(restartPauseBtn, false);
  bindSafeReset(sideResetBtn, true);

  // --- Update Loop ---
  function update(dt) {
    game.bgTime += dt;
    if (game.shakeTimer > 0) game.shakeTimer = Math.max(0, game.shakeTimer - dt);

    if (game.state !== STATE.PLAYING) return;

    game.dayTimeLeft -= dt;
    counter.update(dt, soundFX, particles);
    helpers.update(dt, game.day, game.upgrades, counter, customers, soundFX, particles);
    particles.update(dt);

    customers.update(dt, game.day, game.upgrades, soundFX, particles, (cust) => {
      applyMistakePenalty(cust.x, 150);
    });

    if (game.state === STATE.PLAYING && game.dayTimeLeft <= 0) {
      game.dayTimeLeft = 0;
      endDay();
    }
  }

  // --- Render Scene ---
  function render() {
    ctx.save();
    if (game.shakeTimer > 0) {
      ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
    }

    drawEgyptianStreetBackdrop();
    const activeSlot = counter.getActiveSlot();
    const activeIngs = activeSlot && activeSlot.hasBowl ? activeSlot.ingredients : [];

    helpers.draw(ctx, game.upgrades, activeIngs);
    customers.draw(ctx, activeIngs);
    counter.draw(ctx, drag.active && drag.kind === "prep_bowl" ? drag.slotIndex : -1);
    particles.draw(ctx);

    if (drag.active) {
      if (drag.kind === "empty_bowl") {
        counter.drawKosharyBowl(ctx, drag.x, drag.y, 40, []);
      } else if (drag.kind === "prep_bowl") {
        const s = counter.slots[drag.slotIndex];
        if (s) counter.drawKosharyBowl(ctx, drag.x, drag.y, 44, s.ingredients);
      }
    }

    if (game.state !== STATE.MENU) {
      drawTopHUD();
    }

    ctx.restore();
  }

  function drawEgyptianStreetBackdrop() {
    const w = CONFIG.CANVAS_WIDTH;
    const outline = CONFIG.OUTLINE;

    const sky = ctx.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, "#5cb8ff");
    sky.addColorStop(0.6, "#ffd28f");
    sky.addColorStop(1, "#ffae63");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 320);

    const buildings = [
      { x: 0, w: 155, h: 175, c: "#e6b88a" },
      { x: 145, w: 180, h: 215, c: "#d99b6c" },
      { x: 320, w: 160, h: 160, c: "#f0c89c" },
      { x: 475, w: 200, h: 205, c: "#cf8b5d" },
      { x: 670, w: 170, h: 185, c: "#eab683" },
      { x: 835, w: 195, h: 220, c: "#d89868" },
    ];
    for (const b of buildings) {
      ctx.fillStyle = b.c;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3;
      ctx.fillRect(b.x, 310 - b.h, b.w, b.h);
      ctx.strokeRect(b.x, 310 - b.h, b.w, b.h);

      ctx.fillStyle = "#5c3b28";
      for (let wx = b.x + 24; wx < b.x + b.w - 30; wx += 48) {
        ctx.beginPath();
        ctx.roundRect(wx, 310 - b.h + 34, 22, 34, [11, 11, 0, 0]);
        ctx.fill();
      }
    }

    ctx.fillStyle = "#d99b26";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.fillRect(10, 0, 18, 312);
    ctx.strokeRect(10, 0, 18, 312);
    ctx.fillRect(w - 28, 0, 18, 312);
    ctx.strokeRect(w - 28, 0, 18, 312);

    const stripeColors = ["#d9362b", "#ffca3a", "#1b9aaa", "#fff6e5"];
    const scallopW = 64;
    for (let i = 0; i < w / scallopW; i++) {
      ctx.fillStyle = stripeColors[i % stripeColors.length];
      ctx.beginPath();
      ctx.moveTo(i * scallopW, 0);
      ctx.lineTo((i + 1) * scallopW, 0);
      ctx.lineTo((i + 1) * scallopW, 24);
      ctx.arc(i * scallopW + scallopW / 2, 24, scallopW / 2, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawTopHUD() {
    const outline = CONFIG.OUTLINE;
    const rtl = I18n.isRTL();
    const secs = Math.ceil(game.dayTimeLeft);
    const timeText = I18n.t("hudTime", { secs });
    const cashText = I18n.t("hudCash", { cash: game.dayCash, goal: game.dayGoal });
    const walletText = I18n.t("hudWallet", { wallet: game.wallet });
    const goalMet = game.dayCash >= game.dayGoal;
    const statusText = goalMet
      ? I18n.t("goalMetBadge")
      : `🔥 ${I18n.t("comboLabel", { n: game.combo })}`;

    ctx.save();
    ctx.font = I18n.getFont(900, 15.5);
    ctx.direction = rtl ? "rtl" : "ltr";

    // Left HUD pill: Day Timer & Cash Target
    ctx.fillStyle = "rgba(26, 17, 13, 0.84)";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(38, 12, 424, 44, 12);
    ctx.fill();
    ctx.stroke();

    if (rtl) {
      ctx.textAlign = "right";
      ctx.fillStyle = secs <= 12 ? "#ff595e" : "#ffca3a";
      ctx.fillText(timeText, 444, 39);
      ctx.fillStyle = goalMet ? "#38d399" : "#fff6e5";
      ctx.fillText(cashText, 316, 39);
    } else {
      ctx.textAlign = "left";
      ctx.fillStyle = secs <= 12 ? "#ff595e" : "#ffca3a";
      ctx.fillText(timeText, 54, 39);
      ctx.fillStyle = goalMet ? "#38d399" : "#fff6e5";
      ctx.fillText(cashText, 168, 39);
    }

    // Right HUD pill: Wallet + Combo / Goal Met badge (no lives / no game over)
    ctx.fillStyle = "rgba(26, 17, 13, 0.84)";
    ctx.beginPath();
    ctx.roundRect(574, 12, 412, 44, 12);
    ctx.fill();
    ctx.stroke();

    if (rtl) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffca3a";
      ctx.fillText(walletText, 970, 39);
      ctx.textAlign = "left";
      ctx.fillStyle = goalMet ? "#38d399" : game.combo > 0 ? "#ff9f1c" : "#cad3f5";
      ctx.fillText(statusText, 592, 39);
    } else {
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffca3a";
      ctx.fillText(walletText, 592, 39);
      ctx.textAlign = "right";
      ctx.fillStyle = goalMet ? "#38d399" : game.combo > 0 ? "#ff9f1c" : "#cad3f5";
      ctx.fillText(statusText, 968, 39);
    }

    ctx.restore();
  }

  // Initialize DPR canvas, restore device mode & saved progress, and start render loop
  syncCanvasResolution();
  loadProgress();
  game.deviceMode = loadDeviceMode();
  counter.resetDay(game.upgrades);
  refreshAllTexts();

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
