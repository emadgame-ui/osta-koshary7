/**
 * config.js
 * Central tuning for ingredients, Egyptian street reactions, day goals,
 * customer pacing, and end-of-day shop upgrades.
 */
window.KosharyShop = window.KosharyShop || {};

// Cross-browser CanvasRenderingContext2D.roundRect fallback (e.g., older Safari)
if (
  typeof CanvasRenderingContext2D !== "undefined" &&
  !CanvasRenderingContext2D.prototype.roundRect
) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Array.isArray(r) ? r[0] : (r || 0);
    const rr = Math.min(rad, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rr, y);
    this.arcTo(x + w, y, x + w, y + h, rr);
    this.arcTo(x + w, y + h, x, y + h, rr);
    this.arcTo(x, y + h, x, y, rr);
    this.arcTo(x, y, x + w, y, rr);
    this.closePath();
    return this;
  };
}

window.KosharyShop.CONFIG = {
  CANVAS_WIDTH: 1024,
  CANVAS_HEIGHT: 600,
  OUTLINE: "#1a110d",

  DAY_DURATION: 75, // seconds per shift
  STARTING_LIVES: 4,

  // Ordered counter ingredients (keys 1-7)
  INGREDIENTS: [
    {
      id: "rice",
      label: "Rice & Lentils",
      short: "Rice",
      hotkey: "1",
      type: "scoop",
      pourTime: 0,
      color: "#f4ebd0",
      accent: "#7b5333",
      potColor: "#c87d4b",
    },
    {
      id: "pasta",
      label: "Pasta",
      short: "Pasta",
      hotkey: "2",
      type: "scoop",
      pourTime: 0,
      color: "#ffd166",
      accent: "#e39c28",
      potColor: "#9ea8b8",
    },
    {
      id: "hommos",
      label: "Chickpeas",
      short: "Hommos",
      hotkey: "3",
      type: "scoop",
      pourTime: 0,
      color: "#f2c166",
      accent: "#c98b32",
      potColor: "#d98d4e",
    },
    {
      id: "salsa",
      label: "Tomato Sauce",
      short: "Salsa",
      hotkey: "4",
      type: "pour",
      pourTime: 0.65,
      color: "#d9362b",
      accent: "#9c1d15",
      potColor: "#b84435",
    },
    {
      id: "daa",
      label: "Garlic Da'a",
      short: "Da'a",
      hotkey: "5",
      type: "pour",
      pourTime: 0.5,
      color: "#f2e59f",
      accent: "#c7b152",
      potColor: "#78c2ad",
    },
    {
      id: "shatta",
      label: "Hot Shatta",
      short: "Shatta",
      hotkey: "6",
      type: "spice",
      pourTime: 0,
      color: "#ff3326",
      accent: "#ff8826",
      potColor: "#a62921",
    },
    {
      id: "takleya",
      label: "Fried Onions",
      short: "Takleya",
      hotkey: "7",
      type: "crispy",
      pourTime: 0,
      maxStock: 6,
      color: "#9e5524",
      accent: "#d18442",
      potColor: "#e6b85c",
    },
  ],

  // Floating Egyptian-style comic reactions
  REACTIONS: {
    add: ["Tamam!", "Yalla!", "Helw!", "Zay El Fol!", "Ayooon!"],
    shatta: ["Shattaaa!", "Nar Ya Osta!", "Spicy!!"],
    takleya: ["Armasha!", "Crispy!", "Takleya!"],
    serveGreat: ["Meya Meya!", "Alf Hana!", "Osta Kbeer!", "Gamed Gedan!"],
    serveWrong: ["Msh Keda!", "La Ya Osta!", "Feen El Salsa?!"],
    impatient: ["Yalla Bsor'a!", "Ana Ga'an!", "Et'akhart!"],
  },

  // Shop upgrades available after each completed day
  UPGRADES: [
    {
      id: "pourSpeed",
      icon: "🥄",
      name: "Turbo Ladle",
      desc: "Pours Salsa & Da'a 30% faster per level.",
      maxLevel: 3,
      costs: [65, 115, 180],
    },
    {
      id: "extraSlot",
      icon: "🍽️",
      name: "Extra Prep Slot",
      desc: "Adds a 2nd prep mat to build two bowls at once.",
      maxLevel: 1,
      costs: [110],
    },
    {
      id: "patience",
      icon: "🎵",
      name: "Street Oud Vibes",
      desc: "Customers wait +20% longer per level.",
      maxLevel: 3,
      costs: [60, 110, 175],
    },
    {
      id: "bigTips",
      icon: "💰",
      name: "Generous Tips",
      desc: "Boosts customer cash & speed tips by +25% per level.",
      maxLevel: 3,
      costs: [75, 130, 200],
    },
    {
      id: "autoTakleya",
      icon: "🧅",
      name: "Takleya Auto-Refill",
      desc: "Crispy Fried Onions never run empty!",
      maxLevel: 1,
      costs: [95],
    },
    {
      id: "prepAssistant",
      icon: "👨‍🍳",
      name: "Prep Assistant",
      desc: "Refills crispy Takleya automatically & speeds up prep!",
      maxLevel: 2,
      costs: [90, 165],
    },
    {
      id: "cashierHelper",
      icon: "😎",
      name: "Charmer Cashier",
      desc: "Cheers up customers, slows patience drain & boosts tips!",
      maxLevel: 2,
      costs: [100, 175],
    },
    {
      id: "deliveryRider",
      icon: "🛵",
      name: "Delivery Rider",
      desc: "Brings high-value phone orders with huge cash bonuses!",
      maxLevel: 2,
      costs: [120, 210],
    },
  ],

  getDayGoal(day) {
    return 110 + (day - 1) * 75;
  },
};
