/**
 * Sawt (صوت) — Moroccan Electoral Civic Platform
 * Sawt - Plateforme civique électorale
 */

// Global State
let currentYear = 2021;
let currentLang = 'fr';
let currentTab = 'dashboard';
let currentRegionId = 4; // Rabat - Salé - Kénitra default
let mapMode = 'winner'; // 'winner' or 'turnout'

// Simulator State
let simMode = '2021'; // '2021' or 'classic'
let simInscrits = 100000;
let simSeats = 3;
let simTurnout = 50;
let simVotes = {
  "RNI": 28,
  "PAM": 22,
  "ISTIQLAL": 18,
  "USFP": 12,
  "MP": 10,
  "PJD": 6,
  "PPS": 4
};

// Quiz State
let quizAnswers = {};
let quizScore = 0;

// Chart instances
let chartSeatsInstance = null;
let chartVotesInstance = null;
let chartRegionSeatsInstance = null;

// PWA Deferred Prompt
let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  const btnDesktop = document.getElementById('pwa-install-btn');
  const btnMobile = document.getElementById('pwa-install-mobile-btn');
  if (btnDesktop) {
    btnDesktop.classList.remove('hidden');
    btnDesktop.classList.add('flex');
  }
  if (btnMobile) {
    btnMobile.classList.remove('hidden');
    btnMobile.classList.add('flex');
  }
});

function triggerPWAInstall() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('PWA installation accepted');
      }
      deferredPrompt = null;
    });
  } else {
    const pwaMsg = (currentLang === 'ar')
      ? "لتثبيت تطبيق صوت على جهازك:\n• في Chrome / Edge: اضغط على أيقونة التثبيت في شريط العنوان.\n• في Android (Chrome): اضغط على القائمة (⋮) ثم 'إضافة إلى الشاشة الرئيسية'.\n• في iPhone (Safari): اضغط على زر المشاركة ثم 'إضافة إلى الشاشة الرئيسية'."
      : ((currentLang === 'tz')
        ? "ⵉ ⵓⵙⴱⴷⴷⵉ ⵏ ⵜⵙⴷⴷⴰⵙⵜ ⵏ Sawt:\n• ⴳ Chrome / Edge: ⵙⵙⵎⵔⵙ ⵜⴰⵙⴰⵔⵓⵜ ⵏ ⵓⵙⴱⴷⴷⵉ.\n• ⴳ Android: ⵜⴰⵙⵏⵉⵡⵉⵏ (⋮) -> 'ⵔⵏⵓ ⵖⵔ ⵜⵙⵏⴰ ⵜⴰⴷⵙⵍⴰⵏⵜ'.\n• ⴳ iPhone (Safari): ⴱⴹⵓ -> 'ⵔⵏⵓ ⵖⵔ ⵜⵙⵏⴰ ⵜⴰⴷⵙⵍⴰⵏⵜ'."
        : "Pour installer l'application sur votre appareil :\n• Sur Chrome / Edge (Desktop) : Cliquez sur l'icône d'installation dans la barre d'adresse en haut à droite.\n• Sur Android (Chrome) : Appuyez sur le menu (⋮) puis 'Ajouter à l'écran d'accueil'.\n• Sur iPhone (Safari) : Appuyez sur le bouton Partager puis 'Sur l'écran d'accueil'.");
    alert(pwaMsg);
  }
}

// Mobile Hamburger Menu Toggle
function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  const burgerIcon = document.getElementById('burger-icon');
  const closeIcon = document.getElementById('close-icon');
  if (!menu) return;

  const isHidden = menu.classList.contains('hidden');
  if (isHidden) {
    menu.classList.remove('hidden');
    if (burgerIcon) burgerIcon.classList.add('hidden');
    if (closeIcon) closeIcon.classList.remove('hidden');
  } else {
    menu.classList.add('hidden');
    if (burgerIcon) burgerIcon.classList.remove('hidden');
    if (closeIcon) closeIcon.classList.add('hidden');
  }
}

// ==================== I18N DICTIONARIES ====================
// I18N : voir lang.js

// ==================== APP INITIALIZATION ====================
document.addEventListener("DOMContentLoaded", () => {
  applyLang();
  initYearButtons();
  renderDashboard();
  renderMap();
  renderEvolutionCharts();
  renderTurnoutTable();
  initSimulator();
  initRegionFocus();
  initQuiz();

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        console.log('Sawt PWA ServiceWorker registered with scope:', reg.scope);
      }).catch((err) => {
        console.log('Sawt ServiceWorker registration note:', err);
      });
    });
  }
});

// Switch Tab
function switchTab(tabId) {
  currentTab = tabId;
  document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
  const target = document.getElementById(`tab-${tabId}`);
  if (target) target.classList.remove("hidden");

  // update nav buttons styling (desktop & mobile)
  document.querySelectorAll(".nav-tab").forEach(btn => {
    if (btn.dataset.tab === tabId) {
      btn.classList.add("bg-emerald-600", "text-white", "shadow-sm");
      btn.classList.remove("text-slate-300", "text-slate-200", "hover:bg-slate-800");
    } else {
      btn.classList.remove("bg-emerald-600", "text-white", "shadow-sm");
      btn.classList.add("text-slate-300", "hover:bg-slate-800");
    }
  });

  if (tabId === 'projection' && typeof renderProjection === 'function') renderProjection();
  // Re-trigger layout for charts or maps if needed
  if (tabId === 'evolution') {
    setTimeout(() => {
      renderEvolutionCharts();
    }, 100);
  }
  if (tabId === 'region') {
    setTimeout(() => {
      renderRegionFocus(currentRegionId);
    }, 80);
  }
}

// Set Year
function setYear(year) {
  currentYear = year;
  if (typeof toggleYearNote === 'function') toggleYearNote();
  initYearButtons();
  renderDashboard();
  renderMap();
  const mobPill = document.getElementById('mobile-year-pill');
  if (mobPill) mobPill.textContent = year;
  if (currentTab === 'region') {
    renderRegionFocus(currentRegionId);
  }
}

