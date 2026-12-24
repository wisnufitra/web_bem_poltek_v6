import React, { useState, useEffect, useMemo } from 'react';
import { setPageMeta } from '../utils/pageMeta';
import { useParams, Link } from 'react-router-dom';
import { db } from '../firebase/firebaseConfig';
import { doc, onSnapshot, collection, query, where, limit } from 'firebase/firestore';
import { ArrowLeft, Mail, MessageCircle, Instagram, Share2, CalendarDays, Megaphone, AlertCircle, RefreshCw, Building2 } from 'lucide-react';
import { reportSnapshotError } from '../utils/snapshotError';
import { notify } from '../utils/notify';
import { buildOrgView, getSections } from '../utils/orgDirectory';
import InlineCss from '../components/common/InlineCss';
import { ORG_SHARED_CSS } from '../components/organisasi/organisasi.styles';
import { OrgBanner, OrgLogo } from '../components/organisasi/OrgMedia';
import { CategoryBadge, RekrutmenBadge } from '../components/organisasi/OrgBadges';
import {
    AboutSection, VisionSection, ProgramsSection, AchievementsSection, JoinSection, StructureSection, GallerySection, ContactSection,
} from '../components/organisasi/ProfilSections';
import { AnggotaModal, GaleriLightbox } from '../components/organisasi/ProfilDialogs';
import { SECTION_IDS, SECTION_ORDER, NAV_LABEL_KEYS } from '../components/organisasi/profilMeta';
import { useI18n } from '../i18n/I18nProvider';
import { CSS_STYLES } from './ProfilOrganisasi.styles';

const asText = (v) => (typeof v === 'string' ? v : '');

