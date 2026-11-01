import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { doc, onSnapshot } from 'firebase/firestore';
import { Box, ArrowLeft, MapPin, Hash, Calendar, Gift, Info, Clock, Package, Zap } from 'lucide-react'; // Zap untuk Kondisi
import { useI18n } from '../i18n/I18nProvider';
import { keyActivate } from '../hooks/useModalBehavior';

// --- IMPORT CSS EKSTERNAL ---
import './DetailAset.css';

// --- Komponen Pembantu UI yang Disarankan untuk Dipindahkan ---
const LoadingSpinner = () => { const { t } = useI18n(); return <div className="loading-spinner-container" role="status" aria-label={t('common.loading')}><div className="loading-spinner"></div></div>; };
const NotFound = ({ gagal }) => {
    const { t } = useI18n();
    return (
        <div className="empty-state" role={gagal ? 'alert' : undefined}>
            <Box size={48} aria-hidden="true" />
            <p className="empty-state-text">{gagal ? t('disclosure.detailErrorTitle') : t('disclosure.assetNotFoundTitle')}</p>
            <p className="empty-state-subtext">{gagal ? t('disclosure.detailErrorDesc') : t('disclosure.detailNotFoundDesc')}</p>
            <Link to="/keterbukaan-informasi/inventaris" className="button button-primary" style={{marginTop: '20px'}}>
                <ArrowLeft size={16}/> {t('disclosure.detailBackToList')}
            </Link>
        </div>
    );
};
// ----------------------------------------------------------------

