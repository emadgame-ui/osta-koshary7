/**
 * particles.js
 * Steam wisps, sauce splashes, crispy crumbs, coin pops,
 * and floating Egyptian-style comic reactions.
 */
window.KosharyShop = window.KosharyShop || {};

window.KosharyShop.ParticleSystem = class ParticleSystem {
  constructor() {
    this.particles = [];
    this.texts = [];
  }

  clear() {
    this.particles.length = 0;
    this.texts.length = 0;
  }

  emitSteam(x, y) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 26,
      y,
      vx: (Math.random() - 0.5) * 18,
      vy: -28 - Math.random() * 24,
      size: 6 + Math.random() * 7,
      life: 0.75 + Math.random() * 0.4,
      maxLife: 1.15,
      color: "rgba(255,255,255,0.65)",
      outline: false,
      gravity: -8,
      shape: "circle",
    });
  }

  emitSplash(x, y, color = "#d9362b", count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        size: 4 + Math.random() * 5,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        color,
        outline: true,
        gravity: 480,
        shape: "circle",
      });
    }
  }

  emitCoins(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const spd = 110 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 6 + Math.random() * 4,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        color: "#ffca3a",
        outline: true,
        gravity: 520,
        shape: "star",
      });
    }
  }

  addReaction(x, y, text, color = "#ffca3a", scale = 1) {
    this.texts.push({
      x,
      y,
      vy: -62,
      text,
      color,
      scale,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
  }

  draw(ctx) {
    const outline = window.KosharyShop.CONFIG.OUTLINE;

    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      const r = p.size * (0.5 + 0.5 * alpha);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;

      if (p.shape === "star") {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? r : r * 0.45;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        if (p.outline) ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        if (p.outline) ctx.stroke();
      }
      ctx.restore();
    }

    for (const t of this.texts) {
      const alpha = Math.max(0, Math.min(1, t.life / t.maxLife));
      const I18n = window.KosharyShop.I18n;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(t.x, t.y);
      ctx.scale(t.scale, t.scale);
      ctx.font = I18n ? I18n.getFont(900, 19) : '900 19px "Cairo", "Trebuchet MS", sans-serif';
      ctx.direction = I18n && I18n.isRTL() ? "rtl" : "ltr";
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = outline;
      ctx.strokeText(t.text, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, 0, 0);
      ctx.restore();
    }
  }
};
