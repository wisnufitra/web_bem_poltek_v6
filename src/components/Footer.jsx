import React from "react";
import { Link } from "react-router-dom";
import "./Footer.css"; // Import CSS
import { useI18n } from "../i18n/I18nProvider";
import logo from "../assets/logo-bempoltek2.png"; 
import logoPoltek from "../assets/logo-poltek.png"; 
import logoBrin from "../assets/logo-brin.png";  

const CONTACT_EMAIL = "bempolteknuklir@gmail.com";

const Footer = () => {
  const { t } = useI18n();
  // Data navigasi dipisah agar mudah dimodifikasi. `external: true` = berkas statis di luar aplikasi React (tautan biasa,
  // bukan <Link>, karena rute klien tidak mengenalnya dan akan menampilkan halaman 404).
  const quickLinks = [
    { path: "/tentang", label: t('footer.about') },
    { path: "/struktur", label: t('footer.structure') },
    { path: "/layanan", label: t('footer.services') },
    { path: "/berita", label: t('footer.news') },
    { path: "/pengumuman", label: t('footer.announcements') },
    { path: "/kalender", label: t('footer.calendar') },
    { path: "/dokumen", label: t('footer.documents') },
    { path: "/direktori", label: t('footer.directory') },
    { path: "/publikasi", label: t('footer.repository') },
    { path: "/karya/", label: t('footer.openArchive'), external: true },
    { path: "/cara-memilih", label: t('footer.howToVote') },
    { path: "/admin/pemilihan", label: t('footer.evoting') },
    { path: "/publikasi/kebijakan", label: t('footer.policy') },
    { path: "/kebijakan-privasi", label: t('footer.privacy') },
  ];

  return (
    <footer className="footer-container">
      <div className="footer-grid">
        {/* Kolom 1: Logo dan Tagline */}
        <div className="footer-col">
          <div className="footer-brand">
            <img loading="lazy" decoding="async" src={logo} alt="Logo BEM Poltek Nuklir" className="footer-brand-logo" />
            <h3 className="footer-brand-name">BEM<br/>Poltek Nuklir</h3>
          </div>
          <p className="footer-tagline">
            {t('footer.tagline')}
          </p>
        </div>

        {/* Kolom 2: Navigasi Cepat */}
        <nav className="footer-col footer-nav" aria-label={t('footer.quickLinks')}>
          <h4 className="footer-title">{t('footer.quickLinks')}</h4>
          <div className="footer-links">
            {quickLinks.map((link) => (
              link.external
                ? <a key={link.path} href={link.path} className="footer-link">{link.label}</a>
                : <Link key={link.path} to={link.path} className="footer-link">{link.label}</Link>
            ))}
          </div>
        </nav>

        {/* Kolom 3: Kontak & Media Sosial */}
        <div className="footer-col">
          <h4 className="footer-title">{t('footer.contact')}</h4>
          <address className="footer-address">{t('footer.address')}</address>
          <a href={`mailto:${CONTACT_EMAIL}`} className="footer-link footer-email">{CONTACT_EMAIL}</a>
          <div className="social-links">
            {/* Ditambahkan aria-label untuk SEO & Aksesibilitas */}
            <a href="https://instagram.com/bempolteknuklir" target="_blank" rel="noopener noreferrer" aria-label={t('footer.instagram')} className="social-icon">
              <svg className="social-svg" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </a>
            <a href={`mailto:${CONTACT_EMAIL}`} aria-label={t('footer.email')} className="social-icon">
               <svg className="social-svg" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            </a>
          </div>
        </div>
      </div>
      
      {/* --- BAGIAN LOGO PENDUKUNG --- */}
      <div className="footer-support">
          <p className="footer-support-label">{t('footer.supportedBy')}</p>
          <div className="footer-support-logos">
              <img loading="lazy" decoding="async" src={logoPoltek} alt="Logo Poltek Nuklir" className="support-logo" />
              <a href="https://www.brin.go.id" target="_blank" rel="noopener noreferrer" aria-label={t('footer.brinSite')}>
                <img loading="lazy" decoding="async" src={logoBrin} alt="Logo BRIN" className="support-logo" />
              </a>
          </div>
      </div>

      <div className="footer-copy">
        &copy; {new Date().getFullYear()} BEM Poltek Nuklir. {t('footer.rights')}
      </div>
    </footer>
  );
};

export default Footer;
