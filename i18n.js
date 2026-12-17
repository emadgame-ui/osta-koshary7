/**
 * i18n.js
 * Bilingual localization (Arabic RTL default + English LTR) for Osta Koshary!
 * Persists language selection in localStorage and updates DOM + Canvas text.
 */
window.KosharyShop = window.KosharyShop || {};

window.KosharyShop.I18n = (function () {
  const STORAGE_KEY = "ostaKosharyLang";

  const STRINGS = {
    ar: {
      pageTitle: "أسطى كشري! — محاكي عربة الكشري",
      brandBadge: "شارع القاهرة",
      brandTitle: "أسطى كشري!",
      langToggleBtn: "English",
      soundOn: "الصوت: يعمل",
      soundOff: "الصوت: صامت",
      pauseBtn: "إيقاف مؤقت",
      hudChip: "اليوم {day} • الهدف: {cash}/{goal} ج.م",
      sidePanelBtn: "التطويرات",
      sidePanelTitle: "تطويرات ومساعدين",
      sidePanelClose: "إغلاق",
      chooseDeviceLabel: "اختر وضع الجهاز:",
      deviceLaptop: "💻 لابتوب",
      deviceTablet: "📱 آيباد",
      deviceMobile: "📲 موبايل",
      fullscreenEnter: "⛶ ملء الشاشة",
      fullscreenExit: "⛶ تصغير",
      continueBtn: "متابعة (اليوم {day})",
      resetBtn: "إعادة ضبط التقدم",
      resetConfirmBtn: "تأكيد المسح؟",
      resetDone: "تم مسح التقدم!",
      autoSavedBadge: "حفظ تلقائي ✓",
      quickNextDayBtn: "اليوم التالي ←",

      // Start overlay
      startTag: "لعبة مطعم شارع",
      startTitle: "أسطى كشري!",
      startDesc:
        "قف خلف أشهر عربة كشري في القاهرة! اغرف الأرز والعدس والمكرونة والحمص، واسكب الصلصة والدقة، وأضف الشطة والتقلية المقرمشة!",
      how1Title: "1. اسحب طبقاً",
      how1Desc: "اضغط على رصة الأطباق الفارغة أو اسحب طبقاً لمكان التحضير.",
      how2Title: "2. جهّز الطلب",
      how2Desc: "اضغط على القدور على العربة لتطابق طلب الزبون في الفقاعة!",
      how3Title: "3. قدّم بسرعة!",
      how3Desc: "اضغط على الزبون (أو اسحب الطبق إليه) لكسب النقود والبقشيش.",
      how4Title: "4. طوّر عربتك",
      how4Desc: "حقق الهدف اليومي لفتح الصب السريع ومكان تحضير إضافي.",
      startBtn: "افتح العربة!",

      // Pause overlay
      pauseTag: "استراحة شاي",
      pauseTitle: "الوردية متوقفة",
      pauseDesc: "لا تدع الصلصة تبرد — الزبائن الجائعون في انتظارك!",
      resumeBtn: "استئناف العمل",
      restartPauseBtn: "إعادة التشغيل",

      // Day complete / shift summary overlay (endless shop — no game over!)
      dayTag: "نهاية الوردية!",
      dayTitle: "انتهى اليوم {day}!",
      daySubtitleMet: "رائع! حققت هدف اليوم ({goal} ج.م) وحصلت على مكافأة +25 ج.م!",
      daySubtitleKeepGoing: "شغل جميل! جمعت {cash} ج.م — واصل التطوير لليوم القادم!",
      dayEarnedLabel: "أرباح اليوم",
      dayBowlsLabel: "أطباق مقدمة",
      dayWalletLabel: "المحفظة",
      openShopBtn: "متجر التطويرات",

      // Shop overlay
      shopTag: "تطويرات العربة",
      shopTitle: "متجر تطويرات الكشري",
      shopWalletPrefix: "المحفظة:",
      nextDayBtn: "ابدأ اليوم التالي ←",
      buyBtn: "شراء • {cost} ج.م",
      maxedBtn: "مكتمل",
      levelLabel: "المستوى {level} / {max}",

      // HUD & Combo (No lives / No game over)
      comboLabel: "كومبو ×{n}",
      goalMetBadge: "تم الهدف! ✓",
      mistakeNotice: "راح الكومبو!",
      mistakeFee: "-{fee} ج.م",

      // Footer controls
      ctrlBowl: "<strong>اضغط/اسحب الطبق</strong> ← مكان التحضير",
      ctrlPots: "<strong>اضغط القدور</strong> ← إضافة المكونات",
      ctrlServe: "<strong>اضغط الزبون</strong> ← تقديم الطلب",
      ctrlTrash: "<strong>اضغط السلة</strong> ← التخلص من الخطأ",
      ctrlKeys: "<strong>أرقام 1–7</strong> للمكونات • <strong>مسافة</strong> لطبق",

      // Canvas labels & HUD
      currency: "ج.م",
      hudTime: "الوقت: {secs}ث",
      hudCash: "اليوم: {cash} / {goal} ج.م",
      hudWallet: "الرصيد: {wallet} ج.م",
      bowlsLabel: "أطباق [مسافة]",
      trashLabel: "سلة",
      refillLabel: "املأ!",
      activeMat: "الطبق النشط",
      matLabel: "مكان {n}",
      placeBowl: "ضع طبقاً",
      grabBowlFirst: "اختر طبقاً أولاً!",
      alreadyAdded: "مضاف بالفعل!",
      refilled: "تمت التعبئة!",
      dumped: "في السلة!",
      bowlEmpty: "الطبق فارغ!",

      // Ingredients (concise short names for bubbles & pots)
      ingredients: {
        rice: { label: "أرز وعدس", short: "أرز" },
        pasta: { label: "مكرونة", short: "مكرونة" },
        hommos: { label: "حمص", short: "حمص" },
        salsa: { label: "صلصة طماطم", short: "صلصة" },
        daa: { label: "دقة بالثوم", short: "دقة" },
        shatta: { label: "شطة حارة", short: "شطة" },
        takleya: { label: "بصل مقرمش", short: "تقلية" },
      },

      // Upgrades
      upgrades: {
        pourSpeed: {
          name: "مغرفة توربو",
          desc: "تسرّع صب الصلصة والدقة بنسبة 30% لكل مستوى.",
        },
        extraSlot: {
          name: "مكان تحضير إضافي",
          desc: "يفتح مكاناً ثانياً لتحضير طبقين في وقت واحد.",
        },
        patience: {
          name: "مزاج الشارع",
          desc: "يزيد صبر الزبائن بنسبة 20% لكل مستوى.",
        },
        bigTips: {
          name: "بقشيش سخي",
          desc: "يرفع سعر الطلب والبقشيش بنسبة 25% لكل مستوى.",
        },
        autoTakleya: {
          name: "تعبئة تقلية تلقائية",
          desc: "علبة البصل المقرمش لا تفرغ أبداً!",
        },
        prepAssistant: {
          name: "صبي التجهيز",
          desc: "يقف خلف العربة، يملأ التقلية تلقائياً ويسرّع الغرف والتحضير.",
        },
        cashierHelper: {
          name: "الكاشير اللطيف",
          desc: "يهدئ الزبائن بنكت مصرية، يبطئ نفاد الصبر ويزيد البقشيش.",
        },
        deliveryRider: {
          name: "طيار الدليفري",
          desc: "يجلب طلبات هاتف سريعة بمكافآت مالية مضاعفة!",
        },
      },

      helpers: {
        prepRefill: "تقلية طازة!",
        deliveryBadge: "طلب دليفري",
        deliveryReward: "دليفري ممتاز! +{cash} ج.م",
        deliveryMissed: "فاتت التوصيلة!",
        cashierLines: [
          "ثانية يا باشا الطبق سخن!",
          "أحلى كشري في مصر كلها!",
          "شوية وهتشم الريحة!",
          "الأسطى شغال نار عشانك!",
        ],
      },

      // Floating comic reactions
      reactions: {
        add: ["تمام!", "يلا!", "حلو!", "زي الفل!", "أيووه!"],
        shatta: ["شطة!", "نار يا أسطى!", "حراق!!"],
        takleya: ["قرمشة!", "مقرمش!", "تقلية!"],
        serveGreat: ["مية مية!", "ألف هنا!", "أسطى كبير!", "جامد جداً!"],
        serveWrong: ["مش كده!", "لأ يا أسطى!", "فين الصلصة؟!"],
        impatient: ["يلا بسرعة!", "أنا جعان!", "اتأخرت!"],
      },
    },

    en: {
      pageTitle: "Osta Koshary! — 2.5D Egyptian Koshary Shop Simulator",
      brandBadge: "CAIRO STREET",
      brandTitle: "Osta Koshary!",
      langToggleBtn: "العربية",
      soundOn: "Sound: ON",
      soundOff: "Sound: OFF",
      pauseBtn: "Pause",
      hudChip: "Day {day} • Goal: {cash}/{goal} EGP",
      sidePanelBtn: "Upgrades",
      sidePanelTitle: "Upgrades & Helpers",
      sidePanelClose: "Close",
      chooseDeviceLabel: "Choose your device:",
      deviceLaptop: "💻 Laptop",
      deviceTablet: "📱 iPad / Tablet",
      deviceMobile: "📲 Mobile",
      fullscreenEnter: "⛶ Fullscreen",
      fullscreenExit: "⛶ Exit Full",
      continueBtn: "Continue (Day {day})",
      resetBtn: "Reset Progress",
      resetConfirmBtn: "Confirm Reset?",
      resetDone: "Progress Reset!",
      autoSavedBadge: "Auto-Saved ✓",
      quickNextDayBtn: "Next Day →",

      startTag: "FIRST-PERSON STREET FOOD SIM",
      startTitle: "OSTA KOSHARY!",
      startDesc:
        "Step behind Cairo's hottest Koshary cart! Scoop rice & lentils, pasta, hommos, pour bubbling salsa & da'a, spice it with shatta, and crown it with crispy takleya!",
      how1Title: "1. Grab a Bowl",
      how1Desc: "Click (or drag) the empty bowl stack onto a prep mat.",
      how2Title: "2. Build the Order",
      how2Desc: "Click pots on the counter to match the customer's bubble!",
      how3Title: "3. Serve Fast!",
      how3Desc: "Click the customer (or drag the bowl) to earn cash & tips.",
      how4Title: "4. Upgrade Cart",
      how4Desc: "Hit your daily EGP goal to unlock faster pours & prep slots.",
      startBtn: "Open the Cart!",

      pauseTag: "TEA BREAK",
      pauseTitle: "SHIFT PAUSED",
      pauseDesc: "Keep the salsa simmering—hungry customers are waiting!",
      resumeBtn: "Resume Shift",
      restartPauseBtn: "Restart Game",

      dayTag: "SHIFT COMPLETE!",
      dayTitle: "Day {day} Wrapped!",
      daySubtitleMet: "Awesome! You beat the {goal} EGP goal and earned a +25 EGP bonus!",
      daySubtitleKeepGoing: "Nice hustle! Earned {cash} EGP — upgrade your cart and keep rolling!",
      dayEarnedLabel: "Day Earned",
      dayBowlsLabel: "Bowls Served",
      dayWalletLabel: "Wallet",
      openShopBtn: "Upgrade Shop",

      shopTag: "CART UPGRADES",
      shopTitle: "Koshary Upgrade Shop",
      shopWalletPrefix: "Wallet:",
      nextDayBtn: "Start Next Day →",
      buyBtn: "Buy • {cost} EGP",
      maxedBtn: "MAXED",
      levelLabel: "Level {level} / {max}",

      comboLabel: "COMBO x{n}",
      goalMetBadge: "GOAL MET! ✓",
      mistakeNotice: "Combo Reset!",
      mistakeFee: "-{fee} EGP",

      ctrlBowl: "<strong>Click/Drag Bowl</strong> → Prep Mat",
      ctrlPots: "<strong>Click Pots</strong> → Add Ingredients",
      ctrlServe: "<strong>Click Customer</strong> → Serve Order",
      ctrlTrash: "<strong>Click Trash</strong> → Discard Mistake",
      ctrlKeys: "<strong>Keys 1–7</strong> → Quick Ingredients • <strong>Space</strong> → Grab Bowl",

      currency: "EGP",
      hudTime: "TIME: {secs}s",
      hudCash: "DAY CASH: {cash} / {goal} EGP",
      hudWallet: "WALLET: {wallet} EGP",
      bowlsLabel: "BOWLS [Space]",
      trashLabel: "TRASH",
      refillLabel: "REFILL!",
      activeMat: "ACTIVE MAT",
      matLabel: "MAT {n}",
      placeBowl: "PLACE BOWL",
      grabBowlFirst: "Grab Bowl First!",
      alreadyAdded: "Already Added!",
      refilled: "Refilled!",
      dumped: "Dumped!",
      bowlEmpty: "Bowl is Empty!",

      ingredients: {
        rice: { label: "Rice & Lentils", short: "Rice" },
        pasta: { label: "Pasta", short: "Pasta" },
        hommos: { label: "Chickpeas", short: "Hommos" },
        salsa: { label: "Tomato Sauce", short: "Salsa" },
        daa: { label: "Garlic Da'a", short: "Da'a" },
        shatta: { label: "Hot Shatta", short: "Shatta" },
        takleya: { label: "Fried Onions", short: "Takleya" },
      },

      upgrades: {
        pourSpeed: {
          name: "Turbo Ladle",
          desc: "Pours Salsa & Da'a 30% faster per level.",
        },
        extraSlot: {
          name: "Extra Prep Slot",
          desc: "Adds a 2nd prep mat to build two bowls at once.",
        },
        patience: {
          name: "Street Oud Vibes",
          desc: "Customers wait +20% longer per level.",
        },
        bigTips: {
          name: "Generous Tips",
          desc: "Boosts customer cash & speed tips by +25% per level.",
        },
        autoTakleya: {
          name: "Takleya Auto-Refill",
          desc: "Crispy Fried Onions never run empty!",
        },
        prepAssistant: {
          name: "Prep Assistant",
          desc: "Refills crispy Takleya automatically & speeds up prep!",
        },
        cashierHelper: {
          name: "Charmer Cashier",
          desc: "Cheers up customers with jokes, slows patience drain & boosts tips!",
        },
        deliveryRider: {
          name: "Delivery Rider",
          desc: "Brings special high-value phone orders with huge cash bonuses!",
        },
      },

      helpers: {
        prepRefill: "Fresh Takleya!",
        deliveryBadge: "PHONE ORDER",
        deliveryReward: "VIP Delivery! +{cash} EGP",
        deliveryMissed: "Delivery Missed!",
        cashierLines: [
          "One sec Pasha, hot bowl coming!",
          "Best Koshary in all of Cairo!",
          "Fresh salsa simmering for you!",
          "Hang tight, made with love!",
        ],
      },

      reactions: {
        add: ["Tamam!", "Yalla!", "Helw!", "Zay El Fol!", "Ayooon!"],
        shatta: ["Shattaaa!", "Nar Ya Osta!", "Spicy!!"],
        takleya: ["Armasha!", "Crispy!", "Takleya!"],
        serveGreat: ["Meya Meya!", "Alf Hana!", "Osta Kbeer!", "Gamed Gedan!"],
        serveWrong: ["Msh Keda!", "La Ya Osta!", "Feen El Salsa?!"],
        impatient: ["Yalla Bsor'a!", "Ana Ga'an!", "Et'akhart!"],
      },
    },
  };

  let currentLang = localStorage.getItem(STORAGE_KEY) || "ar";
  if (!STRINGS[currentLang]) currentLang = "ar";

  function applyDocumentDir() {
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = currentLang;
      document.documentElement.dir = currentLang === "ar" ? "rtl" : "ltr";
      document.title = STRINGS[currentLang].pageTitle;
    }
  }

  function format(str, params = {}) {
    return String(str).replace(/\{(\w+)\}/g, (_, k) =>
      params[k] !== undefined ? String(params[k]) : `{${k}}`
    );
  }

  function t(key, params = {}) {
    const dict = STRINGS[currentLang] || STRINGS.ar;
    const parts = key.split(".");
    let val = dict;
    for (const p of parts) {
      if (val && typeof val === "object" && p in val) {
        val = val[p];
      } else {
        val = null;
        break;
      }
    }
    if (val === null) return key;
    if (Array.isArray(val)) {
      return val[Math.floor(Math.random() * val.length)];
    }
    return format(val, params);
  }

  function setLang(lang) {
    if (!STRINGS[lang]) return currentLang;
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    applyDocumentDir();
    return currentLang;
  }

  function toggleLang() {
    return setLang(currentLang === "ar" ? "en" : "ar");
  }

  function getLang() {
    return currentLang;
  }

  function isRTL() {
    return currentLang === "ar";
  }

  function getFont(weight = 900, size = 14) {
    return `${weight} ${size}px "Cairo", "Tajawal", "Trebuchet MS", "Segoe UI", Tahoma, Arial, sans-serif`;
  }

  function applyDomTranslations() {
    applyDocumentDir();
    if (typeof document === "undefined" || !document.querySelectorAll) return;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      el.innerHTML = t(key);
    });
  }

  applyDocumentDir();

  return {
    t,
    setLang,
    toggleLang,
    getLang,
    isRTL,
    getFont,
    applyDomTranslations,
  };
})();
