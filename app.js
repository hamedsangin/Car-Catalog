/* ==========================================================================
   MG ZS / MG ZS Hybrid+ Interactive Guide — Application Logic (MP3 Audio Wired)
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const D = window.MG_DATA;
  if (!D) return;

  const speak = (title, text, clipId = null) => {
    if (window.audioGuide) window.audioGuide.speak(title, text, clipId);
  };

  /* ------------------------------------------------------------------------
     Mobile Nav & Hero Audio
     ------------------------------------------------------------------------ */
  const mobileBtn = document.getElementById("mobileMenuBtn");
  const mainNav = document.getElementById("mainNav");
  if (mobileBtn && mainNav) {
    mobileBtn.addEventListener("click", () => {
      mainNav.classList.toggle("mobile-open");
    });
    mainNav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => mainNav.classList.remove("mobile-open"))
    );
  }

  const heroIntroBtn = document.getElementById("heroAudioIntroBtn");
  if (heroIntroBtn) {
    heroIntroBtn.addEventListener("click", () =>
      speak(D.introAudio.title, D.introAudio.text, "intro")
    );
  }

  const bookAudioBtn = document.getElementById("bookSummaryAudioBtn");
  if (bookAudioBtn) {
    bookAudioBtn.addEventListener("click", () =>
      speak(D.introAudio.title, D.introAudio.text, "intro")
    );
  }

  /* ------------------------------------------------------------------------
     Module 1: Interactive Cockpit Explorer
     ------------------------------------------------------------------------ */
  const stageEl = document.getElementById("cockpitHotspotsLayer");
  const chipsEl = document.getElementById("cockpitChips");
  const detailEl = document.getElementById("cockpitDetailCard");
  let activeHotspotIdx = 0;

  function renderCockpit(idx) {
    activeHotspotIdx = (idx + D.cockpitHotspots.length) % D.cockpitHotspots.length;
    const item = D.cockpitHotspots[activeHotspotIdx];
    const clipId = `cockpit_${item.id}`;

    const cockpitSec = document.getElementById("cockpit");
    if (cockpitSec) cockpitSec.dataset.defaultClip = clipId;

    stageEl.querySelectorAll(".hotspot-pin").forEach((btn, i) => {
      btn.classList.toggle("active", i === activeHotspotIdx);
      btn.setAttribute("aria-pressed", i === activeHotspotIdx ? "true" : "false");
    });
    chipsEl.querySelectorAll(".cockpit-chip").forEach((btn, i) => {
      btn.classList.toggle("active", i === activeHotspotIdx);
    });

    detailEl.innerHTML = `
      <div class="detail-meta-row">
        <span class="page-ref-badge">بخش ${item.num} از ۱۰ • ${item.pageRef}</span>
        <div class="nav-arrows">
          <button type="button" class="arrow-btn" id="prevSpotBtn" aria-label="بخش قبلی">→</button>
          <button type="button" class="arrow-btn" id="nextSpotBtn" aria-label="بخش بعدی">←</button>
        </div>
      </div>
      <h3>${item.title}</h3>
      <p class="summary">${item.summary}</p>
      <ul class="step-bullets">
        ${item.steps.map((s) => `<li>${s}</li>`).join("")}
      </ul>
      <div class="pro-tip-box"><strong>نکته طلایی کارخانه:</strong> ${item.tip}</div>
      <div class="detail-footer-actions">
        <button type="button" class="btn-audio-inline" id="cockpitSpeakBtn">
          <span>🔊</span>
          <span>شنیدن توضیح صوتی این بخش به زبان ساده</span>
        </button>
      </div>
    `;

    document.getElementById("prevSpotBtn").addEventListener("click", () => renderCockpit(activeHotspotIdx - 1));
    document.getElementById("nextSpotBtn").addEventListener("click", () => renderCockpit(activeHotspotIdx + 1));
    document.getElementById("cockpitSpeakBtn").addEventListener("click", () => speak(item.title, item.audio, clipId));
  }

  if (stageEl && chipsEl) {
    D.cockpitHotspots.forEach((h, i) => {
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "hotspot-pin";
      pin.style.left = `${h.x}%`;
      pin.style.top = `${h.y}%`;
      pin.textContent = h.num;
      pin.title = h.title;
      pin.setAttribute("aria-label", h.title);
      pin.addEventListener("click", () => renderCockpit(i));
      stageEl.appendChild(pin);

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "cockpit-chip";
      chip.textContent = `${h.num}. ${h.title.split("(")[0].trim()}`;
      chip.addEventListener("click", () => renderCockpit(i));
      chipsEl.appendChild(chip);
    });
    renderCockpit(0);
  }

  /* ------------------------------------------------------------------------
     Module 2: Hybrid Energy Flow + Drive Mode + Regen Simulator
     ------------------------------------------------------------------------ */
  const scenarioListEl = document.getElementById("hybridScenarioList");
  const hybridExplainEl = document.getElementById("hybridExplainBox");

  function renderHybridScenario(idx) {
    const sc = D.hybridScenarios[idx];
    const clipId = `hybrid_${sc.id}`;

    const hybridSec = document.getElementById("hybrid");
    if (hybridSec) hybridSec.dataset.defaultClip = clipId;

    scenarioListEl.querySelectorAll(".scenario-btn").forEach((b, i) => {
      b.classList.toggle("active", i === idx);
    });

    ["eng-to-motor", "bat-to-motor", "motor-to-bat", "motor-to-wheel"].forEach((pid) => {
      const el = document.getElementById(`path-${pid}`);
      if (!el) return;
      el.classList.toggle("active", sc.activePaths.includes(pid));
      el.classList.toggle("reverse", sc.reversePaths.includes(pid));
    });

    hybridExplainEl.innerHTML = `
      <div class="detail-meta-row">
        <span class="page-ref-badge">${sc.badge}</span>
        <button type="button" class="btn-audio-inline" id="hybridSpeakBtn">
          <span>🔊</span><span>توضیح صوتی این حالت</span>
        </button>
      </div>
      <h3>${sc.title}</h3>
      <p>${sc.desc}</p>
      <ul class="step-bullets">
        ${sc.highlights.map((h) => `<li>${h}</li>`).join("")}
      </ul>
    `;
    document.getElementById("hybridSpeakBtn").addEventListener("click", () => speak(sc.title, sc.audio, clipId));
  }

  if (scenarioListEl) {
    D.hybridScenarios.forEach((sc, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "scenario-btn";
      btn.innerHTML = `<div><strong>${sc.title}</strong><small>${sc.short}</small></div><span class="scenario-badge">${sc.badge}</span>`;
      btn.addEventListener("click", () => renderHybridScenario(i));
      scenarioListEl.appendChild(btn);
    });
    renderHybridScenario(0);
  }

  // Drive Modes
  const dmBtns = document.querySelectorAll("[data-drive-mode]");
  const dmBody = document.getElementById("driveModeBody");
  function renderDriveMode(key) {
    const m = D.driveModes[key];
    dmBtns.forEach((b) => b.classList.toggle("active", b.dataset.driveMode === key));
    dmBody.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
        <span>واکنش پدال گاز</span><span>فرمان: ${m.steering}</span>
      </div>
      <div class="meter-bar"><div class="meter-fill" style="width:${m.throttle}%;background:${key === "sport" ? "#b91c1c" : "#0f766e"};"></div></div>
      <p style="font-size:13.8px;color:var(--ink-secondary);margin:0 0 12px;">${m.desc}</p>
      <button type="button" class="btn-audio-inline" id="dmSpeakBtn">🔊 توضیح صوتی ${m.name}</button>
    `;
    document.getElementById("dmSpeakBtn").addEventListener("click", () =>
      speak(`حالت رانندگی ${m.name}`, m.audio, `drive_${key}`)
    );
  }
  dmBtns.forEach((b) => b.addEventListener("click", () => renderDriveMode(b.dataset.driveMode)));
  if (dmBody) renderDriveMode("eco");

  // Regen Levels
  const rgBtns = document.querySelectorAll("[data-regen-level]");
  const rgBody = document.getElementById("regenLevelBody");
  function renderRegen(key) {
    const r = D.regenLevels[key];
    rgBtns.forEach((b) => b.classList.toggle("active", b.dataset.regenLevel === key));
    rgBody.innerHTML = `
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
        <span>قدرت شارژ مجدد باتری</span><span>${r.recovery}٪</span>
      </div>
      <div class="meter-bar"><div class="meter-fill" style="width:${r.recovery}%;"></div></div>
      <p style="font-size:13.2px;font-weight:700;margin:0 0 4px;color:var(--ink-primary);">${r.feel}</p>
      <p style="font-size:13.6px;color:var(--ink-secondary);margin:0 0 12px;">${r.desc}</p>
      <button type="button" class="btn-audio-inline" id="rgSpeakBtn">🔊 توضیح صوتی سطح ${r.name}</button>
    `;
    document.getElementById("rgSpeakBtn").addEventListener("click", () =>
      speak(`بازیابی انرژی سطح ${r.name}`, r.audio, `regen_${key}`)
    );
  }
  rgBtns.forEach((b) => b.addEventListener("click", () => renderRegen(b.dataset.regenLevel)));
  if (rgBody) renderRegen("medium");

  /* ------------------------------------------------------------------------
     Module 3: Dashboard Warning Lights Decoder
     ------------------------------------------------------------------------ */
  const warnGridEl = document.getElementById("warningsGrid");
  const warnDetailEl = document.getElementById("warningDetailPanel");
  const warnFilterBtns = document.querySelectorAll("[data-warn-filter]");
  const warnSearchInput = document.getElementById("warningSearchInput");
  let activeWarnFilter = "all";
  let activeWarnId = D.warningLights[0].id;

  function renderWarningDetail(w) {
    activeWarnId = w.id;
    const clipId = `warn_${w.id}`;
    const warnSec = document.getElementById("warnings");
    if (warnSec) warnSec.dataset.defaultClip = clipId;

    warnGridEl.querySelectorAll(".warn-tile").forEach((t) => {
      t.classList.toggle("active", t.dataset.warnId === w.id);
    });
    warnDetailEl.innerHTML = `
      <div class="severity-banner ${w.severity}">
        <span>${w.severityLabel}</span>
        <span>${w.pageRef} دفترچه</span>
      </div>
      <div class="warn-detail-head">
        <div class="warn-icon-circle ${w.severity}">${w.icon}</div>
        <div>
          <h3>${w.name}</h3>
          <small class="ltr">${w.enName}</small>
        </div>
      </div>
      <p style="font-size:14.2px;font-weight:700;margin:0 0 8px;">آیا می‌توان ادامه داد؟ <span style="color:${w.severity === "red" ? "#b91c1c" : "#0f766e"}">${w.canDrive}</span></p>
      <p style="font-size:14.2px;color:var(--ink-secondary);margin:0 0 14px;">${w.meaning}</p>
      <strong style="display:block;font-size:13.5px;margin-bottom:8px;">اقدام دقیق راننده طبق دفترچه:</strong>
      <ul class="step-bullets">
        ${w.actions.map((a) => `<li>${a}</li>`).join("")}
      </ul>
      <button type="button" class="btn-audio-inline" id="warnSpeakBtn">🔊 توضیح صوتی این چراغ به زبان ساده</button>
    `;
    document.getElementById("warnSpeakBtn").addEventListener("click", () => speak(w.name, w.audio, clipId));
  }

  function renderWarningsGrid() {
    const q = (warnSearchInput?.value || "").trim().toLowerCase();
    const list = D.warningLights.filter((w) => {
      const matchSev =
        activeWarnFilter === "all" ||
        (activeWarnFilter === "info" ? w.severity === "green" || w.severity === "blue" : w.severity === activeWarnFilter);
      const matchQ =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.enName.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q);
      return matchSev && matchQ;
    });

    warnGridEl.innerHTML = "";
    if (!list.length) {
      warnGridEl.innerHTML = `<div style="grid-column:1/-1;padding:24px;text-align:center;color:var(--ink-muted);">هیچ چراغی با این عبارت پیدا نشد. کلمه دیگری مانند «باتری»، «ترمز» یا «باد» امتحان کنید.</div>`;
      return;
    }

    list.forEach((w) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = `warn-tile ${w.id === activeWarnId ? "active" : ""}`;
      tile.dataset.warnId = w.id;
      tile.innerHTML = `<div class="warn-icon-circle ${w.severity}">${w.icon}</div><span>${w.name}</span>`;
      tile.addEventListener("click", () => renderWarningDetail(w));
      warnGridEl.appendChild(tile);
    });

    if (!list.some((w) => w.id === activeWarnId)) {
      renderWarningDetail(list[0]);
    } else {
      renderWarningDetail(list.find((w) => w.id === activeWarnId));
    }
  }

  warnFilterBtns.forEach((b) => {
    b.addEventListener("click", () => {
      activeWarnFilter = b.dataset.warnFilter;
      warnFilterBtns.forEach((x) => x.classList.toggle("active", x === b));
      renderWarningsGrid();
    });
  });
  if (warnSearchInput) warnSearchInput.addEventListener("input", renderWarningsGrid);
  if (warnGridEl) renderWarningsGrid();

  /* ------------------------------------------------------------------------
     Module 4: Driving Tabs + Start/Stop Sim + Shifter Sim + MG Pilot Radar
     ------------------------------------------------------------------------ */
  const driveTabBtns = document.querySelectorAll("[data-drive-tab]");
  const driveTabPanels = document.querySelectorAll("[data-drive-panel]");
  driveTabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.driveTab;
      driveTabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      driveTabPanels.forEach((p) => p.classList.toggle("active", p.dataset.drivePanel === id));
    });
  });

  // Start/Stop Interactive Simulator
  let powerState = "OFF";
  const brakeCheck = document.getElementById("simBrakePedal");
  const startBtn = document.getElementById("simStartBtn");
  const startLed = document.getElementById("simStartLed");
  const startStatus = document.getElementById("simStartStatus");

  function updateStartSim() {
    if (!startLed || !startStatus) return;
    startLed.className = "start-led " + (powerState === "ACC" ? "acc" : powerState === "READY" ? "ready" : "");
    const msgs = {
      OFF: "وضعیت: خاموش (OFF) — برای روشن کردن کامل، تیک «فشردن پدال ترمز» را بزنید و دکمه START را فشار دهید.",
      ACC: "وضعیت: چراغ زرد (ACC) — برق شیشه‌ها و رادیو وصل است اما خودرو آماده حرکت نیست. با فشردن ترمز و زدن دوباره دکمه وارد READY شوید.",
      READY: "وضعیت: چراغ سبز (READY) — خودروی هیبرید آماده حرکت است! حتی اگر موتور بنزینی خاموش و بی‌صدا باشد، می‌توانید دنده D یا R بزنید."
    };
    startStatus.textContent = msgs[powerState];
  }
  if (startBtn) {
    startBtn.addEventListener("click", () => {
      const braking = brakeCheck && brakeCheck.checked;
      if (powerState === "READY") powerState = "OFF";
      else if (braking) powerState = "READY";
      else powerState = powerState === "OFF" ? "ACC" : "OFF";
      updateStartSim();
    });
    updateStartSim();
  }

  // Gear Selector Simulator
  const gearInfo = {
    P: {
      text: "دنده P (پارک): گیربکس قفل و ترمز پارک برقی EPB فعال می‌شود. نکته هوشمند: با باز کردن کمربند و درب راننده در حالت توقف، خودرو خودکار به P می‌رود.",
      audio: "دنده پی مخصوص توقف کامل و پارک است و همزمان ترمز دستی برقی را فعال می‌کند."
    },
    R: {
      text: "دنده R (عقب): فقط هنگام توقف کامل و با گرفتن پدال ترمز انتخاب شود. دوربین ۳۶۰ و هشدار ترافیک متقاطع عقب (RCTA) خودکار فعال می‌شوند.",
      audio: "دنده آر مخصوص حرکت به عقب است؛ حتماً وقتی خودرو کاملاً ایستاده و پایتان روی ترمز است آن را بزنید تا دوربین عقب و سنسورهای ترافیک عقب روشن شوند."
    },
    N: {
      text: "دنده N (خلاص): فقط برای توقف‌های کوتاه با سیستم روشن. هرگز هنگام حرکت در جاده دنده را روی N نگذارید (بازیابی انرژی در N غیرفعال است!).",
      audio: "دنده اِن یعنی خلاص و فقط برای توقف کوتاه است. هیچ‌وقت حین حرکت در جاده دنده را خلاص نکنید."
    },
    D: {
      text: "دنده D (حرکت جلو): با گرفتن ترمز انتخاب کنید. در سرعت‌های پایین حرکت با برق و در سرعت‌های بالاتر هوشمندانه به صورت هیبرید انجام می‌شود.",
      audio: "دنده دی برای حرکت رو به جلو است. پایتان را روی ترمز بگذارید، دی را انتخاب کنید و حرکت را آرام و بی‌صدا با نیروی برق شروع کنید."
    }
  };
  const gearKeys = document.querySelectorAll("[data-gear]");
  const gearDescEl = document.getElementById("simGearDesc");
  function selectGear(g) {
    gearKeys.forEach((k) => k.classList.toggle("active", k.dataset.gear === g));
    if (gearDescEl) {
      gearDescEl.innerHTML = `<p style="margin:0 0 10px;font-size:14px;color:var(--ink-secondary);">${gearInfo[g].text}</p>
        <button type="button" class="btn-audio-inline" id="gearSpeakBtn">🔊 توضیح صوتی دنده ${g}</button>`;
      document.getElementById("gearSpeakBtn").addEventListener("click", () =>
        speak(`دنده ${g}`, gearInfo[g].audio, `gear_${g}`)
      );
    }
  }
  gearKeys.forEach((k) => k.addEventListener("click", () => selectGear(k.dataset.gear)));
  selectGear("P");

  // Auto Hold + Infotainment Audio Buttons
  const autoHoldAudioText =
    "سیستم اتوهلد بهترین دوست شما در ترافیک شهری است. وقتی کمربندتان بسته و درب‌ها بسته است، یک‌بار دکمه اتوهلد کنار دنده را بزنید. بعد از آن هر وقت پشت چراغ قرمز ترمز بگیرید تا ماشین کامل بایستد، چراغ سبز اتوهلد روشن می‌شود و می‌توانید پایتان را از روی ترمز بردارید. برای راه افتادن فقط آرام گاز بدهید! ولی یادتان باشد روی شیب خیلی تند بالای بیست درصد یا وقت پیاده شدن از ماشین، حتماً دنده را روی پارک بگذارید.";
  const infotainmentAudioText =
    "اگر روزی نمایشگر لمسی کند شد یا هنگ کرد، دکمه هوم زیر صفحه را طولانی نگه دارید تا ریست شود. برای اتصال اپل کارپلی یا اندروید اتو، گوشی را با کابل استاندارد به پورت یو‌اس‌بی انتقال داده وصل کنید. در بخش تهویه هم چون کمپرسور کولر مدل هیبرید برقی است، حتی وقتی موتور بنزینی پشت چراغ قرمز خاموش می‌شود، باد خنک کولر قطع نمی‌شود.";

  const autoHoldSpeakBtn = document.getElementById("autoHoldSpeakBtn");
  if (autoHoldSpeakBtn) {
    autoHoldSpeakBtn.addEventListener("click", () =>
      speak("آموزش سیستم Auto Hold و EPB", autoHoldAudioText, "guide_autohold")
    );
  }
  const infoSpeakBtn = document.getElementById("infotainmentSpeakBtn");
  if (infoSpeakBtn) {
    infoSpeakBtn.addEventListener("click", () =>
      speak("ترفندهای نمایشگر لمسی و تهویه", infotainmentAudioText, "guide_infotainment")
    );
  }

  // MG Pilot Top-Down Interactive Radar
  const adasListEl = document.getElementById("adasButtonsList");
  const adasDetailEl = document.getElementById("adasDetailBox");
  function renderAdas(idx) {
    const item = D.adasSystems[idx];
    const clipId = `adas_${item.id}`;
    adasListEl.querySelectorAll(".adas-btn").forEach((b, i) => b.classList.toggle("active", i === idx));
    document.querySelectorAll(".radar-zone").forEach((z) => {
      z.classList.toggle("active", z.dataset.zone === item.zone);
    });
    adasDetailEl.innerHTML = `
      <div class="detail-meta-row">
        <span class="page-ref-badge">${item.pageRef} دفترچه</span>
        <button type="button" class="btn-audio-inline" id="adasSpeakBtn">🔊 توضیح صوتی</button>
      </div>
      <h3 style="margin:0 0 8px;font-size:18px;">${item.title}</h3>
      <p style="margin:0 0 12px;font-size:14px;color:var(--ink-secondary);">${item.desc}</p>
      <ul class="step-bullets">${item.rules.map((r) => `<li>${r}</li>`).join("")}</ul>
    `;
    document.getElementById("adasSpeakBtn").addEventListener("click", () => speak(item.title, item.audio, clipId));
  }
  if (adasListEl) {
    D.adasSystems.forEach((a, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "adas-btn";
      btn.innerHTML = `<strong>${a.title}</strong><span>${a.pageRef}</span>`;
      btn.addEventListener("click", () => renderAdas(i));
      adasListEl.appendChild(btn);
    });
    renderAdas(0);
  }

  /* ------------------------------------------------------------------------
     Module 5: Interactive Emergency Playbook with Checkable Steps
     ------------------------------------------------------------------------ */
  const emgMenuEl = document.getElementById("emergencyMenu");
  const emgCardEl = document.getElementById("emergencyChecklistCard");

  function renderEmergency(idx) {
    const emg = D.emergencies[idx];
    const clipId = `emg_${emg.id}`;
    const emgSec = document.getElementById("emergency");
    if (emgSec) emgSec.dataset.defaultClip = clipId;

    emgMenuEl.querySelectorAll(".emg-item-btn").forEach((b, i) => b.classList.toggle("active", i === idx));

    emgCardEl.innerHTML = `
      <div class="detail-meta-row">
        <span class="page-ref-badge">${emg.subtitle}</span>
        <button type="button" class="btn-audio-inline" id="emgSpeakBtn">🔊 شنیدن راهنمای آرام و گام‌به‌گام</button>
      </div>
      <h3 style="margin:0 0 12px;font-size:20px;">${emg.icon} ${emg.title}</h3>
      <div class="emg-warning-alert">${emg.alert}</div>
      <p style="font-size:13px;color:var(--ink-muted);margin:0 0 10px;">با کلیک روی هر مرحله، تیک انجام شدن آن را بزنید:</p>
      <ul class="checklist-steps" id="emgStepsUl">
        ${emg.steps
          .map(
            (st, i) => `
          <li class="check-step" tabindex="0" role="checkbox" aria-checked="false">
            <span class="check-box-circle">${i + 1}</span>
            <span style="font-size:14.2px;">${st}</span>
          </li>`
          )
          .join("")}
      </ul>
    `;

    document.getElementById("emgSpeakBtn").addEventListener("click", () => speak(emg.title, emg.audio, clipId));
    emgCardEl.querySelectorAll(".check-step").forEach((li, i) => {
      const toggle = () => {
        const done = li.classList.toggle("done");
        li.setAttribute("aria-checked", done ? "true" : "false");
        li.querySelector(".check-box-circle").textContent = done ? "✓" : String(i + 1);
      };
      li.addEventListener("click", toggle);
      li.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle();
        }
      });
    });
  }

  if (emgMenuEl) {
    D.emergencies.forEach((e, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "emg-item-btn";
      btn.innerHTML = `<span style="font-size:22px;">${e.icon}</span><div><strong>${e.title}</strong><small>${e.subtitle}</small></div>`;
      btn.addEventListener("click", () => renderEmergency(i));
      emgMenuEl.appendChild(btn);
    });
    renderEmergency(0);
  }

  /* ------------------------------------------------------------------------
     Module 6: Technical Specs Tabs & Interactive Readiness Quiz
     ------------------------------------------------------------------------ */
  const specTabsEl = document.getElementById("specTabsBar");
  const specTableBody = document.getElementById("specTableBody");
  const specSpeakBtn = document.getElementById("specSpeakBtn");
  let activeSpecKey = "dimensions";

  function renderSpecs(key) {
    activeSpecKey = key;
    const specSec = document.getElementById("specs");
    if (specSec) specSec.dataset.defaultClip = `spec_${key}`;

    const group = D.specsTabs[key];
    specTabsEl.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.specKey === key));
    specTableBody.innerHTML = group.rows
      .map(
        ([k, v, ref]) =>
          `<tr><td style="font-weight:700;">${k}</td><td>${v}</td><td style="color:var(--ink-muted);font-size:12.5px;">${ref}</td></tr>`
      )
      .join("");
  }

  if (specTabsEl) {
    Object.entries(D.specsTabs).forEach(([key, grp]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tab-btn";
      b.dataset.specKey = key;
      b.textContent = grp.label;
      b.addEventListener("click", () => renderSpecs(key));
      specTabsEl.appendChild(b);
    });
    renderSpecs("dimensions");
  }
  if (specSpeakBtn) {
    specSpeakBtn.addEventListener("click", () => {
      const g = D.specsTabs[activeSpecKey];
      speak(`خلاصه صوتی ${g.label}`, g.audio, `spec_${activeSpecKey}`);
    });
  }

  // Interactive Quiz
  const quizContainer = document.getElementById("quizContainer");
  let qIdx = 0;
  let qScore = 0;

  function renderQuiz() {
    if (!quizContainer) return;
    if (qIdx >= D.quiz.length) {
      const pct = Math.round((qScore / D.quiz.length) * 100);
      quizContainer.innerHTML = `
        <div style="text-align:center;padding:12px 0;">
          <div style="font-size:38px;font-weight:800;color:var(--hybrid-teal);">${qScore} از ${D.quiz.length} (${pct}٪)</div>
          <h3 style="margin:8px 0;">${pct >= 80 ? "تبریک! شما کاملاً آماده رانندگی هوشمند با ام‌جی زد‌اس هیبرید پلاس هستید" : "آغاز عالی! یک‌بار دیگر بخش‌های اضطراری و هیبرید را مرور کنید"}</h3>
          <p style="color:var(--ink-secondary);margin:0 0 18px;">می‌توانید کتابچه کامل ۲۰ صفحه‌ای فارسی و کارت اضطراری ۱ صفحه‌ای را همین بالا به‌صورت رایگان دانلود کنید.</p>
          <button type="button" class="btn btn-secondary" id="restartQuizBtn">تکرار آزمون</button>
        </div>
      `;
      document.getElementById("restartQuizBtn").addEventListener("click", () => {
        qIdx = 0;
        qScore = 0;
        renderQuiz();
      });
      return;
    }

    const item = D.quiz[qIdx];
    const clipId = `quiz_${qIdx}`;
    quizContainer.innerHTML = `
      <div class="detail-meta-row">
        <span class="page-ref-badge">سوال ${qIdx + 1} از ${D.quiz.length}</span>
        <span style="font-size:13px;font-weight:700;color:var(--hybrid-teal);">امتیاز فعلی: ${qScore}</span>
      </div>
      <h3 style="margin:6px 0 12px;font-size:17.5px;line-height:1.6;">${item.q}</h3>
      <div class="quiz-options">
        ${item.options.map((opt, i) => `<button type="button" class="quiz-opt" data-opt="${i}">${opt}</button>`).join("")}
      </div>
      <div id="quizFeedback" style="display:none;margin-top:14px;"></div>
    `;

    const opts = quizContainer.querySelectorAll(".quiz-opt");
    opts.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = Number(btn.dataset.opt);
        opts.forEach((b, i) => {
          b.disabled = true;
          if (i === item.correct) b.classList.add("correct");
          else if (i === chosen) b.classList.add("wrong");
        });
        if (chosen === item.correct) qScore += 1;
        const fb = document.getElementById("quizFeedback");
        fb.style.display = "block";
        fb.innerHTML = `
          <div class="pro-tip-box" style="margin-bottom:14px;">${item.explain}</div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="nextQuizBtn">${qIdx + 1 < D.quiz.length ? "سوال بعدی ←" : "مشاهده نتیجه نهایی"}</button>
            <button type="button" class="btn-audio-inline" id="quizSpeakBtn">🔊 شنیدن توضیح این سوال</button>
          </div>
        `;
        document.getElementById("nextQuizBtn").addEventListener("click", () => {
          qIdx += 1;
          renderQuiz();
        });
        document.getElementById("quizSpeakBtn").addEventListener("click", () =>
          speak("توضیح پاسخ آزمون", item.explain, clipId)
        );
      });
    });
  }
  renderQuiz();

  /* ------------------------------------------------------------------------
     Smart Persian Q&A & Confusing-Part Audio Assistant Drawer
     ------------------------------------------------------------------------ */
  const drawer = document.getElementById("assistantDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const openTriggers = [
    document.getElementById("openAssistantFab"),
    document.getElementById("headerAudioAssistBtn"),
    document.getElementById("headerSearchBtn")
  ].filter(Boolean);
  const closeDrawerBtn = document.getElementById("closeDrawerBtn");
  const qaInput = document.getElementById("qaInput");
  const qaSearchBtn = document.getElementById("qaSearchBtn");
  const qaResultsEl = document.getElementById("qaResults");
  const qaChipsEl = document.getElementById("qaChips");

  function openDrawer(focusInput = false) {
    drawer.classList.add("open");
    backdrop.classList.add("open");
    if (focusInput && qaInput) setTimeout(() => qaInput.focus(), 200);
  }
  function closeDrawer() {
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
  }
  openTriggers.forEach((el) => el.addEventListener("click", () => openDrawer(true)));
  if (closeDrawerBtn) closeDrawerBtn.addEventListener("click", closeDrawer);
  if (backdrop) backdrop.addEventListener("click", closeDrawer);

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openDrawer(true);
    } else if (e.key === "Escape") {
      closeDrawer();
    }
  });

  function answerQuestion(query, autoSpeak = false) {
    const q = (query || "").trim().toLowerCase();
    const indexed = D.qaKnowledge.map((item, origIdx) => ({ item, origIdx }));
    let matches = [];
    if (!q) {
      matches = indexed.slice(0, 4);
    } else {
      const tokens = q.split(/\s+/).filter((t) => t.length > 1);
      matches = indexed
        .map(({ item, origIdx }) => {
          let score = 0;
          for (const kw of item.keywords) {
            if (q.includes(kw)) score += 4;
            for (const t of tokens) {
              if (kw.includes(t) || t.includes(kw)) score += 2;
            }
          }
          if (item.title.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)) score += 3;
          for (const t of tokens) {
            if (item.title.toLowerCase().includes(t)) score += 1.5;
            if (item.answer.toLowerCase().includes(t)) score += 1;
          }
          return { item, origIdx, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
    }

    if (!matches.length) {
      qaResultsEl.innerHTML = `
        <div class="qa-answer-card">
          <h4>پاسخ مستقیم پیدا نشد — پیشنهادهای کاربردی:</h4>
          <p>کلمه ساده‌تری مثل «باتری»، «اتوهلد»، «روغن»، «باد لاستیک»، «یدک‌کشی»، «مانیتور»، «کروز» یا «ریموت» را تایپ کنید تا دقیق‌ترین پاسخ دفترچه را با صدای فارسی بشنوید.</p>
        </div>
      `;
      return;
    }

    qaResultsEl.innerHTML = matches
      .slice(0, 4)
      .map(
        ({ item }, i) => `
      <div class="qa-answer-card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <span class="page-ref-badge">${item.pageRef} دفترچه</span>
        </div>
        <h4>${item.title}</h4>
        <p>${item.answer}</p>
        <button type="button" class="btn-audio-inline" data-qa-speak="${i}">🔊 شنیدن این پاسخ به زبان فارسی</button>
      </div>`
      )
      .join("");

    qaResultsEl.querySelectorAll("[data-qa-speak]").forEach((btn) => {
      const m = matches[Number(btn.dataset.qaSpeak)];
      btn.addEventListener("click", () => speak(m.item.title, m.item.answer, `qa_${m.origIdx}`));
    });

    if (autoSpeak && matches[0]) {
      speak(matches[0].item.title, matches[0].item.answer, `qa_${matches[0].origIdx}`);
    }
  }

  const suggestedQs = [
    "باتری ریموت تموم شده",
    "اتوهلد چطور کار میکنه",
    "باتری به باتری هیبرید",
    "روغن موتور و سیالات",
    "فشار باد لاستیک",
    "قانون یدک کشی",
    "پارک طولانی مدت",
    "ریست مانیتور هنگ کرده"
  ];
  if (qaChipsEl) {
    suggestedQs.forEach((sq) => {
      const c = document.createElement("button");
      c.type = "button";
      c.className = "qa-chip";
      c.textContent = sq;
      c.addEventListener("click", () => {
        qaInput.value = sq;
        answerQuestion(sq, true);
      });
      qaChipsEl.appendChild(c);
    });
  }
  if (qaSearchBtn) qaSearchBtn.addEventListener("click", () => answerQuestion(qaInput.value, true));
  if (qaInput) {
    qaInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") answerQuestion(qaInput.value, true);
    });
    qaInput.addEventListener("input", () => answerQuestion(qaInput.value, false));
  }
  if (qaResultsEl) answerQuestion("", false);
});
