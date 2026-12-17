/**
 * shop.js
 * Renders both the collapsible Side Upgrades Panel (always accessible mid-shift)
 * and the optional End-of-Day Upgrade Shop overlay.
 */
window.KosharyShop = window.KosharyShop || {};

window.KosharyShop.UpgradeShop = class UpgradeShop {
  constructor(gridEl, walletEl, soundFX) {
    this.gridEl = gridEl;
    this.walletEl = walletEl;
    this.soundFX = soundFX;
  }

  /** Counts how many non-maxed upgrades the player can currently afford. */
  countAffordable(wallet, upgrades) {
    let count = 0;
    for (const item of window.KosharyShop.CONFIG.UPGRADES) {
      const level = upgrades[item.id] || 0;
      if (level < item.maxLevel && wallet >= item.costs[level]) {
        count++;
      }
    }
    return count;
  }

  render(wallet, upgrades, onBuy) {
    this.renderInto(this.gridEl, this.walletEl, wallet, upgrades, onBuy);
  }

  renderInto(containerEl, walletEl, wallet, upgrades, onBuy) {
    if (!containerEl) return;
    const I18n = window.KosharyShop.I18n;
    const curr = I18n.t("currency");
    if (walletEl) walletEl.textContent = `${wallet} ${curr}`;
    containerEl.innerHTML = "";

    for (const item of window.KosharyShop.CONFIG.UPGRADES) {
      const level = upgrades[item.id] || 0;
      const maxed = level >= item.maxLevel;
      const nextCost = maxed ? 0 : item.costs[level];
      const canAfford = !maxed && wallet >= nextCost;

      const card = document.createElement("div");
      card.className = `shop-item${canAfford ? " affordable" : ""}`;

      const left = document.createElement("div");
      left.className = "shop-item-left";

      const iconBox = document.createElement("div");
      iconBox.className = "shop-icon";
      iconBox.textContent = item.icon || "⭐";

      const info = document.createElement("div");
      info.className = "shop-item-info";
      info.innerHTML = `
        <h3>${I18n.t(`upgrades.${item.id}.name`)}</h3>
        <p>${I18n.t(`upgrades.${item.id}.desc`)}</p>
        <span class="shop-level">${I18n.t("levelLabel", { level, max: item.maxLevel })}</span>
      `;

      left.appendChild(iconBox);
      left.appendChild(info);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "buy-btn";
      btn.textContent = maxed ? I18n.t("maxedBtn") : I18n.t("buyBtn", { cost: nextCost });
      btn.disabled = !canAfford;

      btn.addEventListener("click", () => {
        if (onBuy(item.id, nextCost)) {
          this.soundFX.playUpgrade();
        }
      });

      card.appendChild(left);
      card.appendChild(btn);
      containerEl.appendChild(card);
    }
  }
};
