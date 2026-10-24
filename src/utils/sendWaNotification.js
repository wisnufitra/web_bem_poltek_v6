// src/utils/sendWaNotification.js
import { db } from '../firebase/firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';
import { callGateway, GATEWAY_URL } from './gasGateway';

/**
 * Fungsi untuk mengirim notifikasi WhatsApp via Fonnte & GAS.
 * @param {string} type - 'MASUK_EKSTERNAL', 'REVISI', 'APPROVED', 'DISPOSISI', 'SURAT_BARU_MASUK', 'SURAT_ACC', 'SURAT_TOLAK'
 * @param {string} orgId - ID Organisasi atau ID Role Tujuan
 * @param {object} payloadData - Data dinamis untuk template (nama_proker, catatan, dll)
 */
export const sendWaNotification = async (type, orgId, payloadData) => {
    try {
        // 1. Ambil Konfigurasi WA dari Firestore
        const configRef = doc(db, 'master_metadata', 'whatsapp_config');
        const configSnap = await getDoc(configRef);

        if (!configSnap.exists()) {
            console.warn("Notifikasi WA dibatalkan: Config tidak ditemukan di database.");
            return { success: false, error: 'Config missing' };
        }

        const config = configSnap.data();

        // Cek URL gateway. Token Fonnte TIDAK lagi disimpan di Firestore/klien -- ia hidup di Script
        // Properties Apps Script (gas/Gateway.gs). URL bisa dari konfigurasi WA atau env.
        const gatewayUrl = config.gas_webhook_url || GATEWAY_URL;
        if (!gatewayUrl) {
            console.warn("Notifikasi WA dibatalkan: URL Gateway belum diatur.");
            return { success: false, error: 'Gateway URL missing' };
        }

        // 2. Kumpulkan Nomor Tujuan (Gunakan Set agar tidak ada nomor duplikat/ganda)
        const targetNumbers = new Set();

        // Helper: Ambil nomor dari Mapping Spesifik Organisasi, jika kosong pakai Fallback Pusat
        const getNumber = (mappingObj, fallbackWa) => {
            const specificWa = mappingObj?.[orgId];
            if (specificWa && specificWa.trim() !== '') return specificWa;
            if (fallbackWa && fallbackWa.trim() !== '') return fallbackWa;
            return null;
        };

        const waSekretaris = getNumber(config.sekretaris_mapping, null);
        const waDagri = getNumber(config.dagri_mapping, config.wa_dagri);
        const waSekjen = getNumber(config.sekjen_mapping, config.wa_sekjen);
        const waKemenkeu = getNumber(config.kemenkeu_mapping, config.wa_kemenkeu);
        const waBanggar = getNumber(config.banggar_mapping, config.wa_banggar);
        
        const waPjKegiatan = payloadData.wa_pj_kegiatan; 

        // Variable penampung template bawaan kode (jika tidak dari database)
        let hardcodedTemplate = null;

        // 3. Logika Penentuan Penerima Berdasarkan Momen
        switch (type) {
            case 'MASUK_EKSTERNAL':
                if (waSekretaris) targetNumbers.add(waSekretaris);
                if (waPjKegiatan) targetNumbers.add(waPjKegiatan);
                if (waDagri) targetNumbers.add(waDagri);
                if (waSekjen) targetNumbers.add(waSekjen);
                if (waKemenkeu) targetNumbers.add(waKemenkeu);
                if (waBanggar) targetNumbers.add(waBanggar);
                break;
            case 'REVISI':
            case 'APPROVED':
            case 'DISPOSISI':
                if (waSekretaris) targetNumbers.add(waSekretaris);
                if (waPjKegiatan) targetNumbers.add(waPjKegiatan);
                break;
            
            // --- LOGIKA BARU UNTUK SURAT BEBAS ---
            case 'SURAT_BARU_MASUK':
                // Cek siapa yang dituju berdasarkan orgId (roleId) yang dilempar
                if (orgId === 'bem_dagri' && waDagri) targetNumbers.add(waDagri);
                if (orgId === 'bem_sekjen' && waSekjen) targetNumbers.add(waSekjen);
                if (orgId === 'bem_keu' && waKemenkeu) targetNumbers.add(waKemenkeu);
                if (orgId === 'dpm_banggar' && waBanggar) targetNumbers.add(waBanggar);
                
                hardcodedTemplate = `*Notifikasi Surat Masuk Baru* ✉️\n\nHalo {tujuan}! Terdapat pengajuan persuratan/dokumen baru yang ditujukan kepada Anda.\n\n🏢 *Pengirim:* {nama_org}\n📝 *Perihal:* {hal_surat}\n\nMohon untuk segera dicek dan ditindaklanjuti melalui portal resmi:\n🔗 {link_portal}`;
                break;

            case 'SURAT_ACC':
                // Kembalikan WA notif ke pihak pengirim (sekretarisnya)
                if (waSekretaris) targetNumbers.add(waSekretaris);
                
                hardcodedTemplate = `*Status Persuratan: DISETUJUI* ✅\n\nHalo {nama_org}! Surat Anda dengan detail berikut:\n\n📝 *Perihal:* {hal_surat}\n\nTelah *disetujui* oleh pihak terkait.\nSilakan cek riwayat surat Anda di portal:\n🔗 {link_portal}`;
                break;

            case 'SURAT_TOLAK':
                // Kembalikan WA notif ke pihak pengirim (sekretarisnya)
                if (waSekretaris) targetNumbers.add(waSekretaris);
                
                hardcodedTemplate = `*Status Persuratan: DITOLAK* ❌\n\nHalo {nama_org}, mohon maaf surat Anda dengan detail:\n\n📝 *Perihal:* {hal_surat}\n\nTelah *ditolak* / dikembalikan.\nSilakan cek catatan balasan dari reviewer di riwayat surat Anda pada portal:\n🔗 {link_portal}`;
                break;

            default:
                console.warn("Tipe notifikasi tidak valid.");
                return { success: false, error: 'Invalid type' };
        }

        // Ubah Set kembali menjadi Array dan buang nilai yang null/undefined
        const finalTargets = Array.from(targetNumbers).filter(num => num);

        if (finalTargets.length === 0) {
            console.warn(`Notifikasi WA (${type}) dibatalkan: Tidak ada nomor tujuan yang terdaftar.`);
            return { success: false, error: 'No valid target numbers' };
        }

        // 4. Siapkan Template Pesan
        // Prioritaskan hardcodedTemplate jika ada, jika tidak ambil dari config DB
        let template = hardcodedTemplate;
        if (!template) {
            if (type === 'MASUK_EKSTERNAL') template = config.template_masuk_eksternal;
            else if (type === 'REVISI') template = config.template_revisi;
            else if (type === 'APPROVED') template = config.template_approved;
            else if (type === 'DISPOSISI') template = config.template_disposisi;
        }

        if (!template) {
             console.warn("Template pesan tidak ditemukan.");
             return { success: false, error: 'Missing template' };
        }

        // Replace variabel (menggunakan regex /g agar terganti semua jika ada yang dobel)
        let messageStr = template
            .replace(/{nama_org}/g, payloadData.nama_org || '-')
            .replace(/{nama_proker}/g, payloadData.nama_proker || '-')
            .replace(/{reviewer}/g, payloadData.reviewer || '-')
            .replace(/{catatan}/g, payloadData.catatan || '-')
            .replace(/{hal_surat}/g, payloadData.hal_surat || '-')
            .replace(/{tujuan}/g, payloadData.tujuan || '-')
            .replace(/{link_portal}/g, payloadData.link_portal || window.location.origin);

        // 5. Kirim ke gateway Apps Script (menyertakan Firebase ID token pengirim; skrip memverifikasi
        // token + peran sebelum memakai token Fonnte miliknya sendiri).
        const result = await callGateway('wa', {
            targetNumbers: finalTargets.join(','), // Fonnte butuh format string "0812..,0813.."
            message: messageStr,
        }, gatewayUrl);

        console.log(`[WA Gateway] Pesan ${type} berhasil dikirim ke:`, finalTargets);
        return { success: true, result };

    } catch (error) {
        console.error("[WA Gateway] Error sistem:", error);
        return { success: false, error: error.message };
    }
};