function initYearButtons() {
  document.querySelectorAll(".year-btn").forEach(btn => {
    const y = parseInt(btn.dataset.year);
    if (y === currentYear) {
      btn.classList.add("bg-emerald-600", "text-white", "shadow-sm");
      btn.classList.remove("text-slate-400", "hover:text-white");
    } else {
      btn.classList.remove("bg-emerald-600", "text-white", "shadow-sm");
      btn.classList.add("text-slate-400", "hover:text-white");
    }
  });
}

// Language Switcher
function setLang(lang) {
  currentLang = lang;
  applyLang();
  renderDashboard();
  renderMap();
  renderTurnoutTable();
  renderRegionFocus(currentRegionId);
  initQuiz(true);
}

function applyLang() {
  const isRTL = (currentLang === 'ar');
  document.documentElement.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
  document.documentElement.setAttribute('lang', currentLang);

  // Desktop & Mobile buttons styling
  ['fr', 'ar', 'tz'].forEach(l => {
    const btn = document.getElementById(`lang-${l}`);
    const mBtn = document.getElementById(`mobile-lang-${l}`);
    [btn, mBtn].forEach(b => {
      if (!b) return;
      if (l === currentLang) {
        b.classList.add("bg-emerald-600", "text-white");
        b.classList.remove("text-slate-400", "text-slate-300", "hover:text-white");
      } else {
        b.classList.remove("bg-emerald-600", "text-white");
        b.classList.add("text-slate-400", "hover:text-white");
      }
    });
  });

  // Replace text
  const dict = I18N[currentLang] || I18N.fr;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (dict[key]) {
      el.textContent = dict[key];
    }
  });
}

function ct(ci, f) {
  if (currentLang === 'ar' && ci[f + '_ar']) return ci[f + '_ar'];
  if (currentLang === 'tz' && ci[f + '_tz']) return ci[f + '_tz'];
  return ci[f];
}

function t(key) {
  const dict = I18N[currentLang] || I18N.fr;
  return dict[key] || I18N.fr[key] || key;
}

// ==================== DASHBOARD ====================
function renderDashboard() {
  const ym = ELECTORAL_DATA.year_metrics[currentYear] || {};
  document.getElementById("dash-year-pill").textContent = currentYear;
  document.getElementById("dash-system-rule").textContent = (I18N.fr["rule_" + currentYear] ? t("rule_" + currentYear) : (ym.system_rule || ""));

  // Turnout KPI
  const kpiTurnout = document.getElementById("kpi-turnout");
  const kpiTurnoutSub = document.getElementById("kpi-turnout-sub");
  if (ym.participation) {
    const dec = Number.isInteger(Math.round(ym.participation * 100) / 10) ? 1 : 2;
    kpiTurnout.textContent = `${ym.participation.toFixed(dec)} %`;
    const prevY = { 2016: 2011, 2021: 2016, 2026: 2021 }[currentYear];
    if (prevY) {
      const pp = ELECTORAL_DATA.year_metrics[prevY].participation, d = ym.participation - pp, up = d >= 0;
      const vsText = currentLang === 'ar' ? `مقارنة بـ ${prevY} (${pp}%)` : (currentLang === 'tz' ? `ⵎⴳⴰⵍ ${prevY} (${pp}%)` : `vs ${prevY} (${pp}%)`);
      kpiTurnoutSub.innerHTML = `<span class="${up ? 'text-emerald-600' : 'text-rose-600'}">${up ? '↑ +' : '↓ '}${d.toFixed(1)} pts</span> <span class="text-slate-400 font-normal">${vsText}</span>`;
    } else {
      const refText = currentLang === 'ar' ? 'اقتراع دستور 2011' : (currentLang === 'tz' ? 'ⴰⵙⵜⴰⵢ ⵏ ⵜⵎⵏⴹⴰⵡⵜ 2011' : 'Scrutin post-Constitution 2011');
      kpiTurnoutSub.innerHTML = `<span class="text-slate-500 font-normal">${refText}</span>`;
    }
  }

  // Winner Seats KPI
  const kpiWinnerBadge = document.getElementById("kpi-winner-badge");
  const kpiWinnerSeats = document.getElementById("kpi-winner-seats");
  const kpiWinnerSub = document.getElementById("kpi-winner-sub");

  if (currentYear >= 2011) {
    const sMap = ELECTORAL_DATA.seats_national[currentYear] || {};
    const topParty = Object.keys(sMap)[0] || "PAM";
    const topSeats = sMap[topParty] || 0;
    const pInfo = ELECTORAL_DATA.partis[topParty] || { color: '#1e3a8a' };

    kpiWinnerBadge.textContent = topParty;
    kpiWinnerBadge.style.backgroundColor = pInfo.color;
    kpiWinnerSeats.textContent = `${topSeats} ${currentLang === 'ar' ? 'مقعد' : (currentLang === 'tz' ? 'ⵉⵙⵖⵉⵡⵙⵏ' : 'sièges')}`;
    const pct = ((topSeats / 395) * 100).toFixed(1);
    kpiWinnerSub.textContent = `${pct} % ${currentLang === 'ar' ? 'من مجموع المقاعد' : (currentLang === 'tz' ? 'ⵏ 395 ⵏ ⵉⵙⵖⵉⵡⵙⵏ' : 'des 395 sièges')}`;
  } else {
    // 2011: show votes lead
    kpiWinnerBadge.textContent = "PJD";
    kpiWinnerBadge.style.backgroundColor = "#15803d";
    kpiWinnerSeats.textContent = currentLang === 'ar' ? "22.8 % (الأصوات)" : (currentLang === 'tz' ? "22.8 % (ⵉⵎⵙⵍⵉⵜⵏ)" : "22.8 % (Voix)");
    kpiWinnerSub.textContent = currentLang === 'ar' ? '107 مقاعد إجمالية بالمجلس' : (currentLang === 'tz' ? "107 ⵏ ⵉⵙⵖⵉⵡⵙⵏ" : "107 sièges au total (dont nationales)");
  }

  // NEP
  const kpiNep = document.getElementById("kpi-nep");
  kpiNep.textContent = ym.nep_seats ? ym.nep_seats.toFixed(2) : (ym.nep_votes ? ym.nep_votes.toFixed(2) : "5.10");

  // Volatility
  const kpiVol = document.getElementById("kpi-volatility");
  const kpiVolSub = document.getElementById("kpi-volatility-sub");
  if (ym.volatility_seats != null) {
    kpiVol.textContent = ym.volatility_seats.toFixed(2);
    const vp = Math.round(ym.volatility_seats * 100);
    kpiVolSub.textContent = currentLang === 'ar' ? `${vp} % من المقاعد تغيرت` : `${vp} % des sièges ont changé`;
  } else {
    kpiVol.textContent = "—";
    kpiVolSub.textContent = currentLang === 'ar' ? 'نقطة الانطلاق (2011)' : "Scrutin de référence";
  }

  // Highlight box
  const hlTitle = document.getElementById("dash-highlight-title");
  const hlText = document.getElementById("dash-highlight-text");
  const hlKey = ({ 2021: 'hl_2021', 2016: 'hl_2016', 2026: 'hl_2026' })[currentYear] || 'hl_2011';
  hlTitle.textContent = t(hlKey + '_t');
  hlText.textContent = t(hlKey + '_x');

  // Party Bars in Dashboard
  renderPartyBars();
}