const ProfilOrganisasi = () => {
    const { t } = useI18n();
    const { orgId } = useParams();
    const [organisasi, setOrganisasi] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [retryKey, setRetryKey] = useState(0);

    const [activeKabinet, setActiveKabinet] = useState(null);
    const [divisiList, setDivisiList] = useState([]);

    const [selectedAnggota, setSelectedAnggota] = useState(null);
    const [lightboxIdx, setLightboxIdx] = useState(null);
    const [activeId, setActiveId] = useState('');

    // 1. Data profil organisasi (tidak bergantung pada bahasa/`t`)
    useEffect(() => {
        setLoading(true);
        setLoadError(false);
        setOrganisasi(null);
        let docRef;
        try { docRef = doc(db, 'organisasi', orgId); } catch (e) { // id berisi "/" bukan dokumen yang sah: anggap tidak ditemukan
            setLoading(false);
            return undefined;
        }
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            setOrganisasi(docSnap.exists() ? { ...docSnap.data(), id: docSnap.id } : null);
            setLoading(false);
        }, (error) => { reportSnapshotError(error, 'pages/ProfilOrganisasi'); setLoadError(true); setLoading(false); });
        return () => unsubscribe();
    }, [orgId, retryKey]);

    // 2. Kabinet aktif MILIK organisasi ini secara spesifik (bukan global seperti /struktur --
    // di sana cuma ada 1 organisasi/BEM yang dituju, di sini banyak organisasi jadi wajib
    // difilter where('orgId','==',orgId) supaya tidak salah menampilkan struktur org lain).
    useEffect(() => {
        setActiveKabinet(null);
        setDivisiList([]);
        let qKabinet;
        try { qKabinet = query(collection(db, 'kabinet'), where('orgId', '==', orgId), where('isActive', '==', true), limit(1)); } catch (e) {
            return undefined;
        }
        const unsub = onSnapshot(qKabinet, (snapshot) => {
            if (!snapshot.empty) {
                setActiveKabinet({ ...snapshot.docs[0].data(), id: snapshot.docs[0].id });
            } else {
                setActiveKabinet(null);
                setDivisiList([]);
            }
        }, (error) => { reportSnapshotError(error, 'pages/ProfilOrganisasi'); });
        return () => unsub();
    }, [orgId, retryKey]);

    // 3. Divisi dari kabinet aktif organisasi ini
    useEffect(() => {
        if (!activeKabinet) return undefined;
        const qDivisi = query(collection(db, 'kabinet', activeKabinet.id, 'divisi'));
        const unsub = onSnapshot(qDivisi, (snapshot) => {
            const list = snapshot.docs.map(d => ({ ...d.data(), id: d.id }));
            list.sort((a, b) => (a.orderIndex ?? 999) - (b.orderIndex ?? 999));
            setDivisiList(list);
        }, (error) => { reportSnapshotError(error, 'pages/ProfilOrganisasi'); });
        return () => unsub();
    }, [activeKabinet]);

    // Sama seperti Struktur.jsx: field yang ditampilkan SENGAJA tidak menyertakan NIM.
    const mergedDivisi = useMemo(() => {
        return divisiList.map(div => ({
            ...div,
            anggota: (Array.isArray(div.anggota) ? div.anggota : []).filter(a => a && typeof a === 'object').map(ang => ({
                jabatan: asText(ang.jabatan), // teks cadangan ("Anggota") ditentukan saat tampil, mengikuti bahasa
                nama: asText(ang.namaLegacy),
                prodi: asText(ang.prodiLegacy),
                foto: asText(ang.fotoResmi),
                email: asText(ang.email),
                nohp: asText(ang.nohp),
                instagram: asText(ang.instagram),
                deskripsi: asText(ang.deskripsi),
            })),
        })).filter(div => div.anggota.length > 0);
    }, [divisiList]);

    const view = useMemo(() => (organisasi ? buildOrgView(organisasi) : null), [organisasi]);
    const sections = useMemo(() => (view ? { ...getSections(view), struktur: mergedDivisi.length > 0 } : null), [view, mergedDivisi]);
    const nama = view ? (view.nama || t('directory.unnamed')) : '';

    useEffect(() => {
        let title = t('directory.title');
        if (view) title = nama;
        else if (!loading && !loadError) title = t('directory.notFoundTitle');
        if (view) {
            setPageMeta({ title, description: view.deskripsi || view.tagline || view.tentang || '', path: `/organisasi/${orgId}`, image: /^https:\/\//.test(view.logo || '') ? view.logo : undefined });
        } else {
            document.title = `${title} | BEM Poltek Nuklir`;
        }
    }, [t, view, nama, loading, loadError, orgId]);

    // Bilah anchor: hanya bagian yang ada. Bagian yang sedang terlihat ditandai (aria-current).
    const navItems = useMemo(() => (sections ? SECTION_ORDER.filter((k) => sections[k]) : []), [sections]);
    const navKey = navItems.join('|');
    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined' || !navKey) return undefined;
        const ids = navKey.split('|').map((k) => SECTION_IDS[k]);
        const visible = new Set();
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => { if (en.isIntersecting) visible.add(en.target.id); else visible.delete(en.target.id); });
            const first = ids.find((id) => visible.has(id));
            if (first) setActiveId(first);
        }, { rootMargin: '-150px 0px -55% 0px' });
        ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
        return () => io.disconnect();
    }, [navKey]);

    const goTo = (id) => (e) => {
        const el = document.getElementById(id);
        if (!el) return;
        e.preventDefault();
        const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        setActiveId(id);
    };

    // Bagikan: lembar bagikan bawaan perangkat bila ada; jika tidak (atau gagal) salin tautan.
    const share = async () => {
        const url = window.location.href;
        if (typeof navigator.share === 'function') {
            try { await navigator.share({ title: nama, text: t('directory.share.text', { nama }), url }); return; } catch (e) {
                if (e && e.name === 'AbortError') return;
            }
        }
        try {
            await navigator.clipboard.writeText(url);
            notify.success(t('directory.share.copied'));
        } catch (e) { notify.error(t('directory.share.failed')); }
    };

    const retry = () => { setLoading(true); setLoadError(false); setRetryKey((k) => k + 1); };

    const styleBlocks = (<><InlineCss css={ORG_SHARED_CSS} /><InlineCss css={CSS_STYLES} /></>);

    if (loading) return (
        <div className="po-page">
            {styleBlocks}
            <div className="po-wrap po-top" aria-busy="true">
                <p className="org-sr-only" role="status">{t('directory.loading')}</p>
                <div className="po-hero" aria-hidden="true">
                    <div className="org-skel po-skel-banner" />
                    <div className="org-skel po-skel-logo" />
                    <div className="org-skel po-skel-line w50" />
                    <div className="org-skel po-skel-line w70" />
                    <div className="po-skel-line" />
                </div>
            </div>
        </div>
    );

    if (loadError) return (
        <div className="po-page">
            {styleBlocks}
            <div className="po-center" role="alert">
                <AlertCircle size={48} color="#dc2626" aria-hidden="true" />
                <h1>{t('directory.errorProfileTitle')}</h1>
                <p>{t('directory.errorDesc')}</p>
                <button type="button" className="org-btn org-btn-primary" onClick={retry}><RefreshCw size={16} aria-hidden="true" />{t('directory.retry')}</button>
            </div>
        </div>
    );

    if (!view) return (
        <div className="po-page">
            {styleBlocks}
            <div className="po-center">
                <Building2 size={48} color="#94a3b8" aria-hidden="true" />
                <h1>{t('directory.notFoundTitle')}</h1>
                <p>{t('directory.notFoundDesc')}</p>
                <Link to="/direktori" className="org-btn org-btn-primary"><ArrowLeft size={16} aria-hidden="true" />{t('directory.backToDirectory')}</Link>
            </div>
        </div>
    );

    const r = view.rekrutmen;
    const ig = view.social.find((s) => s.id === 'instagram');
    const periodParts = activeKabinet ? [asText(activeKabinet.namaKabinet), asText(activeKabinet.tahunPeriode) || (typeof activeKabinet.tahunPeriode === 'number' ? String(activeKabinet.tahunPeriode) : '')].filter(Boolean) : [];
    const periodText = periodParts.length === 2 ? t('directory.period', { kabinet: periodParts[0], periode: periodParts[1] }) : periodParts[0] || '';
    const lightboxNav = (delta) => setLightboxIdx((i) => (i == null ? i : (i + delta + view.galeri.length) % view.galeri.length));

    return (
        <div className="po-page">
            {styleBlocks}
            <div className="po-wrap po-top">
                <Link to="/direktori" className="po-back"><ArrowLeft size={16} aria-hidden="true" />{t('directory.backToDirectory')}</Link>

                <section className="po-hero" aria-labelledby="po-title">
                    <OrgBanner banner={view.banner} kategori={view.kategori} className="po-hero-banner" />
                    <div className="po-hero-body">
                        <div className="po-hero-id">
                            <OrgLogo nama={view.nama} logo={view.logo} kategori={view.kategori} size="lg" />
                            <div className="po-hero-text">
                                <div className="po-badges">
                                    <CategoryBadge kategori={view.kategori} />
                                    {view.tahunBerdiri && <span className="org-badge org-cat-other"><CalendarDays size={13} aria-hidden="true" />{t('directory.since', { tahun: view.tahunBerdiri })}</span>}
                                    {r.open && <RekrutmenBadge />}
                                </div>
                                <h1 className="po-name" id="po-title">{nama}</h1>
                                {view.tagline && <p className="po-tagline">{view.tagline}</p>}
                                {view.tags.length > 0 && (
                                    <ul className="org-tags" aria-label={t('directory.filter.tags')}>
                                        {view.tags.map((tag) => <li key={tag} className="org-tag">#{tag}</li>)}
                                    </ul>
                                )}
                            </div>
                        </div>
                        <div className="po-actions">
                            {r.open && (r.tautan
                                ? <a className="org-btn org-btn-accent" href={r.tautan} target="_blank" rel="noopener noreferrer"><Megaphone size={18} aria-hidden="true" />{t('directory.action.join')}</a>
                                : sections.daftar && <a className="org-btn org-btn-accent" href={`#${SECTION_IDS.daftar}`} onClick={goTo(SECTION_IDS.daftar)}><Megaphone size={18} aria-hidden="true" />{t('directory.action.join')}</a>)}
                            {view.contacts.waHref && <a className="org-btn org-btn-soft" href={view.contacts.waHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" />{t('directory.whatsapp')}</a>}
                            {view.contacts.emailHref && <a className="org-btn org-btn-soft" href={view.contacts.emailHref}><Mail size={18} aria-hidden="true" />{t('directory.email')}</a>}
                            {ig && <a className="org-btn org-btn-soft" href={ig.url} target="_blank" rel="noopener noreferrer"><Instagram size={18} aria-hidden="true" />{t('directory.instagram')}</a>}
                            <button type="button" className="org-btn org-btn-soft" onClick={share}><Share2 size={18} aria-hidden="true" />{t('directory.action.share')}</button>
                        </div>
                    </div>
                </section>
            </div>

            {navItems.length > 1 && (
                <nav className="po-nav" aria-label={t('directory.profileNav')}>
                    <ul className="po-nav-list">
                        {navItems.map((k) => (
                            <li key={k}>
                                <a className="po-nav-link" href={`#${SECTION_IDS[k]}`} onClick={goTo(SECTION_IDS[k])} aria-current={activeId === SECTION_IDS[k] ? 'true' : undefined}>{t(NAV_LABEL_KEYS[k])}</a>
                            </li>
                        ))}
                    </ul>
                </nav>
            )}

            <div className="po-wrap po-main">
                {sections.tentang && <AboutSection view={view} />}
                {sections.visi && <VisionSection view={view} />}
                {sections.program && <ProgramsSection view={view} />}
                {sections.prestasi && <AchievementsSection view={view} />}
                {sections.daftar && <JoinSection view={view} />}
                {sections.struktur && <StructureSection periodText={periodText} divisi={mergedDivisi} onPick={setSelectedAnggota} />}
                {sections.galeri && <GallerySection urls={view.galeri} onOpen={setLightboxIdx} />}
                {sections.kontak && <ContactSection view={view} nama={nama} />}
            </div>

            <AnggotaModal anggota={selectedAnggota} onClose={() => setSelectedAnggota(null)} />
            <GaleriLightbox urls={view.galeri} index={lightboxIdx} onClose={() => setLightboxIdx(null)} onNav={lightboxNav} />
        </div>
    );
};

export default ProfilOrganisasi;
