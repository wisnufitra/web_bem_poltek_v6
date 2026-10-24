# Gateway Rahasia (Google Apps Script)

Paket Firebase **Spark** tidak punya Cloud Functions. Gateway ini menggantikannya secara gratis:
token Fonnte dan kunci Gemini disimpan di server Google (Script Properties), tidak di browser dan
tidak di Firestore.

## Pasang (sekali saja, ±10 menit)

1. Buka <https://script.google.com> → **Project baru** → beri nama `bem-poltek-gateway`.
2. Hapus isi `Code.gs`, tempel seluruh isi [`Gateway.gs`](Gateway.gs), simpan.
3. **Project Settings (ikon gerigi) → Script properties → Add script property**, isi:

   | Property | Isi |
   |---|---|
   | `FIREBASE_WEB_API_KEY` | nilai `apiKey` di `src/firebase/firebaseConfig.js` |
   | `FONNTE_TOKEN` | token perangkat Fonnte yang **baru** (lihat langkah rotasi) |
   | `GEMINI_API_KEY` | kunci Gemini yang **baru** dari <https://aistudio.google.com/apikey> |
   | `GEMINI_MODEL` | (opsional) default `gemini-2.5-flash` |

4. **Deploy → New deployment → Web app**
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - Salin **Web app URL** (berakhiran `/exec`).
5. Buat file `.env.local` di akar proyek (jangan di-commit):
   ```
   REACT_APP_GAS_GATEWAY_URL=https://script.google.com/macros/s/XXXX/exec
   ```
   lalu `npm run build` dan deploy ulang hosting.
6. (Opsional) Untuk WA, kamu juga bisa mengisi URL yang sama di halaman Admin → Konfigurasi WA →
   *URL Gateway*. Jika kosong, aplikasi memakai nilai `.env.local`.

Setiap kali kamu mengubah `Gateway.gs`, pilih **Deploy → Manage deployments → Edit → New version**
agar perubahan berlaku (URL tidak berubah).

## Rotasi kunci yang sudah bocor (WAJIB)

- **Gemini**: <https://aistudio.google.com/apikey> → hapus kunci lama `AIzaSyDtJ8…`, buat kunci baru.
- **Fonnte**: dashboard Fonnte → menu *Device* → generate ulang token.
- **Firebase apiKey** (`AIzaSyDWrl…`) memang publik, tapi batasi di Google Cloud Console →
  *APIs & Services → Credentials → Browser key* → *Application restrictions: HTTP referrers*:
  `bempolteknuklir.online/*`, `bem-poltek.web.app/*`, `bem-poltek.firebaseapp.com/*`,
  `localhost:3000/*`.

## Cara kerja & batasan

- Setiap permintaan membawa Firebase ID token. Skrip memverifikasinya, mewajibkan email
  terverifikasi dan `role_global` `admin`/`master`, lalu membatasi 30 WA / 40 AI per 10 menit per user.
- Kuota gratis Apps Script: ±20.000 panggilan `UrlFetch`/hari (akun Google biasa) — cukup untuk BEM.
- Skrip belum membatasi tujuan WA ke nomor tertentu (nomor PJ kegiatan berasal dari input pengguna).
  Penyalahgunaan dibatasi oleh peran admin + rate limit; pembatasan lebih ketat bisa ditambahkan nanti.