function renderPartyBars() {
  const container = document.getElementById("dash-party-bars");
  container.innerHTML = "";

  if (currentYear >= 2011) {
    const sMap = ELECTORAL_DATA.seats_national[currentYear] || {};
    const total = 395;
    Object.entries(sMap).forEach(([pKey, seats]) => {
      const pInfo = ELECTORAL_DATA.partis[pKey] || { color: '#64748b', name_fr: pKey, name_ar: pKey, symbol: '' };
      const pct = ((seats / total) * 100).toFixed(1);

      const div = document.createElement("div");
      div.className = "space-y-1";
      div.innerHTML = `
        <div class="flex items-center justify-between text-xs">
          <div class="flex items-center gap-1.5 font-bold text-slate-800">
            <span class="w-3 h-3 rounded-full" style="background-color: ${pInfo.color}"></span>
            <span>${pInfo.symbol} ${pKey}</span>
            <span class="text-[11px] text-slate-400 font-normal hidden sm:inline">(${currentLang === 'ar' ? pInfo.name_ar : pInfo.name_fr})</span>
          </div>
          <div class="font-extrabold text-slate-900">
            <span>${seats} ${currentLang === 'ar' ? 'مقعد' : (currentLang === 'tz' ? 'ⵉⵙⵖⵉⵡⵙⵏ' : 'sièges')}</span>
            <span class="text-slate-400 text-[11px] font-normal">(${pct}%)</span>
          </div>
        </div>
        <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
          <div class="h-2.5 rounded-full transition-all duration-500" style="width: ${pct}%; background-color: ${pInfo.color}"></div>
        </div>
      `;
      container.appendChild(div);
    });
  } else {
    // 2011 votes
    const vMap = ELECTORAL_DATA.votes_national[2011] || {};
    Object.entries(vMap).forEach(([pKey, pct]) => {
      const pInfo = ELECTORAL_DATA.partis[pKey] || { color: '#64748b', name_fr: pKey, name_ar: pKey, symbol: '' };
      const div = document.createElement("div");
      div.className = "space-y-1";
      div.innerHTML = `
        <div class="flex items-center justify-between text-xs">
          <div class="flex items-center gap-1.5 font-bold text-slate-800">
            <span class="w-3 h-3 rounded-full" style="background-color: ${pInfo.color}"></span>
            <span>${pInfo.symbol} ${pKey}</span>
          </div>
          <div class="font-extrabold text-slate-900">
            <span>${pct}% ${currentLang === 'ar' ? 'من الأصوات' : (currentLang === 'tz' ? 'ⵏ ⵉⵎⵙⵍⵉⵜⵏ' : 'des voix')}</span>
          </div>
        </div>
        <div class="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
          <div class="h-2.5 rounded-full transition-all duration-500" style="width: ${pct * 2}%; background-color: ${pInfo.color}"></div>
        </div>
      `;
      container.appendChild(div);
    });
  }
}

// ==================== INTERACTIVE MAP ====================
function setMapMode(mode) {
  mapMode = mode;
  const btnWinner = document.getElementById("map-mode-winner");
  const btnTurnout = document.getElementById("map-mode-turnout");
  if (mode === 'winner') {
    btnWinner.className = "px-3 py-1.5 rounded-lg bg-slate-900 text-white transition";
    btnTurnout.className = "px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition";
  } else {
    btnTurnout.className = "px-3 py-1.5 rounded-lg bg-slate-900 text-white transition";
    btnWinner.className = "px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition";
  }
  renderMap();
}

function renderMap() {
  const container = document.getElementById("map-container");
  const w = ELECTORAL_DATA.svg_dimensions.width;
  const h = ELECTORAL_DATA.svg_dimensions.height;

  let svgHtml = `<svg viewBox="0 0 ${w} ${h}" class="w-full h-auto max-h-[580px] drop-shadow-sm select-none" xmlns="http://www.w3.org/2000/svg">`;

  // Draw each region
  ELECTORAL_DATA.regions.forEach(reg => {
    let fillColor = "#cbd5e1";
    let leadParty = "Égalité";

    if (mapMode === 'winner') {
      const yearToUse = (currentYear >= 2016) ? currentYear : 2016;
      const leadInfo = reg.lead[yearToUse] || { party: "Égalité" };
      leadParty = leadInfo.party;
      if (leadParty === "Égalité") {
        fillColor = "#94a3b8"; // Neutral slate for tie
      } else if (ELECTORAL_DATA.partis[leadParty]) {
        fillColor = ELECTORAL_DATA.partis[leadParty].color;
      }
    } else {
      // Turnout choropleth
      const partVal = reg.participation[currentYear] || reg.participation[2021] || 50;
      if (partVal >= 68) fillColor = "#047857"; // dark emerald
      else if (partVal >= 60) fillColor = "#059669";
      else if (partVal >= 52) fillColor = "#10b981";
      else if (partVal >= 45) fillColor = "#6ee7b7";
      else fillColor = "#fed7aa"; // low turnout orange
    }

    const isActive = (reg.id === currentRegionId);
    const strokeColor = isActive ? "#f59e0b" : "#ffffff";
    const strokeWidth = isActive ? "2.5" : "0.75";

    svgHtml += `<g id="svg-reg-${reg.id}" class="region-group" onclick="selectRegion(${reg.id})" style="cursor: pointer;">`;
    reg.svg_paths.forEach(p => {
      svgHtml += `<path d="${p}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linejoin="round" class="region-poly ${isActive ? 'region-active' : ''}" data-region-id="${reg.id}"><title>${reg.name_fr} (${leadParty})</title></path>`;
    });

    // Centroid label (enhanced for mobile & multi-language)
    if (reg.centroid && reg.centroid.x && reg.centroid.y) {
      const labelText = (currentLang === 'ar') ? reg.name_ar.split('-')[0].trim() : ((currentLang === 'tz') ? (reg.name_tz || reg.name_fr).split('-')[0].trim() : reg.name_fr.split('-')[0].trim());
      svgHtml += `<text x="${reg.centroid.x}" y="${reg.centroid.y}" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff" style="pointer-events: none; text-shadow: 0 1px 4px rgba(0,0,0,0.95);">${labelText}</text>`;
    }
    svgHtml += `</g>`;
  });

  svgHtml += `</svg>`;
  container.innerHTML = svgHtml;

  // Update Map Legend
  renderMapLegend();
  // Update Region Side Panel
  updateMapPanel(currentRegionId);
}

