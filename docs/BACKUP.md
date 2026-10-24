# Cadangan & Pemulihan Data

Paket **Spark** tidak punya ekspor Firestore terjadwal (`gcloud firestore export` membutuhkan Blaze). Sebagai gantinya ada dua skrip di folder [`scripts/`](../scripts) yang membaca seluruh Firestore dengan akun layanan milik Anda dan menyimpannya sebagai berkas JSON. Sudah diuji putaran-penuh terhadap emulator: data dicadangkan → semua dihapus → dipulihkan → isinya identik (termasuk Timestamp, GeoPoint, referensi dokumen, data biner, dan sub-koleksi).

## Satu kali: siapkan kunci akun layanan
1. Firebase Console → ⚙ **Project settings** → **Service accounts** → **Generate new private key**.
2. Simpan berkasnya **di luar folder proyek** (mis. `C:\aman\bem-poltek-sa.json`). **Jangan pernah di-commit atau dibagikan**: kunci ini punya akses penuh ke database.
3. `cd scripts && npm install`

## Membuat cadangan
```powershell
cd scripts
$env:GOOGLE_APPLICATION_CREDENTIALS = "C:\aman\bem-poltek-sa.json"
npm run backup:hitung        # hanya menghitung dokumen per koleksi (cek dulu terhadap kuota)
npm run backup               # hasil: scripts/backups/<tanggal-jam>/<koleksi>.json + _ringkasan.json
node backup-firestore.js --skip=histori,poster_audit_logs   # lewati koleksi log yang besar
node backup-firestore.js --only=pemilihan_events,users      # hanya koleksi tertentu
```
- **Kuota**: tiap dokumen = 1 pembacaan (Spark: 50.000/hari). Jalankan `backup:hitung` lebih dulu; bila total mendekati batas, bagi dengan `--only` di hari berbeda.
- **Isi cadangan adalah data pribadi** (nama, NIM, email, suara). Folder `scripts/backups/` sudah diabaikan git; simpan di drive terenkripsi/terkunci dan jangan diunggah ke tempat umum.
- Disarankan: **sebelum** tiap deploy rules besar dan **setiap bulan**; jadwalkan lewat Windows Task Scheduler (`powershell -File ...`) bila mau otomatis.

## Memulihkan
Aman secara default: tanpa `--yes` hanya **simulasi**.
```powershell
node restore-firestore.js backups\2026-10-24T20-00-00                          # simulasi semua koleksi
node restore-firestore.js backups\2026-10-24T20-00-00 --only=dokumen --yes     # tulis satu koleksi
node restore-firestore.js backups\2026-10-24T20-00-00 --yes --emulator=127.0.0.1:8080   # latihan ke emulator lokal
```
- Dokumen **ditimpa** dengan isi cadangan; dokumen yang dibuat setelah cadangan **tidak dihapus**.
- Latih pemulihan ke emulator sebelum benar-benar membutuhkannya.

## Uji otomatis
`cd scripts && npm run test:roundtrip` (butuh Java; emulator dijalankan otomatis) dan `npm test` (codec saja).

## Batasan (jujur)
- **Akun login (Firebase Auth) tidak termasuk.** Ekspor terpisah: `firebase auth:export akun.json --project bem-poltek` (berisi hash password; perlakukan sebagai rahasia).
- Dokumen "hantu" (dokumen induk yang tidak pernah dibuat tetapi punya sub-koleksi) tidak terdaftar oleh Firestore dan tidak ikut dicadangkan; di aplikasi ini semua induk memang ada.
- Rules & indeks sudah tersimpan di repositori (`firestore.rules`, `firestore.indexes.json`).
- Berkas yang diunggah ke Google Drive (foto, surat, PDF) berada di Drive, bukan Firestore: cadangannya mengikuti kebijakan Drive Anda.
