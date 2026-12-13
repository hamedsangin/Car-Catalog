/* ==========================================================================
   100% Safari macOS / iOS / Chrome / Android Safe Real Persian MP3 Audio Engine
   - Uses a REAL visible DOM <audio id="nativeAudioPlayer" controls playsinline>
     embedded directly in #audioDock so:
     1) Programmatic .play() fires synchronously inside click gesture (Safari safe!)
     2) Even if Safari per-site autoplay blocks programmatic play, the native
        Safari play/volume bar is immediately visible & playable with 1 tap!
     3) Avoids InvalidStateError by never setting currentTime on unloaded audio!
   ========================================================================== */

class PersianAudioGuide {
  constructor() {
    this.rate = 1.0;
    this.isPlaying = false;
    this.isPaused = false;
    this.currentTitle = "";
    this.currentText = "";
    this.currentClipId = null;
    this.chunks = [];
    this.chunkIdx = 0;
    this.persianVoice = null;
    this.mode = "mp3"; // 'mp3' | 'native' | 'visual'
    this.runId = 0;
    this.fallbackTimer = null;
    this.cacheVer = "4";

    this.bindUI();
    this.initVoices();
    this.bindAudioEvents();
    this.bindSelectionPopover();
  }

  initVoices() {
    if (!("speechSynthesis" in window)) return;
    const load = () => {
      const voices = window.speechSynthesis.getVoices() || [];
      this.persianVoice =
        voices.find((v) => /^fa(-|_)?IR/i.test(v.lang)) ||
        voices.find((v) => /^fa\b/i.test(v.lang)) ||
        voices.find((v) => /persian|farsi|dilara|farid|dariush/i.test(v.name)) ||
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
    this.audioEl = document.getElementById("nativeAudioPlayer");
    if (!this.audioEl) {
      this.audioEl = document.createElement("audio");
      this.audioEl.controls = true;
      this.audioEl.setAttribute("playsinline", "true");
    }

    if (this.playPauseBtn) {
      this.playPauseBtn.addEventListener("click", () => this.togglePause());
    }
    if (this.speedBtn) {
      this.speedBtn.addEventListener("click", () => this.cycleSpeed());
    }
    if (this.replayBtn) {
      this.replayBtn.addEventListener("click", () => {
        if (this.currentText) {
          this.speak(this.currentTitle, this.currentText, this.currentClipId);
        }
      });
    }
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => this.stop(true));
    }
  }

  bindAudioEvents() {
    this.audioEl.addEventListener("timeupdate", () => {
      if (this.mode !== "mp3") return;
      const dur = this.audioEl.duration;
      if (dur && isFinite(dur) && dur > 0) {
        const ratio = Math.min(1, Math.max(0, this.audioEl.currentTime / dur));
        if (this.progressEl) this.progressEl.style.width = `${Math.round(ratio * 100)}%`;
        const nextIdx = Math.min(this.chunks.length - 1, Math.floor(ratio * this.chunks.length));
        if (nextIdx !== this.chunkIdx) {
          this.chunkIdx = nextIdx;
          this.renderScript();
        }
      }
    });

    this.audioEl.addEventListener("playing", () => {
      if (this.mode !== "mp3") return;
      this.isPlaying = true;
      this.isPaused = false;
      this.setStatus("در حال پخش صدای فارسی (استودیویی)");
      this.updatePlayUI();
    });

    this.audioEl.addEventListener("pause", () => {
      if (this.mode !== "mp3" || !this.isPlaying) return;
      if (!this.audioEl.ended) {
        this.isPaused = true;
        this.updatePlayUI();
      }
    });

    this.audioEl.addEventListener("ended", () => {
      if (this.mode !== "mp3") return;
      this.finishPlayback();
    });

    this.audioEl.addEventListener("error", () => {
      if (this.mode !== "mp3" || !this.isPlaying) return;
      const myRun = this.runId;
      this.fallbackFromMp3(myRun);
    });
  }

  bindSelectionPopover() {
    const pop = document.getElementById("selectionPopover");
    if (!pop) return;
    let selectedText = "";
    let contextClip = null;

    const findBestClip = (text, anchorNode) => {
      const D = window.MG_DATA;
      if (D && D.qaKnowledge) {
        const q = text.toLowerCase();
        let best = null;
        let bestScore = 0;
        D.qaKnowledge.forEach((item, idx) => {
          let score = 0;
          for (const kw of item.keywords) {
            if (q.includes(kw)) score += 3;
          }
          if (score > bestScore) {
            bestScore = score;
            best = { clipId: `qa_${idx}`, title: item.title, text: item.answer };
          }
        });
        if (best && bestScore >= 3) return best;
      }
      let el = anchorNode && anchorNode.nodeType === 3 ? anchorNode.parentElement : anchorNode;
      while (el && el !== document.body) {
        if (el.dataset && el.dataset.defaultClip) {
          return { clipId: el.dataset.defaultClip, title: "توضیح صوتی بخش انتخاب‌شده", text: selectedText };
        }
        el = el.parentElement;
      }
      return { clipId: "intro", title: "توضیح صوتی بخش انتخاب‌شده", text: selectedText };
    };

    const updateSelection = () => {
      const sel = window.getSelection();
      const text = sel ? sel.toString().trim() : "";
      if (text.length >= 6 && text.length <= 700) {
        selectedText = text;
        contextClip = findBestClip(text, sel.anchorNode);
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
      if (!selectedText) return;
      if (this.persianVoice) {
        this.speak("توضیح صوتی بخش انتخاب‌شده", selectedText, null);
      } else if (contextClip) {
        this.speak(contextClip.title, contextClip.text, contextClip.clipId);
      }
    });
  }

  splitText(text, maxLen = 150) {
    const clean = text.replace(/\s+/g, " ").trim();
    const rawParts = clean.split(/(?<=[.!؟؛:\n])|(?<=،\s)/).map((s) => s.trim()).filter(Boolean);
    const out = [];
    let buf = "";
    for (const part of rawParts) {
      if ((buf + " " + part).trim().length <= maxLen) {
        buf = (buf + " " + part).trim();
      } else {
        if (buf) out.push(buf);
        buf = part;
      }
    }
    if (buf) out.push(buf);
    return out.length ? out : [clean];
  }

  speak(title, text, clipId = null) {
    this.stop(false);
    this.runId += 1;
    const myRun = this.runId;

    this.currentTitle = title || "توضیح صوتی فارسی";
    this.currentText = text;
    this.currentClipId = clipId;
    this.chunks = this.splitText(text);
    this.chunkIdx = 0;
    this.isPlaying = true;
    this.isPaused = false;

    if (this.titleEl) this.titleEl.textContent = this.currentTitle;
    if (this.progressEl) this.progressEl.style.width = "0%";
    if (this.dock) this.dock.classList.add("visible");
    this.renderScript();
    this.updatePlayUI();

    if (clipId) {
      this.mode = "mp3";
      this.audioEl.style.display = "block";
      this.setStatus("در حال بارگذاری صدای فارسی...");
      const mp3Url = `audio/${clipId}.mp3?v=${this.cacheVer}`;
      this.audioEl.src = mp3Url;
      this.audioEl.load();
      this.audioEl.playbackRate = this.rate;

      const playPromise = this.audioEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err) => {
          if (myRun !== this.runId) return;
          // If Safari blocked autoplay policy, keep the visible native <audio controls> ready!
          if (err && (err.name === "NotAllowedError" || err.name === "AbortError")) {
            this.isPaused = true;
            this.setStatus("برای پخش در سافاری، دکمه ▶ زیر را لمس کنید");
            this.updatePlayUI();
          } else {
            this.fallbackFromMp3(myRun);
          }
        });
      }
      return;
    }

    this.audioEl.style.display = "none";
    this.fallbackFromMp3(myRun);
  }

  fallbackFromMp3(myRun) {
    if (myRun !== this.runId || !this.isPlaying) return;
    this.audioEl.style.display = "none";
    if (!this.persianVoice && "speechSynthesis" in window) {
      const voices = window.speechSynthesis.getVoices() || [];
      this.persianVoice =
        voices.find((v) => /^fa(-|_)?IR/i.test(v.lang)) ||
        voices.find((v) => /^fa\b/i.test(v.lang)) ||
        voices.find((v) => /persian|farsi|dilara|farid|dariush/i.test(v.name)) ||
        null;
    }
    if (this.persianVoice) {
      this.mode = "native";
      this.setStatus("صدای فارسی مرورگر");
      this.playNextNative(myRun);
    } else {
      this.mode = "visual";
      this.setStatus("نمایش همگام‌سازی‌شده توضیح فارسی");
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
    u.onend = () => {
      if (myRun !== this.runId) return;
      this.chunkIdx += 1;
      this.playNextNative(myRun);
    };
    u.onerror = () => {
      if (myRun !== this.runId) return;
      this.mode = "visual";
      this.setStatus("نمایش همگام‌سازی‌شده توضیح فارسی");
      this.playNextVisual(myRun);
    };
    window.speechSynthesis.speak(u);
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
      this.speak(this.currentTitle, this.currentText, this.currentClipId);
      return;
    }
    if (this.mode === "mp3") {
      if (this.audioEl.paused) {
        this.isPaused = false;
        this.audioEl.play().catch(() => {});
      } else {
        this.isPaused = true;
        this.audioEl.pause();
      }
    } else if (this.mode === "native" && "speechSynthesis" in window) {
      this.isPaused = !this.isPaused;
      if (this.isPaused) window.speechSynthesis.pause();
      else window.speechSynthesis.resume();
    } else if (this.mode === "visual") {
      this.isPaused = !this.isPaused;
      if (this.isPaused) clearTimeout(this.fallbackTimer);
      else this.playNextVisual(this.runId);
    }
    this.updatePlayUI();
  }

  cycleSpeed() {
    const speeds = [0.85, 1.0, 1.2];
    const idx = speeds.indexOf(this.rate);
    this.rate = speeds[(idx + 1) % speeds.length];
    if (this.speedBtn) {
      this.speedBtn.textContent = this.rate === 0.85 ? "۰.۸×" : this.rate === 1.0 ? "۱×" : "۱.۲×";
    }
    if (this.mode === "mp3") {
      this.audioEl.playbackRate = this.rate;
    } else if (this.isPlaying && this.mode === "native") {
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
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    try {
      this.audioEl.pause();
      if (this.audioEl.readyState > 0) {
        this.audioEl.currentTime = 0;
      }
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
          return `<span style="color:#ffffff;font-weight:700;background:rgba(45,212,191,0.2);padding:1px 5px;border-radius:4px;">${c}</span>`;
        }
        return `<span style="opacity:${i < this.chunkIdx ? "0.55" : "0.84"};">${c}</span>`;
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
      else this.playPauseBtn.textContent = this.isPaused ? "پخش ▶" : "توقف موقت";
    }
  }
}

window.audioGuide = null;
document.addEventListener("DOMContentLoaded", () => {
  window.audioGuide = new PersianAudioGuide();
});
