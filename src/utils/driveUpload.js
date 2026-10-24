// src/utils/driveUpload.js

// Ganti dengan URL Web App dari langkah Deploy tadi
const GAS_URL = "https://script.google.com/macros/s/AKfycbwZUlbTKazw70P5bV0dL1qU7T9B71OEBQRB6I1S1Wyd0apGp6DBdmBVwONY0iteEDx2/exec";

/**
 * Resize + kompres file gambar di sisi client sebelum diupload ke Drive
 * (menyeragamkan logic canvas-resize yang sebelumnya diduplikasi di banyak
 * halaman admin, masing-masing menyimpan hasilnya sebagai base64 langsung
 * ke Firestore -- sekarang dikembalikan sebagai File agar bisa dilempar
 * langsung ke uploadToGoogleDrive di bawah).
 *
 * @param {File} file - file gambar asli dari <input type="file">
 * @param {number} maxWidth - lebar maksimum hasil resize (px)
 * @param {number} quality - kualitas kompresi JPEG (0-1)
 * @param {string} outputMimeType - default 'image/jpeg'
 * @returns {Promise<File>} file hasil resize, siap dipakai uploadToGoogleDrive
 */
export const resizeImageToFile = (file, maxWidth = 1920, quality = 0.85, outputMimeType = 'image/jpeg') => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onerror = reject;
        reader.onload = (event) => {
            const img = new Image();
            img.onerror = reject;
            img.src = event.target.result;
            img.onload = () => {
                const scaleSize = Math.min(1, maxWidth / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scaleSize);
                canvas.height = Math.round(img.height * scaleSize);

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                canvas.toBlob((blob) => {
                    if (!blob) { reject(new Error('Gagal memproses gambar.')); return; }
                    const ext = outputMimeType === 'image/png' ? 'png' : 'jpg';
                    const newFileName = file.name.replace(/\.[^/.]+$/, '') + `.${ext}`;
                    resolve(new File([blob], newFileName, { type: outputMimeType }));
                }, outputMimeType, quality);
            };
        };
    });
};

/**
 * @param {File} file
 * @param {string[]} folderHierarchy
 * @param {boolean} forImage - true kalau URL hasil akan dipakai sebagai <img src="..."> atau
 *   CSS background-image. GAS mengembalikan `url` (halaman viewer Drive, content-type
 *   text/html -- TIDAK bisa dipakai <img>). Sempat dicoba `downloadUrl`
 *   (drive.google.com/uc?...&export=download) -- secara teknis mengembalikan gambar asli,
 *   TAPI endpoint itu ditujukan untuk download manual satu-kali dan tidak stabil untuk
 *   di-hotlink berulang kali oleh banyak pengunjung publik (sempat "flash" jadi gambar
 *   pecah/rusak setelah beberapa saat -- ditemukan 2026-07-14). Diganti ke endpoint
 *   thumbnail Drive (`drive.google.com/thumbnail?id=...`) yang redirect ke CDN
 *   `lh3.googleusercontent.com` -- jauh lebih stabil karena memang didesain untuk serving
 *   gambar publik volume tinggi (dipakai Google Drive/Photos sendiri untuk thumbnail).
 *   Dokumen (PDF dsb. yang dibuka lewat <a href>/window.open) tetap pakai `url` seperti
 *   sebelumnya (default false, TIDAK mengubah perilaku fitur yang sudah berjalan).
 * @returns {Promise<string>}
 */
export const uploadToGoogleDrive = async (file, folderHierarchy, forImage = false) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);

        reader.onload = async () => {
            // Hapus prefix data:application/pdf;base64,
            const rawBase64 = reader.result.split(',')[1];

            const payload = {
                filename: file.name,
                mimeType: file.type,
                fileBase64: rawBase64,
                folders: folderHierarchy
            };

            try {
                // --- PERBAIKAN CORS DISINI ---
                const response = await fetch(GAS_URL, {
                    method: "POST",
                    redirect: "follow", // Ikuti redirect Google
                    headers: {
                        // Trik: Gunakan text/plain agar browser TIDAK melakukan preflight check (OPTIONS)
                        "Content-Type": "text/plain;charset=utf-8",
                    },
                    // Kirim data sebagai string biasa
                    body: JSON.stringify(payload)
                });

                const result = await response.json();

                if (result.status === 'success') {
                    resolve((forImage && result.id) ? `https://drive.google.com/thumbnail?id=${result.id}&sz=w1920` : result.url);
                } else {
                    reject(result.message || "Gagal upload ke Drive");
                }
            } catch (error) {
                console.error("Upload Gagal:", error);
                reject(error);
            }
        };

        reader.onerror = error => reject(error);
    });
};