# Virtual Closet

Aplikasi lemari digital dan *mix-and-match* pakaian berbasis web.

## Struktur Frontend (`frontend/`)
- `login.html` & `register.html`: Halaman masuk dan daftar akun pengguna.
- `profil.html`: Ringkasan profil akun dan statistik koleksi pakaian/outfit.
- `lemari.html`: Galeri koleksi item dengan pencarian, filter kategori, filter warna, lihat, edit, dan hapus.
- `tambah-item.html`: Form unggah foto item, pratinjau sebelum simpan, serta pemilihan kategori dan warna.
- `mix-match.html` & `outfit-saya.html`: Kanvas penyusunan kombinasi outfit dan daftar outfit tersimpan.
- `panduan-gaya.html`: Dokumentasi palet warna, tipografi, dan komponen UI.
- `style.css` & `app.js`: Styling responsif serta logika *state*, *auth guard*, dan integrasi API.

## Cara Menjalankan Lokal
1. Jalankan backend FastAPI (`uvicorn app.main:app --reload`).
2. Buka folder `frontend/` menggunakan Live Server (misalnya di `http://127.0.0.1:5500`).
3. Akses `register.html` atau `login.html` untuk mulai menggunakan aplikasi.