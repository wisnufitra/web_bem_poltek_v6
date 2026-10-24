import React from "react";
import { Link } from "react-router-dom";
import "./Footer.css"; // Import CSS
import logo from "../assets/logo-bempoltek2.png"; 
import logoPoltek from "../assets/logo-poltek.png"; 
import logoBrin from "../assets/logo-brin.png";  

const Footer = () => {
  // Data navigasi dipisah agar mudah dimodifikasi
  const quickLinks = [
    { path: "/struktur", label: "Struktur Organisasi" },
    { path: "/berita", label: "Berita & Kegiatan" },
    { path: "/admin/pemilihan", label: "E-Voting" },
    { path: "/dokumen", label: "Bank Dokumen" },
  ];

  return (
    <footer className="footer-container">
      <div className="footer-grid">
        {/* Kolom 1: Logo dan Tagline */}
        <div className="footer-col">
          <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "15px" }}>
            <img loading="lazy" decoding="async" src={logo} alt="Logo BEM KM Poltek Nuklir" style={{ height: "60px" }} />
            <h3 style={{ margin: 0, color: 'white', fontSize: '22px' }}>BEM KM<br/>Poltek Nuklir</h3>
          </div>
          <p style={{ lineHeight: 1.6 }}>
            Mengabdi dengan Aksi, Berkarya untuk Negeri. Bersama membangun KM Poltek Nuklir yang lebih baik.
          </p>
        </div>

        {/* Kolom 2: Navigasi Cepat */}
        <div className="footer-col">
          <h4 className="footer-title">Navigasi Cepat</h4>
          {quickLinks.map((link, index) => (
            <Link key={index} to={link.path} className="footer-link">
              {link.label}
            </Link>
          ))}
        </div>

        {/* Kolom 3: Kontak & Media Sosial */}
        <div className="footer-col">
          <h4 className="footer-title">Hubungi Kami</h4>
          <p style={{ margin: 0 }}>
            Jl. Babarsari, Caturtunggal, Depok, Sleman, Daerah Istimewa Yogyakarta 55281
          </p>
          <div className="social-links">
            {/* Ditambahkan aria-label untuk SEO & Aksesibilitas */}
            <a href="https://instagram.com/bempolteknuklir" target="_blank" rel="noopener noreferrer" aria-label="Instagram BEM" className="social-icon">
              <svg style={{width: "24px", height: "24px"}} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
            </a>
            <a href="mailto:bempolteknuklir@gmail.com" aria-label="Email BEM" className="social-icon">
               <svg style={{width: "24px", height: "24px"}} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            </a>
          </div>
        </div>
      </div>
      
      {/* --- BAGIAN LOGO PENDUKUNG --- */}
      <div style={{ textAlign: 'center', marginTop: '40px' }}>
          <p style={{fontSize: '14px', color: '#c9caca'}}>Didukung Oleh:</p>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '30px', marginTop: '15px', flexWrap: 'wrap' }}>
              <img loading="lazy" decoding="async" src={logoPoltek} alt="Logo Poltek Nuklir" className="support-logo" />
              <img loading="lazy" decoding="async" src={logoBrin} alt="Logo BRIN" className="support-logo" />
          </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: '40px', paddingTop: '20px', borderTop: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '14px', color: '#c9caca' }}>
        &copy; {new Date().getFullYear()} BEM Poltek Nuklir. All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;