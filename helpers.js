/**
 * helpers.js
 * Unlockable animated 2D cartoon helpers behind/beside the Koshary counter:
 *  - Prep Assistant (صبي التجهيز): Auto-refills Takleya & speeds up prep/pouring.
 *  - Charmer Cashier (الكاشير اللطيف): Cheers customers with Egyptian lines, slows patience drain & boosts tips.
 *  - Delivery Rider (طيار الدليفري): Brings high-value timed phone orders.
 */
window.KosharyShop = window.KosharyShop || {};

window.KosharyShop.HelperCrew = class HelperCrew {
  constructor() {
    this.time = 0;
    this.resetDay();
  }

  resetDay() {
    this.time = 0;
    // Prep assistant state
    this.prepTimer = 0;
    this.prepActionAnim = 0;

    // Charmer cashier state
    this.cashierCooldown = 5.5;
    this.cashierQuote = "";
    this.cashierQuoteTimer = 0;
    this.cashierWaveAnim = 0;

    // Delivery rider state
    this.riderOrder = null; // { x, y, order, timer, maxTime, enterAnim, mood, exitTimer }
    this.riderSpawnTimer = 9.0;
  }

  _getRiderX(day) {
    // Fits cleanly in the gap between customer bodies/bubbles
    return day === 1 ? 512 : 354;
  }

  _generatePhoneOrder(day) {
    const order = ["rice", "pasta", "salsa"];
    const extras = ["hommos", "daa", "shatta", "takleya"].sort(() => Math.random() - 0.5);
    const extraCount = day === 1 ? 1 : 2;
    for (let i = 0; i < extraCount; i++) order.push(extras[i]);

    const canonical = window.KosharyShop.CONFIG.INGREDIENTS.map((i) => i.id);
    order.sort((a, b) => canonical.indexOf(a) - canonical.indexOf(b));
    return order;
  }

  update(dt, day, upgrades, counter, customers, soundFX, particles) {
    this.time += dt;
    const I18n = window.KosharyShop.I18n;

    // 1. Prep Assistant: auto-refills Takleya when low
    const prepLvl = upgrades.prepAssistant || 0;
    if (prepLvl > 0) {
      if (this.prepActionAnim > 0) this.prepActionAnim = Math.max(0, this.prepActionAnim - dt * 2.4);
      if (!counter.autoRefillTakleya && counter.takleyaStock <= 1) {
        this.prepTimer += dt;
        const delay = prepLvl >= 2 ? 0.25 : 0.6;
        if (this.prepTimer >= delay) {
          this.prepTimer = 0;
          counter.takleyaStock = counter.takleyaMax;
          this.prepActionAnim = 1;
          const takPot = counter.pots.find((p) => p.id === "takleya");
          if (takPot) {
            particles.emitSplash(takPot.x, takPot.y - 14, "#d18442", 9);
          }
          particles.addReaction(926, 205, I18n.t("helpers.prepRefill"), "#ffca3a", 0.9);
          soundFX.playSprinkle();
        }
      } else {
        this.prepTimer = 0;
      }
    }

    // 2. Charmer Cashier: cracks funny Egyptian lines to boost waiting customers' patience
    const cashierLvl = upgrades.cashierHelper || 0;
    if (cashierLvl > 0) {
      if (this.cashierQuoteTimer > 0) this.cashierQuoteTimer = Math.max(0, this.cashierQuoteTimer - dt);
      if (this.cashierWaveAnim > 0) this.cashierWaveAnim = Math.max(0, this.cashierWaveAnim - dt * 2);

      const waitingCustomers = customers.slots.filter((c) => c && c.mood === "waiting");
      if (waitingCustomers.length > 0) {
        this.cashierCooldown -= dt;
        if (this.cashierCooldown <= 0) {
          this.cashierCooldown = cashierLvl >= 2 ? 6.2 : 8.5;
          this.cashierQuote = I18n.t("helpers.cashierLines");
          this.cashierQuoteTimer = 3.1;
          this.cashierWaveAnim = 1;

          const boostFrac = cashierLvl >= 2 ? 0.22 : 0.14;
          for (const c of waitingCustomers) {
            c.patience = Math.min(c.maxPatience, c.patience + c.maxPatience * boostFrac);
            if (c.patience / c.maxPatience > 0.32) c.warned = false;
            particles.emitSplash(c.x, c.y - 68, "#38d399", 5);
          }
        }
      }
    }

    // 3. Delivery Rider: periodic high-value phone order
    const riderLvl = upgrades.deliveryRider || 0;
    if (riderLvl > 0) {
      if (!this.riderOrder) {
        this.riderSpawnTimer -= dt;
        if (this.riderSpawnTimer <= 0) {
          const order = this._generatePhoneOrder(day);
          const maxTime = (riderLvl >= 2 ? 22 : 18) + order.length * 1.4;
          this.riderOrder = {
            x: this._getRiderX(day),
            y: 288,
            order,
            timer: maxTime,
            maxTime,
            enterAnim: 0,
            mood: "waiting", // "waiting" | "done" | "missed"
            exitTimer: 0,
          };
          soundFX.playImpatientBell();
        }
      } else {
        const r = this.riderOrder;
        r.enterAnim = Math.min(1, r.enterAnim + dt * 5);

        if (r.mood !== "waiting") {
          r.exitTimer -= dt;
          if (r.exitTimer <= 0) {
            this.riderOrder = null;
            this.riderSpawnTimer = riderLvl >= 2 ? 12 : 16;
          }
        } else {
          r.timer -= dt;
          if (r.timer <= 0) {
            r.mood = "missed";
            r.exitTimer = 0.65;
            particles.addReaction(r.x, 152, I18n.t("helpers.deliveryMissed"), "#ff9f1c", 0.95);
            soundFX.playWrongOrder();
          }
        }
      }
    }
  }

  /** Serves a completed bowl to the Delivery Rider if active. */
  serveDelivery(bowlIngredients, upgrades, soundFX, particles) {
    const r = this.riderOrder;
    if (!r || r.mood !== "waiting") return null;

    const reqSet = new Set(r.order);
    const gotSet = new Set(bowlIngredients);
    const exactMatch =
      reqSet.size === gotSet.size && [...reqSet].every((id) => gotSet.has(id));

    if (exactMatch) {
      const riderLvl = upgrades.deliveryRider || 1;
      const tipMult = 1 + (upgrades.bigTips || 0) * 0.25 + (upgrades.cashierHelper || 0) * 0.15;
      const speedBonus = Math.round((r.timer / r.maxTime) * 26);
      const baseValue = 44 + r.order.length * 10;
      const earned = Math.round((baseValue + speedBonus) * tipMult * (riderLvl >= 2 ? 1.25 : 1));

      r.mood = "done";
      r.exitTimer = 0.6;
      const msg = window.KosharyShop.I18n.t("helpers.deliveryReward", { cash: earned });
      particles.emitCoins(r.x, 220, 18);
      particles.addReaction(r.x, 152, msg, "#38d399", 1.08);
      soundFX.playCashRegister();
      return { accurate: true, earned };
    }

    particles.addReaction(r.x, 152, window.KosharyShop.I18n.t("reactions.serveWrong"), "#ff595e", 0.95);
    soundFX.playWrongOrder();
    return { accurate: false, earned: 0 };
  }

  /** Click/drop hitbox strictly above the counter (y <= 304) so counter pots are never blocked. */
  hitTestDelivery(x, y) {
    const r = this.riderOrder;
    if (!r || r.mood !== "waiting") return false;
    return Math.abs(x - r.x) <= 86 && y >= 164 && y <= 304;
  }

  draw(ctx, upgrades, activeBowlIngredients = []) {
    if ((upgrades.cashierHelper || 0) > 0) {
      this._drawCashier(ctx);
    }
    if ((upgrades.prepAssistant || 0) > 0) {
      this._drawPrepAssistant(ctx);
    }
    if ((upgrades.deliveryRider || 0) > 0 && this.riderOrder) {
      this._drawDeliveryRider(ctx, this.riderOrder, activeBowlIngredients);
    }
  }

  _drawCashier(ctx) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;
    const I18n = window.KosharyShop.I18n;
    const x = 80;
    const y = 286;
    const bob = Math.sin(this.time * 3.6) * 2.5 - Math.sin(this.cashierWaveAnim * Math.PI) * 6;

    ctx.save();
    ctx.translate(x, y + bob);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // Vest & crisp shirt
    ctx.fillStyle = "#fff6e5";
    ctx.beginPath();
    ctx.roundRect(-28, -28, 56, 48, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#9b2226";
    ctx.beginPath();
    ctx.roundRect(-26, -24, 52, 42, 14);
    ctx.fill();
    ctx.stroke();

    // Gold bow tie
    ctx.fillStyle = "#ffca3a";
    ctx.beginPath();
    ctx.moveTo(-10, -24);
    ctx.lineTo(0, -19);
    ctx.lineTo(10, -24);
    ctx.lineTo(10, -14);
    ctx.lineTo(0, -19);
    ctx.lineTo(-10, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Waving hand
    const waveRot = -0.3 + Math.sin(this.time * 8) * (this.cashierWaveAnim > 0 ? 0.45 : 0.08);
    ctx.save();
    ctx.translate(28, -14);
    ctx.rotate(waveRot);
    ctx.fillStyle = "#cf8e63";
    ctx.beginPath();
    ctx.arc(4, -10, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Head
    ctx.fillStyle = "#cf8e63";
    ctx.beginPath();
    ctx.arc(0, -52, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair & neat mustache
    ctx.fillStyle = "#1b1820";
    ctx.beginPath();
    ctx.arc(0, -61, 21, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cool sunglasses
    ctx.fillStyle = "#1a110d";
    ctx.fillRect(-16, -59, 14, 9);
    ctx.fillRect(2, -59, 14, 9);
    ctx.beginPath();
    ctx.moveTo(-2, -55);
    ctx.lineTo(2, -55);
    ctx.stroke();

    // Cheerful smile
    ctx.beginPath();
    ctx.arc(0, -45, 7, 0.1, Math.PI - 0.1);
    ctx.stroke();

    ctx.restore();

    // Funny Egyptian speech quote bubble when cheering customers
    if (this.cashierQuoteTimer > 0 && this.cashierQuote) {
      ctx.save();
      ctx.font = I18n.getFont(800, 11.5);
      ctx.direction = I18n.isRTL() ? "rtl" : "ltr";
      const tw = Math.min(205, Math.max(115, ctx.measureText(this.cashierQuote).width + 22));
      const bx = Math.max(24, x - 14);
      const by = 180;

      ctx.fillStyle = "#fff6e5";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 30, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#9b2226";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(this.cashierQuote, bx + tw / 2, by + 15);
      ctx.restore();
    }
  }

  _drawPrepAssistant(ctx) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;
    const x = 942;
    const y = 286;
    const jump = Math.sin(this.prepActionAnim * Math.PI) * 10;
    const sway = Math.sin(this.time * 4.8) * 2.5;

    ctx.save();
    ctx.translate(x + sway, y - jump);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // Shirt & striped apron
    ctx.fillStyle = "#1b9aaa";
    ctx.beginPath();
    ctx.roundRect(-27, -28, 54, 48, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fff6e5";
    ctx.fillRect(-16, -22, 32, 38);
    ctx.strokeRect(-16, -22, 32, 38);

    // Animated ladle arm
    const stir = Math.sin(this.time * 8) * 0.25 - this.prepActionAnim * 0.6;
    ctx.save();
    ctx.translate(-24, -12);
    ctx.rotate(stir);
    ctx.strokeStyle = "#8d98ab";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-12, -18);
    ctx.stroke();
    ctx.fillStyle = "#c87d4b";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-14, -20, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Head
    ctx.fillStyle = "#dfa57c";
    ctx.beginPath();
    ctx.arc(0, -50, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White chef/cart cap
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(-18, -77, 36, 17, 7);
    ctx.fill();
    ctx.stroke();

    // Eyes & happy smile
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-7, -51, 2.8, 0, Math.PI * 2);
    ctx.arc(7, -51, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, -44, 6, 0.1, Math.PI - 0.1);
    ctx.stroke();

    ctx.restore();
  }

  _drawDeliveryRider(ctx, r, activeBowlIngredients) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;
    const I18n = window.KosharyShop.I18n;
    const popY = (1 - r.enterAnim) * 35;
    const bob = Math.sin(this.time * 7) * 2;
    const fade = r.mood === "waiting" ? 1 : Math.max(0.2, r.exitTimer / 0.65);

    ctx.save();
    ctx.globalAlpha = fade;

    // 1. Rider Character standing behind counter gap
    ctx.save();
    ctx.translate(r.x, r.y + popY + bob);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // Delivery jacket
    ctx.fillStyle = "#ff7b00";
    ctx.beginPath();
    ctx.roundRect(-30, -28, 60, 48, 16);
    ctx.fill();
    ctx.stroke();

    // Reflector stripe
    ctx.fillStyle = "#ffca3a";
    ctx.fillRect(-26, -12, 52, 7);

    // Face & Scooter Helmet
    ctx.fillStyle = "#cfa078";
    ctx.beginPath();
    ctx.arc(0, -50, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1b9aaa";
    ctx.beginPath();
    ctx.arc(0, -55, 22, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();
    ctx.stroke();

    // Helmet visor
    ctx.fillStyle = "#90e0ef";
    ctx.fillRect(-15, -62, 30, 8);
    ctx.strokeRect(-15, -62, 30, 8);

    // Eyes & grin
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-6, -49, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -49, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -43, 6, 0.1, Math.PI - 0.1);
    ctx.stroke();

    // Ringing smartphone held up
    ctx.fillStyle = "#222533";
    ctx.fillRect(22, -40, 12, 19);
    ctx.strokeRect(22, -40, 12, 19);
    ctx.fillStyle = "#38d399";
    ctx.fillRect(24, -37, 8, 13);

    ctx.restore();

    // 2. Compact Phone Order Card above rider
    if (r.mood === "waiting") {
      const cw = 186;
      const ch = 68;
      const cx = r.x - cw / 2;
      const cy = 166;

      ctx.fillStyle = "#fff9ec";
      ctx.strokeStyle = "#ff7b00";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 12);
      ctx.fill();
      ctx.stroke();

      // Header pill
      ctx.font = I18n.getFont(900, 10.5);
      ctx.direction = I18n.isRTL() ? "rtl" : "ltr";
      ctx.fillStyle = "#ff7b00";
      ctx.textAlign = "center";
      ctx.fillText(`🛵 ${I18n.t("helpers.deliveryBadge")}`, r.x, cy + 14);

      // Ingredient icons row
      const count = r.order.length;
      const spacing = Math.min(34, (cw - 24) / count);
      const startX = r.x - ((count - 1) * spacing) / 2;
      r.order.forEach((id, idx) => {
        const ix = startX + idx * spacing;
        const iy = cy + 36;
        if (activeBowlIngredients.includes(id)) {
          ctx.fillStyle = "rgba(56, 211, 153, 0.32)";
          ctx.beginPath();
          ctx.arc(ix, iy, 13, 0, Math.PI * 2);
          ctx.fill();
        }
        window.KosharyShop.drawIngredientIcon(ctx, id, ix, iy, 10);
      });

      // Countdown bar
      const frac = Math.max(0, Math.min(1, r.timer / r.maxTime));
      ctx.fillStyle = "#2b1b14";
      ctx.fillRect(cx + 12, cy + ch - 11, cw - 24, 6);
      ctx.fillStyle = frac > 0.35 ? "#ff7b00" : "#ff595e";
      ctx.fillRect(cx + 13, cy + ch - 10, (cw - 26) * frac, 4);
    }

    ctx.restore();
  }
};
