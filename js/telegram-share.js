(function (window) {
  "use strict";

  var LS_BOTS = "monero-prompt-studio-tgbots-v1";
  var MAX_BOTS = 8;
  var TG_CAPTION_LIMIT = 1024;

  function notify(onToast, msg) {
    if (typeof onToast === "function" && msg) {
      onToast(msg);
    }
  }

  /**
   * Normalize user input into "@username" or "".
   * Accepts "@muse_bot", "muse_bot", "https://t.me/muse_bot", "t.me/muse_bot?start=x", etc.
   */
  function normalizeBot(raw) {
    var s = String(raw == null ? "" : raw).trim();
    if (!s) return "";
    s = s.replace(/^(https?:\/\/)?(t\.me|telegram\.me)\//i, "");
    s = s.replace(/^@/, "").split(/[/?#\s]/)[0];
    s = s.replace(/[^a-zA-Z0-9_]/g, "");
    return s ? "@" + s : "";
  }

  /**
   * Load remembered Telegram bot usernames from localStorage.
   * Always returns an array (empty on first visit or storage failure).
   */
  function loadBots() {
    var result = [];
    var seen = {};
    try {
      var raw = window.localStorage.getItem(LS_BOTS);
      if (!raw) return result;
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return result;
      for (var i = 0; i < parsed.length; i++) {
        var bot = normalizeBot(parsed[i]);
        if (!bot) continue;
        var key = bot.toLowerCase();
        if (seen[key]) continue;
        seen[key] = true;
        result.push(bot);
        if (result.length >= MAX_BOTS) break;
      }
    } catch (e) {
      return [];
    }
    return result;
  }

  function persistBots(bots) {
    try {
      window.localStorage.setItem(LS_BOTS, JSON.stringify(bots));
    } catch (e) {
      // Ignore storage quota or private-mode errors
    }
  }

  /**
   * Normalize and save a bot username to the top of history (dedup case-insensitive, max 8).
   * Returns { bot, bots }.
   */
  function saveBot(raw) {
    var bot = normalizeBot(raw);
    var bots = loadBots();
    if (!bot) {
      return { bot: "", bots: bots };
    }
    var lower = bot.toLowerCase();
    bots = bots.filter(function (b) {
      return b.toLowerCase() !== lower;
    });
    bots.unshift(bot);
    if (bots.length > MAX_BOTS) {
      bots = bots.slice(0, MAX_BOTS);
    }
    persistBots(bots);
    return { bot: bot, bots: bots };
  }

  /**
   * Remove a bot username from localStorage history.
   * Returns updated bots array.
   */
  function removeBot(bot) {
    var target = normalizeBot(bot).toLowerCase();
    var bots = loadBots().filter(function (b) {
      return b.toLowerCase() !== target;
    });
    persistBots(bots);
    return bots;
  }

  function execCommandCopy(text, fallbackEl) {
    try {
      if (fallbackEl && typeof fallbackEl.select === "function") {
        fallbackEl.focus();
        fallbackEl.select();
        var okEl = document.execCommand("copy");
        if (typeof fallbackEl.setSelectionRange === "function") {
          fallbackEl.setSelectionRange(0, 0);
        }
        if (typeof fallbackEl.blur === "function") {
          fallbackEl.blur();
        }
        if (okEl) return true;
      }
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  /**
   * Copy text to clipboard. Resolves to boolean indicating success.
   */
  function copyText(text, fallbackEl) {
    var value = String(text == null ? "" : text);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      return navigator.clipboard.writeText(value).then(
        function () {
          return true;
        },
        function () {
          return execCommandCopy(value, fallbackEl);
        }
      );
    }
    return Promise.resolve(execCommandCopy(value, fallbackEl));
  }

  function filterFiles(files) {
    if (!Array.isArray(files)) return [];
    return files.filter(function (f) {
      return !!f;
    });
  }

  function canShareFiles(files) {
    if (!files.length) return false;
    if (!navigator.share || typeof navigator.canShare !== "function") return false;
    try {
      return navigator.canShare({ files: files });
    } catch (e) {
      return false;
    }
  }

  function isAbortError(err) {
    return !!(err && err.name === "AbortError");
  }

  /**
   * Copy prompt to clipboard and open the Telegram bot room (or generic Telegram share URL).
   */
  function openTelegramRoom(opts) {
    opts = opts || {};
    var bot = normalizeBot(opts.bot);
    var clean = bot ? bot.replace(/^@/, "") : "";
    var text = String(opts.text == null ? "" : opts.text);
    var hasImages = !!opts.hasImages;
    var onToast = opts.onToast;
    var fallbackEl = opts.fallbackEl;

    return copyText(text, fallbackEl).then(function (copied) {
      var url;
      if (clean) {
        url = "https://t.me/" + encodeURIComponent(clean);
        if (hasImages) {
          notify(
            onToast,
            copied
              ? "Prompt sudah tersalin! Di room " + bot + ", lampirkan gambar lalu Tempel & Kirim."
              : "Membuka room " + bot + ". Salin prompt secara manual, lampirkan gambar, lalu Kirim."
          );
        } else {
          notify(
            onToast,
            copied
              ? "Membuka room " + bot + ". Prompt sudah tersalin — tinggal Tempel & Kirim."
              : "Membuka room " + bot + ". Tempel promptnya di chat lalu Kirim."
          );
        }
      } else {
        url = "https://t.me/share/url?url=&text=" + encodeURIComponent(text);
        notify(
          onToast,
          hasImages
            ? "Browser ini belum mendukung kirim file langsung. Prompt sudah tersalin — pilih bot Telegram, lampirkan gambar, lalu Kirim."
            : "Membuka Telegram. Pilih bot tujuanmu, lalu tekan Kirim."
        );
      }
      window.open(url, "_blank", "noopener");
      return copied;
    });
  }

  /**
   * Share all attached reference images + prompt text to Telegram via Web Share API,
   * with graceful fallbacks when OS rejects files+text or browser lacks file sharing.
   */
  function shareToTelegram(opts) {
    opts = opts || {};
    var bot = normalizeBot(opts.bot);
    var text = String(opts.text == null ? "" : opts.text);
    var files = filterFiles(opts.files);
    var onToast = opts.onToast;
    var fallbackEl = opts.fallbackEl;

    if (!files.length) {
      return openTelegramRoom({
        bot: bot,
        text: text,
        hasImages: false,
        onToast: onToast,
        fallbackEl: fallbackEl
      });
    }

    var targetNote = bot
      ? "Pilih Telegram → " + bot + " → tekan Kirim."
      : "Pilih Telegram → pilih bot tujuanmu → tekan Kirim.";
    var isTooLong = text.length > TG_CAPTION_LIMIT;
    var backupNote = isTooLong
      ? " Prompt melewati batas caption Telegram (" +
        TG_CAPTION_LIMIT +
        " kar), jadi sudah disalin otomatis ke clipboard — tinggal Tempel di chat."
      : " Prompt ikut dikirim & sudah disalin ke clipboard sebagai cadangan kalau caption kosong.";

    if (canShareFiles(files)) {
      // Fire-and-forget clipboard backup synchronously BEFORE navigator.share
      // so mobile browsers (e.g. Android Samsung/Chrome) preserve the user gesture.
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
          navigator.clipboard.writeText(text).catch(function () {});
        } catch (e) {}
      }

      return navigator
        .share({
          files: files,
          text: text,
          title: "Prompt Monero Studio"
        })
        .then(
          function () {
            notify(onToast, "Siap! " + targetNote + backupNote);
          },
          function (err) {
            if (isAbortError(err)) return;
            // Fallback 1: OS rejects files + text together -> copy prompt first, then share files only
            return copyText(text, fallbackEl).then(function () {
              return navigator
                .share({
                  files: files,
                  title: "Gambar referensi Monero Studio"
                })
                .then(
                  function () {
                    notify(
                      onToast,
                      (isTooLong
                        ? "Prompt melewati batas caption Telegram (" + TG_CAPTION_LIMIT + " kar) & sudah tersalin otomatis. "
                        : "Prompt tersalin otomatis. ") +
                        "Setelah " +
                        files.length +
                        " gambar masuk ke Telegram" +
                        (bot ? " (" + bot + ")" : "") +
                        ", tempel promptnya lalu Kirim."
                    );
                  },
                  function (err2) {
                    if (isAbortError(err2)) return;
                    // Fallback 2: open Telegram room directly with prompt copied
                    return openTelegramRoom({
                      bot: bot,
                      text: text,
                      hasImages: true,
                      onToast: onToast,
                      fallbackEl: fallbackEl
                    });
                  }
                );
            });
          }
        );
    }

    // Fallback 2: Desktop / browser does not support Web Share with files
    return openTelegramRoom({
      bot: bot,
      text: text,
      hasImages: true,
      onToast: onToast,
      fallbackEl: fallbackEl
    });
  }

  /**
   * Generic Web Share helper for WhatsApp or other installed apps.
   */
  function shareToOther(opts) {
    opts = opts || {};
    var text = String(opts.text == null ? "" : opts.text);
    var files = filterFiles(opts.files);
    var onToast = opts.onToast;
    var fallbackEl = opts.fallbackEl;

    if (canShareFiles(files)) {
      return navigator
        .share({
          files: files,
          text: text,
          title: "Monero Prompt Studio"
        })
        .then(
          function () {
            notify(onToast, "Terkirim ke aplikasi pilihanmu.");
          },
          function (err) {
            if (isAbortError(err)) return;
            return copyText(text, fallbackEl).then(function () {
              return navigator
                .share({
                  files: files,
                  title: "Gambar referensi Monero Studio"
                })
                .then(
                  function () {
                    notify(
                      onToast,
                      "Prompt tersalin otomatis. Tempel prompt di chat yang sama lalu Kirim."
                    );
                  },
                  function (err2) {
                    if (isAbortError(err2)) return;
                    notify(onToast, "Prompt tersalin ke clipboard.");
                  }
                );
            });
          }
        );
    }

    if (navigator.share) {
      return navigator
        .share({
          text: text,
          title: "Monero Prompt Studio"
        })
        .catch(function (err) {
          if (isAbortError(err)) return;
          return copyText(text, fallbackEl).then(function () {
            notify(onToast, "Prompt tersalin ke clipboard.");
          });
        });
    }

    return copyText(text, fallbackEl).then(function () {
      notify(onToast, "Prompt tersalin ke clipboard.");
    });
  }

  window.MoneroTelegram = {
    normalizeBot: normalizeBot,
    loadBots: loadBots,
    saveBot: saveBot,
    removeBot: removeBot,
    copyText: copyText,
    openTelegramRoom: openTelegramRoom,
    shareToTelegram: shareToTelegram,
    shareToOther: shareToOther
  };
})(window);