function renderMapLegend() {
  const container = document.getElementById("map-legend-items");
  container.innerHTML = "";

  if (mapMode === 'winner') {
    document.getElementById("map-legend-title").textContent = (currentLang === 'ar') ? "الحزب المتصدر في المقاعد الجهوية:" : "Parti vainqueur régional (sièges) :";
    const presentParties = ["PAM", "RNI", "ISTIQLAL", "PJD", "Égalité"];
    presentParties.forEach(p => {
      const color = (p === "Égalité") ? "#94a3b8" : (ELECTORAL_DATA.partis[p] ? ELECTORAL_DATA.partis[p].color : "#64748b");
      const name = (p === "Égalité" && currentLang === 'ar') ? "تعادل" : p;
      const pill = document.createElement("div");
      pill.className = "flex items-center gap-1 text-[11px] font-semibold text-slate-700";
      pill.innerHTML = `<span class="w-3 h-3 rounded-full" style="background-color: ${color}"></span> <span>${name}</span>`;
      container.appendChild(pill);
    });
  } else {
    document.getElementById("map-legend-title").textContent = (currentLang === 'ar') ? "معدل المشاركة (%):" : "Taux de participation (%) :";
    const scales = [
      { color: "#fed7aa", label: "< 45% (Casablanca)" },
      { color: "#6ee7b7", label: "45% - 52%" },
      { color: "#10b981", label: "52% - 60%" },
      { color: "#047857", label: "> 68% (Sud)" }
    ];
    scales.forEach(s => {
      const pill = document.createElement("div");
      pill.className = "flex items-center gap-1 text-[11px] font-semibold text-slate-700";
      pill.innerHTML = `<span class="w-3 h-3 rounded-md" style="background-color: ${s.color}"></span> <span>${s.label}</span>`;
      container.appendChild(pill);
    });
  }
}

function selectRegion(rid) {
  currentRegionId = rid;
  renderMap();
}

function updateMapPanel(rid) {
  const reg = ELECTORAL_DATA.regions.find(r => r.id === rid) || ELECTORAL_DATA.regions[3];
  const rName = (currentLang === 'ar') ? reg.name_ar : ((currentLang === 'tz') ? (reg.name_tz || reg.name_fr) : reg.name_fr);
  const rSub = (currentLang === 'ar') ? reg.name_fr : reg.name_ar;
  document.getElementById("panel-region-name").textContent = rName;
  document.getElementById("panel-region-ar").textContent = rSub;
  const chefPrefix = (currentLang === 'ar') ? 'العاصمة الجهوية' : ((currentLang === 'tz') ? 'ⵜⴰⵎⴰⵥⵓⵏⵜ' : 'Chef-lieu');
  document.getElementById("panel-region-chef").textContent = `${chefPrefix} : ${reg.chef_lieu}`;
  document.getElementById("panel-region-year").textContent = (currentYear >= 2016) ? currentYear : `${currentYear} (Réf. 2016)`;

  const partVal = reg.participation[currentYear] || reg.participation[2021] || 50;
  document.getElementById("panel-region-turnout").textContent = `${partVal.toFixed(1)} %`;
  document.getElementById("panel-region-evol").textContent = `${reg.participation.evol >= 0 ? '+' : ''}${reg.participation.evol} pts (2011→2021)`;

  const yearToUse = (currentYear >= 2016) ? currentYear : 2016;
  const leadInfo = reg.lead[yearToUse] || { party: "Égalité", seats: 0 };
  const leadBadge = document.getElementById("panel-lead-badge");
  leadBadge.textContent = (leadInfo.party === "Égalité" && currentLang === 'ar') ? "تعادل" : ((leadInfo.party === "Égalité" && currentLang === 'tz') ? "ⵜⴰⴳⴷⵓⴷⴰ" : leadInfo.party);
  leadBadge.style.backgroundColor = (leadInfo.party === "Égalité") ? "#94a3b8" : (ELECTORAL_DATA.partis[leadInfo.party] ? ELECTORAL_DATA.partis[leadInfo.party].color : "#64748b");

  // Seats breakdown
  const seatsContainer = document.getElementById("panel-region-seats");
  seatsContainer.innerHTML = "";
  const sMap = reg.seats[yearToUse] || {};
  const totalRegSeats = Object.values(sMap).reduce((a, b) => a + b, 0) || 1;
  const seatsWord = (currentLang === 'ar') ? 'مقعد' : ((currentLang === 'tz') ? 'ⵉⵙⵖⵉⵡⵙⵏ' : 'sièges');

  Object.entries(sMap).forEach(([pKey, count]) => {
    const pInfo = ELECTORAL_DATA.partis[pKey] || { color: '#64748b' };
    const pct = ((count / totalRegSeats) * 100).toFixed(0);
    const div = document.createElement("div");
    div.className = "flex items-center justify-between text-xs py-1 border-b border-slate-50";
    div.innerHTML = `
      <div class="flex items-center gap-1.5 font-bold">
        <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${pInfo.color}"></span>
        <span>${pKey}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="font-extrabold text-slate-800">${count} ${seatsWord}</span>
        <span class="text-slate-400 text-[10px]">(${pct}%)</span>
      </div>
    `;
    seatsContainer.appendChild(div);
  });

  // Cluster info
  const cBadge = document.getElementById("panel-cluster-badge");
  const cDesc = document.getElementById("panel-cluster-desc");
  if (reg.cluster_info) {
    cBadge.textContent = `${currentLang === 'ar' ? 'المجموعة' : (currentLang === 'tz' ? 'ⵜⴰⵔⴰⴱⴱⵓⵜ' : 'Cluster')} ${reg.cluster}`;
    cBadge.style.backgroundColor = reg.cluster_info.color;
    cDesc.textContent = `${ct(reg.cluster_info, 'name')} — ${ct(reg.cluster_info, 'desc')}`;
  }
}

