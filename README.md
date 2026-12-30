# Portal Zamera Studio

Website internal untuk KPI, order, timeline, target, brief, dan data studio. Hanya akun yang dibuat owner di Supabase yang bisa masuk, maksimal 15.

- Tampilan: berkas HTML dan JavaScript biasa, tanpa proses build
- Data dan login: Supabase
- Hosting: GitHub Pages

## Memasang

### 1. Supabase
1. Buat proyek di supabase.com.
2. Buka **Authentication**, lalu **Sign In / Providers**. Matikan **Allow new users to sign up**. Langkah ini wajib supaya orang lain tidak bisa mendaftar sendiri.
3. Buka **SQL Editor**, tempel isi `database/supabase.sql`, lalu tekan **Run**.
4. Kalau punya berkas `data-awal.sql`, jalankan dengan cara yang sama. Berkas itu tidak disimpan di repo ini.
5. Buka **Authentication**, **Users**, **Add user**, **Create new user**. Centang **Auto Confirm User** dan buat tiga akun:
   - `owner@zamera.example`
   - `admin@zamera.example`
   - `tim@zamera.example`

   Email itu hanya penanda. Di website cukup ketik `owner`, `admin`, atau `tim`. Pakai password yang berbeda dan panjang.

### 2. Sambungkan
Isi `url` dan `anon` (kunci publishable) di `assets/config.js` dari **Project Settings**, **API Keys**. Sesuaikan juga alamat Supabase di baris Content-Security-Policy tiap berkas HTML. Jangan memasukkan kunci secret atau `service_role`.

### 3. GitHub Pages
**Settings**, **Pages**, **Deploy from a branch**, pilih `main` dan `/ (root)`. Di paket GitHub Free, repo harus publik supaya Pages aktif.

## Izin

| | Owner | Admin | Tim |
|---|---|---|---|
| KPI, target, brief | ubah | ubah | ubah |
| Order | ubah | ubah | pindah tahap |
| Harga dan pendapatan | lihat | lihat | tidak dikirim ke browser |
| Pengeluaran | catat | catat | tidak dikirim ke browser |
| Timeline | buat | buat | centang |
| Akun, izin, dan pengaturan | atur | tidak | tidak |

Izin Admin dan Tim bisa diubah owner di halaman Akun. Aturannya dijaga di database, jadi tidak bisa dilewati dari browser.

## Struktur

- `assets/bahasa.js` kamus Inggris dan Indonesia. Bahasa utama Inggris, pilihan tiap orang disimpan di browsernya
- `assets/setelan.js` setelan studio (warna, ubin, bahasa bawaan, jam kerja), hanya owner yang bisa mengubah
- `assets/mesin.js` menggambar halaman
- `assets/gudang.js` login dan sinkronisasi data, termasuk saat dua orang mengubah bersamaan
- `assets/hal-*.js` isi tiap halaman
- `database/supabase.sql` tabel, izin, riwayat, dan batas 15 akun
