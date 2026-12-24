(function (window) {
  "use strict";

  var DEFAULT_MAX_DIM = 1600;
  var DEFAULT_MAX_BYTES = 1200 * 1024; // 1.2 MB
  var DEFAULT_QUALITY = 0.86;
  var DEFAULT_FALLBACK_QUALITY = 0.78;
  var RETRY_THRESHOLD_BYTES = 1.5 * 1024 * 1024; // 1.5 MB

  /**
   * Format byte count into human-readable string (e.g. "680 KB", "1.4 MB").
   */
  function formatBytes(bytes) {
    var n = Number(bytes) || 0;
    if (n <= 0) return "0 KB";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }

  function unchanged(file) {
    var size = file && typeof file.size === "number" ? file.size : 0;
    return {
      file: file,
      compressed: false,
      originalSize: size,
      finalSize: size
    };
  }

  function cleanBaseName(name) {
    var base = String(name || "gambar").replace(/\.[^.]+$/, "").trim();
    return base || "gambar";
  }

  function loadImageElement(file) {
    return new Promise(function (resolve, reject) {
      var url = "";
      try {
        url = URL.createObjectURL(file);
      } catch (e) {
        reject(e);
        return;
      }
      var img = new Image();
      img.onload = function () {
        resolve({
          source: img,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          cleanup: function () {
            try {
              URL.revokeObjectURL(url);
            } catch (e) {}
          }
        });
      };
      img.onerror = function (err) {
        try {
          URL.revokeObjectURL(url);
        } catch (e) {}
        reject(err || new Error("Image decode failed"));
      };
      img.src = url;
    });
  }

  function decodeImage(file) {
    if (typeof window.createImageBitmap === "function") {
      return window.createImageBitmap(file).then(
        function (bitmap) {
          return {
            source: bitmap,
            width: bitmap.width,
            height: bitmap.height,
            cleanup: function () {
              if (bitmap && typeof bitmap.close === "function") {
                try {
                  bitmap.close();
                } catch (e) {}
              }
            }
          };
        },
        function () {
          return loadImageElement(file);
        }
      );
    }
    return loadImageElement(file);
  }

  function canvasToJpegBlob(canvas, quality) {
    return new Promise(function (resolve, reject) {
      try {
        canvas.toBlob(
          function (blob) {
            if (blob) resolve(blob);
            else reject(new Error("Canvas toBlob returned null"));
          },
          "image/jpeg",
          quality
        );
      } catch (e) {
        reject(e);
      }
    });
  }

  /**
   * Compress & resize large phone photos client-side while keeping product labels
   * and faces sharp for Telegram -> Muse.
   * Always resolves (never throws) with { file, compressed, originalSize, finalSize }.
   */
  function compressImage(file, opts) {
    if (!file || !file.type || file.type.indexOf("image/") !== 0) {
      return Promise.resolve(unchanged(file));
    }

    opts = opts || {};
    var maxDim = typeof opts.maxDim === "number" && opts.maxDim > 0 ? opts.maxDim : DEFAULT_MAX_DIM;
    var maxBytes = typeof opts.maxBytes === "number" && opts.maxBytes > 0 ? opts.maxBytes : DEFAULT_MAX_BYTES;
    var quality = typeof opts.quality === "number" ? opts.quality : DEFAULT_QUALITY;
    var fallbackQuality = typeof opts.fallbackQuality === "number" ? opts.fallbackQuality : DEFAULT_FALLBACK_QUALITY;

    if (typeof document === "undefined" || typeof document.createElement !== "function") {
      return Promise.resolve(unchanged(file));
    }

    return decodeImage(file)
      .then(function (decoded) {
        var origW = decoded.width;
        var origH = decoded.height;
        var origSize = typeof file.size === "number" ? file.size : 0;

        if (!origW || !origH) {
          decoded.cleanup();
          return unchanged(file);
        }

        var longest = Math.max(origW, origH);
        if (origSize <= maxBytes && longest <= maxDim) {
          decoded.cleanup();
          return unchanged(file);
        }

        var scale = longest > maxDim ? maxDim / longest : 1;
        var targetW = Math.max(1, Math.round(origW * scale));
        var targetH = Math.max(1, Math.round(origH * scale));
        var shrunk = targetW < origW || targetH < origH;

        var canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        var ctx = canvas.getContext("2d");
        if (!ctx) {
          decoded.cleanup();
          return unchanged(file);
        }

        // Fill white background so transparent PNGs never turn black in JPEG
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(decoded.source, 0, 0, targetW, targetH);
        decoded.cleanup();

        return canvasToJpegBlob(canvas, quality)
          .then(function (blob) {
            if (blob.size > RETRY_THRESHOLD_BYTES && fallbackQuality < quality) {
              return canvasToJpegBlob(canvas, fallbackQuality).then(
                function (smallerBlob) {
                  return smallerBlob.size < blob.size ? smallerBlob : blob;
                },
                function () {
                  return blob;
                }
              );
            }
            return blob;
          })
          .then(function (finalBlob) {
            var outName = cleanBaseName(file.name) + ".jpg";
            var outFile;
            if (typeof File === "function") {
              outFile = new File([finalBlob], outName, {
                type: "image/jpeg",
                lastModified: Date.now()
              });
            } else {
              outFile = finalBlob;
            }

            if (outFile.size < origSize || shrunk) {
              return {
                file: outFile,
                compressed: true,
                originalSize: origSize,
                finalSize: outFile.size
              };
            }
            return unchanged(file);
          });
      })
      .catch(function () {
        return unchanged(file);
      });
  }

  window.MoneroImageCompress = {
    formatBytes: formatBytes,
    compressImage: compressImage
  };
})(window);
