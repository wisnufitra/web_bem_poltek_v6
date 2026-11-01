# E-Voting v2 (Tahap 1) — Arsitektur & Prosedur

Dirancang untuk **Firebase Spark** (tanpa Cloud Functions): semua jaminan integritas ditegakkan oleh
**Firestore Security Rules** (`firestore.rules`), bukan oleh kode browser.

## Masalah yang diperbaiki

| Masalah lama | Perbaikan v2 |
|---|---|
| Suara online selalu ditolak rules (klien menulis `voteTimestamps`, rules hanya mengizinkan `pemilihInfo`/`kandidat`) | Suara = batch atomik yang memang diizinkan rules |
| Login kiosk membuat `users/{uid}` `{role:'petugas'}` dari browser → ditolak rules sejak hardening | Petugas = akun Firebase Auth sungguhan; dokumen `users/{uid}`-nya dibuat **panitia event itu** |
| Hash password petugas (SHA-256 tanpa salt) terbaca semua user login + disimpan di `localStorage` | Tidak ada hash password sama sekali; Firebase Auth yang memverifikasi |
| `read: request.auth != null` tidak menutup apa pun karena akun **anonim** bisa dibuat siapa saja | Baca event wajib login **non-anonim** |
| Pemilih bisa menulis hitungan suara bebas (`kandidat[].suara`) | Hitungan di `hasil/suara`, divalidasi rules: tepat +1 pada tepat satu slot aktif |
| Rules tidak memeriksa pemilih ada di DPT | `pemilihUids` (array UID polos) diperiksa rules |
| Panitia bisa mengubah hasil/status memilih setelah bilik dibuka | Dikunci di rules; hanya Master (koreksi darurat) |
| Pencocokan DPT via email → lolos UI tapi ditolak server | Hanya UID |
| Token kiosk 6 digit dari `Math.random`, bisa menimpa token lain | `crypto.getRandomValues`; rules melarang update/timpa |

## Model data

```
pemilihan_events/{id}
  votingModel: 'v2'            penanda sistem baru
  pemilih[]                    DPT lengkap (nama, nim, prodi, uid) — untuk tampilan
  pemilihUids[]                UID polos — dipakai RULES untuk cek keanggotaan DPT
  pemilihInfo{uid:{telahMemilih,via}}   status sudah-memilih
  kandidat[{id,nama,...,slot}] slot 'k1'..'k12' = penghubung ke hitungan
  slotAktif[]                  slot yang boleh menerima suara
  lastVote{uid,via,token?}     petunjuk untuk rules (siapa yang baru memilih)
  petugas[{uid,username,role,...}]   TANPA hash password
pemilihan_events/{id}/hasil/suara
  suara{k1..k12,abstain}, total, voteTimestamps[]
users/{uidPetugas}
  role:'petugas', petugasRole:'registrasi'|'bilik', eventId, username
kiosk_tokens/{kode6digit}
  voterUid, eventId, expiredAtTs (Timestamp), ...
```

## Satu suara = satu batch atomik

```
update  pemilihan_events/{id}          pemilihInfo.<uid>.telahMemilih=true, lastVote
update  pemilihan_events/{id}/hasil/suara   suara.<slot> +1, total +1, voteTimestamps += now
delete  kiosk_tokens/{kode}            (hanya jalur kiosk — token sekali pakai)
```

Rules (`isValidVote` + `isTallyIncrement`) saling mengecek lewat `getAfter()` sehingga **tidak bisa**
menulis salah satunya saja. Yang divalidasi: event v2 & bilik sedang buka (waktu **server**), pemilih ada di
`pemilihUids` dan belum memilih, hanya kunci pemilih itu yang berubah di `pemilihInfo`, jumlah 13 slot naik
tepat 1, tiap slot tidak boleh turun, slot yang naik harus aktif, `abstain` hanya jika diizinkan.
Jalur online: `uid == request.auth.uid`, bukan akun anonim, bukan mode TPS. Jalur kiosk: petugas `bilik` event
itu, token valid (milik pemilih tsb, belum kedaluwarsa) **dan terhapus di batch yang sama**.

