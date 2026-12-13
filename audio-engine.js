/* ==========================================================================
   Smart 3-Tier Persian Audio Guide Engine
   1. Native Web Speech API (prefers fa-IR / Persian voices, sentence-chunked)
   2. Online chunked Persian TTS audio fallback when OS lacks fa-IR voice
   3. Synchronized visual plain-Persian script reader if completely offline
   ========================================================================== */

class PersianAudioGuide {
  constructor() {
    this.rate = 1.0;
    this.isPlaying = false;
    this.isPaused = false;
    this.currentTitle = "";
    this.currentText = "";
    this.chunks = [];
    this.chunkIdx = 0;
    this.voices = [];
    this.persianVoice = null;
    this.audioEl = new Audio();
    this.audioEl.referrerPolicy = "no-referrer";
    this.fallbackTimer = null;
    this.mode = "native"; // 'native' | 'stream' | 'visual'
    this.runId = 0;

    this.initVoices();
    this.bindUI();
    this.bindSelectionPopover();
  }

  initVoices() {
    if (!("speechSynthesis" in window)) return;
    const load = () => {
      this.voices = window.speechSynthesis.getVoices() || [];
      this.persianVoice =
        this.voices.find((v) => /^fa(-|_)?IR/i.test(v.lang)) ||
        this.voices.find((v) => /^fa\b/i.test(v.lang)) ||
        this.voices.find((v) => /persian|farsi|dilara|farid|dariush/i.test(v.name)) ||
        null;
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }

  bindUI() {
    this.dock = document.getElementById("audioDock");
    this.titleEl = document.getElementById("audioDockTitle");
    this.scriptEl = document.getElementById("audioDockScript");
    this.barsEl = document.getElementById("audioBars");
    this.progressEl = document.getElementById("audioProgressFill");
    this.playPauseBtn = document.getElementById("audioPlayPauseBtn");
    this.speedBtn = document.getElementById("audioSpeedBtn");
    this.replayBtn = document.getElementById("audioReplayBtn");
    this.closeBtn = document.getElementById("audioCloseBtn");
    this.statusEl = document.getElementById("audioEngineStatus");

    if (this.playPauseBtn) {
      this.playPauseBtn.addEventListener("click", () => this.togglePause());
    }
    if (this.speedBtn) {
      this.speedBtn.addEventListener("click", () => this.cycleSpeed());
    }
    if (this.replayBtn) {
      this.replayBtn.addEventListener("click", () => {
        if (this.currentText) this.speak(this.currentTitle, this.currentText);
      });
    }
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => this.stop(true));
    }
  }

  bindSelectionPopover() {
    const pop = document.getElementById("selectionPopover");
    if (!pop) return;
    let selectedText = "";

    const updateSelection = () => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : "";
      if (text.length >= 6 && text.length <= 700) {
        selectedText = text;
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width > 0 || rect.height > 0) {
          const top = Math.max(14, rect.top - 46);
          const left = Math.min(
            window.innerWidth - 220,
            Math.max(12, rect.left + rect.width / 2 - 100)
          );
          pop.style.top = `${top}px`;
          pop.style.left = `${left}px`;
          pop.classList.add("show");
          return;
        }
      }
      pop.classList.remove("show");
    };

    document.addEventListener("mouseup", () => setTimeout(updateSelection, 30));
    document.addEventListener("touchend", () => setTimeout(updateSelection, 60));
    document.addEventListener("mousedown", (e) => {
      if (e.target !== pop && !pop.contains(e.target)) {
        pop.classList.remove("show");
      }
    });

    pop.addEventListener("click", () => {
      pop.classList.remove("show");
      if (selectedText) {
        this.speak("توضیح صوتی بخش انتخاب‌شده", selectedText);
      }
    });
  }

  splitText(text, maxLen = 155) {
    const clean = text.replace(/\s+/g, " ").trim();
    const rawParts = clean.split(/(?<=[.!؟؛:\n])|(?<=،\s)/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    let buf = "";
    for (const part of rawParts) {
      if ((buf + " " + part).trim().length <= maxLen) {
        buf = (buf + " " + part).trim();
      } else {
        if (buf) out.push(buf);
        if (part.length <= maxLen) {
          buf = part;
        } else {
          // Hard split long clause by words
          const words = part.split(" ");
          let wbuf = "";
          for (const w of words) {
            if ((wbuf + " " + w).trim().length <= maxLen) {
              wbuf = (wbuf + " " + w).trim();
            } else {
              if (wbuf) out.push(wbuf);
              wbuf = w;
            }
          }
          buf = wbuf;
        }
      }
    }
    if (buf) out.push(buf);
    return out.length ? out : [clean];
  }

  speak(title, text) {
    this.stop(false);
    this.runId += 1;
    const myRun = this.runId;
    this.currentTitle = title || "توضیح صوتی فارسی";
    this.currentText = text;
    this.chunks = this.splitText(text);
    this.chunkIdx = 0;
    this.isPlaying = true;
    this.isPaused = false;

    if (this.titleEl) this.titleEl.textContent = this.currentTitle;
    if (this.dock) this.dock.classList.add("visible");
    this.renderScript();
    this.updatePlayUI();

    // Refresh voice list lazily
    if (!this.persianVoice && "speechSynthesis" in window) {
      const list = window.speechSynthesis.getVoices() || [];
      this.persianVoice =
        list.find((v) => /^fa(-|_)?IR/i.test(v.lang)) ||
        list.find((v) => /^fa\b/i.test(v.lang)) ||
        list.find((v) => /persian|farsi|dilara|farid|dariush/i.test(v.name)) ||
        null;
    }

    if (this.persianVoice) {
      this.mode = "native";
      this.setStatus("صدای فارسی مرورگر");
      this.playNextNative(myRun);
    } else if (navigator.onLine && !navigator.webdriver) {
      this.mode = "stream";
      this.setStatus("صدای فارسی هوشمند آنلاین");
      this.playNextStream(myRun);
    } else {
      this.mode = "visual";
      this.setStatus("راهنمای همگام فارسی");
      this.playNextVisual(myRun);
    }
  }

  playNextNative(myRun) {
    if (myRun !== this.runId || !this.isPlaying) return;
    if (this.chunkIdx >= this.chunks.length) {
      this.finishPlayback();
      return;
    }
    this.renderScript();
    this.updateProgress();

    const u = new SpeechSynthesisUtterance(this.chunks[this.chunkIdx]);
    u.lang = "fa-IR";
    if (this.persianVoice) u.voice = this.persianVoice;
    u.rate = this.rate;
    u.pitch = 1.0;

    u.onend = () => {
      if (myRun !== this.runId) return;
      this.chunkIdx += 1;
      this.playNextNative(myRun);
    };
    u.onerror = () => {
      if (myRun !== this.runId) return;
      // Fallback seamlessly
      if (navigator.onLine) {
        this.mode = "stream";
        this.setStatus("صدای فارسی هوشمند آنلاین");
        this.playNextStream(myRun);
      } else {
        this.mode = "visual";
        this.setStatus("نمایش همگام‌سازی‌شده");
        this.playNextVisual(myRun);
      }
    };
    window.speechSynthesis.speak(u);
  }

  playNextStream(myRun) {
    if (myRun !== this.runId || !this.isPlaying) return;
    if (this.chunkIdx >= this.chunks.length) {
      this.finishPlayback();
      return;
    }
    this.renderScript();
    this.updateProgress();

    const chunk = this.chunks[this.chunkIdx];
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=fa&q=${encodeURIComponent(chunk)}`;
    this.audioEl.src = url;
    this.audioEl.playbackRate = this.rate;

    this.audioEl.onended = () => {
      if (myRun !== this.runId) return;
      this.chunkIdx += 1;
      this.playNextStream(myRun);
    };
    this.audioEl.onerror = () => {
      if (myRun !== this.runId) return;
      this.mode = "visual";
      this.setStatus("راهنمای همگام فارسی (برای صدا، بسته فارسی سیستم را فعال کنید)");
      this.playNextVisual(myRun);
    };
    const p = this.audioEl.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        if (myRun !== this.runId) return;
        this.mode = "visual";
        this.setStatus("راهنمای همگام فارسی");
        this.playNextVisual(myRun);
      });
    }
  }

  playNextVisual(myRun) {
    if (myRun !== this.runId || !this.isPlaying || this.isPaused) return;
    if (this.chunkIdx >= this.chunks.length) {
      this.finishPlayback();
      return;
    }
    this.renderScript();
    this.updateProgress();
    const ms = Math.max(2200, Math.round((this.chunks[this.chunkIdx].length * 68) / this.rate));
    this.fallbackTimer = setTimeout(() => {
      if (myRun !== this.runId) return;
      this.chunkIdx += 1;
      this.playNextVisual(myRun);
    }, ms);
  }

  togglePause() {
    if (!this.currentText) return;
    if (!this.isPlaying) {
      this.speak(this.currentTitle, this.currentText);
      return;
    }
    this.isPaused = !this.isPaused;
    if (this.mode === "native" && "speechSynthesis" in window) {
      if (this.isPaused) window.speechSynthesis.pause();
      else window.speechSynthesis.resume();
    } else if (this.mode === "stream") {
      if (this.isPaused) this.audioEl.pause();
      else this.audioEl.play().catch(() => {});
    } else if (this.mode === "visual") {
      if (this.isPaused) {
        clearTimeout(this.fallbackTimer);
      } else {
        this.playNextVisual(this.runId);
      }
    }
    this.updatePlayUI();
  }

  cycleSpeed() {
    const speeds = [0.85, 1.0, 1.2];
    const idx = speeds.indexOf(this.rate);
    this.rate = speeds[(idx + 1) % speeds.length];
    if (this.speedBtn) {
      const label = this.rate === 0.85 ? "۰.۸×" : this.rate === 1.0 ? "۱×" : "۱.۲×";
      this.speedBtn.textContent = label;
    }
    if (this.mode === "stream") {
      this.audioEl.playbackRate = this.rate;
    } else if (this.isPlaying && this.mode === "native") {
      // Restart from current chunk at new rate
      const keepIdx = this.chunkIdx;
      window.speechSynthesis.cancel();
      this.chunkIdx = keepIdx;
      this.playNextNative(this.runId);
    }
  }

  stop(hideDock = true) {
    this.runId += 1;
    this.isPlaying = false;
    this.isPaused = false;
    clearTimeout(this.fallbackTimer);
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    try {
      this.audioEl.pause();
      this.audioEl.removeAttribute("src");
    } catch (_) {}
    this.updatePlayUI();
    if (hideDock && this.dock) {
      this.dock.classList.remove("visible");
    }
  }

  finishPlayback() {
    this.isPlaying = false;
    this.isPaused = false;
    if (this.progressEl) this.progressEl.style.width = "100%";
    this.updatePlayUI();
  }

  renderScript() {
    if (!this.scriptEl) return;
    this.scriptEl.innerHTML = this.chunks
      .map((c, i) => {
        if (i === this.chunkIdx && this.isPlaying) {
          return `<span style="color:#ffffff;font-weight:700;background:rgba(45,212,191,0.18);padding:1px 5px;border-radius:4px;">${c}</span>`;
        }
        return `<span style="opacity:${i < this.chunkIdx ? "0.55" : "0.82"};">${c}</span>`;
      })
      .join(" ");
  }

  updateProgress() {
    if (!this.progressEl || !this.chunks.length) return;
    const pct = Math.min(100, Math.round(((this.chunkIdx + 0.5) / this.chunks.length) * 100));
    this.progressEl.style.width = `${pct}%`;
  }

  setStatus(text) {
    if (this.statusEl) this.statusEl.textContent = text;
  }

  updatePlayUI() {
    if (this.barsEl) {
      this.barsEl.classList.toggle("playing", this.isPlaying && !this.isPaused);
    }
    if (this.playPauseBtn) {
      if (!this.isPlaying) this.playPauseBtn.textContent = "پخش مجدد";
      else this.playPauseBtn.textContent = this.isPaused ? "ادامه" : "توقف موقت";
    }
  }
}

window.audioGuide = null;
document.addEventListener("DOMContentLoaded", () => {
  window.audioGuide = new PersianAudioGuide();
});