function zoomToRegionTab() {
  switchTab('region');
  renderRegionFocus(currentRegionId);
}

// ==================== TAB 3 : EVOLUTION CHARTS ====================
function renderEvolutionCharts() {
  // Chart 1: Seats Evolution (2016, 2021, 2026)
  const ctxSeats = document.getElementById("chartSeats");
  if (ctxSeats && window.Chart) {
    if (chartSeatsInstance) chartSeatsInstance.destroy();

    const parties = ["PAM", "RNI", "ISTIQLAL", "PJD", "USFP", "MP"];
    const datasets = parties.map(p => {
      const pInfo = ELECTORAL_DATA.partis[p];
      return {
        label: p,
        data: [
          ELECTORAL_DATA.seats_national[2016][p] || 0,
          ELECTORAL_DATA.seats_national[2021][p] || 0,
          ELECTORAL_DATA.seats_national[2026][p] || 0
        ],
        borderColor: pInfo.color,
        backgroundColor: pInfo.color + "20",
        tension: 0.25,
        borderWidth: 3,
        pointRadius: 5
      };
    });

    chartSeatsInstance = new Chart(ctxSeats, {
      type: 'line',
      data: {
        labels: ['2016', '2021', '2026'],
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11, weight: 'bold' } } }
        },
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'Nombre de Sièges' } }
        }
      }
    });
  }

  // Chart 2: Votes Evolution (2011, 2016, 2021)
  const ctxVotes = document.getElementById("chartVotes");
  if (ctxVotes && window.Chart) {
    if (chartVotesInstance) chartVotesInstance.destroy();

    const parties = ["PJD", "RNI", "PAM", "ISTIQLAL", "USFP", "MP"];
    const datasets = parties.map(p => {
      const pInfo = ELECTORAL_DATA.partis[p];
      return {
        label: p,
        data: [
          ELECTORAL_DATA.votes_national[2011][p] || 0,
          ELECTORAL_DATA.votes_national[2016][p] || 0,
          ELECTORAL_DATA.votes_national[2021][p] || 0
        ],
        borderColor: pInfo.color,
        backgroundColor: pInfo.color,
        borderRadius: 4
      };
    });

    chartVotesInstance = new Chart(ctxVotes, {
      type: 'bar',
      data: {
        labels: ['2011', '2016', '2021'],
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 12, font: { size: 11, weight: 'bold' } } }
        },
        scales: {
          y: { beginAtZero: true, title: { display: true, text: '% des Voix Exprimées' } }
        }
      }
    });
  }
}

