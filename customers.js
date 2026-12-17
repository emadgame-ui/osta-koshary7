/**
 * customers.js
 * Cartoon Cairo street customers with visual order speech bubbles,
 * patience meters, Egyptian street looks, and accuracy/speed evaluation.
 */
window.KosharyShop = window.KosharyShop || {};

window.KosharyShop.CustomerManager = class CustomerManager {
  constructor() {
    this.slots = [null, null, null];
    this.spawnTimer = 0.6;
    this.time = 0;

    this.archetypes = [
      { name: "Uncle Samir", skin: "#cf8e63", shirt: "#2b6cb0", hair: "#dcdcdc", hat: "tarboosh", mustache: true, glasses: false },
      { name: "Nour", skin: "#dfa57c", shirt: "#d53f8c", hair: "#1f1a24", hat: "hijab", hijabColor: "#38b2ac", mustache: false, glasses: false },
      { name: "Karim", skin: "#b8764c", shirt: "#2f855a", hair: "#1b1820", hat: "cap", mustache: false, glasses: true },
      { name: "Tanta Nadia", skin: "#e0a984", shirt: "#805ad5", hair: "#2b2129", hat: "hijab", hijabColor: "#ed8936", mustache: false, glasses: true },
      { name: "Mido", skin: "#d4946a", shirt: "#e53e3e", hair: "#1c1922", hat: "none", mustache: false, glasses: false },
      { name: "Osta Hassan", skin: "#a96942", shirt: "#4a5568", hair: "#222222", hat: "taqiya", mustache: true, glasses: false },
    ];
  }

  resetDay() {
    this.slots = [null, null, null];
    this.spawnTimer = 0.5;
    this.time = 0;
  }

  _getSlotPositions(day) {
    if (day === 1) {
      return [
        { slotIdx: 0, x: 310, y: 274 },
        { slotIdx: 2, x: 714, y: 274 },
      ];
    }
    return [
      { slotIdx: 0, x: 196, y: 274 },
      { slotIdx: 1, x: 512, y: 274 },
      { slotIdx: 2, x: 828, y: 274 },
    ];
  }

  _generateOrder(day) {
    // Classic Koshary base always starts with Rice & Pasta
    const order = ["rice", "pasta"];
    const extrasPool = day === 1
      ? ["hommos", "salsa", "daa", "takleya"]
      : ["hommos", "salsa", "daa", "shatta", "takleya"];

    // Guarantee Salsa almost always for iconic Koshary flavor
    if (Math.random() < 0.85) order.push("salsa");

    const extraCount = day === 1
      ? 1 + Math.floor(Math.random() * 2)
      : 2 + Math.floor(Math.random() * 3);

    const shuffled = extrasPool.slice().sort(() => Math.random() - 0.5);
    for (const item of shuffled) {
      if (order.length >= 2 + extraCount + 1) break;
      if (!order.includes(item)) order.push(item);
    }

    // Keep canonical counter display order
    const canonical = window.KosharyShop.CONFIG.INGREDIENTS.map((i) => i.id);
    order.sort((a, b) => canonical.indexOf(a) - canonical.indexOf(b));
    return order;
  }

  spawnCustomer(day, upgrades) {
    const positions = this._getSlotPositions(day);
    const open = positions.filter((p) => !this.slots[p.slotIdx]);
    if (open.length === 0) return false;

    const chosenPos = open[Math.floor(Math.random() * open.length)];
    const arch = this.archetypes[Math.floor(Math.random() * this.archetypes.length)];
    const order = this._generateOrder(day);

    // Patience scales with order size + Patience upgrade, tightens gently on higher days
    const patienceMult = 1 + (upgrades.patience || 0) * 0.2;
    const basePatience = Math.max(17, 25 - (day - 1) * 1.4) + order.length * 1.7;
    const maxPatience = basePatience * patienceMult;

    this.slots[chosenPos.slotIdx] = {
      slotIdx: chosenPos.slotIdx,
      x: chosenPos.x,
      y: chosenPos.y,
      arch,
      order,
      patience: maxPatience,
      maxPatience,
      warned: false,
      enterAnim: 0,
      mood: "waiting", // "waiting" | "happy" | "angry"
      exitTimer: 0,
    };
    return true;
  }

  update(dt, day, upgrades, soundFX, particles, onPatienceExpired) {
    this.time += dt;

    // Spawn pacing
    const activeCount = this.slots.filter((c) => c !== null).length;
    const maxCustomers = day === 1 ? 2 : 3;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && activeCount < maxCustomers) {
      this.spawnCustomer(day, upgrades);
      this.spawnTimer = Math.max(2.6, 5.4 - day * 0.45);
    } else if (activeCount === 0 && this.spawnTimer > 1.0) {
      this.spawnTimer = 0.8;
    }

    for (let i = 0; i < this.slots.length; i++) {
      const c = this.slots[i];
      if (!c) continue;

      c.enterAnim = Math.min(1, c.enterAnim + dt * 4.5);

      if (c.mood !== "waiting") {
        c.exitTimer -= dt;
        if (c.exitTimer <= 0) {
          this.slots[i] = null;
        }
        continue;
      }

      const drainScale = Math.max(0.6, 1 - (upgrades.cashierHelper || 0) * 0.14);
      c.patience -= dt * drainScale;
      const frac = c.patience / c.maxPatience;
      if (frac <= 0.3 && !c.warned) {
        c.warned = true;
        const msg = window.KosharyShop.I18n.t("reactions.impatient");
        particles.addReaction(c.x, c.y - 102, msg, "#ffca3a", 0.9);
        soundFX.playImpatientBell();
      }

      if (c.patience <= 0) {
        c.mood = "angry";
        c.exitTimer = 0.7;
        particles.addReaction(c.x, c.y - 105, window.KosharyShop.I18n.t("reactions.impatient"), "#ff595e", 1.05);
        soundFX.playWrongOrder();
        onPatienceExpired(c);
      }
    }
  }

  /** Evaluates a served bowl against customer order; returns payout & accuracy info. */
  serveCustomer(slotIdx, bowlIngredients, upgrades, soundFX, particles) {
    const c = this.slots[slotIdx];
    if (!c || c.mood !== "waiting") return null;

    const reqSet = new Set(c.order);
    const gotSet = new Set(bowlIngredients);
    const exactMatch =
      reqSet.size === gotSet.size && [...reqSet].every((id) => gotSet.has(id));

    if (exactMatch) {
      const patienceRatio = Math.max(0, c.patience / c.maxPatience);
      const baseCash = 20 + c.order.length * 6;
      const tipMult =
        1 + (upgrades.bigTips || 0) * 0.25 + (upgrades.cashierHelper || 0) * 0.2;
      const speedTip = Math.round(patienceRatio * 18 * tipMult);
      const total = Math.round((baseCash + speedTip) * (1 + (upgrades.bigTips || 0) * 0.12));

      c.mood = "happy";
      c.exitTimer = 0.65;
      const I18n = window.KosharyShop.I18n;
      const praise = I18n.t("reactions.serveGreat");
      const curr = I18n.t("currency");
      particles.emitCoins(c.x, c.y - 45, 14);
      particles.addReaction(c.x, c.y - 105, `${praise} +${total} ${curr}`, "#38d399", 1.08);
      soundFX.playCashRegister();
      return { accurate: true, earned: total, tip: speedTip };
    }

    c.mood = "angry";
    c.exitTimer = 0.75;
    const gripe = window.KosharyShop.I18n.t("reactions.serveWrong");
    particles.addReaction(c.x, c.y - 105, gripe, "#ff595e", 1.05);
    soundFX.playWrongOrder();
    return { accurate: false, earned: 0, tip: 0 };
  }

  hitTest(x, y) {
    for (let i = 0; i < this.slots.length; i++) {
      const c = this.slots[i];
      if (!c || c.mood !== "waiting") continue;
      // Split bubble vs body hitbox so side/gap helpers never conflict
      const inBubble = Math.abs(x - c.x) <= 124 && y >= 62 && y <= 165;
      const inBody = Math.abs(x - c.x) <= 56 && y >= 165 && y <= 305;
      if (inBubble || inBody) {
        return i;
      }
    }
    return -1;
  }

  draw(ctx, activeBowlIngredients = []) {
    for (const c of this.slots) {
      if (!c) continue;
      this._drawCustomer(ctx, c);
      if (c.mood === "waiting") {
        this._drawOrderBubble(ctx, c, activeBowlIngredients);
      }
    }
  }

  _drawCustomer(ctx, c) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;
    const a = c.arch;
    const popY = (1 - c.enterAnim) * 45;
    const exitFade = c.mood === "waiting" ? 1 : Math.max(0.2, c.exitTimer / 0.75);
    const bob = c.mood === "happy"
      ? Math.abs(Math.sin(this.time * 14)) * -10
      : Math.sin(this.time * 3 + c.slotIdx) * 2.5;

    ctx.save();
    ctx.globalAlpha = exitFade;
    ctx.translate(c.x, c.y + popY + bob);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;

    // Shoulders / Shirt behind counter
    ctx.fillStyle = a.shirt;
    ctx.beginPath();
    ctx.roundRect(-42, -32, 84, 65, 22);
    ctx.fill();
    ctx.stroke();

    // Hijab drape if applicable
    if (a.hat === "hijab") {
      ctx.fillStyle = a.hijabColor;
      ctx.beginPath();
      ctx.arc(0, -64, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Head
    ctx.fillStyle = a.skin;
    ctx.beginPath();
    ctx.arc(0, -62, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair / Hats
    if (a.hat === "none" || a.hat === "cap") {
      ctx.fillStyle = a.hair;
      ctx.beginPath();
      ctx.arc(0, -72, 26, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (a.hat === "cap") {
      ctx.fillStyle = "#ffca3a";
      ctx.beginPath();
      ctx.arc(0, -74, 27, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(0, -76, 34, 7);
      ctx.strokeRect(0, -76, 34, 7);
    } else if (a.hat === "tarboosh") {
      ctx.fillStyle = "#c92a2a";
      ctx.beginPath();
      ctx.moveTo(-18, -82);
      ctx.lineTo(18, -82);
      ctx.lineTo(14, -106);
      ctx.lineTo(-14, -106);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (a.hat === "taqiya") {
      ctx.fillStyle = "#fff6e5";
      ctx.beginPath();
      ctx.arc(0, -75, 25, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Eyes
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-9, -64, 3, 0, Math.PI * 2);
    ctx.arc(9, -64, 3, 0, Math.PI * 2);
    ctx.fill();

    if (a.glasses) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(-18, -71, 16, 13);
      ctx.strokeRect(2, -71, 16, 13);
      ctx.beginPath();
      ctx.moveTo(-2, -65);
      ctx.lineTo(2, -65);
      ctx.stroke();
    }

    // Mustache
    if (a.mustache) {
      ctx.fillStyle = a.hair;
      ctx.beginPath();
      ctx.ellipse(-6, -53, 8, 3.5, -0.2, 0, Math.PI * 2);
      ctx.ellipse(6, -53, 8, 3.5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Mouth expression
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (c.mood === "happy") {
      ctx.arc(0, -51, 8, 0.1, Math.PI - 0.1);
    } else if (c.mood === "angry" || c.patience / c.maxPatience < 0.3) {
      ctx.arc(0, -44, 7, Math.PI + 0.2, -0.2);
    } else {
      ctx.moveTo(-6, -50);
      ctx.lineTo(6, -50);
    }
    ctx.stroke();

    ctx.restore();
  }

  _drawOrderBubble(ctx, c, activeBowlIngredients) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;
    const I18n = window.KosharyShop.I18n;

    const bw = 256;
    const bh = 100;
    const bx = c.x - bw / 2;
    const by = 64;

    ctx.save();
    ctx.fillStyle = "#fff9ec";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    // Speech pointer triangle
    ctx.beginPath();
    ctx.moveTo(c.x - 10, by + bh);
    ctx.lineTo(c.x, by + bh + 12);
    ctx.lineTo(c.x + 10, by + bh);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ingredient icons + localized labels inside bubble (up to 4 per row)
    const count = c.order.length;
    const cols = Math.min(4, count);
    const cellW = (bw - 20) / cols;

    c.order.forEach((id, idx) => {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      const itemsInRow = row === 0 ? Math.min(4, count) : count - 4;
      const rowStartX = c.x - ((itemsInRow - 1) * cellW) / 2;
      const ix = rowStartX + col * cellW;
      const iy = count > 4 ? by + 23 + row * 35 : by + 36;

      const hasIt = activeBowlIngredients.includes(id);
      if (hasIt) {
        ctx.fillStyle = "rgba(56, 211, 153, 0.28)";
        ctx.beginPath();
        ctx.roundRect(ix - 24, iy - 14, 48, 32, 7);
        ctx.fill();
      }

      window.KosharyShop.drawIngredientIcon(ctx, id, ix, iy - 2, 10.5);
      ctx.fillStyle = hasIt ? "#157f57" : "#1a110d";
      ctx.font = I18n.getFont(900, 10);
      ctx.direction = I18n.isRTL() ? "rtl" : "ltr";
      ctx.textAlign = "center";
      ctx.fillText(I18n.t(`ingredients.${id}.short`), ix, iy + 16);
    });

    // Patience meter bar at bottom of bubble
    const frac = Math.max(0, Math.min(1, c.patience / c.maxPatience));
    const barColor = frac > 0.55 ? "#38d399" : frac > 0.28 ? "#ffca3a" : "#ff595e";
    ctx.fillStyle = "#2b1b14";
    ctx.fillRect(bx + 12, by + bh - 14, bw - 24, 8);
    ctx.fillStyle = barColor;
    ctx.fillRect(bx + 13, by + bh - 13, (bw - 26) * frac, 6);

    ctx.restore();
  }
};