Sudah diuji di emulator Firestore (75 skenario e-voting + 33 skenario Tahap 0, semua lulus).

## Prosedur

**Event baru** (disetujui Master) otomatis v2. **Event lama**: Panitia/Master buka *Pengaturan* → banner
*Aktifkan Sistem Suara Aman* (event yang sudah berjalan hanya bisa oleh Master).

**Akun petugas TPS**: *Pengaturan → Mode TPS → Pembuatan Akun Petugas*. Username & password dibuat sistem dan
tampil **sekali**. Password tidak bisa diganti dari browser → "reset" = cabut akun + buat akun baru.
Aktifkan **Authentication → Sign-in method → Email/Password** di Firebase Console (sudah aktif jika dipakai login mahasiswa).

**Setelah bilik dibuka** (aturan `panitiaLiveEditOk`, diperketat 1 Nov 2026 sesudah audit; berlaku di produksi **setelah aturan itu ditayangkan**): panitia tidak bisa mereset suara, mengubah status memilih, mencabut hak pilih
(`pemilihUids` hanya bisa bertambah), memundurkan `tanggalMulai`, memperpanjang `tanggalSelesai`, atau mengubah `status` selain menutup paksa (`selesai`). KPU tetap boleh menyalakan "Keterbukaan Publik" (`publishResults`) sebelumnya, tetapi hasil baru terbaca pemilih sesudah bilik tutup. `kandidat`, `slotAktif`, `allowAbstain`, dan `isOfflineMode` terkunci begitu **suara pertama** masuk (sebelumnya KPU masih boleh menyiapkannya walau jadwal sudah lewat). Hasil (`hasil/suara`) hanya terbaca Master dan panitia event; pemilih baru bisa membacanya sesudah diterbitkan **dan** bilik tutup. Selebihnya hanya Master. Anggota KPU yang namanya di DPT tetap bisa mencoblos seperti pemilih lain (jalur `isValidVote` tidak melihat peran). Ini disengaja.

## Batasan yang diterima (jujur)

- **Anonimitas level aplikasi, bukan kriptografis.** Dokumen `hasil` tidak memuat identitas pemilih dan tidak
  terbaca pemilih biasa sebelum dipublikasikan, tetapi panitia/Master yang menonton `pemilihInfo` dan `hasil`
  *bersamaan secara real-time* secara teori bisa mengorelasikan. Anonimitas penuh butuh server (Blaze).
- **DPT masih terbaca oleh akun login non-anonim MANA PUN** (array `pemilih` di dokumen event: nama, email, NIM, prodi) --
  bukan hanya pemilih terdaftar: pendaftaran akun terbuka dan rules tidak memeriksa `email_verified` maupun persetujuan admin.
  Tidak diubah menjelang pemira 3 Nov 2026 karena semua halaman pemilih membaca seluruh koleksi event (rules tidak bisa
  menyaring per dokumen) dan data produksi tidak bisa diverifikasi dari luar. Perbaikan yang benar: pindahkan DPT ke
  subkoleksi privat (`pemilihan_events/{id}/dpt/{uid}`, hanya panitia/Master/petugas) → Tahap 2, sesudah pemilihan.
- Maksimal **12 kandidat** per pemilihan (slot tetap, syarat agar rules bisa memvalidasi jumlah).
- Kuota Spark: dasbor pemilih memakai polling 60 detik (bukan realtime) agar suara masuk tidak memicu bacaan
  massal. Layar Ringkasan panitia tetap realtime (jumlah pengguna sedikit).

## Setelah deploy

1. Deploy `firestore.rules` dan hosting bersamaan.
2. Untuk tiap event yang masih dipakai: aktifkan sistem suara aman; buat ulang akun petugas.
3. **Uji dulu dengan event percobaan** (jadwal pendek, 2 akun mahasiswa + 1 akun petugas registrasi + 1 bilik)
   — online *dan* kiosk — sebelum pemira sungguhan.
4. Setelah memastikan situs lms-poster **tidak** memakai login anonim, nonaktifkan provider *Anonymous*
   di Firebase Authentication.
