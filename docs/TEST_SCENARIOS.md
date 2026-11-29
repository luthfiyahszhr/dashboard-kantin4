# Skenario Pengujian Manual

## Status Final Verification — 2026-11-29

Status di bawah mencatat pengujian yang benar-benar dijalankan pada repository ini. Langkah dan hasil yang diharapkan di bagian berikutnya adalah panduan manual, bukan klaim bahwa skenario tersebut telah lulus.

| Pemeriksaan | Status | Bukti / batasan |
| --- | --- | --- |
| Route GET daftar dan detail audit terdaftar pada prefix `/api/v1`; request tanpa token | **PASS** | Request aktual ke kedua URL menghasilkan HTTP 401. URL lokal lengkap tercantum di `backend/README.md`. |
| Autentikasi LOGIN/LOGOUT menghasilkan baris database dengan role, IP, user-agent, result, dan target_id yang benar | **NOT TESTED** | Belum diuji terhadap SQL Server. |
| Logout tetap berhasil ketika penulisan audit gagal | **PASS — unit/service-level** | AuthService diuji dengan repository audit yang sengaja gagal; tidak menguji SQL Server maupun HTTP logout. |
| Parsing validasi Zod: default page/pageSize, batas pageSize, targetId/userId, tanggal valid/invalid dan rentang, unknown key, string 51 karakter, serta ID positif/invalid | **PASS — schema-level** | Diuji langsung pada schema Zod; format respons HTTP 400 belum diuji end-to-end. |
| GET daftar/detail dengan admin, response sukses, join user, filter, pagination dan detail 404 | **NOT TESTED** | Memerlukan user dan SQL Server. |
| Owner/customer mendapat 403 pada endpoint audit | **NOT TESTED** | Memerlukan user/token valid dari database. |
| Append-only trigger dan permission di SQL Server | **NOT TESTED** | Skrip belum dijalankan; tidak ada klaim hasil SQL Server. |
| Frontend audit: filter, pagination, modal detail pada browser | **NOT TESTED** | Build dan lint lulus, tetapi interaksi browser dan screenshot belum diuji. |
| Audit mutasi menu/order baseline | **FAIL — tidak tersedia untuk diverifikasi di repository ini** | MENU_ITEMS hanya memiliki jalur baca; tidak ditemukan route mutasi menu maupun entity/route order. |
| Backend TypeScript check, frontend production build, frontend lint | **PASS** | `npm run typecheck`, `npm run build`, dan `npm run lint` selesai dengan exit code 0. |
| Skenario regression Tugas 4 nomor 1–12 di bawah | **NOT TESTED pada final review ini** | Instruksi lama dipertahankan sebagai prosedur manual, bukan hasil aktual. |

Sebelum mulai pengujian manual, jalankan SQL Server dan frontend/backend sesuai setup lokal. Jangan menaruh credential atau token pada screenshot.

## 1. Daftar Warung

- Langkah: buka `/`, tunggu data selesai dimuat.
- Hasil: daftar berasal dari `GET /api/v1/stalls`, tampil dengan kategori, rating, lokasi, dan jumlah ulasan.
- Bukti: screenshot UI dan Network request `GET /api/v1/stalls` berstatus 200.

## 2. Detail Warung

- Langkah: pilih kartu warung lalu buka detailnya.
- Hasil: detail berasal dari `GET /api/v1/stalls/:id`; informasi menu diambil dari endpoint menus yang tersedia.
- Bukti: screenshot halaman detail serta Network request detail dan menus berstatus 200.

## 3. Admin CRUD

- Langkah: login sebagai `admin@example.test`; tambah warung, ubah nama/deskripsi, lalu hapus melalui dialog konfirmasi.
- Hasil: POST, PUT, dan DELETE berhasil; daftar dimuat ulang dari backend setelah penghapusan.
- Bukti: screenshot setiap hasil UI, Network request CRUD berstatus sukses, serta perubahan tabel `STALLS` di database.

## 4. Owner Membuat dan Mengubah Milik Sendiri

- Langkah: login sebagai `owner1@example.test`; buat warung, buka warung miliknya, lalu ubah salah satu field.
- Hasil: POST dan PUT berhasil; `ownerId` berasal dari token dan tidak dikirim frontend dalam body.
- Bukti: screenshot form/detail, Network request tanpa `ownerId`/role pada body, serta baris warung dengan owner yang sesuai di `STALLS`.

## 5. Owner Tidak Dapat Mengubah Warung Owner Lain

- Langkah: sebagai owner 1, buka URL edit warung owner 2 secara langsung; bila perlu uji `PUT /api/v1/stalls/:id` dengan token owner 1.
- Hasil: tombol edit tidak tampil pada kartu owner lain; halaman/endpoint menolak dengan 403.
- Bukti: screenshot UI dan Network 403; pastikan data warung owner 2 tidak berubah di `STALLS`.

## 6. Owner Tidak Dapat Menghapus

- Langkah: login sebagai owner, periksa kartu warung sendiri dan kirim DELETE secara manual melalui REST client.
- Hasil: tombol hapus tidak tampil dan backend menolak DELETE dengan 403.
- Bukti: screenshot kartu tanpa tombol hapus serta Network/REST client 403.

