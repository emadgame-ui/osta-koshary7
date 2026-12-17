/**
 * counter.js
 * 2.5D First-Person Koshary Cart Counter:
 *  - Stack of empty bowls (click or drag to prep mat)
 *  - 1 or 2 Prep Slots (with layered visual bowl assembly + sauce pour bar)
 *  - 7 Interactive Ingredient Pots/Containers with hotkeys, steam & bounce
 *  - Trash Bin for discarding mistakes
 *  - Shared cartoon ingredient icon renderer (also used by customer bubbles)
 */
window.KosharyShop = window.KosharyShop || {};

window.KosharyShop.drawIngredientIcon = function drawIngredientIcon(ctx, id, x, y, r = 14) {
  const outline = window.KosharyShop.CONFIG.OUTLINE;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;

  if (id === "rice") {
    ctx.fillStyle = "#f4ebd0";
    ctx.beginPath();
    ctx.arc(0, 1, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#6e472b";
    for (const [dx, dy] of [[-4, -3], [4, 2], [-2, 5], [5, -4], [0, 0]]) {
      ctx.beginPath();
      ctx.ellipse(dx * (r / 14), dy * (r / 14), 2.3, 1.4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === "pasta") {
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#b87414";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-3, -1, r * 0.4, 0.2, Math.PI + 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4, 2, r * 0.35, -0.4, Math.PI - 0.3);
    ctx.stroke();
  } else if (id === "hommos") {
    ctx.fillStyle = "#f2c166";
    for (const [dx, dy] of [[-5, -3], [5, -3], [0, 4], [-5, 5], [5, 5]]) {
      ctx.beginPath();
      ctx.arc(dx * (r / 14), dy * (r / 14), r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (id === "salsa") {
    ctx.fillStyle = "#e03429";
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.95, 2, 0, r);
    ctx.quadraticCurveTo(-r * 0.95, 2, 0, -r);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ff8a80";
    ctx.beginPath();
    ctx.arc(-3, 2, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "daa") {
    ctx.fillStyle = "#f4e698";
    ctx.beginPath();
    ctx.roundRect(-r * 0.48, -r * 0.45, r * 0.96, r * 1.25, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#c8b24b";
    ctx.fillRect(-r * 0.24, -r * 0.9, r * 0.48, r * 0.45);
    ctx.strokeRect(-r * 0.24, -r * 0.9, r * 0.48, r * 0.45);
  } else if (id === "shatta") {
    ctx.fillStyle = "#ff3326";
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.4);
    ctx.quadraticCurveTo(r * 0.85, -r * 0.2, r * 0.35, r * 0.9);
    ctx.quadraticCurveTo(-r * 0.65, r * 0.3, -r * 0.55, -r * 0.4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#38b000";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.4);
    ctx.lineTo(-r * 0.75, -r * 0.85);
    ctx.stroke();
  } else if (id === "takleya") {
    ctx.strokeStyle = "#6e3512";
    ctx.lineWidth = 3.5;
    for (const [dx, dy] of [[-4, -2], [4, 0], [-1, 4]]) {
      ctx.beginPath();
      ctx.ellipse(dx * (r / 14), dy * (r / 14), r * 0.42, r * 0.24, 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#d18442";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = "#6e3512";
      ctx.lineWidth = 3.5;
    }
  }

  ctx.restore();
};

window.KosharyShop.CounterStation = class CounterStation {
  constructor() {
    this.time = 0;
    this.steamTimer = 0;

    // Empty bowl stack & Trash bin hitboxes
    this.bowlStack = { x: 86, y: 410, w: 96, h: 78, bounce: 0 };
    this.trashBin = { x: 86, y: 525, w: 88, h: 86, wobble: 0 };

    // Prep slots (1 unlocked by default, 2 with upgrade)
    this.slots = [
      this._createSlot(0, 265, 488),
      this._createSlot(1, 395, 488),
    ];
    this.activeSlotIndex = 0;
    this.extraSlotUnlocked = false;

    // Takleya finite stock (unless Auto-Refill upgrade is owned)
    this.takleyaStock = 6;
    this.takleyaMax = 6;
    this.autoRefillTakleya = false;

    // 7 Interactive Pots in 2.5D staggered layout
    const coords = {
      rice:    { x: 525, y: 356, r: 44 },
      pasta:   { x: 638, y: 356, r: 44 },
      hommos:  { x: 752, y: 356, r: 42 },
      salsa:   { x: 868, y: 356, r: 44 },
      daa:     { x: 575, y: 486, r: 44 },
      shatta:  { x: 710, y: 486, r: 44 },
      takleya: { x: 852, y: 486, r: 48 },
    };

    this.pots = window.KosharyShop.CONFIG.INGREDIENTS.map((ing) => ({
      ...ing,
      ...coords[ing.id],
      bounce: 0,
    }));
  }

  _createSlot(index, x, y) {
    return {
      index,
      x,
      y,
      r: 56,
      hasBowl: false,
      ingredients: [], // ordered list of added ingredient IDs
      bounce: 0,
      pouring: null,   // { id, timer, total, color }
    };
  }

  resetDay(upgrades) {
    this.extraSlotUnlocked = (upgrades.extraSlot || 0) > 0;
    this.autoRefillTakleya = (upgrades.autoTakleya || 0) > 0;
    this.takleyaStock = this.takleyaMax;
    this.activeSlotIndex = 0;
    this.slots.forEach((s) => {
      s.hasBowl = false;
      s.ingredients = [];
      s.bounce = 0;
      s.pouring = null;
    });
  }

  getActiveSlot() {
    const unlockedCount = this.extraSlotUnlocked ? 2 : 1;
    if (this.activeSlotIndex >= unlockedCount) this.activeSlotIndex = 0;
    return this.slots[this.activeSlotIndex];
  }

  getUnlockedSlots() {
    return this.extraSlotUnlocked ? this.slots : [this.slots[0]];
  }

  /** Places an empty bowl into a specific slot or first free unlocked slot. */
  grabEmptyBowl(soundFX, targetSlotIndex = null) {
    const unlocked = this.getUnlockedSlots();
    let slot = targetSlotIndex !== null ? unlocked[targetSlotIndex] : null;
    if (!slot || slot.hasBowl) {
      slot = unlocked.find((s) => !s.hasBowl);
    }
    if (!slot) return null;

    slot.hasBowl = true;
    slot.ingredients = [];
    slot.pouring = null;
    slot.bounce = 1;
    this.bowlStack.bounce = 1;
    this.activeSlotIndex = slot.index;
    soundFX.playBowlPlace();
    return slot;
  }

  /** Adds an ingredient to the currently active prep bowl (or refills Takleya if empty). */
  usePot(potId, upgrades, soundFX, particles) {
    const pot = this.pots.find((p) => p.id === potId);
    if (!pot) return { ok: false };
    pot.bounce = 1;

    // Handle Takleya stock refill click
    if (pot.id === "takleya" && !this.autoRefillTakleya && this.takleyaStock <= 0) {
      const I18n = window.KosharyShop.I18n;
      this.takleyaStock = this.takleyaMax;
      particles.emitSplash(pot.x, pot.y - 12, "#d18442", 10);
      particles.addReaction(pot.x, pot.y - 45, I18n.t("refilled"), "#ffca3a", 0.95);
      soundFX.playSprinkle();
      return { ok: true, refilled: true };
    }

    const I18n = window.KosharyShop.I18n;
    const slot = this.getActiveSlot();
    if (!slot.hasBowl) {
      particles.addReaction(slot.x, slot.y - 50, I18n.t("grabBowlFirst"), "#ff595e", 0.9);
      return { ok: false, reason: "no_bowl" };
    }

    if (slot.pouring) {
      return { ok: false, reason: "busy" };
    }

    if (slot.ingredients.includes(pot.id)) {
      particles.addReaction(slot.x, slot.y - 55, I18n.t("alreadyAdded"), "#ffd166", 0.85);
      return { ok: false, reason: "duplicate" };
    }

    if (pot.id === "takleya" && !this.autoRefillTakleya) {
      this.takleyaStock = Math.max(0, this.takleyaStock - 1);
    }

    // Sauce pouring animation vs instant scoop/sprinkle
    if (pot.type === "pour") {
      const speedMult =
        1 + (upgrades.pourSpeed || 0) * 0.35 + (upgrades.prepAssistant || 0) * 0.25;
      const dur = pot.pourTime / speedMult;
      slot.pouring = {
        id: pot.id,
        timer: dur,
        total: dur,
        color: pot.color,
      };
      soundFX.playPourSauce();
      particles.emitSplash(slot.x, slot.y - 15, pot.color, 8);
      return { ok: true, startedPour: true };
    }

    this._commitIngredient(slot, pot, soundFX, particles);
    return { ok: true };
  }

  _commitIngredient(slot, pot, soundFX, particles) {
    slot.ingredients.push(pot.id);
    slot.bounce = 1;
    particles.emitSplash(slot.x, slot.y - 12, pot.color, 10);

    const I18n = window.KosharyShop.I18n;
    if (pot.id === "shatta") {
      particles.addReaction(slot.x, slot.y - 58, I18n.t("reactions.shatta"), "#ff595e", 0.95);
      soundFX.playSprinkle();
    } else if (pot.id === "takleya") {
      particles.addReaction(slot.x, slot.y - 58, I18n.t("reactions.takleya"), "#ffca3a", 0.95);
      soundFX.playSprinkle();
    } else if (pot.type === "pour") {
      particles.addReaction(slot.x, slot.y - 58, I18n.t("reactions.add"), "#fff6e5", 0.88);
    } else {
      particles.addReaction(slot.x, slot.y - 58, I18n.t("reactions.add"), "#fff6e5", 0.88);
      soundFX.playScoop();
    }
  }

  discardSlot(slotIndex, soundFX, particles) {
    const slot = this.slots[slotIndex];
    if (!slot || !slot.hasBowl) return false;
    slot.hasBowl = false;
    slot.ingredients = [];
    slot.pouring = null;
    this.trashBin.wobble = 1;
    particles.emitSplash(this.trashBin.x, this.trashBin.y - 25, "#9e8e7b", 9);
    particles.addReaction(
      this.trashBin.x,
      this.trashBin.y - 52,
      window.KosharyShop.I18n.t("dumped"),
      "#ffd166",
      0.85
    );
    soundFX.playTrash();
    return true;
  }

  update(dt, soundFX, particles) {
    this.time += dt;
    this.steamTimer -= dt;
    if (this.steamTimer <= 0) {
      this.steamTimer = 0.24;
      // Steam from hot rice, pasta, hommos & salsa pots
      const hotPots = this.pots.slice(0, 4);
      const pick = hotPots[Math.floor(Math.random() * hotPots.length)];
      particles.emitSteam(pick.x, pick.y - 28);
    }

    if (this.bowlStack.bounce > 0) this.bowlStack.bounce = Math.max(0, this.bowlStack.bounce - dt * 5);
    if (this.trashBin.wobble > 0) this.trashBin.wobble = Math.max(0, this.trashBin.wobble - dt * 4);

    for (const p of this.pots) {
      if (p.bounce > 0) p.bounce = Math.max(0, p.bounce - dt * 5);
    }

    for (const slot of this.slots) {
      if (slot.bounce > 0) slot.bounce = Math.max(0, slot.bounce - dt * 5);
      if (slot.pouring) {
        slot.pouring.timer -= dt;
        if (slot.pouring.timer <= 0) {
          const pot = this.pots.find((p) => p.id === slot.pouring.id);
          slot.pouring = null;
          if (pot) this._commitIngredient(slot, pot, soundFX, particles);
        }
      }
    }
  }

  /** Hit-test counter interactables at canvas coordinates (x, y). */
  hitTest(x, y) {
    // 1. Bowl stack
    const bs = this.bowlStack;
    if (Math.abs(x - bs.x) <= bs.w / 2 && Math.abs(y - bs.y) <= bs.h / 2) {
      return { type: "bowl_stack" };
    }

    // 2. Trash bin
    const tb = this.trashBin;
    if (Math.abs(x - tb.x) <= tb.w / 2 && Math.abs(y - tb.y) <= tb.h / 2) {
      return { type: "trash" };
    }

    // 3. Prep slots
    for (const slot of this.getUnlockedSlots()) {
      const dx = x - slot.x;
      const dy = y - slot.y;
      if (dx * dx + dy * dy <= (slot.r + 6) * (slot.r + 6)) {
        return { type: "slot", index: slot.index, slot };
      }
    }

    // 4. Pots
    for (const pot of this.pots) {
      const dx = x - pot.x;
      const dy = y - pot.y;
      if (dx * dx + dy * dy <= (pot.r + 4) * (pot.r + 4)) {
        return { type: "pot", id: pot.id, pot };
      }
    }

    return null;
  }

  draw(ctx, draggingBowlSlot) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;

    // 1. 2.5D Angled Stainless & Wood Countertop
    ctx.save();
    const grad = ctx.createLinearGradient(0, 305, 0, 600);
    grad.addColorStop(0, "#d8dee8");
    grad.addColorStop(0.7, "#aeb8c7");
    grad.addColorStop(1, "#8d98ab");
    ctx.fillStyle = grad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 312);
    ctx.lineTo(1024, 312);
    ctx.lineTo(1024, 600);
    ctx.lineTo(0, 600);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm brass front counter edge trim
    ctx.fillStyle = "#c9853b";
    ctx.fillRect(0, 304, 1024, 14);
    ctx.strokeRect(0, 304, 1024, 14);

    // Subtle tile lines on stainless counter for 2.5D depth
    ctx.strokeStyle = "rgba(26, 17, 13, 0.14)";
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      const topX = i * 170;
      const botX = 512 + (topX - 512) * 1.28;
      ctx.beginPath();
      ctx.moveTo(topX, 318);
      ctx.lineTo(botX, 600);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Empty Bowl Stack
    this._drawBowlStack(ctx, outline);

    // 3. Trash Bin
    this._drawTrashBin(ctx, outline);

    // 4. Prep Mats & Bowls
    for (const slot of this.getUnlockedSlots()) {
      this._drawPrepSlot(ctx, slot, outline, draggingBowlSlot === slot.index);
    }

    // 5. 7 Ingredient Pots
    for (const pot of this.pots) {
      this._drawPot(ctx, pot, outline);
    }
  }

  _drawBowlStack(ctx, outline) {
    const b = this.bowlStack;
    const pop = Math.sin(b.bounce * Math.PI) * 0.12;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(1 + pop, 1 - pop * 0.6);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // 4 stacked bowls
    for (let i = 0; i < 4; i++) {
      const yOff = 18 - i * 10;
      ctx.fillStyle = i % 2 === 0 ? "#fff6e5" : "#ffe2b0";
      ctx.beginPath();
      ctx.ellipse(0, yOff, 36, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Top bowl interior
    ctx.fillStyle = "#e8d1aa";
    ctx.beginPath();
    ctx.ellipse(0, -12, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    this._drawLabelPill(ctx, 0, 42, window.KosharyShop.I18n.t("bowlsLabel"), "#ffca3a");
    ctx.restore();
  }

  _drawTrashBin(ctx, outline) {
    const t = this.trashBin;
    const rot = Math.sin(t.wobble * Math.PI * 3) * 0.15;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(rot);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // Bin body
    ctx.fillStyle = "#5c6473";
    ctx.beginPath();
    ctx.moveTo(-28, -14);
    ctx.lineTo(28, -14);
    ctx.lineTo(22, 32);
    ctx.lineTo(-22, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim
    ctx.fillStyle = "#8590a3";
    ctx.beginPath();
    ctx.ellipse(0, -14, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#2b2f38";
    ctx.beginPath();
    ctx.ellipse(0, -14, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    this._drawLabelPill(ctx, 0, 48, window.KosharyShop.I18n.t("trashLabel"), "#ff595e", "#fff");
    ctx.restore();
  }

  _drawPrepSlot(ctx, slot, outline, isBeingDragged) {
    const I18n = window.KosharyShop.I18n;
    const isActive = slot.index === this.activeSlotIndex;
    ctx.save();
    ctx.translate(slot.x, slot.y);

    // Colorful Egyptian khayamiya prep mat
    ctx.fillStyle = isActive ? "#fff1c7" : "#e3d4b7";
    ctx.strokeStyle = isActive ? "#ff9f1c" : outline;
    ctx.lineWidth = isActive ? 4 : 3;
    ctx.beginPath();
    ctx.roundRect(-58, -46, 116, 92, 16);
    ctx.fill();
    ctx.stroke();

    if (slot.hasBowl && !isBeingDragged) {
      const pop = Math.sin(slot.bounce * Math.PI) * 0.14;
      ctx.scale(1 + pop, 1 - pop * 0.5);
      this.drawKosharyBowl(ctx, 0, -2, 42, slot.ingredients);

      // Pouring progress bar
      if (slot.pouring) {
        const frac = 1 - slot.pouring.timer / slot.pouring.total;
        ctx.fillStyle = "#1a110d";
        ctx.fillRect(-38, -56, 76, 10);
        ctx.fillStyle = slot.pouring.color;
        ctx.fillRect(-36, -54, 72 * frac, 6);
      }
    } else if (!slot.hasBowl) {
      ctx.fillStyle = "rgba(26,17,13,0.45)";
      ctx.font = I18n.getFont(800, 12);
      ctx.direction = I18n.isRTL() ? "rtl" : "ltr";
      ctx.textAlign = "center";
      ctx.fillText(I18n.t("placeBowl"), 0, 4);
    }

    const badgeText =
      isActive && this.extraSlotUnlocked
        ? I18n.t("activeMat")
        : I18n.t("matLabel", { n: slot.index + 1 });
    this._drawLabelPill(ctx, 0, 56, badgeText, isActive ? "#38d399" : "#e6d7be");
    ctx.restore();
  }

  /** Draws a layered 2.5D bowl of Koshary (also reusable during drag). */
  drawKosharyBowl(ctx, x, y, r, ingredients) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // Bowl outer cup
    ctx.fillStyle = "#ffca3a";
    ctx.beginPath();
    ctx.ellipse(0, 12, r * 0.85, r * 0.42, 0, 0, Math.PI);
    ctx.lineTo(-r, -2);
    ctx.lineTo(r, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bowl rim & interior
    ctx.fillStyle = "#fff6e5";
    ctx.beginPath();
    ctx.ellipse(0, -2, r, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ead3ad";
    ctx.beginPath();
    ctx.ellipse(0, -2, r * 0.86, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layered ingredients
    if (ingredients.includes("rice")) {
      ctx.fillStyle = "#f4ebd0";
      ctx.beginPath();
      ctx.ellipse(0, -3, r * 0.78, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#7b5333";
      for (const [dx, dy] of [[-14, -5], [10, 2], [-4, 4], [15, -7], [-10, 6], [2, -9]]) {
        ctx.beginPath();
        ctx.ellipse(dx, dy, 3.2, 1.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (ingredients.includes("pasta")) {
      ctx.strokeStyle = "#d98f1e";
      ctx.lineWidth = 4;
      for (const [dx, dy, rot] of [[-12, -6, 0.4], [8, -8, -0.3], [12, 3, 0.8], [-6, 4, -0.5], [0, -2, 0.1]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 7, rot, rot + Math.PI * 1.1);
        ctx.stroke();
      }
    }

    if (ingredients.includes("hommos")) {
      ctx.fillStyle = "#f2c166";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.8;
      for (const [dx, dy] of [[-18, -2], [17, -3], [-10, 7], [11, 7], [0, -11]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (ingredients.includes("salsa")) {
      ctx.fillStyle = "rgba(217, 54, 43, 0.9)";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -3, r * 0.56, r * 0.28, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (ingredients.includes("daa")) {
      ctx.fillStyle = "rgba(244, 230, 152, 0.78)";
      ctx.beginPath();
      ctx.ellipse(-6, -4, r * 0.34, r * 0.16, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (ingredients.includes("shatta")) {
      ctx.fillStyle = "#ff3326";
      for (const [dx, dy] of [[-8, -5], [6, -2], [-2, 3], [9, -8]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (ingredients.includes("takleya")) {
      ctx.strokeStyle = "#5c2b0d";
      ctx.lineWidth = 4;
      for (const [dx, dy] of [[-9, -6], [7, -4], [0, 1], [-4, -10]]) {
        ctx.beginPath();
        ctx.ellipse(dx, dy, 8, 4.2, 0.3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#d18442";
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.strokeStyle = "#5c2b0d";
        ctx.lineWidth = 4;
      }
    }

    ctx.restore();
  }

  _drawPot(ctx, pot, outline) {
    const pop = Math.sin(pot.bounce * Math.PI) * 0.13;
    const isEmptyTakleya = pot.id === "takleya" && !this.autoRefillTakleya && this.takleyaStock <= 0;

    ctx.save();
    ctx.translate(pot.x, pot.y);
    ctx.scale(1 + pop, 1 - pop * 0.5);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // 2.5D Pot / Container cylinder base
    ctx.fillStyle = pot.potColor;
    ctx.beginPath();
    ctx.ellipse(0, 18, pot.r * 0.92, pot.r * 0.42, 0, 0, Math.PI);
    ctx.lineTo(-pot.r * 0.92, -4);
    ctx.lineTo(pot.r * 0.92, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Metallic rim
    ctx.fillStyle = "#e8edf5";
    ctx.beginPath();
    ctx.ellipse(0, -4, pot.r, pot.r * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pot contents
    ctx.fillStyle = isEmptyTakleya ? "#523a28" : pot.color;
    ctx.beginPath();
    ctx.ellipse(0, -4, pot.r * 0.82, pot.r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ingredient icon inside pot
    const I18n = window.KosharyShop.I18n;
    if (!isEmptyTakleya) {
      window.KosharyShop.drawIngredientIcon(ctx, pot.id, 0, -5, 13);
    } else {
      ctx.fillStyle = "#ffca3a";
      ctx.font = I18n.getFont(900, 12);
      ctx.direction = I18n.isRTL() ? "rtl" : "ltr";
      ctx.textAlign = "center";
      ctx.fillText(I18n.t("refillLabel"), 0, -1);
    }

    // Takleya stock dots
    if (pot.id === "takleya" && !this.autoRefillTakleya) {
      for (let i = 0; i < this.takleyaMax; i++) {
        ctx.fillStyle = i < this.takleyaStock ? "#ffca3a" : "#3a2b20";
        ctx.beginPath();
        ctx.arc(-22 + i * 9, 25, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    const shortLabel = I18n.t(`ingredients.${pot.id}.short`);
    this._drawLabelPill(
      ctx,
      0,
      42,
      `[${pot.hotkey}] ${shortLabel}`,
      isEmptyTakleya ? "#ff595e" : "#fff6e5",
      isEmptyTakleya ? "#fff" : "#1a110d"
    );
    ctx.restore();
  }

  _drawLabelPill(ctx, x, y, text, bg = "#fff6e5", fg = "#1a110d") {
    const I18n = window.KosharyShop.I18n;
    ctx.save();
    ctx.font = I18n.getFont(900, 11.5);
    ctx.direction = I18n.isRTL() ? "rtl" : "ltr";
    const w = Math.max(46, ctx.measureText(text).width + 16);
    ctx.fillStyle = bg;
    ctx.strokeStyle = window.KosharyShop.CONFIG.OUTLINE;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 10, w, 21, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }
};