const DetailAset = () => {
    const { t, formatDate } = useI18n();
    const { assetId } = useParams();
    const [asset, setAsset] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState(0);
    const [gagalMuat, setGagalMuat] = useState(false);

    // Fungsi untuk memformat tanggal
    const fmtTanggal = (dateString) => {
        if (!dateString) return '-';
        return formatDate(dateString + 'T00:00:00', { year: 'numeric', month: 'long', day: 'numeric' }) || '-';
    };

    // Fungsi untuk memformat timestamp (diperlukan untuk updatedAt)
    const fmtTimestamp = (timestamp) => {
        if (!timestamp) return '-';
        return formatDate(timestamp, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) || '-';
    };

    useEffect(() => {
        // Ganti aset: mulai dari keadaan bersih (foto pertama, status memuat, tanpa galat lama)
        setLoading(true);
        setGagalMuat(false);
        setSelectedImage(0);
        const docRef = doc(db, "inventaris_aset", assetId);
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            setLoading(false);
            if (docSnap.exists() && docSnap.data().isPublic) {
                const data = docSnap.data();
                setAsset({
                    id: docSnap.id,
                    ...data,
                    images: data.images || [],
                    // Pastikan field baru memiliki nilai default yang benar
                    jumlahAset: data.jumlahAset || 1,
                    dapatDipinjamkan: data.dapatDipinjamkan !== undefined ? data.dapatDipinjamkan : true
                });
            } else {
                setAsset(null);
            }
        }, (error) => {
            // PERBAIKAN (audit menyeluruh 2026-07-30): tanpa callback error ini, onSnapshot
            // untuk aset privat/nonexistent akan gagal dievaluasi firestore.rules (permission-denied)
            // dan masuk ke jalur error, bukan success -- setLoading(false) tidak pernah terpanggil
            // sehingga halaman terjebak di spinner loading selamanya. Jatuhkan ke state "Tidak Ditemukan".
            setLoading(false);
            setAsset(null);
            // permission-denied = aset privat / tidak ada (perilaku normal untuk tamu). Selain itu = gangguan nyata.
            setGagalMuat(!!error && error.code !== 'permission-denied' && error.code !== 'not-found');
        });

        return () => {
            unsubscribe();
        };
    }, [assetId]);

    if (loading) return <LoadingSpinner />;
    if (!asset) return <div className="public-page-wrapper"><main className="public-page-content"><NotFound gagal={gagalMuat} /></main></div>;

    // Tentukan status pinjam global
    const isBorrowable = asset.dapatDipinjamkan === true;
    const conditionKeys = { "Baik": 'disclosure.condGood', "Perlu Perbaikan": 'disclosure.condRepair', "Rusak": 'disclosure.condBroken' };
    const loanKeys = { "Tersedia": 'disclosure.loanAvailable', "Dipinjam": 'disclosure.loanBorrowed' };

    return (
        <div className="public-page-wrapper">
            <main className="public-page-content">
                <div className="card detail-card">
                    <div className="detail-grid">

                        {/* -------------------- KIRI: IMAGE GALLERY -------------------- */}
                        <div className="image-gallery">
                            <div className="main-image">
                                {asset.images.length > 0 ? (
                                    <img loading="lazy" decoding="async" src={asset.images[selectedImage] || asset.images[0]} alt={asset.namaAset} />
                                ) : (
                                    <div className="image-placeholder"><Package size={64} aria-hidden="true" /><p>{t('disclosure.detailNoPhoto')}</p></div>
                                )}
                            </div>
                            {asset.images.length > 1 && (
                                <div className="thumbnail-grid">
                                    {asset.images.map((img, index) => (
                                        <img loading="lazy" decoding="async"
                                            key={index}
                                            src={img}
                                            alt={t('disclosure.detailPhotoAlt', { i: index + 1, n: asset.images.length, name: asset.namaAset })}
                                            className={selectedImage === index ? 'active' : ''}
                                            role="button"
                                            tabIndex={0}
                                            aria-pressed={selectedImage === index}
                                            onClick={() => setSelectedImage(index)}
                                            onKeyDown={keyActivate(() => setSelectedImage(index))}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                        {/* ------------------------------------------------------------- */}


                        {/* -------------------- KANAN: INFO PANEL -------------------- */}
                        <div className="info-panel">
                            {/* BADGES KONDISI & STATUS PINJAM SAAT INI */}
                            <div className="asset-badges">
                                {asset.statusKondisi && <span className={`status-badge status-${asset.statusKondisi.toLowerCase().replace(/\s/g, '-')}`}>{conditionKeys[asset.statusKondisi] ? t(conditionKeys[asset.statusKondisi]) : asset.statusKondisi}</span>}
                                {asset.statusPeminjaman && <span className={`status-badge status-${asset.statusPeminjaman.toLowerCase()}`}>{loanKeys[asset.statusPeminjaman] ? t(loanKeys[asset.statusPeminjaman]) : asset.statusPeminjaman}</span>}
                            </div>

                            <h1 className="asset-title">{asset.namaAset}</h1>
                            <p className="asset-subtitle">{t('disclosure.detailSubtitle')}</p>

                            {/* Grid Detail Info */}
                            <div className="details-grid">

                                {/* 1. Kode Aset */}
                                <div className="detail-item detail-highlight">
                                    <Hash size={20} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.detailCode')}</small>
                                        <strong>{asset.kodeAset || t('disclosure.detailNoOfficialCode')}</strong>
                                    </div>
                                </div>

                                {/* 2. Lokasi Penyimpanan */}
                                <div className="detail-item detail-highlight">
                                    <MapPin size={20} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.detailLocation')}</small>
                                        <strong>{asset.lokasiPenyimpanan || t('disclosure.assetUnknown')}</strong>
                                    </div>
                                </div>

                                {/* 3. Status Pinjam Global (BARU) */}
                                <div className={`detail-item ${isBorrowable ? 'safe' : 'warning'}`}>
                                    <Zap size={18} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.assetBorrowAvailability')}</small>
                                        <strong>{isBorrowable ? t('disclosure.detailBorrowable') : t('disclosure.detailNotBorrowable')}</strong>
                                    </div>
                                </div>

                                {/* 4. Jumlah Aset (BARU) */}
                                <div className="detail-item">
                                    <Package size={18} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.detailQuantity')}</small>
                                        <strong>{t('disclosure.assetUnits', { n: asset.jumlahAset || 1 })}</strong>
                                    </div>
                                </div>

                                {/* 5. Tanggal Perolehan */}
                                <div className="detail-item">
                                    <Calendar size={18} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.detailAcquiredDate')}</small>
                                        <strong>{fmtTanggal(asset.tanggalPerolehan)}</strong>
                                    </div>
                                </div>

                                {/* 6. Tipe Perolehan */}
                                <div className="detail-item">
                                    <Gift size={18} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.detailAcquiredType')}</small>
                                        <strong>{asset.tipePerolehan || '-'}</strong>
                                    </div>
                                </div>

                                {/* 7. Sumber/Keterangan */}
                                <div className="detail-item full-width-item">
                                    <Info size={18} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.detailSource')}</small>
                                        <strong>{asset.sumberKeterangan || '-'}</strong>
                                    </div>
                                </div>

                                {/* 8. Update Terakhir */}
                                <div className="detail-item full-width-item">
                                    <Clock size={18} aria-hidden="true"/><div className="content">
                                        <small>{t('disclosure.detailUpdated')}</small>
                                        <strong>{fmtTimestamp(asset.updatedAt)}</strong>
                                    </div>
                                </div>

                            </div>
                            {/* End Grid Detail Info */}

                            <Link to="/keterbukaan-informasi/inventaris" className="button button-secondary-full">
                                <ArrowLeft size={16}/> {t('disclosure.detailBackToOthers')}
                            </Link>

                        </div>
                        {/* ----------------------------------------------------------- */}

                    </div>
                </div>
            </main>
        </div>
    );
};

export default DetailAset;
