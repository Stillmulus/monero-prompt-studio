# Monero Prompt Generator — Panduan Pakai & Publish Gratis (Tanpa Vercel)

Folder ini adalah **PWA (Progressive Web App)** 100% statis — tidak butuh server, tidak butuh database, dan tidak butuh API key.

## Cara Publish Paling Simpel (10 Detik, Tanpa Vercel)

### Opsi 1: Netlify Drop (Paling Cepat — Drag & Drop)
1. Buka **https://app.netlify.com/drop** di browser PC.
2. Tarik (*drag & drop*) seluruh folder `monero-prompt-studio` ke kotak di halaman tersebut.
3. Dalam ~10 detik langsung keluar link HTTPS (misal `https://monero-prompt-studio.netlify.app`).
4. Bagikan link itu ke grup kantor!

### Opsi 2: Cloudflare Pages (Gratis Selamanya & Sangat Cepat)
1. Login ke **https://dash.cloudflare.com** → **Workers & Pages** → **Create** → **Pages** → **Direct Upload**.
2. Upload folder `monero-prompt-studio` → klik **Deploy**.
3. Langsung dapat link `https://monero-prompt-studio.pages.dev`.

### Opsi 3: GitHub Pages
1. Upload isi folder ini ke repository GitHub.
2. Buka **Settings → Pages → Deploy from branch (`main` / root)**.

---

## Cara Pakai untuk Teman Kantor (HP Android & iPhone)

1. Buka link yang dibagikan.
2. *(Opsional)* Tekan tombol **Pasang Aplikasi** agar ikon **Monero Prompt** muncul di layar utama HP (setelah dipasang, bisa dibuka cepat & tetap jalan offline).
3. **Pilih gambar referensi** — kamu bisa memasukkan beberapa gambar sekaligus:
   - **Produk utama** (wajib ada jika ingin produk konsisten)
   - **Produk sudut lain** (samping, belakang, isi kemasan)
   - **Model / talent** (wajah & gaya penampilan yang diinginkan)
   - **Latar / setting** (suasana ruangan atau pencahayaan)
   - **Detail / label** (close-up tekstur atau tulisan kemasan)
   
   Pilih label peran di bawah masing-masing foto agar prompt otomatis menginstruksikan bot menggunakan semua gambar sesuai perannya.
4. Isi **Nama produk** & **Manfaat utama**, pilih gaya video, lalu tekan **Kirim gambar + prompt ke Telegram**.
5. Di menu Share HP, pilih **Telegram** → pilih bot tujuan → tekan **Kirim**. Semua gambar yang kamu lampirkan (produk, model, latar, detail) ikut terkirim bersama prompt.

### Jika HP / Browser Tidak Bisa Kirim Gambar + Teks Bersamaan
- **Di sebagian HP**: jika sistem menolak mengirim gambar + teks sekaligus, aplikasi otomatis **menyalin prompt ke clipboard** lebih dulu, lalu membuka menu Share hanya untuk **gambarnya**. Setelah gambar masuk ke Telegram, tinggal **Tempel (Paste)** promptnya lalu **Kirim**.
- **Di PC / desktop**: karena browser desktop umumnya belum mendukung berbagi file ke aplikasi lain, aplikasi otomatis **menyalin prompt** dan membuka room bot Telegram di tab baru. Tinggal lampirkan gambar, **Tempel** prompt, lalu **Kirim**.

---

## Cara Kerja Riwayat Bot Telegram

- Pada kunjungan pertama, kolom **@username_bot** sengaja **kosong** (tidak terkunci ke bot tertentu).
- Kamu boleh mengetik format apa saja: `@muse_bot`, `muse_bot`, atau link `https://t.me/muse_bot`.
- Begitu kamu menekan tombol **Kirim ke Telegram** atau **Buka room bot langsung**, bot tersebut otomatis **disimpan di browser perangkatmu** dan dipindahkan ke urutan teratas.
- Pada pemakaian berikutnya, bot yang pernah dipakai muncul sebagai **chip/tombol cepat** di bawah kotak input (maksimal **8 bot** terakhir). Ketuk chip untuk memilih, atau ketuk tanda **×** untuk menghapus dari riwayat.
- Jika kolom bot dibiarkan kosong, tombol kirim tetap jalan dan akan membuka pilihan penerima Telegram agar kamu bisa memilih chat/bot secara bebas.

> **Privasi:** Daftar bot hanya tersimpan lokal di browser masing-masing (`localStorage`). Foto tidak pernah diunggah ke server mana pun dan hanya ada sementara di perangkatmu selama halaman terbuka.