## 7. Register dan Login

- Langkah: daftarkan email baru dengan nama, email, password valid; lalu login dengan akun tersebut.
- Hasil: register mengembalikan 201 dan role customer; login mengembalikan token dan user.
- Bukti: screenshot kedua form, Network POST register/login, dan tanpa menampilkan nilai password/token di screenshot publik.

## 8. Informasi Pengguna `/auth/me`

- Langkah: login sebagai customer atau admin, lalu buka `/profile`.
- Hasil: nama, email, role, dan ID berasal dari `GET /api/v1/auth/me`.
- Bukti: screenshot profil dan Network GET `/auth/me` berstatus 200 dengan header Bearer tersamarkan.

## 9. Akses Terlindungi Tanpa Login

- Langkah: logout/bersihkan sesi lalu buka `/profile`, `/stalls/new`, dan `/stalls/:id/edit`.
- Hasil: diarahkan ke `/login`; setelah login, pengguna kembali ke tujuan awal bila akses role diizinkan.
- Bukti: screenshot redirect dan Network request terlindungi tidak mengirim token.

## 10. Penanganan 401 dan 403

- Langkah: gunakan token kadaluarsa/tidak valid untuk request terlindungi; lalu login sebagai customer dan coba POST `/stalls` atau owner dan coba DELETE.
- Hasil: 401 pada halaman terlindungi membersihkan token dan mengarahkan ke `/login` dengan pesan "Sesi berakhir. Silakan login kembali." Pada halaman publik, halaman tetap terbuka dan token tidak valid hanya dibersihkan. 403 menampilkan pesan tidak punya akses tanpa menghapus sesi.
- Bukti: screenshot pesan UI dan Network status 401/403; redaksi nilai Authorization.

## 11. Loading, Empty, dan Error State

- Langkah: amati skeleton saat daftar memuat; gunakan query yang tidak menghasilkan data; hentikan backend sementara untuk memicu error; kirim form dan amati status proses.
- Hasil: loading, empty (daftar kosong berbeda dari filter kosong), error dengan tombol coba lagi, dan tombol submit disabled/proses terlihat.
- Bukti: screenshot setiap state; Network request terkait.

## 12. Bukti Data Tersimpan di Database

- Langkah: sebagai admin/owner sesuai hak akses, buat atau ubah warung; jalankan query SQL `SELECT id, owner_id, name, category, location FROM dbo.STALLS ORDER BY id DESC`.
- Hasil: nilai yang ditampilkan frontend cocok dengan baris SQL Server; hapus admin menghilangkan baris tersebut.
- Bukti: screenshot UI, Network response sukses, serta hasil query database setelah operasi.

## 13. Audit Login dan Logout — NOT TESTED terhadap SQL Server

- Langkah: login dengan akun valid, logout dari navigasi, lalu login kembali sebagai admin.
- Hasil yang diharapkan (belum diverifikasi di SQL Server): `POST /api/v1/auth/logout` mengembalikan 200; tabel `dbo.AUDIT_LOGS` memiliki baris LOGIN dan LOGOUT dengan `user_id`/`target_id` sesuai user. Metadata berisi role, ip_address, user_agent, dan result, tanpa password, token, atau cookie.
- Verifikasi database: `SELECT id, user_id, action, target_table, target_id, metadata, created_at FROM dbo.AUDIT_LOGS ORDER BY created_at DESC, id DESC`.
- Skenario gagal: uji service-level dengan repository audit gagal sudah lulus. Pengujian SQL/HTTP belum dilakukan; bila perlu integrasi, gunakan database uji terisolasi dan jangan mengubah permission database bersama/produksi.

## 14. Endpoint Daftar dan Detail Audit — PARTIAL

- Langkah: sebagai admin, buka `GET /api/v1/audit-logs` dan `GET /api/v1/audit-logs/:id`; coba filter `targetId` dan `userId`, lalu buka halaman `/admin/audit-logs`.
- PASS yang sudah diuji: kedua endpoint tanpa token menghasilkan HTTP 401 dengan `{ "status": "error", "message": "Token autentikasi diperlukan" }`; schema Zod menolak kasus invalid yang tercantum pada tabel status.
- NOT TESTED: response sukses, 403, detail 404, filter terhadap data, pagination database, serta format response error HTTP.
- Bukti UI: screenshot filter target/user, perpindahan pagination, serta modal detail yang memperlihatkan metadata, IP address, dan user agent.

## 15. Proteksi Append-only Audit — NOT TESTED

- Langkah: setelah menjalankan `db/04-audit-log-append-only.sql`, coba UPDATE dan DELETE pada AUDIT_LOGS memakai koneksi SQL.
- Hasil yang diharapkan: keduanya ditolak; principal aplikasi mendapat DENY UPDATE/DELETE dan GRANT SELECT/INSERT pada tabel ini.
- Belum dijalankan pada SQL Server. Jangan menguji dengan target baris nyata; gunakan statement dengan predicate yang tidak cocok, misalnya `WHERE id = -1`, dan simpan screenshot error/permission.