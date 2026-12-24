(function (global) {
  "use strict";

  var TG_CAPTION_LIMIT = 1024;
  var COMPACT_TARGET_LIMIT = 980;
  var MAX_PROMPT_CHARS = 3000;

  var PRODUCT_SIZES = [
    {
      id: "auto",
      label: "Otomatis (sesuai kemasan)",
      prompt: "Pertahankan proporsi ukuran fisik produk yang wajar sesuai jenis kemasannya terhadap tangan dan wajah manusia."
    },
    {
      id: "tiny",
      label: "Sangat kecil (~5–7 cm, seukuran lipstik / tetes mata)",
      prompt: "Ukuran fisik SANGAT KECIL (~5–7 cm, seukuran lipstik atau ibu jari), mudah dijepit 2–3 jari."
    },
    {
      id: "small",
      label: "Kecil — segenggam tangan (~8–12 cm, botol kapsul / serum)",
      prompt: "Ukuran fisik KECIL (~8–12 cm, seukuran botol 60 kapsul / serum 30–60ml), pas digenggam penuh di dalam satu telapak tangan orang dewasa dengan jari melingkari botol secara wajar."
    },
    {
      id: "medium",
      label: "Sedang — setinggi gelas (~13–18 cm, botol 150–250ml)",
      prompt: "Ukuran fisik SEDANG (~13–18 cm, setinggi gelas atau botol 150–250ml), dipegang mantap dengan satu tangan."
    },
    {
      id: "large",
      label: "Besar (~20–30 cm, botol 500ml–1L / kotak sedang)",
      prompt: "Ukuran fisik BESAR (~20–30 cm, seukuran botol 500ml–1L atau kotak sedang), dipegang dua tangan atau diletakkan di meja."
    }
  ];

  var IMG_ROLES = [
    {
      id: "produk_utama",
      label: "Produk utama",
      desc: "Produk utama — pertahankan bentuk, warna, tekstur, dan label kemasan persis seperti foto ini."
    },
    {
      id: "produk_lain",
      label: "Produk sudut lain",
      desc: "Sudut pandang tambahan dari produk yang sama (belakang, samping, atau isi kemasan)."
    },
    {
      id: "model",
      label: "Model / talent",
      desc: "Referensi model / talent — gunakan wajah, gaya penampilan, dan vibe serupa."
    },
    {
      id: "latar",
      label: "Latar / setting",
      desc: "Referensi latar / ruangan — jadikan suasana dan pencahayaan tempat ini sebagai setting video."
    },
    {
      id: "detail",
      label: "Detail / label",
      desc: "Referensi detail tekstur, cara pakai, atau close-up label produk."
    }
  ];

  var HOOK_ANGLES = {
    curhat: {
      name: "Curhat relatable",
      open: "Mulai seperti ngobrol jujur dengan teman dekat, langsung sentuh keluhan sehari-hari tanpa basa-basi."
    },
    skeptis: {
      name: "Skeptis → kaget",
      open: "Mulai dengan ekspresi ragu/skeptis di 2 detik pertama ('awalnya gak percaya...'), lalu cut cepat ke momen kaget melihat hasilnya."
    },
    pov: {
      name: "POV sehari-hari",
      open: "Buka dengan sudut pandang orang pertama (POV) saat sedang mengalami situasinya langsung di dunia nyata."
    },
    fakta: {
      name: "Fakta / koreksi kebiasaan",
      open: "Buka dengan kalimat pematah kebiasaan lama yang bikin penonton berhenti scroll ('ternyata selama ini salah kalau cuma...')."
    },
    demo: {
      name: "Langsung demo",
      open: "Tanpa intro panjang: detik pertama langsung tunjukkan produk dipakai/dibuka dengan visual yang jelas dan memancing rasa penasaran."
    },
    asmr: {
      name: "Visual / ASMR ringan",
      open: "Buka dengan close-up tekstur atau suara renyah natural (buka segel, klik tutup, tuang/pegang produk) agar langsung menarik perhatian."
    }
  };

  var HOOK_KEYS = ["curhat", "skeptis", "pov", "fakta", "demo", "asmr"];

  var STYLES = [
    {
      id: "kos",
      name: "Kamar kos",
      desc: "Review santai anak kos, kamera HP seadanya",
      scenes: [
        "kamar kos sederhana yang rapi: kasur sprei polos, meja belajar kecil, cahaya jendela siang yang lembut",
        "sudut kamar kos dekat jendela sore hari dengan cahaya keemasan hangat, rak kecil rapi di belakang",
        "meja belajar kamar kos yang bersih, lampu meja hangat menyala pelan, suasana santai pulang kuliah/kerja",
        "area depan cermin atau sudut lemari kamar kos yang terang alami, terasa akrab seperti kamar sendiri"
      ],
      actors: [
        "anak muda Indonesia usia 20-an, kaos rumahan santai, tampil natural tanpa makeup tebal",
        "mahasiswa/pekerja muda Indonesia usia 22–26 tahun, ekspresif santai seperti bikin story ke teman",
        "penghuni kos usia 23–28 tahun dengan gaya kasual harian, rambut rapi seadanya, pembawaan jujur"
      ],
      cameras: [
        "kamera HP handheld setinggi dada, goyang mikro alami, sesekali mendekatkan produk ke lensa",
        "kamera HP ditaruh di meja (sudut agak rendah setinggi bahu), terasa spontan seperti video FYP asli",
        "framing selfie dekat dengan jump-cut cepat saat pindah dari cerita masalah ke demo produk"
      ],
      actions: [
        "duduk santai sambil pegang produk, mendekatkan label ke kamera, lalu peragakan pemakaian sehari-hari",
        "baru selesai beraktivitas, mengambil produk dari meja kos, menunjukkannya santai sambil bercerita",
        "menunjukkan stok produk di meja kos, membuka kemasan dengan satu tangan, lalu mengangguk puas setelah coba"
      ],
      sfx: "suara klik/buka kemasan natural + suasana kamar tenang, musik lo-fi akustik pelan",
      beats: function (d) {
        var a = Math.max(2, Math.round(d * 0.16));
        var b = Math.round(d * 0.36);
        var c = Math.round(d * 0.66);
        var e = Math.round(d * 0.86);
        return [
          "0–" + a + " dtk SCROLL-STOPPER HOOK: tatap kamera langsung dari jarak dekat, langsung masuk hook tanpa intro/logo.",
          a + "–" + b + " dtk SITUASI HARIAN: tunjukkan potongan singkat aktivitas/keluhan di kamar kos yang relatable.",
          b + "–" + c + " dtk PRODUK MASUK: angkat produk dekat kamera hingga label terbaca, tunjukkan cara pakai nyata.",
          c + "–" + e + " dtk REAKSI JUJUR: ekspresi lega/puas yang wajar setelah pakai, tidak lebay.",
          e + "–" + d + " dtk HERO SHOT + CTA: produk dipegang jelas di tengah frame + ajakan penutup santai."
        ];
      }
    },
    {
      id: "unboxing",
      name: "Unboxing",
      desc: "Buka paket, reaksi pertama, tunjukkan isi",
      scenes: [
        "meja bersih di ruang tamu terang dekat jendela, paket masih tersegel rapi di awal video",
        "meja kayu hangat dengan cahaya pagi natural, gunting kecil di samping paket yang baru datang",
        "sudut meja kerja rapi di rumah, latar polos bersih agar fokus penuh ke paket dan produk",
        "karpet/lantai bersih dekat pintu masuk rumah saat paket baru saja diterima, cahaya siang terang"
      ],
      actors: [
        "orang Indonesia usia 24–35 tahun, ekspresif tapi natural, pakaian kasual rapi",
        "tangan yang bersih dan rapi saat membuka paket, lalu berganti ke wajah tersenyum antusias saat first impression",
        "pembeli rumahan Indonesia usia 25–32 tahun dengan reaksi senang yang tulus dan tidak dibuat-buat"
      ],
      cameras: [
        "kamera HP top-down ringan saat buka segel, lalu cut halus ke framing medium wajah saat reaksi",
        "kamera HP POV sedikit miring dari atas meja, mendekat cepat saat produk utama dikeluarkan",
        "shot close-up tangan saat sobek segel, lalu transisi cepat ke eye-level saat menunjukkan kemasan"
      ],
      actions: [
        "membuka lakban/segel paket, mengeluarkan produk perlahan, memutar kemasan agar label jelas, lalu reaksi senang yang wajar",
        "mengetuk ringan kotak paket di detik pertama, membuka isi satu per satu, lalu mengangkat produk utama ke depan kamera",
        "menggunting bubble wrap/segel rapi, memeriksa kelengkapan isi, lalu menyorot detail kemasan dari dekat"
      ],
      sfx: "suara sobek lakban, buka kotak/segel yang renyah (ASMR ringan), musik ceria pelan",
      beats: function (d) {
        var a = Math.max(2, Math.round(d * 0.18));
        var b = Math.round(d * 0.42);
        var c = Math.round(d * 0.68);
        var e = Math.round(d * 0.86);
        return [
          "0–" + a + " dtk ANTICIPATION HOOK: paket baru datang di tangan/meja, langsung mulai buka segel di detik pertama.",
          a + "–" + b + " dtk UNBOXING: keluarkan produk dari kemasan, perlihatkan kelengkapan dan kondisi rapi.",
          b + "–" + c + " dtk FIRST IMPRESSION & LABEL: dekatkan produk ke kamera, putar pelan agar label/detail terbaca jelas.",
          c + "–" + e + " dtk COBA / MANFAAT: tunjukkan cara pakai singkat atau kesan pertama yang paling terasa.",
          e + "–" + d + " dtk HERO SHOT + CTA: letakkan produk rapi di tengah frame + CTA penutup yang jelas."
        ];
      }
    },
    {
      id: "ibu",
      name: "Review ibu-ibu",
      desc: "Ibu rumah tangga review di dapur / ruang keluarga",
      scenes: [
        "dapur rumah Indonesia yang bersih dan terang alami, latar tidak ramai",
        "ruang keluarga hangat dengan sofa rapi dan cahaya siang dari jendela",
        "meja makan rumah yang bersih dengan nuansa hangat, terasa dekat dan terpercaya",
        "teras atau ruang santai rumah yang rapi dengan tanaman hijau samar di belakang, pencahayaan pagi cerah"
      ],
      actors: [
        "ibu Indonesia usia 34–45 tahun, berpakaian rumah sopan dan rapi, senyum hangat seperti ngobrol dengan tetangga",
        "ibu muda Indonesia usia 30–40 tahun, gaya bicara ramah, meyakinkan, dan membumi",
        "ibu rumah tangga Indonesia usia 35–48 tahun yang teliti memilih produk keluarga, pembawaan tenang dan jujur"
      ],
      cameras: [
        "kamera HP stabil di tripod setinggi mata, framing medium shot, sesekali mendekatkan produk ke lensa",
        "kamera HP sedikit bergerak mengikuti tangan saat memperagakan produk, terasa natural seperti video pribadi",
        "framing medium-close di meja dapur/makan dengan potongan rapi ke close-up produk saat dijelaskan"
      ],
      actions: [
        "bercerita hangat sambil memegang produk, menunjuk bagian kemasan, lalu memperagakan cara pakai di rumah",
        "membandingkan rutinitas rumah sebelum dan sesudah pakai produk, ekspresi puas dan ramah",
        "menyiapkan produk di atas meja rumah, menunjukkan takaran/cara pakai yang praktis, lalu tersenyum yakin ke kamera"
      ],
      sfx: "suara suasana rumah yang tenang dan jernih, musik akustik hangat sangat pelan",
      beats: function (d) {
        var a = Math.max(2, Math.round(d * 0.16));
        var b = Math.round(d * 0.36);
        var c = Math.round(d * 0.66);
        var e = Math.round(d * 0.86);
        return [
          "0–" + a + " dtk SAPAAN / HOOK HANGAT: langsung sentuh masalah harian rumah tangga/keluarga yang sering dialami.",
          a + "–" + b + " dtk CERITA SINGKAT: tunjukkan momen kebutuhan sehari-hari secara visual dan natural.",
          b + "–" + c + " dtk TUNJUKKAN PRODUK: pegang produk jelas ke kamera, peragakan cara pakainya yang praktis.",
          c + "–" + e + " dtk MANFAAT NYATA: ceritakan rasa/perubahan yang dirasakan sehari-hari dengan gaya jujur.",
          e + "–" + d + " dtk REKOMENDASI + CTA: hero shot produk di tangan + ajakan cek keranjang/link."
        ];
      }
    },
    {
      id: "commercial",
      name: "Commercial clean",
      desc: "Bersih, rapi, satu produk jadi bintang",
      scenes: [
        "latar polos terang warna netral hangat (krem/abu lembut) dengan bayangan jendela alami yang estetik",
        "permukaan meja batu/kayu terang yang bersih total tanpa properti ramai, pencahayaan lembut merata",
        "latar minimalis satu warna yang kontras halus dengan warna kemasan produk, nuansa katalog modern",
        "sudut meja studio rumahan yang rapi dengan alas kain linen netral dan cahaya difusi halus"
      ],
      actors: [
        "tangan model yang bersih dan rapi saja (tanpa wajah), gerakan halus dan terkontrol",
        "tangan model di sebagian besar adegan, plus senyum singkat model di bagian akhir",
        "model berpenampilan bersih minimalis sebagai siluet/latar lembut saat memegang produk dengan fokus tajam di kemasan"
      ],
      cameras: [
        "gerakan kamera pelan dan stabil: push-in halus ke produk, satu rotasi lembut, tanpa efek berlebihan",
        "potongan shot bersih: wide rapi → close-up detail kemasan → macro tekstur/penggunaan → hero shot",
        "tracking horizontal pelan sejajar meja, menjaga label produk tetap tajam di sepertiga tengah frame"
      ],
      actions: [
        "produk berdiri di tengah frame, tangan mengambil dan memutar perlahan agar label tajam, diakhiri hero shot bersih",
        "produk masuk frame dengan gerakan rapi, diperlihatkan detailnya dari 2 sudut, lalu diletakkan tegak sebagai penutup",
        "tangan membuka tutup/kemasan dengan tempo tenang, menunjukkan tekstur/isi secara bersih, lalu menaruh kembali di posisi hero"
      ],
      sfx: "suara lembut produk diletakkan/dibuka + musik latar modern minimalis yang bersih",
      beats: function (d) {
        var a = Math.max(2, Math.round(d * 0.18));
        var b = Math.round(d * 0.42);
        var c = Math.round(d * 0.70);
        var e = Math.round(d * 0.88);
        return [
          "0–" + a + " dtk VISUAL STOPPER: shot dekat yang bersih dan tajam langsung menampilkan produk sebagai pusat perhatian.",
          a + "–" + b + " dtk DETAIL KEMASAN: gerak kamera halus memperlihatkan bentuk, tekstur, dan label produk yang utuh.",
          b + "–" + c + " dtk PEMAKAIAN RAPI: tangan memperagakan penggunaan/keunggulan utama dengan gerakan terkontrol.",
          c + "–" + e + " dtk BENEFIT VISUAL: sorot kesan bersih/segar/efektif yang relevan dengan manfaat utama.",
          e + "–" + d + " dtk HERO SHOT + CTA: produk tegak sempurna di tengah frame dengan ruang lega untuk CTA."
        ];
      }
    },
    {
      id: "jujur",
      name: "Review jujur",
      desc: "Ngobrol apa adanya, plus-minus seperlunya",
      scenes: [
        "ruang santai di rumah dengan cahaya jendela samping, suasana seperti video curhat pribadi",
        "teras rumah teduh atau ruang tamu sederhana dengan latar natural tidak dibuat-buat",
        "di dalam mobil yang sedang parkir tenang dengan cahaya siang merata, gaya review spontan TikTok",
        "meja kerja pribadi di rumah dengan pencahayaan ruangan wajar, terasa seperti obrolan satu lawan satu"
      ],
      actors: [
        "orang Indonesia usia 25–40 tahun, gaya bicara apa adanya seperti teman, sama sekali tidak terdengar seperti sales",
        "kreator harian Indonesia yang ekspresif, sesekali mengangguk/mengangkat alis natural saat menilai produk",
        "pengguna nyata usia 26–38 tahun yang kritis tapi objektif, mimik wajah tenang dan meyakinkan"
      ],
      cameras: [
        "kamera HP handheld setinggi wajah (framing selfie), kontak mata langsung ke kamera",
        "kamera HP ditaruh dekat wajah dengan jump-cut rapi antar poin penting",
        "framing medium-close sedikit miring natural, sesekali kamera menunduk singkat menyorot produk di tangan"
      ],
      actions: [
        "berbicara langsung ke kamera sambil memegang produk, sesekali menunjuk bagian kemasan yang sedang dibahas",
        "mengangkat produk di momen poin penting, memperlihatkan bukti pemakaian nyata, lalu menyimpulkan dengan jujur",
        "menunjukkan produk yang tampak sudah dipakai/dibuka, mengulas satu kelebihan utama dan satu catatan wajar"
      ],
      sfx: "suara vokal jernih dan intim, musik latar sangat tipis (atau hampir tanpa musik) agar terasa autentik",
      beats: function (d) {
        var a = Math.max(2, Math.round(d * 0.16));
        var b = Math.round(d * 0.38);
        var c = Math.round(d * 0.68);
        var e = Math.round(d * 0.86);
        return [
          "0–" + a + " dtk HOOK APA ADANYA: langsung lontarkan opini/pengalaman jujur di 2 detik pertama.",
          a + "–" + b + " dtk KONTEKS PEMAKAIAN: jelaskan singkat kenapa awalnya butuh/coba produk ini.",
          b + "–" + c + " dtk REVIEW INTI: tunjukkan produk dan bahas 1–2 hal yang paling terasa saat dipakai.",
          c + "–" + e + " dtk KESIMPULAN JUJUR: sebutkan untuk siapa produk ini paling cocok secara wajar.",
          e + "–" + d + " dtk PENUTUP + CTA: angkat produk sebentar + ajakan santai tanpa memaksa."
        ];
      }
    },
    {
      id: "solusi",
      name: "Masalah → solusi",
      desc: "Mulai dari keluhan, berakhir lega",
      scenes: [
        "kontras dua suasana: awal agak redup/lelah saat mengalami masalah, lalu lebih terang dan segar setelah pakai produk",
        "aktivitas sehari-hari di rumah/kantor yang awalnya terganggu keluhan, lalu berjalan lancar setelah memakai produk",
        "transisi sederhana dari pagi/sore yang lesu menjadi lebih bertenaga di ruangan terang alami",
        "meja kerja atau ruang rumah yang awalnya terasa semrawut/lelah, lalu tampak lebih rapi dan nyaman di paruh akhir"
      ],
      actors: [
        "orang Indonesia sesuai target penonton, perubahan ekspresi jelas dari lelah/mengeluh menjadi lega dan semangat",
        "pekerja/ibu/anak muda Indonesia yang relatable, akting natural tanpa ekspresi sinetron berlebihan",
        "pengguna harian usia 25–40 tahun yang memperlihatkan bahasa tubuh lelah di awal lalu rileks di akhir"
      ],
      cameras: [
        "kamera HP handheld mengikuti aktivitas, potongan cepat tapi rapi dari adegan masalah ke solusi",
        "framing medium yang berubah dari sedikit sempit saat mengeluh menjadi lebih lega dan terang saat solusi",
        "cut langsung dari ekspresi keluhan close-up ke shot tangan mengambil produk, lalu wide santai saat lega"
      ],
      actions: [
        "adegan keluhan yang langsung dipahami visualnya, menemukan produk, memakainya, lalu aktivitas yang sama terasa ringan",
        "menunjukkan kontras sebelum vs sesudah secara wajar dan masuk akal, dengan produk sebagai titik balik",
        "menghentikan aktivitas sejenak karena keluhan, memakai produk sesuai aturan, lalu melanjutkan aktivitas dengan senyum lega"
      ],
      sfx: "jeda singkat saat transisi masalah ke solusi, lalu musik terasa sedikit lebih cerah dan ringan",
      beats: function (d) {
        var a = Math.max(2, Math.round(d * 0.16));
        var b = Math.round(d * 0.36);
        var c = Math.round(d * 0.64);
        var e = Math.round(d * 0.85);
        return [
          "0–" + a + " dtk HOOK KELUHAN: langsung tampilkan momen masalah yang paling terasa secara visual + suara.",
          a + "–" + b + " dtk PERTEGAS MASALAH: satu adegan singkat yang bikin penonton merasa 'ini aku banget'.",
          b + "–" + c + " dtk TITIK BALIK (PRODUK): produk masuk, label terlihat jelas, langsung dipakai.",
          c + "–" + e + " dtk HASIL / LEGA: suasana terasa lebih terang dan nyaman, ekspresi lega yang realistis.",
          e + "–" + d + " dtk HERO SHOT + CTA: fokus penuh ke produk + CTA penutup yang tegas."
        ];
      }
    }
  ];

  var DURATIONS = [10, 15, 20, 30];

  var VARIANT_ANGLES = [
    "Varian 1 (Hook Emosional): buka dengan hook masalah/curhat tajam di 2 detik pertama, pacing cepat, akhiri CTA hangat.",
    "Varian 2 (Demo & Bukti Visual): langsung tunjukkan produk & cara pakai sejak awal, gaya review jujur membumi.",
    "Varian 3 (Skeptis → Puas): mulai dari nada penasaran/ragu yang bikin orang nonton sampai habis, ditutup hero shot bersih + CTA tegas."
  ];

  function safeSeed(seed) {
    var n = Number(seed);
    return isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }

  function pick(arr, seed, offset) {
    if (!arr || !arr.length) return "";
    return arr[(safeSeed(seed) + (offset || 0)) % arr.length];
  }

  function getRoleObj(id) {
    for (var i = 0; i < IMG_ROLES.length; i++) {
      if (IMG_ROLES[i].id === id) return IMG_ROLES[i];
    }
    return IMG_ROLES[0];
  }

  function getStyleObj(styleId) {
    for (var i = 0; i < STYLES.length; i++) {
      if (STYLES[i].id === styleId) return STYLES[i];
    }
    return STYLES[0];
  }

  function getSizeObj(sizeId) {
    for (var i = 0; i < PRODUCT_SIZES.length; i++) {
      if (PRODUCT_SIZES[i].id === sizeId) return PRODUCT_SIZES[i];
    }
    return PRODUCT_SIZES[0];
  }

  function getActiveAngle(angleValue, creativeSeed) {
    var key = angleValue;
    if (!key || key === "auto" || !HOOK_ANGLES[key]) {
      key = HOOK_KEYS[safeSeed(creativeSeed) % HOOK_KEYS.length];
    }
    var ang = HOOK_ANGLES[key] || HOOK_ANGLES.curhat;
    return {
      key: key,
      name: ang.name,
      open: ang.open
    };
  }

  function clipText(str, maxLen) {
    var s = (str || "").replace(/\s+/g, " ").trim();
    if (!s || s.length <= maxLen) return s;
    return s.slice(0, Math.max(0, maxLen - 1)).trim() + "…";
  }

  function shortRoleLabel(id) {
    if (id === "produk_utama") return "Produk utama";
    if (id === "produk_lain") return "Produk lain";
    if (id === "model") return "Model";
    if (id === "latar") return "Latar";
    if (id === "detail") return "Detail";
    return "Produk utama";
  }

  function buildCompactPrompt(opts) {
    var st = opts.st;
    var ang = opts.ang;
    var duration = opts.duration;
    var variants = opts.variants;
    var creativeSeed = opts.creativeSeed;
    var images = opts.images;

    var name = clipText(opts.name, 48);
    var pronounce = clipText(opts.pronounce, 36);
    var category = clipText(opts.category, 26);
    var benefit = clipText(opts.benefit, 75);
    var hook = clipText(opts.hook, 55);
    var price = clipText(opts.price, 35);
    var cta = clipText(opts.cta, 45);
    var audience = clipText(opts.audience, 28);
    var lang = clipText(opts.lang, 28);

    var words = opts.words;
    var hasModelImg = opts.hasModelImg;
    var hasLatarImg = opts.hasLatarImg;

    var a = Math.max(2, Math.round(duration * 0.16));
    var b = Math.round(duration * 0.36);
    var c = Math.round(duration * 0.66);
    var e = Math.round(duration * 0.86);

    var lines = [];
    lines.push("UGC 9:16 (" + duration + "s" + (variants > 1 ? ", " + variants + " varian" : "") + ") | Gaya: " + st.name + " | Hook: " + ang.name);

    var prodLine = "Produk: " + name + (pronounce ? " (Baca: " + pronounce + ")" : "") + " (" + category + "). Manfaat: " + benefit + ".";
    if (hook) prodLine += " Hook: " + hook + ".";
    if (price) prodLine += " Promo: " + price + ".";
    prodLine += " CTA: " + cta + ". Target: " + audience + ".";
    lines.push(prodLine);

    if (images.length) {
      var imgTags = images.map(function (im, idx) {
        return "#" + (idx + 1) + " " + shortRoleLabel(im && im.role);
      });
      lines.push("Gambar: " + imgTags.join(", ") + ".");
    }

    var sceneCue = hasLatarImg
      ? "ikuti foto latar"
      : clipText(pick(st.scenes, creativeSeed, 0), 42);
    var actorCue = hasModelImg
      ? "ikuti foto model"
      : clipText(pick(st.actors, creativeSeed, 1), 42);
    lines.push("Visual: Latar " + sceneCue + "; Talent " + actorCue + ".");

    lines.push("Alur: 0-" + a + "s hook (" + ang.name + "); " + a + "-" + b + "s situasi; " + b + "-" + c + "s produk & label jelas; " + c + "-" + e + "s reaksi; " + e + "-" + duration + "s hero shot + CTA.");

    var dialogCue = opts.dialog
      ? "VO " + lang + " (~" + words + " kata santai)"
      : "Tanpa VO (SFX natural + musik pelan)";
    var overlayCue = opts.overlay
      ? (opts.overlayMode === "narasi"
        ? "Teks subtitle narasi 2-5 kata di bagian bawah (bukan atas)"
        : "Teks maks 2-3 pendek di bagian bawah (bukan atas)")
      : "Tanpa teks overlay";
    var overclaimCue = opts.noOverclaim
      ? "TANPA overklaim (dilarang: obat, mengobati, ampuh, cepat, instan, mengatasi)"
      : "Manfaat wajar tanpa janji pasti";
    lines.push("Opsi: " + dialogCue + ". " + overlayCue + ". " + overclaimCue + ".");

    var extras = [];
    if (variants > 1) extras.push(variants + " varian beda hook/shot");
    if (opts.caption) extras.push("caption+hashtag");
    if (opts.cover) extras.push("cover <=4 kata");
    if (extras.length) {
      lines.push("Tambahan: " + extras.join(", ") + ".");
    }

    lines.push("Wajib: kemasan & label persis foto produk, tangan/wajah natural, cahaya HP realistis, tanpa efek lebay/klaim palsu.");

    var out = lines.join("\n");
    if (out.length > COMPACT_TARGET_LIMIT) {
      out = clipText(out, COMPACT_TARGET_LIMIT);
    }
    return out;
  }

  function hardCap(str, maxLen) {
    if (!str || str.length <= maxLen) return str || "";
    var cut = str.slice(0, maxLen);
    var lastNl = cut.lastIndexOf("\n");
    if (lastNl > maxLen * 0.75) return cut.slice(0, lastNl).trim();
    var lastSp = cut.lastIndexOf(" ");
    if (lastSp > maxLen * 0.75) return cut.slice(0, lastSp).trim();
    return cut.trim();
  }

  function buildFullPrompt(opts, mode) {
    var compactImages = mode && mode.compactImages;
    var condense = mode && mode.condense;
    var st = opts.st;
    var sizeObj = opts.sizeObj;
    var ang = opts.ang;
    var duration = opts.duration;
    var variants = opts.variants;
    var creativeSeed = opts.creativeSeed;
    var images = opts.images;
    var name = opts.name;
    var pronounce = opts.pronounce;
    var category = opts.category;
    var hook = opts.hook;
    var benefit = opts.benefit;
    var price = opts.price;
    var cta = opts.cta;
    var audience = opts.audience;
    var lang = opts.lang;
    var dialog = opts.dialog;
    var overlay = opts.overlay;
    var overlayMode = opts.overlayMode === "narasi" ? "narasi" : "minimal";
    var caption = opts.caption;
    var cover = opts.cover;
    var noOverclaim = opts.noOverclaim;
    var words = opts.words;
    var modelNums = opts.modelNums;
    var latarNums = opts.latarNums;
    var hasModelImg = modelNums.length > 0;
    var hasLatarImg = latarNums.length > 0;

    var L = [];
    L.push("Buatkan video UGC 9:16 (" + duration + " detik). Gunakan semua gambar terlampir sesuai perannya.");
    L.push("");
    L.push("PRODUK");
    L.push("- Nama: " + name + (pronounce ? " (Pelafalan WAJIB: \"" + pronounce + "\")" : ""));
    L.push("- Kategori: " + category + " | Target: " + audience);
    if (!condense) L.push("- Ukuran fisik: " + sizeObj.prompt);
    if (hook) L.push("- Hook/masalah: " + hook);
    L.push("- Manfaat utama: " + benefit);
    if (price) L.push("- Harga/promo: " + price);
    L.push("- CTA: " + cta);

    if (images.length) {
      L.push("");
      L.push("REFERENSI GAMBAR (" + images.length + " foto)");
      if (compactImages) {
        var tags = images.map(function (im, idx) {
          return "Gambar " + (idx + 1) + " [" + getRoleObj(im && im.role).label + "]";
        });
        L.push("- " + tags.join(", ") + ".");
      } else {
        images.forEach(function (im, idx) {
          var r = getRoleObj(im && im.role);
          L.push("- Gambar " + (idx + 1) + " [" + r.label + "]: " + r.desc);
        });
      }
    }

    L.push("");
    L.push("ARAHAN KREATIF: " + st.name.toUpperCase());
    L.push("- Hook 2 detik awal: " + ang.name + (condense ? "." : " — " + ang.open));
    L.push("- Latar: " + (hasLatarImg
      ? "Ikuti ruangan, warna & cahaya Gambar " + latarNums.join(" & ") + "."
      : pick(st.scenes, creativeSeed, 0) + "."));
    L.push("- Talent: " + (hasModelImg
      ? "Ikuti wajah & gaya Gambar " + modelNums.join(" & ") + "."
      : pick(st.actors, creativeSeed, 1) + "."));
    L.push("- Kamera: " + (condense ? clipText(pick(st.cameras, creativeSeed, 2), 65) : pick(st.cameras, creativeSeed, 2)) + ".");
    L.push("- Aksi: " + (condense ? clipText(pick(st.actions, creativeSeed, 3), 65) : pick(st.actions, creativeSeed, 3)) + ".");
    L.push("- Audio & cahaya: " + st.sfx + (condense ? "." : "; cahaya natural HP asli."));

    L.push("");
    L.push("STRUKTUR VIDEO (" + duration + " detik)");
    if (condense) {
      var a = Math.max(2, Math.round(duration * 0.16));
      var b = Math.round(duration * 0.36);
      var c = Math.round(duration * 0.66);
      var e = Math.round(duration * 0.86);
      L.push("- 0–" + a + " dtk: Hook pembuka (" + ang.name + "); " + a + "–" + b + " dtk: Situasi harian; " + b + "–" + c + " dtk: Produk & label jelas; " + c + "–" + e + " dtk: Reaksi natural; " + e + "–" + duration + " dtk: Hero shot + CTA.");
    } else {
      st.beats(duration).forEach(function (t) {
        L.push("- " + t);
      });
    }

    L.push("");
    if (dialog) {
      L.push("DIALOG / VOICE-OVER");
      if (condense) {
        L.push("- " + lang + " santai alami (~" + words + " kata)" + (pronounce ? ", ucapkan merek \"" + pronounce + "\"" : "") + ". Alur: " + ang.name + " → " + name + " → manfaat → CTA. Musik pelan.");
      } else {
        L.push("- Bahasa: " + lang + ", gaya ngobrol spontan alami (bukan iklan kaku), ~" + words + " kata untuk " + duration + " detik." + (pronounce ? " Merek WAJIB dibaca \"" + pronounce + "\"." : ""));
        L.push("- Alur: buka \"" + ang.name + "\"" + (hook ? " (" + hook + ")" : "") + " → " + name + " → manfaat (" + benefit + ") → CTA \"" + cta + "\". Musik pelan di bawah suara.");
      }
    } else {
      L.push("AUDIO");
      L.push("- Tanpa VO/dialog. Fokus suara natural adegan (" + st.sfx + ") + musik latar ringan.");
    }

    L.push("");
    if (overlay) {
      if (overlayMode === "narasi") {
        L.push("TEKS OVERLAY (SESUAI NARASI)");
        L.push("- Tampilkan teks overlay/subtitle pendek mengikuti narasi/dialog per frase (2–5 kata per tampil) agar mudah diikuti tanpa suara.");
      } else {
        L.push("TEKS OVERLAY (MINIMAL)");
        L.push("- Maksimal 2–3 teks pendek: 1 hook awal, 1 poin manfaat, 1 CTA akhir.");
      }
      L.push("- Posisi teks overlay WAJIB di bagian bawah video (zona aman bawah, JANGAN ditaruh di bagian atas layar), bersih, tak menutupi produk/wajah.");
    } else {
      L.push("TEKS OVERLAY");
      L.push("- Tanpa teks overlay. Biarkan visual dan audio berbicara.");
    }

    L.push("");
    L.push("ATURAN WAJIB (ANTI AI-SLOP)");
    L.push("- Kemasan, warna, bentuk & label wajib persis foto referensi.");
    L.push("- SKALA WAJIB REALISTIS: " + sizeObj.prompt + " JANGAN perbesar produk di tangan/meja; jaga skala konsisten terhadap jari, wajah & benda sekitar.");
    if (condense) {
      L.push("- Fokus produk, latar rapi, anatomi natural, maks 1 transisi, tanpa efek/klaim palsu.");
      if (noOverclaim) {
        L.push("- TANPA OVERKLAIM (WAJIB): dilarang kata \"obat\", \"mengobati\", \"ampuh\", \"cepat\", \"instan\", \"mengatasi\" atau janji pasti di VO/overlay.");
      }
    } else {
      L.push("- Fokus produk, latar rapi, anatomi natural, maks 1 transisi, tanpa kilau/zoom agresif atau klaim palsu.");
      if (noOverclaim) {
        L.push("- TANPA OVERKLAIM (WAJIB): dilarang keras menggunakan kata \"obat\", \"mengobati\", \"ampuh\", \"cepat\", \"instan\", \"mengatasi\", atau janji kesembuhan/hasil pasti di VO maupun overlay. Sampaikan manfaat secara wajar.");
      }
    }

    if (variants > 1) {
      L.push("");
      L.push("VARIAN (" + variants + " VERSI)");
      if (condense) {
        L.push("- Buatkan " + variants + " versi berbeda: (1) Hook Emosional, (2) Demo & Bukti Visual, (3) Skeptis → Puas — produk & skala tetap konsisten.");
      } else {
        for (var i = 0; i < variants; i++) {
          L.push("- " + VARIANT_ANGLES[i]);
        }
      }
    }

    if (caption || cover) {
      L.push("");
      L.push("SEKALIAN BUATKAN");
      if (caption) L.push(condense ? "- Caption 2–4 baris santai + CTA + 5–8 hashtag relevan." : "- Caption posting 2–4 baris santai diakhiri CTA \"" + cta + "\" + 5–8 hashtag relevan.");
      if (cover) L.push("- Saran cover video: frame terbaik + teks cover maks 4 kata tanpa clickbait berlebih.");
    }

    L.push("");
    L.push("Hasil akhir: video vertikal 9:16 (" + duration + " detik" + (variants > 1 ? ", " + variants + " varian" : "") + "), siap posting TikTok/Reels/Shopee Video.");
    return L.join("\n");
  }

  function buildPrompt(state) {
    var cfg = state || {};
    var f = cfg.form || {};
    var styleId = cfg.styleId || "kos";
    var duration = DURATIONS.indexOf(cfg.duration) > -1 ? cfg.duration : (Number(cfg.duration) || 20);
    var variants = Number(cfg.variants) || 1;
    if (variants < 1) variants = 1;
    if (variants > 3) variants = 3;
    var creativeSeed = safeSeed(cfg.creativeSeed);
    var images = Array.isArray(cfg.images) ? cfg.images : [];
    var compact = cfg.compact === true;

    var st = getStyleObj(styleId);
    var sizeObj = getSizeObj(f.size || "auto");
    var ang = getActiveAngle(f.angle, creativeSeed);

    var name = (f.name || "").trim() || "[nama produk]";
    var pronounce = (f.pronounce || "").trim();
    var category = f.category || "Umum";
    var hook = (f.hook || "").trim();
    var benefit = (f.benefit || "").trim() || "[manfaat utama produk]";
    var price = (f.price || "").trim();
    var cta = (f.cta || "").trim() || "Klik keranjang kuning / link di bio sekarang";
    var audience = f.audience || "Umum";
    var lang = f.lang || "Bahasa Indonesia santai";
    var dialog = f.dialog !== false;
    var overlay = f.overlay !== false;
    var overlayMode = f.overlayMode === "narasi" ? "narasi" : "minimal";
    var caption = f.caption !== false;
    var cover = !!f.cover;
    var noOverclaim = f.noOverclaim !== false;

    var words = Math.round(duration * 2.1);

    var modelNums = [];
    var latarNums = [];
    images.forEach(function (im, idx) {
      if (!im) return;
      if (im.role === "model") modelNums.push(idx + 1);
      else if (im.role === "latar") latarNums.push(idx + 1);
    });
    var hasModelImg = modelNums.length > 0;
    var hasLatarImg = latarNums.length > 0;

    if (compact) {
      return buildCompactPrompt({
        st: st,
        ang: ang,
        duration: duration,
        variants: variants,
        creativeSeed: creativeSeed,
        images: images,
        name: name,
        pronounce: pronounce,
        category: category,
        hook: hook,
        benefit: benefit,
        price: price,
        cta: cta,
        audience: audience,
        lang: lang,
        dialog: dialog,
        overlay: overlay,
        overlayMode: overlayMode,
        caption: caption,
        cover: cover,
        noOverclaim: noOverclaim,
        words: words,
        hasModelImg: hasModelImg,
        hasLatarImg: hasLatarImg
      });
    }

    var fullOpts = {
      st: st,
      sizeObj: sizeObj,
      ang: ang,
      duration: duration,
      variants: variants,
      creativeSeed: creativeSeed,
      images: images,
      name: name,
      pronounce: pronounce,
      category: category,
      hook: hook,
      benefit: benefit,
      price: price,
      cta: cta,
      audience: audience,
      lang: lang,
      dialog: dialog,
      overlay: overlay,
      overlayMode: overlayMode,
      caption: caption,
      cover: cover,
      noOverclaim: noOverclaim,
      words: words,
      modelNums: modelNums,
      latarNums: latarNums
    };

    var out = buildFullPrompt(fullOpts, { compactImages: images.length > 4, condense: false });
    if (out.length <= MAX_PROMPT_CHARS) return out;

    // Pass 2: gracefully shorten long user-entered fields and condense boilerplate
    var trimmedOpts = {};
    for (var k in fullOpts) {
      if (Object.prototype.hasOwnProperty.call(fullOpts, k)) trimmedOpts[k] = fullOpts[k];
    }
    trimmedOpts.name = clipText(name, 45);
    trimmedOpts.pronounce = clipText(pronounce, 30);
    trimmedOpts.hook = clipText(hook, 45);
    trimmedOpts.benefit = clipText(benefit, 55);
    trimmedOpts.price = clipText(price, 30);
    trimmedOpts.cta = clipText(cta, 40);

    out = buildFullPrompt(trimmedOpts, { compactImages: true, condense: true });
    if (out.length <= MAX_PROMPT_CHARS) return out;

    return hardCap(out, MAX_PROMPT_CHARS);
  }

  global.MoneroPromptEngine = {
    TG_CAPTION_LIMIT: TG_CAPTION_LIMIT,
    MAX_PROMPT_CHARS: MAX_PROMPT_CHARS,
    PRODUCT_SIZES: PRODUCT_SIZES,
    IMG_ROLES: IMG_ROLES,
    HOOK_ANGLES: HOOK_ANGLES,
    HOOK_KEYS: HOOK_KEYS,
    STYLES: STYLES,
    DURATIONS: DURATIONS,
    VARIANT_ANGLES: VARIANT_ANGLES,
    getActiveAngle: getActiveAngle,
    buildPrompt: buildPrompt
  };
})(typeof window !== "undefined" ? window : globalThis);
