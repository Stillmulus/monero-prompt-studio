(function (window) {
  "use strict";

  var LS_BOTS = "monero-prompt-studio-tgbots-v1";
  var MAX_BOTS = 8;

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

  function fireClipboardBackup(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        navigator.clipboard.writeText(text).catch(function () {});
      } catch (e) {}
    }
  }

  /**
   * Open the Telegram bot room (or generic Telegram share URL) synchronously
   * in the click tick to avoid Android/Samsung popup blockers, with fire-and-forget
   * clipboard copy.
   */
  function openTelegramRoom(opts) {
    opts = opts || {};
    var bot = normalizeBot(opts.bot);
    var clean = bot ? bot.replace(/^@/, "") : "";
    var text = String(opts.text == null ? "" : opts.text);
    var hasImages = !!opts.hasImages;
    var onToast = opts.onToast;
    var fallbackEl = opts.fallbackEl;

    var url = clean
      ? "https://t.me/" + encodeURIComponent(clean)
      : "https://t.me/share/url?url=&text=" + encodeURIComponent(text);

    // Open Telegram synchronously BEFORE any async clipboard promise so Android
    // browsers (Chrome / Samsung Internet) do not popup-block window.open.
    var win = null;
    try {
      win = window.open(url, "_blank", "noopener");
    } catch (e) {
      win = null;
    }
    if (!win && window.location) {
      window.location.href = url;
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      fireClipboardBackup(text);
    } else {
      execCommandCopy(text, fallbackEl);
    }

    if (clean) {
      notify(
        onToast,
        hasImages
          ? "Membuka room " + bot + ". Prompt sudah otomatis tersalin — lampirkan gambar lalu Tempel & Kirim."
          : "Membuka room " + bot + ". Prompt sudah otomatis tersalin — tinggal Tempel & Kirim."
      );
    } else {
      notify(
        onToast,
        hasImages
          ? "Membuka Telegram. Prompt sudah otomatis tersalin — pilih bot tujuan, lampirkan gambar, lalu Kirim."
          : "Membuka Telegram. Pilih bot tujuanmu, lalu tekan Kirim."
      );
    }

    return Promise.resolve(true);
  }

  /**
   * Force Android/mobile native Share Sheet (App Chooser) FIRST in the click tick
   * so user-gesture activation is never consumed by clipboard APIs.
   */
  function shareToTelegram(opts) {
    opts = opts || {};
    var bot = normalizeBot(opts.bot);
    var text = String(opts.text == null ? "" : opts.text);
    var files = filterFiles(opts.files);
    var onToast = opts.onToast;
    var fallbackEl = opts.fallbackEl;

    var targetNote = bot
      ? "Di Telegram, pilih " + bot + " → tekan Kirim."
      : "Di Telegram, pilih bot tujuanmu → tekan Kirim.";
    var shareDoneToast =
      "Gambar dikirim ke Telegram! Prompt lengkap sudah otomatis tersalin — " +
      "kalau caption kosong, tinggal Tempel (Paste) di chat yang sama lalu Kirim. " +
      targetNote;

    if (files.length > 0 && canShareFiles(files)) {
      // Call navigator.share FIRST synchronously to preserve Android user gesture.
      var sharePromise = navigator.share({
        files: files,
        text: text,
        title: "Monero Prompt Generator"
      });
      fireClipboardBackup(text);

      return sharePromise.then(
        function () {
          notify(onToast, shareDoneToast);
        },
        function (err) {
          if (isAbortError(err)) return;
          // Fallback 1: OS rejects files + text together -> share files only
          return navigator
            .share({
              files: files,
              title: "Monero Prompt Generator"
            })
            .then(
              function () {
                notify(
                  onToast,
                  "Prompt lengkap sudah otomatis tersalin! Setelah " +
                    files.length +
                    " gambar masuk ke Telegram" +
                    (bot ? " (" + bot + ")" : "") +
                    ", tinggal Tempel (Paste) di chat yang sama lalu Kirim."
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
        }
      );
    }

    if (navigator.share) {
      // Even when files are empty OR browser reports canShare({files}) === false
      // (e.g. Samsung Internet), still force the native App Chooser FIRST.
      var textSharePromise = navigator.share({
        text: text,
        title: "Monero Prompt Generator"
      });
      fireClipboardBackup(text);

      return textSharePromise.then(
        function () {
          if (files.length > 0) {
            notify(
              onToast,
              "Browser ini hanya mendukung bagikan teks. Prompt sudah dikirim & tersalin — " +
                "silakan lampirkan foto secara manual di Telegram (atau buka lewat Google Chrome). " +
                targetNote
            );
          } else {
            notify(
              onToast,
              "Prompt siap dikirim ke Telegram (juga otomatis tersalin ke clipboard). " + targetNote
            );
          }
        },
        function (err) {
          if (isAbortError(err)) return;
          return openTelegramRoom({
            bot: bot,
            text: text,
            hasImages: files.length > 0,
            onToast: onToast,
            fallbackEl: fallbackEl
          });
        }
      );
    }

    // Desktop PC: navigator.share is completely unavailable
    return openTelegramRoom({
      bot: bot,
      text: text,
      hasImages: files.length > 0,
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
          title: "Monero Prompt Generator"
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
                  title: "Gambar referensi Monero Prompt Generator"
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
          title: "Monero Prompt Generator"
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