function renderTurnoutTable() {
  const tbody = document.getElementById("turnout-table-body");
  if (!tbody) return;
  tbody.innerHTML = "";

  // Sort regions by 2021 turnout descending
  const sortedRegs = [...ELECTORAL_DATA.regions].sort((a, b) => (b.participation[2021] || 0) - (a.participation[2021] || 0));

  sortedRegs.forEach(reg => {
    const p11 = reg.participation[2011] || 0;
    const p16 = reg.participation[2016] || 0;
    const p21 = reg.participation[2021] || 0;
    const diff = (p21 - p11).toFixed(1);

    let badgeClass = "bg-emerald-100 text-emerald-800";
    let desc = t("desc_up");
    if (reg.id === 6) { // Casablanca-Settat
      badgeClass = "bg-rose-100 text-rose-800";
      desc = t("desc_down");
    } else if (reg.id >= 10) { // Provinces du Sud
      badgeClass = "bg-blue-100 text-blue-800";
      desc = t("desc_south");
    }

    const tr = document.createElement("tr");
    tr.className = "hover:bg-slate-50 transition";
    tr.innerHTML = `
      <td class="py-2.5 px-4 font-bold text-slate-900 flex items-center gap-2">
        <span></span> <span>${(currentLang === 'ar') ? reg.name_ar : ((currentLang === 'tz') ? (reg.name_tz || reg.name_fr) : reg.name_fr)}</span>
      </td>
      <td class="py-2.5 px-4 text-center font-medium">${p11.toFixed(1)}%</td>
      <td class="py-2.5 px-4 text-center font-medium">${p16.toFixed(1)}%</td>
      <td class="py-2.5 px-4 text-center font-extrabold text-emerald-700 bg-emerald-50/50">${p21.toFixed(1)}%</td>
      <td class="py-2.5 px-4 text-center font-bold ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}">
        ${diff >= 0 ? '+' : ''}${diff} pts
      </td>
      <td class="py-2.5 px-4">
        <span class="px-2 py-0.5 rounded text-[11px] font-semibold ${badgeClass}">${desc}</span>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ==================== TAB 5 : SEATS SIMULATOR ====================
function initSimulator() {
  const container = document.getElementById("sim-party-sliders");
  if (!container) return;
  container.innerHTML = "";

  Object.entries(simVotes).forEach(([party, pct]) => {
    const pInfo = ELECTORAL_DATA.partis[party] || { color: '#64748b' };
    const div = document.createElement("div");
    div.className = "space-y-1";
    div.innerHTML = `
      <div class="flex justify-between items-center text-xs font-semibold">
        <span class="flex items-center gap-1.5" style="color: ${pInfo.color}">
          <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${pInfo.color}"></span>
          <span>${party}</span>
        </span>
        <span id="sim-pct-val-${party}" class="font-bold text-slate-800">${pct} %</span>
      </div>
      <input type="range" min="0" max="60" value="${pct}" class="w-full accent-slate-800" oninput="updateSimPartyVote('${party}', this.value)">
    `;
    container.appendChild(div);
  });

  runSimulation();
}

function setSimMode(mode) {
  simMode = mode;
  const btn21 = document.getElementById("sim-btn-2021");
  const btnCl = document.getElementById("sim-btn-classic");
  const desc = document.getElementById("sim-rule-desc");

  if (mode === '2021') {
    btn21.className = "py-2 rounded-lg bg-emerald-600 text-white shadow-sm transition";
    btnCl.className = "py-2 rounded-lg text-slate-600 hover:text-slate-900 transition";
    desc.textContent = (currentLang === 'ar') ? "القاسم = المسجلون ÷ المقاعد. لا عتبة انتخابية. توزيع كلي تقريباً بالباقي الأقوى." : ((currentLang === 'tz') ? "ⴰⵎⵙⵙⵉⴹⵏ = ⵉⵎⵣⴷⴰⵖ ⵉⵜⵜⵓⵣⵎⵎⴰⵎⵏ ÷ ⵉⵙⵖⵉⵡⵙⵏ. ⵓⵔ ⵜⵍⵍⵉ ⵜⵔⵙⵍⵜ." : "Le quotient = Inscrits ÷ Sièges. Aucun seuil électoral. Répartition quasi-exclusive au plus fort reste.");
  } else {
    btnCl.className = "py-2 rounded-lg bg-indigo-600 text-white shadow-sm transition";
    btn21.className = "py-2 rounded-lg text-slate-600 hover:text-slate-900 transition";
    desc.textContent = (currentLang === 'ar') ? "القاسم = الأصوات المعبر عنها ÷ المقاعد. عتبة 3%. يتيح للحزب المتصدر الفوز بمقعدين أو أكثر." : ((currentLang === 'tz') ? "ⴰⵎⵙⵙⵉⴹⵏ = ⵉⵎⵙⵍⵉⵜⵏ ÷ ⵉⵙⵖⵉⵡⵙⵏ. ⵜⴰⵔⵙⵍⵜ ⵏ 3%." : "Le quotient = Voix Exprimées ÷ Sièges. Seuil d'élimination de 3%. Permet à un parti dominant d'avoir 2+ sièges.");
  }
  runSimulation();
}

function updateTurnout(val) {
  simTurnout = parseInt(val);
  document.getElementById("sim-turnout-label").textContent = `${simTurnout} %`;
  runSimulation();
}

function updateSimPartyVote(party, val) {
  simVotes[party] = parseInt(val);
  document.getElementById(`sim-pct-val-${party}`).textContent = `${val} %`;
  runSimulation();
}

function runSimulation() {
  simInscrits = parseInt(document.getElementById("sim-input-inscrits").value) || 100000;
  simSeats = parseInt(document.getElementById("sim-select-seats").value) || 3;

  const totalExpressed = Math.round(simInscrits * (simTurnout / 100));
  const voixWord = currentLang === 'ar' ? 'صوت' : (currentLang === 'tz' ? 'ⵉⵎⵙⵍⵉⵜⵏ' : 'voix');
  document.getElementById("sim-calc-expressed").textContent = `${totalExpressed.toLocaleString()} ${voixWord}`;

  // Total points for normalization
  const sumSliders = Object.values(simVotes).reduce((a, b) => a + b, 0) || 1;

  // Compute quotient
  let quotient = 1;
  if (simMode === '2021') {
    quotient = Math.round(simInscrits / simSeats);
  } else {
    quotient = Math.round(totalExpressed / simSeats);
  }
  document.getElementById("sim-calc-quotient").textContent = `${quotient.toLocaleString()} ${voixWord}`;

  // Compute votes and allocation
  const partyRows = [];
  let seatsAllocatedQuotient = 0;

  Object.entries(simVotes).forEach(([party, sliderVal]) => {
    const actualPct = (sliderVal / sumSliders) * 100;
    const votes = Math.round(totalExpressed * (actualPct / 100));

    // Under classic mode, check 3% threshold
    const passesThreshold = (simMode === '2021') || (actualPct >= 3.0);

    let seatsQ = 0;
    let remainder = 0;

    if (passesThreshold) {
      seatsQ = Math.floor(votes / quotient);
      remainder = votes - (seatsQ * quotient);
    }

    seatsAllocatedQuotient += seatsQ;
    partyRows.push({
      party,
      votes,
      pct: actualPct,
      seatsQ,
      remainder,
      seatsR: 0,
      totalSeats: seatsQ
    });
  });

  // Distribute remaining seats via largest remainder
  let remainingSeats = simSeats - seatsAllocatedQuotient;
  if (remainingSeats > 0) {
    // Only parties that passed threshold (or have positive remainder) are eligible
    const eligibleParties = partyRows.filter(p => (simMode === '2021') || (p.pct >= 3.0 && p.remainder > 0));
    eligibleParties.sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < remainingSeats && i < eligibleParties.length; i++) {
      eligibleParties[i].seatsR = 1;
      eligibleParties[i].totalSeats += 1;
    }
  }

  // Sort back by totalSeats desc, then votes desc
  partyRows.sort((a, b) => (b.totalSeats - a.totalSeats) || (b.votes - a.votes));

  // Render Table
  const tbody = document.getElementById("sim-table-body");
  tbody.innerHTML = "";

  partyRows.forEach(row => {
    const pInfo = ELECTORAL_DATA.partis[row.party] || { color: '#64748b' };
    const tr = document.createElement("tr");
    tr.className = "hover:bg-slate-50";
    tr.innerHTML = `
      <td class="py-2.5 px-3 font-bold flex items-center gap-1.5" style="color: ${pInfo.color}">
        <span class="w-2.5 h-2.5 rounded-full" style="background-color: ${pInfo.color}"></span>
        <span>${row.party}</span>
      </td>
      <td class="py-2.5 px-3 text-right rtl:text-left font-mono">${row.votes.toLocaleString()}</td>
      <td class="py-2.5 px-3 text-right rtl:text-left font-bold">${row.pct.toFixed(1)}%</td>
      <td class="py-2.5 px-3 text-center font-mono font-bold ${row.seatsQ > 0 ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400'}">${row.seatsQ}</td>
      <td class="py-2.5 px-3 text-right rtl:text-left font-mono text-slate-500">${row.remainder.toLocaleString()}</td>
      <td class="py-2.5 px-3 text-center font-mono font-bold ${row.seatsR > 0 ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400'}">+${row.seatsR}</td>
      <td class="py-2.5 px-3 text-center font-black text-sm bg-slate-100 ${row.totalSeats > 0 ? 'text-slate-900' : 'text-slate-400'}">${row.totalSeats}</td>
    `;
    tbody.appendChild(tr);
  });

  document.getElementById("sim-calc-seats-sum").textContent = `${simSeats} / ${simSeats}`;

  // Verdict / Pedagogy Text
  const verdict = document.getElementById("sim-pedagogy-verdict");
  const topParty = partyRows[0];
  const fillV = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? o[k] : m));
  if (simMode === '2021') {
    verdict.innerHTML = fillV(t('verdict_2021'), { q: quotient.toLocaleString(), ins: simInscrits.toLocaleString(), n: seatsAllocatedQuotient, seats: simSeats, party: topParty.party, pct: topParty.pct.toFixed(1) });
  } else {
    verdict.innerHTML = fillV(t('verdict_classic'), { q: quotient.toLocaleString(), party: topParty.party, n: topParty.seatsQ });
  }
}

// ==================== TAB 6 : MA RÉGION EN UN COUP D'ŒIL ====================
function initRegionFocus() {
  const select = document.getElementById("region-focus-select");
  if (!select) return;
  select.innerHTML = "";

  ELECTORAL_DATA.regions.forEach(reg => {
    const opt = document.createElement("option");
    opt.value = reg.id;
    opt.textContent = (currentLang === 'ar') ? reg.name_ar : ((currentLang === 'tz') ? (reg.name_tz || reg.name_fr) : reg.name_fr);
    if (reg.id === currentRegionId) opt.selected = true;
    select.appendChild(opt);
  });

  renderRegionFocus(currentRegionId);
}

function renderRegionFocus(rid) {
  currentRegionId = parseInt(rid);
  const reg = ELECTORAL_DATA.regions.find(r => r.id === currentRegionId) || ELECTORAL_DATA.regions[3];

  document.getElementById("rf-name").textContent = (currentLang === 'ar') ? reg.name_ar : ((currentLang === 'tz') ? (reg.name_tz || reg.name_fr) : reg.name_fr);
  document.getElementById("rf-name-ar").textContent = (currentLang === 'ar') ? reg.name_fr : reg.name_ar;
  const chefPrefix = (currentLang === 'ar') ? 'العاصمة الجهوية' : ((currentLang === 'tz') ? 'ⵜⴰⵎⴰⵥⵓⵏⵜ' : 'Chef-lieu');
  document.getElementById("rf-chef-lieu").textContent = `${chefPrefix} : ${reg.chef_lieu}`;

  const part21 = reg.participation[2021] || 50;
  document.getElementById("rf-turnout").textContent = `${part21.toFixed(1)} %`;
  document.getElementById("rf-part-2011").textContent = `${(reg.participation[2011] || 0).toFixed(1)}%`;
  document.getElementById("rf-part-2016").textContent = `${(reg.participation[2016] || 0).toFixed(1)}%`;
  document.getElementById("rf-part-2021-box").textContent = `${part21.toFixed(1)}%`;

  const diff = (part21 - 54.0).toFixed(1);
  const diffBadge = document.getElementById("rf-diff-badge");
  if (diff >= 0) {
    diffBadge.innerHTML = `<span class="px-2 py-0.5 rounded text-emerald-800 bg-emerald-100">+${diff} pts au-dessus de la moyenne</span>`;
  } else {
    diffBadge.innerHTML = `<span class="px-2 py-0.5 rounded text-amber-800 bg-amber-100">${Math.abs(diff).toFixed(1)} pts sous la moyenne nationale</span>`;
  }

  // Provinces list
  const pillsContainer = document.getElementById("rf-provinces-pills");
  pillsContainer.innerHTML = "";
  const seatsWord = (currentLang === 'ar') ? 'مقاعد' : ((currentLang === 'tz') ? 'ⵉⵙⵖⵉⵡⵙⵏ' : 'sièges');
  reg.provinces.forEach(p => {
    const span = document.createElement("span");
    span.className = "px-2 py-1 rounded-lg text-xs bg-slate-100 text-slate-700 font-medium border border-slate-200";
    span.textContent = `${(currentLang === 'ar') ? p.name_ar : p.name} (${p.seats_total} ${seatsWord})`;
    pillsContainer.appendChild(span);
  });

  // Cluster
  if (reg.cluster_info) {
    const clusterLabel = (currentLang === 'ar') ? `المجموعة ${reg.cluster}` : ((currentLang === 'tz') ? `ⵜⴰⵔⴰⴱⴱⵓⵜ ${reg.cluster}` : `Groupe ${reg.cluster}`);
    document.getElementById("rf-cluster-tag").textContent = clusterLabel;
    document.getElementById("rf-cluster-tag").style.backgroundColor = reg.cluster_info.color;
    document.getElementById("rf-cluster-detail").textContent = `${ct(reg.cluster_info, 'name')} : ${ct(reg.cluster_info, 'desc')}`;
  }

  // Regional seats chart
  const ctxReg = document.getElementById("chartRegionSeats");
  if (ctxReg && window.Chart) {
    if (chartRegionSeatsInstance) chartRegionSeatsInstance.destroy();

    const parties = ["PAM", "RNI", "ISTIQLAL", "PJD", "USFP", "MP", "UC", "PPS", "MDS", "Autres"];
    const datasets = parties.map(p => {
      const pInfo = ELECTORAL_DATA.partis[p] || { color: '#64748b' };
      return {
        label: p,
        data: [
          (reg.seats[2016] && reg.seats[2016][p]) ? reg.seats[2016][p] : 0,
          (reg.seats[2021] && reg.seats[2021][p]) ? reg.seats[2021][p] : 0,
          (reg.seats[2026] && reg.seats[2026][p]) ? reg.seats[2026][p] : 0
        ],
        backgroundColor: pInfo.color,
        borderRadius: 4
      };
    }).filter(ds => ds.data.some(v => v > 0));

    chartRegionSeatsInstance = new Chart(ctxReg, {
      type: 'bar',
      data: {
        labels: ['2016', '2021', '2026 (Projeté)'],
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top', labels: { boxWidth: 10, font: { size: 10 } } }
        },
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'Sièges dans la région' } }
        }
      }
    });
  }
}

// ==================== TAB 7 : CIVIC QUIZ ====================
function initQuiz(preserveState = false) {
  const container = document.getElementById("quiz-cards-container");
  if (!container) return;
  container.innerHTML = "";
  if (!preserveState) {
    quizAnswers = {};
    quizScore = 0;
  }
  updateQuizScoreDisplay();

  ELECTORAL_DATA.quiz_questions.forEach((q, idx) => {
    const qCard = document.createElement("div");
    qCard.className = "bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4";
    qCard.id = `quiz-card-${q.id}`;

    const qText = (currentLang === 'ar') ? q.question_ar : ((currentLang === 'tz') ? (q.question_tz || q.question_fr) : q.question_fr);
    const options = (currentLang === 'ar') ? q.options_ar : ((currentLang === 'tz') ? (q.options_tz || q.options_fr) : q.options_fr);
    const expText = (currentLang === 'ar') ? q.explanation_ar : ((currentLang === 'tz') ? (q.explanation_tz || q.explanation_fr) : q.explanation_fr);
    const expTitle = (currentLang === 'ar') ? "توضيح :" : ((currentLang === 'tz') ? "ⴰⵙⵙⴼⵔⵓ :" : "Explication :");

    let optsHtml = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">`;
    options.forEach((opt, optIdx) => {
      optsHtml += `
        <button onclick="answerQuiz(${q.id}, ${optIdx})" id="btn-q-${q.id}-${optIdx}" class="quiz-opt-btn p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-slate-50 text-xs font-semibold text-left rtl:text-right transition text-slate-800">
          <span class="inline-block w-5 h-5 rounded-full bg-slate-100 text-slate-600 text-center text-[10px] leading-5 font-bold mr-1.5 rtl:ml-1.5">${String.fromCharCode(65 + optIdx)}</span>
          <span>${opt}</span>
        </button>
      `;
    });
    optsHtml += `</div>`;

    qCard.innerHTML = `
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-2">
          <span class="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">${idx + 1}</span>
          <h3 class="text-sm font-bold text-slate-900">${qText}</h3>
        </div>
        <span id="quiz-status-${q.id}" class="text-xs font-bold px-2 py-0.5 rounded-full hidden"></span>
      </div>
      ${optsHtml}
      <div id="quiz-exp-${q.id}" class="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-600 hidden">
        <strong>${expTitle}</strong> ${expText}
      </div>
    `;

    container.appendChild(qCard);

    // If preserving state and question was answered, re-apply styles
    if (preserveState && quizAnswers[q.id] !== undefined) {
      applyAnswerStyle(q.id, quizAnswers[q.id], q.correct);
    }
  });
}

function applyAnswerStyle(qId, selectedIdx, correctIdx) {
  const isCorrect = (selectedIdx === correctIdx);
  const q = ELECTORAL_DATA.quiz_questions.find(item => item.id === qId);
  const numOpts = (q && q.options_fr) ? q.options_fr.length : 4;

  for (let i = 0; i < numOpts; i++) {
    const btn = document.getElementById(`btn-q-${qId}-${i}`);
    if (!btn) continue;
    btn.disabled = true;
    if (i === correctIdx) {
      btn.className = "quiz-opt-btn p-3 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-xs font-bold text-emerald-900 text-left rtl:text-right transition";
    } else if (i === selectedIdx && !isCorrect) {
      btn.className = "quiz-opt-btn p-3 rounded-xl border-2 border-rose-500 bg-rose-50 text-xs font-bold text-rose-900 text-left rtl:text-right transition";
    } else {
      btn.className = "quiz-opt-btn p-3 rounded-xl border border-slate-100 text-xs text-slate-400 opacity-60 text-left rtl:text-right transition";
    }
  }

  // Show status badge
  const badge = document.getElementById(`quiz-status-${qId}`);
  if (badge) {
    badge.classList.remove("hidden");
    if (isCorrect) {
      badge.className = "text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200";
      badge.textContent = (currentLang === 'ar') ? "إجابة صحيحة ✓" : ((currentLang === 'tz') ? "ⵜⵉⴷⵜ ✓" : "Correct ✓");
    } else {
      badge.className = "text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200";
      badge.textContent = (currentLang === 'ar') ? "إجابة خاطئة ✗" : ((currentLang === 'tz') ? "ⵓⵔ ⵉⵚⵃⵉ ✗" : "Incorrect ✗");
    }
  }

  // Show explanation
  const exp = document.getElementById(`quiz-exp-${qId}`);
  if (exp) exp.classList.remove("hidden");
}

function answerQuiz(qId, selectedIdx) {
  if (quizAnswers[qId] !== undefined) return; // already answered

  quizAnswers[qId] = selectedIdx;
  const q = ELECTORAL_DATA.quiz_questions.find(item => item.id === qId);
  const isCorrect = (selectedIdx === q.correct);

  if (isCorrect) quizScore++;
  updateQuizScoreDisplay();

  applyAnswerStyle(qId, selectedIdx, q.correct);
}

function updateQuizScoreDisplay() {
  const total = ELECTORAL_DATA.quiz_questions.length;
  document.getElementById("quiz-score-display").textContent = `${quizScore} / ${total}`;
}

function resetQuiz() {
  initQuiz();
}

function toggleYearNote(){const n=document.getElementById('year-note');if(n)n.classList.toggle('hidden',currentYear!==2026);}
document.addEventListener('DOMContentLoaded',()=>{if(typeof toggleYearNote==='function')toggleYearNote();});
